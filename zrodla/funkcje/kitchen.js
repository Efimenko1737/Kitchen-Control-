// @ts-nocheck
// Kitchen Control 5.7 (część 2 z 2, serwer): powiadomienia na telefon i nowe hasła dla ekipy.
// Supabase → Edge Functions → Deploy a new function → Via Editor. Nazwa funkcji: kitchen. Wklej całość i kliknij Deploy function.
// Nie ma tu żadnych haseł ani kluczy: klucze tworzą się same przy pierwszym sprawdzeniu i leżą w bazie (tabela push_keys).
// Funkcja sama sprawdza, kto ją woła, więc opcja „Verify JWT” może być wyłączona.
const WER = 1, BASE = Deno.env.get('SUPABASE_URL');
const KEY = (() => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'), v = k.default || Object.values(k)[0]; if (v) return v; } catch (_) { /* starszy projekt */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
})();
// nowe klucze (sb_secret_…) idą tylko w nagłówku apikey, starsze także jako Bearer
const HD = { apikey: KEY, 'content-type': 'application/json', ...(KEY.startsWith('sb_') ? {} : { authorization: 'Bearer ' + KEY }) };
const HOST = /^(fcm\.googleapis\.com|jmt17\.google\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/;
const TE = new TextEncoder(), P256 = { namedCurve: 'P-256' };

const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const raw = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

async function rpc(name, body) {
  const r = await fetch(BASE + '/rest/v1/rpc/' + name, { method: 'POST', headers: HD, body: JSON.stringify(body || {}) }), t = await r.text();
  let d = null; try { d = t ? JSON.parse(t) : null; } catch (_) { d = t; }
  if (!r.ok) throw new Error('baza: ' + ((d && d.message) || r.status));
  return d;
}
// kto woła: pytam serwer logowania, a nie wierzę treści tokenu
async function caller(req) {
  const a = req.headers.get('authorization') || ''; if (!/^Bearer ./i.test(a)) return null;
  const r = await fetch(BASE + '/auth/v1/user', { headers: { apikey: KEY, authorization: a } }); if (!r.ok) return null;
  const u = await r.json(); return (u && u.id) || null;
}
async function secret() {
  const r = await fetch(BASE + '/rest/v1/push_keys?select=pub,priv&id=eq.1', { headers: HD }); if (!r.ok) throw new Error('baza: push_keys ' + r.status);
  const k = (await r.json())[0]; if (!k) throw new Error('brak kluczy, kliknij „Sprawdź” w aplikacji'); return k;
}

// podpis VAPID (RFC 8292): jeden na serwer powiadomień, używany ponownie, dopóki jest ważny
const JW = new Map();
async function vapid(aud, k) {
  const now = Math.floor(Date.now() / 1000), c = JW.get(aud + k.pub); if (c && c.exp - now > 3600) return c.h;
  const p = raw(k.pub), key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33, 65)), d: k.priv }, { name: 'ECDSA', ...P256 }, false, ['sign']);
  const exp = now + 12 * 3600, part = (o) => b64(TE.encode(JSON.stringify(o))), t = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud, exp, sub: BASE });
  const h = 'vapid t=' + t + '.' + b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, TE.encode(t)))) + ', k=' + k.pub;
  JW.set(aud + k.pub, { exp, h }); return h;
}
// szyfrowanie treści tylko dla tego telefonu (RFC 8291, aes128gcm); eph i salt podaje tylko test
async function seal(text, sub, eph, salt) {
  const ua = raw(sub.p256dh), dhk = { name: 'ECDH', ...P256 };
  eph = eph || await crypto.subtle.generateKey(dhk, true, ['deriveBits']); salt = salt || crypto.getRandomValues(new Uint8Array(16));
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const dh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', ua, dhk, false, []) }, eph.privateKey, 256));
  const hk = async (ikm, slt, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: slt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));
  const ikm = await hk(dh, raw(sub.auth), cat(TE.encode('WebPush: info\0'), ua, as), 32);
  const cek = await hk(ikm, salt, TE.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hk(ikm, salt, TE.encode('Content-Encoding: nonce\0'), 12);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), cat(TE.encode(text), new Uint8Array([2]))));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), as, ct);
}
async function push(sub, msg, k) {
  let u; try { u = new URL(sub.endpoint); } catch (_) { return 'gone'; }
  if (u.protocol !== 'https:' || !HOST.test(u.hostname)) return 'gone';
  for (let n = 0; ; n++) {
    let st = 0;
    try {
      const r = await fetch(u.href, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { authorization: await vapid(u.origin, k), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '259200', urgency: 'high' }, body: await seal(JSON.stringify(msg), sub) });
      st = r.status; if (r.body) await r.body.cancel();
    } catch (_) { /* serwer powiadomień nie odpowiada */ }
    if (st >= 200 && st < 300) return 'ok';
    if (st === 404 || st === 410) return 'gone';
    if (n || (st && st !== 429 && st < 500)) return 'e' + st;
    await new Promise((s) => setTimeout(s, 1500));
  }
}
const cut = (s, n) => String(s == null ? '' : s).slice(0, n);
// „web_push: 8030”: nowsze iPhone’y pokażą to same, pozostałe telefony przez sw.js
const note = (t, b, u) => ({ web_push: 8030, notification: { title: cut(t, 120) || 'Kitchen Control', body: cut(b, 900), lang: 'pl', navigate: /^https?:\/\//.test(u || '') ? cut(u, 300) : BASE } });
// wysyła wszystko naraz, najwyżej 20 równocześnie; wyłączone telefony usuwa z bazy
async function sendAll(jobs) {
  const k = await secret(), res = [], gone = [];
  for (let i = 0; i < jobs.length; i += 20) await Promise.all(jobs.slice(i, i + 20).map(async (j) => { const r = await push(j.s, j.m, k); if (r === 'gone') gone.push(j.s.endpoint); res.push([j.p, r]); }));
  if (gone.length) await rpc('push_drop', { p_endpoints: gone });
  return res;
}
async function run(b, uid) {
  if (b.op === 'init') {
    const g = await crypto.subtle.generateKey({ name: 'ECDSA', ...P256 }, true, ['sign', 'verify']);
    const pub = b64(new Uint8Array(await crypto.subtle.exportKey('raw', g.publicKey))), { d } = await crypto.subtle.exportKey('jwk', g.privateKey);
    return { v: WER, key: await rpc('push_init', { p_uid: uid, p_pub: pub, p_priv: d }) };
  }
  if (b.op === 'test') {
    const L = (await rpc('push_for', { p_rid: b.rid, p_uid: uid, p_own: true })).filter((s) => s.endpoint === b.endpoint);
    return { v: WER, res: await sendAll(L.map((s) => ({ s, p: 'test', m: note(b.t, b.b, b.url) }))) };
  }
  if (b.op === 'send') {
    const L = await rpc('push_for', { p_rid: b.rid, p_uid: uid, p_own: false }), I = (Array.isArray(b.items) ? b.items : []).slice(0, 200), jobs = [];
    for (const x of I) for (const s of L) if (x && s.person != null && s.person === x.p) jobs.push({ s, p: x.p, m: note(x.t, x.b, b.url) });
    return { v: WER, at: new Date().toISOString(), res: await sendAll(jobs) };
  }
  // właściciel ustawia nowe hasło kucharzowi, który go nie pamięta; hasło widzi raz, nigdzie go nie zapisuję
  if (b.op === 'haslo') {
    await rpc('pass_ok', { p_rid: b.rid, p_uid: uid, p_who: b.who });
    const Z = 'abcdefghjkmnpqrstuvwxyz23456789', c = [...crypto.getRandomValues(new Uint32Array(12))].map((n) => Z[n % Z.length]).join('');
    const pass = 'K' + c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8) + '7';
    const r = await fetch(BASE + '/auth/v1/admin/users/' + encodeURIComponent(b.who), { method: 'PUT', headers: HD, body: JSON.stringify({ password: pass }) });
    if (!r.ok) throw new Error('logowanie: ' + r.status);
    return { v: WER, pass };
  }
  return { error: 'nieznane polecenie' };
}
Deno.serve(async (req) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': req.headers.get('access-control-request-headers') || 'authorization, x-client-info, apikey, content-type', 'access-control-max-age': '86400' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  let o; try { const b = await req.json(), uid = await caller(req); o = uid ? await run(b || {}, uid) : { error: 'zaloguj się ponownie' }; } catch (e) { o = { error: cut((e && e.message) || e, 300) }; }
  return new Response(JSON.stringify(o), { headers: { ...cors, 'content-type': 'application/json' } });
});
