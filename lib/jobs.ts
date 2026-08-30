import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';
import { isValidUserText } from './specEdit';
import type { AiSpec, JobRequest } from './types';

const BUCKET = 'job-photos';

function fileId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// Přátelské české hlášky pro chybové kódy z Edge Function.
function messageForCode(code: string): string {
  switch (code) {
    case 'daily_limit':
      return 'Dnešní limit poptávek je vyčerpaný. Zkuste to zítra.';
    case 'global_limit':
    case 'temporarily_disabled':
      return 'Služba je dočasně přetížená. Zkuste to prosím za chvíli.';
    case 'no_photos':
    case 'invalid_body':
      return 'Fotku se nepodařilo odeslat. Zkuste to znovu.';
    case 'invalid_text':
      return 'Popis musí mít 3 až 500 znaků.';
    case 'unauthorized':
      return 'Přihlášení vypršelo. Přihlaste se prosím znovu.';
    default:
      return 'Poptávku se nepodařilo vytvořit. Zkuste to znovu.';
  }
}

async function invokeErrorMessage(error: unknown): Promise<string> {
  // FunctionsHttpError nese původní Response v .context.
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json();
      if (body?.error) return messageForCode(String(body.error));
    } catch {
      /* ignore */
    }
  }
  return messageForCode('unknown');
}

/**
 * Nahraje komprimovanou fotku do Storage a spustí AI zpracování.
 * Vrátí jobId; výsledek přijde přes Realtime (subscribeToJob).
 */
export async function createJob(
  base64: string,
  userText: string,
  coords?: { lat: number; lng: number } | null,
): Promise<string> {
  // Popis je povinný — validuj PŘED uploadem, ať nevznikne osiřelá fotka.
  if (!isValidUserText(userText)) throw new Error('Popis musí mít 3 až 500 znaků.');

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error('Nejste přihlášeni.');

  const path = `${userId}/${fileId()}.jpg`;
  const { error: upErr } = await supabase.storage
    .from(BUCKET)
    .upload(path, decode(base64), { contentType: 'image/jpeg', upsert: false });
  if (upErr) throw new Error('Nahrání fotky selhalo. Zkontrolujte připojení.');

  const { data, error } = await supabase.functions.invoke('analyze-photo', {
    body: {
      photos: [path],
      userText: userText.trim(),
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
    },
  });
  // Job nevznikl → ukliď nahranou fotku (žádný orphan v Storage).
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]).catch(() => {});
    throw new Error(await invokeErrorMessage(error));
  }
  if (!data?.id) {
    await supabase.storage.from(BUCKET).remove([path]).catch(() => {});
    throw new Error('Neočekávaná odpověď serveru.');
  }
  return data.id as string;
}

export async function getJob(jobId: string): Promise<JobRequest | null> {
  const { data } = await supabase.from('job_requests').select('*').eq('id', jobId).maybeSingle();
  return (data as JobRequest) ?? null;
}

/**
 * Podepsaný (dočasný) odkaz na fotku v privátním bucketu — pro <Image>.
 * Vrátí null, když se nepodaří (klient pak ukáže placeholder).
 */
export async function getPhotoUrl(path: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, expiresIn);
  if (error || !data) return null;
  return data.signedUrl;
}

type JobHandlers = {
  onDone: (spec: AiSpec, lowConfidence: boolean, photoPath?: string) => void;
  onError: (message: string) => void;
};

/**
 * Sleduje job přes Realtime. Vrací cleanup funkci.
 * Po subscribe udělá i jednorázový fetch — kdyby job doběhl dřív než subscribe.
 */
export function subscribeToJob(jobId: string, handlers: JobHandlers): () => void {
  let settled = false;

  const finish = (fn: () => void) => {
    if (settled) return;
    settled = true;
    fn();
    supabase.removeChannel(channel);
  };

  const handleRow = (row: JobRequest | null) => {
    if (!row) return;
    if (row.status === 'done' && row.ai_spec) {
      const spec = row.ai_spec;
      const photoPath = row.photos?.[0];
      finish(() => handlers.onDone(spec, spec.confidence === 'low', photoPath));
    } else if (row.status === 'error') {
      finish(() => handlers.onError('Zadání se nepodařilo sestavit. Zkuste přifotit znovu.'));
    }
  };

  const channel = supabase
    .channel(`job-${jobId}`)
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'job_requests', filter: `id=eq.${jobId}` },
      (payload) => handleRow(payload.new as JobRequest),
    )
    .subscribe();

  // Pojistka proti závodu: stav mohl přejít na done ještě před subscribe.
  getJob(jobId).then(handleRow).catch(() => {});

  return () => finish(() => {});
}

/** Uloží uživatelovu editovanou verzi zadání a překlopí na koncept. */
export async function saveSpec(jobId: string, edited: AiSpec): Promise<void> {
  const { error } = await supabase
    .from('job_requests')
    .update({ edited_spec: edited, status: 'draft' })
    .eq('id', jobId);
  if (error) throw new Error('Uložení se nezdařilo. Zkuste to znovu.');
}

/** Načte poptávky přihlášeného uživatele (RLS zajistí jen svoje). */
export async function listMyJobs(): Promise<JobRequest[]> {
  const { data, error } = await supabase
    .from('job_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data as JobRequest[]) ?? [];
}
