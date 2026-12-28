
/* ---------- notatka szefa: tekst pisany na szybko, kilka rzeczy w jednym zdaniu, bez przecinków ----------
   Najpierw wyjmuję z niego gotowe fakty (godziny w miesiącu, weekendy, stanowiska w tygodniu i w weekend, śniadania, dzień przed świętem),
   a to, co zostanie, czyta zwykłe czytanie zdań (21b). Nazwa grafiku w osobnej linii przełącza miejsce. Weekend = sobota, niedziela i święta; piątek ma osobną obsadę. */
const inL=(l,f)=>{const o=ui.l;if(l&&S.locs[l])ui.l=l;try{return f()}finally{ui.l=o}};
const WEW='(?:weekend\\S*|week(?:i|u|ie|ow|y)?|wekend\\S*|likend\\S*|викенд\\S*|уикенд\\S*|вікенд\\S*)',WEX='(?:(?:w|we|na|в|во|на|у) )?(?:kazdy )?'+WEW+'|(?:в|на|у|по) (?:выходны(?:е|х|м)|вихідні|вихідних)',
  WDX='(?:w|we) (?:tygodniu|ciagu tygodnia)|(?:w )?dni (?:powszednie|robocze)|(?:в|на|по|у) (?:неделе|будни|будням|буднях|будние(?: дни)?|рабочие(?: дни)?|будні|тижні)|среди недели',
  BRX='(?:sniadani\\S*|завтрак\\S*|сніданк\\S*)',rxOf=k=>RZS[k].replace(/\*/g,'\\S*');
/* słowa stanowisk i poziomów: przy kilku trafieniach wygrywa najdłuższe */
const NLX=[['all','(?:wszystkie|wszystkich|kazde|все|всех|всі|любое) (?:stanowisk\\S*|stacj\\S*|miejsc\\S*|станци\\S*|позици\\S*|места|місця|позиції|станції)|wszystko|wszedzie|везде|універсал\\S*|универсал\\S*|uniwersaln\\S*'],
  ['le','(?:przyuczeni\\S*|przyucza\\S*|uczy sie|ucza sie|nauka|szkoleni\\S*|szkoli sie|(?:w trakcie )?nauki|обучени\\S*|обучается|учится|учим|стаж\\S*|навчанн\\S*|вчиться)(?: (?:do|na|przy|на|от|до|к|в))?'],
  ['ex',rxOf('EXC')],['no','nie (?:moze|umie|zna|na|do)|bez|не (?:может|умеет|знает|на)|без|не вміє'],['on','tylko|wylacznie|только|лишь|тільки|лише'],
  ['mn','(?:(?:kucharz\\S*|szef\\S*|повар\\S*) )?(?:glown\\S*|основн\\S*|главн\\S*|головн\\S*)|glownie|przede wszystkim|stale|в основном|переважно'],
  ['cn','moze(?: tez| takze)?|umie|zna|potrafi|takze|tez|может|умеет|знает|тоже|также|може|вміє'],
  ['xt','(?:jako|как|як|в качестве)(?: ta)? (?:\\d|czwart\\S*|piat\\S*|trzeci\\S*|dodatkow\\S*|четверт\\S*|дополнительн\\S*|додатков\\S*|лишн\\S*)(?: (?:osob\\S*|kucharz\\S*|человек\\S*|повар\\S*|людин\\S*))?|четвертым|четвертои|dodatkowo'],
  ['we',WEX],['wd',WDX],['p','@'],['s','#'],['i','i|oraz|и|та|і'],['c',',|;|a|ale|а|но|але|-|natomiast'],
  ['f','·|na razie|na|do|przy|w|od|stoi|stoja|pracuje|robi|работает|стоит|пока|teraz|on|ma|kucharz\\S*|повар\\S*|stanowisk\\S*|на|в|у|za|zawsze|jest|bedzie']].map(([k,r])=>[k,new RegExp('(?:'+r+')(?= |$)','y')]);
/* te same słowniki bez „g”: wzór z „g” pamięta miejsce ostatniego trafienia */
const RZ1=Object.fromEntries(Object.entries(RZD).map(([k,r])=>[k,new RegExp(r.source)])),DICZ=new Map,rzDic=z=>{let v=DICZ.get(z);if(v===undefined){v=Object.values(RZ1).some(r=>r.exec(z)?.[0].length===z.length);DICZ.set(z,v)}return v};
const rzWord=t=>t.n==null&&!t.dm&&!t.sl&&/^\p{L}/u.test(t.r)&&!STOPN.has(t.z)&&!rzDic(t.z)&&!DAYN.some(x=>x.test(t.z))&&!MONN.some(x=>x.test(t.z))&&!Object.values(UNIN).some(x=>x.test(t.z))&&!new RegExp('^'+WEW+'$').test(t.z);
/* „śniadania od 8:45, wszyscy do 19–20”: godzina pierwszej zmiany */
/* pierwsze słowo z dużej litery, którego nie znam, a zaraz po nim stanowisko, imię albo liczba: to pewnie nowa osoba */
const rzNew=T=>{const t=T[0],y=T[1];return t&&y&&!t.p&&!t.st&&/^\p{Lu}\p{L}{2,}$/u.test(t.r)&&rzWord(t)&&!/^(dodatkowo|uwaga|prosze|pamietaj|wazne|rowniez|внимание|важно|дополнительно|пожалуиста|увага)$/.test(t.z)&&(y.p||y.st||y.n!=null||/^(i|oraz|и|та|і|,)$/.test(y.z)&&T[2]?.p)?t.r:''};
const rzOpen=T=>{if(T.some(t=>t.p||t.st)||!T.some(t=>new RegExp('^'+BRX+'$').test(t.z)))return null;const H=T.filter(t=>t.n!=null&&(t.hm||t.n>4&&t.n%1===0)&&t.n<=24);if(!H.length||H[0].n>11.5)return null;const e=H.slice(1).map(t=>t.n).filter(n=>n>12);return{h:H[0].n,...(e.length?{e:Math.max(...e)}:{})}};
/* kto jest kim w zdaniu: imię w dowolnej formie albo stanowisko */
function rzMark(T,q,ids,cx){T.forEach((t,k)=>{if(!/^\p{Lu}/u.test(t.r)||t.n!=null||T[k+1]?.n!=null&&zk(t.r) in{max:1,maks:1})return;const n=nk(t.r),w=ids.filter(p=>nm(p).split(/\s+/).some(x=>nk(x).length>1&&formN(n,nk(x))<9));if(w.length===1)t.p=w[0]});
  for(const t of T){if(t.p||!rzWord(t))continue;const w=whoN(t.r,ids),s=statN(t.r,q);if(w.length===1)t.p=w[0];else if(s)t.st=s;else if(w.length>1&&cx)cx.amb={r:t.r,w}}
  /* „5-go”, a na początku zdania także „19 i 26 Ala…”: dni pokazywanego miesiąca */
  const Y=+ui.m.slice(0,4),M1=+ui.m.slice(5),dat=t=>{t.dm=[t.n,M1,Y];delete t.n},bare=t=>t&&t.n!=null&&!t.hm&&t.n%1===0&&t.n>0&&t.n<32;
  T.forEach((t,k)=>{if(t.ord&&bare(t)&&!MONN.some(x=>x.test(T[k+1]?.z||'')))dat(t)});
  if(bare(T[0])){let k=0;while(/^(,|i|oraz|и|та|і)$/.test(T[k+1]?.z||'')&&bare(T[k+2]))k+=2;if(T[k+1]?.p)for(let j=0;j<=k;j+=2)dat(T[j])}
  return T}
function rzNote(T,cx){const{q}=cx,A=[],I=[],W=[];let J,off,m;
  const re=()=>{let p=0;off=[];J=T.map(t=>{const s=t.u?'·':t.p?'@':t.st?'#':t.n!=null?(t.hm?'~':'')+Math.round(t.n*100)/100:t.dm?'%':t.z;off.push(p);p+=s.length+1;return s}).join(' ')},end=()=>{T.forEach(t=>t.u=1);return{A,I,W}},has=r=>new RegExp('(?:^| )(?:'+r+')(?= |$)').test(J);
  const f=(src,fn)=>{re();const r=new RegExp('(^| )('+src+')(?= |$)','g');let m,z=0;while((m=r.exec(J))&&z++<60){const a=m.index+m[1].length,K=T.map((_,k)=>k).filter(k=>off[k]>=a&&off[k]<a+m[2].length);if(!K.length||fn(m.slice(3),K)===false){r.lastIndex=m.index+1;continue}K.forEach(k=>T[k].u=1);re();r.lastIndex=0}};
  /* ludzie, o których mowa: najbliższa grupa imion przed tym miejscem, inaczej po nim, inaczej z poprzedniego zdania */
  const AND=/^(,|i|oraz|и|та|і)$/,who=k=>{let b=k-1;while(b>=0&&(!T[b].p||T[b].u))b--;if(b<0){b=k;while(b<T.length&&(!T[b].p||T[b].u))b++;if(b>=T.length)return cx.sub?.p||[];const o=[T[b].p];while(T[b+1]?.p||AND.test(T[b+1]?.z||'')&&T[b+2]?.p){b+=T[b+1].p?1:2;o.push(T[b].p)}cx.sub={p:o,s:[]};return o}
    const o=[T[b].p];while(b>0&&(T[b-1].p&&!T[b-1].u||b>1&&AND.test(T[b-1].z)&&T[b-2].p&&!T[b-2].u)){b-=T[b-1].p?1:2;o.unshift(T[b].p)}cx.sub={p:[...new Set(o)],s:[]};return cx.sub.p};
  re();
  /* dzień tygodnia nie pasuje do daty */
  T.forEach((t,k)=>{const j=t.dm?-1:DAYN.findIndex(x=>x.test(t.z)),d=T[k+1]?.dm;if(j<0||j>6||!d)return;const s=rzIso(...d);if(s&&dow(s)!==j)W.push(dm(s)+' to '+DF[dow(s)].toLowerCase()+', nie '+DF[j].toLowerCase()+'.')});
  /* całe zdanie o jednej rzeczy */
  if(!T.some(t=>t.p)&&(m=/(?:^| )(\d{1,2})(?: (?:-|do|до) (\d{1,2}))? (?:godz\S*|h|час\S*|ч|годин\S*)(?= |$)/.exec(J))&&has('ok|okej|okei|oki|okay|dobrze|moze byc|w porzadku|nie szkodzi|roznic\\S*|toleran\\S*|odchyl\\S*|wahani\\S*|ок|океи|нормально|не страшно|разниц\\S*|допуск\\S*|отклонени\\S*|різниц\\S*')){const v=Math.max(+m[1],+(m[2]||0));if(v>0&&v<=40){A.push({k:'set',f:'ht',v});return end()}}
  if(!T.some(t=>t.p)&&has('nastepn\\S* dzien|nastepnego dnia|na drugi dzien|dzien wczesniej|dzien przed(?: \\S+)?|przed (?:\\S+ )?(?:swiet\\S*|wolnym|swiatecznym)|przeddzien|следующ\\S* день|накануне|перед (?:\\S+ )?(?:праздник\\S*|выходным)|напередодні|перед (?:\\S+ )?(?:святом|вихідним)')&&has('woln\\S*|swiet\\S*|swiat\\S*|выходн\\S*|праздн\\S*|свят\\S*|вихідн\\S*')){const h=[...J.matchAll(/(?:^| )(?:na|o|od|в|на|с|к|о|з) (?:godz\S* |час\S* )?~?(\d+(?:\.\d+)?)(?= |$)/g)].map(x=>+x[1]).filter(h=>h>5&&h<24).pop();if(h){A.push({k:'eve',h});return end()}}
  {const o=rzOpen(T);if(o){A.push({k:'open',...o});return end()}}
  if(T.some(t=>t.p)&&!T.some(t=>t.n!=null||t.dm)&&has('odjac|zabrac|zabierac|wziac|odebrac|przeniesc|забрать|забирать|отнять|снять|взять|відняти|забрати')&&has('zmian\\S*|godzin\\S*|смен\\S*|час\\S*|змін\\S*|годин\\S*')){for(const p of new Set(T.filter(t=>t.p).map(t=>t.p)))A.push({k:'bz',p,v:'o'});return end()}
  /* „tak jak Olek”: te same stanowiska */
  f('(?:(?:tak|так) )?(?:(?:samo|же) )?(?:jak|как|як)(?: i| и)? @',(g,K)=>{const r=T[K[K.length-1]].p,p=who(K[0]).filter(x=>x!==r);if(!p.length)return false;for(const x of p)A.push({k:'cp',p:x,f:r})});
  /* godziny w miesiącu: 180-200, 200+, około 200, do 160 h */
  if(T.some(t=>t.n>=60&&!t.hm))f('(?:ilosc|liczba|suma|norma|количество|число|кількість)(?: (?:godz\\S*|час\\S*|годин\\S*))?|godziny|часы',()=>{});
  f('(?:(od|do|ok|okolo|min|minimum|co najmniej|przynajmniej|max|maks|maksymalnie|maksimum|najwyzej|nie wiecej(?: niz)?|nie mniej(?: niz)?|от|до|около|примерно|минимум|не меньше|не менее|максимум|не больше|не более|від|близько|не менше|не більше) )?(\\d{2,3})(?: (?:-|do|до) (\\d{2,3}))?( \\+)?(?: (?:godz\\S*|h|час\\S*|ч|годин\\S*))?(?: (?:w miesiacu|miesiecznie|na miesiac|w mies|в месяц|за месяц|на месяц|на місяць))?',(g,K)=>{const a=+g[1],b=g[2]!=null?+g[2]:null,w=g[0]||'',hi=Math.max(a,b||0);if(hi<60||hi>400||b!=null&&b<a||/^(tygodniowo|неделю|тиждень)$/.test(T[K[K.length-1]+1]?.z||''))return false;cx.pred=true;const p=who(K[0]);if(!p.length)return false;const r=b!=null?{ml:a,...(g[3]?{}:{mh:b})}:g[3]||/^(od|min|co naj|przyn|nie mn|от|мин|не ме|від)/.test(w)?{ml:a}:/^(ok|около|прим|близ)/.test(w)?{ml:a-10,mh:a+10}:{mh:a};for(const x of p)A.push({k:'hrs',p:x,...r})});
  /* wolne weekendy i „reszta w pracy” */
  f('(?:(?:co najmniej|przynajmniej|minimum|min|хотя бы|минимум) )?(\\d|один|одни)(?: (woln\\S*|свободн\\S*|выходн\\S*|вільн\\S*|вихідн\\S*))? (?:'+WEW+'|выходны(?:е|х))(?: (woln\\S*|свободн\\S*|вільн\\S*))?(?: (?:w miesiacu|в месяц|на місяць))?((?:(?: ,| i| a| ale| и| а| та| но)* (?:reszt\\S*|pozostal\\S*|остальн\\S*|решт\\S*)(?: '+WEW+'| выходные)?(?: (?:w|в))? (?:pracy|robocie|pracuj\\S*|robocz\\S*|pracujac\\S*|работ\\S*|рабоч\\S*|працю\\S*)))?',(g,K)=>{if(!g[1]&&!g[2])return false;const p=who(K[0]),v=Math.min(5,+g[0]||1);if(!p.length)return false;for(const x of p){A.push({k:'lim',p:x,f:'we',v});if(g[3])A.push({k:'lim',p:x,f:'wx',v:1})}});
  /* zawsze na śniadaniach */
  if(!T.some(t=>t.n!=null&&!t.u&&(t.hm||t.n>4)))f('(?:(?:na|w|przy|на|в|у) )?(?:(wszystk\\S*|kazd\\S*|всех|все|каждом|всіх) )?'+BRX+'(?: (wszystk\\S*|zawsze|codziennie|всех|всегда|завжди))?',(g,K)=>{if(!g[0]&&!g[1]||has('albo|lub|или|либо|або|чи|ktos|кто-то|хтось'))return false;const p=who(K[0]);if(!p.length||new Set(T.filter(t=>t.p).map(t=>t.p)).size>p.length)return false;const h=cx.open!=null?[cx.open]:[...new Set(q.tpl.filter(t=>t.length).map(t=>Math.min(...t.map(s=>s.h))))].sort((a,b)=>a-b);A.push({k:'ru',r:{t:'any',n:1,p,w:'beg',soft:1}},{k:'ru',r:{t:'hr',p,h,soft:1,w:''}})});
  f('(?:wedlug|wg|zgodnie z|zaleznie od|в зависимости от|по|согласно|згідно з) (?:dyspo\\S*|dostepnosc\\S*|dostepnosci|диспо\\S*|доступност\\S*|возможност\\S*)',(g,K)=>{const p=who(K[0]);if(!p.length)return false;for(const x of p)A.push({k:'bz',p:x,v:'d'})});
  f('(?:moze|может|може) (?:poczekac|zaczekac|czekac|zaczac pozniej|подождать|почекати)(?: (?:do|od|до|с|з))?(?: (?:%|\\d+))?(?:(?: ,)?(?: ale| но| але)? (?:nie musi|не обязан\\S*|не обязательно|не должен|не мусить))?',(g,K)=>{const p=who(K[0]);I.push((p.map(nm).join(', ')||'Ta osoba')+' może zacząć później. Nic tu nie zmieniam: pierwszy dzień pracy ustawisz w zakładce Zespół.')});
  rzStn(T,cx,A,re,()=>J,who);return{A,I,W}}
/* „Ala pizza, w weekend palniki w razie potrzeby”, „Olek palniki w tygodniu, w weekend jako 4 osoba”, „Ewa przyuczenie do pizzy” */
function rzStn(T,cx,A,re,J,who){re();const j=J(),X=[];let c=0;const bad=['NEV','TOG','EVERY','ANYOF','CLO','OPN','OFF','VAC','REQ','ROW','SWAP','ELSE','BUT','ARR','LEA'];
  if(!T.some(t=>t.st&&!t.u)&&!/(?:^| )(?:stanowisk\S*|везде|wszedzie|универсал\S*|uniwersaln\S*|(?:jako|как) (?:\d|czwart|dodatk|четверт|дополн))/.test(j))return;
  while(c<j.length){let b=null;for(const[k,r]of NLX){r.lastIndex=c;const m=r.exec(j);if(m&&(!b||m[0].length>b.n))b={k,n:m[0].length,a:c}}if(!b)return;X.push(b);c+=b.n+1}
  const K=new Set(X.map(x=>x.k));if(!K.has('we')&&!K.has('wd')&&!K.has('le')&&!K.has('all')&&!K.has('xt')&&!A.length&&!(X.filter(x=>x.k==='s').length>1&&['ex','cn','mn','no'].some(k=>K.has(k)))&&!/p+x*s+x*p+x*s/.test(X.filter(x=>!'fic'.includes(x.k)).map(x=>x.k.length>1?'x':x.k).join('')))return;
  if(bad.some(k=>RZ1[k].test(j)))return;
  const tk=x=>{let p=0;for(let i=0;i<T.length;i++){const n=(T[i].u?1:T[i].p||T[i].st?1:T[i].n!=null?String((T[i].hm?'~':'')+Math.round(T[i].n*100)/100).length:T[i].dm?1:T[i].z.length);if(p===x.a)return T[i];p+=n+1}return null};
  let P=T.some(t=>t.p&&!t.u)?[]:cx.sub?.p||[],D='',V=null,run=[],pv='',lk=false;const out=[],cln=x=>x&&!'fic'.includes(x.k);
  for(let i=0;i<X.length;i++){const x=X[i],nx=X.slice(i+1).find(cln);
    if(x.k==='p'){const p=tk(x).p;if(pv==='p')P=[...new Set([...P,p])];else P=[p];D='';V=null;run=[]}
    else if(x.k==='we'||x.k==='wd'){if(nx&&nx.k!=='we'&&nx.k!=='wd'&&nx.k!=='p'){D=x.k;V=null;run=[]}else{run.forEach(s=>s.d=x.k);D=''}}
    else if(x.k==='s'){const s={s:tk(x).st,p:P,v:V?V.v:null,o:V?.o,d:D,lk};run.push(s);out.push(s)}
    else if(x.k==='all'){out.push({all:1,p:P,v:V?.v??2,d:D});V=null}
    else if(x.k==='ex'){if(pv==='s'){let k=run.length-1;run[k].v=3;while(k>0&&run[k].lk)run[--k].v=3;V=null}else V={v:3}}
    else if(x.k==='le')V={v:4};else if(x.k==='cn')V={v:2};else if(x.k==='mn')V={v:1};else if(x.k==='on')V={v:1,o:1};else if(x.k==='no')V={v:0};
    else if(x.k==='xt'){const o={x:1,p:P,d:D};if(!D&&nx&&(nx.k==='we'||nx.k==='wd')){o.d=nx.k;nx.k='f'}out.push(o)}
    else if(x.k==='c')V=null;
    lk=x.k==='i'&&pv==='s';if(cln(x))pv=x.k}
  if(!out.length||out.some(s=>!s.p.length||s.x&&s.d==='wd'))return;
  for(const s of out)for(const p of s.p){const we=s.d==='we'?{we:1}:s.d==='wd'?{wd:1}:{};if(s.all)A.push({k:'sa',p,v:s.v,...we});else if(s.x)A.push({k:'xw',p,...(s.d==='we'?{}:{al:1})});else A.push({k:'sk',p,s:s.s,v:s.v??1,only:s.o&&!s.d?1:0,...we})}
  cx.sub={p:out[out.length-1].p,s:[]};T.forEach(t=>{if(!t.p)t.u=1})}
/* jedno zdanie: najpierw fakty z notatki, reszta zwykłym czytaniem */
function rzSent(src,l,sub,op){src=src.replace(/(\d{2,3})\s*\/\s*(\d{2,3})(?!\d)/g,(m,a,b)=>+a>=60&&+b>=60?a+'-'+b:m);const q=L(l),ids=q.order.filter(p=>q.team[p]),cx={q,l,ids,sub:sub||null,open:op,amb:null,pred:false},T=rzMark(rzTok(src),q,ids,cx),nw=rzNew(T);if(nw)return rzWho({src,acts:[],err:'',skip:[],sub:cx.sub},nw,ids);const n=rzNote(T,cx);
  if(!n.A.length&&!n.I.length){const r=rzLine(src,l,sub,T.map(t=>{delete t.u;delete t.st;return t}));if(n.W.length)r.w=n.W;return r}
  const left=T.filter(t=>!t.u),R={src,acts:n.A,err:'',skip:[],sub:cx.sub,w:n.W,i:n.I};if(cx.amb){R.err='„'+cx.amb.r+'” to '+cx.amb.w.map(nm).join(' czy ')+'? Napisz pełne imię.';R.acts=[];return R}
  const un=left.find(t=>!t.p&&!t.st&&/^\p{Lu}\p{L}{2,}$/u.test(t.r)&&rzWord(t));if(un)return rzWho(R,un.r,ids);
  const mean=left.filter(t=>!t.p&&!/^[,;+-]$/.test(t.z)&&!STOPN.has(t.z));if(!mean.length){R.acts=rzJoin(R.acts);return R}
  const r=rzLine(src,l,cx.sub,left.map(t=>{delete t.st;return t}));if(r.who)return{...R,...r,acts:[]};R.acts=rzJoin([...R.acts,...r.acts]);R.skip=r.acts.length?r.skip:mean.filter(t=>t.n!=null||rzWord(t)).map(t=>t.r);return R}
/* nieznane imię: ktoś z innego zespołu albo pytanie „kto to?” */
function rzWho(R,raw,ids){const o=whoN(raw,Object.keys(S.people).filter(p=>!ids.includes(p)&&locN().some(k=>L(k).team[p])));if(o.length===1)R.err=nm(o[0])+' jest w innym zespole: '+L(locN().find(k=>L(k).team[o[0]])).n+'.';else{R.who=raw;R.err='Nie znam osoby „'+raw+'”.'}R.acts=[];return R}

/* nazwa grafiku w osobnej linii */
function rzLoc(x){const w=String(x).replace(/[\s:.,–—-]+$/,'').split(/[^\p{L}\d]+/u).filter(z=>z&&!STOPN.has(zk(z))).map(nk).filter(z=>z.length>1);if(!w.length||w.length>4)return'';let b='',s=0;for(const k of locN()){const n=L(k).n.split(/[^\p{L}\d]+/u).map(nk).filter(z=>z.length>1);if(!w.every(t=>n.some(z=>t===z||z.length>3&&t.length>2&&t.startsWith(z.slice(0,-1))&&t.length<=z.length+2)))continue;const c=100-n.length*2+(k===ui.l?1:0)+((L(k).kind||'')===(L().kind||'')?3:0);if(c>s){s=c;b=k}}return b}
/* gdzie pracują ludzie z tekstu: bez nagłówka wybieram grafik, w którym jest ich najwięcej */
const rzCnt=(x,k)=>{const q=L(k),ids=q.order.filter(p=>q.team[p]);return new Set(rzMark(rzTok(x),q,ids).filter(t=>t.p).map(t=>t.p)).size},rzWhere=(x,l)=>{let b=l,s=rzCnt(x,l);for(const k of locN()){const n=k===l?0:rzCnt(x,k);if(n>s){s=n;b=k}}return b};
function rzParse(txt,l=ui.l){const B=[{l:'',x:[]}],add1=(k,x)=>{if(k)B.push({l:k,x:[]});if(x)B[B.length-1].x.push(x)};
  for(const x of String(txt||'').split('\n').map(x=>x.trim().replace(/^[-–•*\d]+[.)]\s+|^[-–•*]\s*/,'')).filter(Boolean).slice(0,80)){const h=rzLoc(x),m=h?null:/^([^:]{3,30}):\s*(\S.*)$/.exec(x),g=m&&rzLoc(m[1]);if(h)add1(h);else if(g)add1(g,m[2]);else add1('',x)}
  const G=B.flatMap(b=>{const k=b.l||(locN().length>1&&b.x.length?rzWhere(b.x.join('\n'),l):l);return b.x.map(x=>({x,l:b.l||locN().length<2?k:rzWhere(x,k)}))}),op={};for(const g of G)for(const y of g.x.split(/[.;]\s+(?=\p{Lu})/u)){const q=L(g.l),o=rzOpen(rzMark(rzTok(y),q,q.order.filter(p=>q.team[p])));if(o)op[g.l]=o.h}
  const R=G.flatMap(({x,l:k})=>{let s=null;/* kilka zdań w jednej linii: osoba przechodzi do następnego */return x.split(/[.;]\s+(?=\p{Lu})/u).filter(y=>/[\p{L}\d]/u.test(y)).map(y=>inL(k,()=>{const r=rzSent(y,k,s,op[k]);s=r.sub;r.l=k;r.acts.forEach(a=>a.l=k);return r}))});
  /* stanowiska wpisane, ale nikt nie jest na nich wymagany: bez tego automat by ich nie pilnował */
  for(const k of new Set(R.map(r=>r.l))){const q=L(k);if(needAny(q).length)continue;const s=new Set;for(const r of R)if(r.l===k)for(const a of r.acts){if(a.k==='sk'&&a.v>0&&a.v<4)s.add(a.s);if(a.k==='sa')q.st.forEach(z=>s.add(z.k))}if(s.size)R.push({src:'',acts:[{k:'need',s:q.st.map(z=>z.k).filter(z=>s.has(z)),l:k}],err:'',skip:[],l:k})}
  return R}
