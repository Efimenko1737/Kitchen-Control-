/* ---------- pamięć telefonu: ostatnio wczytane dane, żeby program otworzył się bez internetu ----------
   IndexedDB „kc”: klucz = konto + restauracja + rola + dostęp, więc po zmianie roli albo konta stare dane się nie pokażą.
   Po wylogowaniu i po utracie dostępu znikają. Zmiany czekające na wysłanie są osobno, w kolejce (18). */
const czasMax=(p,ms)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),ms))]);
const SNAP=(()=>{const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('kc',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))}),
 run=async(m,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('s',m),q=f(t.objectStore('s'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error||q.error)})}finally{d.close()}},
 /* iPhone potrafi zawiesić pamięć: nigdy nie czekam na nią długo */cz=(p,x)=>czasMax(p,1500).catch(()=>x);
 return{get:k=>cz(run('readonly',s=>s.get(k)),null),set:(k,v)=>run('readwrite',s=>s.put(v,k)).catch(()=>{}),keys:()=>cz(run('readonly',s=>s.getAllKeys()),[]),del:k=>cz(run('readwrite',s=>s.delete(k))),clear:()=>cz(run('readwrite',s=>s.clear()))}})();
const snK=(u,r)=>u+':'+r.id+':'+r.role+':'+(Array.isArray(r.acc)?r.acc.slice().sort().join('.'):'');
/* zostają tylko dane restauracji, do których to konto ma teraz dostęp */
async function snKeep(u,rs){const L=new Set(rs.flatMap(r=>['d:','av:'].map(x=>x+snK(u,r))));for(const k of await SNAP.keys())if(k!=='rs'&&!L.has(k))await SNAP.del(k)}
const snKiedy=t=>{const d=new Date(t),z=ymd(d);return(z===today()?'':dP(z)+', ')+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
