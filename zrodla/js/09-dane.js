/* ---------- magazyn danych: wspólna baza albo lokalnie ---------- */
const clean=p=>JSON.parse(JSON.stringify(p));
let PR={},READY=false,SAVEST={q:0,busy:0,rt:false,offline:false};
const SETD={tgt:30,vat:8,excl:'Śliczna',name:'',via:null};let SET={...SETD};
function lsSave(){try{localStorage.setItem(KEY,JSON.stringify({P:[...P.values()],MAP,FC,B:BASE,N:NOP,PR,M:FCM,I:ITEMS,R:RECIPES,X:X2,S:SET}))}catch(e){toast('Nie udało się zapisać lokalnie')}}
function loadLocal(){let x=null;try{x=JSON.parse(localStorage.getItem(KEY))}catch(e){}x=x||{};const E=EMBED||{};P=new Map((x.P||SEED).map(p=>[p.id,p]));MAP=x.MAP||E.MAP||{};FC=x.FC||E.FC||{};BASE=x.B||E.B||BASE;NOP=x.N||{};PR=x.PR||{};FCM=(x.M||E.M)==='B'?'B':'N';ITEMS=x.I||E.I||{};SET={...SETD,...(x.S||E.S||{})};X2={inv:{},waste:{},prod:{},invo:{},imap:{},log:{},nego:{},tick:{},graf:{},avail:{},ord:{},...(x.X||E.X||{})};const R=Array.isArray(x.R)&&x.R.length?x.R:E.R;if(Array.isArray(R)&&R.length)recSet(R);touch()}
/* receptury mają stały identyfikator (_id), kolejność wg pola i */
const recCmp=(a,b)=>(a.i??1e9)-(b.i??1e9)||(a._id<b._id?-1:1);
function recSet(L){RECIPES.length=0;L.forEach((r,n)=>{if(r&&r.name)RECIPES.push({...r,_id:r._id||'r'+String(r.i??n).padStart(3,'0'),i:r.i??n})});RECIPES.sort(recCmp);RP=null}
const recDoc=r=>{const{_id,...d}=r;return clean(d)};
const recNew=r=>({...r,_id:'r'+uid(),i:RECIPES.reduce((m,x)=>Math.max(m,x.i??0),-1)+1});
const saveRec=r=>put('recipes',r._id,recDoc(r));
const canW=()=>!(shared&&SBR&&SBR.role==='viewer');
async function put(col,id,obj){if(!shared){lsSave();return'ok'}if(!canW()){toast('Rola „podgląd”: bez zapisu');applyDocs([[col+'/'+id,dbx.known(col+'/'+id)??null]]);return false}try{return await dbx.doc(col+'/'+id).set(clean(obj))}catch(e){if(col!=='log')toast(sbErr(e));return false}}
async function drop(col,id){if(!shared){lsSave();return'ok'}if(!canW()){toast('Rola „podgląd”: bez zapisu');applyDocs([[col+'/'+id,dbx.known(col+'/'+id)??null]]);return false}try{return await dbx.doc(col+'/'+id).delete()}catch(e){toast(sbErr(e));return false}}
const savedMsg=(r,ok)=>{if(r==='ok')toast(ok);else if(r==='queued')toast(ok+' — w telefonie, wyślę po powrocie internetu')};
function applyDoc(path,d0){const s=path.indexOf('/'),c=path.slice(0,s),id=path.slice(s+1),d=d0?clone(d0):null;
 if(c==='products'){if(d)P.set(id,d);else P.delete(id)}
 else if(c==='maps'){if(d){const{k,...v}=d;MAP[k]=v}else for(const k of Object.keys(MAP))if((k.replace(/ /g,'_')||'x')===id)delete MAP[k]}
 else if(c==='fc'){if(d)FC[id]=d;else delete FC[id]}
 else if(c==='items'){if(d&&d.k!=null)ITEMS[d.k]=d;else if(!d)for(const k of Object.keys(ITEMS))if(ikid(k)===id)delete ITEMS[k]}
 else if(c==='promo'){if(d)PR[id]=d;else delete PR[id]}
 else if(c==='recipes'){const n=RECIPES.findIndex(r=>r._id===id);if(!d||!d.name){if(n>=0)RECIPES.splice(n,1)}else{const r={...d,_id:id,i:d.i??1e6};if(n>=0)RECIPES[n]=r;else RECIPES.push(r)}RECIPES.sort(recCmp);RP=null}
 else if(c==='meta'){if(!d)return;if(id==='sup')SUPME=d.sup||'';if(id==='abc')ABCX=d;if(id==='ckv')CKV=+d.v||0;if(id==='base'&&/^\d{4}-\d\d-\d\d$/.test(d.d||''))BASE=d.d;if(id==='lastexport'&&d.d)LASTBK=d.d;if(id==='fcmode')FCM=d.m==='B'?'B':'N';if(id==='nopair')NOP=d.m||{};if(id==='settings')SET={...SETD,...d}}
 else if(X2[c]){if(d)X2[c][id]=d;else delete X2[c][id]}}
let RTM=0;const renderSoon=()=>{if(!RTM)RTM=setTimeout(()=>{RTM=0;render()},50)};
function applyDocs(L){for(const[p,d]of L)applyDoc(p,d);touch();if(READY)renderSoon()}
async function putP(p){P.set(p.id,p);touch();render();return put('products',p.id,p)}
async function delP(id){const o=P.get(id);if(o){UNDO.push(o);if(UNDO.length>30)UNDO.shift();toast('Usunięto: '+o.name)}P.delete(id);touch();render();return drop('products',id)}
async function setYield(id,v){const p=P.get(id);if(!p)return;logA('Wydajność „'+(p.key||p.name)+'”: '+(String(v).trim()||'100')+'%');const n=parseFloat(String(v).replace(',','.')),val=n>0&&n!==100?Math.min(300,Math.max(1,n)):null,k=norm(p.key);
 const grp=k?[...P.values()].filter(q=>norm(q.key)===k):[p];const ch=[];for(const q of grp){const x={...q};if(val===null)delete x.y;else x.y=val;P.set(x.id,x);ch.push(x)}
 render();for(const x of ch)await put('products',x.id,x);if(ch.length>1)toast('Wydajność zapisana dla '+ch.length+' produktów z kluczem „'+p.key+'”')}
async function setFcm(m){FCM=m==='B'?'B':'N';render();try{if(shared)await put('meta','fcmode',{m:FCM});else lsSave()}catch(e){}}
const sigLines=()=>{const o=[];RECIPES.forEach((r,i)=>recipeCost(i).lines.forEach(x=>o.push({lk:x.e?null:norm(x.g.label),semi:!!(x.c.semi||x.c.dough),c:x.c.cost})));return o};
function confirmMap(pairs){const s0=sigLines(),old={};for(const[lk,pid]of pairs){old[lk]=MAP[lk];MAP[lk]={...(MAP[lk]||{}),pid}}
 const s1=sigLines(),bad=new Set();s1.forEach((x,k)=>{const y=s0[k],ch=(x.c===null)!==(y.c===null)||(x.c!==null&&Math.abs(x.c-y.c)>1e-9);if(ch&&x.lk&&!x.semi&&Object.prototype.hasOwnProperty.call(old,x.lk))bad.add(x.lk)});
 for(const lk of bad){if(old[lk]===undefined)delete MAP[lk];else MAP[lk]=old[lk]}
 return{ok:pairs.filter(([lk])=>!bad.has(lk)).map(([lk])=>lk),bad:[...bad]}}
async function saveConfirmed(r){const items=r.ok.map(lk=>[lk,MAP[lk]]);render();for(let i=0;i<items.length;i+=10)await Promise.all(items.slice(i,i+10).map(([lk,m])=>put('maps',lk.replace(/ /g,'_')||'x',{k:lk,...m})));
 toast((r.ok.length?'Zatwierdzono: '+r.ok.length:'Nic nie zatwierdzono')+(r.bad.length?'. Pominięto '+r.bad.length+' ('+r.bad.slice(0,3).join(', ')+(r.bad.length>3?'…':'')+'): ta sama nazwa występuje w innej recepturze z inną jednostką — wybierz produkt ręcznie z listy':''))}
async function mapOk(lk,pid){await saveConfirmed(confirmMap([[lk,pid]]))}
async function mapAll(i){const seen=new Set(),pairs=[];for(const x of recipeCost(i).lines.filter(x=>x.c.auto&&x.c.p&&!x.c.semi&&!x.c.dough&&!x.e)){const lk=norm(x.g.label);if(!lk||seen.has(lk))continue;seen.add(lk);pairs.push([lk,x.c.p.id])}if(!pairs.length)return;await saveConfirmed(confirmMap(pairs))}
async function putMap(k,v){MAP[k]={...(MAP[k]||{}),...v};touch();render();return put('maps',k.replace(/ /g,'_')||'x',{k,...MAP[k]})}
async function putFc(k,v){FC[k]={...(FC[k]||{}),...v};render();await put('fc',k,FC[k])}
function syncUI(){const e=$('sync');if(!e)return;const s=SAVEST;let t,c='on';if(!shared){t='Tylko na tym urządzeniu';c='off'}else if(s.q&&s.offline){t='⏳ '+s.q+' '+plN(s.q,'zmiana czeka','zmiany czekają','zmian czeka')+' na internet';c='off'}else if(s.offline){t='Brak internetu';c='off'}else if(s.busy||s.q){t='Zapisuję…';c='mid'}else t='✓ Zapisano';e.textContent=t;e.className='sync '+c;e.title=shared?(s.rt?'Zmiany innych osób widać od razu':'Zmiany innych osób pobieram co 45 sekund'):''}
async function initShared(){if(!(await sbStart()))return;syncUI();
 for(let n=0;;n++){ov('<h2>'+esc(SBR.name)+'</h2><p class="sbMsg muted">Wczytuję dane…</p>'+(n?'<p class="up">Nie udało się wczytać danych ('+esc(sbErr(LOADE))+'). Próbuję ponownie. Zapis jest wyłączony, dopóki wszystko się nie wczyta.</p><button class="b s" data-act="sbSwitch">Zmień restaurację</button>':''));try{await dbx.pull();break}catch(e){LOADE=e;await new Promise(r=>setTimeout(r,Math.min(15000,1500*(n+1))))}}
 dbx.overlay();draftsLoad();READY=true;ovEl().classList.add('hide');ovEl().innerHTML='';touch();if(isOwner)sbCard();if(SBR.role==='cook')setTab('start');render();dbx.live();dbx.flush();sbWatch();if(role==='manager')setTimeout(()=>{ngDue();bkAuto();abcPush()},4000);
 if(!P.size&&role!=='supplier')toast(SBR.role==='cook'?'Baza jest pusta':'Baza jest pusta — wejdź w Dane i przywróć kopię albo wczytaj faktury')}
let LOADE=null;

/* dostęp cofnięty albo zmieniona rola: otwarta strona ma przestać pokazywać dane, nie dopiero po odświeżeniu */
function sbKick(){location.reload()}
async function sbAlive(){try{const{data:{session}}=await SB.auth.getSession();if(!session)return true;const{data,error}=await SB.from('members').select('role').eq('restaurant_id',SBR.id).eq('user_id',session.user.id);if(error||!data)return true;return data.length>0&&data[0].role===SBR.role}catch(_){return true}}
function sbWatch(){let last=Date.now(),on=false;const chk=async()=>{if(on||document.visibilityState==='hidden'||navigator.onLine===false)return;on=true;last=Date.now();try{if(!(await sbAlive())){await new Promise(r=>setTimeout(r,1500));if(!(await sbAlive()))sbKick()}}finally{on=false}};
 setInterval(()=>{if(Date.now()-last>=30000)chk()},5000);const w=()=>{if(Date.now()-last>3000)chk()};document.addEventListener('visibilitychange',w);addEventListener('focus',w)}
/* historia zakupów: ta sama linia faktury (f+n) liczy się raz, dwie identyczne pozycje — dwa razy */
const hkey=e=>e.d+'|'+e.p+'|'+e.q;
const hClean=L=>{const real=new Set(L.filter(e=>e.q).map(e=>e.d+'|'+e.p));return L.filter(e=>e.q||!real.has(e.d+'|'+e.p)).sort(byD)};
const mergeH=(a,b)=>{const out=[...(a||[])],have=new Map(),seen=new Map();for(const e of out)have.set(hkey(e),(have.get(hkey(e))||0)+1);for(const e of b||[]){const k=hkey(e),n=(seen.get(k)||0)+1;seen.set(k,n);if(n>(have.get(k)||0))out.push(e)}return hClean(out)};
/* dopisz linię faktury: jeśli ten zakup jest już w historii bez numeru faktury, tylko go oznacz */
const addBuy=(h,e)=>{const L=[...(h||[])];if(L.some(x=>x.f===e.f&&x.n===e.n))return L;const i=L.findIndex(x=>!x.f&&hkey(x)===hkey(e));if(i>=0)L[i]={...L[i],f:e.f,n:e.n,m:1};else L.push(e);return hClean(L)};
const fixPrice=p=>{const l=lastBuy(p);return l?{...p,price:l.p,date:l.d}:p};
