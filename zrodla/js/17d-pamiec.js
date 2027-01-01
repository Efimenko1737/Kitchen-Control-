/* ---------- pamięć telefonu: ostatnio wczytane dane, żeby program otworzył się bez internetu ----------
   IndexedDB „kc”: klucz = konto + restauracja + rola + dostęp, więc po zmianie roli albo konta stare dane się nie pokażą.
   Po wylogowaniu i po utracie dostępu znikają. Zmiany czekające na wysłanie są osobno, w kolejce (18). */
const czasMax=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),ms))]);
const SNAP=(()=>{const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('kc',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))}),
 run=async(m,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error||q.error)})}finally{d.close()}},
 /* iPhone potrafi zawiesić pamięć: nigdy nie czekam na nią długo */cz=(p,x)=>czasMax(p,1500).catch(()=>x);
 return{get:k=>cz(run('readonly',s=>s.get(k)),null),set:(k,v)=>run('readwrite',s=>s.put(v,k)).catch(()=>{}),keys:()=>cz(run('readonly',s=>s.getAllKeys()),[]),del:k=>cz(run('readwrite',s=>s.delete(k))),clear:()=>cz(run('readwrite',s=>s.clear()))}})();
const snK=(u,r)=>u+':'+r.id+':'+r.role+':'+(Array.isArray(r.acc)?r.acc.slice().sort().join('.'):'');
/* szkice i drobne zapiski w localStorage mają na końcu nazwy klucza identyfikator restauracji. Po wylogowaniu nie zostaje nic oprócz ustawień samego urządzenia */
const LSU=/^kc_(new|ico|fso)$/,LSR=/_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:_bar)?$/,lsK=()=>{try{return Object.keys(localStorage).filter(k=>k.startsWith('kc_'))}catch(_){return[]}};
const lsCzysc=()=>{for(const k of lsK())if(!LSU.test(k))localStorage.removeItem(k)};
/* ile zmian czeka w tym urządzeniu na wysłanie, we wszystkich restauracjach */
const lsCzeka=()=>lsK().filter(k=>k.startsWith('kc_q_')).reduce((n,k)=>{try{return n+JSON.parse(localStorage.getItem(k)||'[]').length}catch(_){return n}},0);
/* zostają tylko dane restauracji, do których to konto ma teraz dostęp */
async function snKeep(u,rs){for(const k of lsK()){const m=LSR.exec(k);if(m&&!k.startsWith('kc_q_')&&!rs.some(r=>r.id===m[1]))localStorage.removeItem(k)}const L=new Set(rs.flatMap(r=>['d:','av:','g:','rv:'].map(x=>x+snK(u,r))));for(const k of await SNAP.keys())if(k!=='rs'&&!L.has(k))await SNAP.del(k)}
const snKiedy=t=>{const d=new Date(t),z=ymd(d);return(z===today()?'':dP(z)+', ')+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
