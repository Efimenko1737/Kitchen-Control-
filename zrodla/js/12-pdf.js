/* ---------- faktura PDF bez sztucznej inteligencji: położenie tekstu na stronie + arytmetyka (ilość × cena = wartość) ---------- */
const PN='-?\\d{1,3}(?:[ \\u00a0]\\d{3})+(?:[.,]\\d+)?|-?\\d+(?:[.,]\\d+)?',pNum=s=>+String(s).replace(/[ \u00a0]/g,'').replace(',','.'),PU=/^(szt|kg|g|l|ml|op|opak|but|kart|krt|wor|wiad|pus|pusz|sł|słoik|zgrz|pęcz|pcz|tac|rol|kpl|pacz|paczka|worek|karton)\.?$/i,PUM={op:'opak',opak:'opak',kart:'opak',krt:'opak',karton:'opak',zgrz:'opak',kpl:'opak',kg:'kg',l:'l'};
async function pdfRows(buf){const lib=await import('./pdf-4.10.38.min.mjs');lib.GlobalWorkerOptions.workerSrc='./pdf.worker-4.10.38.min.mjs';const doc=await lib.getDocument({data:buf,isEvalSupported:false}).promise,out=[];
 for(let n=1;n<=Math.min(doc.numPages,40);n++){const pg=await doc.getPage(n),c=await pg.getTextContent(),it=c.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||i.height||8})).sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];for(const i of it){const r=rows.find(q=>Math.abs(q.y-i.y)<Math.max(2,i.h*.45));if(r)r.it.push(i);else rows.push({y:i.y,it:[i]})}
  for(const r of rows){r.it.sort((a,b)=>a.x-b.x);const cells=[];for(const i of r.it){const l=cells[cells.length-1],gap=l?i.x-l.x2:99;if(l&&gap<i.h*.55){l.s+=(gap>i.h*.12&&!/\s$/.test(l.s)&&!/^\s/.test(i.s)?' ':'')+i.s;l.x2=i.x+i.w}else cells.push({s:i.s,x:i.x,x2:i.x+i.w,h:i.h})}out.push({n,y:r.y,cells:cells.map(q=>({...q,s:q.s.replace(/\s+/g,' ').trim()})).filter(q=>q.s)})}}
 return out}
const rowT=r=>r.cells.map(c=>c.s).join(' ');
/* liczby i jednostki w wierszu razem z położeniem */
function rowTok(r){const o=[];for(const c of r.cells){const cw=(c.x2-c.x)/Math.max(1,c.s.length),re=new RegExp(PN+'|[^\\s]+','g');let m;if(new RegExp('^(?:'+PN+')\\s*%?$').test(c.s)){o.push({k:'n',v:pNum(c.s.replace('%','')),t:c.s,x:c.x,x2:c.x2,pc:/%$/.test(c.s),own:1,c});continue}
   const u=c.s.match(new RegExp('^('+PN+')\\s*([a-ząćęłńóśźż]+\\.?)$','i'));if(u&&PU.test(u[2])){o.push({k:'n',v:pNum(u[1]),t:u[1],x:c.x,x2:c.x+u[1].length*cw,own:1,c},{k:'u',t:u[2],x:c.x+u[1].length*cw,x2:c.x2,own:1,c});continue}
   if(PU.test(c.s)){o.push({k:'u',t:c.s,x:c.x,x2:c.x2,own:1,c});continue}
   const only=c.s.split(' ').every(w=>/^-?[\d.,]+%?$/.test(w)||PU.test(w));if(only)while((m=re.exec(c.s))){const x=c.x+m.index*cw,v=m[0];o.push(PU.test(v)?{k:'u',t:v,x,x2:x+v.length*cw,c}:{k:'n',v:pNum(v.replace('%','')),t:v,pc:/%$/.test(v),x,x2:x+v.length*cw,c})}else o.push({k:'t',t:c.s,x:c.x,x2:c.x2,c})}return o.sort((a,b)=>a.x-b.x)}
const PH={lp:/^l\.?\s?p\.?$/i,name:/nazwa|towar|opis|asortyment/i,code:/indeks|^kod|symbol|nr art|artyku/i,qty:/ilo[śs][ćc]/i,price:/cena/i,net:/warto[śs][ćc].*netto|netto/i};
function pdfHead(r){const h={};let n=0;for(const c of r.cells){for(const k of Object.keys(PH))if(PH[k].test(c.s)&&!h[k]){h[k]=c;n++;break}}return n>=3&&h.qty?h:null}
/* najlepsza trójka ilość × cena = wartość w wierszu */
function pdfTriple(T,H){const N=T.filter(t=>t.k==='n'&&!t.pc&&t.v>0),U=T.filter(t=>t.k==='u'),rates=[0,5,8,23];let best=null;const near=(t,c)=>c&&t.x2>c.x-12&&t.x<c.x2+12;
 for(let i=0;i<N.length;i++)for(let j=0;j<N.length;j++)for(let k=0;k<N.length;k++){if(i===j||j===k||i===k)continue;const q=N[i],p=N[j],v=N[k];if(v.x<q.x||v.x<p.x||!/[.,]\d{2}$/.test(v.t)||!/[.,]\d/.test(p.t))continue;if(Math.abs(q.v*p.v-v.v)>q.v*.0051+.011)continue;
   let s=0;if(q.x<p.x)s+=1.5;const un=U.find(u=>Math.abs(u.x-q.x2)<45||Math.abs(q.x-u.x2)<45);if(un)s+=2;if(near(q,H&&H.qty))s+=3;if(near(p,H&&H.price))s+=1;if(near(v,H&&H.net))s+=1.5;
   const aft=N.filter(t=>t.x>v.x),pcs=T.filter(t=>t.k==='n'&&rates.includes(t.v));if(pcs.some(r=>r.v>0&&aft.some(g=>Math.abs(v.v*(1+r.v/100)-g.v)<.03)))s+=4;if(pcs.some(r=>r.v>0&&N.some(g=>g!==v&&Math.abs(g.v*(1+r.v/100)-v.v)<.02&&g.x<=v.x)))s-=4;
   for(const o of N)if(o!==p&&o.x>p.x&&o.x<v.x&&Math.abs(q.v*o.v-v.v)<=q.v*.0051+.011)s-=1;s+=Math.min(1,(p.t.split(/[.,]/)[1]||'').length*.25);if(q.x<30&&!near(q,H&&H.qty))s-=2;
   if(!best||s>best.s)best={s,q,p,v,u:un}}
 return best}
function pdfParse(rows){const full=rows.map(rowT),txt=full.join('\n');let H=null,open=null;const L=[],left=[];
 const isC=s=>/^[A-Z]{0,3}-?\d{4,9}$/.test(s);
 rows.forEach((r,ri)=>{const h=pdfHead(r);if(h){H=h;open=null;return}const t=full[ri];if(/^(razem|suma|podsumowanie|og[óo][łl]em|do zap[łl]aty|stawka|w tym|warto[śs][ćc] netto|strona|s[łl]ownie|zap[łl]acono|termin|nr konta|uwagi)/i.test(t)){open=null;if(/^(razem|suma|podsumowanie|og[óo][łl]em|do zap)/i.test(t))left.length=0;return}
   const T=rowTok(r),b=pdfTriple(T,H);
   if(b&&(H||b.s>=3)){const tx=T.filter(x=>x.k==='t'&&x.x<b.q.x+2||x.k==='n'&&x.own&&isC(x.t)&&x.x<b.q.x&&x!==b.p).map(x=>x),cd=(H&&H.code&&T.find(x=>/\d/.test(x.t)&&x.x2>H.code.x-8&&x.x<H.code.x2+8&&x!==b.q&&/^[A-Z0-9./-]{3,14}$/i.test(x.t)))||tx.find(x=>isC(x.t));
     let nm=tx.filter(x=>x!==cd&&/[a-ząćęłńóśźż]{2}/i.test(x.t)&&!/^\d\d\.\d\d(\.|$)/.test(x.t)),code=cd?cd.t:'';let name=nm.map(x=>x.t).join(' ').replace(/^\d{1,3}\s*[.)]?\s+(?=\D)/,'');const m=!code&&name.match(/^([A-Z]{0,3}\d{4,9})\s+(.+)$/);if(m){code=m[1];name=m[2]}
     const nx=nm.length?nm[0].x:H&&H.name?H.name.x:null;if(!/[a-ząćęłńóśźż]{3}/i.test(name)){const u=left.filter(q=>q.n===r.n&&q.y-r.y<30).pop();if(u){name=(rowT(u)+' '+name).trim()}}
     left.length=0;if(!name)return;open={name,code,qty:b.q.v,unit:PUM[(b.u?b.u.t:'szt').toLowerCase().replace('.','')]||'szt',price:b.p.v,val:b.v.v,nx,y:r.y,n:r.n,h:r.cells[0].h};L.push(open);return}
   /* druga linia nazwy: sam tekst pod kolumną nazwy */
   const only=T.filter(x=>x.k==='t');if(open&&only.length&&T.length<=2&&open.n===r.n&&open.y-r.y<open.h*2.1&&open.nx!=null&&Math.abs(only[0].x-open.nx)<14&&/[a-ząćęłńóśźż0-9]/i.test(only[0].t)&&!/^(pkwiu|cn|gtin|ean|partia|kraj poch|rabat|nr partii)/i.test(only[0].t)){open.name+=' '+only.map(x=>x.t).join(' ');open.y=r.y;return}
   if(only.length)left.push(r)});
 const sum=r2(L.reduce((a,l)=>a+l.val,0)),all=[...txt.matchAll(new RegExp(PN,'g'))].map(m=>pNum(m[0])),ok=L.length>0&&all.filter(v=>Math.abs(v-sum)<.06).length>(L.length===1?1:0);
 const no=(txt.match(/(?:faktura(?:\s+vat)?(?:\s+(?:sprzeda[żz]y|elektroniczna|e-faktura))?|numer faktury|nr faktury|dokument)\s*(?:nr|numer|:)*\s*[:#]?\s*((?=[A-Z0-9/.-]*\d)[A-Z0-9][A-Z0-9/.-]{3,30})/i)||txt.match(/\b((?:FV|FS|FA|F)[/-][A-Z0-9/-]{4,30})/i)||[])[1]||'';
 const dt=s=>{const a=s.match(/\b(20\d\d)[-./](\d\d)[-./](\d\d)\b/)||null,b=s.match(/\b(\d\d)[-./](\d\d)[-./](20\d\d)\b/)||null;return a?a[1]+'-'+a[2]+'-'+a[3]:b?b[3]+'-'+b[2]+'-'+b[1]:''};
 let date='';for(const k of[/data wystawienia/i,/wystawion/i,/data sprzeda/i,/data/i]){const i=full.findIndex(s=>k.test(s)&&dt(s))>=0?full.findIndex(s=>k.test(s)&&dt(s)):full.findIndex((s,n)=>k.test(s)&&full[n+1]&&dt(full[n+1]));if(i>=0){const s=full[i],c=s.slice(s.search(k));date=dt(c)||dt(s)||dt(full[i+1]||'');if(date)break}}if(!date)date=dt(txt);
 const known=[[/farutex|bidfood/i,'Farutex (Bidfood)'],[/selgros|transgourmet/i,'Selgros'],[/makro/i,'Makro']],sup=(known.find(x=>x[0].test(txt))||[])[1]||[...new Set([...P.values()].map(p=>p.sup))].find(s=>s&&s!=='Inny'&&norm(txt).includes(norm(s)))||'Inny';
 const di=full.findIndex(s=>/(miejsce|adres|punkt)\s*(dostaw|odbior|wysy)|dostawa do|odbiorca/i.test(s)),addr=di>=0?(s=>s.slice(Math.max(0,s.search(/(miejsce|adres|punkt)\s*(dostaw|odbior|wysy)|dostawa do|odbiorca/i))))(full.slice(di,di+3).join(' ')).split(/\s(?:lp\.?|indeks|kod towaru|nazwa towaru|opis towaru)(?=\s|$)/i)[0].slice(0,120):exclRe(txt)?exclA():'';
 return{sup,no,date,addr,lines:L.map(l=>({name:l.name.replace(/\s+/g,' ').trim(),qty:l.qty,unit:l.unit,price:l.price,...(l.code?{code:l.code}:{})})),chk:{sum,ok}}}
async function impFiles(fs){const F=[...fs||[]];if(!F.length)return;const pdf=F.filter(f=>/\.pdf$/i.test(f.name)||f.type==='application/pdf');if(!pdf.length){impLoad(F[0]);return}
 toast('Czytam '+pdf.length+' '+plN(pdf.length,'fakturę','faktury','faktur')+'…');const out=[],bad=[];for(const f of pdf)try{const rows=await pdfRows(new Uint8Array(await f.arrayBuffer()));if(!rows.length){bad.push(f.name+': skan bez tekstu');continue}const v=pdfParse(rows);if(!v.lines.length){bad.push(f.name+': nie widzę pozycji');continue}v.file=f.name;out.push(v)}catch(e){bad.push(f.name+': '+(/import|module|fetch/i.test(String(e))?'brak internetu':'plik uszkodzony albo zabezpieczony'))}
 $('impf').value='';if(out.length)impUse(out);if(bad.length)setTimeout(()=>alert('Nie udało się odczytać:\n'+bad.join('\n')+'\n\nWyślij te pliki Claude w rozmowie.'),60)}
