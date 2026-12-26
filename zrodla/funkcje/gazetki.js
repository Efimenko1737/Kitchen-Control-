// @ts-nocheck
// Kitchen Control 5.10: oferty z gazetek. Najwyżej raz na 20 godzin czyta publiczne strony gazetkowo.pl (kategorie spożywcze)
// i zapisuje tylko: sklep, nazwę, cenę, daty i adres strony w gazetce. Zdjęć ani całych stron nie kopiuje.
// Supabase → Edge Functions → Deploy a new function → Via Editor. Nazwa funkcji: gazetki. Wklej całość i kliknij Deploy function.
// Funkcja sama sprawdza, kto ją woła, więc opcja „Verify JWT” może być wyłączona. Potrzebuje tabeli z pliku sql/dodatek_510.sql.
const WER = 1, BASE = Deno.env.get('SUPABASE_URL'), ZR = 'https://www.gazetkowo.pl', WIEK = 20 * 36e5;
const KEY = (() => {
  try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'), v = k.default || Object.values(k)[0]; if (v) return v; } catch (_) { /* starszy projekt */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
})();
const HD = { apikey: KEY, 'content-type': 'application/json', ...(KEY.startsWith('sb_') ? {} : { authorization: 'Bearer ' + KEY }) };
const KAT = { warzywa: 'Warzywa', owoce: 'Owoce', mieso: 'Mięso', wedliny: 'Wędliny', 'ryby-i-owoce-morza': 'Ryby i owoce morza', nabial: 'Nabiał', jajka: 'Jajka', oleje: 'Oleje i oliwa', maka: 'Mąka', makaron: 'Makaron', ryz: 'Ryż', konserwy: 'Konserwy', 'przyprawy-i-ziola': 'Przyprawy i zioła' };
const SKL = ['selgros', 'makro', 'lidl', 'biedronka', 'kaufland', 'auchan', 'aldi', 'netto', 'carrefour', 'dino', 'polomarket', 'intermarche', 'eleclerc'];
const cut = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n), dzien = (s) => (/^\d{4}-\d\d-\d\d/.exec(String(s || '')) || [''])[0];

async function rest(path, o) {
  const r = await fetch(BASE + '/rest/v1/' + path, { headers: { ...HD, ...((o && o.headers) || {}) }, method: (o && o.method) || 'GET', body: o && o.body }), t = await r.text();
  if (!r.ok) throw new Error('baza: ' + r.status + ' ' + t.slice(0, 120));
  return t ? JSON.parse(t) : null;
}
// kto woła: tylko zalogowany właściciel, edytor albo podgląd. Rolę czytam jego własnym tokenem, tak jak robi to aplikacja: klucz serwera nie ma prawa do tabeli members
async function caller(req) {
  const a = req.headers.get('authorization') || ''; if (!/^Bearer ./i.test(a)) return null;
  const r = await fetch(BASE + '/auth/v1/user', { headers: { apikey: KEY, authorization: a } }); if (!r.ok) return null;
  const u = await r.json(); if (!u || !/^[0-9a-f-]{36}$/i.test(u.id || '')) return null;
  const m = await fetch(BASE + '/rest/v1/members?select=role&role=in.(owner,editor,viewer)&limit=1&user_id=eq.' + u.id, { headers: { apikey: req.headers.get('apikey') || KEY, authorization: a } });
  if (!m.ok) throw new Error('rola: ' + m.status);
  return (await m.json()).length ? u.id : null;
}
// próba po instalacji, bez logowania: tylko z jednorazowym kodem, który wcześniej ręcznie wpisano do tabeli (wiersz „proba”)
const proba = async (b) => typeof b.kod === 'string' && b.kod.length > 20 && ((await rest('gazetki?select=o&k=eq.proba'))[0] || { o: [] }).o[0] === b.kod;
// strona jest w Next.js: dane leżą w kawałkach self.__next_f.push([1,"…"]); składam je i wycinam jeden obiekt
function dane(h) {
  const a = h.indexOf('\\"categoryProducts\\":'), b = a < 0 ? -1 : h.lastIndexOf('self.__next_f.push([1,"', a); if (b > 0) h = h.slice(b);
  let f = ''; for (const m of h.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) try { f += JSON.parse(m[1]); } catch (_) { /* inny kawałek */ }
  const i = f.indexOf('"categoryProducts":'), j = i < 0 ? -1 : f.indexOf('{', i); if (j < 0) return null;
  for (let k = j, d = 0, s = false; k < f.length; k++) {
    const c = f[k]; if (s) { if (c === '\\') k++; else if (c === '"') s = false; continue; }
    if (c === '"') s = true; else if (c === '{' || c === '[') d++; else if ((c === '}' || c === ']') && !--d) try { return JSON.parse(f.slice(j, k + 1)); } catch (_) { return null; }
  }
  return null;
}
// jedna oferta: [sklep, kategoria, nazwa, cena, jednostka, do, uwaga, od, dawna cena, adres strony w gazetce]
function oferta(e, kat, skl) {
  const s = (e && e.retailer) || {}, n = cut(e && e.name, 120), p = Math.round(+(e && e.price) * 100) / 100, d = dzien(e && e.endAt), a = +(e && e.oldPrice) || 0;
  if (s.slug !== skl || !n || !(p >= 0.05) || !d || e.forAdults) return null;
  const g = String(e.newspaperId || ''), z = String((e.newspaperImage && e.newspaperImage.id) || ''), ok = /^[\w-]{8,60}$/;
  return [cut(s.name, 30), KAT[kat], n, p, '', d, '', dzien(e.startAt), a > p ? Math.round(a * 100) / 100 : 0, ok.test(g) ? skl + '/' + g + (ok.test(z) ? '?imageId=' + z : '') : ''];
}
const chw = (ms) => new Promise((r) => setTimeout(r, ms));
// gdy strona prosi o wolniej albo na chwilę nie działa: jeszcze dwie próby, za każdym razem po dłuższej przerwie
async function strona(u, n = 0) {
  const r = await fetch(ZR + u, { headers: { 'user-agent': 'KitchenControl/1.0 (+https://efimenko1737.github.io/Kitchen-Control-/)', accept: 'text/html', 'accept-language': 'pl' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return ''; if (r.ok) return await r.text();
  await r.body?.cancel(); if (n < 2 && (r.status === 429 || r.status >= 500)) { await chw(1500 * (n + 1)); return strona(u, n + 1); }
  throw new Error('gazetkowo ' + r.status);
}
// najpierw strona kategorii (jakie sklepy mają tu oferty), potem spokojnie, jedna po drugiej, po jednej stronie na sklep
async function czytaj(kat) {
  const h = await strona('/produkty/spozywcze/' + kat); if (!dane(h)) throw new Error('gazetkowo zmieniło stronę');
  const ma = new Set([...h.matchAll(/href="\/produkty\/spozywcze\/([a-z-]+)\/([a-z0-9-]+)"/g)].filter((m) => m[1] === kat).map((m) => m[2])), S = SKL.filter((s) => ma.has(s)), O = new Map(), zle = [];
  for (const s of S) {
    await chw(200);
    try { const x = dane(await strona('/produkty/spozywcze/' + kat + '/' + s)); for (const e of (x && x.elements) || []) { const o = oferta(e, kat, s); if (o) O.set([o[0], o[2].toLowerCase(), o[3], o[5]].join('|'), o); } } catch (e) { zle.push([s, cut(e && e.message, 60)]); }
  }
  if (S.length && zle.length === S.length) throw new Error('gazetkowo nie odpowiada: ' + zle[0][1]);
  return { o: [...O.values()], zle };
}
async function run(b) {
  if (!b.k) return { v: WER, K: Object.keys(KAT), L: await rest('gazetki?select=k,at,o&k=neq.proba') };
  if (!KAT[b.k]) return { error: 'nieznana kategoria' };
  const x = (await rest('gazetki?select=k,at,o,pr&k=eq.' + b.k))[0], t = Date.now(), w = (s) => t - new Date(s || 0).getTime();
  if (x && (w(x.at) < WIEK || w(x.pr) < 12e4)) return { v: WER, k: x.k, at: x.at, o: x.o };
  const zap = (o) => rest('gazetki?on_conflict=k', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([o]) });
  await zap({ k: b.k, pr: new Date(t).toISOString(), at: (x && x.at) || null, o: (x && x.o) || [] });
  // sklep, którego strona akurat nie odpowiedziała, zostaje ze starymi ofertami, a za godzinę można spróbować znowu
  const { o, zle } = await czytaj(b.k), n = Date.now(), at = new Date(zle.length ? n - WIEK + 36e5 : n).toISOString(), z = new Set(zle.map((y) => y[0]));
  for (const y of (x && x.o) || []) if (z.has(String(y[9] || '').split('/')[0])) o.push(y);
  await zap({ k: b.k, pr: new Date(n).toISOString(), at, o });
  return { v: WER, k: b.k, at, o, zle };
}
Deno.serve(async (req) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': req.headers.get('access-control-request-headers') || 'authorization, x-client-info, apikey, content-type', 'access-control-max-age': '86400' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  let o; try { const b = await req.json(); o = b && (await caller(req) || await proba(b)) ? await run(b) : { error: 'zaloguj się ponownie' }; } catch (e) { o = { error: cut((e && e.message) || e, 200) }; }
  return new Response(JSON.stringify(o), { headers: { ...cors, 'content-type': 'application/json' } });
});
