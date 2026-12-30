/* ---------- gotowe listy restauracji: karta z cenami, skład i alergeny dań, stałe zamówienia, minima ----------
   Leżą w jej własnej bazie (dokument meta/gotowe), więc widzi je tylko ona. W kodzie programu nie ma nazw, ulic, cen ani list żadnej restauracji:
   kod strony jest wspólny i każdy może go przeczytać. Pilnuje tego test „osobne”.
   karta: [kategoria, danie, cena, VAT, nazwa receptury]; pol: półprodukty; sklad: {danie: [„składnik|ilość|jednostka|R:półprodukt albo wzorzec nazwy produktu”]};
   opis: {danie: [„skład|skład”, [alergeny]]}; dawne: dania do usunięcia, gdy są puste; zamien: [[dawna nazwa, nowa nazwa]];
   stale: [nazwa, wzorzec]; stale2: [nazwa, wzorzec, skąd przenieść minimum, sklejona pozycja do rozdzielenia]; min: [nazwa, wzorzec, ile] */
let GTK=null,GTV=null;const gotR=()=>shared&&dbx&&dbx.known('meta/gotowe')||null,isGot=()=>!DEP&&!!gotR()&&kset().got!==0;
const gotL=()=>{const d=gotR();if(GTV&&d===GTK)return GTV;GTK=d;const g=d||{},R=x=>{try{return new RegExp(x)}catch(_){return/$^/}},A=n=>Array.isArray(g[n])?g[n]:[],O=n=>isO(g[n])?g[n]:{},W=n=>A(n).filter(Array.isArray).map(x=>x.map((y,i)=>i&&typeof y==='string'?R(y):y));
 return GTV={karta:A('karta').filter(Array.isArray),pol:A('pol'),sklad:O('sklad'),opis:O('opis'),dawne:A('dawne'),zamien:A('zamien').filter(Array.isArray),stale:W('stale'),stale2:W('stale2'),min:W('min')}};
/* jednorazowo: listy, które dawniej były w kodzie programu, przechodzą do bazy swojej restauracji. Są zaszyfrowane jej identyfikatorem, więc nikt inny ich nie odczyta */
async function gotInit(z=GTZ){if(!z||!shared||role!=='manager'||!canW()||DEP||SAVEST.offline||gotR())return false;try{const te=new TextEncoder,k=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',te.encode('kc'+SBR.id)),'AES-GCM',false,['decrypt']),b=Uint8Array.from(atob(z),c=>c.charCodeAt(0)),{set,...d}=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)))),n=Object.fromEntries(Object.entries(set||{}).filter(([k])=>SET[k]==null||SET[k]===''));
  if(Object.keys(n).length){SET={...SET,...n};if(await put('meta','settings',SET)!=='ok')return false}const w=await put('meta','gotowe',d);render();return w==='ok'}catch(_){return false}}
/* porządek: składniki dań z karty + wszystko poza kartą jako półprodukt */
const SCAT={'Makarony i ravioli':'Makaron i ravioli – półprodukty','Pizza':'Bazy i półprodukty'};
const menuIdx=c=>{let i=c[4]?recIdx(c[4]):-1;return i<0?recIdx(c[1]):i};
const menuPos=()=>{const m=new Map();gotL().karta.forEach((c,n)=>{const i=menuIdx(c);if(i>=0&&!m.has(i))m.set(i,n)});return m};
/* obecne składniki receptury w postaci edytowalnej — bez zmiany ilości */
function linesOf(i){edOpen(i,1);const L=EDIT.lines.map(l=>{const o={label:l.label,qty:+l.qty||0,unit:l.unit||'g'};if(l.pid)o.pid=l.pid;if(l.rec)o.rec=l.rec;if(l.g1)o.g1=l.g1;if(l.loss!=null&&l.loss!=='')o.loss=+l.loss;return o});EDIT=null;return L}
function mlLine(s){const[label,q,unit,src]=s.split('|'),o={label,qty:+q||0,unit};if(src.startsWith('R:')){const j=recIdx(src.slice(2));if(j>=0)o.rec=RECIPES[j].name}
 else if(src&&src!=='-'){const re=new RegExp(src),L=[...P.values()].filter(p=>!p.bad&&!onlyS(p)&&p.price>0&&re.test(norm(p.name))&&(unit==='szt'||unitInfo(p).dim===UD[unit][0])).sort((a,b)=>String((lastBuy(b)||{}).d||'').localeCompare((lastBuy(a)||{}).d||''));if(L[0])o.pid=L[0].id}return o}
const hasLine=(L,o)=>L.some(l=>o.rec&&l.rec&&norm(l.rec)===norm(o.rec)||o.pid&&l.pid===o.pid||norm(l.label)===norm(o.label)||(()=>{const a=toks(o.label)[0],b=toks(l.label)[0];return a&&b&&stem(a,b)&&!o.rec&&!l.rec})());
function arrPlan(){const G=gotL(),pos=menuPos(),out={dish:[],semi:[],cat:[],oct:-1};
 G.karta.forEach(c=>{const i=menuIdx(c);if(i<0||pos.get(i)!==G.karta.indexOf(c))return;const r=RECIPES[i];if(G.sklad[c[1]]&&!r.ml)out.dish.push([i,c]);else if(r.category!==c[0]||r.kind!=='dish')out.cat.push([i,c])});
 RECIPES.forEach((r,i)=>{if(!r.del&&!pos.has(i)&&(r.kind!=='semi'||SCAT[r.category]))out.semi.push(i)});
 const o=recIdx('OŚMIORNICA GOTOWANA');if(o>=0&&!RECIPES[o].ml&&!rparsed()[o].some(g=>/osmiorn/.test(norm(g.label))))out.oct=o;return out}
function arrange(J2){const p=arrPlan(),T=[];let n=0;
 const seed=(i,add,kind,cat)=>{const L=linesOf(i),k=rkey(RECIPES[i]),A=add.filter(o=>!hasLine(L,o));n+=A.length;T.push([i,{lines:[...L,...A],ml:1,kind,...(cat?{category:cat}:{})},k])};
 for(const[i,c]of p.dish)seed(i,gotL().sklad[c[1]].map(mlLine),'dish',c[0]);
 if(p.oct>=0)seed(p.oct,[{label:'Ośmiornica',qty:0,unit:'g',...(()=>{const x=mlLine('Ośmiornica||g|^osmiornica');return x.pid?{pid:x.pid}:{}})()}],'semi');
 for(const[i,x,k]of T){RECIPES[i]={...RECIPES[i],...x};if((FC[k]?.extra||[]).length){FC[k]={...FC[k],extra:[]};J2('fc',k,FC[k])}}
 for(const[i,c]of p.cat)RECIPES[i]={...RECIPES[i],category:c[0],kind:'dish'};
 for(const i of p.semi)RECIPES[i]={...RECIPES[i],kind:'semi',category:SCAT[RECIPES[i].category]||RECIPES[i].category};
 for(const i of new Set([...T.map(x=>x[0]),...p.cat.map(x=>x[0]),...p.semi]))J2('recipes',RECIPES[i]._id,recDoc(RECIPES[i]));
 RP=null;touch();return n}
/* wpisanie ilości prosto na liście składników */
function lineQty(id,n,v){const i=RECIPES.findIndex(r=>r._id===id),r=RECIPES[i];if(!r||!Array.isArray(r.lines)||!r.lines[n])return;if(!canW()){toast('Rola „podgląd”: bez zapisu');render();return}const x={...r,lines:r.lines.map((l,k)=>k===n?{...l,qty:Math.max(0,+String(v).replace(',','.')||0)}:l)};RECIPES[i]=x;RP=null;touch();render();saveRec(x)}
function lineDel(id,n){const i=RECIPES.findIndex(r=>r._id===id),r=RECIPES[i];if(!r||!Array.isArray(r.lines)||!r.lines[n]||!canW())return;if(!confirm('Usunąć składnik „'+r.lines[n].label+'” z receptury '+r.name+'?'))return;const x={...r,lines:r.lines.filter((l,k)=>k!==n)};RECIPES[i]=x;RP=null;touch();render();saveRec(x)}
/* skład i alergeny z karty; alergeny = lista z karty + to, co wynika ze składu */
function menuInfo(name){const x=gotL().opis[name];if(!x)return null;const L=x[0]?x[0].split('|'):[],S=new Set(x[1]);[name,...L].forEach(l=>{const t=norm(l);ALGR.forEach((re,k)=>{if(re.test(t))S.add(k)})});return{details:L.length?['Składniki',...L]:[],alg:[...S].sort((a,b)=>a-b)}}
async function menuLoad(){const jobs=new Map(),J2=(c,id,o)=>jobs.set(c+'/'+id,[c,id,o]);let ren=0;const G=gotL();if(!G.karta.length)return;
 for(const[dw,dn]of G.zamien){const si=recIdx(dw);if(si<0||recIdx(dn)>=0)continue;const r=RECIPES[si],ok=rkey(r),n={...r,name:dn,alias:[...new Set([...(r.alias||[]),r.name])]},nk=rkey(n);RECIPES[si]=n;RP=null;J2('recipes',n._id,recDoc(n));if(FC[ok]){FC[nk]={...FC[ok]};delete FC[ok];J2('fc',nk,FC[nk]);J2('fc',ok,null)}ren++}
 const add=[],set=[],diff=[];for(const[cat,name,price,,link]of G.karta){let i=link?recIdx(link):-1;if(i<0)i=recIdx(name);const k=rkey(i>=0?RECIPES[i]:{name}),f=FC[k]||{};if(i<0)add.push({cat,name});if(!Number(f.price))set.push({k,price});else if(Number(f.price)!==price)diff.push(name+': u Ciebie '+f.price+', w karcie '+price)}
 const empty=i=>i>=0&&!(RECIPES[i].lines||[]).length&&!(RECIPES[i].details||[]).length,old=G.dawne.map(n=>[recIdx(n),menuInfo(n)]).filter(([i,x])=>empty(i)||(i>=0&&x&&!(RECIPES[i].lines||[]).length&&same(RECIPES[i].details||[],x.details))).map(x=>x[0]),fill=G.karta.map(c=>[recIdx(c[1]),menuInfo(c[1])]).filter(([i,x])=>x&&empty(i)&&!RECIPES[i].alg);
 const AP=arrPlan();
 const semi=G.pol.map(recIdx).filter(i=>i>=0&&!RECIPES[i].kind);
 if(!add.length&&!set.length&&!semi.length&&!old.length&&!fill.length&&!(AP.dish.length+AP.cat.length+AP.semi.length)&&AP.oct<0){if(ren)await bulkWrite([...jobs.values()]);toast(ren?'Zmieniono nazwę dania z karty':'Karta jest już wczytana');return}
 if(!confirm('Wczytać stałą kartę ('+G.karta.length+' pozycji)?\n\nNowe dania bez receptury: '+add.length+'\nUstawiane ceny: '+set.length+'\nStawki VAT zostają bez zmian (domyślnie '+SET.vat+'%).\nOznaczane jako półprodukt: '+semi.length+'\n\nPorządek:\n• składniki z karty dopisane do dań (ilości wpisujesz sam)\n• wszystko poza kartą jako półprodukt'+(()=>{const x=AP.semi.filter(i=>!isSemi(RECIPES[i])&&!G.pol.includes(RECIPES[i].name)&&!old.includes(i)).map(i=>RECIPES[i].name);return x.length?':\n'+x.join(', '):''})()+(old.length?'\n\nUsuwane puste pozycje z dawnej karty:\n'+old.map(i=>RECIPES[i].name).join('\n'):'')+(diff.length?'\n\nTwoje ceny zostają (inne niż w karcie):\n'+diff.join('\n'):''))){if(ren)await bulkWrite([...jobs.values()]);return}
 for(const i of semi){const n={...RECIPES[i],kind:'semi'};RECIPES[i]=n;J2('recipes',n._id,recDoc(n))}
 for(const[i,x]of fill){const n={...RECIPES[i],...x};RECIPES[i]=n;J2('recipes',n._id,recDoc(n))}
 const oldR=old.map(i=>RECIPES[i]);for(const r of oldR){const k=rkey(r);J2('recipes',r._id,null);if(FC[k]){delete FC[k];J2('fc',k,null)}}for(const r of oldR)RECIPES.splice(RECIPES.indexOf(r),1);
 for(const a of add){const n=recNew({name:a.name,category:a.cat,kind:'dish',lines:[],details:[],...(menuInfo(a.name)||{}),source:'Karta menu'});RECIPES.push(n);J2('recipes',n._id,recDoc(n))}
 for(const x of set){FC[x.k]={...(FC[x.k]||{}),price:x.price};J2('fc',x.k,FC[x.k])}
 RP=null;touch();const nl=arrange(J2);logA('Wczytano kartę menu: '+add.length+' nowych dań');const f=await bulkWrite([...jobs.values()],'Wczytuję kartę');toast(f?'Nie zapisano '+f+' pozycji — spróbuj ponownie':'Karta wczytana: nowe dania '+add.length+', ceny '+set.length+', składniki do uzupełnienia '+nl)}
async function favSheet(){const plan=[],miss=[],F=p=>p.sup==='Farutex (Bidfood)'?1:0,D=(a,b)=>(b.date||'').localeCompare(a.date||''),MC=mergedCases(),all=()=>[...P.values()];
 for(const [lab,re] of gotL().stale){const c=all().filter(p=>re.test(norm(p.name))).sort((a,b)=>F(b)-F(a)||D(a,b));if(!c.length){miss.push(lab);continue}if(!c.some(p=>p.fav))plan.push({lab,p:c[0]})}
 for(const [lab,re,mv,sp] of gotL().stale2){const c=all().filter(p=>re.test(norm(p.name))).sort(D);if(c.some(p=>p.fav))continue;
  const g=sp&&MC.filter(g=>sp.test(norm(g.name))).sort((a,b)=>a.items.at(-1).v.date<b.items.at(-1).v.date?1:-1)[0];
  if(g&&!(c[0]&&c[0].date>=g.items.at(-1).v.date))plan.push({lab,g,mv});else if(c.length)plan.push({lab,p:c[0],mv});else miss.push(lab)}
 if(!plan.length){toast('Stałe produkty z listy są już oznaczone');return}
 const sg=plan.filter(x=>x.g);if(!confirm('Oznaczyć gwiazdką '+plan.length+' produktów?'+(miss.length?'\n\nNie ma w bazie ('+miss.length+'): '+miss.join(', '):'')+(sg.length?'\n\nRozdzielę sklejone produkty:\n'+sg.map(x=>'• '+x.g.name+' (od: '+x.g.p.name+')').join('\n'):'')+'\n\n'+plan.map(x=>'• '+x.lab+' → '+(x.g?x.g.name+' ('+x.g.p.sup+')':x.p.name+' ('+x.p.sup+')')).join('\n')))return;
 const jobs=[];for(const x of plan){const p=x.g?splitCase(x.g,jobs):P.get(x.p.id),n={...p,fav:true};
  if(x.mv)for(const o of all().filter(q=>q.id!==n.id&&(q.min>0||q.fav)&&x.mv.test(norm(q.name))).sort(D)){if(!(n.min>0)&&o.min>0)n.min=o.min;const o2={...o,min:0,fav:false};P.set(o2.id,o2);jobs.push(['products',o2.id,o2])}
  P.set(n.id,n);jobs.push(['products',n.id,n])}
 const uq=new Map(jobs.map(j=>[j[0]+'/'+j[1],j]));for(const j of uq.values())if(j[0]==='products')j[2]=P.get(j[1]);
 logA('Stałe zamówienia z listy: '+plan.length);const fail=await bulkWrite([...uq.values()],'Zapisuję stałe');$('ofav').checked=true;render();toast(fail?'Zapisano z błędami ('+fail+')':'Oznaczono: '+plan.length)}
function mergedCases(){const G={};for(const [id,v] of Object.entries(X2.invo))for(const l of v.lines){const p=P.get(l.pid);if(!p||sameProd(p.name,l.name))continue;const k=p.id+'|'+norm(l.name);(G[k]=G[k]||{p,name:l.name,unit:l.unit,items:[]}).items.push({id,v,l})}return Object.values(G)}
let SPN=0;
function splitCase(g,jobs){const last=a=>[...a].sort((x,y)=>x.d<y.d?-1:1).pop(),o=P.get(g.p.id);const h=[...(o.h||[])],nh=[];
 for(const x of g.items){const i=h.findIndex(e=>e.d===x.v.date&&e.p===x.l.price);if(i>=0)nh.push(h.splice(i,1)[0]);else nh.push({d:x.v.date,p:x.l.price,q:x.l.qty})}
 const L=last(nh),np={id:'p'+Date.now().toString(36)+'s'+(SPN++).toString(36),name:g.name,cat:o.cat,sup:o.sup,unit:g.unit,price:L.p,stock:0,min:0,key:'',date:L.d,bad:false,h:nh};
 const o2={...o,h};if(h.length){const M=last(h);o2.price=M.p;o2.date=M.d}
 P.set(o2.id,o2);P.set(np.id,np);jobs.push(['products',o2.id,o2],['products',np.id,np]);
 for(const x of g.items){x.l.pid=np.id;jobs.push(['invo',x.id,X2.invo[x.id]])}
 for(const [k,m] of Object.entries(X2.imap))if(m.pid===g.p.id&&norm(m.name)===norm(g.name)){m.pid=np.id;jobs.push(['imap',k,m])}
 return np}
async function splitMerged(only){const plan=mergedCases().filter(g=>only!=='p'||packDiff(g.name,g.p));if(!plan.length){toast('Nie znaleziono sklejonych produktów');return}
 const jobs=[];let n=0;
 for(const g of plan){if(!confirm('Rozdzielić na osobny produkt?\n\nProdukt w bazie: '+g.p.name+'\nPozycja z faktur: '+g.name+'\n('+g.items.map(x=>x.v.date+' · '+money(x.l.price)).join(', ')+')\n\nOK = utwórz osobny produkt z tą pozycją i jej historią cen\nAnuluj = zostaw jak jest'))continue;splitCase(g,jobs);n++}
 if(!n){toast('Nic nie zmieniono');return}logA('Rozdzielono sklejone produkty: '+n);const fail=await bulkWrite(jobs,'Zapisuję');render();toast(fail?'Zapisano z błędami ('+fail+')':'Rozdzielono produktów: '+n)}
async function impGo(){if(!IMP)return;if(IMP.some(v=>v.to==='?'&&!v.skip)){toast('Wybierz przy fakturze bez adresu, dla której jest restauracji');return}
 const TO=new Map(),BX=IMP.filter(v=>barTo(v).length);for(const v of IMP)if(impTo(v))TO.set(v.to,[...(TO.get(v.to)||[]),v]);
 const noD=[...TO.values()].flat().find(v=>!v.date);if(noD){toast('Popraw datę faktury '+noD.no);return}
 const V=IMP.filter(v=>!v.dup&&!v.skip&&!v.to&&!X2.invo[v.id]),bad=V.filter(v=>!v.date);if(bad.length){toast('Popraw datę faktury '+bad[0].no);return}
 /* sztuki zamiast kg: bez wagi 1 sztuki cena byłaby fałszywa */
 const jm=V.flatMap(v=>v.lines).find(impJm);if(jm){toast('Wpisz wagę 1 sztuki: '+jm.name);const e=document.querySelector('#impBox .up [data-act=impW1]');if(e){e.scrollIntoView({block:'center'});e.focus()}return}
 /* najpierw paczki do innych restauracji: gdy się nie uda, nic tu nie zapisuję i można kliknąć jeszcze raz */
 if(TO.size){DLK++;try{for(const[r,L]of TO)await boxSend(r,L.map(v=>[v.id,boxDoc(v,v.lines)]))}catch(e){toast('Nie wysłano do drugiej restauracji: '+sbErr(e));return}finally{DLK--}}
 const sent=(BX.length?', do baru '+(n=>n+' '+plN(n,'pozycja','pozycje','pozycji'))(BX.reduce((s,v)=>s+barTo(v).length,0)):'')+[...TO].map(([r,L])=>', '+(SIS.get(r)||{}).name+': '+L.length+' '+plN(L.length,'faktura','faktury','faktur')).join('');
 const was=new Map([...P.values()].map(p=>[p.id,p.price])),wasD=new Map([...P.values()].filter(p=>(p.h||[]).length).map(p=>[p.id,p.date||''])),jobs=new Map(),J2=(c,id,o)=>jobs.set(c+'/'+id,[c,id,o]),made=new Map(),T=today(),now=Date.now().toString(36);let nNew=0,nUpd=0,ctr=0,nSk=0,nOld=0;const nSkip=IMP.filter(v=>!V.includes(v)&&!impTo(v)&&!barTo(v).length).length;for(const v of BX)jobs.set('bar-box/'+v.id,['bar-box',v.id,boxDoc(v,barTo(v))]);for(const v of IMP)if(v.src.box&&(v.dup||V.includes(v))){delete X2.box[v.src.box];J2('box',v.src.box,null)}
 for(const v of V){const lines=[];v.lines.forEach((l,n)=>{if(l.sel==='skip'){if(!l.bar)nSk++;if(l.me){const mk=impKeys(v.sup,l.name)[0];X2.imap[mk]={sup:v.sup,name:l.name,pid:'-',...(l.bar?{bar:1}:{})};J2('imap',mk,X2.imap[mk])}return}if(!l.qty&&!(l.price>0))return;const nk=v.sup+'|'+norm(l.name),corr=l.qty<0,cv=impConv(l,impPr(l))||{q:l.qty,p:l.price},e={d:v.date,p:cv.p,q:cv.q,f:v.id,n};let sel=String(l.sel),p;if((sel==='new'||sel.startsWith('link:'))&&made.has(nk))sel=made.get(nk);
   if(sel==='new'||sel.startsWith('link:')){let key='',cat=l.cat||'Produkty spożywcze';if(sel!=='new'){const o=P.get(sel.slice(5));if(!o)return;key=o.key||o.name;cat=l.cat||o.cat;if(!o.key){const o2={...o,key};P.set(o2.id,o2);J2('products',o2.id,o2)}}
    p={id:'p'+now+(ctr++).toString(36),name:l.name,cat,sup:v.sup,unit:l.unit,price:l.price,stock:0,min:0,key,date:v.date,bad:false,h:addBuy([],e)};made.set(nk,p.id);nNew++}
   else{const o=P.get(sel);if(!o)return;p={...o,h:addBuy(o.h,e)};if(l.price>0&&!corr&&ngKeep(sel,v.date)){}else if(l.price>0&&!corr&&v.date>=(o.date||'')){/* dwie linie tego samego produktu: cena z tej, której kupiono więcej */const b=lastBuy(p);p.price=b&&b.d===v.date?b.p:cv.p;p.date=v.date}else if(l.price>0&&!corr){nOld++;if(!(o.h||[]).some(x=>x.d===o.date))p=fixPrice(p)}nUpd++}
   if(l.code&&(!p.code||v.date>=(p.date||'')))p.code=l.code;P.set(p.id,p);J2('products',p.id,p);const mk=impKeys(v.sup,l.name)[0];X2.imap[mk]={sup:v.sup,name:l.name,pid:p.id,...(l.w1>0?{w1:l.w1}:{})};J2('imap',mk,X2.imap[mk]);lines.push({name:l.name,qty:l.qty,unit:l.unit,price:l.price,pid:p.id,n,...(cv.q!==l.qty?{cq:cv.q}:{}),...(l.code?{code:l.code}:{})})});
  if(!lines.length&&barLs(v).length)continue;const doc={sup:v.sup,no:v.no,date:v.date,at:T,total:r2(lines.reduce((s,l)=>s+l.qty*l.price,0)),lines};if(v.addr)doc.addr=v.addr;if(v.nip)doc.nip=v.nip;if(v.alt)doc.alt=v.alt;if(v.chk&&v.chk.doc!=null&&Math.abs(v.chk.doc-doc.total)>0.5)doc.full=v.chk.doc;X2.invo[v.id]=doc;J2('invo',v.id,doc)}
 for(const q of [...P.values()])if(q.src&&jobs.has('products/'+q.src.pid)){const n={...q,price:r2(srcP(q).price)};if(n.price!==q.price){P.set(n.id,n);J2('products',n.id,n)}}
 const nCd=codeDup(IMP.filter(v=>v.dup),J2);
 touch();if(!V.length&&(sent||BX.length||jobs.size&&!nCd)){const k=IMP;IMP=null;if(sent)logA('Rozdzielono faktury'+sent);const f=await bulkWrite([...jobs.values()],'Zapisuję');if(f)IMP=k;render();toast(f?'Baza odrzuciła '+f+' zapisów. Spróbuj ponownie':'Gotowe'+(sent||': te faktury już tu są'));return}if(!V.length&&nCd){const f=await bulkWrite([...jobs.values()],'Zapisuję kody');IMP=null;render();toast(f?'Nie zapisano '+f+' zmian — spróbuj ponownie':'Uzupełniono kody dostawcy: '+nCd);return}
 if(!V.length){IMP=null;render();toast('Nic nie zaimportowano — te faktury już są w bazie albo są pominięte');return}
 const keep=IMP,sp=ngSpan();IMP=null;IMPRES={ids:V.map(v=>v.id),n:nUpd+nNew,nw:nNew,sk:nSk,old:nOld,ch:[...was].map(([id,a])=>{const p=P.get(id);return p&&a>0&&wasD.has(id)&&Math.abs(p.price-a)>0.004?{id,name:p.name,sup:p.sup,a,b:p.price,pct:(p.price-a)/a*100,z:(p.price-a)*ngMonth(p,sp),d:p.price>a*1.03?dishesOf(id):[],sea:seaCh(p,wasD.get(id)||p.date,p.date,p.price)}:null}).filter(Boolean),ord:ordCheck(V.map(v=>v.id))};
 logA('Import faktur: '+V.length+' (pozycje: '+nUpd+' zaktualizowane, '+nNew+' nowe)'+sent);const fail=await bulkWrite([...jobs.values()],'Zapisuję faktury');
 if(fail){IMP=keep;IMPRES=null;render();toast('Baza odrzuciła '+fail+' zapisów. Faktury zostały na ekranie — spróbuj ponownie');return}
 toast(`Wczytano ${V.length} ${plN(V.length,'fakturę','faktury','faktur')}: ${nUpd+nNew} ${plN(nUpd+nNew,'pozycja','pozycje','pozycji')}${sent}${nSkip?', pominięto dokumentów: '+nSkip:''}`)}
/* cofnięcie faktury: usuwa jej linie z historii i przywraca poprzednią cenę */
async function invoRemove(id){const v=X2.invo[id];if(!v)return;const jobs=[],T=new Map();(v.lines||[]).forEach((l,i)=>{const p=T.get(l.pid)||P.get(l.pid);if(!p)return;const h=[...(p.h||[])];let k=h.findIndex(e=>e.f===id&&e.n===(l.n??i));if(k<0)k=h.findIndex(e=>!e.f&&e.d===v.date&&e.p===l.price&&e.q===l.qty);if(k<0)return;if(h[k].m){const{f,n,m,...e}=h[k];h[k]=e}else h.splice(k,1);T.set(p.id,{...p,h})});
 for(const[pid,p]of T){const used=RECIPES.some((r,i)=>!r.del&&lineCosts(i,0).some(x=>x.c.p&&x.c.p.id===pid));if(!p.h.length&&!used&&!(p.min>0)&&!p.fav){P.delete(pid);jobs.push(['products',pid,null])}else{const q=p.h.length?fixPrice(p):p;P.set(pid,q);jobs.push(['products',pid,q])}}
 delete X2.invo[id];jobs.push(['invo',id,null]);touch();logA('Cofnięto fakturę '+v.sup+' '+v.no);const f=await bulkWrite(jobs,'Cofam fakturę');toast(f?'Nie udało się cofnąć wszystkiego':'Faktura usunięta, ceny przywrócone')}
