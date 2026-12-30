/* ---------- Supabase: logowanie, restauracje, adapter bazy ---------- */
const SB_URL='https://xavtzfpmzruxzrktlyip.supabase.co',SB_KEY='sb_publishable_z3Jjp8I0aO6Cv70VXKD2Bg_bXZzM7N3';   // ← wklej: Project URL oraz anon (publishable) key z Supabase → Project Settings → API
let SB=null,SBMODE=false,SBR=null,SBCH=[];
const sbEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---------- zapis: kolejka na brak internetu; scalanie zmian dwóch osób jest w 17c ---------- */
const netErr=e=>{const c=String(e&&e.code||''),m=String(e&&e.message||e||'');return navigator.onLine===false||!c||/^PGRST(00[0-3]|30[13])$/.test(c)||/^(57|53|08)/.test(c)||/failed to fetch|networkerror|load failed|timeout|jwt expired/i.test(m)};
function sbDbx(sb,rid,hooks){
 const T=()=>sb.from('docs'),srv=new Map(),ver=new Map(),vt=x=>Date.parse(x)||0,QK='via_q_'+rid,TAB=uid(),ODD=new Set(),sent=new Map(),chain=new Map();let Q=new Map(),rt=false,offline=false,last=0,timer=0,busy=0,pulling=null;
 /* każda karta przeglądarki ma w kolejce swoje wpisy [ścieżka, zmiana, karta]; zamek Web Locks mówi, które karty jeszcze żyją */
 const QL=()=>{try{const L=JSON.parse(localStorage.getItem(QK)||'[]');return Array.isArray(L)?L:[]}catch(_){return[]}};
 try{if(navigator.locks)navigator.locks.request('kc_t_'+TAB,()=>new Promise(()=>{})).catch(()=>{})}catch(_){}
 async function adopt(){if(!QL().some(x=>x[2]!==TAB))return;let zy=null;try{zy=new Set((await navigator.locks.query()).held.map(x=>x.name))}catch(_){}
  let n=0;for(const[p,e,t]of QL()){if(t===TAB||ODD.has(t)||t&&zy&&zy.has('kc_t_'+t))continue;const q=Q.get(p);n++;/* ta sama ścieżka w obu kartach: moja zmiana na wierzch tamtej */Q.set(p,!q?e:{op:q.op,data:q.op==='set'&&e.op==='set'?mergeDoc(q.base,q.data,e.data):q.data,base:e.base})}
  for(const x of QL())if(x[2]!==TAB&&!(x[2]&&zy&&zy.has('kc_t_'+x[2])))ODD.add(x[2]);if(n)saveQ()}
 let snT=0,snD=false,snA=0;/* snA: z kiedy są dane otwarte z pamięci telefonu */
 const st=()=>hooks.state({q:Q.size,busy,rt,offline,at:offline?snA||last:0});
 const snap=()=>{snD=false;clearTimeout(snT);if(hooks.snap&&srv.size&&last)SNAP.set('d:'+hooks.snap,{t:last,L:[...srv].filter(([p])=>!p.startsWith('log/')).map(([p,d])=>[p,d,ver.get(p)||0])})},snLater=()=>{snD=true;clearTimeout(snT);snT=setTimeout(snap,2500)};
 const saveQ=()=>{const L=[...QL().filter(x=>x[2]!==TAB&&!ODD.has(x[2])),...[...Q].map(([p,e])=>[p,e,TAB])];try{L.length?localStorage.setItem(QK,JSON.stringify(L)):localStorage.removeItem(QK)}catch(_){if(Q.size&&hooks.full)hooks.full()}st()};
 const chunks=(L,n)=>{const o=[];for(let i=0;i<L.length;i+=n)o.push(L.slice(i,i+n));return o};
 /* czas z losowymi mikrosekundami: dwa zapisy z tej samej chwili nie mogą wyglądać tak samo */const row=(path,data)=>({restaurant_id:rid,path,data,updated_at:new Date().toISOString().slice(0,-1)+String(Math.random()*1000|0).padStart(3,'0')+'Z'});
 const retry=()=>{clearTimeout(timer);if(Q.size)timer=setTimeout(flush,offline?12000:3000)};
 function enq(path,op,data){const q=Q.get(path);Q.set(path,{op,data:op==='set'?clone(data):null,base:q?q.base:(srv.has(path)?srv.get(path):null)})}
 const mark=(p,d)=>{const a=sent.get(p)||[];a.push(canon(d));sent.set(p,a.slice(-6))};
 /* jeden dokument: zapis przechodzi tylko wtedy, gdy nikt go nie zmienił od odczytu; inaczej czytam i łączę jeszcze raz */
 async function cas(p,e,c){for(let n=0;n<8;n++){const d=c?mergeDoc(e.base,e.data,c.data):e.data;if(c&&same(d,c.data)){ver.set(p,vt(c.updated_at));return d}const r=row(p,d);mark(p,d);
   const x=!c?await T().insert(r).select('path,updated_at'):!c.updated_at?await T().upsert(r).select('path,updated_at'):await T().update({data:d,updated_at:r.updated_at}).eq('restaurant_id',rid).eq('path',p).eq('updated_at',c.updated_at).select('path,updated_at');
   if(x.error&&x.error.code!=='23505')throw x.error;if(!x.error&&x.data&&x.data.length){ver.set(p,vt(x.data[0].updated_at));return d}
   const y=await T().select('path,data,updated_at').eq('restaurant_id',rid).eq('path',p);if(y.error)throw y.error;const c2=y.data[0]||null;/* nic się nie zmieniło, a zapis nie przeszedł: niech baza powie dlaczego */if(c&&c2&&c2.updated_at===c.updated_at)break;c=c2}
  const d=c?mergeDoc(e.base,e.data,c.data):e.data,r=row(p,d);mark(p,d);const{error}=await T().upsert(r);if(error)throw error;ver.set(p,vt(r.updated_at));return d}
 const ck={cook:['cook_pull','cook_save'],supplier:['supplier_pull','supplier_save']}[hooks.role];
 async function push(paths){const ent=paths.map(p=>[p,Q.get(p)]).filter(x=>x[1]);if(!ent.length)return'ok';busy++;st();
  try{if(ck){for(const[p,e]of ent){const{error}=await sb.rpc(ck[1],{p_rid:rid,p_path:p,p_data:e.op==='del'?null:e.data});if(error)throw error;e.op==='del'?srv.delete(p):srv.set(p,e.data);if(Q.get(p)===e)Q.delete(p)}offline=false;busy--;saveQ();return'ok'}
   const cur=new Map(),need=ent.filter(([,e])=>e.op==='set').map(x=>x[0]);
   for(const c of chunks(need,60)){const{data,error}=await T().select('path,data,updated_at').eq('restaurant_id',rid).in('path',c);if(error)throw error;for(const r of data)cur.set(r.path,r)}
   const S=ent.filter(([,e])=>e.op==='set'),ups=S.map(([p,e])=>{const s=cur.get(p);return[p,s?mergeDoc(e.base,e.data,s.data):e.data,e]}),del=ent.filter(([,e])=>e.op==='del');
   if(S.length<13)await Promise.all(ups.map(async x=>{x[1]=await cas(x[0],x[2],cur.get(x[0])||null)}));else for(const[p,d]of ups)mark(p,d);
   if(S.length>12)for(const c of chunks(ups,50)){const R=c.map(([p,d])=>row(p,d)),{error}=await T().upsert(R);if(error)throw error;for(const r of R)ver.set(r.path,vt(r.updated_at))}
   for(const c of chunks(del,60)){const{error}=await T().delete().eq('restaurant_id',rid).in('path',c.map(x=>x[0]));if(error)throw error}
   const ch=[];for(const[p,d,e]of ups){srv.set(p,d);const n=Q.get(p);if(n===e){Q.delete(p);if(!same(d,e.data)){ch.push([p,d]);const z=cur.get(p);if(z&&e.base&&!same(z.data,e.base)&&hooks.merged)hooks.merged(p,e.base,z.data)}}else if(n)n.base=d}
   for(const[p,e]of del){srv.delete(p);const n=Q.get(p);if(n===e)Q.delete(p);else if(n)n.base=null}
   offline=false;busy--;saveQ();snD=true;if(ch.length)hooks.apply(ch);return'ok'}
  catch(err){busy--;if(netErr(err)){offline=true;if(/jwt/i.test(err.message||''))try{await sb.auth.refreshSession()}catch(_){}st();retry();return'queued'}
   if(ent.length>1){let bad=0;for(const[p]of ent)try{await push([p])}catch(_){bad++}const e2=new Error(err.message);e2.code=err.code;e2.bad=bad;if(bad)throw e2;return'ok'}
   const ch=[];for(const[p,e]of ent)if(Q.get(p)===e){Q.delete(p);ch.push([p,srv.get(p)??null])}saveQ();hooks.apply(ch);throw err}}
 const seq=(path,f)=>{const p=(chain.get(path)||Promise.resolve()).then(f,f);chain.set(path,p.catch(()=>{}));return p};
 function write(path,op,data){enq(path,op,data);saveQ();return seq(path,()=>push([path]))}
 async function flush(){clearTimeout(timer);if(!Q.size)return'ok';let r='ok';for(const c of chunks([...Q.keys()],50)){try{r=await push(c)}catch(e){hooks.refused(e)}if(r==='queued')break}return r}
 async function bulk(jobs,prog){for(const[path,op,data]of jobs)enq(path,op,data);saveQ();let done=0,fail=0,queued=false;const L=[...new Set(jobs.map(j=>j[0]))];
  for(const c of chunks(L,50)){if(!queued)try{if(await push(c)==='queued')queued=true}catch(e){fail+=e.bad||c.length}done+=c.length;if(prog)prog(done,L.length)}return{fail,queued}}
 async function fetchAll(){const m=new Map();if(ck){const{data,error}=await sb.rpc(ck[0],{p_rid:rid});if(error)throw error;for(const r of data||[])m.set(r.path,r.data);return m}for(let a=0;;){const{data,error}=await T().select('path,data,updated_at').eq('restaurant_id',rid).not('path','like','backups/%').not('path','like','log/%').order('path').range(a,a+999);if(error)throw error;if(!data.length)break;for(const r of data){m.set(r.path,r.data);ver.set(r.path,vt(r.updated_at))}a+=data.length}
  const{data,error}=await T().select('path,data').eq('restaurant_id',rid).like('path','log/%').order('path',{ascending:false}).range(0,199);if(error)throw error;for(const r of data)m.set(r.path,r.data);return m}
 /* zapisy kucharzy i przedstawicieli idą przez funkcje serwera, które mogą nie zmieniać updated_at, więc najnowsze z nich pobieram zawsze */
 const FRE={ord:8,inv:8,waste:8,prod:8,tick:20,avail:40,'bar-ord':8,'bar-inv':8,'bar-waste':8};
 /* kolejne odświeżenia: najpierw sama lista ścieżek z czasem zmiany, potem tylko dokumenty, które się zmieniły */
 async function fetchNew(){const L=new Map();for(let a=0;;){const{data,error}=await T().select('path,updated_at').eq('restaurant_id',rid).not('path','like','backups/%').not('path','like','log/%').order('path').range(a,a+999);if(error)throw error;if(!data.length)break;for(const r of data)L.set(r.path,vt(r.updated_at));a+=data.length}
  const by={};for(const p of L.keys()){const c=p.slice(0,p.indexOf('/'));if(FRE[c])(by[c]=by[c]||[]).push(p)}const fre=new Set(Object.entries(by).flatMap(([c,a])=>a.sort().slice(-FRE[c]))),need=[...L].filter(([p,t])=>!srv.has(p)||!t||ver.get(p)!==t||fre.has(p)).map(x=>x[0]);if(need.length>400)return fetchAll();const m=new Map();for(const p of L.keys())if(srv.has(p))m.set(p,srv.get(p));
  for(const c of chunks(need,60)){const{data,error}=await T().select('path,data,updated_at').eq('restaurant_id',rid).in('path',c);if(error)throw error;for(const r of data){m.set(r.path,r.data);ver.set(r.path,vt(r.updated_at))}}return m}
 function pull(){return pulling||(pulling=(async()=>{await adopt();const t0=new Map([...Q].map(([p,e])=>[p,e])),m=await(ck||!srv.size?fetchAll():fetchNew()),ch=[];
   for(const[p,d]of m)if(!srv.has(p)||!same(srv.get(p),d)){srv.set(p,d);const q=Q.get(p);ch.push([p,q?(q.op==='del'?null:mergeDoc(q.base,q.data,d)):d])}
   for(const p of [...srv.keys()])if(!m.has(p)&&!Q.has(p)&&!t0.has(p)&&!p.startsWith('log/')){srv.delete(p);ch.push([p,null])}
   last=Date.now();offline=false;snA=0;if(ch.length)hooks.apply(ch);st();snLater();if(Q.size)flush()})().finally(()=>{pulling=null}))}
 const resync=()=>pull().catch(e=>{if(netErr(e)){offline=true;st()}});
 /* bez internetu: dane z ostatniego razu, a na nich moje zmiany z kolejki */
 async function restore(){if(srv.size||!hooks.snap)return false;const s=await SNAP.get('d:'+hooks.snap);if(srv.size||!s||!Array.isArray(s.L)||!s.L.length)return false;const ch=[];for(const[p,d,v]of s.L){srv.set(p,d);if(v)ver.set(p,v);const q=Q.get(p);ch.push([p,q?(q.op==='del'?null:mergeDoc(q.base,q.data,d)):d])}for(const[p,q]of Q)if(!srv.has(p)&&q.op==='set')ch.push([p,q.data]);offline=true;snA=s.t||0;hooks.apply(ch);st();retry();return true}
 function live(){document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&snD)snap()});if(!ck){const ch=sb.channel('docs-'+rid+'-'+Math.random().toString(36).slice(2)).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'restaurant_id=eq.'+rid},pl=>{const gone=pl.eventType==='DELETE',rec=gone?pl.old:pl.new;if(!rec||typeof rec.path!=='string'||rec.path.startsWith('backups/')||(rec.restaurant_id&&rec.restaurant_id!==rid))return;const p=rec.path;
    if(gone){srv.delete(p);ver.delete(p);if(!Q.has(p))hooks.apply([[p,null]]);return}
    if(rec.data===undefined){clearTimeout(live.t);live.t=setTimeout(resync,500);return}
    const a=sent.get(p),c=a?a.indexOf(canon(rec.data)):-1;if(c>=0){const more=c<a.length-1;sent.set(p,a.slice(c+1));if(!more&&!Q.has(p))srv.set(p,rec.data);return}
    srv.set(p,rec.data);if(rec.updated_at)ver.set(p,vt(rec.updated_at));if(!Q.has(p))hooks.apply([[p,rec.data]])}).subscribe(s=>{rt=s==='SUBSCRIBED';st();if(rt)setTimeout(resync,2500)});SBCH.push(ch)}
  const wake=()=>{if(document.visibilityState!=='hidden'&&Date.now()-last>8000)resync()};document.addEventListener('visibilitychange',wake);addEventListener('focus',wake);addEventListener('online',()=>{offline=false;resync()});addEventListener('offline',()=>{offline=true;st()});
  setInterval(()=>{if(document.visibilityState!=='hidden'&&Date.now()-last>(rt?300000:ck?120000:45000))resync()},15000)}
 return{pull,resync,restore,live,flush,bulk,adopt,pending:()=>Q.size,known:p=>srv.get(p),
  /* wszystkie dokumenty razem z tym, co jeszcze czeka na wysłanie */
  all(){const m=new Map(srv);for(const[p,e]of Q)e.op==='del'?m.delete(p):m.set(p,mergeDoc(e.base,e.data,srv.get(p)));return m},
  overlay(){const ch=[];for(const[p,e]of Q)ch.push([p,e.op==='del'?null:mergeDoc(e.base,e.data,srv.get(p))]);if(ch.length)hooks.apply(ch)},
  async paths(prefix){const{data,error}=await T().select('path').eq('restaurant_id',rid).like('path',prefix+'%').order('path').range(0,999);if(error)throw error;return data.map(r=>r.path)},
  async raw(path){const{data,error}=await T().select('data').eq('restaurant_id',rid).eq('path',path).maybeSingle();if(error)throw error;return data?data.data:null},
  async rawSet(path,d){const{error}=await T().upsert(row(path,d));if(error)throw error},
  async rawDel(L){for(const c of chunks(L,60)){const{error}=await T().delete().eq('restaurant_id',rid).in('path',c);if(error)throw error}},
  doc:path=>({set:o=>write(path,'set',o),delete:()=>write(path,'del')})}}
/* --- nakładka logowania --- */
const ovEl=()=>$('sbOv');
function ov(html){const o=ovEl();o.innerHTML='<div class="sbBox">'+html+'</div>';o.classList.remove('hide')}
function ovMsg(t,bad){const m=document.querySelector('#sbOv .sbMsg');if(m){m.textContent=t||'';m.className='sbMsg '+(bad?'up':'muted')}}
const sbErr=e=>{const m=(e&&(e.message||e.error_description))||'Błąd';return e&&e.code==='42501'||/row-level security|forbidden|permission denied/i.test(m)?'Brak uprawnień do zapisu — zmiana cofnięta':/failed to fetch|networkerror|load failed/i.test(m)?'brak internetu':/bad role|members_role_check|invites_role_check|new_supplier_invite|supplier_(pull|save)|could not find the function/i.test(m)?'Ta rola wymaga jednorazowej migracji: uruchom w Supabase plik migracja_role.sql':/already member/i.test(m)?'To konto już należy do tej restauracji':/unknown supplier/i.test(m)?'Ten dostawca nie ma jeszcze produktów w bazie':/Invalid login/i.test(m)?'Nieprawidłowy e-mail lub hasło. Nie pamiętasz hasła? Poproś szefa, ustawi Ci nowe (Dane → Zespół)':/already registered/i.test(m)?'Ten e-mail ma już konto — kliknij „Zaloguj”':/Email not confirmed/i.test(m)?'Potwierdź e-mail (link w skrzynce) i zaloguj się ponownie':/invalid code/i.test(m)?'Nieprawidłowy kod zaproszenia':/at least|weak|short/i.test(m)?'Hasło jest za krótkie (min. 6 znaków)':m};
function sbAuthUI(){return new Promise(res=>{
 ov('<h2>Kitchen Control</h2><p class="muted">'+(invCode()?'Masz zaproszenie. Załóż konto (e-mail i własne hasło) albo zaloguj się, jeśli już je masz.':'Zaloguj się, aby wejść do swojej restauracji.')+'</p><label>E-mail<input id="sbE" type="email" autocomplete="username"></label><label>Hasło<input id="sbP" type="password" autocomplete="current-password"></label><p class="sbMsg muted"></p><div class="row">'+(invCode()?'<button class="b" id="sbUp">Załóż konto</button><button class="b s" id="sbIn">Mam już konto</button>':'<button class="b" id="sbIn">Zaloguj</button><button class="b s" id="sbUp">Załóż konto</button>')+'</div>');
 const go=async up=>{const email=$('sbE').value.trim(),password=$('sbP').value;if(!email||!password){ovMsg('Podaj e-mail i hasło',1);return}ovMsg('…');
  try{if(up){const{data,error}=await SB.auth.signUp({email,password});if(error)throw error;if(data.session)return res();ovMsg('Konto utworzone. Jeśli Supabase wymaga potwierdzenia, kliknij link w e-mailu, potem „Zaloguj”.')}
   else{const{error}=await SB.auth.signInWithPassword({email,password});if(error)throw error;res()}}catch(e){ovMsg(sbErr(e),1)}};
 $('sbIn').onclick=()=>go(false);$('sbUp').onclick=()=>go(true);$('sbP').onkeydown=e=>{if(e.key==='Enter')go(false)}})}
/* acc = co widzi pracownik; kolumny nie ma, dopóki baza nie dostanie dodatku 6.4 */
async function sbMine(uid){let{data,error}=await SB.from('members').select('role,acc,restaurants(id,name)').eq('user_id',uid);if(error&&/\bacc\b/.test((error.message||'')+(error.details||'')))({data,error}=await SB.from('members').select('role,restaurants(id,name)').eq('user_id',uid));if(error)throw error;return(data||[]).filter(x=>x.restaurants).map(x=>({id:x.restaurants.id,name:x.restaurants.name,role:x.role,...('acc'in x?{acc:x.acc}:{})}))}
const ROLEPL={owner:'właściciel',editor:'edytor',cook:'pracownik',viewer:'podgląd',supplier:'przedstawiciel dostawcy'};
function sbPickUI(rs,email){return new Promise(res=>{const ic=invCode();
 const one=ic&&!rs.length;/* nowa osoba z linku: tylko jeden przycisk */
 ov('<h2>'+(one?'Masz zaproszenie':'Wybierz restaurację')+'</h2><p class="muted">'+sbEsc(email||'')+'</p>'+(one?'':rs.length?rs.map((r,i)=>'<button class="b s sbRow" data-i="'+i+'">'+sbEsc(r.name)+' <span class="muted">· '+ROLEPL[r.role]+'</span></button>').join(''):'<p class="muted">Nie należysz jeszcze do żadnej restauracji.</p>')+
  '<div class="'+(ic?'hide':'')+'"><h3>Nowa restauracja</h3><label>Nazwa<input id="sbN"></label><button class="b" id="sbNew">Utwórz</button></div>'+
  '<div class="'+(one?'hide':'')+'"><h3>Dołącz kodem zaproszenia</h3><label>Kod<input id="sbC" autocapitalize="off" value="'+sbEsc(ic)+'"></label></div><button class="b" id="sbJoin">Dołącz</button><p class="sbMsg muted"></p><button class="b s" id="sbOut">Wyloguj</button>');
 document.querySelectorAll('#sbOv .sbRow').forEach(b=>b.onclick=()=>res(rs[+b.dataset.i]));
 $('sbOut').onclick=()=>res('out');
 $('sbNew').onclick=async()=>{const name=$('sbN').value.trim();if(!name){ovMsg('Podaj nazwę',1);return}ovMsg('…');try{const{data,error}=await SB.rpc('create_restaurant',{p_name:name});if(error)throw error;res({id:data,name,role:'owner'})}catch(e){ovMsg(sbErr(e),1)}};
 $('sbJoin').onclick=async()=>{const c=$('sbC').value.trim();if(!c){ovMsg('Wpisz kod',1);return}ovMsg('…');try{const{data,error}=await SB.rpc('join_restaurant',{p_code:c});if(error)throw error;try{sessionStorage.removeItem('via_kod')}catch(_){}const{data:{session}}=await SB.auth.getSession();const l=await sbMine(session.user.id);res(l.find(r=>r.id===data)||'again')}catch(e){ovMsg(sbErr(e),1)}}})}
/* każda karta przeglądarki pamięta swoją restaurację, więc dwie naraz się nie mieszają */
let SBL=[];const sbSes=v=>{try{if(v!==undefined)v?sessionStorage.setItem('via_sb_last',v):sessionStorage.removeItem('via_sb_last');return sessionStorage.getItem('via_sb_last')}catch(_){return null}};
async function sbGate(){for(;;){
 /* bez internetu: kto był zalogowany i do czego miał dostęp, pamięta telefon (17d) */const sn=await SNAP.get('rs'),brak=()=>navigator.onLine===false;let session=null,se=null;try{const x=await czasMax(SB.auth.getSession(),brak()?2000:7000);session=x.data.session;se=x.error||null}catch(e){se=e}
 if(!session&&sn&&(brak()||se&&netErr(se)))session={user:{id:sn.uid,email:sn.email},z:1};if(!session){await sbAuthUI();continue}
 let rs;try{rs=await czasMax(sbMine(session.user.id),session.z?3000:9000);SNAP.set('rs',{uid:session.user.id,email:session.user.email,rs}).then(()=>snKeep(session.user.id,rs))}catch(e){if(netErr(e)&&sn&&sn.uid===session.user.id&&sn.rs&&sn.rs.length)rs=sn.rs;else if(netErr(e)){ov('<h2>Brak internetu</h2><p>Otwórz program raz z internetem. Potem receptury i ostatnie dane otworzą się też bez sieci.</p><button class="b" data-act="reload">Spróbuj ponownie</button>');addEventListener('online',()=>location.reload(),{once:true});await new Promise(()=>{})}else{ov('<h2>Błąd bazy</h2><p class="up">'+sbEsc(sbErr(e))+'</p><p class="muted">Czy uruchomiono schema.sql w Supabase?</p><button class="b" data-act="reload">Odśwież</button>');await new Promise(()=>{})}}
 let force=false;try{force=sessionStorage.getItem('via_sb_force')==='1';sessionStorage.removeItem('via_sb_force')}catch(_){}
 SBL=rs;/* r = restauracja z klikniętego powiadomienia */const fr=new URLSearchParams(location.search).get('r'),last=rs.some(r=>r.id===fr)?fr:sbSes()||localStorage.getItem('via_sb_last');let pick=force||invCode()?null:(rs.find(r=>r.id===last)||(rs.length===1?rs[0]:null));
 if(!pick)pick=await sbPickUI(rs,session.user.email);
 if(pick==='out'){await SB.auth.signOut();continue}if(pick==='again')continue;
 pick.email=session.user.email;pick.uid=session.user.id;return pick}}
async function sbStart(){
 if(!SB_URL||!SB_KEY)return false;
 SBMODE=true;
 if(!window.supabase){ov('<h2>Brak połączenia</h2><p class="up">Nie udało się załadować biblioteki Supabase (sprawdź internet).</p><button class="b" data-act="reload">Spróbuj ponownie</button>');return false}
 SB=window.supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:true,autoRefreshToken:true}});
 P=new PMap();MAP={};FC={};NOP={};PR={};ITEMS={};RECIPES.length=0;RP=null;SET={...SETD};X2=X20();
 SBR=await sbGate();localStorage.setItem('via_sb_last',SBR.id);sbSes(SBR.id);shared=true;READY=false;
 dbx=sbDbx(SB,SBR.id,{role:SBR.role,snap:SBR.uid?snK(SBR.uid,SBR):'',apply:applyRaw,full:()=>{if(Date.now()-(sbStart.f||0)<60000)return;sbStart.f=Date.now();toast('Pamięć przeglądarki jest pełna. Zmiany wyślę, ale nie zamykaj tej karty, dopóki nie zobaczysz „Zapisano”',9000)},merged:dwoje,state:s=>{SAVEST=s;syncUI()},refused:e=>toast(sbErr(e))});isOwner=SBR.role==='owner';
 setRole(['cook','viewer','supplier'].includes(SBR.role)?SBR.role:'manager');
 $('sbWho').textContent=SBR.name+' · '+ROLEPL[SBR.role];$('sbWho').classList.remove('hide');$('sbCard').classList.remove('hide');sbCard();
 SB.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT')SNAP.clear().then(()=>location.reload())});
 return true}
/* dodatek do bazy: raz uruchamiany w Supabase; aplikacja sama sprawdza, czy już jest */
const SQLV5=/*{sql/dodatek_v5.sql}*/'',SQL64=/*{sql/dodatek_64.sql}*/'',SQL72=/*{sql/dodatek_72.sql}*/'';let SQL5=null,SQL7=null;
const noFn=e=>!!e&&/could not find|does not exist|PGRST202/i.test((e.message||'')+(e.code||''));
async function sqlV5(){const el=$('sbSql');if(!el||!SBR||SBR.role!=='owner')return;if(SQL5===null)try{const{error}=await SB.rpc('grafik_pull',{p_rid:SBR.id});SQL5=!noFn(error);if(accDb()){const r=await SB.rpc('sees_money',{p_rid:SBR.id});if(!r.error||noFn(r.error)){SQL7=!r.error;if(SQL7)sbTeam()}}else SQL7=false}catch{return}
 const e=$('sbSql');if(e)e.innerHTML=SQL5&&accDb()&&SQL7!==false?'':`<h3>Dodatek do bazy</h3><p>${SQL5&&accDb()?'Po nim kod zaproszenia przestaje działać po 7 dniach, pracownik poprawia tylko własne wpisy z ostatniej doby, a właścicielowi lokalu możesz dać podgląd wyniku i grafiku bez prawa zmian.':SQL5?'Po nim każdy pracownik widzi tylko to, co mu zaznaczysz: sam grafik, receptury, ciasto, zamówienia albo bar. Teraz każdy zaproszony widzi też receptury i zamówienia.':'Po nim kucharze widzą w telefonie zatwierdzony grafik, a stawek ekipy i sprzedaży nie przeczyta nikt poza właścicielem i edytorem.'}</p><ol style="margin:6px 0;padding-left:20px"><li>Kliknij „Kopiuj”.</li><li>Otwórz Supabase, po lewej SQL Editor, potem New query.</li><li>Wklej i kliknij Run. Ma być „Success”.</li></ol><div class="row"><button class="b s" data-act="sbSqlCp">Kopiuj</button><a class="b s" href="https://supabase.com/dashboard/project/_/sql/new" target="_blank" rel="noopener" style="text-decoration:none">Otwórz Supabase</a><button class="b s" data-act="sbSqlRe">Sprawdź ponownie</button></div>`}
async function sbCard(){const c=$('sbCard');
 let h='<h2>Konto i restauracja</h2><p>Restauracja: <b>'+sbEsc(SBR.name)+'</b> · rola: <b>'+ROLEPL[SBR.role]+'</b><br><span class="muted">'+sbEsc(SBR.email)+'</span></p><div class="row"><button class="b s" data-act="sbSwitch">Zmień restaurację</button><button class="b s" data-act="sbLogout">Wyloguj</button></div>';
 if(SBR.role==='owner'){
  h+='<h3>Zespół</h3><div id="sbTeam" class="muted">Wczytywanie…</div><div class="row"><button class="b s" data-act="sbInv" data-r="editor">Nowy kod: edytor</button><button class="b s" data-act="sbInv" data-r="viewer">Nowy kod: podgląd</button>'+(accDb()?'<button class="b s" data-act="sbInv" data-r="viewer" data-w="1">Nowy kod: podgląd właściciela</button>':'')+'</div>'+(accDb()?'<div class="accb"><b>Zaproszenie dla pracownika</b><small class="muted">Grafik widzi zawsze. Zaznacz, co jeszcze:</small>'+accChk(INVA,'data-act="sbAccN"')+'<button class="b" data-act="sbInv" data-r="cook">Nowy kod: pracownik</button></div>':'<div class="row"><button class="b s" data-act="sbInv" data-r="cook">Nowy kod: pracownik</button></div>')+'<div class="row'+([...P.values()].some(p=>p.sup&&p.sup!=='Inny')?'':' hide')+'" style="margin-top:8px"><select id="sbSup" aria-label="Dostawca">'+[...new Set([...P.values()].map(p=>p.sup).filter(x=>x&&x!=='Inny'))].sort((a,b)=>a.localeCompare(b,'pl')).map(x=>'<option>'+sbEsc(x)+'</option>').join('')+'</select><button class="b s" data-act="sbInvSup">Nowy kod: przedstawiciel dostawcy</button></div><p class="muted">Kod przekaż osobie — po założeniu konta wpisze go w „Dołącz kodem”. Pracownik widzi swój grafik i to, co mu zaznaczysz, zawsze bez cen. Edytor zmienia dane. Podgląd tylko czyta, także ceny innych dostawców, ale bez sprzedaży i kosztu ekipy. Podgląd właściciela czyta też sprzedaż, grafik i wynik miesiąca. Przedstawiciel widzi wyłącznie ceny, faktury i sprawy swojej firmy. Kod działa 7 dni, można go też usunąć wcześniej. Pracowników najwygodniej zaprosić po imieniu: Grafik → Dostępność.</p><div id="sbSql"></div>'}
 c.innerHTML=h;if(SBR.role==='owner'){sbTeam();sqlV5()}}
/* kto to jest: imię z grafiku, gdy ta osoba wybrała się w telefonie */
const accWho=u=>{const p=((X2.avail||{})[u]||{}).p,x=p&&(((X2.graf||{}).ustawienia||{}).people||{})[p];return x?x.n:''};
let INVA=[],ACO='';const accChk=(L,at)=>ACCL.filter(x=>x[0]!=='bar'||kset().bar||L.includes('bar')).map(([k,n])=>`<label class="row" style="gap:8px;color:var(--ink)"><input type="checkbox" ${at} data-k="${k}" ${L.includes(k)?'checked':''} style="width:auto"> ${n}</label>`).join('');
const accH=x=>x.role==='viewer'&&'acc'in x&&SQL7?`<label class="row muted" style="gap:8px;flex-wrap:nowrap;margin-top:6px"><input type="checkbox" data-act="sbWyn" data-u="${sbEsc(x.user_id)}" ${(x.acc||[]).includes('wyn')?'checked':''} style="width:auto"> widzi też sprzedaż, grafik i wynik</label>`:x.role!=='cook'||!('acc'in x)?'':`<div class="muted">${esc(accTxt(x.acc))} <button class="lnk" data-act="sbAccO" data-u="${sbEsc(x.user_id)}">${ACO===x.user_id?'zamknij':'zmień'}</button></div>${ACO===x.user_id?`<div class="accb">${accChk(x.acc||ACCF,`data-act="sbAccS" data-u="${sbEsc(x.user_id)}"`)}<small class="muted">Swój grafik i dostępność widzi zawsze. Cen nie widzi nigdy.</small>${SBL.filter(r=>r.id!==SBR.id&&r.role==='owner'&&sisL().includes(r.id)).map(r=>`<button class="b s x" data-act="sbCopy" data-u="${sbEsc(x.user_id)}" data-r="${sbEsc(r.id)}">Dodaj też do: ${sbEsc(r.name)}</button>`).join('')}</div>`:''}`;
async function accSave(t){const box=t.closest('.accb'),L=[...box.querySelectorAll('input:checked')].map(i=>i.dataset.k);try{const{error}=await SB.from('members').update({acc:L}).eq('restaurant_id',SBR.id).eq('user_id',t.dataset.u);if(error)throw error;logA('Dostęp „'+(accWho(t.dataset.u)||'pracownik')+'”: '+accTxt(L));toast('Zapisano. Zobaczy: '+accTxt(L));sbTeam()}catch(e){toast(sbErr(e));sbTeam()}}
/* podgląd ↔ podgląd właściciela */
async function wynSave(t){try{const{error}=await SB.from('members').update({acc:t.checked?['wyn']:[]}).eq('restaurant_id',SBR.id).eq('user_id',t.dataset.u);if(error)throw error;logA('Podgląd: '+(t.checked?'widzi':'nie widzi')+' sprzedaż, grafik i wynik');toast(t.checked?'Zapisano. Zobaczy też sprzedaż, grafik i wynik miesiąca':'Zapisano. Sprzedaży i grafiku nie zobaczy');sbTeam()}catch(e){toast(sbErr(e));sbTeam()}}
/* nowy kod dla pracownika; bez dodatku 6.4 serwer zna tylko dawny, pełny dostęp */
async function newCook(L){const r=accDb()?await SB.rpc('new_invite_acc',{p_rid:SBR.id,p_acc:L||[]}):await SB.rpc('new_invite',{p_rid:SBR.id,p_role:'cook'});return r}
async function sbTeam(){const el=$('sbTeam');if(!el)return;
 const[m,iv]=await Promise.all([SB.from('members').select('*').eq('restaurant_id',SBR.id),SB.from('invites').select('*').eq('restaurant_id',SBR.id)]);
 const{data:{session}}=await SB.auth.getSession(),me=session?.user?.id;
 el.innerHTML='<div class="tw"><table class="ct"><thead><tr><th>Osoba</th><th>Rola</th><th></th></tr></thead><tbody>'+(m.data||[]).map(x=>'<tr><td class="ttl">'+sbEsc(x.email||x.user_id)+(x.user_id===me?' <span class="pill">Ty</span>':'')+''+(n=>n?'<div class="muted">'+sbEsc(n)+'</div>':'')(accWho(x.user_id))+'</td><td data-l="Rola">'+(x.role==='supplier'?'przedstawiciel: '+sbEsc(x.sup||'')+'<div class="muted">'+(x.seen?'ostatnio zaglądał '+sbEsc(dT(x.seen)):'jeszcze nie zaglądał')+'</div>':x.user_id===me?ROLEPL[x.role]:'<select data-act="sbRole" data-u="'+sbEsc(x.user_id)+'">'+['owner','editor','cook','viewer'].map(r=>'<option value="'+r+'"'+(r===x.role?' selected':'')+'>'+ROLEPL[r]+'</option>').join('')+'</select>')+accH(x)+'</td><td><div class="row" style="gap:6px">'+(['cook','viewer'].includes(x.role)&&PUS.key?'<button class="b s x" data-act="sbPw" data-u="'+sbEsc(x.user_id)+'" data-e="'+sbEsc(x.email||'')+'">Nowe hasło</button>':'')+(x.user_id===me?'':'<button class="b d x" data-act="sbRm" data-u="'+sbEsc(x.user_id)+'">Usuń</button>')+'</div></td></tr>').join('')+'</tbody></table></div>'+pwNew()+
  ((iv.data||[]).length?'<p class="muted" style="margin:8px 0 2px">Aktywne kody zaproszeń:</p>'+(iv.data||[]).map(x=>'<div class="row"><code>'+sbEsc(x.code)+'</code>'+(x.created_at?' <span class="muted">do '+sbEsc(dP(ymd(new Date(Date.parse(x.created_at)+INVD7))))+'</span>':'')+' <span class="muted">'+ROLEPL[x.role]+(x.role==='viewer'&&(x.acc||[]).includes('wyn')?' właściciela':'')+(x.sup?': '+sbEsc(x.sup):'')+(x.role==='cook'&&'acc'in x?': '+sbEsc(accTxt(x.acc)):'')+'</span> <button class="b s x" data-act="sbInvCp" data-c="'+sbEsc(x.code)+'" data-s="'+sbEsc(x.sup||'')+'" data-a="'+sbEsc((x.acc||ACCF).join())+'" data-r="'+sbEsc(x.role)+'">Kopiuj zaproszenie</button> <button class="b d x" data-act="sbInvDel" data-c="'+sbEsc(x.code)+'">Usuń</button></div>').join(''):'')}
async function sbAct(a,b,t){
 try{
  if(a==='sbLogout'){await Promise.race([puOff(true),new Promise(r=>setTimeout(r,3000))]);await SNAP.clear();await SB.auth.signOut();location.reload()}
  else if(a==='sbSwitch'){localStorage.removeItem('via_sb_last');sbSes('');try{sessionStorage.setItem('via_sb_force','1')}catch(_){}location.reload()}
  else if(a==='sbInv'){const{error}=b.dataset.r==='cook'?await newCook(INVA):b.dataset.w?await SB.rpc('new_invite_view',{p_rid:SBR.id,p_wyn:true}):await SB.rpc('new_invite',{p_rid:SBR.id,p_role:b.dataset.r});if(b.dataset.w&&noFn(error)){toast('Najpierw uruchom „Dodatek do bazy” niżej: bez niego ta rola nie działa',6000);return}if(error)throw error;await sbTeam();toast('Kod utworzony')}
  else if(a==='sbSqlCp'){await navigator.clipboard.writeText(SQL5?accDb()?SQL72:SQL64:SQLV5);toast('Skopiowano. Wklej w Supabase, SQL Editor.')}
  else if(a==='sbSqlRe'){SQL5=SQL7=null;const me=(await sbMine((await SB.auth.getSession()).data.session.user.id)).find(x=>x.id===SBR.id);if(me&&'acc'in me)SBR.acc=me.acc;await sqlV5();toast(SQL5&&accDb()&&SQL7?'Gotowe, dodatek działa':'Dodatku jeszcze nie ma w bazie')}
  else if(a==='sbInvSup'){const sup=$('sbSup').value;if(!sup){toast('Najpierw dodaj produkty dostawcy');return}const{error}=await SB.rpc('new_supplier_invite',{p_rid:SBR.id,p_sup:sup});if(error)throw error;await sbTeam();toast('Kod dla przedstawiciela utworzony — kliknij „Kopiuj zaproszenie”')}
  else if(a==='sbAccO'){ACO=ACO===b.dataset.u?'':b.dataset.u;await sbTeam()}
  else if(a==='sbAccS'||a==='sbAccN'||a==='sbWyn')return;
  else if(a==='sbCopy'){const x=[...document.querySelectorAll('.accb input:checked')].filter(i=>i.dataset.u===b.dataset.u).map(i=>i.dataset.k),{error}=await SB.rpc('member_copy',{p_from:SBR.id,p_to:b.dataset.r,p_uid:b.dataset.u,p_acc:x});if(error)throw error;toast('Dodano. Restaurację przełączy, klikając jej nazwę na górze')}
  else if(a==='sbInvCp'){const t=invText(b.dataset.c,b.dataset.s,b.dataset.r,(b.dataset.a||'').split(',').filter(Boolean));try{await navigator.clipboard.writeText(t);toast('Skopiowano zaproszenie')}catch(_){prompt('Skopiuj zaproszenie:',t)}}
  else if(a==='sbInvDel'){const{error}=await SB.from('invites').delete().eq('code',b.dataset.c);if(error)throw error;await sbTeam()}
  else if(a==='sbPw'||a==='sbPwCp'||a==='sbPwX')await pwAct(a,b);
  else if(a==='sbRm'){if(b.dataset.c!=='1'){b.dataset.c='1';b.textContent='Na pewno?';setTimeout(()=>{b.dataset.c='';b.textContent='Usuń'},3000);return}const{error}=await SB.from('members').delete().eq('restaurant_id',SBR.id).eq('user_id',b.dataset.u);if(error)throw error;await sbTeam()}
  else if(a==='sbRole'){const{error}=await SB.from('members').update({role:t.value}).eq('restaurant_id',SBR.id).eq('user_id',t.dataset.u);if(error)throw error;toast('Zmieniono rolę')}
 }catch(e){toast(sbErr(e));if(a==='sbRole')sbTeam()}}

