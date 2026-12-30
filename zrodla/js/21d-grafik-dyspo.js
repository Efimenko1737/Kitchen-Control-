
/* ---------- dyspozycyjność z wiadomości: wklejony tekst z WhatsAppa albo „Ola wolne 5, 12-14, 20 od 14” ----------
   Zwykły kod, bez sieci neuronowych. dyRead(tekst, miesiąc) → {L:[{p, W, U, F, H, r, x, c}], q:[teksty bez osoby]}:
   W = nie może, U = urlop, F = może cały dzień, H = {dzień: [od, do]}, r = w pozostałe dni nie może, g = nie było słowa „wolne” ani „mogę”, x = czego nie rozumie, z = zasady (limity), c = co sprawdzić.
   Nic nie zapisuje samo: przed zapisem widać, jak program zrozumiał. */
const DYH=/^\s*\[?\s*\d{1,2}[.:/]\d{1,2}(?:[.:/]\d{2,4})?,?\s+\d{1,2}[.:/]\d{1,2}(?:[.:/]\d{2,4})?\s*\]?\s*[-–]?\s*([^:\n]{1,40}):\s?(.*)$/;
/* słowa → znaki, kolejność ma znaczenie: U urlop, R w pozostałe dni, Z zamiast, E oprócz, S weekend, Y w tygodniu, X nie mogę, W wolne, w „dyspo” w nagłówku, G full, F mogę, N obowiązki, O tylko, C codziennie, Q pora bez godziny */
const DYK=RXN({U:'urlop*|wakacj*|отпуск*|відпустк*',R:'(?:w |we |в |у |на )?(?:inne|innych|pozostal*|reszt*|остальн*|інш*|решт*)(?: (?:dni|dniach|дни|дні|днях))?|poza tym',Z:'zamiast|вместо|замість',E:'oprocz|procz|poza|(?:z )?wyjatkiem|(?:bez|без)(?= <[DMA])|кроме|окрім|крім|за исключением',
 S:'(?:w |we )?weekend*|(?:в|по|на) выходны(?:е|м|х)|викенд*|вікенд*|уикенд*',Y:'(?:w )?tygodniu|(?:w )?dni (?:robocze|powszednie)|(?:в |по |у )?будн*',
 X:'nie (?:dam|da|mog*|moz*|pasuj*|przyjd*|przychodz*)(?: rady)?|nie ma mnie|не (?:мог*|смог*|мож*|зможу|приду|получ*|виход*|выход*)',W:'woln(?:e|ego|y|ym|a|ych|ymi)|off|nieobecn*|niedostepn*|nie dostepn*|выходн*|отгул*|вихідн*',
 w:'dyspo*|dostepnosc*|доступност*|доступніст*',G:'full*|cal[ye] (?:dzien|dni)|(?:przez )?caly miesiac|весь (?:день|месяц)|(?:цілии|весь) (?:день|місяць)',F:'mog[ea]|mogl*|moze|dostepn[ya]|dam rade|pasuj*|mam czas|могу|смогу|может|можу|зможу|доступ(?:ен|на|нии)',
 N:'szkol*|zajeci*|egzamin*|lekarz*|wesel*|wyjazd*|wyjezdz*|studi*|uczelni*|szpital*|slub*|chrzcin*|pogrzeb*|учеб*|экзамен*|врач*|свадьб*|уезжа*',O:'tylko|jedynie|wylacznie|только|лише|тільки',C:'codziennie|kazd(?:y dzien|ego dnia)|zawsze|ежедневно|каждыи день|щодня|кожнии день',Q:'rano|ran[kc]*|wieczor*|popoludni*|poludni*|утр*|вечер*|вечор*|зранку'});
/* jedna linia → znaki: D dni, A od dnia, B do dnia, T dni tygodnia, H godziny i słowa z DYK */
function dyTok(raw,m,o){const n=inM(m).length,mo=+m.slice(5),okH=v=>v>=5&&v<=24,ho=(a,b)=>+a+(+(b||0))/60,R=(a,b)=>'<D'+Array.from({length:b-a+1},(_,i)=>a+i).join(',')+'>',day=d=>+d>=1&&+d<=n;
  const fo=[],fm=(k,t)=>{fo.push('pomijam '+t.trim()+', to inny miesiąc');return(k-mo+12)%12<7?'<P>':'<L>'};
  let s=' '+zk(raw).replace(/[<>&]/g,' ').replace(/[–—−]/g,'-').replace(/(\d)-?(?:tego|ego|go|ty|sty|ого|го|ое|е|и)(?![\p{L}\d])/gu,'$1').replace(/(\d)(?=\p{L})|(\p{L})(?=\d)/gu,'$& ').replace(/\.(?!\d)/g,' ').replace(/\s+/g,' ')+' ';
  /* „max 120 h”, „2-3 zmiany w tygodniu”, „3 dni pod rząd” to nie są dni miesiąca */
  const cnt='(?:h|godz\\S*|zmian\\S*|dni|dzien|razy|raz|x|смен\\S*|дн\\S*|день|раз\\S*|час\\S*)(?=[ .,!)])(?: (?:w|na|в|на) (?:tygodni\\S*|tydzien|miesiac\\S*|недел\\S*|месяц\\S*))?',mx='(?:(?:max|maks\\S*|najwyzej|nie wiecej niz|co najmniej|okolo|не более|максимум) )*';
  s=s.replace(new RegExp(' '+mx+'(?:jeden|jedna|dwa|dwie|trzy|cztery|один|одну|два|две|три) '+cnt,'g'),' <K>').replace(new RegExp(' '+mx+'\\d{1,3}(?: ?- ?\\d{1,3})? ?'+cnt,'g'),(a,i,z)=>{const q=z.slice(0,i+1);return/\d ?(?:,|i|и|і) $/.test(q)||/ (?:od|do|o|na|po|с|до|на|от|к|godz\S*) $/.test(q)&&/h|godz|час/.test(a)?a:' <K>'});
  /* data z miesiącem; rok tylko po takim samym znaku, więc „24.01/31.01” to dwa dni */
  s=s.replace(/([^\d:])(\d{1,2})([./])(\d{1,2})(?:\3(?:20)?\d{2})?(?![\d:])/g,(a,q,d,_,k,i)=>+k===mo&&day(d)?q+'<M'+ +d+'>':+k>=1&&+k<13&&k.length===2&&+d<=31&&(k[0]==='0'||!/ (?:od|do|o|na|po|с|до|на) $/.test(s.slice(0,i+1)))?q+fm(+k,a.slice(1)):a);
  s=s.replace(/(\d{1,2}) (\p{L}+)/gu,(a,d,w)=>{const k=MONN.findIndex(r=>r.test(w));return k<0?a:k===mo-1&&day(d)?'<M'+ +d+'> ':fm(k+1,a)}).replace(/ \d{3,}/g,' ');
  if(!/<[MPL]/.test(s)){const w=s.split(/[ ,.:]+/),k=MONN.findIndex((r,i)=>i!==mo-1&&w.some(x=>r.test(x)));if(k>=0&&!w.some(x=>MONN[mo-1].test(x))){if(!/\d/.test(s))o.m=true;return null}if(w.some(x=>MONN[mo-1].test(x)))o.m=false}else if(/<M/.test(s))o.m=false;if(o.m)return null;
  /* godziny z minutami: „14:00-20:00”, „14-20.30”; po dacie z miesiącem też „5.01 14-20” i „6.01 - 16” */
  const hr=(a,x,x1,y,y1)=>{const p=ho(x,x1),q=ho(y,y1);return okH(p)&&okH(q)&&p<q?' <H'+p+','+q+'> ':a};
  s=s.replace(/(\d{1,2})[:.](\d{2}) ?(?:-|do|до) ?(\d{1,2})(?:[:.](\d{2}))?(?!\d)/g,hr).replace(/([^\d])(\d{1,2}) ?- ?(\d{1,2})[:.](\d{2})/g,(a,q,x,y,y1)=>q+hr(a.slice(1),x,0,y,y1)).replace(/(<M\d+>) ?:? ?(\d{1,2}) ?- ?(\d{1,2})(?![\d>])/g,(a,q,x,y)=>q+hr(a.slice(q.length),x,0,y,0)).replace(/([^\d>-])(\d{1,2}) ?: (\d{1,2}) ?- ?(\d{1,2})(?!\d)/g,(a,b,q,x,y)=>day(q)?b+'<D'+q+'>'+hr(a.slice(q.length+1),x,0,y,0):a).replace(/(<M\d+>) ?- ?(1\d|2[0-3])(?![\d>.])(?! ?-)/g,'$1 <H$2,>');
  /* słowa */
  s=s.replace(/<[^>]*>|([,;:!?()"„”'*/+])/g,(a,q,i)=>!q||q===':'&&/\d:\d/.test(s.slice(i-1,i+2))?a:' '+q+' ');for(const k in DYK)s=s.replace(DYK[k],'$1<'+k+'>');
  s=s.replace(/([ -])([\p{L}']+)(?= |-|$)/gu,(a,q,w)=>{const j=DAYN.slice(0,7).findIndex(r=>r.test(w));return j<0?a:q+'<T'+j+'>'}).replace(/<S>/g,'<T5,6>').replace(/<Y>/g,'<T0,1,2,3,4>').replace(/(?:(?:od|z|с|від) )?<T(\d)> ?(?:-|do|до|по) ?<T(\d)>/g,(a,x,y)=>+x<+y?'<T'+Array.from({length:y-x+1},(_,i)=>+x+i).join(',')+'>':a);
  /* przedziały dni; „od 18 do 29” to dni, gdy wcześniej w tym zdaniu nie ma daty ani dnia tygodnia. pH = gdzie skończyły się godziny: „od 10 do 14 i od 18 do 22” to dwa odcinki */
  let pH=-1;  s=s.replace(/<L> ?(?:-|do|до|по) ?<M(\d+)>/g,(a,y)=>R(1,+y)).replace(/<M(\d+)> ?(?:-|do|до|по) ?<P>/g,(a,x)=>R(+x,n)).replace(/ (?:od|z|с|со|від) <M(\d+)> (?:do|по|до) <M(\d+)>/g,(a,x,y)=>+x<+y?' '+R(+x,+y):a).replace(/ (?:od|z|с|від) (\d{1,2}) (?:do|по|до) (?:<M(\d+)>|(\d{1,2})(?![\d:.]))/g,(a,x,q,y,i)=>{const e=+(q||y),b=s.slice(0,i).trim(),hrs=pH>=0&&/^ ?(?:i|oraz|и|та|і|,)$/.test(s.slice(pH,i))?okH(+x)&&okH(e)&&!q:(/<[DMTC]|\d/.test(b)?!/<U>/.test(s)&&!/ (?:i|oraz|и|та|і)$/.test(b)&&!(/,$/.test(b)&&/<[WX]>/.test(s)):/^ :/.test(s.slice(i+a.length)));return +x<e&&e<=n&&(q||e>24||+x<5||!hrs)?' '+R(+x,e):okH(+x)&&okH(e)&&+x<e?(pH=i+a.length,' <H'+x+','+e+'>'):a});
  s=s.replace(/(?:<M(\d+)>|([^\d.:,>])(\d{1,2})) ?- ?(?:<M(\d+)>|(\d{1,2})(?![\d:]))/g,(a,x,b='',x1,y,y1,i)=>{const p=+(x||x1),q=+(y||y1);return !x&&!y&&okH(p)&&okH(q)&&p<q&&/<[TC][\d,]*> ?:? ?$/.test(s.slice(0,i+1))?b+'<H'+p+','+q+'>':p>=1&&q<=n&&p<q?b+R(p,q):a});
  /* „od 14”, „o 15”, „na 14”, „po 16”, „do 18”, „godz. 14”; „od 4” i „od 17.01” to dzień */
  s=s.replace(/ (od|po|do|с|со|до|від|після|после) <M(\d+)>/g,(a,k,d)=>k==='do'||k==='до'?' <B'+d+'>':(k==='po'||k==='после'||k==='після')&&+d<n?' <A'+(+d+1)+'>':' <A'+d+'>');
  s=s.replace(/ (od|po|o|na|z|ze|с|со|к|на|від|після|после|do|до|godz\S*|g)(?: ok\S*)?(?: (?:godz\S*|g|часов|год\S*))? ?(\d{1,2})(?:[:.](\d{2}))?(?![\d,-]*\d*>)(?!\d)(?: ?(?:h|godz\S*|часов|год\S*)(?= ))?/g,(a,k,x,y)=>{const v=ho(x,y),e=k==='do'||k==='до';return okH(v)?e?' <H,'+v+'>':' <H'+v+',>':v>=1&&v<5&&/^(od|с|від|do|до)$/.test(k)?e?' <B'+v+'>':' <A'+v+'>':a}).replace(/([^\d<,])(\d{1,2}):(\d{2})(?!\d)/g,(a,q,x,y)=>okH(ho(x,y))?q+' <H'+ho(x,y)+',> ':a);
  s=s.replace(/<M(\d+)>/g,'<D$1>').replace(/([^\d<,A-Z.:-])(\d{1,2})(?![\d>:]|,\d*>)/g,(a,q,x)=>day(x)?q+'<D'+ +x+'>':a);
  if(/<[PL]>/.test(s))o.c.push(...fo);
  return[...s.matchAll(/<([A-Za-z])([\d.,]*)>|(,)|([/+])| (i|oraz|a|и|та|і|й)(?= )| (ale|lecz|но|але)(?= )/g)].map(x=>x[1]?{k:x[1],v:x[1]==='H'?x[2].split(',').map(y=>y===''?null:+y):x[2]?x[2].split(',').map(Number):[]}:{k:x[3]?',':x[6]?'|':'&'})}
/* jedna osoba: linie → dni */
function dyBody(b,m,def){const n=inM(m).length,A=Array.from({length:n},(_,i)=>i+1),W=new Set,U=new Set,F=new Set,H={},x=[],c1=[],F0=new Set,N0=new Set;let pol='',hdr='',lst=[],lp='',few=true,rest='',chg=false,full=false,m0=false,gs=false;const Q=[];
  const put=(k,D,h)=>{for(const d of D){if(k==='H'){H[d]=h;W.delete(d);F.delete(d);U.delete(d)}else if(k==='F'){F.add(d);F0.add(d);W.delete(d);delete H[d]}else{(k==='U'?U:W).add(d);N0.add(d);F.delete(d);delete H[d]}}},neg=k=>k==='W'||k==='U'||k==='X';
  const zd=String(b).replace(/\.\s+(?=\p{L})/gu,(a,i,z)=>/(?:^|[\s,])\d{1,2}$/.test(z.slice(0,i))?a:'\n');
  for(const raw of zd.split(/\n|;|•|\s[/|]\s|!+|\?+/u).flatMap(y=>/\d ?, ?\d|\d (?:i|oraz|и) \d/.test(y)&&!/\d\. ?,/.test(y)?y.replace(/(\d)\.\s+(?=\d)/g,'$1\n').split('\n'):[y])){if(!raw.trim())continue;const o={c:[],m:m0},T=dyTok(raw,m,o);m0=o.m;c1.push(...o.c);if(T)Q.push([raw,T,o]);else if(/\d/.test(raw))c1.push('pomijam „'+raw.trim()+'”, to inny miesiąc')}
  /* bez żadnego słowa: same dni to wolne, a dni pomieszane z godzinami to dostępność */
  const df=def||(Q.some(q=>q[1].some(t=>t.k==='H'))?'F':'W');
  for(const[raw,T,o]of Q){
    const C=[];let c,sep=',',last='';const nw=q=>{c={d:[],h:null,p:'',q};C.push(c)};nw(true);
    T.forEach((t,i)=>{const nx=T.slice(i+1).find(y=>y.k!==','&&y.k!=='&');if(t.k===','||t.k==='&'){sep=t.k;return}
      /* „rano do 12”: pora z godziną obok jest jasna */if(t.k==='Q'&&(nx?.k==='H'||last==='H'))return;
      if(t.k==='K'){if(c.d.length||c.p||c.h||c.r)nw(true);c.k=true;last='K';sep=' ';return}
      if(t.k==='|'){if(nx?.k!=='H'&&(c.d.length||c.p||c.h||c.r))nw(true);return}
      if('DABT'.includes(t.k)){if(c.k||c.d.length&&(c.h&&!c.hf||c.post||t.k==='T'&&last!=='T'&&c.d.some(y=>y.k==='T')))nw(false);c.d.push({...t,s:c.d.length?sep:','})}
      else if(t.k==='H'){/* dwa odcinki jednego dnia: „10-14 i 18-22”, „do 12 i od 18” */if(c.h&&last==='H'&&(sep==='&'||sep===',')&&c.h.length<3&&c.h[1]!=null&&t.v[0]!=null&&t.v[0]>=c.h[1]){c.h=[...c.h,...t.v];return}if(c.h&&sep==='&'&&last==='H')return;if(c.h&&c.h[1]==null&&t.v[0]==null)c.h=[c.h[0],t.v[1]];else{if(c.h)nw(false);c.h=t.v;c.hf=!c.d.length;c.inv=last==='X'||last==='W'}}
      else if('UWXFG'.includes(t.k)){const k=t.k==='G'?'F':t.k;if(t.k==='G')c.g=true;if(c.p&&c.p!==k&&(c.d.length||c.h))nw(false);c.p=k;if(c.d.length)c.post=true}
      else if(t.k==='R'){if(c.d.length||c.h)nw(false);c.r=true}
      else if(t.k==='E'){const k=c.p||hdr||pol;nw(false);c.p=neg(k)?'F':'W'}
      else if(t.k==='Z'){if(c.d.length&&!c.p)c.p='F';nw(false);c.p='W';chg=true}
      else if(t.k==='w')hdr='F',few=false;else if(t.k==='N')c.n=true;else if(t.k==='O'){few=false;if(!/pro(?:sz|si|śb)|chc|хоч|прошу/i.test(raw))c.o=true}else if(t.k==='C')c.all=true;else if(t.k==='Q')c.qq=true;
      last=t.k;sep=' '});
    /* godzina albo „mogę” bez własnych dni: bierze ostatni dzień sprzed siebie */
    const tight=d=>{let i=d.length-1;while(i>0&&d[i].s==='&')i--;return i};
    for(let i=1;i<C.length;i++){const y=C[i],z=C[i-1];if(!y.d.length&&!y.r&&!y.all&&!y.q&&!y.k&&(y.h||y.p)&&z.d.length)y.d=z.d.splice(tight(z.d))}
    for(let i=0;i<C.length;i++){const y=C[i],z=C[i+1],k=y.p||hdr;if(!y.h||y.hf||y.d.length<2||y.post&&!neg(y.p))continue;const same=C.filter(q=>q.h&&String(q.h)===String(y.h)).length>1,tr=z&&!z.q&&z.d.length&&!z.h&&!z.p;if((neg(k)&&!y.inv)||same||tr){const j=tight(y.d);if(j>0){C.splice(i,0,{d:y.d.slice(0,j),h:null,p:y.p,q:y.q});y.d=y.d.slice(j);y.q=false;y.cut=true;i++}}}
    let q0='',got=false;
    for(const y of C){if(y.k){if(!x.includes(raw.trim()))x.push(raw.trim());got=true;continue}const k0=y.p||(y.n?'W':y.o?'F':'')||(y.q?'':q0)||hdr||pol,k=k0||df;if(y.p)q0=y.p;if(y.g&&!y.d.length&&!y.h&&!y.r)full=true;if(y.qq)x.push(raw.trim());
      let D=[];const e=y.d.filter(t=>t.k!=='T'),w=y.d.filter(t=>t.k==='T').flatMap(t=>t.v),wk=()=>A.filter(d=>w.includes(dow(m+'-'+p2(d))));
      if(e.length===1&&e[0].k!=='D'){const v=e[0].v[0];D=(w.length?wk():A).filter(d=>e[0].k==='A'?d>=v:d<=v)}else if(e.length)D=e.flatMap(t=>t.v);else if(w.length)D=wk();else if(y.all)D=A;
      if(y.r){if(y.h)rest=y.h;else if(y.p)rest=neg(y.p)?'W':'F';got=true;continue}
      if(y.h){let h=y.h;if(y.inv||y.p==='X'&&D.length===1||neg(k)&&!y.cut&&h[0]==null&&!y.hf){if(neg(k)&&(y.inv||h[0]==null||y.p==='X')){h=[h[1],h[0]];c1.push('godziny: „'+raw.trim()+'”')}}
        if(!D.length){if(lst.length&&(!y.p||!lp&&y.p==='F')){put('H',lst,h);lst=[];got=true;continue}if(neg(k)){x.push(raw.trim());got=true;continue}D=A;c1.push('„'+raw.trim()+'”: codziennie od tej godziny?')}
        put('H',D,h);if(y.p==='F')pol='F';lst=[];got=true;continue}
      if(!D.length){if(y.p)hdr=pol=y.p==='X'?'W':y.p;continue}
      got=true;if(!k0)gs=true;const v=D.filter((d,i)=>i&&d<D[i-1]);if(e.length>3&&v.length===1&&e.every(t=>t.v.length===1)){const i=D.indexOf(v[0]);if(D[i+1]==null||D[i+1]>D[i-1])c1.push(v[0]+' stoi po '+D[i-1]+', może miał być inny dzień?')}
      put(k==='U'?'U':neg(k)?'W':'F',D);lst=D;lp=y.p;if(y.p){pol=y.p==='X'?'W':y.p;hdr=''}else if(y.n)pol='W'}
    if(!got&&/\d/.test(raw)&&!o.c.length&&!x.includes(raw.trim()))x.push(raw.trim())}
  if(full&&!F0.size&&!Object.keys(H).length&&!chg)put('F',A.filter(d=>!W.has(d)&&!U.has(d)));
  /* ktoś podał dni, w które może: w pozostałe nie może, chyba że osobno podał wolne poza nimi albo to tylko poprawka jednego dnia */
  if(rest==='F')put('F',A.filter(d=>!H[d]&&!W.has(d)&&!U.has(d)));
  const hs=Object.keys(H).length,out=[...N0].some(d=>!F0.has(d));if(Array.isArray(rest)){for(const d of A)if(!F0.has(d)&&!H[d]&&!W.has(d)&&!U.has(d))H[d]=rest}
  const r=rest==='W'||!rest&&!chg&&!out&&(F0.size>3||!few&&F0.size+hs>0)&&F0.size+hs<n,srt=s=>[...s].sort((a,b)=>a-b);return{W:srt(W),U:srt(U),F:srt(F),H,r,x,c:c1,g:gs}}
function dyRead(t,m,fl={}){const ids=L(ui.l).order.filter(p=>L(ui.l).team[p]),all=Object.keys(S.people),M=[];let c=null;
  for(const y of String(t||'').replace(/\r/g,'').split('\n')){const h=DYH.exec(y);if(h){c={s:h[1].trim(),b:h[2]};M.push(c)}else if(c)c.b+='\n'+y;else if(y.trim())M.push({s:'',b:y})}
  /* sama wiadomość z imieniem podpisuje to, co było przed nią, a jeśli nic nie było, to co po niej */
  const O={},add1=(p,b)=>{(O[p]??=[]).push(b)},lab=x=>!/\d/.test(x.b)&&(x.b.match(/[\p{L}'’]+/gu)||[]).length<=3?dyWho(x.b,ids,all):'';let pend=[],nx='',labs=false;
  for(const x of M){if(!x.b.trim())continue;const p=lab(x);if(p){labs=true;if(pend.length){for(const y of pend)add1(p,y.b);pend=[]}else nx=p;continue}
    const f=(x.b.match(/^[^\d\n]*/)||[''])[0],w=dyNm(f)[0]||'',own=w&&!/(?:^|\s)(?:z|ze|с|со|з)\s*$/i.test(f.slice(0,f.indexOf(w)))?dyWho(w,ids,all):'';if(own){nx=x.s||/\d/.test(x.b)?'':own;add1(own,x.b.replace(w,' '));continue}
    if(nx)add1(nx,x.b);else pend.push(x)}
  const q=[];for(const x of pend){const p=!labs&&x.s?dyWho(x.s,ids,all):'';if(p)add1(p,x.b);else if(/\d/.test(x.b))q.push(x.b.trim())}
  return{L:Object.entries(O).map(([p,b])=>dyLim({p,...dyBody(b.join('\n'),m,fl[p])})).filter(dyAny),q}}
/* „max 120 h”, „nie więcej niż 3 zmiany pod rząd”: to rozumie czytnik zasad */
function dyLim(x){x.z=[];x.x=x.x.filter(t=>{const R=rzParse(nm(x.p)+' '+t),ok=R.length&&R.every(r=>r.acts.length&&!r.err&&!r.skip?.length&&r.acts.every(a=>a.p===x.p&&(a.k==='hrs'||a.k==='lim')));if(ok)x.z.push(...R.flatMap(r=>r.acts));return!ok});return x}
const dyAny=x=>x.z.length||x.W.length||x.U.length||x.F.length||Object.keys(x.H).length||x.x.length||x.c.length;
/* kto to: najpierw dokładne imię, potem imię w innym przypadku, na końcu zdrobnienie albo literówka; najpierw ludzie z tego grafiku */
const dyNm=b=>(b.match(/[\p{L}'’]+/gu)||[]).filter(x=>{const z=zk(x);return z.length>1&&!STOPN.has(z)&&!MONN.some(r=>r.test(z))&&!Object.values(DYK).some(r=>(r.lastIndex=0,r.test(' '+z)))});
function dyWho(b,ids,all){const w=dyNm(b),nn=p=>[...nm(p).split(/\s+/),...(P(p).al||[])].map(nk);
  for(const x of w.slice(0,3)){const t=nk(x);for(const f of[p=>nn(p).includes(t),p=>nn(p).some(y=>y.length>1&&formN(t,y)<9)])for(const g of[ids,all]){const o=g.filter(f);if(o.length===1)return o[0]}for(const g of[ids,all]){const o=whoN(x,g);if(o.length===1)return o[0]}}return''}
const dyRng=a=>{const o=[];for(let i=0;i<a.length;i++){let j=i;while(a[j+1]===a[j]+1)j++;o.push(j-i>1?a[i]+'–'+a[j]:a.slice(i,j+1).join(', '));i=j}return o.join(', ')};
/* jak program zrozumiał, zwykłym zdaniem */
function dyTxt(x){const o=[],g={};for(const d of Object.keys(x.H).map(Number).sort((a,b)=>a-b))(g[winT(x.H[d])]??=[]).push(d);if(x.F.length)o.push('może: '+dyRng(x.F));for(const k in g)o.push('tylko '+k+': '+dyRng(g[k]));if(x.U.length)o.push('urlop: '+dyRng(x.U));if(x.W.length)o.push('wolne: '+dyRng(x.W));return o.join('; ')}
/* „może” kasuje dawne wolne i godziny na ten dzień; „w pozostałe dni nie może” nie rusza dni już wpisanych jako urlop */
function dySave(R,m){let n=0;for(const x of R.L){for(const a of x.z||[])rzOne(a);if(x.W.length||x.U.length||x.F.length||Object.keys(x.H).length)(M(m).gv??={})[x.p]=1;const D=d=>m+'-'+p2(d),set=new Set([...x.W,...x.U,...x.F,...Object.keys(x.H).map(Number)]);for(const d of x.W){setOff(D(d),x.p,'W');n++}for(const d of x.U){setOff(D(d),x.p,'U');n++}for(const d in x.H){setWin(D(d),x.p,x.H[d]);n++}for(const d of x.F){if(off(D(d),x.p))setOff(D(d),x.p,'');putWin(D(d),x.p,null);n++}
  if(x.r)for(const y of inM(m)){const d=+y.slice(8);if(!set.has(d)&&!'WU'.includes(off(y,x.p)||'-')){setOff(y,x.p,'W');n++}}}return n}
/* zmiany w grafiku, które po wpisaniu dostępności już nie pasują */
const dyBad=(m,P1)=>{const o=[];for(const d of inM(m))for(const l of locA())for(const[p,s]of Object.entries(sh(d,l)))if((!P1||P1.includes(p))&&badK(d,l,p,s))o.push({d,l,p});return o};
