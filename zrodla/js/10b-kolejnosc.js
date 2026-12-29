/* ---------- kolejność zamówienia: działy tak, jak szef idzie po magazynie; na liście tylko produkty ze ★ ---------- */
const OSEC=[['such','Suchy magazyn'],['mies','Mięso i ryby'],['pizza','Pizza'],['chem','Chemia i opakowania'],['warz','Warzywa i owoce'],['mroz','Mrożonki'],['nab','Nabiał i jaja'],['maka','Mąka']],OSC=new Map();
/* każda restauracja może mieć własną kolejność, nazwy i dodatkowe działy: SET.osec = [[klucz, nazwa]]; bez tego domyślne */
let OSM={s:0,L:null,X:null};function osm(){const s=SET.osec;if(OSM.s!==s||!OSM.L){const def=new Map(OSEC),L=[];for(const x of Array.isArray(s)?s:[]){const[k,n]=Array.isArray(x)?x:[];const nm=String(n||'').trim().slice(0,40)||def.get(k);if(nm&&(def.has(k)||/^u[a-z0-9]+$/i.test(k||''))&&!L.some(y=>y[0]===k))L.push([k,nm])}for(const x of OSEC)if(!L.some(y=>y[0]===x[0]))L.push(x);OSM={s,L,X:new Map(L.map((x,i)=>[x[0],i]))}}return OSM}
const osL=()=>osm().L,osHas=k=>osm().X.has(k),osI=k=>osm().X.get(k);
/* dział z nazwy i kategorii. Kod Farutex zaczynający się od 0 (np. T013:…) to mroźnia */
function osDef(p){const k=p.name+'|'+p.cat+'|'+(p.code||'');let r=OSC.get(k);if(r)return r;if(DEP){r=(OSEC[[0,1,2,3,4,5,7,6,8][CATS.indexOf(p.cat)]]||OSEC[8])[0];OSC.set(k,r);return r}const n=norm(p.name),c=p.cat||'',is=x=>x.test(n);
 r=c===CATS[6]?'chem'
 :is(/\bmak[ai]\b|semolin|\bsemola\b/)?'maka'
 :is(/pelati|mozzarel|mortadel|nduj|spianat|\bsalami\b|prosciutt|drozdz/)?'pizza'
 :is(/chorizo/)?'mies'
 :is(/pistacj|orzech|migdal|pestk|susz|marynow|\bw (olej|occi|zalew|puszc)|puszk|konserw|wedzona \d|tusz z|anchois|horeca aroma|prymat/)?'such'
 :/^[a-z]0\d\d:/i.test(p.code||'')||is(/mroz|\biqf\b|la fileja|schne frost|sea story|moyseafood|cook basic|crop s\b|bonduelle|\bardo\b|forrest|^lody|sorbet|frytk|^gratin|ziemniaki puree|mielone jagniec/)?'mroz'
 :c===CATS[0]||is(/^ziemnia/)?'warz'
 :c===CATS[1]?'mies'
 :c===CATS[2]?is(/swiez|tusza\b|patrosz/)?'mies':'mroz'
 :c===CATS[3]?'nab':'such';OSC.set(k,r);return r}
/* dział ustawiony ręcznie (items.os) jest ważniejszy; kucharz dostaje te zmiany w meta/abc */
const osMan=p=>(ITEMS[ikey(p)]||{}).os||(role==='cook'&&ABCX&&ABCX.s&&ABCX.s[p.id])||'';
const osOf=p=>{const m=osMan(p);return osHas(m)?m:osDef(p)},osName=k=>osL()[osI(k)][1];
const osCmp=(a,b)=>osI(osOf(a))-osI(osOf(b))||a.name.localeCompare(b.name,'pl');
/* pozycje zamówienia w tej samej kolejności, dopisane ręcznie na końcu */
const osItems=L=>{const w=x=>{const p=x.pid&&P.get(x.pid);return p?osI(osOf(p)):99};return[...(L||[])].sort((a,b)=>w(a)-w(b)||String(a.name).localeCompare(b.name,'pl'))};
/* czy restauracja używa gwiazdek: wtedy zamawia się tylko produkty ze ★ */
const ordFav=()=>{for(const p of P.values())if(p.fav)return true;return false};
const osPush=()=>{const s={};for(const p of P.values()){const m=(ITEMS[ikey(p)]||{}).os;if(osHas(m))s[p.id]=m}return s};
/* nowa restauracja bez ★: program sam proponuje to, co kupowano w co najmniej trzech różnych dniach przez 60 dni */
const favCand=()=>{const f=daysAgo(60);return[...P.values()].filter(p=>!p.fav&&!p.bad&&!onlyS(p)&&new Set(buys(p).filter(e=>e.d>=f&&e.q>0).map(e=>e.d)).size>=3)};
async function favAuto(){const L=favCand();if(!L.length)return;const J=L.map(p=>{const n={...p,fav:true};P.set(n.id,n);return['products',n.id,n]});logA('★ dla kupowanych regularnie: '+L.length);const f=await bulkWrite(J,'Zaznaczam ★');render();toast(f?'Baza odrzuciła '+f+' zapisów':'Zaznaczono ★: '+L.length+'. Resztę dodasz gwiazdką przy produkcie')}
let OSED=false;
const osSel=p=>`<select class="oss" data-act="osSet" data-id="${esc(p.id)}" aria-label="Dział: ${esc(p.name)}">${osL().map(([k,n])=>`<option value="${k}" ${k===osOf(p)?'selected':''}>${n}</option>`).join('')}</select>`;
async function osSet(id,v){const p=P.get(id);if(!p||!osHas(v))return;await setItem(ikey(p),{os:v===osDef(p)?null:v});render();toast('„'+p.name+'”: '+osName(v))}
/* raz: pelati do stałych zamówień VIA (prośba szefa). Gwiazdki zdjętej później nie przywracam */
async function favOnce(){if(!canW()||role!=='manager'||!isVia()||SET.fav1)return;const L=[...P.values()].filter(p=>/\bpelati\b/.test(norm(p.name))&&!onlyS(p)).sort((a,b)=>(b.min>0)-(a.min>0)||(b.date||'').localeCompare(a.date||''));if(!L.length)return;if(!L.some(p=>p.fav)){await putP({...L[0],fav:true});logA('Stałe zamówienie: '+L[0].name)}await setSet('fav1',1)}
/* edycja działów: kolejność, nazwa, własny dział */
const osBoxH=()=>`<div class="osb"><b>Działy i kolejność</b><p class="muted" style="margin:4px 0 8px">Tak idzie lista zamówienia. Pusty dział się nie pokazuje.</p>${osL().map(([k,n],i,L)=>`<div class="row"><button class="b s x" data-act="osMv" data-k="${k}" data-n="-1" ${i?'':'disabled'} aria-label="Wyżej: ${esc(n)}">↑</button><button class="b s x" data-act="osMv" data-k="${k}" data-n="1" ${i<L.length-1?'':'disabled'} aria-label="Niżej: ${esc(n)}">↓</button><input data-act="osNm" data-k="${k}" value="${esc(n)}" maxlength="40" aria-label="Nazwa działu">${k[0]==='u'?`<button class="b s x" data-act="osRm" data-k="${k}">Usuń</button>`:''}</div>`).join('')}<button class="b s x" data-act="osAdd">+ Dział</button></div>`;
async function osAct(a,b){const L=osL().map(x=>[...x]),i=L.findIndex(x=>x[0]===b.dataset.k);if(a==='osMv'){const j=i+ +b.dataset.n;if(i<0||j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}else if(a==='osNm')L[i][1]=b.value.trim()||(OSEC.find(x=>x[0]===L[i][0])||[0,L[i][1]])[1];else if(a==='osRm')L.splice(i,1);else if(a==='osAdd')L.push(['u'+uid().replace(/[^a-z0-9]/gi,''),'Nowy dział']);await setSet('osec',L)}
