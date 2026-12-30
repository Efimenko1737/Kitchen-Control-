/* ---------- jeden grafik na całą firmę ----------
   Grafik leży w bazie lokalu, w którym powstał („dom”). Drugi lokal tej samej firmy (meta/settings.sis po obu stronach) czyta go i zapisuje wprost tam,
   a pokazuje tylko swoje grafiki: locs[k].rs = jego id. Kopii nie ma, więc nic się nie rozjeżdża. Otwiera go ten, kto prowadzi oba lokale. */
let GRH=null/* dom: wpis z SBL */,GDB=null,GRW=''/* tekst zamiast grafiku, dopóki go nie ma */,GBKD=[];
const isGr=p=>/^(graf|avail)\//.test(p),grD=()=>GDB||dbx,grR=()=>GRH?GRH.id:SBR.id,grN=()=>GRH?GRH.name:rName(),grOw=()=>(GRH||SBR||{}).role==='owner';
/* zapis grafiku i dostępności: u siebie albo w domu grafiku */
async function grZap(c,id,o){if(!GRH)return o===null?drop(c,id):put(c,id,o);if(GRW||!canW()){toast('Grafik jeszcze się wczytuje');return false}try{const d=GDB.doc(c+'/'+id);return await(o===null?d.delete():d.set(clean(o)))}catch(e){toast(sbErr(e));return false}}
/* stan zapisu z obu baz razem */
const STS=[];const stZ=(i,s)=>{STS[i]=s;const a=STS.filter(Boolean),n=k=>a.reduce((x,y)=>x+y[k],0);SAVEST={q:n('q'),busy:n('busy'),rt:a[0].rt,offline:a.some(x=>x.offline),at:a.map(x=>x.at).find(Boolean)||0};syncUI()};
/* słowa, po których poznaję lokal: „Kelnerzy Laguna” to grafik restauracji „Laguna Nova” */
const GRSL=/^(restauracja|ristorante|trattoria|osteria|pizzeria|bistro|lokal|kuchnia|kuchni|kelner|kelnerzy|obsluga|sala|sali|grafik|nowa|nova|nuova)$/,grSl=n=>norm(n).split(' ').filter(w=>w.length>3&&!GRSL.test(w));
const grLu=g=>!!g&&Object.keys(g.people||{}).length>0,grMa=g=>Object.values(g&&g.locs||{}).some(x=>x&&x.rs===SBR.id);
/* grafiki z nazwą tego lokalu, których nikt jeszcze nigdzie nie przypisał (rs: '' = „tylko tutaj”, wybrane przez szefa) */
const grTraf=(g,lok,dom)=>{const d=grSl(dom),w=grSl(lok).filter(x=>!d.includes(x));return Object.keys(g&&g.locs||{}).filter(k=>g.locs[k].rs===undefined&&grSl(g.locs[k].n).some(x=>w.includes(x)))};
/* po wczytaniu listy połączonych lokali */
async function grInit(){if(!shared||role!=='manager'||!canW())return;const k=dkey('kc_grh');
 if(GRH){/* rozłączono na innym urządzeniu */if(SIS.size&&!SIS.has(GRH.id)||!SAVEST.offline&&!sisL().includes(GRH.id)){try{localStorage.removeItem(k)}catch(_){}location.reload()}return}
 const moj=dbx.known('graf/ustawienia'),L=[...SIS.values()].filter(r=>grLu(r.g)),d=L.find(r=>grMa(r.g))||!grLu(moj)&&L.find(r=>grTraf(r.g,SBR.name,r.name).length);
 if(d)return grDom(SBL.find(x=>x.id===d.id));GRW='';
 /* tu jest dom: połączony lokal, który nie ma własnego grafiku, dostaje te z jego nazwą */
 if(grLu(moj))for(const r of SIS.values())if(!grLu(r.g)){const K=grTraf(moj,r.name,SBR.name);if(K.length&&GR.rsSet(K,r.id))toast('Grafiki lokalu '+r.name+' widać teraz też u niego')}
 if(tab==='graf')render()}
const GRWN='Grafik jest wspólny dla lokali firmy i leży w drugiej restauracji. Otwórz go raz z internetem, potem działa też bez sieci.';
async function grDom(r){if(!r||GRH)return;GRH=r;GRW='Wczytuję grafik…';X2.graf={};X2.avail={};if(tab==='graf')render();
 GDB=sbDbx(SB,r.id,{role:r.role,only:['graf/','avail/'],snap:'g:'+snK(SBR.uid,r),apply:L=>{applyDocs(L.filter(([p])=>isGr(p)));if(GRW&&X2.graf.ustawienia){GRW='';renderSoon()}},state:s=>stZ(1,s),refused:e=>toast(sbErr(e))});
 const pl=GDB.pull(),w=await Promise.race([pl.then(()=>0,()=>1),new Promise(z=>setTimeout(()=>z(1),8000))]);if(w&&!await GDB.restore()){pl.catch(()=>{});GRW=GRWN}
 GDB.overlay();GDB.live();GDB.flush();const g=X2.graf.ustawienia;if(g){GRW='';try{localStorage.setItem(dkey('kc_grh'),r.id)}catch(_){}
  if(!grMa(g)){const K=grTraf(g,SBR.name,r.name);if(K.length){const n=clone(g);for(const k of K)n.locs[k].rs=SBR.id;X2.graf.ustawienia=n;grZap('graf','ustawienia',n)}}}
 else if(!w)GRW='Drugi lokal firmy nie ma już grafiku.';touch();render()}
/* przy starcie, zanim program sprawdzi połączenia: ostatnio był to wspólny grafik, więc od razu go otwieram */
function grStart(){if(role!=='manager'||!canW())return;let id='';try{id=localStorage.getItem(dkey('kc_grh'))||''}catch(_){}const r=id&&SBL.find(x=>x.id===id&&(x.role==='owner'||x.role==='editor'));if(r&&sisL().includes(id))grDom(r);else if(sisL().length&&!grLu(dbx.known('graf/ustawienia'))&&!SAVEST.offline)GRW='Wczytuję grafik…'}
function grView(){const e=$('grWa'),t=GRW||(GRH&&!grMa(X2.graf.ustawienia)?'Ten lokal nie ma już własnego grafiku. Przypisze go szef w '+GRH.name+': Grafik → Ustawienia → „Pokaż też w”.':'');e.classList.toggle('hide',!t);e.textContent=t;$('grHost').classList.toggle('hide',!!t);if(!t)GR.view()}
