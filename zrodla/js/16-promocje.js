/* ---------- promocje (blokniot ofert) ---------- */
/* oferty z gazetek: plik gazetki.json obok strony ({"at":"RRRR-MM-DD","o":[[sklep,kategoria,nazwa,cena,jednostka,do kiedy,uwaga],…]}); gdy go nie ma, karta jest ukryta */
let OFFERS=[],OFFERS_AT='',OFGO=0;
async function ofLoad(){if(OFGO||role!=='manager'&&role!=='viewer')return;OFGO=1;try{const r=await fetch('gazetki.json',{cache:'no-cache'});if(!r.ok)return;const x=await r.json();if(!Array.isArray(x.o))return;OFFERS=x.o.filter(o=>Array.isArray(o)&&o[2]&&+o[3]>0);OFFERS_AT=x.at||'';render()}catch(_){}}

const OFVAT=1.05;
function ofWeight(name){const m=String(name).match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b/i);if(!m)return null;let v=parseFloat(m[1].replace(',','.'));const u=m[2].toLowerCase();if(u==='g'||u==='ml')v/=1000;return v>0?{v,dim:u==='l'||u==='ml'?'v':'m',txt:m[1]+' '+m[2]}:null}
function ofMatch(name){const ot=new Set(toks(name).map(fold));for(const m of fzSort(name,[...P.values()],x=>x).slice(0,6)){if(fz(name,m)<.85)break;const w=fold(String(m.name).replace(/^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{2,4}\.\s*/,'')).split(/[^a-z0-9ąćęłńóśźż]+/).filter(Boolean)[0];if(w&&[...ot].some(t=>t===w||(t.length>4&&w.length>4&&(t.startsWith(w.slice(0,5))||w.startsWith(t.slice(0,5))))))return m}return null}
function ofRes(o,m){const[,cat,name,price,unit]=o;if(!m)return null;const u=unitInfo(m);if(!(u.price>0))return null;const net=price/OFVAT,c=[];
 if(unit){if(unit==='kg'&&u.dim==='m')c.push({per:net,how:'za kg',sure:1});else if(unit==='szt'&&u.per==='szt')c.push({per:net,how:'za szt',sure:1});else return{bad:1,u}}
 else{const w=ofWeight(name);if(w&&w.dim===u.dim&&u.per!=='szt')c.push({per:net/w.v,how:'opak. '+w.txt,sure:1});
  else if(u.dim==='m'&&(/Mięso|Ryby/.test(cat)||/luzem/i.test(name)||/ziemniak|marchew|cebul|burak|pietruszk|seler|kapust|papryk|jabłk|mandaryn|pomarańcz|cytryn|limonk|banan|gruszk|czosn|cukini|bakłażan|dyni|pomidor(?!.*(koktajl|truskawk|cherry|malin))/i.test(name))&&!/opak|tack|puszk|słoik|plastr|skrzyn/i.test(name+' '+(o[6]||'')))c.push({per:net,how:'za kg?'})
  else if(u.per==='szt'&&/Warzywa/.test(cat))c.push({per:net,how:'za szt?'})}
 const s=c.find(x=>x.sure);if(s)return{...s,u};
 const ok=c.filter(x=>x.per/u.price>=0.4&&x.per/u.price<=2.5);
 if(ok.length===1)return{...ok[0],u};if(ok.length>1)return{amb:1,u};return c.length?{none:1,u}:null}
function vOffers(){ofLoad();$('ofCard').classList.toggle('hide',!OFFERS.length);if(!OFFERS.length)return;const t=today(),dd=x=>Math.round((new Date(x+'T00:00:00')-new Date(t+'T00:00:00'))/864e5);
 const fill=(id,vals,all)=>{const el=$(id),c=el.value;el.innerHTML='<option value="">'+all+'</option>'+vals.map(x=>`<option${x===c?' selected':''}>${esc(x)}</option>`).join('')};
 if(!$('ofStore').options.length){fill('ofStore',[...new Set(OFFERS.map(o=>o[0]))].sort((a,b)=>a.localeCompare(b,'pl')),'wszystkie');fill('ofCat',[...new Set(OFFERS.map(o=>o[1]))],'wszystkie')}
 $('ofAt').textContent='stan na '+OFFERS_AT;
 const fs=$('ofStore').value,fc=$('ofCat').value,q=$('ofQ').value.trim(),ou=$('ofU').checked;
 let L=OFFERS.map((o,i)=>({o,i})).filter(({o})=>(!fs||o[0]===fs)&&(!fc||o[1]===fc)&&dd(o[5])>=0&&(!q||fold(o[2]).includes(fold(q))));
 L.forEach(x=>{x.m=ofMatch(x.o[2]);x.r=ofRes(x.o,x.m)});
 if(ou)L=L.filter(x=>x.r&&x.r.per);
 L.sort((a,b)=>a.o[1].localeCompare(b.o[1],'pl')||a.o[2].localeCompare(b.o[2],'pl'));
 let last='';
 $('ofRows').innerHTML=L.slice(0,400).map(({o,i,m,r})=>{const[st,cat,name,price,unit,until,note]=o;let our='<span class="muted">—</span>';
  if(m){const u=unitInfo(m);our=`${esc(m.name)}<div class="muted">${esc(m.sup)} · ${money(u.price)}/${esc(u.per)} netto</div>`;
   if(r&&r.per){const d=(r.per-u.price)/u.price*100,a=r.sure?'':'≈ ';our+=`<span class="${d<0?'dn':'up'}">${a}oferta ${d<0?'taniej':'drożej'} o ${Math.abs(d).toFixed(0)}%</span><div class="muted">netto ≈ ${money(r.per)}/${esc(u.per)} (${esc(r.how)}${r.sure?'':' — jednostka założona'})</div>`}
   else if(r&&r.amb)our+='<span class="pill w" title="Cena pasuje i do „za kg”, i do „za 100 g”">jednostka niejasna — sprawdź w gazetce</span>';
   else if(r&&(r.none||r.bad))our+='<span class="pill w">cena nie pasuje do jednostki — sprawdź w gazetce</span>';else our+='<span class="pill w">jednostka/opakowanie nieznane — sprawdź w gazetce</span>'}
  const head=cat!==last?`<tr><td colspan="7" style="background:var(--head);font-weight:700">${esc(cat)}</td></tr>`:'';last=cat;
  const d=dd(until);
  const ut=unit?'/'+esc(unit):!m?'':r&&r.per?` <span class="pill" title="Jednostka ${r.sure?'z nazwy produktu':'założona na podstawie Twojej ceny z faktury'}">${esc(r.how)}</span>`:' <span class="pill w" title="W gazetce nie podano jednostki (kg / 100 g / opakowanie)">jedn.?</span>';
  return head+`<tr><td>${esc(st)}</td><td><b>${esc(name)}</b></td><td><b>${money(price)}</b>${ut}<div class="muted">brutto</div></td><td>${our}</td><td>${esc(until)} <span class="${d<=2?'pill r':'muted'}">${d===0?'dziś':'za '+d+' dn.'}</span></td><td>${esc(note)}</td><td><button class="b s x" data-act="ofAdd" data-i="${i}" title="Dodaj do mojej listy ofert">+</button></td></tr>`}).join('')||'<tr><td colspan="7" class="muted" style="padding:16px;text-align:center">Brak ofert dla tych filtrów.</td></tr>'}
async function ofAdd(i){const o=OFFERS[i];if(!o)return;if(Object.values(PR).some(r=>r.name===o[2]&&r.store===o[0]&&r.price===o[3]&&r.until===o[5])){toast('Ta oferta jest już na Twojej liście');return}const id='pr'+Date.now(),m=fzSort(o[2],[...P.values()],x=>x)[0],p=m&&fz(o[2],m)>=.85?m:null,r={name:o[2],store:o[0],price:o[3],unit:o[4]||'',until:o[5],note:o[6],pid:p?p.id:'',added:today(),br:true,vat:5};PR[id]=r;render();savedMsg(await put('promo',id,r),'Dodano do Twojej listy')}

/* cena z gazetki jest brutto: do porównania z fakturą przeliczam na netto */
const prNet=r=>{const b=r.br!=null?!!r.br:!/selgros|makro/i.test(r.store||'');return b?r.price/(1+(r.vat??5)/100):r.price};
function prCmp(r){const p=r.pid&&P.get(r.pid);if(!p)return null;const u=unitInfo(p);let per=null;if(u.per===r.unit)per=prNet(r);else if(!r.unit){const w=ofWeight(r.name);if(w&&w.dim===u.dim)per=prNet(r)/w.v}return{p,u,diff:per!=null&&u.price>0?(per-u.price)/u.price:null}}
function vPromo(){vOffers();const t=today(),dd=x=>Math.round((new Date(x+'T00:00:00')-new Date(t+'T00:00:00'))/864e5);
 const all=Object.entries(PR).map(([id,r])=>({id,...r}));const stores=[...new Set(all.map(r=>r.store).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pl'));
 const sel=$('prStore'),cur=sel.value;sel.innerHTML='<option value="">wszystkie</option>'+stores.map(x=>`<option${x===cur?' selected':''}>${esc(x)}</option>`).join('');
 $('prStores').innerHTML=['Lidl','Biedronka','Kaufland','Aldi','Carrefour','Netto','Auchan','Dino','Intermarche','Polomarket','Selgros','Makro'].map(x=>`<option value="${x}">`).join('');
 const old=$('prOld').checked,fs=sel.value;
 let L=all.filter(r=>(!fs||r.store===fs)&&(old||!r.until||dd(r.until)>=0));
 L.sort((a,b)=>((a.until&&dd(a.until)<0)?1:0)-((b.until&&dd(b.until)<0)?1:0)||(a.until||'9999').localeCompare(b.until||'9999')||a.name.localeCompare(b.name,'pl'));
 $('prRows2').innerHTML=L.map(r=>{const c=prCmp(r),d=r.until?dd(r.until):null,exp=d!==null&&d<0;
  const our=c?`${esc(c.p.name)}<div class="muted">${esc(c.p.sup)} · ${money(c.u.price)}/${esc(c.u.per)}</div>${c.diff===null?'<span class="pill w">inna jednostka</span>':`<span class="${c.diff<0?'dn':'up'}">oferta ${c.diff<0?'taniej':'drożej'} o ${Math.abs(c.diff*100).toFixed(0)}%</span>`}`:'<span class="muted">—</span>';
  return `<tr${exp?' style="opacity:.55"':''}><td><b>${esc(r.name)}</b></td><td>${esc(r.store||'—')}</td><td><b>${money(r.price)}</b>${(r.br!=null?r.br:!/selgros|makro/i.test(r.store||''))?' <span class="muted">brutto</span>':' <span class="muted">netto</span>'}${r.unit?'/'+esc(r.unit):' <span class="pill w">jedn.?</span>'}</td><td>${our}</td><td>${esc(r.until||'—')}${d===null?'':exp?' <span class="pill w">wygasła</span>':d<=2?` <span class="pill r">za ${d} dn.</span>`:` <span class="muted">za ${d} dn.</span>`}</td><td>${esc(r.note||'')}</td><td><button class="b d x" data-act="prDel" data-id="${esc(r.id)}">×</button></td></tr>`}).join('')||'<tr><td colspan="7" class="muted" style="padding:16px;text-align:center">Brak ofert. Otwórz gazetkę i dodaj ciekawe pozycje powyżej.</td></tr>'}
async function prAdd(){const g=n=>document.querySelector('#prf [name="'+n+'"]'),name=g('name').value.trim(),price=parseFloat(g('price').value);
 if(!name||!(price>=0)||g('price').value===''){toast('Podaj produkt i cenę');return}
 const ip=g('pp'),v=ip.value.trim();let p=null;if(v){const sp=ip.dataset.pid&&P.get(ip.dataset.pid);p=sp&&sp.name+' · '+sp.sup===v?sp:null;if(!p){const t=fzSort(v,[...P.values()],x=>x)[0];if(t&&fz(v,t)>=.85)p=t}}
 else{const t=fzSort(name,[...P.values()],x=>x)[0];if(t&&fz(name,t)>=.85)p=t}
 const id='pr'+Date.now(),o={name,store:g('store').value.trim(),price,unit:g('unit').value,until:g('until').value||'',note:g('note').value.trim(),pid:p?p.id:'',added:today(),br:g('br').value==='b',vat:+g('vat').value};
 PR[id]=o;['name','price','note','pp'].forEach(n=>g(n).value='');ip.dataset.pid='';render();await put('promo',id,o);toast(p?'Dodano · porównano z: '+p.name:'Dodano (bez dopasowanego produktu)')}
async function prDel(ids){ids.forEach(id=>delete PR[id]);render();await bulkWrite(ids.map(id=>['promo',id,null]))}
