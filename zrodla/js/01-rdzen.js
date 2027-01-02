const RECIPES=[],KEY='kc_v7';
/* klucze w pamięci przeglądarki zaczynają się od „kc_”; te ze starszych wersji przepisuję raz, przy starcie (kolejkę niewysłanych zmian doklejam) */
for(const S of[()=>localStorage,()=>sessionStorage])try{const s=S();for(const k of Object.keys(s))if(k.startsWith('via_')){const n='kc_'+k.replace(/^via_(kc_)?/,''),o=s.getItem(k),z=s.getItem(n);s.removeItem(k);try{if(z===null)s.setItem(n,o);else if(n.startsWith('kc_q_'))s.setItem(n,JSON.stringify([...JSON.parse(z),...JSON.parse(o)]))}catch(e){s.setItem(k,o);throw e}}}catch(_){}
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MNF=new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2}),money=n=>MNF.format(Number(n)||0)+' zł';
const r2=x=>Math.round((Number(x)||0)*100)/100;
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const norm=v=>String(v||'').toLowerCase().replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const CATS=['Warzywa, owoce i zioła','Mięso i wędliny','Ryby i owoce morza','Nabiał i jaja','Produkty spożywcze','Produkty suche i dodatki','Opakowania i chemia','Inne'];
/* ---------- pamięć podręczna obliczeń ---------- */
let PV=0;class PMap extends Map{set(k,v){PV++;return super.set(k,v)}delete(k){PV++;return super.delete(k)}clear(){PV++;super.clear()}}
let MCH={v:-1,m:new Map()},INR=0,RCC=new Map();
const touch=()=>{PV++;GC=null;RCC=new Map()};
/* ustawienia restauracji */
/* adresy dostaw, których ta restauracja nie liczy do swoich kosztów */
const exclA=()=>String(kset().excl||'').trim();
const exclRe=a=>{const L=exclA().split(/[,;]+/).map(norm).filter(Boolean),n=norm(a);return!!n&&L.some(x=>n.includes(x))};
/* s:'S' = dostawa pod taki adres, zapisana jeszcze przy starym wczytywaniu */const slE=e=>e.s==='S'&&!!exclA();
const onlyS=p=>(p.h||[]).length>0&&p.h.every(slE);
const buys=p=>(p.h||[]).filter(e=>e.q&&!slE(e));
const prices=p=>(p.h||[]).filter(e=>e.p>0&&!(e.q<0)&&!slE(e));
const lastBuy=p=>prices(p).reduce((a,b)=>!a||b.d>a.d||(b.d===a.d&&(b.q||0)>=(a.q||0)&&b.q>0)?b:a,null);
let P=new PMap(),MAP={},FC={},role='manager',dbx=null,shared=false,tab='panel',DEP=''/* otwarty dział: '' = kuchnia, 'bar' */,openSet=new Set(),isOwner=false,editId=null,dlc=null;
const toast=(m,ms)=>{const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),ms||2600)};
/* ---------- wyszukiwanie z tolerancją literówek ---------- */
const fold=s=>norm(String(s||'').replace(/ó/g,'u').replace(/Ó/g,'U')).replace(/rz/g,'z').replace(/ch/g,'h').replace(/y/g,'i').replace(/v/g,'w').replace(/x/g,'ks').replace(/ph/g,'f').replace(/qu/g,'kw').replace(/(.)\1+/g,'$1');
function dl(a,b){const m=a.length,n=b.length,d=[];for(let i=0;i<=m;i++){d[i]=[i];for(let j=1;j<=n;j++)d[i][j]=i?0:j}for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[m][n]}
const tm=new Map();function tsc(q,t){const mk=q+'|'+t;let r=tm.get(mk);if(r===undefined){r=tsc0(q,t);if(tm.size>300000)tm.clear();tm.set(mk,r)}return r}
function tsc0(q,t){if(t.startsWith(q))return 1;if(q.length>=3&&t.includes(q))return .85;const L=q.length,tol=L<=3?0:L<=5?1:2;if(!tol)return 0;let b=9;for(const x of [t.slice(0,L),t.slice(0,L+1),t.slice(0,Math.max(1,L-1)),t])b=Math.min(b,dl(q,x));return b<=tol?.75-.1*b:0}
const ptc=new Map();const ptoks=p=>{const k=p.name+'|'+(p.sup||'');let v=ptc.get(k);if(!v){v=fold(p.name+' '+(p.sup||'')).split(' ').filter(Boolean);if(ptc.size>3000)ptc.clear();ptc.set(k,v)}return v};
function fz(q,p){const qt=fold(q).split(' ').filter(Boolean);if(!qt.length)return 0;const pt=ptoks(p);let sum=0;for(const x of qt){let b=0;for(const t of pt){const s=tsc(x,t);if(s>b)b=s;if(b===1)break}if(!b)return 0;sum+=b}return sum/qt.length}
const fzSort=(q,L,get)=>L.map(x=>({x,s:fz(q,get(x))})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s||get(a.x).name.localeCompare(get(b.x).name,'pl')).map(r=>r.x);
/* ---------- jednostki, dopasowanie, food cost ---------- */
function unitInfo(p){const u=p.unit;if(u==='szt'&&+p.pw>0)return{dim:'m',price:p.price/(p.pw/1000),per:'kg'};if(u==='kg')return{dim:'m',price:p.price,per:'kg'};if(u==='l')return{dim:'v',price:p.price,per:'l'};
 if(u==='szt'||u==='opak'){const n=String(p.name).toLowerCase().replace(/×/g,'x');if(p.bad)return{dim:'?',price:p.price,per:u};const N=x=>parseFloat(String(x).replace(',','.')),D=(q,un)=>{if(un==='g'||un==='ml')q/=1000;const v=un==='l'||un==='ml';return q>0?{dim:v?'v':'m',price:p.price/q,per:v?'l':'kg'}:null};
  const eg=/\bjaj(?:a|e|ka|ko|ek)\b/.test(n)&&n.match(/(\d+)\s*(?:szt|l)\b/);if(eg&&+eg[1]>1)return{dim:'p',price:p.price/+eg[1],per:'szt'};
  const dr=n.match(/po odcieku\s*(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);if(dr)return D(N(dr[1]),dr[2]);const dq=n.match(/(\d+(?:[.,]\d+)?)\s*(kg|g)\s*po odcieku/);if(dq)return D(N(dq[1]),dq[2]);
  const a=n.match(/(?:^|[^0-9.,])(\d+)\s*x\s*(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\b/),b=n.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\s*x\s*(\d+)(?!\d|[.,]\d|\s*(?:mm|cm|m)\b)/);if(a)return D(+a[1]*N(a[2]),a[3]);if(b)return D(N(b[1])*+b[3],b[2]);
  if(/\d\s*x\s*\d/.test(n))return{dim:'?',price:p.price,per:u};
  /* „1,7kg/1,3kg”: masa z zalewą i bez; liczy się mniejsza */const zz=n.match(/(\d+(?:[.,]\d+)?)\s*(kg|g)?\s*\/\s*(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);if(zz){const k=(q,u)=>N(q)*(u==='g'?.001:1),a=k(zz[1],zz[2]||zz[4]),b=k(zz[3],zz[4]);if(a>0&&b>0&&Math.max(a,b)/Math.min(a,b)<4)return D(Math.min(a,b),'kg')}
  const m=n.match(/(?:^|[^0-9])(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\b/);if(m){const r=D(N(m[1]),m[2]);if(r)return r}return{dim:'p',price:p.price,per:'szt'}}
 return{dim:'?',price:p.price,per:u}}
const STOP=new Set(['swiezy','swieza','swieze','extra','vergine','di','de','z','w','i','na','do']);
const toks=s=>norm(s).split(' ').filter(t=>t.length>1&&!STOP.has(t));
const stem=(a,b)=>{if(a===b)return true;if(/^borow/.test(a)&&/^borow/.test(b)&&a[5]!==b[5])return false;let c=0;while(c<a.length&&c<b.length&&a[c]===b[c])c++;return c>=5&&c>=Math.min(a.length,b.length)-2};
const GEN=new Set(['ser','serek','salami','filet','sos','pasta','syrop','olej']);
function score(lt,pt){if(!lt.length)return 0;if(lt.length===1){const h=pt.find(x=>!GEN.has(x));if(!h||!stem(lt[0],h))return 0}let h=0;for(const a of lt)if(pt.some(b=>stem(a,b)))h++;return h/lt.length-Math.max(0,pt.length-lt.length-1)*0.015}
const UD={g:['m',.001],kg:['m',1],ml:['v',.001],l:['v',1]};
/* receptura w gramach, produkt w litrach (albo odwrotnie): kg w 1 litrze */
const DENS=[[/oliw|olej/,.92],[/miod/,1.42]],densOf=n=>{const x=DENS.find(a=>a[0].test(norm(n)));return x?x[1]:1},mv=(a,b)=>a==='m'&&b==='v'||a==='v'&&b==='m';
function parseRecipe(r){let L=(r.details||[]).map(x=>String(x).trim()),out=[];
 if(r.name==='100% BIGA'){const i=L.findIndex(x=>/^food cost/i.test(x));if(i>=0)L=L.slice(i+1)}
 for(let i=0;i<L.length;i++){const l=L[i];
  let m=l.match(/^(.+?)\s*[—–-]\s*(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*(kg|g|l|ml|szt)\b/i);
  if(m&&!/\d|\(/.test(m[1])){let a=parseFloat(m[2].replace(',','.')),b=m[3]?parseFloat(m[3].replace(',','.')):a;out.push({label:m[1].trim(),qty:(a+b)/2,unit:m[4].toLowerCase()});continue}
  if(/^ciasto$/i.test(l)&&L[i+1]&&/^\d+(?:[.,]\d+)?\s*g$/i.test(L[i+1]))out.push({label:'Ciasto',qty:parseFloat(L[i+1]),unit:'g',dough:true})}
 return out}
let RP=null;const rparsed=()=>RP||(RIX=null,RP=RECIPES.map(r=>Array.isArray(r.lines)?r.lines.map(l=>({label:l.label||'',qty:+l.qty||0,unit:l.unit||'g',pid:l.pid||null,rec:l.rec||null,g1:+l.g1||null,loss:(l.loss===''||l.loss==null)?null:+l.loss,str:1})):parseRecipe(r)));
function candidates(label,unit,loose){const d=unit==='szt'?'any':UD[unit]?.[0];if(!d)return[];const lt=toks(label);const c=[];
 for(const p of P.values()){if(onlyS(p))continue;const u=unitInfo(p);if(d==='any'){if(p.unit!=='szt'&&p.unit!=='opak')continue}else if(u.dim!==d&&!(loose&&mv(u.dim,d)))continue;const s=score(lt,toks(p.name))*(d==='any'||u.dim===d?1:.95);if(s>=(loose?0.01:0.6))c.push({p,s})}
 if(loose&&c.length<8){const seen=new Set(c.map(x=>x.p.id));for(const p of P.values()){if(seen.has(p.id)||onlyS(p))continue;if(d==='any'){if(p.unit!=='szt'&&p.unit!=='opak')continue}else if(unitInfo(p).dim!==d)continue;const f=fz(label,p);if(f>0)c.push({p,s:f*.5})}}
 return c.sort((a,b)=>b.s-a.s||(b.p.date||'').localeCompare(a.p.date||'')).slice(0,8)}
function fuzzyBest(label,unit){const d=unit==='szt'?'any':UD[unit]?.[0];if(!d)return null;let best=null,bs=0;for(const p of P.values()){if(onlyS(p))continue;if(d==='any'){if(p.unit!=='szt'&&p.unit!=='opak'||!/\b1\s?szt\b/i.test(p.name))continue}else if(unitInfo(p).dim!==d)continue;const f=fz(label,p);if(f>bs){bs=f;best=p}}return bs>=.85?best:null}
function matchFor(label,unit){const k=norm(label),id=MAP[k]?.pid;if(id&&P.has(id))return{p:P.get(id),auto:false};if(id==='-')return{p:null,skip:true};if(MCH.v!==PV)MCH={v:PV,m:new Map()};const ck=k+'|'+unit;let r=MCH.m.get(ck);if(!r){const c0=candidates(label,unit),c=unit==='szt'?c0.filter(x=>/\b1\s?szt\b/i.test(x.p.name)):c0;let p=c.length?c[0].p:fuzzyBest(label,unit);if(!p&&unit==='szt'){const m=matchFor(label,'g');p=m.p&&!m.skip?m.p:null}r={id:p?p.id:null};MCH.m.set(ck,r)}return r.id?{p:P.get(r.id),auto:true}:{p:null}}
/* receptury: szukanie po nazwie, także po dawnych nazwach (alias) */
let RIX=null,RUSE=null;
function recIndex(){if(RP&&RIX)return RIX;rparsed();RIX=new Map();RUSE=new Set();RECIPES.forEach((r,i)=>{if(r.del)return;const k=norm(r.name);if(!RIX.has(k))RIX.set(k,i);if(Array.isArray(r.lines))for(const l of r.lines)if(l.rec)RUSE.add(norm(l.rec))});RECIPES.forEach((r,i)=>{if(!r.del)for(const a of r.alias||[]){const k=norm(a);if(!RIX.has(k))RIX.set(k,i)}});return RIX}
function recIdx(nm){const i=recIndex().get(norm(nm));return i==null?-1:i}
const recByKey=rk=>recIdx(String(rk).replace(/_/g,' '));
const STK=[];
/* średnia waga 1 sztuki — tylko podpowiedź, nie wchodzi do kosztu */
const AVG1=[[/ogor/,300],[/cytryn/,110],[/pomarancz/,200],[/limonk/,70],[/seler/,700],[/cebul/,120],[/szalot/,35],[/marchew/,100],[/pietruszk/,90],[/burak/,150],[/ziemniak/,130],[/papryk/,200],[/pomidor/,150],[/cukini/,300],[/baklazan/,300],[/awokado/,200],[/gruszk/,170],[/jablk/,170],[/fenkul|koper wl/,250],[/por\b/,200],[/ges\b/,4500],[/kaczk/,2200],[/czosn/,50]];
const avg1=l=>{const n=norm(l);if(/ravioli|pierog|puree|gratin|sos\b|sok\b|past[ay]|konfit/.test(n))return 0;const x=AVG1.find(a=>a[0].test(n));return x?x[1]:0};
const pieceG=(g,p)=>+g.g1||+(MAP[norm(g.label)]||{}).g1||(p&&p.unit==='szt'&&+p.pw)||0;
const bulky=(p,u)=>p.unit==='kg'||p.unit==='l'||(u.dim==='m'&&u.price>0&&p.price/u.price>=0.4)||(/^Warzywa/.test(p.cat||'')&&(u.dim==='m'||u.dim==='v')&&u.price>0&&p.price/u.price>=0.8);
/* półprodukt bez wpisanej wydajności: liczę, że wychodzi tyle, ile weszło, więc koszt jest najniższy możliwy. out0 = szef potwierdził, że nic nie ubywa */
const noOut=r=>isSemi(r)&&!(+r.out>0)&&!r.out0&&r.name!=='100% BIGA'&&!(SET.fcOk||[]).includes('out|'+r._id+'|');
function recSum(idx,depth,mo){const r=RECIPES[idx];if(STK.includes(idx)||depth>6)return{t:0,w:0,miss:1,au:0,cyc:1};STK.push(idx);try{let t=0,w=0,miss=0,au=0,cyc=0,low=0;for(const{g:x,c}of lineCosts(idx,depth+1)){const u=UD[x.unit],g1=x.unit==='szt'?+x.g1||c.g1||+(MAP[norm(x.label)]||{}).g1||0:0;if(c.low)low=1;if(c.auto)au++;if(c.cyc)cyc=1;if(c.cost===null){if(c.q0){miss++;continue}const qg=u?x.qty*u[1]*1000:x.qty;if(mo||qg>=1)miss++;continue}t+=c.cost;if(u&&(!mo||u[0]==='m'))w+=x.qty*u[1];else if(!mo&&g1>0)w+=x.qty*g1/1000}
 if(+r.out>0)w=+r.out/1000;else if(r.name==='100% BIGA')w=0.3;return{t,w,miss,au,cyc,low,own:noOut(r)?1:0}}finally{STK.pop()}}
const recUnit=(idx,depth)=>recSum(idx,depth||0,false);
const CYC='receptura odwołuje się sama do siebie';
function doughCost(){const bi=recIdx('100% BIGA');if(bi<0)return null;const x=recSum(bi,0,true);return{cost:x.t,miss:x.miss,au:x.au,out:+RECIPES[bi].out||300}}
function semiCost(g){if(!UD[g.unit]||UD[g.unit][0]!=='m')return null;const bi=recIdx(g.label);if(bi<0)return null;const r=RECIPES[bi];if(r.category!=='Bazy i półprodukty'&&r.kind!=='semi'||r.name==='100% BIGA')return null;const x=recSum(bi,g.depth||0,!Array.isArray(r.lines));if(x.cyc)return{cost:null,why:CYC,cyc:1,semi:true};if(x.miss||x.w<=0)return{cost:null,why:'brak ceny składników półproduktu',semi:true};return{cost:x.t/x.w*g.qty*UD[g.unit][1],semi:true,auto:x.au>0,low:x.low||x.own}}
function extraCost(e){const p=P.get(e.pid);if(!p)return{cost:null,why:'produkt usunięty z bazy'};const u=unitInfo(p);if(UD[e.unit]){const[dim,f]=UD[e.unit];if(u.dim!==dim)return{cost:null,why:'inna jednostka',p};return{cost:e.qty*f*u.price/yDiv(p),p,y:yDiv(p)}}return pieceCost({label:e.label||p.name,qty:e.qty,g1:e.g1},p,p,yDiv(p),false)}
function pieceCost(g,p,q,y,auto){const u=unitInfo(p),g1=pieceG(g,p);if(u.dim==='p'){const o=q||effOffer(p,'p');return{cost:g.qty*unitInfo(o).price/y,p,q:o,auto,y}}if(u.dim==='m'&&g1>0){const o=q||effOffer(p,'m');return{cost:g.qty*g1/1000*unitInfo(o).price/y,p,q:o,auto,y,g1}}if(!bulky(p,u))return{cost:g.qty*p.price/y,p,q:p,auto,y};const h=avg1(g.label||p.name);return{cost:null,why:'podaj wagę 1 szt'+(h?' (zwykle ok. '+h+' g)':''),p,need1:h||1,auto}}
function extraLines(i){return(FC[rkey(RECIPES[i])]?.extra||[]).map((e,n)=>({e,n,g:{label:e.label||'',qty:e.qty,unit:e.unit},c:extraCost(e)}))}
/* brak ilości to nie 0 zł, tylko niepełny koszt */
function costLine(g){const c=costLine0(g);if(c.cost===0&&+g.qty>0&&c.p&&!((c.q||c.p).price>0))return{...c,cost:null,why:'brak ceny produktu'};if(g.str&&!(+g.qty>0)&&!c.skip&&!c.free)return{...c,cost:null,why:'wpisz ilość'+(c.why==='brak produktu'?' i wybierz produkt':''),q0:1};return c}
function costLine0(g){if(g.dough){const d=doughCost();if(!d||d.miss)return{cost:null,why:'brak ceny składników ciasta'};return{cost:d.cost/d.out*g.qty,p:null,dough:true,auto:d.au>0}}
 if(g.rec)return recLine(g,g.depth||0);if(/^woda/i.test(g.label)&&!g.pid)return{cost:0,free:true};if(!g.pid){const sv=semiCost(g);if(sv)return sv}
 let m;if(g.pid==='-')return{cost:0,skip:true};if(g.pid){const pp=P.get(g.pid);m=pp?{p:pp,auto:false}:{p:null}}else m=matchFor(g.label,g.unit);if(m.skip)return{cost:0,skip:true};if(!m.p)return{cost:null,why:g.pid?'produkt usunięty z bazy':'brak produktu'};
 const yd=g.loss!=null&&FCM==='N'?Math.max(0.05,1-(+g.loss)/100):yDiv(m.p);
 if(g.unit==='szt')return pieceCost(g,m.p,null,yd,m.auto);
 if(!UD[g.unit])return{cost:null,why:'nieznana jednostka',p:m.p};const u0=unitInfo(m.p),[dim,f]=UD[g.unit];if(u0.dim!==dim){if(!mv(u0.dim,dim))return{cost:null,why:'inna jednostka',p:m.p};const q=effOffer(m.p,u0.dim),k=densOf(g.label+' '+m.p.name);return{cost:g.qty*f*(dim==='m'?1/k:k)*unitInfo(q).price/yd,p:m.p,q,auto:m.auto,y:yd,dens:k}}const q=effOffer(m.p,dim),u=unitInfo(q);return{cost:g.qty*f*u.price/yd,p:m.p,q,auto:m.auto,y:yd}}
const lineCosts=(i,depth)=>rparsed()[i].map(g=>({g,c:costLine(depth?{...g,depth}:g)})).concat(extraLines(i));
const confN=rc=>rc.lines.filter(x=>x.c.auto&&x.c.p&&!x.c.semi&&!x.c.dough&&!x.e).length;
const brut=(g,c)=>c.p&&c.y&&c.y<0.9995&&g.qty>0?`<div class="muted">brutto ≈ ${+(g.qty/c.y).toFixed(g.unit==='szt'?2:1)} ${g.unit} (wyd. ${yOf(c.p)}%)</div>`:'';
function recipeCost(i){if(INR&&RCC.has(i))return RCC.get(i);let lines;STK.push(i);try{lines=lineCosts(i,0)}finally{STK.pop()}const total=lines.reduce((s,x)=>s+(x.c.cost||0),0),r=RECIPES[i]||{},out={lines,total,pt:total/Math.max(1,+r.por||1),miss:lines.filter(x=>x.c.cost===null).length,low:[...new Set(lines.filter(x=>x.c.low).map(x=>x.g.rec||x.g.label))],auto:lines.filter(x=>x.c.auto).length,skip:skipLines(i)};if(INR)RCC.set(i,out);return out}
/* linie z opisu, których program nie umie policzyć (np. „Mąka 00 – 850 g”, „1 puszka”) */
function skipLines(i){const r=RECIPES[i];if(!r||Array.isArray(r.lines)||r.name==='100% BIGA')return[];const L=(r.details||[]).map(x=>String(x).trim()),e=L.findIndex(x=>/^(sposób )?przygotowani[ea]/i.test(x)),got=new Set(rparsed()[i].map(g=>norm(g.label))),ex=(FC[rkey(r)]?.extra||[]).flatMap(x=>toks(x.label||(P.get(x.pid)||{}).name||''));
 return(e>0?L.slice(0,e):L).filter(l=>{const m=l.match(/^(.+?)\s*[—–]\s*\d/);if(!m||/^(porcja|pakowanie|grubość|na \d)/i.test(l)||/szczypt|ziaren|do smaku/i.test(l))return false;if(got.has(norm(m[1])))return false;const t=toks(m[1])[0];return!(t&&ex.some(x=>stem(t,x)))})}
/* ---------- magazyn danych: dokumenty (faktury, inwentaryzacje, straty, produkcja) ---------- */
const X20=()=>({inv:{},waste:{},prod:{},invo:{},imap:{},log:{},nego:{},tick:{},graf:{},avail:{},ord:{},sales:{},box:{},prz:{}});let X2=X20();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function logA(a){if(role==='cook'||role==='supplier')return;try{const who=typeof SBR!=='undefined'&&SBR&&SBR.email?SBR.email:'lokalnie',id='l'+uid(),o={t:new Date().toISOString(),u:who,a:((DEP?'Bar: ':'')+a).slice(0,300)};X2.log[id]=o;put('log',id,o)}catch(_){}}
/* długie listy: pokazuję d pozycji, a guzik mówi, ile jeszcze jest */
const LIM={},lim=(k,d)=>LIM[k]||d,limB=(k,n,d)=>n>lim(k,d)?`<button class="b s" data-act="limM" data-k="${k}" data-n="${lim(k,d)+300}" style="margin-top:10px">Pokaż więcej (${n-lim(k,d)})</button>`:'';
async function put2(col,id,o){X2[col][id]=o;render();return put(col,id,o)}
async function del2(col,id){delete X2[col][id];render();return drop(col,id)}
async function bulkWrite(jobs,label){if(!jobs.length)return 0;if(!shared){lsSave();touch();render();return 0}if(!canW()){toast('Rola „podgląd”: bez zapisu');applyDocs(jobs.map(([c,id])=>[c+'/'+id,dknown(c,id)??null]));return jobs.length}const big=jobs.length>40;touch();if(big)RB=true;else render();let r;try{r=await dbx.bulk(jobs.map(([c,id,o])=>[dpath(c,id),o?'set':'del',o?clean(o):null]),(d,t)=>{if(t>50)toast((label||'Zapisuję')+'… '+d+'/'+t)})}finally{RB=false;touch();render()}if(r.queued)toast('Brak internetu: zmiany czekają w telefonie i wyślą się same');return r.fail}
