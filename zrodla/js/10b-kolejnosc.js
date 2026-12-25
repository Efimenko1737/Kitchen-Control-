/* ---------- kolejność zamówienia: działy tak, jak szef idzie po magazynie; na liście tylko produkty ze ★ ---------- */
const OSEC=[['such','Suchy magazyn'],['mies','Mięso i ryby'],['pizza','Pizza'],['chem','Chemia i opakowania'],['warz','Warzywa i owoce'],['mroz','Mrożonki'],['nab','Nabiał i jaja'],['maka','Mąka']],OSX=new Map(OSEC.map((x,i)=>[x[0],i])),OSC=new Map();
/* dział z nazwy i kategorii. Kod Farutex zaczynający się od 0 (np. T013:…) to mroźnia */
function osDef(p){const k=p.name+'|'+p.cat+'|'+(p.code||'');let r=OSC.get(k);if(r)return r;const n=norm(p.name),c=p.cat||'',is=x=>x.test(n);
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
const osOf=p=>{const m=osMan(p);return OSX.has(m)?m:osDef(p)},osName=k=>OSEC[OSX.get(k)][1];
const osCmp=(a,b)=>OSX.get(osOf(a))-OSX.get(osOf(b))||a.name.localeCompare(b.name,'pl');
/* pozycje zamówienia w tej samej kolejności, dopisane ręcznie na końcu */
const osItems=L=>{const w=x=>{const p=x.pid&&P.get(x.pid);return p?OSX.get(osOf(p)):99};return[...(L||[])].sort((a,b)=>w(a)-w(b)||String(a.name).localeCompare(b.name,'pl'))};
/* czy restauracja używa gwiazdek: wtedy zamawia się tylko produkty ze ★ */
const ordFav=()=>{for(const p of P.values())if(p.fav)return true;return false};
const osPush=()=>{const s={};for(const p of P.values()){const m=(ITEMS[ikey(p)]||{}).os;if(OSX.has(m))s[p.id]=m}return s};
let OSED=false;
const osSel=p=>`<select class="oss" data-act="osSet" data-id="${esc(p.id)}" aria-label="Dział: ${esc(p.name)}">${OSEC.map(([k,n])=>`<option value="${k}" ${k===osOf(p)?'selected':''}>${n}</option>`).join('')}</select>`;
async function osSet(id,v){const p=P.get(id);if(!p||!OSX.has(v))return;await setItem(ikey(p),{os:v===osDef(p)?null:v});render();toast('„'+p.name+'”: '+osName(v))}
/* raz: pelati do stałych zamówień VIA (prośba szefa). Gwiazdki zdjętej później nie przywracam */
async function favOnce(){if(!canW()||role!=='manager'||!isVia()||SET.fav1)return;const L=[...P.values()].filter(p=>/\bpelati\b/.test(norm(p.name))&&!onlyS(p)).sort((a,b)=>(b.min>0)-(a.min>0)||(b.date||'').localeCompare(a.date||''));if(!L.length)return;if(!L.some(p=>p.fav)){await putP({...L[0],fav:true});logA('Stałe zamówienie: '+L[0].name)}await setSet('fav1',1)}
