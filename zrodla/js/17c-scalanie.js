/* ---------- scalanie: dwie osoby zmieniają ten sam dokument ----------
   b = wersja, od której zaczynałem, m = moja, s = z bazy. Zmiana tylko jednej osoby zostaje zawsze, o to samo pole wygrywa ostatni zapis. */
const clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
const canon=o=>{if(o===null||o===undefined)return'null';if(typeof o!=='object')return JSON.stringify(o);if(Array.isArray(o))return'['+o.map(canon).join(',')+']';return'{'+Object.keys(o).filter(k=>o[k]!==undefined&&o[k]!==null).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'};
const same=(a,b)=>a===b||canon(a)===canon(b);
const byD=(x,y)=>x.d<y.d?-1:x.d>y.d?1:0;
const hk3=e=>e.d+'|'+e.p+'|'+e.q+'|'+(e.f||'')+'|'+(e.n??'');
/* historia cen; ten sam wpis dopisany przez obie osoby (albo wysłany drugi raz po zerwanym połączeniu) liczy się raz */
function merge3H(b,m,s){const cnt=L=>{const c=new Map();for(const e of L){const k=hk3(e);c.set(k,(c.get(k)||0)+1)}return c},cb=cnt(b),cm=cnt(m),juz=new Map([...cnt(s)].map(([k,n])=>[k,Math.max(0,n-(cb.get(k)||0))])),out=[...s];
 for(const[k,n]of cb){let d=n-(cm.get(k)||0);while(d-->0){const i=out.findIndex(e=>hk3(e)===k);if(i>=0)out.splice(i,1)}}
 const left=new Map(cb);for(const e of m){const k=hk3(e),c=left.get(k)||0,z=juz.get(k)||0;if(c>0){left.set(k,c-1);continue}if(z>0){juz.set(k,z-1);continue}if(e.f&&out.some(x=>x.f===e.f&&x.n===e.n))continue;out.push(e)}
 return out.sort(byD)}
/* listy (składniki, kroki, alergeny, zasady grafiku): łączę po kluczu, a powtórzony klucz dostaje numer; one = jak złożyć jeden element zmieniony przez obie osoby */
function mergeSeq(b,m,s,key,one){const nr=L=>{const c=new Map();return L.map(x=>{const k=String(key(x)),n=(c.get(k)||0)+1;c.set(k,n);return k+'\u0001'+n})},kb=nr(b),km=nr(m),ks=nr(s),B=new Map(kb.map((k,i)=>[k,b[i]])),M=new Map(km.map((k,i)=>[k,m[i]])),S=new Map(ks.map((k,i)=>[k,s[i]])),o=[];
 for(const k of km){const x=M.get(k);if(B.has(k)&&!S.has(k)&&same(x,B.get(k)))continue;/* usunięte przez drugą osobę, a ja tego nie ruszałem */o.push([k,one&&S.has(k)?one(B.get(k),x,S.get(k)):x])}
 ks.forEach((k,i)=>{if(M.has(k)||B.has(k))return;let p=-1;for(let j=i-1;j>=0&&p<0;j--)p=o.findIndex(y=>y[0]===ks[j]);o.splice(p+1,0,[k,S.get(k)])});/* dopisane przez drugą osobę: za tym, za czym stały u niej */
 return o.map(y=>y[1])}
const nmK=x=>norm(x.label||x.name||'')||x.rec||x.pid||'';
const MKEY={lines:nmK,items:x=>x.pid||nmK(x),extra:x=>x.pid||nmK(x),details:x=>x,alg:x=>x,alias:x=>x,order:x=>x,ver:x=>x.d+'|'+x.t,ru:x=>x.id||canon(x),st:x=>x.k,ty:x=>x.k,r:x=>x.d};
function mergeArr(k,b,m,s){b=Array.isArray(b)?b:[];if(k==='h')return merge3H(b,m,s);/* siedem dni tygodnia: po miejscach */if((k==='tpl'||k==='close')&&b.length===m.length&&m.length===s.length)return m.map((x,i)=>same(x,b[i])?s[i]:x);
 const f=MKEY[k],ob=x=>!!x&&typeof x==='object'&&!Array.isArray(x),A=[...b,...m,...s];if(!f||!(A.every(ob)||!A.some(x=>x===null||typeof x==='object')))return m;
 const o=mergeSeq(b,m,s,f,ob(A[0])?(x,y,z)=>mergeDoc(x,y,z):null);return k==='ver'?o.sort(byD).slice(-20):o}
function mergeDoc(base,mine,srv){if(!srv||!mine||base&&same(base,srv))return mine;const B=base||{},out={...srv},ob=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 for(const k of new Set([...Object.keys(B),...Object.keys(mine),...Object.keys(srv)])){const b=B[k],m=mine[k],s=srv[k];if(same(m,b))continue;
  if(!same(s,b)&&!same(s,m)){if(Array.isArray(m)&&Array.isArray(s)){out[k]=mergeArr(k,b,m,s);continue}if(ob(m)&&ob(s)){out[k]=mergeDoc(ob(b)?b:{},m,s);continue}}
  if(m===undefined)delete out[k];else out[k]=m}
 if(mine.date&&srv.date&&!same(mine.price,B.price)&&!same(srv.price,B.price)){const w=srv.date>mine.date?srv:mine;out.price=w.price;out.date=w.date}
 return out}
/* co zmieniła druga osoba, zwykłymi słowami */
const MNAZ={lines:'składniki',details:'technologia',name:'nazwa',category:'kategoria',out:'wydajność',outU:'wydajność',out0:'wydajność',por:'porcje',portion:'porcje',stor:'przechowywanie',warn:'uwaga dla kuchni',alg:'alergeny',kind:'typ',prop:'propozycja',price:'cena',min:'minimum',y:'wydajność',cat:'kategoria',sup:'dostawca',unit:'jednostka',pw:'waga sztuki',key:'składnik',code:'kod'};
const coInne=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})].filter(k=>!same((a||{})[k],(b||{})[k])&&MNAZ[k]).map(k=>MNAZ[k]))].join(', ');
