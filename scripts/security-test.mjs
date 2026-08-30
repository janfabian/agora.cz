// Bezpečnostní test operator RLS. Argumenty: URL SERVICE_ROLE ANON
const [,, URL, SR, ANON] = process.argv;
const j = (r) => r.json();
const admin = (path, opts = {}) => fetch(`${URL}${path}`, { ...opts, headers: { apikey: SR, Authorization: `Bearer ${SR}`, 'Content-Type': 'application/json', ...(opts.headers||{}) } });
const asUser = (tok, path, opts = {}) => fetch(`${URL}${path}`, { ...opts, headers: { apikey: ANON, Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json', ...(opts.headers||{}) } });

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  ✓', m); } else { fail++; console.log('  ✗ FAIL:', m); } };

async function mkUser(email) {
  const pw = 'Test-' + Math.random().toString(36).slice(2, 10);
  await admin('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email, password: pw, email_confirm: true }) });
  const t = await asUser('', '/auth/v1/token?grant_type=password', { method: 'POST', headers: { Authorization: `Bearer ${ANON}` }, body: JSON.stringify({ email, password: pw }) }).then(j);
  const tok = t.access_token;
  const uid = JSON.parse(Buffer.from(tok.split('.')[1], 'base64').toString()).sub;
  return { email, tok, uid };
}

const rnd = Math.random().toString(36).slice(2, 8);
const A = await mkUser(`op-${rnd}@agora.cz`);       // budoucí operátor
const B = await mkUser(`usr-${rnd}@agora.cz`);       // běžný uživatel

// založ job pro každého (service role obejde RLS insert)
const mkJob = (u, txt) => admin('/rest/v1/job_requests', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ user_id: u.uid, photos: [`${u.uid}/x.jpg`], user_text: txt, status: 'done', lat: 50.08, lng: 14.42 }) }).then(j);
const jaA = (await mkJob(A, 'job A'))[0];
const jbB = (await mkJob(B, 'job B'))[0];

console.log('== 1) izolace: B NEsmí vidět cizí (A) řádek ==');
const bSees = await asUser(B.tok, '/rest/v1/job_requests?select=id,user_text', { }).then(j);
ok(Array.isArray(bSees) && bSees.every(x => x.id !== jaA.id), 'B nevidí job A');
ok(Array.isArray(bSees) && bSees.some(x => x.id === jbB.id), 'B vidí svůj job B');

console.log('== 2) self-promote: B NEsmí nastavit is_operator ==');
const up = await asUser(B.tok, '/rest/v1/profiles', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ user_id: B.uid, is_operator: true }) });
ok(up.status >= 400 || (await up.json().catch(()=>[])).length === 0, `B insert profiles zamítnut (HTTP ${up.status})`);
// ověř přes service role, že B opravdu není operátor
const bProf = await admin(`/rest/v1/profiles?user_id=eq.${B.uid}&select=is_operator`).then(j);
ok(!bProf.length || bProf[0].is_operator === false, 'B NENÍ operátor');

console.log('== 3) povýš A na operátora (service role) → A vidí VŠE ==');
await admin('/rest/v1/profiles', { method: 'POST', body: JSON.stringify({ user_id: A.uid, is_operator: true }) });
const aSees = await asUser(A.tok, '/rest/v1/job_requests?select=id').then(j);
ok(Array.isArray(aSees) && aSees.some(x => x.id === jbB.id), 'operátor A vidí cizí job B');
ok(aSees.some(x => x.id === jaA.id), 'operátor A vidí i svůj job A');

console.log('== 4) operator policy je FOR SELECT: A NEsmí UPDATE cizí (B) řádek ==');
const upd = await asUser(A.tok, `/rest/v1/job_requests?id=eq.${jbB.id}`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ status: 'error' }) }).then(j).catch(()=>[]);
ok(Array.isArray(upd) && upd.length === 0, 'operátor A NEupravil cizí job B (0 řádků)');
const bStill = await admin(`/rest/v1/job_requests?id=eq.${jbB.id}&select=status`).then(j);
ok(bStill[0] && bStill[0].status === 'done', 'job B zůstal nezměněn (status=done)');

// úklid
await admin(`/rest/v1/job_requests?id=in.(${jaA.id},${jbB.id})`, { method: 'DELETE' });
for (const u of [A, B]) await admin(`/auth/v1/admin/users/${u.uid}`, { method: 'DELETE' });

console.log(`\n== VÝSLEDEK: ${pass} passed, ${fail} failed ==`);
process.exit(fail ? 1 : 0);
