/* ---------- grafik pracy (tylko właściciel i edytor); własny shadow DOM, więc style się nie mieszają ---------- */
const grPut=(k,o)=>put('graf',k,o),grPutAv=(u,o)=>put('avail',u,o);
const GR=(hostEl=>{const root=hostEl.attachShadow({mode:'open'});root.append(document.getElementById('grTpl').content.cloneNode(true));
/* ---------- podstawy ---------- */
const $=s=>root.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'), cl=o=>JSON.parse(JSON.stringify(o));
const OFF={W:['wolne','wolne'],P:['prośba','prośba o wolne'],U:['urlop','urlop']};
const CT={'':'nie wybrano (liczę z pełnym ZUS)',st:'Zlecenie, student do 26 lat',zz:'Zlecenie z pełnym ZUS',up:'Umowa o pracę',in:'B2B lub pełny koszt'};
const DW=['pn','wt','śr','czw','pt','sob','nd'], DF=['Poniedziałek','Wtorek','Środa','Czwartek','Piątek','Sobota','Niedziela'];
const MN=['styczeń','luty','marzec','kwiecień','maj','czerwiec','lipiec','sierpień','wrzesień','październik','listopad','grudzień'], MG=['stycznia','lutego','marca','kwietnia','maja','czerwca','lipca','sierpnia','września','października','listopada','grudnia'];
const pl=(n,a,b,c)=>n+' '+(n===1?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c);
const p2=n=>String(n).padStart(2,'0'), ts=d=>Date.UTC(+d.slice(0,4),d.slice(5,7)-1,+d.slice(8)), ds=t=>new Date(t).toISOString().slice(0,10);
const add=(d,n)=>ds(ts(d)+n*864e5), dow=d=>(new Date(ts(d)).getUTCDay()+6)%7, ym=d=>d.slice(0,7), today=()=>{const n=new Date;return n.getFullYear()+'-'+p2(n.getMonth()+1)+'-'+p2(n.getDate())};
const dm=d=>+d.slice(8)+'.'+d.slice(5,7), dl=d=>+d.slice(8)+' '+MG[d.slice(5,7)-1];
const fh=h=>{h=((h%24)+24)%24;const m=Math.round(h%1*60);return Math.floor(h)+(m?':'+p2(m):'')}, fH=h=>{const s=fh(h);return s.includes(':')?s:s+':00'};
const ph=s=>{const m=/^\s*(\d{1,2})(?:[:.,](\d{1,2}))?\s*$/.exec(s||'');if(!m)return null;const h=+m[1]+(+(m[2]||0))/60;return h<=30&&+(m[2]||0)<60?h:null};
const nf=(n,k=0)=>n.toLocaleString('pl-PL',{minimumFractionDigits:k,maximumFractionDigits:k,useGrouping:true}), zl=(n,k=0)=>nf(n,k)+' zł', num=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:null}, r2=n=>Math.round(n*100)/100;
function easter(y){const a=y%19,b=y/100|0,c=y%100,d=b>>2,e=b%4,f=(b+8)/25|0,g=(b-f+1)/3|0,h=(19*a+b-d-g+15)%30,i=c>>2,k=c%4,l=(32+2*e+2*i-h-k)%7,m=(a+11*h+22*l)/451|0,n=h+l-7*m+114;return y+'-'+p2(n/31|0)+'-'+p2(n%31+1)}
function holiday(d){const y=d.slice(0,4),f={'01-01':'Nowy Rok','01-06':'Trzech Króli','05-01':'Święto Pracy','05-03':'3 Maja','08-15':'Wniebowzięcie NMP','11-01':'Wszystkich Świętych','11-11':'Niepodległości','12-24':'Wigilia','12-25':'Boże Narodzenie','12-26':'2. dzień świąt'}[d.slice(5)];if(f)return f;const e=easter(+y);return d===e?'Wielkanoc':d===add(e,1)?'Poniedziałek Wielkanocny':d===add(e,49)?'Zielone Świątki':d===add(e,60)?'Boże Ciało':''}

/* ---------- rodzaje zmian, stanowiska i zasady: każdy lokal ma własne, wszystko zmienia się w aplikacji ---------- */
/* rodzaj zmiany: k = litera w danych, n = nazwa, s = skrót, c = kolor, e = kiedy wychodzi: end | max,godz | flex,od,plan | bef,ile h | len,ile h */
const TY0=()=>[{k:'S',n:'wychodzi pierwszy',s:'1.',c:'#d0d0d0',e:['max',20],f:1},{k:'B',n:'wychodzi drugi',s:'2.',c:'#0071c1',e:['flex',20,21]},{k:'O',n:'wychodzi trzeci',s:'3.',c:'#e97132',e:['bef',1]},{k:'G',n:'do końca',s:'do k.',c:'#4ea72f',e:['end']}];
const EXN={end:'do zamknięcia',max:'najpóźniej o',flex:'od podanej godziny, może do końca',bef:'godzin przed zamknięciem',len:'po tylu godzinach pracy'};
const TKEY='CDEFIJKLMQRTVYZ',tks=q=>q.ty.map(t=>t.k),tyOf=(q,k)=>q.ty.find(t=>t.k===k)||{k,n:'zmiana',s:'?',c:'#9aa5b5',e:['end']},POS=(k,l)=>tyOf(L(l),k).n;
const lum=c=>{const n=parseInt(String(c).slice(1),16)||0,f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)},inkOn=c=>lum(c)>.22?'#14080c':'#ffffff';
/* stanowisko: k, n = nazwa, need = ile osób (liczba albo 8 liczb: pn–nd i święto), end = ktoś musi zostać do zamknięcia, x = dodatkowa osoba też się przyda */
/* 4 = uczy się albo tylko dodatkowo: nie zastępuje nikogo na stanowisku */
const SKN={'':'nie',4:'tylko jako dodatkowa osoba',3:'awaryjnie',2:'może',1:'główne miejsce'},SKC={1:0,2:4,3:26};
/* skw = w weekend (pt–nd i święta) inaczej niż zwykle; j = dzień 0–6, 7 = święto */
const skOf=(q,p,j)=>{const t=q.team[p],s=t?.sk||{};return j>3&&t?.skw?{...s,...t.skw}:s},umi=(q,p,k,j)=>{const v=skOf(q,p,j)[k];return v>0&&v<4},stn=(q,k)=>q.st.find(s=>s.k===k)?.n||k,stl=(q,k)=>stn(q,k).toLowerCase(),dix=d=>holiday(d)?7:dow(d),needAt=(s,i)=>Array.isArray(s.need)?+s.need[i]||0:+s.need||0;
const needS=(q,i)=>q.st.flatMap(s=>Array(needAt(s,i)).fill(s.k)),needAny=q=>q.st.filter(s=>[0,1,2,3,4,5,6,7].some(i=>needAt(s,i)>0)).map(s=>s.k);
/* zasada: t = any (co najmniej n z osób) | max (najwyżej n z osób) | with (a tylko z kimś z osób) | hr (godziny przyjścia); w = '' cały dzień | end do zamknięcia | beg na otwarcie; d = dni (puste = zawsze); soft = tylko uwaga
   p = osoby z imienia, s = stanowisko: dotyczy wszystkich, którzy mają tam główne miejsce (także tych, co dojdą później) */
const ruOn=(r,d)=>!r.d?.length||r.d.includes(dix(d)),ruBad=(r,ids)=>{const n=ids.filter(p=>r.p?.includes(p)).length;return r.t==='any'?Math.max(0,(r.n||1)-n):r.t==='max'?Math.max(0,n-(r.n||1)):r.t==='with'?ids.includes(r.a)&&!n?1:0:0},ruOk=r=>r.p?.length>0&&(r.t!=='with'||!!r.a)&&(r.t!=='hr'||r.h?.length>0||r.x?.length>0);
const ruP=(q,r)=>r.s?[...new Set([...(r.p||[]),...q.order.filter(p=>q.team[p]&&skOf(q,p)[r.s]===1&&p!==r.a)])]:r.p||[],ruAll=q=>q.ru.map(r=>({...r,p:ruP(q,r),p0:r.p||[]}));
/* godziny przyjścia (t = hr): h = zwykle wtedy, x = wtedy tylko wyjątkowo; bez soft: h = tylko wtedy, x = nigdy. Godzina to liczba albo [od, do] */
const orL=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' lub '+a[a.length-1],hIn=(a,h)=>(a||[]).some(y=>Array.isArray(y)?h>y[0]-.01&&h<y[1]+.01:Math.abs(y-h)<.26),hGap=(a,h)=>Math.min(...a.map(y=>Array.isArray(y)?Math.max(0,y[0]-h,h-y[1]):Math.abs(y-h)));
const hrT=a=>{const n=a.filter(y=>!Array.isArray(y)).map(fH);return orL([...(n.length?['na '+orL(n)]:[]),...a.filter(Array.isArray).map(y=>y[0]<=5?'najpóźniej o '+fH(y[1]):y[1]>=24?'najwcześniej o '+fH(y[0]):'między '+fH(y[0])+' a '+fH(y[1]))])};
/* godziny tej osoby w dniu j (0–6, 7 = święto): ważniejsza jest zasada z imieniem, potem ta z wybranymi dniami */
const hrOf=(q,p,j)=>{const R=ruAll(q).filter(r=>r.t==='hr'&&ruOk(r)&&r.p.includes(p)&&(!r.d?.length||r.d.includes(j)));if(!R.length)return null;const w=r=>(r.p0.includes(p)?2:0)+(r.d?.length?1:0),H=R.filter(r=>r.h?.length),b=Math.max(-1,...H.map(w)),T=H.filter(r=>w(r)===b);return{h:T.flatMap(r=>r.h),m:T.some(r=>!r.soft),w:b,x:R.flatMap(r=>(r.x||[]).map(y=>({y,m:!r.soft,w:w(r)})))}};
/* 0 = pasuje, do 30 = nie ta godzina, 75 = tylko wyjątkowo, 1e4 = nie wolno. „Zwykle 10–11, na 14 wyjątkowo”: jeszcze później też tylko wyjątkowo */
const hrFar=(o,z,h)=>{if(z.m||Array.isArray(z.y)||!o.h.length)return false;const H=o.h.flat();return z.y>Math.max(...H)&&h>z.y||z.y<Math.min(...H)&&h<z.y};
const hrCost=(o,h)=>{if(!o)return 0;const on=o.h.length>0&&hIn(o.h,h);for(const z of o.x)if((hIn([z.y],h)||hrFar(o,z,h))&&!(on&&o.w>z.w))return z.m?1e4:75;if(!o.h.length||on)return 0;const g=hGap(o.h,h);return g<=.5?2:o.m?1e4:Math.min(30,10+5*g)};
const hrWhy=(o,h)=>{const z=o.x.find(z=>hIn([z.y],h)||hrFar(o,z,h));return z&&hrCost(o,h)>=75?(z.m?'nigdy ':'tylko wyjątkowo ')+hrT([z.y]):(o.m?'tylko ':'zwykle ')+hrT(o.h)};
const ruDays=r=>r.d?.length?' ('+r.d.map(i=>i===7?'święta':DW[i]).join(', ')+')':'';
/* kogo dotyczy: imiona i stanowisko razem z ludźmi, którzy tam teraz są */
const ruWho=(r,q)=>{const a=(r.p0||r.p||[]).map(nm);if(r.s){const T=q?ruP(q,{s:r.s}).map(nm):[];a.push(q?stn(q,r.s)+(T.length?' ('+T.join(', ')+')':''):'stanowisko')}return a.join(', ')||'…'};
const ruTxt=(r,q)=>{const g=ruWho(r,q),n=r.n||1;if(r.t==='hr'){const h=r.h||[],x=r.x||[];if(!h.length&&x.length&&!r.soft)return g+' nigdy nie '+(!r.s&&(r.p||[]).length>1?'przychodzą ':'przychodzi ')+hrT(x)+ruDays(r);return g+(!r.s&&(r.p||[]).length>1?' przychodzą ':' przychodzi ')+(h.length?(r.soft?'zwykle ':'tylko ')+hrT(h):'')+(h.length&&x.length?', ':'')+(x.length?r.soft?hrT(x)+' tylko wyjątkowo':'nigdy '+hrT(x):'')+(h.length||x.length?'':'…')+ruDays(r)}if(r.t==='any'&&n<2&&!r.s&&(r.p||[]).length===1)return(r.w==='end'?'Do zamknięcia zostaje ':r.w==='beg'?'Na otwarcie przychodzi ':'Na każdej zmianie jest ')+g+ruDays(r);return(r.t==='any'?(r.w==='end'?'Do zamknięcia zostaje ':r.w==='beg'?'Na otwarcie przychodzi ':'Na każdej zmianie jest ')+(n>1?'co najmniej '+n+' z: ':'ktoś z: ')+g:r.t==='max'?(n>1?'Najwyżej '+n+' naraz z: ':'Nie razem: ')+g+(r.w==='end'?' (na zamknięciu)':r.w==='beg'?' (na otwarciu)':''):(r.a?nm(r.a):'…')+' pracuje tylko z kimś z: '+g)+ruDays(r)};
const ruMsg=(r,ids)=>{const g=(r.p||[]).map(nm).join(', ');return r.t==='any'?(r.n>1?(r.w==='end'?'Do zamknięcia zostaje':r.w==='beg'?'Na otwarcie przychodzi':'Jest')+' za mało osób z: '+g+' (potrzeba '+r.n+').':(r.w==='end'?'Do zamknięcia nie zostaje nikt z: ':r.w==='beg'?'Na otwarcie nie przychodzi nikt z: ':'Nie ma nikogo z: ')+g+'.'):r.t==='max'?'Razem są: '+ids.filter(p=>r.p.includes(p)).map(nm).join(', ')+'.':nm(r.a)+' pracuje bez nikogo z: '+g+'.'};
/* pola dla starszej wersji programu, która może być jeszcze gdzieś otwarta */
function norm(q){q.pizza=[];q.backup=[];q.senior=[];for(const p of q.order){const k=skOf(q,p);if(k.z===1)q.pizza.push(p);else if(k.z&&k.z<4)q.backup.push(p);if(k.g===1)q.senior.push(p)}for(const t of q.ty||[]){if(t.k==='S'&&t.e[0]==='max')q.out.S=t.e[1];if(t.k==='B'&&t.e[0]==='flex'){q.out.B0=t.e[1];q.out.B=t.e[2]}if(t.k==='O'&&t.e[0]==='bef')q.out.O=t.e[1]}q.seniorEnd=!!q.st?.some(s=>s.end);return q}
/* najlepszy podział obecnych na stanowiska: każde miejsce inna osoba. m: stanowisko → osoby, at: osoba → stanowisko */
function staff(q,ids,N,j){let cur=new Map([[0,{c:0,a:[]}]]);for(const k of N){const nx=new Map(),put=(u,c,a)=>{const o=nx.get(u);if(!o||c<o.c)nx.set(u,{c,a})};for(const[u,s]of cur){put(u,s.c+1000,[...s.a,-1]);ids.forEach((p,i)=>{const v=skOf(q,p,j)[k];if(v>0&&v<4&&!(u>>i&1))put(u|1<<i,s.c+SKC[v],[...s.a,i])})}cur=nx}
  let b=null;for(const s of cur.values())if(!b||s.c<b.c)b=s;const m={},at={},miss=[];N.forEach((k,j)=>{const i=b.a[j];if(i<0)miss.push(k);else{(m[k]??=[]).push(ids[i]);at[ids[i]]=k}});return{m,at,miss,c:b.c%1000}}
const VER=6;
function up(s){for(const q of Object.values(s.locs)){q.out??={S:20,B0:20,B:21,O:1};q.yr??={'12-24':{c:1},'12-25':{c:1}};q.pre??=2;q.order??=Object.keys(q.team);
  for(const p in q.team){const t=q.team[p];if(t.sk)continue;t.sk={};const z=(q.pizza||[]).includes(p),b=(q.backup||[]).includes(p);if(z)t.sk.z=1;else if(b)t.sk.z=3;if((q.senior||[]).includes(p)){t.sk.g=1;t.sk.w=2}else if(!z)t.sk.w=1}
  if(!q.ty){q.ty=TY0();q.ty[0].e=['max',q.out.S];q.ty[1].e=['flex',q.out.B0,q.out.B];q.ty[2].e=['bef',q.out.O]}
  if(!q.st){const has=(k,v)=>Object.values(q.team).some(t=>v?t.sk?.[k]===v:t.sk?.[k]);q.st=[{k:'z',n:'Pizza',need:has('z',1)?1:0,end:q.seniorEnd&&has('z',1)?1:0,x:0},{k:'g',n:'Palniki',need:has('g',1)?1:0,end:q.seniorEnd&&has('g',1)?1:0,x:1},{k:'w',n:'Wydawka',need:has('w',1)?1:0,end:0,x:1}]}
  q.ty=q.ty.filter(t=>/^[A-Z]$/.test(t.k)&&Array.isArray(t.e));if(!q.ty.length)q.ty=TY0();q.st=q.st.filter(t=>/^[a-z]$/.test(t.k));if(q.ru)q.ru=q.ru.filter(r=>/^[\w-]+$/.test(r.id)&&Array.isArray(r.p));
  if(!q.ru){const g=q.order.filter(p=>q.team[p]?.sk?.g===1);q.ru=g.length?[{id:'r1',t:'any',n:1,p:g,w:''}]:[]}norm(q)}
  s.set.dl??=25;s.set.ver=VER;return s}
const blank=()=>{const t=x=>x.split(' ').map(y=>({p:y[0],h:+y.slice(1)}));return up({v:1,set:{rest:11,streak:5,dl:25,on:{st:0,zz:20.48,up:20.48,in:0},min:{2026:31.4,2027:32.3}},people:{},months:{},locs:{r1:{n:rName(),order:[],team:{},close:[22,22,22,22,23,23,22],seniorEnd:true,tpl:['S9 G11 G14','S9 G11 G14','S9 G11 G14','S9 G11 G14','S9 B10 G12 G14','S9 B10 G12 G14','S9 B10 G12 G14','S9 B10 G12 G14'].map(t)}}})};

/* ---------- stan ---------- */
let S=blank(), ui={tab:'grafik',l:'',m:ym(add(today(),7)),b:'',f:'e',res:null}, undo=[], redo=[];
const M=m=>S.months[m]??={sh:{},day:{},off:{},rev:{}}, Mr=m=>S.months[m]||{sh:{},day:{},off:{},rev:{}};
const locN=()=>{const a=Object.keys(S.locs).filter(k=>!S.locs[k].hid);return a.length?a:Object.keys(S.locs).slice(0,1)};
const L=l=>S.locs[l||ui.l], P=p=>S.people[p]||{n:'?',t:'',r:[]}, nm=p=>P(p).n;
const sh=(d,l)=>Mr(ym(d)).sh?.[d]?.[l]||{}, day=(d,l)=>({...L(l).yr?.[d.slice(5)],...Mr(ym(d)).day?.[d]?.[l]});
/* dostępność wpisana przez kucharza (avail/<konto>) + wpisy szefa (off); wpis szefa jest ważniejszy, 'A' = mimo prośby może przyjść */
let av={};const avIx=()=>{av={};for(const[u,x]of Object.entries(X2.avail||{}))if(x&&x.p&&(!av[x.p]||(av[x.p].t||'')<(x.t||'')))av[x.p]={...x,u}};
const mOff=(d,p)=>Mr(ym(d)).off?.[d]?.[p]||'',avOff=(d,p)=>{const x=av[p],v=x?.d?.[d];if(!v||v==='H')return'';const s=x.st?.[d];return s==='N'?'':s==='P'?'P':v};
const off=(d,p)=>{const m=mOff(d,p);return m==='A'?'':m||avOff(d,p)};
/* godziny: najpierw to, co wpisał szef na ten dzień (hw), potem kucharz, na końcu stałe godziny w dniu tygodnia */
const winM=(d,p)=>Mr(ym(d)).hw?.[d]?.[p]||null,winA=(d,p)=>{const x=av[p];return x?.d?.[d]==='H'&&x.st?.[d]!=='N'&&!mOff(d,p)?x.h?.[d]||null:null},win=(d,p)=>winM(d,p)||winA(d,p)||P(p).wd?.[dow(d)]||null,winT=w=>w?(w[0]!=null?'od '+fh(w[0]):'')+(w[0]!=null&&w[1]!=null?' ':'')+(w[1]!=null?'do '+fh(w[1]):''):'';
const fits=(p,d,h,e)=>{const w=win(d,p);return!w||(w[0]==null||h>=w[0])&&(w[1]==null||e<=w[1])};
const setOff=(d,p,v)=>{const a=avOff(d,p);if(v)putWin(d,p,null);putOff(d,p,v===a?'':v||(a?'A':''))};
/* w = [od, do]: może tylko część dnia. Godziny zastępują wolne, a wolne kasuje godziny */
function putWin(d,p,w){const m=M(ym(d));if(w)((m.hw??={})[d]??={})[p]=w;else if(m.hw?.[d]){delete m.hw[d][p];if(!Object.keys(m.hw[d]).length)delete m.hw[d]}}
const setWin=(d,p,w)=>{if(w&&off(d,p))setOff(d,p,'');putWin(d,p,w)};
function put(d,l,p,v){const a=(M(ym(d)).sh[d]??={}),b=(a[l]??={});if(v)b[p]=v;else delete b[p]}
function putDay(d,l,k,v){const a=((M(ym(d)).day[d]??={})[l]??={});if(v===null||v===''||v===false)delete a[k];else a[k]=v}
function putOff(d,p,v){const a=(M(ym(d)).off[d]??={});if(v)a[p]=v;else delete a[p]}
function span(m){const o=[];let d=m+'-01';while(ym(d)===m){o.push(d);d=add(d,1)}while(dow(d)!==0){o.push(d);d=add(d,1)}return o}
const inM=m=>span(m).filter(d=>ym(d)===m), isWk=d=>dow(d)>4||!!holiday(d);
const closeOf=(d,l)=>day(d,l).z??L(l).close[dow(d)], /* przed dniem wolnym od pracy (pn–czw) dochodzi obsada q.eve, bo wieczór jest jak w piątek */tplOf=(d,l)=>{const q=L(l),y=day(d,l),t=y.t||(q.eve?.length&&dix(d)<4&&holiday(add(d,1))?[...q.tpl[dix(d)],...q.eve.map(s=>({...s,x:1}))]:q.tpl[dix(d)]),o=y.o;return o==null||y.t?t:t.map(s=>s.h<=o?{...s,h:o-(q.pre??2)}:s)};
const exitH=(q,p,h,c)=>{const e=tyOf(q,p).e,v=+e[1]||0;return Math.max(h+1,e[0]==='max'?Math.min(c,v):e[0]==='flex'?Math.min(c,+e[2]||v):e[0]==='bef'?c-v:e[0]==='len'?Math.min(c,h+v):c)},flexOf=(q,p)=>{const e=tyOf(q,p).e;return e[0]==='flex'?+e[1]:null};
const endOf=(d,l,s)=>s.e??exitH(L(l),s.p,s.h,closeOf(d,l)), realEnd=(d,l,s)=>s.a??endOf(d,l,s), hrs=(d,l,s)=>realEnd(d,l,s)-s.h;
const works=(p,d)=>{for(const l in S.locs){const s=sh(d,l)[p];if(s)return {l,s,end:realEnd(d,l,s)}}return null};
const cols=(l,m)=>{const o=L(l).order.filter(p=>L(l).team[p]);for(const d of span(m))for(const p in sh(d,l))if(!o.includes(p))o.push(p);return o};

/* ---------- koszty ---------- */
const minW=d=>{const y=d.slice(0,4),k=Object.keys(S.set.min).sort();return S.set.min[y]??S.set.min[k[k.length-1]]};
function rate(p,d){const r=[...(P(p).r||[])].filter(x=>x.d<=d).sort((a,b)=>a.d<b.d?-1:1).pop();return r?{...r}:{v:minW(d),k:'h',est:1}}
const mark=p=>1+(S.set.on[P(p).t||'zz']||0)/100;
const monthH=(p,m)=>{let h=0;for(const d of inM(m))for(const l in S.locs){const s=sh(d,l)[p];if(s)h+=hrs(d,l,s)}return h};
let memo={};
function cost(d,l,p,s,hi){/* hi: 1 = zmiany ruchome trwają do końca, -1 = kończą się najwcześniej */const r=rate(p,d);if(r.k==='m'){const k=p+ym(d),h=memo[k]??=monthH(p,ym(d));return h?r.v*mark(p)*hrs(d,l,s)/h:0}
  const f=hi&&s.a==null&&s.e==null?flexOf(L(l),s.p):null,h=f!=null?(hi>0?Math.max(hrs(d,l,s),closeOf(d,l)-s.h):Math.min(hrs(d,l,s),Math.max(1,f-s.h))):hrs(d,l,s);return h*r.v*mark(p)}
const dayCost=(d,l)=>Object.entries(sh(d,l)).reduce((a,[p,s])=>a+cost(d,l,p,s),0);
function totals(l,m){const o={n:0,h:0,c:0,hi:0,lo:0,per:{},est:new Set};for(const d of inM(m))for(const [p,s] of Object.entries(sh(d,l))){const q=o.per[p]??={n:0,h:0,c:0,hi:0,lo:0,a:0,w:0,z:0};q.n++;if(isWk(d))q.w++;if(realEnd(d,l,s)>=closeOf(d,l))q.z++;q.h+=hrs(d,l,s);q.c+=cost(d,l,p,s);q.hi+=cost(d,l,p,s,1);q.lo+=cost(d,l,p,s,-1);if(s.a!=null)q.a++;if(rate(p,d).est||!P(p).t)o.est.add(p)}
  for(const q of Object.values(o.per)){q.c=r2(q.c);q.hi=r2(q.hi);q.lo=r2(q.lo);o.n+=q.n;o.h+=q.h;o.c+=q.c;o.hi+=q.hi;o.lo+=q.lo}return o}

/* ---------- kontrola ---------- */
/* najwięcej dni z rzędu i zmian w miesiącu: własne tej osoby albo wspólne; cap['*'] = w każdym miesiącu */
const srOf=p=>P(p).sr||S.set.streak,capOf=(p,m)=>{const c=P(p).cap;return c?.[m]??c?.['*']??null},minOf=(p,m)=>{const c=P(p).mn;return c?.[m]??c?.['*']??0};
/* godziny w miesiącu: ml = co najmniej, mh = najwyżej; set.ht = o ile można się pomylić bez uwagi */
const hrsN=x=>x.ml&&x.mh?(x.ml===x.mh?x.ml:x.ml+'–'+x.mh)+' h w miesiącu':x.mh?'najwyżej '+x.mh+' h w miesiącu':x.ml?'co najmniej '+x.ml+' h w miesiącu':'';
const hrsT=x=>x.ml&&x.mh?(x.ml===x.mh?String(x.ml):x.ml+'-'+x.mh):x.mh?'do '+x.mh:x.ml?'od '+x.ml:'',hrsP=t=>{const m=/^\s*(do|od|max|min|ok\.?|około)?\s*(\d{1,3})\s*(\+)?\s*(?:(?:-|–|do)\s*(\d{1,3})\s*(\+)?)?\s*(?:h|godz\.?)?\s*$/i.exec(t||'');if(!m)return null;const a=+m[2],b=m[4]!=null?+m[4]:null,w=(m[1]||'').toLowerCase();if(!a||a>400||b!=null&&(b>400||b<a))return null;return b!=null?{ml:a,...(m[5]?{}:{mh:b})}:m[3]||w==='od'||w==='min'?{ml:a}:/^ok/.test(w)?{ml:a-10,mh:a+10}:{mh:a}},hrsSet=(y,r)=>{for(const f of['ml','mh'])if(r?.[f])y[f]=r[f];else delete y[f]};
/* ile zmian w miesiącu chce ta osoba: „18”, „22-24”, „do 12”, „od 10” */
const rngT=(p,g)=>{const a=P(p).mn?.['*'],b=P(p).cap?.['*'];return a!=null&&b!=null?(a===b?String(a):a+'-'+b):b!=null?'do '+b:a!=null?'od '+a:g==null?'':String(g)};
const rngP=x=>{const m=/^\s*(do|od|max|min)?\s*(\d{1,2})\s*(?:(?:-|–|do)\s*(\d{1,2}))?\s*$/i.exec(x||'');if(!m)return null;const a=+m[2],b=m[3]!=null?+m[3]:null,w=(m[1]||'').toLowerCase();if(a>31||b!=null&&(b>31||b<a))return null;return b!=null?{lo:a,hi:b,g:Math.round((a+b)/2)}:w==='do'||w==='max'?{hi:a,g:a}:w?{lo:a,g:a}:{g:a}};
const rngSet=(p,t,r,m='*')=>{const y=S.people[p],one=(f,v)=>{const c=y[f]??={};if(v==null)delete c[m];else c[m]=v;if(!Object.keys(c).length)delete y[f]};/* nowe życzenie na stałe zastępuje dawne limity na bieżący i następne miesiące */if(m==='*'&&(r.lo!=null||r.hi!=null))for(const f of['mn','cap'])for(const k in y[f]||{})if(k!=='*'&&k>=ym(today()))delete y[f][k];one('mn',r.lo);one('cap',r.hi);if(m==='*'&&t&&!t.use)t.goal=r.g};
const streak=(p,d)=>{let n=0;while(works(p,d)&&n<40){n++;d=add(d,-1)}return n};
const restBefore=(p,d,h)=>{const w=works(p,add(d,-1));return w?24+h-w.end:99};
const names=a=>(a||[]).map(nm).join(' lub ');
const stat=(d,l)=>staff(L(l),Object.keys(sh(d,l)),needS(L(l),dix(d)),dix(d));
/* kto przychodzi na otwarcie i kto zostaje do zamknięcia */
const ends=(d,l)=>{const t=sh(d,l),c=closeOf(d,l);return Object.keys(t).filter(p=>realEnd(d,l,t[p])>=c)},begs=(d,l)=>{const t=sh(d,l),h=Math.min(...Object.values(t).map(s=>s.h));return Object.keys(t).filter(p=>t[p].h===h)};
/* czego zabraknie, gdy do pracy zostaną tylko te osoby */
function gaps(d,l,ids){const q=L(l),o=[],R=ruAll(q).filter(r=>r.t==='any'&&!r.soft&&ruOk(r)&&ruOn(r,d)&&ruBad(r,ids)),mi=staff(q,ids,needS(q,dix(d)),dix(d)).miss.filter(k=>!R.some(r=>Object.keys(q.team).filter(p=>skOf(q,p)[k]===1).every(p=>r.p.includes(p))));for(const r of R)o.push('nie będzie nikogo z: '+names(r.p));if(mi.length)o.push('nie będzie nikogo na: '+[...new Set(mi)].map(k=>stl(q,k)).join(', '));return o}
const wkOf=d=>add(d,-dow(d)),wkCnt=(p,d)=>{let n=0;const a=wkOf(d);for(let i=0;i<7;i++)if(works(p,add(a,i)))n++;return n};
function check(d,l){
  const o=[],q=L(l),t=sh(d,l),k=Object.keys(t),e=(x,p)=>o.push({v:'e',x,p}),w=(x,p)=>o.push({v:'w',x,p}),c=closeOf(d,l);
  if(day(d,l).c){if(k.length)w('Dzień zamknięty, a są wpisane zmiany.');return o}
  const T=tplOf(d,l),need={},got={};for(const s of T)need[s.p]=(need[s.p]||0)+1;for(const p of k)got[t[p].p]=(got[t[p].p]||0)+1;
  const miss=[...new Set([...tks(q),...Object.keys(need)])].flatMap(x=>Array(Math.max(0,(need[x]||0)-(got[x]||0))).fill(POS(x,l))),lack=T.length-k.length,xs=T.filter(s=>s.x);
  if(lack>0&&lack<=xs.length)w('Jutro '+holiday(add(d,1))+': przyda się jeszcze ktoś na '+fH(xs[0].h)+'.');else if(lack>0)e((holiday(d)?'Święto ('+holiday(d)+'), potrzeba '+T.length+'. ':'')+'Brakuje '+pl(lack,'osoby','osób','osób')+': '+miss.join(', ')+'.');else if(miss.length)w('Nikt nie ma zmiany „'+[...new Set(miss)].join('”, „')+'”.');
  if(!k.length)return o;
  {const N=needS(q,dix(d)),j=dix(d),st=staff(q,k,N,j),z=ends(d,l),g=begs(d,l),R=ruAll(q).filter(r=>ruOk(r)&&ruOn(r,d)),bad=R.filter(r=>ruBad(r,r.w==='end'?z:r.w==='beg'?g:k)),mi=st.miss.filter(x=>!bad.some(r=>r.t==='any'&&!r.w&&Object.keys(q.team).filter(p=>skOf(q,p)[x]===1).every(p=>r.p.includes(p))));
    for(const r of bad)if(!(r.soft&&r.t==='any'&&!k.some(p=>r.p.includes(p))))(r.soft?w:e)(ruMsg(r,r.w==='end'?z:r.w==='beg'?g:k));if(mi.length)e('Nie ma nikogo na: '+[...new Set(mi)].map(x=>stl(q,x)).join(', ')+'.');
    for(const p in st.at)if(skOf(q,p,j)[st.at[p]]===3)w(nm(p)+' awaryjnie na: '+stl(q,st.at[p])+'.');
    for(const x of q.st)if(x.end&&N.includes(x.k)&&!mi.includes(x.k)&&!z.some(p=>umi(q,p,x.k,j)))w('Do zamknięcia ('+fH(c)+') nie zostaje nikt od: '+stl(q,x.k)+'.');
    for(const s of T)if(s.s&&!k.some(p=>t[p].p===s.p&&t[p].h===s.h&&umi(q,p,s.s,j)))w('Na '+fH(s.h)+' ma być ktoś od: '+stl(q,s.s)+'.')}
  for(const p of k){const s=t[p],n=nm(p),f=off(d,p);
    for(const x in S.locs)if(x!==l&&sh(d,x)[p])e(n+' jest tego dnia także w: '+L(x).n+'.',p);
    if(f==='W')e(n+' ma wolne, a jest wpisany na zmianę.',p);if(!active(p,d))e(n+' już nie pracuje albo jeszcze nie zaczął.',p);if(!fits(p,d,s.h,endOf(d,l,s)))w(n+' może tylko '+winT(win(d,p))+'.',p);if(f==='U')e(n+' jest na urlopie.',p);if(f==='P')w(n+': prośba o wolne niespełniona.',p);if(blocked(p,d))w(n+' zwykle nie może w: '+DF[dow(d)].toLowerCase()+'.',p);if(rhy(p,d)===false)w(n+' ma tego dnia wolne według rytmu pracy.',p);{const z=q.team[p];if(z&&z.from&&s.h<z.from)w(n+' zaczyna najwcześniej o '+fH(z.from)+'.',p);if(z&&z.to&&endOf(d,l,s)>z.to)w(n+' kończy najpóźniej o '+fH(z.to)+'.',p)}{const g=hrOf(q,p,dix(d)),c=hrCost(g,s.h);if(c>=1e4)(s.k?w:e)(n+' przychodzi '+hrT([s.h])+', a ma: '+hrWhy(g,s.h)+'.',p);else if(c>=75&&!s.k)w(n+' przychodzi '+hrT([s.h])+', a tak ma być tylko wyjątkowo.',p)}{const mx=P(p).wk;if(mx&&dow(d)===6||mx&&!works(p,add(d,1))){const y=wkCnt(p,d);if(y>mx&&![1,2,3,4,5,6].some(i=>dow(d)+i<7&&works(p,add(d,i))))w(n+': '+pl(y,'zmiana','zmiany','zmian')+' w tygodniu, limit '+mx+'.',p)}}
    const r=restBefore(p,d,s.h);if(r<S.set.rest)w(n+': tylko '+nf(r,r%1?1:0)+' h odpoczynku po poprzedniej zmianie.',p);
    const st=streak(p,d),sm=srOf(p);if(st===sm+1)w(n+': '+st+'. dzień pracy z rzędu'+(P(p).sr?', limit '+sm:'')+'.',p);else if(st>sm)o.push({v:'i',x:'',p});
    if(s.q)w(n+': zmiana niepotwierdzona.',p);
    if(P(p).t==='up'&&dow(d)===6||P(p).t==='up'&&!works(p,add(d,1))&&dow(d)===5){const wk=add(d,-dow(d));let last=0,mx=0;for(let i=0;i<7;i++){const y=works(p,add(wk,i));if(y){mx=Math.max(mx,i*24+y.s.h-last);last=i*24+y.end}}mx=Math.max(mx,168-last);if(mx<35)w(n+': w tygodniu najdłuższy odpoczynek to '+nf(mx,mx%1?1:0)+' h, a umowa o pracę wymaga 35 h.',p)}
  }
  return o.filter(x=>x.x)}
const any=(l,m)=>inM(m).some(d=>Object.keys(sh(d,l)).length);
/* wolne weekendy w miesiącu: sobota i niedziela bez pracy */
const freeWe=(p,m,to)=>inM(m).filter(d=>dow(d)===5&&ym(add(d,1))===m&&(!to||d<to)&&!works(p,d)&&!works(p,add(d,1))).length;
function monthly(l,m){const o=[],q=L(l),D=inM(m),last=D[D.length-1],pel=D.every(d=>day(d,l).c||Object.keys(sh(d,l)).length);
  for(const r of ruAll(q))if(r.soft&&r.t==='any'&&ruOk(r)){const N=D.filter(d=>{const k=Object.keys(sh(d,l));return k.length&&ruOn(r,d)&&!k.some(p=>r.p.includes(p))});if(N.length)o.push({v:'w',x:(r.w==='end'?'Na zamknięciu':r.w==='beg'?'Na otwarciu':'W pracy')+' nie ma: '+names(r.p)+', dni: '+N.map(d=>+d.slice(8)).join(', ')+'.',d:last})}
  for(const p of q.order){if(!q.team[p]||!works.any(p,m))continue;const x=P(p),h=monthH(p,m);
  {const n=cntAll(p,m),a=minOf(p,m),b=capOf(p,m);if(b!=null&&n>b)o.push({v:'w',x:nm(p)+': '+pl(n,'zmiana','zmiany','zmian')+' w miesiącu, ma być najwyżej '+b+'.',p,d:last});else if(a&&n<a&&pel&&!q.team[p].use)o.push({v:'w',x:nm(p)+': '+pl(n,'zmiana','zmiany','zmian')+' w miesiącu, ma być co najmniej '+a+'.',p,d:last})}
  if(x.mh&&h>x.mh+(S.set.ht||0)+.01||x.ml&&pel&&h<x.ml-(S.set.ht||0)-.01&&!q.team[p].use)o.push({v:'w',x:nm(p)+': '+nf(h,h%1?1:0)+' h w miesiącu, ma być '+hrsT(x).replace('-','–')+'.',p,d:last});if(x.we&&D.every(d=>day(d,l).c||Object.keys(sh(d,l)).length)&&(freeWe(p,m)<x.we||x.wx&&freeWe(p,m)>x.we))o.push({v:'w',x:nm(p)+': wolnych weekendów '+freeWe(p,m)+', ma być '+x.we+'.',p,d:last});
  /* ile zmian w zwykłych godzinach, a ile o innej porze */
  {let n=0,ok=0;const z={};for(const d of D){const s=sh(d,l)[p],g=s&&!s.k&&hrOf(q,p,dix(d));if(!g||!g.h.length||!tplOf(d,l).some(z=>hIn(g.h,z.h)))continue;n++;const c=hrCost(g,s.h);if(c<3)ok++;else if(c<75)z[s.h]=(z[s.h]||0)+1}if(Object.keys(z).length)o.push({v:'w',x:nm(p)+': w swoich godzinach '+ok+' z '+pl(n,'zmiany','zmian','zmian')+', inaczej: '+Object.keys(z).sort((a,b)=>a-b).map(h=>fH(+h)+' ('+z[h]+')').join(', ')+'.',p,d:last})}}return o}
works.any=(p,m)=>inM(m).some(d=>works(p,d));
function checks(l,m){if(!any(l,m))return [];return span(m).flatMap(d=>ym(d)!==m&&!Object.keys(sh(d,l)).length?[]:check(d,l).map(x=>({...x,d}))).concat(monthly(l,m))}

/* ---------- święta: w dni ustawowo wolne od pracy obsada z szablonu „Święto” (4 osoby) i powiadomienie, gdy kogoś brakuje ---------- */
function holi(l,a,b){const o=[];for(let d=a;d<=b;d=add(d,1)){const h=holiday(d);if(h){const c=!!day(d,l).c,n=Object.keys(sh(d,l)).length,z=tplOf(d,l).length;o.push({k:d+l,d,l,h:h+(!c&&day(d,l).o!=null?', od '+fH(day(d,l).o)+(L(l).yr?.[d.slice(5)]?.z!=null||Mr(ym(d)).day?.[d]?.[l]?.z!=null?' do '+fH(closeOf(d,l)):''):''),n,z,c,ok:c||n>=z})}}return o}
const hSeen=new Set,hOk=new Set,os=n=>pl(n,'osoba','osoby','osób');let hT;
function holPop(){clearTimeout(hT);hT=setTimeout(()=>{if(tab!=='graf'||!S.locs[ui.l]?.order.length)return;const t=today(),a=ui.m+'-01',m={};for(const l of locN())for(const x of [...holi(l,t,add(t,30)),...holi(l,a>t?a:t,span(ui.m).pop())])m[x.k]=x;const all=Object.values(m).sort((x,y)=>x.d<y.d?-1:1);
  for(const x of all){if(x.ok)hOk.add(x.k);else if(hOk.delete(x.k)){hSeen.add(x.k);toast(dm(x.d)+' to święto ('+x.h+'): wpisano '+x.n+', a potrzeba '+x.z+'.')}}
  const fd=x=>inM(ym(x.d)).filter(d=>Object.keys(sh(d,x.l)).length).length,bad=all.filter(x=>!x.ok&&(x.d<add(t,8)&&fd(x)>0||fd(x)>18));if(ui.tab!=='grafik'||dlg.open||!bad.some(x=>!hSeen.has(x.k)))return;bad.forEach(x=>hSeen.add(x.k));holDlg(bad)},300)}
function holDlg(b){open(()=>{dlg.innerHTML=`<div class="in">${head('Święto: brakuje ludzi','W dzień wolny od pracy mają być '+os(Math.max(...b.map(x=>x.z)))+'.')}<ul class="ls">${b.map((x,i)=>`<li><span><b>${dl(x.d)}, ${DF[dow(x.d)].toLowerCase()}</b><small>${esc(x.h)}${locN().length>1?', '+esc(L(x.l).n):''}</small><small class="e">${x.n?'Wpisano '+x.n+' z '+x.z:'Nikt nie jest wpisany'}</small></span><button data-h="${i}">Pokaż dzień</button></li>`).join('')}</ul><div class="row"><button class="pri" id="hu">Ułóż grafik</button><button data-x>Rozumiem</button></div></div>`;
  const go=x=>{ui.l=x.l;ui.m=ym(x.d);ui.res=null;render()};dlg.onclick=e=>{const i=e.target.dataset?.h;if(i!=null){go(b[i]);dayDlg(b[i].d)}};$('#hu').onclick=()=>{go(b[0]);autoDlg()}})}

/* ---------- automat: losowy start i stopniowe poprawianie (symulowane wyżarzanie). ls = lokale układane razem.
   keep = popraw tylko to, co łamie zasady: dzień zachowuje swoje zmiany i godziny, wymieniają się ludzie, każda wymiana kosztuje KC ---------- */
const KC=4;
/* limit wpisany osobie („najwyżej”) jest twardy: nad = o ile za dużo, u = ile kosztuje jednostka. Drożej niż puste miejsce bez stanowiska i zasady, więc automat woli zostawić puste */
const HARD=(nad,u)=>nad>.01?1e4+u*nad:0;
/* team[osoba].use: '' stały, 'F' może też tutaj, 'L' tylko w ostateczności. Cel = łączna liczba zmian, liczony z lokali, gdzie ktoś jest stały. */
const goalOf=p=>Object.values(S.locs).reduce((a,q)=>a+(q.team[p]&&!q.team[p].use?q.team[p].goal:0),0), cntAll=(p,m)=>inM(m).filter(d=>works(p,d)).length;
/* rytm pracy: ry = {n: dni pracy, f: dni wolnych, d: pierwszy dzień pracy}; null = bez rytmu */
const rhy=(p,d)=>{const r=P(p).ry;if(!r||!r.d||!(r.n>0)||!(r.f>0))return null;const c=r.n+r.f,k=Math.round((ts(d)-ts(r.d))/864e5)%c;return(k<0?k+c:k)<r.n};
const blocked=(p,d)=>{const a=P(p).nd;return!!a&&(a.includes(dow(d))||a.includes(7)&&!!holiday(d))}, active=(p,d)=>!(P(p).od&&d<P(p).od)&&!(P(p).do&&d>P(p).do),canDo=(p,d)=>!'WU'.includes(off(d,p)||'-')&&!blocked(p,d)&&active(p,d)&&rhy(p,d)!==false;
/* czy z tą zmianą (e = jej godziny) ktoś przekroczy swoje „najwyżej” w miesiącu: godziny albo liczbę zmian */
const overH=(p,d,e)=>{const x=P(p).mh,h=x?monthH(p,ym(d))+e:0;return x&&h>x+.01?h:0},overN=(p,d)=>{const c=capOf(p,ym(d));return c!=null&&cntAll(p,ym(d))>=c};
/* czemu ktoś nie może wziąć tej zmiany; '' = może */
function whyNot(p,d,l,s){const t=L(l).team[p],e=s.e??exitH(L(l),s.p,s.h,closeOf(d,l)),f=off(d,p);return!active(p,d)?'nie pracuje w tym dniu':f==='W'||f==='U'?OFF[f][1]:blocked(p,d)?'zwykle nie może w '+DW[dow(d)]:rhy(p,d)===false?'wolne wg rytmu pracy':!t?'nie jest w zespole':!t.pos.includes(s.p)?'nie ma zmiany „'+POS(s.p,l)+'”':s.h<(t.from||0)?'zaczyna od '+fh(t.from):t.to&&e>t.to?'kończy do '+fh(t.to):hrCost(hrOf(L(l),p,dix(d)),s.h)>=1e4?hrWhy(hrOf(L(l),p,dix(d)),s.h):!fits(p,d,s.h,e)?'może tylko '+winT(win(d,p)):s.s&&!umi(L(l),p,s.s,dix(d))?'nie umie: '+stl(L(l),s.s):''}
function auto(ls,from,to,fresh,sd,keep){
  const Q=ls.map(L),R=(a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296})(sd*7919+17);
  const X=[];for(let d=add(from,-9);d<=add(to,9);d=add(d,1))X.push(d);
  const nX=X.length,i0=9,i1=nX-10,nd=i1-i0+1,DI=X.map(dix),mo=ym(from),ppl=[...new Set(Q.flatMap(q=>q.order.filter(p=>q.team[p])))].slice(0,31),ix=Object.fromEntries(ppl.map((p,n)=>[p,n]));
  const wrk=ppl.map(()=>Array(nX).fill(null)),wk=X.map(isWk),slots=[],fix=Q.map(()=>X.map(()=>[])),bd=Q.map(()=>X.map(()=>[])),was=Q.map(()=>X.map(()=>[])),bal=keep?.2:1,clo=ls.map(l=>X.map(d=>closeOf(d,l)));
  /* zasady: 1500 = musi, 60 = lepiej, żeby */
  const RU=new Map(Q.map(q=>[q,ruAll(q)])),HR=Q.map(q=>q.ru.some(r=>r.t==='hr')?ppl.map(p=>Array.from({length:8},(_,j)=>hrOf(q,p,j))):null);
  const rc=(q,ids,j,w)=>{let c=0;for(const r of RU.get(q))if((r.w||'')===w&&ruOk(r)&&(!r.d?.length||r.d.includes(j)))c+=ruBad(r,ids)*(r.soft?60:1500);return c};
  const memo2=f=>Q.map(q=>{const M=Array.from({length:8},()=>new Map);return(m,j)=>{let v=M[j].get(m);if(v===undefined)M[j].set(m,v=f(q,ppl.filter((_,n)=>m>>>n&1),j));return v}}),
    stC=memo2((q,ids,j)=>{const r=staff(q,ids,needS(q,j),j);let c=r.c+1500*r.miss.length+rc(q,ids,j,'');for(const p of ids)if(!r.at[p]&&!q.st.some(s=>s.x&&skOf(q,p,j)[s.k]))c+=14;return c}),
    enC=memo2((q,ids,j)=>{let c=rc(q,ids,j,'end');for(const s of q.st){if(!s.end||!needAt(s,j))continue;const b=Math.min(9,...ids.map(p=>skOf(q,p,j)[s.k]||9));c+=b>3?40:[0,0,3,6][b]}return c}),
    bgC=memo2((q,ids,j)=>rc(q,ids,j,'beg')),/* dodatkowa osoba przed świętem: stanowiska i „zawsze ktoś” muszą być obsadzone bez niej, zakazy dotyczą też jej */exC=memo2((q,ids,j)=>{let c=0;for(const r of RU.get(q))if(r.t!=='any'&&!r.w&&ruOk(r)&&(!r.d?.length||r.d.includes(j)))c+=ruBad(r,ids)*(r.soft?60:1500);return c}),hasB=Q.map(q=>q.ru.some(r=>r.w==='beg')),
    use=Q.map(q=>ppl.map(p=>q.team[p]?.use||'')),main=ppl.map((p,n)=>Q.some((q,y)=>q.team[p]&&!use[y][n]));
  X.forEach((d,i)=>{for(const x in S.locs){const y=ls.indexOf(x);for(const [p,s] of Object.entries(sh(d,x))){if(y>=0&&i>=i0&&i<=i1&&fresh&&!s.k&&!day(d,x).k){if(keep)was[y][i].push({p,s});continue}const o={h:s.h,e:realEnd(d,x,s),p:s.p,y};if(ix[p]!=null)wrk[ix[p]][i]=o;if(y>=0)fix[y][i].push({pi:ix[p]??-1,...o})}}});
  Q.forEach((q,y)=>{const isG=k=>tyOf(q,k).e[0]==='end';for(let i=i0;i<=i1;i++){const d=X[i],l=ls[y];if(day(d,l).c||day(d,l).k)continue;const left=tplOf(d,l).map(s=>({...s}));
    for(const f of fix[y][i]){let j=-1,b=99;left.forEach((s,n)=>{if(s.p===f.p&&Math.abs(s.h-f.h)<b){b=Math.abs(s.h-f.h);j=n}});if(j<0){j=left.map(s=>isG(s.p)).lastIndexOf(true);if(j<0)j=left.length-1}if(j>=0)left.splice(j,1)}
    const add1=(s,w)=>{const o={i,y,d,l,p:s.p,h:s.h,s:s.s,x:s.x,e:w?realEnd(d,l,w.s):exitH(q,s.p,s.h,clo[y][i]),who:-1};if(w){o.old=w.p;o.was=ix[w.p]??-2;if(w.s.e!=null)o.ce=w.s.e}if(s.s)o.sk=ppl.map(p=>SKC[skOf(q,p,DI[i])[s.s]]||0);if(HR[y]){const TT=tplOf(d,l),c=ppl.map((p,n)=>{const g=HR[y][n][DI[i]],c=hrCost(g,s.h);return c<75&&g&&!g.m&&g.h.length&&!TT.some(z=>hIn(g.h,z.h))?0:c});if(c.some(Boolean))o.sk=ppl.map((_,n)=>(o.sk?o.sk[n]:0)+c[n])}
      o.can=ppl.map((_,n)=>n).filter(n=>{const t=q.team[ppl[n]];return t&&(t.use||t.goal>0||rhy(ppl[n],d)||n===o.was)&&!whyNot(ppl[n],d,l,o)&&!wrk[n][i]});bd[y][i].push(slots.length);slots.push(o)};
    /* wpisane zmiany (keep): najpierw te, które dokładnie pasują do szablonu dnia, potem ten sam rodzaj o innej godzinie, na końcu reszta */
    {const W=was[y][i].slice();for(const g of[.01,99])for(const w of W){if(w.t)continue;let j=-1,b=g;left.forEach((s,n)=>{const c=Math.abs(s.h-w.s.h);if(s.p===w.s.p&&c<b){b=c;j=n}});if(j>=0)w.t=left.splice(j,1)[0]}
      for(const w of W){const s=w.t||(left.length?{...left.pop(),s:''}:{});add1({p:w.s.p,h:w.s.h,s:s.s},w)}}
    for(const s of left)add1(s)}});
  const ask=ppl.map(p=>X.map(d=>off(d,p)==='P')),fx=ppl.map((_,n)=>wrk[n].slice(i0,i1+1).filter(Boolean).length),avgH=slots.reduce((a,o)=>a+o.e-o.h,0)/(slots.length||1)||10;
  /* limity osoby: zmiany w tygodniu, godziny i wolne weekendy w miesiącu, rytm */
  const wi=X.map(d=>Math.round((ts(wkOf(d))-ts(wkOf(X[0])))/6048e5)),w0=wi[i0],w1=wi[i1],mon=X.map((d,i)=>i).filter(i=>dow(X[i])===0&&wi[i]>=w0&&wi[i]<=w1&&i+6<nX),inMo=X.map((d,i)=>i>=i0&&i<=i1&&ym(d)===mo),sat=X.map((d,i)=>i).filter(i=>i>=i0&&i<i1&&dow(X[i])===5&&inMo[i]&&inMo[i+1]);
  const lim=ppl.map(p=>{const x=P(p);let h0=0;for(const d of inM(mo))if(d<from||d>to){const w=works(p,d);if(w)h0+=w.end-w.s.h}return{wk:+x.wk||0,sr:srOf(p),mh:+x.mh||0,ml:+x.ml||0,hx:!!x.ml,h0,we:x.we?Math.min(sat.length,Math.max(0,x.we-freeWe(p,mo,from))):0,wx:!!x.wx,up:x.t==='up',ry:x.ry?X.map(d=>rhy(p,d)===true&&canDo(p,d)):null}});
  /* cel: proporcjonalnie do celów z zespołu, pomniejszony o dni, gdy ktoś nie może; limity są nie do przekroczenia, resztę biorą pozostali. Kto nie jest tu stały, ma cel równy temu, co już ma wpisane. */
  const out=ppl.map(p=>inM(mo).filter(d=>(d<from||d>to)&&works(p,d)).length),cap=ppl.map((p,n)=>{const c=capOf(p,mo);return c==null?null:Math.max(0,c-out[n])});
  const tot=slots.length+fx.reduce((a,b,n)=>a+(main[n]?b:0),0)||1,A=ppl.map(p=>{let a=0;for(let i=i0;i<=i1;i++)if(canDo(p,X[i]))a++;return a}),g0=ppl.map((p,n)=>main[n]?goalOf(p)*A[n]/nd:0),
    ub=ppl.map((p,n)=>{const z=lim[n];return Math.min(A[n],cap[n]??99,z.wk?z.wk*nd/7:99,z.mh?Math.max(0,z.mh-z.h0)/avgH:99)}),goal=ppl.map((_,n)=>!main[n]?fx[n]:lim[n].ry?ub[n]:0),
    /* najmniej zmian: gdy układa się tylko część miesiąca, liczy się odpowiednia część */
    inD=inMo.filter(Boolean).length,lat=inM(mo).filter(d=>d>to&&ls.some(k=>!day(d,k).c&&!Object.keys(sh(d,k)).length)).length,hq=inD/(inD+lat||1),/* cel w godzinach, gdy ktoś ma podane godziny: środek przedziału albo tyle, ile wypada z podziału */lb=ppl.map((p,n)=>{const x=lim[n],z=main[n]?minOf(p,mo):0;if(x.ml&&main[n]&&!z)return Math.min(ub[n],Math.max(0,x.ml-x.h0)*hq/avgH);return z?Math.min(ub[n],Math.max(0,z-out[n])*inD/(inD+lat||1)):0});
  {const F=ppl.map((_,n)=>n).filter(n=>main[n]&&!lim[n].ry);let rest=Math.max(0,tot-ppl.reduce((a,_,n)=>a+(main[n]&&lim[n].ry?goal[n]:0),0)),open=F.slice();for(let k=0;k<2*ppl.length+2&&open.length;k++){const sg=open.reduce((a,n)=>a+g0[n],0)||1,f=rest/sg,full=open.filter(n=>g0[n]*f>ub[n]),low=full.length?[]:open.filter(n=>g0[n]*f<lb[n]);if(!full.length&&!low.length){for(const n of open)goal[n]=g0[n]*f;break}for(const n of full){goal[n]=ub[n];rest-=ub[n]}for(const n of low){goal[n]=lb[n];rest-=lb[n]}rest=Math.max(0,rest);open=open.filter(n=>!full.includes(n)&&!low.includes(n))}}
  /* gdy ktoś ma podane godziny w miesiącu, dzielę pracę w godzinach: każdy dostaje to samo miejsce w swoim przedziale (np. wszyscy bliżej dołu), a bez podanych godzin: cel ±20% */
  const hb=ppl.map((_,n)=>{let h=lim[n].h0;for(let i=i0;i<=i1;i++){const a=wrk[n][i];if(a&&inMo[i])h+=a.e-a.h}return h}),hg=ppl.map(()=>0),ht=+S.set.ht||0,hc=(v,k)=>v<=.01?0:v<=ht?5+2*v:2*ht+25+k*(v-ht);
  if(lim.some((z,n)=>z.ml&&main[n])&&inD){
    const F=ppl.map((_,n)=>n).filter(n=>main[n]),av=ppl.map((_,n)=>{const c=[0,0],h=[0,0];for(const o of slots)if(o.can.includes(n)){const g=o.sk&&o.sk[n]>4?0:1;c[g]++;h[g]+=o.e-o.h}return c[1]?h[1]/c[1]:c[0]?h[0]/c[0]:avgH}),
      Z=F.map(n=>{const p=ppl[n],z=lim[n],v=av[n],mn=minOf(p,mo),cp=capOf(p,mo),w=Math.min(goalOf(p),.72*inM(mo).filter(d=>canDo(p,d)).length)*v,lo=z.ml||(mn?mn*v:.8*w),hi=Math.min(z.mh||999,cp!=null&&!z.ml?cp*v:999,z.ml?z.mh||1.15*z.ml:mn?1.15*mn*v:1.2*w);
        let c=0;for(let i=i0;i<=i1;i++)if(inMo[i]&&!wrk[n][i]&&canDo(p,X[i]))c++;const top=hb[n]+c*(z.ry?1:z.sr/(z.sr+1))*v/hq;/* bz: o = oddaje zmiany, gdy komuś brakuje godzin, d = tyle, na ile pozwala dostępność */const bz=P(p).bz,mx=Math.max(hb[n],Math.min(z.mh||1e9,cp!=null?hb[n]+Math.max(0,cap[n]-fx[n])*v:1e9)),o=z.ry?{f:top}:bz==='o'?{lo:0,hi:w,a:hb[n],b:Math.max(hb[n],top)}:bz==='d'&&!z.ml&&!z.mh?{lo:.8*w,hi:Math.max(.8*w,top),a:hb[n],b:Math.max(hb[n],top)}:{lo:Math.min(lo,hi),hi:Math.max(lo,hi),a:hb[n],b:Math.max(hb[n],top)};
        /* cel nigdy nie jest większy niż „najwyżej” */for(const k of['f','hi','lo','b'])if(o[k]!=null)o[k]=Math.min(o[k],mx);return o}),
      at=t=>Z.map(z=>z.f??Math.min(z.b,Math.max(z.a,t<1?z.lo*t:t<2?z.lo+(t-1)*(z.hi-z.lo):z.hi*(t-1)))),need=F.reduce((a,n)=>a+hb[n],0)+slots.reduce((a,o)=>a+(inMo[o.i]?o.e-o.h:0),0)/hq;
    let a=0,b=5;for(let k=0;k<40;k++){const t=(a+b)/2;if(at(t).reduce((x,y)=>x+y,0)<need)a=t;else b=t}
    at(a).forEach((x,k)=>{const n=F[k];hg[n]=hb[n]+(x-hb[n])*hq;goal[n]=fx[n]+(hg[n]-hb[n])/av[n]})}
  const hl=lim.map((x,n)=>x.ml?hb[n]+(x.ml-hb[n])*hq:0);
  const fl=fix.flatMap((a,y)=>a.flatMap((b,i)=>i>=i0&&i<=i1?b.map(o=>({...o,i,y})):[])),nW=slots.filter(o=>wk[o.i]).length+fl.filter(o=>wk[o.i]).length,fee=ls.length>1?3:12;
  /* rodzaje zmian dzielone po równo (np. wcześniejsze wyjście albo zamykanie) */
  const FA=[],fi=Q.map((q,y)=>Object.fromEntries(q.ty.filter(t=>t.f).map(t=>{const c=ppl.map((p,n)=>q.team[p]&&!q.team[p].use&&q.team[p].pos.includes(t.k)?goal[n]:0);FA.push({c,s:c.reduce((a,b)=>a+b,0)||1,n:[...slots,...fl].filter(o=>o.y===y&&o.p===t.k).length});return[t.k,FA.length-1]})));
  const dc=k=>{const y=k/nX|0,i=k%nX,B=bd[y][i],j=DI[i];if(!B.length)return 0;let c=0,m=0,mx=0,en=0,bg=0,mh=99;const z=clo[y][i],see=(n,e,h,x)=>{const b=1<<n;if(x)mx|=b;else m|=b;if(e>=z&&!x)en|=b;if(h<mh){mh=h;bg=b}else if(h===mh)bg|=b};
    for(const f of fix[y][i])if(f.pi>=0)see(f.pi,f.e,f.h);for(const x of B){const o=slots[x];if(o.who<0)c+=400;else{see(o.who,o.e,o.h,o.x);if(o.was>=0&&o.who!==o.was)c+=KC;if(ask[o.who][i])c+=160;const u=use[y][o.who];if(u)c+=u==='L'?70:fee;if(o.sk)c+=o.sk[o.who]}}
    return c+stC[y](m,j)+(mx?exC[y](m|mx,j)-exC[y](m,j):0)+enC[y](en,j)+(hasB[y]?bgC[y](bg,j):0)};
  const pc=n=>{const w=wrk[n],z=lim[n],fc=FA.map(()=>0);let c=0,run=0,cnt=0,we=0,hh=z.h0,wc=0,cw=-1;for(let i=1;i<nX;i++){const a=w[i];if(z.wk&&wi[i]!==cw){if(cw>=w0&&wc>z.wk)c+=120*(wc-z.wk);cw=wi[i];wc=0}
      if(a){wc++;run++;if(run>z.sr)c+=140;/* limit dni z rzędu jest ważniejszy niż życzenia „jeśli się da” (60) */const b=w[i-1];if(b){const r=24+a.h-b.e;if(r<S.set.rest)c+=80+8*(S.set.rest-r)}else if(!w[i+1])c+=1.2;if(i>=i0&&i<=i1){cnt++;if(wk[i])we++;if(a.y>=0){const g=fi[a.y][a.p];if(g!==undefined)fc[g]++}if((z.mh||z.ml)&&inMo[i])hh+=a.e-a.h}}else{if(run&&w[i+1])c+=.7;run=0;if(z.ry&&i>=i0&&i<=i1&&z.ry[i])c+=3}}
    if(z.wk&&cw<=w1&&wc>z.wk)c+=120*(wc-z.wk);if(z.mh)c+=HARD(hh-z.mh,1250);if(z.ml&&main[n])c+=hc(hl[n]-hh,8);/* umowa o pracę: w każdym tygodniu 35 h odpoczynku bez przerwy */if(z.up)for(const i of mon){let l=0,x=0;for(let j=0;j<7;j++){const a=w[i+j];if(a){x=Math.max(x,j*24+a.h-l);l=j*24+a.e}}if(Math.max(x,168-l)<35)c+=60}if(z.we||z.wx){let f=0,m=0;for(const i of sat){const k=(w[i]?0:1)+(w[i+1]?0:1);m+=k;if(k>1)f++}if(f<z.we)c+=70*(z.we-f);if(z.wx)c+=25*Math.max(0,m-2*z.we)}
    c+=bal*1.6*(z.hx&&main[n]?(hh-hg[n])/avgH:cnt-goal[n])**2;if(cap[n]!=null)c+=HARD(cnt-cap[n],1e4);if(lb[n]&&cnt<lb[n]-.5)c+=60*(lb[n]-cnt)**2;if(main[n]){c+=bal*.5*(we-goal[n]*nW/tot)**2;for(let g=0;g<fc.length;g++){const x=FA[g];if(x.c[n])c+=bal*.25*(fc[g]-x.c[n]*x.n/x.s)**2}}return c};
  const setW=(k,n)=>{const o=slots[k];if(o.who>=0)wrk[o.who][o.i]=null;o.who=n;if(n>=0)wrk[n][o.i]={h:o.h,e:o.e,p:o.p,y:o.y}};
  const key=o=>o.y*nX+o.i,at=X.map((_,i)=>bd.flatMap(b=>b[i]));let best=null,bc=1e18;
  for(let go=0;go<3;go++){
    slots.forEach((_,k)=>setW(k,-1));if(keep)slots.forEach((o,k)=>{if(o.was>=0&&o.can.includes(o.was)&&!wrk[o.was][o.i])setW(k,o.was)});slots.forEach((o,k)=>{if(o.who>=0)return;const f=o.can.filter(n=>!wrk[n][o.i]);if(f.length)setW(k,f[R()*f.length|0])});
    const D=Array.from({length:ls.length*nX},(_,k)=>dc(k)),W=ppl.map((_,n)=>pc(n));let C=D.concat(W).reduce((a,b)=>a+b,0);const IT=slots.length?70000*ls.length:0;
    for(let it=0;it<IT;it++){const T=(keep?12:60)*Math.pow(.004,it/IT),k=R()*slots.length|0,o=slots[k],old=o.who;let ch=[],n;
      if(R()<.62){n=o.can.length?o.can[R()*o.can.length|0]:-1;if(n===old||n<0)continue;const b=at[o.i].find(x=>x!==k&&slots[x].who===n);
        if(b!=null){if(old>=0&&!slots[b].can.includes(old))continue;ch=[[k,old],[b,n]];setW(b,-1);setW(k,n);setW(b,old)}else if(wrk[n][o.i])continue;else{ch=[[k,old]];setW(k,n)}}
      else if(old>=0&&R()<.04){ch=[[k,old]];setW(k,-1)}
      else{const k2=R()*slots.length|0,z=slots[k2],y=z.who;if(z.i===o.i||old<0||y<0||old===y||!o.can.includes(y)||!z.can.includes(old)||wrk[y][o.i]||wrk[old][z.i])continue;ch=[[k,old],[k2,y]];setW(k,y);setW(k2,old)}
      const ks=[...new Set(ch.map(c=>key(slots[c[0]])))],ps=[...new Set(ch.flatMap(c=>[c[1],slots[c[0]].who]).filter(x=>x>=0))],nk=ks.map(dc),np=ps.map(pc);
      let dlt=0;ks.forEach((i,j)=>dlt+=nk[j]-D[i]);ps.forEach((p,j)=>dlt+=np[j]-W[p]);
      if(dlt<=0||R()<Math.exp(-dlt/T)){C+=dlt;ks.forEach((i,j)=>D[i]=nk[j]);ps.forEach((p,j)=>W[p]=np[j]);if(C<bc-1e-9){bc=C;best=slots.map(s=>s.who)}}
      else{ch.forEach(c=>setW(c[0],-1));ch.forEach(c=>setW(c[0],c[1]))}}
    if(best===null){bc=C;best=slots.map(s=>s.who)}}
  /* popraw: gdy nikt inny nie może wziąć zmiany, zostaje u tej samej osoby, chyba że przekracza jej „najwyżej” */
  if(keep){slots.forEach((_,k)=>setW(k,-1));slots.forEach((_,k)=>{if(best[k]>=0)setW(k,best[k])});slots.forEach((o,k)=>{const n=o.was;if(best[k]>=0||!(n>=0))return;/* przeniesiony tego dnia na inne miejsce */if(slots.some((z,j)=>z.i===o.i&&best[j]===n)){o.gone=1;return}if(!o.can.includes(n)||wrk[n][o.i])return;let h=lim[n].h0,c=0;for(let i=i0;i<=i1;i++){const a=wrk[n][i];if(a){c++;if(inMo[i])h+=a.e-a.h}}if(lim[n].mh&&h+o.e-o.h>lim[n].mh+.01||cap[n]!=null&&c>=cap[n])o.gone=1;else setW(k,n)})}
  const nw=slots.map((s,k)=>({s,n:best[k]})).filter(x=>!keep||x.s.old===undefined||ppl[x.n]!==x.s.old);
  return {put:nw.map(({s,n})=>({d:s.d,l:s.l,p:ppl[n],s:{p:s.p,h:s.h,...(s.ce!=null?{e:s.ce}:{})}})).filter(x=>x.p),del:nw.filter(x=>x.s.old!==undefined&&(x.n>=0||x.s.gone)).map(({s})=>({d:s.d,l:s.l,p:s.old})),empty:slots.filter((s,k)=>best[k]<0),cost:bc}}
/* dzień zostawiony tak, jak jest: automat nic w nim nie zmienia i nikogo nie dodaje */
function runAuto(ls,from,to,fresh,sd,keep){ls=[].concat(ls);const r=auto(ls,from,to,fresh,sd,keep);if(keep)for(const x of r.del)put(x.d,x.l,x.p,null);else if(fresh)for(const l of ls)for(let d=from;d<=to;d=add(d,1))for(const [p,s] of Object.entries(sh(d,l)))if(!s.k&&!day(d,l).k)put(d,l,p,null);for(const x of r.put)put(x.d,x.l,x.p,x.s);return r}

/* ---------- zapis: dokumenty graf/ustawienia, graf/m-RRRR-MM i graf/ekipa (tylko imiona, dla kucharzy) ---------- */
let seen={},dirty=false,tm=0,noSql=false,noZ=false;
const docs=()=>{const o={ustawienia:{v:1,set:S.set,people:S.people,locs:S.locs}};for(const m in S.months)o['m-'+m]=S.months[m];return o};
/* zatwierdzenie miesiąca: pub = data; gdy grafików jest kilka, każdy zatwierdza się osobno: pl = grafik → data */
const pubOf=(m,l)=>{const x=Mr(m);return x.pl?x.pl[l]||'':x.pub||''},pubSplit=x=>{if(x.pub&&!x.pl)x.pl=Object.fromEntries(Object.keys(S.locs).map(k=>[k,x.pub]))};
function pubSet(m,l,on){const x=M(m),A=locN();if(A.length<2&&!x.pl){if(on)x.pub=on;else delete x.pub;return}pubSplit(x);x.pl??={};if(on)x.pl[l]=on;else delete x.pl[l];if(A.every(k=>x.pl[k]||!any(k,m))&&Object.keys(x.pl).length)x.pub=on||x.pub||today();else delete x.pub;if(!Object.keys(x.pl).length)delete x.pl}
const ekipa=()=>{const t=today(),A=locN(),q=new Set(A.flatMap(l=>L(l).order.filter(p=>L(l).team[p])));const MS=Object.keys(S.months).filter(m=>A.some(l=>pubOf(m,l))).sort(),pub=MS.filter(m=>A.every(l=>pubOf(m,l)||!any(l,m))),mm=MS.filter(m=>m>=ym(add(t.slice(0,8)+'01',-1))),one=A.length<2;
  /* z = zatwierdzone zmiany: dzień → [od, do, nazwa, lokal]; bez stawek i kosztów */
  const z=p=>{const o={};for(const m of mm)for(const l of A){if(!pubOf(m,l))continue;for(const d of inM(m)){const s=sh(d,l)[p];if(s)o[d]=[s.h,endOf(d,l,s),POS(s.p,l),...(one?[]:[L(l).n])]}}return Object.keys(o).length?{z:Object.fromEntries(Object.entries(o).sort())}:{}};
  /* c = miesiące zatwierdzone dla tej osoby (tylko przy kilku grafikach) */
  const c=p=>one?{}:{c:MS.filter(m=>A.some(l=>L(l).team[p]&&pubOf(m,l)))};
  return{p:[...q].filter(p=>!(P(p).do&&P(p).do<t)).map(id=>({id,n:nm(id),...z(id),...c(id)})),closed:pub,dl:S.set.dl}};
function adopt(){const g=X2.graf||{};/* nowa restauracja: nazwa lokalu znana dopiero po zalogowaniu */if(!g.ustawienia&&!dirty&&S&&S.locs&&S.locs.r1&&S.locs.r1.n==='Kitchen Control')S.locs.r1.n=rName();if(dirty||Object.keys(g).every(k=>g[k]===seen[k])&&Object.keys(seen).every(k=>k in g))return;seen={...g};const u=g.ustawienia;if(!u){S=blank();return}const s={v:1,set:cl(u.set),people:cl(u.people),locs:cl(u.locs),months:{}};for(const k in g)if(k.startsWith('m-'))s.months[k.slice(2)]={sh:{},day:{},off:{},rev:{},...cl(g[k])};S=up(s)}
function save(){dirty=true;clearTimeout(tm);tm=setTimeout(flush,450)}
function flush(){clearTimeout(tm);if(!dirty)return;dirty=false;const o={...docs(),ekipa:ekipa()};for(const k in o){const n=cl(o[k]);if(same(n,X2.graf[k]))continue;X2.graf[k]=n;seen[k]=n;grPut(k,n)}}
addEventListener('pagehide',flush);
const same=(a,b)=>{if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const k=Object.keys(a),j=Object.keys(b);return k.length===j.length&&k.every(x=>same(a[x],b[x]))};
function mutate(fn,quiet){const b=JSON.stringify(S);fn();if(JSON.stringify(S)===b)return true;undo.push(b);if(undo.length>60)undo.shift();redo=[];save();if(quiet)memo={};else render();return true}
function back(a,b){if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());if(!S.locs[ui.l])ui.l=Object.keys(S.locs)[0];ui.res=null;save();render()}
let tt;function toast(x,ms){const t=$('#toast');t.textContent=x;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,ms||3200)}


