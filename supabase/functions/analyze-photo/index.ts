// Edge Function: analyze-photo (async job pattern)
//
//  klient nahraje fotku do Storage (job-photos/{user_id}/…) → zavolá tuto funkci
//   → funkce ověří uživatele, rate-limit + kill switch, založí job (processing),
//     vrátí { id } HNED (202)
//   → EdgeRuntime.waitUntil: stáhne fotku, zavolá claude-sonnet-5 (strict tool),
//     zapíše ai_spec + status=done (nebo low/error) → klient dostane přes Realtime
//
// Klíč ANTHROPIC_API_KEY žije JEN v secretu funkce, nikdy v klientu.

import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { corsHeaders } from '../_shared/cors.ts';
import {
  buildRequest,
  extractSpec,
  getToolInput,
  coerceLowSpec,
  isValidUserText,
  validCoord,
  MODEL_DEFAULT,
  type AiSpec,
  type Effort,
} from './spec.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY') ?? '';
const MODEL = Deno.env.get('ANTHROPIC_MODEL') ?? MODEL_DEFAULT;
const EFFORT = (Deno.env.get('ANTHROPIC_EFFORT') ?? 'low') as Effort;
const DAILY_CAP_PER_USER = Number(Deno.env.get('DAILY_CAP_PER_USER') ?? '10');
const DAILY_CAP_GLOBAL = Number(Deno.env.get('DAILY_CAP_GLOBAL') ?? '500');
const KILL_SWITCH = (Deno.env.get('KILL_SWITCH') ?? 'off').toLowerCase() === 'on';

const BUCKET = 'job-photos';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function startOfTodayIso(): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

function mediaTypeFromPath(path: string): string {
  const p = path.toLowerCase();
  if (p.endsWith('.png')) return 'image/png';
  if (p.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  // Kill switch — globální brzda proti utržení nákladů.
  if (KILL_SWITCH) return json({ error: 'temporarily_disabled' }, 503);

  // Ověření uživatele z JWT (Authorization hlavička).
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData.user) return json({ error: 'unauthorized' }, 401);
  const userId = userData.user.id;

  // Vstup: cesty fotek ve Storage + povinný popis od uživatele.
  let photos: string[] = [];
  let userText = '';
  let lat: number | null = null;
  let lng: number | null = null;
  try {
    const body = await req.json();
    photos = Array.isArray(body?.photos) ? body.photos.filter((p: unknown) => typeof p === 'string') : [];
    userText = typeof body?.userText === 'string' ? body.userText : '';
    // Poloha nepovinná; zaokrouhli i na serveru (obrana proti klientu bez round).
    lat = validCoord(body?.lat, -90, 90);
    lng = validCoord(body?.lng, -180, 180);
  } catch {
    return json({ error: 'invalid_body' }, 400);
  }
  if (photos.length === 0) return json({ error: 'no_photos' }, 400);
  // Popis je povinný (defense in depth vůči klientovi) — min/max délka.
  if (!isValidUserText(userText)) return json({ error: 'invalid_text' }, 400);
  // Uživatel smí odkazovat jen na svou složku (job-photos/{user_id}/…).
  if (!photos.every((p) => p.startsWith(`${userId}/`))) {
    return json({ error: 'forbidden_path' }, 403);
  }

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  // Rate-limit: denní strop na uživatele + globální strop (cost ceiling).
  const since = startOfTodayIso();
  const [userCount, globalCount] = await Promise.all([
    admin.from('job_requests').select('id', { count: 'exact', head: true })
      .eq('user_id', userId).gte('created_at', since),
    admin.from('job_requests').select('id', { count: 'exact', head: true })
      .gte('created_at', since),
  ]);
  if ((globalCount.count ?? 0) >= DAILY_CAP_GLOBAL) return json({ error: 'global_limit' }, 503);
  if ((userCount.count ?? 0) >= DAILY_CAP_PER_USER) return json({ error: 'daily_limit' }, 429);

  // Založ job (processing) a vrať id HNED.
  const { data: job, error: insErr } = await admin
    .from('job_requests')
    .insert({ user_id: userId, photos, user_text: userText.trim(), lat, lng, status: 'processing' })
    .select('id')
    .single();
  if (insErr || !job) return json({ error: 'insert_failed' }, 500);

  // Zpracování na pozadí — klient nedrží spojení; výsledek přijde přes Realtime.
  const bg = processJob(admin, job.id, photos[0], userText.trim());
  // @ts-ignore EdgeRuntime je globál v Supabase Edge runtime
  if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(bg);
  else await bg; // fallback (lokální běh/test)

  return json({ id: job.id, status: 'processing' }, 202);
});

type Admin = ReturnType<typeof createClient>;

async function processJob(admin: Admin, jobId: string, photoPath: string, userText: string): Promise<void> {
  try {
    if (!ANTHROPIC_API_KEY) throw new Error('missing ANTHROPIC_API_KEY');

    // Stáhni fotku ze Storage (service role) a udělej base64.
    const dl = await admin.storage.from(BUCKET).download(photoPath);
    if (dl.error || !dl.data) throw new Error('download_failed');
    const bytes = new Uint8Array(await dl.data.arrayBuffer());
    const base64 = encodeBase64(bytes);

    // Volání Anthropic Messages API (strict tool → garantovaný tvar).
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(buildRequest(base64, mediaTypeFromPath(photoPath), MODEL, EFFORT, userText)),
    });
    if (!resp.ok) {
      const detail = await resp.text();
      throw new Error(`anthropic_${resp.status}: ${detail.slice(0, 200)}`);
    }
    const data = await resp.json();

    const result = extractSpec(data);
    let aiSpec: AiSpec;
    if (result.ok) {
      aiSpec = result.spec;
    } else if (result.reason === 'low_confidence') {
      // Nefabrikuj — ulož co jde s confidence=low, klient nabídne ruční doplnění.
      aiSpec = coerceLowSpec(getToolInput(data));
    } else {
      throw new Error(`bad_response: ${result.reason}`);
    }

    await admin.from('job_requests').update({ ai_spec: aiSpec, status: 'done', error: null }).eq('id', jobId);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await admin.from('job_requests').update({ status: 'error', error: msg }).eq('id', jobId);
  }
}
