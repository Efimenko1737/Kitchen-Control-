/* Kitchen Control: start bez internetu i powiadomienia o grafiku.
   W pamięci telefonu trzyma tylko stronę programu i jej biblioteki, nigdy dane restauracji. Folder finanse i inne strony zostają poza tym. */
const C='kc-powloka-1',STALE=['supabase-2.120.1.js','exceljs-4.4.0.min.js'],PLIKI=['supabase-2.120.1.js','manifest.webmanifest','ikona-192.png'];
const zak=()=>new URL(self.registration.scope),reszta=u=>{const s=zak();return u.origin===s.origin&&u.pathname.startsWith(s.pathname)?u.pathname.slice(s.pathname.length):null},strona=u=>/^(index\.html)?$/.test(reszta(u)??'-'),adr=f=>new URL(f,zak()).href;
const zapisz=(k,r)=>caches.open(C).then(c=>c.put(k,r)).catch(()=>{});
/* instalacja nie może się wywrócić przez brak sieci albo miejsca, bo na niej stoją powiadomienia */
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all(['./',...PLIKI].map(f=>fetch(adr(f),{cache:'reload'}).then(r=>r.ok?zapisz(adr(f),r):0).catch(()=>{}))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('kc-powloka')&&k!==C).map(k=>caches.delete(k)))).catch(()=>{}).then(()=>self.clients.claim())));
/* strona: najpierw internet; gdy przez 5 s nie przyjdzie cała, ostatnia zapisana wersja, a pobieranie trwa dalej i zapisze nową na następny raz.
   Biblioteki z numerem wersji w nazwie nie zmieniają się nigdy: najpierw pamięć */
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url),st=q.mode==='navigate'&&strona(u),f=st?'./':reszta(u);if(!st&&!STALE.includes(f)&&!PLIKI.includes(f))return;const k=adr(f);
 const net=()=>fetch(q).then(async r=>{if(!r.ok)return r;const b=await r.blob(),z=()=>new Response(b,{headers:{'content-type':r.headers.get('content-type')||'text/html; charset=utf-8'}});await zapisz(k,z());return z()});
 e.respondWith((async()=>{if(STALE.includes(f)){const m=await caches.match(k);if(m)return m}
  const n=net();e.waitUntil(n.catch(()=>{}));const r=await Promise.race([n.catch(()=>null),new Promise(z=>setTimeout(z,5000,null))]);if(r&&r.status<500)return r;return await caches.match(k)||n})())});
const okna=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>L.filter(c=>strona(new URL(c.url))));
/* każda wiadomość musi się pokazać: ciche iPhone wyłącza */
self.addEventListener('push',e=>{let n={};try{n=e.data.json().notification||{}}catch(_){}
 e.waitUntil(Promise.all([self.registration.showNotification(String(n.title||'Kitchen Control'),{body:String(n.body||'Zajrzyj do swojego grafiku.'),lang:'pl',icon:'ikona-192.png',badge:'znaczek-96.png',data:{u:n.navigate||''}}),okna().then(L=>L.forEach(c=>c.postMessage({kc:'nowe'})))]))});
/* kliknięcie: otwarty program przechodzi do grafiku, zamknięty się otwiera; obce adresy nie działają */
self.addEventListener('notificationclick',e=>{e.notification.close();const s=self.registration.scope;let u=(e.notification.data||{}).u||'';if(!u.startsWith(s))u=s+'?t=grafik';
 e.waitUntil(okna().then(async L=>{for(const c of L)try{await c.focus();c.postMessage({kc:'otworz',u});return}catch(_){}return self.clients.openWindow(u)}))});
