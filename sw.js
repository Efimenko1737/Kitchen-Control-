/* Kitchen Control: powiadomienia o grafiku. Nic nie zapisuje w pamięci telefonu i nie pośredniczy w ładowaniu strony. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const okna=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>L.filter(c=>{const s=new URL(self.registration.scope),u=new URL(c.url);return u.origin===s.origin&&/^(index\.html)?$/.test(u.pathname.slice(s.pathname.length))&&u.pathname.startsWith(s.pathname)}));
/* każda wiadomość musi się pokazać: ciche iPhone wyłącza */
self.addEventListener('push',e=>{let n={};try{n=e.data.json().notification||{}}catch(_){}
 e.waitUntil(Promise.all([self.registration.showNotification(String(n.title||'Kitchen Control'),{body:String(n.body||'Zajrzyj do swojego grafiku.'),lang:'pl',icon:'ikona-192.png',badge:'znaczek-96.png',data:{u:n.navigate||''}}),okna().then(L=>L.forEach(c=>c.postMessage({kc:'nowe'})))]))});
/* kliknięcie: otwarty program przechodzi do grafiku, zamknięty się otwiera; obce adresy nie działają */
self.addEventListener('notificationclick',e=>{e.notification.close();const s=self.registration.scope;let u=(e.notification.data||{}).u||'';if(!u.startsWith(s))u=s+'?t=grafik';
 e.waitUntil(okna().then(async L=>{for(const c of L)try{await c.focus();c.postMessage({kc:'otworz',u});return}catch(_){}return self.clients.openWindow(u)}))});
