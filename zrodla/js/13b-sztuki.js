/* ---------- zamawianie na sztuki i sprawdzanie dostawy ----------
   Towar kalibrowany („ok. 400 g”, „3–4 kg”) jest na fakturze w kg, a zamawia się go na sztuki. Program poznaje go po nazwie z faktury,
   liczy, ile sztuk przyszło, i w sztukach podpowiada. Wybór ręczny: products.ou = 'szt' albo 'kg'. Ceny i historia zostają w kg. */
const kgT=v=>v<1?Math.round(v*1000)+' g':String(Math.round(v*100)/100).replace('.',',')+' kg';
/* waga 1 sztuki z nazwy: a–b w kg, w = środek, k = kalibracja, f = stała waga opakowania. IQF, karton „5/4kg” i porcje „120–160 g” to nie sztuki */
function kalW(s){const n=String(s||'').toLowerCase().replace(/ł/g,'l').replace(/[–—−]/g,'-').replace(/(\d),(?=\d)/g,'$1.'),K=(v,u)=>u==='g'?v/1000:+v;let m;
 if(/\biqf\b|\d\s*\/\s*\d+(?:\.\d+)?\s*kg\b/.test(n))return null;
 if(m=/(\d+(?:\.\d+)?)\s*(kg|g)?\s*-\s*(\d+(?:\.\d+)?)\s*(kg|g)\b/.exec(n)){const a=K(m[1],m[2]||m[4]),b=K(m[3],m[4]);return a>0&&b>a&&b<=a*3&&b>.25?{a,b,w:(a+b)/2,k:1,t:a<1===b<1?kgT(a).split(' ')[0]+'–'+kgT(b):kgT(a)+'–'+kgT(b)}:null}
 if(m=/(?:\bok\.?|\bokolo|\bca\.?|~)\s*(\d+(?:\.\d+)?)\s*(kg|g)\b/.exec(n)){const w=K(m[1],m[2]);return w>0?{a:w*.8,b:w*1.25,w,k:1,t:'ok. '+kgT(w)}:null}
 if(m=/(\d+(?:\.\d+)?)\s*(?:kg\s*\+|\+\s*kg\b)|\+\s*(\d+(?:\.\d+)?)\s*kg?\b/.exec(n)){const w=+(m[1]||m[2]);return w>0?{a:w,b:w*1.35,w:w*1.1,k:1,t:'od '+kgT(w)}:null}
 if(m=/(?:^|[^\d.\/])(\d+(?:\.\d+)?)\s*(kg|g)\b/.exec(n)){const w=K(m[1],m[2]);return w>0?{a:w,b:w,w,f:1,t:kgT(w)}:null}
 return null}
/* 2,2 kg albo 1,1 kg w opakowaniu: w kg wychodzą dziwne liczby, więc też na sztuki; 5 kg marchwi zostaje w kg */
const kalF=z=>!!z&&!!z.f&&Math.abs(z.w-Math.round(z.w))>.001;
/* ile sztuk ważyło razem q kg: taka liczba, przy której 1 sztuka najlepiej mieści się w kalibracji */
function pcN(q,z){if(!z||!(q>0))return 0;let b=1,bd=1e9;for(let n=1,N=Math.min(3000,Math.ceil(q/z.a)+1);n<=N;n++){const x=q/n,e=(x<z.a?z.a/x:x>z.b?x/z.b:1)-1+Math.abs(Math.log(x/z.w))/50;if(e<bd-1e-9){bd=e;b=n}}return b}
/* nazwy i jednostki z faktur dla każdego produktu, najnowsze pierwsze; na końcu nazwy zapamiętane przy wczytywaniu */
let OUC={v:-1};
function ouM(){const n=Object.keys(X2.invo).length,g=Object.keys(X2.imap).length;if(OUC.v===PV&&OUC.n===n&&OUC.g===g&&OUC.a===ABCX)return OUC;const N=new Map(),A=(k,x)=>{const L=N.get(k);if(L)L.push(x);else N.set(k,[x])};
 for(const v of Object.values(X2.invo).sort((a,b)=>(b.date||'').localeCompare(a.date||'')))for(const l of v.lines||[])if(l.qty>0)A(l.pid,{n:l.name,u:l.unit,q:l.qty,cq:l.cq,d:v.date,s:!!l.unit&&!WU(l.unit),z:kalW(l.name)});
 for(const e of Object.values(X2.imap))if(e&&e.pid&&e.pid!=='-')A(e.pid,{n:e.name,z:kalW(e.name)});
 return OUC={v:PV,n,g,a:ABCX,N,m:new Map()}}
/* wiersz faktury, z którego jest ten zakup */
const ouL=(p,e)=>(ouM().N.get(p.id)||[]).find(x=>x.d===e.d&&Math.abs((x.cq??x.q)-Math.abs(e.q))<.001);
/* {w: średnia waga 1 sztuki w jednostce z faktury (0 = nie wiadomo), z: kalibracja, t: kalibracja, której nie ma w nazwie, au: tak wychodzi z nazwy} */
function ouI(p){const C=ouM();let r=C.m.get(p.id);if(r)return r;const z0=kalW(p.name);
 if(role==='cook'){const u=ostD()[p.id]||[];r={w:+u[3]||(z0?z0.w:0),z:z0,t:'',au:u[3]>0||!!z0&&(!!z0.k||kalF(z0))}}
 else{const L=C.N.get(p.id)||[],lt=L.find(x=>x.u),z=(L.find(x=>x.u&&x.z)||0).z||z0||(L.find(x=>x.z)||0).z||null,au=!!z0&&(!!z0.k||kalF(z0))||L.some(x=>x.z&&(x.z.k||kalF(x.z)))||!!lt&&lt.s;let kg=0,n=0;
  /* średnia z ostatnich dostaw, które pasują do tej kalibracji */
  if(!z||!z.f)for(const e of buys(p).filter(e=>e.q>0).slice(-12)){const x=ouL(p,e),c=x&&x.s?x.q:pcN(e.q,x&&x.z||z),y=x&&x.s?x.cq||0:e.q,a=y/c;if(c>0&&y>0&&(!z||a>=z.a*.9&&a<=z.b*1.1)){kg+=y;n+=c}}
  r={w:Math.round((n?kg/n:z?z.w:0)*1000)/1000,z,t:z&&!z0?z.t:'',au}}
 C.m.set(p.id,r);return r}
/* null = zamawiam w jednostce z faktury */
const ouOf=p=>!p||!WU(p.unit)||p.ou===p.unit?null:(r=>p.ou==='szt'||r.au?r:null)(ouI(p)),ouU=p=>ouOf(p)?'szt':p.unit,ouWg=p=>{const o=ouOf(p);return o&&o.w||1}/* ile jednostek z faktury ma jedna zamawiana */,ouZl=(p,q)=>{const o=ouOf(p);return q*p.price*(o?o.w:1)};
/* ile sztuk albo kg z faktury było w jednym zakupie */
const ouPc=(p,e)=>{const o=ouI(p),q=Math.abs(e.q),x=ouL(p,e);return(x&&x.s?x.q:pcN(q,x&&x.z||o.z)||(o.w>0?Math.max(1,Math.round(q/o.w)):0))*Math.sign(e.q)};
/* kg na zamówieniu: worek (5 kg marchwi, 3 kg mozzarelli), luzem co 1 kg, a mało co 0,5 kg */
function kgKrok(p,sum){const Q=buys(p).filter(e=>e.q>0).slice(-12).map(e=>e.q*2);if(!Q.length)return 1;if(Q.every(q=>Math.abs(q-Math.round(q))<.01)){let g=0;for(const q of Q){let a=Math.round(q),b=g;while(b)[a,b]=[b,a%b];g=a}const z=ouI(p).z;if(z&&z.f&&z.w>=1&&Math.abs(g/2/z.w-Math.round(g/2/z.w))<.001)return z.w;if(g>=3&&Q.length>=3&&new Set(Q).size>1)return g/2}return sum<1.5?.5:1}
const okr=(q,k)=>k>=1.5?Math.max(k,Math.round(q/k)*k):q>=5?Math.round(q):q>=.4?Math.max(.5,Math.round(q*2)/2):Math.max(.1,Math.round(q*10)/10);
/* ostatnia dostawa każdego produktu: [ilość z faktury, ile dni z dostawą przez 45 dni, dzień, waga 1 sztuki, ile sztuk, krok w kg]; kucharz dostaje to gotowe od szefa, bez cen */
let OSD=null;
function ostD(){if(role==='cook')return ABCX&&ABCX.u||{};const C=ouM();if(OSD&&OSD.c===C&&OSD.d===today())return OSD.m;const s=daysAgo(45),f=daysAgo(180),m={};
 for(const p of P.values()){if(onlyS(p))continue;const by={};for(const e of buys(p))if(e.d>=f&&e.q>0)(by[e.d]??=[]).push(e);const ds=Object.keys(by).sort();if(!ds.length)continue;
  const d=ds[ds.length-1],o=ouOf(p),/* faktura w sztukach, a produkt w kg: waga z nazwy */kg=e=>{const x=o&&ouL(p,e);return x&&x.s&&x.cq==null&&o.w>0?x.q*o.w:e.q},r=[Math.round(by[d].reduce((a,e)=>a+kg(e),0)*1000)/1000,ds.filter(x=>x>=s).length,d];if(o)r.push(o.w,by[d].reduce((a,e)=>a+ouPc(p,e),0));else if(WU(p.unit)){const k=kgKrok(p,r[0]);if(k!==1)r.push(0,0,k)}m[p.id]=r}
 OSD={c:C,d:today(),m};return m}
/* ilość w innej jednostce: 1,6 kg kiełbasy po ok. 400 g = 4 szt.; 0 = nie wiadomo, ile waży sztuka */
const zmQu=(p,q,a,b)=>{if(!(q>0)||a===b||!p||!WU(p.unit))return q;const o=ouI(p);return b==='szt'?pcN(q,o.z)||(o.w>0?Math.max(1,Math.round(q/o.w)):0):o.w>0?okr(q*o.w,1):0};
/* ostatnia dostawa w jednostce z wiersza: {d, q do wpisania, x: dopisek z wagą} */
function zmOst(p,u){const L=ostD()[p.id];if(!L)return null;if(!WU(p.unit))return{d:L[2],q:r2(L[0]),u:p.unit,x:''};if(u==='szt'){const n=L[4]||zmQu(p,L[0],p.unit,'szt');return n?{d:L[2],q:n,u,x:' ('+qf(L[0])+' '+p.unit+')'}:{d:L[2],q:0,g:okr(L[0],1),u:p.unit,x:''}}return{d:L[2],q:okr(L[0],L[5]||1),u:p.unit,x:''}}
const zmKr=(p,u)=>p&&WU(p.unit)&&u!=='szt'?(ostD()[p.id]||[])[5]||1:1;
/* „≈ 25 kg” przy wpisanych sztukach, żeby nikt nie zamówił sztuk, myśląc o kilogramach */
const zmWg=(p,u,q)=>{const w=u==='szt'&&p&&WU(p.unit)&&q>0?ouI(p).w*q:0;return w>0?'≈ '+String(w<10?Math.round(w*10)/10:Math.round(w)).replace('.',',')+' '+p.unit:''};
/* pozycja w jednostce z faktury (do wartości) i nazwa do wiadomości: gdy w nazwie nie ma kalibracji, dopisuję ją */
const zmFq=(p,x)=>x.unit==='szt'&&WU(p.unit)?x.q*ouI(p).w:x.q,zmNm=x=>{const p=x.pid&&P.get(x.pid),t=x.unit==='szt'&&p&&WU(p.unit)?ouI(p).t:'';return x.name+(t?' ('+t+')':'')};
/* ---------- co przyjechało z zamówienia ---------- */
const zmG=id=>{const p=P.get(id);return p?ikey(p):id},zmTk=n=>toks(n).filter(t=>!/\d/.test(t)&&!/^(x*[sml]|x+l|kg|szt|op|opak|kl|luz|bez)$/.test(t));
/* podobna nazwa: to samo pierwsze słowo i co najmniej 70% słów zamówionego produktu */
const zmSim=(a,b)=>{const A=zmTk(a),B=zmTk(b),f=A.find(x=>!GEN.has(x));return!!f&&B.some(y=>stem(f,y))&&A.filter(x=>B.some(y=>stem(x,y))).length>=A.length*.7};
const zmIs=(v,s)=>(v.items||[]).filter(x=>x.pid&&(x.sup||'Inne')===s),zmD5=d=>ymd(new Date(new Date(d+'T12:00').getTime()+5*864e5));
/* faktury z dostawą tego zamówienia: do 5 dni, najdalej do dnia następnego zamówienia u tego dostawcy. Ta z dnia zamówienia tylko, gdy jest na niej co najmniej połowa pozycji (rano bywa dostawa z poprzedniego) */
function zmFak(v,s){const K=new Set(zmIs(v,s).map(x=>zmG(x.pid))),n=K.size;if(!n)return null;const d5=zmD5(v.d),hit=L=>{const H=new Set(L.flatMap(i=>(i.lines||[]).map(l=>zmG(l.pid))));let c=0;for(const k of K)if(H.has(k))c++;return c};
 let S=Object.values(X2.invo).filter(i=>i.sup===s&&i.date>=v.d&&i.date<=d5).sort((a,b)=>a.date.localeCompare(b.date)).filter(i=>i.date>v.d||hit([i])*2>=n);if(!S.length)return null;
 let nx='';for(const o of Object.values(X2.ord))if(o.st==='done'&&o.d>v.d&&(!nx||o.d<nx)&&zmIs(o,s).length)nx=o.d;if(nx){const T=S.filter(i=>i.date<=nx);S=T.length?T:S.filter(i=>i.date===S[0].date)}
 return n<3||hit(S)*3>=n?S:null}
/* porównanie pozycji z tym, co przyszło: G = klucz → {q: w jednostce z faktury, n: sztuki, L: wiersze}; u kucharza (ck) bez ilości */
function zmPor(I,G,ck){const W=new Map(),o={n:0,miss:[],less:[],more:[],sub:[]},U=new Set();for(const x of I){const k=zmG(x.pid),y=W.get(k);if(y&&y.unit===x.unit)y.q+=x.q;else if(!y)W.set(k,{...x})}o.n=W.size;
 for(const[k,x]of W){const g=G.get(k),p=P.get(x.pid),y={pid:x.pid,n:x.name,q:x.q,u:x.unit};if(!g||!(g.q>0)){let z=null;for(const[j,h]of G)if(!W.has(j)&&!U.has(j)&&(z=h.L.find(l=>zmSim(x.name,l.name)))){U.add(j);o.sub.push({...y,by:z.name,g:z.qty,gu:z.unit});break}if(!z)o.miss.push(y);continue}
  if(ck)continue;const pc=p&&WU(p.unit)&&(x.unit==='szt'||!!ouOf(p)),w=pc?zmQu(p,x.q,x.unit,'szt'):x.q,a=pc?g.n:g.q;if(!(w>0&&a>0))continue;const z={...y,q:w,u:pc?'szt':x.unit,g:r2(a)};if(a<w*.9-1e-9)o.less.push(z);else if(a>w*1.25+1e-9&&a-w>=.5)o.more.push(z)}
 return o}
const zmGot=()=>{const G=new Map();return[G,(id,q,n,l)=>{const k=zmG(id),g=G.get(k)||{q:0,n:0,L:[]};g.q+=q;g.n+=n;g.L.push(l);G.set(k,g)}]};
const zmPorF=(I,S)=>{const[G,A]=zmGot();for(const i of S)for(const l of i.lines||[])if(l.qty>0){const p=P.get(l.pid),q=l.cq??l.qty;A(l.pid,q,p&&WU(p.unit)?ouPc(p,{d:i.date,q}):q,l)}return{...zmPor(I,G),d:S[S.length-1].date}};
/* null = jeszcze nic nie przyjechało. Kucharz nie ma faktur: wie tylko, kiedy co ostatnio przyszło */
function zmDost(v,s){const I=zmIs(v,s);if(!I.length)return null;if(role!=='cook'){const S=zmFak(v,s);return S&&zmPorF(I,S)}
 if(gapDays(v.d,today())>5)return null;const[G,A]=zmGot();let d='';for(const[id,u]of Object.entries(ostD())){const p=P.get(id);if(p&&p.sup===s&&u[2]>v.d){if(u[2]>d)d=u[2];A(id,u[0],0,{name:p.name,qty:r2(u[0]),unit:p.unit})}}
 const K=new Set(I.map(x=>zmG(x.pid)));return d&&(K.size<3||[...K].filter(k=>G.has(k)).length*3>=K.size)?{...zmPor(I,G,1),d}:null}
const zmDostH=D=>{const a=(L,t,f,c)=>L.length?`<b${c?' class="up"':''}>${t}:</b> ${L.map(x=>esc(x.n)+' '+f(x)).join(', ')}.`:'';return[a(D.miss,'Nie przyjechało',x=>qf(x.q)+' '+esc(x.u),1),a(D.less,'Mniej',x=>qf(x.g)+' zamiast '+qf(x.q)+' '+esc(x.u),1),a(D.more,'Więcej',x=>qf(x.g)+' zamiast '+qf(x.q)+' '+esc(x.u)),D.sub.length?`<b>Zamiennik:</b> ${D.sub.map(x=>esc(x.by)+' '+qf(x.g)+' '+esc(x.gu)+', zamiast: '+esc(x.n)).join('; ')}.`:''].filter(Boolean).join('<br>')};
/* nie przyjechało z ostatniego zamówienia u tego dostawcy; po następnym zamówieniu już nie przypominam */
function zmMiss(){const seen=new Set(),o=[];for(const v of zmList())if(v.id!==zmDraft().edit)for(const s of zmSups(v)){if(seen.has(s))continue;seen.add(s);const D=v.st==='done'&&gapDays(v.d,today())<=10&&zmDost(v,s);if(D&&gapDays(D.d,today())<=5)for(const x of D.miss)if(P.has(x.pid))o.push({...x,s,d:D.d})}return o}
/* po wczytaniu faktur: każda dostawa z zamówieniami, których dotyczy */
function ordCheck(ids){const o=[];for(const id of ids){const i=X2.invo[id];if(!i||o.some(x=>x.sup===i.sup&&x.d===i.date))continue;const I=[],S=new Set();for(const v of zmList())if(v.st==='done'&&v.d<=i.date){const F=zmFak(v,i.sup);if(F&&F.includes(i)){I.push(...zmIs(v,i.sup));F.forEach(x=>S.add(x))}}if(I.length)o.push({sup:i.sup,no:i.no,...zmPorF(I,[...S]),d:i.date})}return o}
