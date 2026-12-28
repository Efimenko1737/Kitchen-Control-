
/* ---------- zasady wpisane zwykłym zdaniem, po polsku, po rosyjsku i częściowo po ukraińsku ----------
   Zwykły kod: słownik słów i kilka wzorów, bez sieci neuronowych. Jedna linia = jedna zasada (albo kilka po przecinku).
   rzParse zwraca dla każdej linii: acts = co zrobić, err = czego nie rozumie, who = nieznane imię, skip = pominięte słowa. Nic nie zgaduje po cichu: przed zapisem widać, jak program zrozumiał. */
const zk=s=>String(s??'').toLowerCase().replace(/ё/g,'е').replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const CYR=Object.fromEntries('а:a б:b в:w г:g ґ:g д:d е:e є:e ж:z з:z и:i і:i к:k л:l м:m н:n о:o п:p р:r с:s т:t у:u ф:f х:h ц:c ч:c ш:s щ:s ъ: ы:i ь: э:e ю:iu я:ia'.split(' ').map(x=>x.split(':')));
/* zapis „ze słuchu”: to samo imię po polsku, rosyjsku i w innej pisowni wychodzi tak samo */
const nk=s=>zk(s).replace(/[а-яіґє]/g,c=>CYR[c]??c).replace(/sz|sh/g,'s').replace(/cz/g,'c').replace(/rz|zh/g,'z').replace(/ch|kh/g,'h').replace(/ph/g,'f').replace(/[yj]/g,'i').replace(/v/g,'w').replace(/x/g,'ks').replace(/q/g,'k').replace(/eu/g,'ew').replace(/[^a-z]/g,'').replace(/(.)\1+/g,'$1');
/* zdrobnienia i odpowiedniki imion */
const VARN='ewgenius ewgeni ewgen zenia gienek genia zeka;switlana swetlana sweta switla;aleksander aleksandr oleksandr sasa sania olek alek;aleksandra oleksandra sasa ola;aleksei oleksi olesii alosa losa;daniel danil danilo dania;mateus matwei matwi matfei;wladislaw wlad wladik;wolodimir wladimir wowa wolodia wlodek;iwan ian wania ianek;piotr petro petr petia piotrek;pawel pawlo pasa;mihal mihailo mihail misa;mikola nikolai kola mikolai;dmitro dmitri dima mitia;sergi sergei serhi serioza;andrei andri andrzei andriusa;iuri iura ieri;katerina ekaterina katarzina katazina katia kasia kaska;ana ania hana andzia;iulia iula iulka;olga olha olia;tetiana tatiana tania;irina ira irinka;olena elena helena lena;natalia natasa natalka;wiktoria wika;wiktor witia;anastasia anastazia nastia;maria masa marisia;iakub kuba;tomas tomek;ksistof kzistof kzisiek kzisek ksisiek;bartos bartlomiei bartek;woicieh woitek;maciei maciek;stanislaw stas stasek;gzegoz gzesiek grigori grisa;zofia zosia sofia sonia;magdalena magda;malgozata gosia margarita rita;agnieska aga;barbara basia;ioana asia zoana;roman roma;bogdan bohdan;oleg oleh;igor ihor;denis deniska;maksim maks;witali witalik;iaroslaw iarek slawa;wiaceslaw slawa;konstantin kostia;lidia lida;ludmila luda;galina hala halina;ewelina ewela;dawid david;rafal raf;lukas luka;zbignew zbiniew zbisek;artem tioma artiom;artur arturek;karolina karola;monika monia;weronika nika;sebastian seba;robert robi;patrik patrick'.split(';').map(g=>g.split(' '));
const stemN=n=>[n,...(/[aeiou]$/.test(n)&&n.length>2?[n.slice(0,-1)]:[]),...(/ia$/.test(n)&&n.length>3?[n.slice(0,-2)]:[]),...(/e[kcl]$/.test(n)&&n.length>3?[n.slice(0,-2)+n.slice(-1)]:[])],ENDN=/^(?:|a|u|i|e|o|om|em|ie|iem|ei|oi|ai|owi|am|ami|iu|ia|ii|ow|im|iego|iemu|ego|emu|iei|ieiu|iom)$/;
const formN=(t,n)=>t===n?0:stemN(n).some((s,i)=>s.length>1&&t.startsWith(s)&&(i===0||t.length>s.length)&&ENDN.test(t.slice(s.length)))?1:9;
const levN=(a,b)=>{let p=Array.from({length:b.length+1},(_,j)=>j);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]};
/* kto to jest: najpierw własne aliasy, potem imię w dowolnym przypadku, zdrobnienie, na końcu literówka */
function whoN(raw,ids){const t=nk(raw);if(t.length<2)return[];let b=9,o=[];for(const p of ids){let s=9;if((P(p).al||[]).some(x=>nk(x)===t))s=0;for(const w of nm(p).split(/\s+/)){const n=nk(w);if(n.length<2)continue;s=Math.min(s,formN(t,n));if(s>1)for(const g of VARN)if(g.some(x=>formN(t,x)<9)&&g.some(x=>x===n||formN(n,x)<9))s=Math.min(s,2);if(s>2&&t.length>4&&n.length>4&&t[0]===n[0]&&levN(t,n)<=(Math.min(t.length,n.length)>7?2:1))s=3}
  if(s<b){b=s;o=[p]}else if(s===b&&s<9)o.push(p)}return o}

/* słowniki: * = dowolna końcówka */
const RXN=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,new RegExp('(^| )(?:'+v.replace(/\*/g,'\\S*')+')(?= |$)','g')]));
const RZS={
 NEG:'nie|nigdy|ani|bez|не|нет|никогда|ні|ніколи|без|никто|nikt|ніхто',NEV:'nigdy|никогда|ніколи|za zadn* skarb*|ни в коем случае',
 ONLY:'tylko|jedynie|wylacznie|только|лишь|исключительно|тільки|лише',
 EXC:'(?:tylko )?(?:w )?ostateczn*|(?:tylko )?(?:w )?wyjatk(?!iem)*(?: przypadk*| sytuacj*)?|awaryjn*|w razie (?:potrzeby|czego|koniecznosci)|rzadko|sporadyczn*|(?:w )?skrajn*(?: przypadk*| sytuacj*)?|(?:jak|gdy|jesli|kiedy) (?:trzeba|nie ma (?:nikogo|kogo|wyjscia)(?: innego)?|brakuje(?: ludzi)?|zabraknie(?: ludzi)?)|(?:только )?(?:в|на) (?:самом |самых |самыи )?краин*(?: случа*)?|в исключен*|исключительн* случа*|(?:в )?экстренн*(?: случа*)?|при необходимости|(?:если|когда) (?:надо|нужно|некому|некого|никого(?: нет)?(?: другого)?|нет (?:никого|других)|не хватает(?: людеи)?)|редко|аварииn*|аварийно|краин* випадк*|винятков*|у винятк*',
 USU:'zwykle|zazwyczaj|przewaznie|najczesciej|glownie|z reguly|raczej|najlepiej|jesli sie da|jak sie da|w miare mozliwosci|w wiekszosci(?: przypadkow)?|normalnie|standardowo|domyslnie|обычно|в основном|чаще(?: всего)?|как правило|в большинстве(?: случаев)?|желательно|лучше|по возможности|если (?:можно|получится|получается|выходит)|нормально|стандартно|зазвичаи|переважно|здебільшого|краще|(?:а )?так|(?:w|в|у) (?:pozostal*|остальн*|інш*) (?:dni|przypadk*|czas*|дни|случа*|время|час)|в остальном|poza tym|inaczej|иначе',
 ALW:'zawsze|musi|musza|ma byc|maja byc|koniecznie|obowiazkowo|bezwzglednie|всегда|долж*|обязательно|обязан*|завжди|має|мають|повин*|обов.язково',
 ARR:'przychodz*|przyjs*|przyjd*|zaczyn*|startuj*|приход*|прииди|приити|придет|придут|начина*|заступа*|выходит на|выходят на|приходить|почина*',
 LEA:'koncz*|skonczy*|wychodz*|schodz*|zwalnia*|заканчива*|кончает|уходит|уходят|уходить|закінчу*',
 CLO:'zamyka*|(?:do|na|przy) (?:samego )?(?:zamknieci*|konca|koniec)|zamkniecie|закрыва*|(?:до|на|при) (?:самого )?(?:закрыти*|конца)|закрытие|закрива*|до (?:закриття|кінця)',
 OPN:'otwiera*|(?:na|od|przy) otwarci*|otwarcie|открыва*|(?:на|с|при) открыти*|открытие|відкрива*|на відкритт*',
 BRK:'(?:na |przy )?sniadani*|(?:na )?ran(?:o|a|ek)|poranna|rann*|(?:на |по )?завтрак*|(?:с )?утр(?:а|ом|о)|утренн*|(?:на )?сніданк*|зранку|ранков*',
 EVE:'(?:na |w )?wieczor*|popoludni*|(?:на )?вечер*|(?:на |у )?вечір*|ввечері',
 TOG:'razem|wspolnie|naraz|jednoczesnie|(?:na|w) (?:jednej|tej samej) zmianie|вместе|одновременно|в (?:одну|однои) смен*|в паре|разом|одночасно|в одну зміну',
 EVERY:'(?:na|w) kazd* zmian*|codziennie|kazdego dnia|kazdy dzien|(?:на|в) каждои смене|кажд* (?:день|смену)|ежедневно|щодня|кожн* (?:день|зміну)|на кожніи зміні',
 ANYOF:'ktos|ktokolwiek|jeden z|jedna z|ktorys|ktoras|кто-то|кто-нибудь|один из|одна из|хоть кто-то|хтось|хто-небудь|один з',
 MAX:'najwyzej|maksymalnie|maks|max|maksimum|maksimal*|nie wiecej(?: niz)?|limit|максимум|макс|максимально|не (?:больше|более|чаще)(?: чем)?|лимит|не більше(?: ніж| як)?|щонаибільше',
 MIN:'co najmniej|przynajmniej|minimum|min|minimalnie|nie mniej(?: niz)?|минимум|не (?:меньше|менее)(?: чем)?|хотя бы|как минимум|щонаименше|не менше(?: ніж)?',
 EARL:'nie wczesniej(?: niz)?|najwczesniej|не раньше(?: чем)?|самое раннее|не раніше(?: ніж)?|dopiero',LATE:'nie pozniej(?: niz)?|najpozniej|не (?:позже|позднее)(?: чем)?|самое позднее|не пізніше(?: ніж)?',
 OFF:'wolne|wolny|wolna|dzien wolny|dni wolne|nieobecn*|chorobow*|choruj*|zwolnieni*|l4|выходнои|отгул*|больничн*|отсутству*|отдыха*|вихіднии|лікарнян*',VAC:'urlop*|wakacj*|отпуск*|відпустк*',
 REQ:'prosi*|prosb*|wolalby|wolalaby|woli|chcialby|chcialaby|chce|проси*|хочет|хотел* бы|желает|хоче|просит',
 CANT:'nie (?:moze|moga|pracuj*|przychodz*|bierze|ma|bedzie|umie|umieja|zna)|не (?:может|могут|работа*|приход*|выходит|будет|умеет|умеют|знает|може|працю*|вміє)|нельзя|нет',
 WORK:'pracuj*|pracowac|moze|moga|dostepn*|bierze|работа*|может|могут|доступ*|выходит|выходят|працю*|може|можуть',CAN:'moze|umie|zna|potrafi|takze|tez|может|умеет|знает|тоже|также|може|вміє|також',MAIN:'glown*|stale|stoi|stoja|на постоян*|основн*|стоит|стоят|головн*',
 GOAL:'cel|celu|ma miec|powinien miec|powinna miec|norma|цель|норма|должен иметь|должна иметь|ма(?:є|е) мати',
 PERW:'(?:w|na) (?:jednym )?tygodni*|tygodniowo|(?:в|за|на) недел*|(?:на|в|за) тижд*|на тиждень|w tyg|/tydz',PERM:'(?:w|na) (?:kazdym )?miesiac*|miesiecznie|w mies|(?:в|за|на) месяц*|(?:на|в|за) місяц*',ROW:'z rzedu|pod rzad|подряд|кряду|підряд|поспіль',PERD:'dziennie|(?:w|na) (?:jeden )?dzien|(?:в|за) день|на день',
 SWAP:'zamien*|zamian*|podmien*|поменя*|замени*|обменя*|меня*(?: местами)?|местами|помінят*|поміняи*',REST:'odpoczyn*|przerw*|отдых*|перерыв*|відпочин*',
 KUCH:'kucharz*|повар*|кухар*',
 ALL:'wszyscy|kazdy(?! (?:po|wt|sr|cz|pi|so|ni|ty|mi|dz))|cala ekipa|caly zespol|nikt|все|каждыи|никто|вся команда|усі|кожен|ніхто|kelnerzy|kelnerki|kelner|официант*|офіціант*|ekipa|zespol',
 BUT:'oprocz|procz|poza|z wyjatkiem|кроме|за исключением|окрім|крім',ELSE:'reszta|pozostali|pozostale|inni|остальные|остальным|решта|інші'},RZD=RXN(RZS);
const NUMN=(()=>{const o={};'jeden jedna jedno jednego jednym один одна одно одного одну:1;dwa dwie dwoch dwoje dwaj dwom два две двух двое двоє дві двох:2;trzy trzech troje три трех трое троє трьох:3;cztery czterech четыре четырех четверо чотири:4;piec pieciu пять пяти:5;szesc szesciu szosta szostej шесть шести шість:6;siedem siedmiu siodma siodmej семь семи сім:7;osiem osmiu osma osmej восемь восьми вісім:8;dziewiec dziewieciu dziewiata dziewiatej девять девяти дев’ять девять:9;dziesiec dziesieciu dziesiata dziesiatej десять десяти:10;jedenascie jedenastu jedenasta jedenastej одиннадцать одиннадцати одинадцять:11;dwanascie dwunastu dwunasta dwunastej двенадцать двенадцати дванадцять:12;trzynascie trzynasta trzynastej тринадцать тринадцати тринадцять:13;czternascie czternasta czternastej четырнадцать четырнадцати чотирнадцять:14;pietnascie pietnasta pietnastej пятнадцать пятнадцати пятнадцять:15;szesnascie szesnasta szesnastej шестнадцать шестнадцати шістнадцять:16;siedemnascie siedemnasta siedemnastej семнадцать семнадцати сімнадцять:17;osiemnascie osiemnasta osiemnastej восемнадцать восемнадцати вісімнадцять:18;dziewietnascie dziewietnasta dziewietnastej девятнадцать девятнадцати:19;dwadziescia dwudziesta dwudziestej двадцать двадцати двадцять:20'.split(';').forEach(g=>{const[a,n]=g.split(':');a.split(' ').forEach(w=>o[zk(w)]=+n)});return o})();
const DAYN=[/^(pn|pon|poniedzial.*|пн|понед.*)$/,/^(wt|wtor.*|вт|вторник.*|вівтор.*)$/,/^(sr|srod.*|ср|сред(а|у|ы|е|ам|ах)|серед(а|у|и|ам|ах))$/,/^(cz|czw|czwart.*|чт|четвер.*)$/,/^(pt|pia|piat.*|пт|пятниц.*|п.ятниц.*)$/,/^(so|sob|sobot.*|сб|суббот.*|субот.*)$/,/^(nd|ndz|niedz.*|вс|воскрес.*|нд|неділ.*)$/,/^(swiet.*|swiat.*|св|праздни.*|свят.*)$/];
const MONN=[/^(styczn.*|январ.*|січ(ен|н).*)$/,/^(lut.*|феврал.*|лют.*)$/,/^(marzec|marca|marcu|март.*|берез.*)$/,/^(kwiet.*|kwiec.*|апрел.*|квіт.*)$/,/^(maj|maja|maju|маи|мая|мае|трав(ен|н).*)$/,/^(czerw(iec|ca|cu)|июн.*|черв(ен|н).*)$/,/^(lip(iec|ca|cu)|июл.*|лип(ен|н).*)$/,/^(sierp.*|август.*|серп(ен|н).*)$/,/^(wrzes.*|wrzesn.*|сентябр.*|верес(ен|н).*)$/,/^(pazdzier.*|октябр.*|жовт(ен|н).*)$/,/^(listopad.*|ноябр.*)$/,/^(grud(zien|nia|niu).*|декабр.*|груд(ен|н).*)$/];
const UNIN={d:/^(dni|dzien|dnia|dniach|дня|днеи|день|дні|днів)$/,z:/^(zmian.*|смен.*|змін.*|razy|раз|раза)$/,h:/^(godz.*|h|час.*|ч|годин.*)$/,w:/^(weekend.*|уикенд.*|выходн.*|вихідн.*)$/,o:/^(osob.*|osoby|ludzi|ludzie|pracownik.*|человек.*|чел|люд.*|осіб|осо.*)$/};
/* słowa bez znaczenia dla zasady */
const STOPN=new Set(('w we na o z ze do od i a ale oraz lub albo czy to ten ta te ci tych tym jest sa byc ma maja miec niech zeby by aby prosze pan pani u po za dla przy pod nad przez godz godzina godzine godzinie godziny okolo ok tez takze juz jeszcze grafik grafiku grafiki zasada zasady osoba osoby on ona oni jego jej go je ich im mu sie swoje swoj caly cala cale zmiana zmiany zmiane zmian zmianie zmianami zmianach zostaje zostaja zostawac kazda kazde kazdej kazdego stawiaj stawiac daj dac wpisz praca prace pracy pracuje dzien dnia dni zwykla natomiast zas wtedy jak gdy jesli kiedy taki taka takie tak pelny pelna razie czesto bo ze niz x '+
 'в во на о об с со к ко до от и а но или либо то это этот эта эти чтобы пусть у по за из для при через час часа часов утра дня смена смену смены смене смен работу работе он она они его ее их им ему ей тоже также уже еще раз раза есть быть ставить ставь стави надо нужно было будет был где когда как если только чем же бы ли раза сменами сменах остается остаются оставаться каждую каждыи каждое каждая каждои каждого ставите ставьте график графика правило день дни днеи людеи человек время начиная где-то примерно около '+
 'з із та або чи це щоб хаи нехаи від залишається залишаються кожну кожна кожного').split(/\s+/).map(zk));
/* klucz = początek nazwy stanowiska po nk() */
const SYNN={piza:/^(piz|pic|pitz)/,palnik:/^(palnik|kuhen|goriac|gorelk|konfor|plit)/,widaw:/^(widaw|pas$|razdac|widac|zimn|holodn|salatk)/,sal:/^(sal[aeiuo]?$|salow|kelner|oficiant|zal[aeiuo]?$)/,kelner:/^(kelner|oficiant|sal[aeiuo]?$)/,bar:/^(bar$|bar[aueom]+$|barze$|barman|barista)/,zmiw:/^(zmiw|moik|posudom|miik)/,runer:/^(runer|raner)/,hostes:/^(hostes)/,deser:/^(deser|cukiern|konditer)/,gril:/^(gril)/,ribi:/^(rib)/,mies:/^(mies|mias)/};
/* które stanowisko: po nazwie z ustawień albo po słowach, które zwykle je oznaczają (pizzer, kelner, barman…) */
const statN=(raw,q)=>{const t=nk(raw);if(t.length<3)return null;let b=null;for(const s of q.st){const n=nk(s.n);if(!n)continue;const k=Math.min(n.length,Math.max(4,n.length-2));if(n.length>3?t.startsWith(n.slice(0,k)):t===n||t.length<=n.length+2&&t.startsWith(n))b??=s.k;for(const key in SYNN)if(n.startsWith(key)&&SYNN[key].test(t))b??=s.k}return b};

/* zdanie → kawałki: liczby, godziny, daty, słowa, przecinki */
function rzTok(s){const T=[],pu=(r,o)=>T.push({r,z:zk(r),...o});for(const m of String(s).matchAll(/\bL4\b|\d{1,2}:\d{2}|\d{1,2}[./]\d{1,2}(?:[./]\d{2,4})?|\d{1,2},5(?!\d)|\d{1,2}-?(?:ego|tego|mego|szego|go|ta|ty|го|ого|е|ое)(?![\p{L}\d])|\d+|\+|[\p{L}'’]+(?:-(?:то|нибудь|небудь))?|[,;]|[-–—]/giu)){const r=m[0];let x;
  if((x=/^(\d+):(\d+)$/.exec(r)))pu(r,{n:+x[1]+x[2]/60,hm:1});else if((x=/^(\d+)-?\p{L}+$/u.exec(r)))pu(r,{n:+x[1],ord:1});else if(r==='+')pu('+');else if((x=/^(\d+),5$/.exec(r)))pu(r,{n:+x[1]+.5,hm:1});
  else if((x=/^(\d+)([./])(\d+)(?:[./](\d+))?$/.exec(r))){const a=+x[1],b=+x[3];if(x[2]==='/'&&!x[4]&&a<8&&b<8&&a&&b)pu(r,{sl:[a,b]});else if(x[2]==='/'&&!x[4]&&(b>12||a>4&&b>4&&x[3][0]!=='0')){pu(x[1],{n:a});pu('lub');pu(x[3],{n:b})}else if(x[2]==='.'&&!x[4]&&(b>12||b===0||x[3].length<2&&b===3))pu(r,{n:a+b*(x[3].length<2?10:1)/60,hm:1});else if(b>0&&b<13&&a>0&&a<32)pu(r,{dm:[a,b,x[4]?+x[4]+(x[4].length<3?2000:0):0]});else pu(r,{n:a})}
  else if(/^\d+$/.test(r))pu(r,{n:+r});else if(/^[-–—]$/.test(r))pu('-');else{const z=zk(r);pu(r,z in NUMN&&!/^один$|^одна$|^одно$/.test(z)?{n:NUMN[z],wn:1}:{})}}
  return T}
/* rok, gdy ktoś napisał tylko dzień i miesiąc: najbliższy, ale nie dalej niż 45 dni wstecz */
const rzIso=(d,m,y)=>{const t=today(),f=add(t,-45);for(const Y of y?[y]:[+t.slice(0,4)-1,+t.slice(0,4),+t.slice(0,4)+1]){const s=Y+'-'+p2(m)+'-'+p2(d);if((y||s>=f)&&ds(ts(s))===s)return s}return null};
/* daty w zdaniu: {d: [dni], a: od, b: do, m: miesiąc bez dnia} */
function rzDat(T){const A=[],R={d:[],a:'',b:'',m:''},J=/^(,|i|oraz|и|та|-|do|по|до|a)$/;T.forEach((t,k)=>{if(t.u)return;if(t.dm){const s=rzIso(...t.dm);if(s)A.push({i:k,j:k,s});let c=k-1;while(c>0&&/^(,|i|oraz|и|та)$/.test(T[c].z)&&T[c-1].n!=null&&!T[c-1].hm&&T[c-1].n<32&&!T[c-1].u){const z=rzIso(T[c-1].n,t.dm[1],t.dm[2]);if(z)A.push({i:c-1,j:c-1,s:z});c-=2}}const mo=MONN.findIndex(x=>x.test(t.z));if(mo<0||t.n!=null)return;let y=T[k+1]?.n>2000&&T[k+1].n<2100?T[k+1].n:0,c=k-1,b=[];while(c>=0&&!T[c].u&&(T[c].n!=null&&T[c].n<32||J.test(T[c].z)&&b.length&&T[c-1]?.n!=null)){if(T[c].n!=null)b.unshift(c);c--}
    if(!b.length){R.m=rzIso(28,mo+1,y)?.slice(0,7)||'';t.u=1;return}t.u=1;if(y)T[k+1].u=1;b.forEach((x,n)=>{const s=rzIso(T[x].n,mo+1,y);if(s)A.push({i:x,j:n===b.length-1?k:x,s})})});
  A.sort((x,y)=>x.i-y.i);for(let k=0;k<A.length;k++){const x=A[k],y=A[k+1],bt=y?T.slice(x.j+1,y.i).map(t=>t.z).join(' '):'';let c=x.i-1;while(c>=0&&/^(dnia|dni|dniu|дня|числа)$/.test(T[c].z))T[c--].u=1;const pr=T[c]?.z||'';for(let n=x.i;n<=x.j;n++)T[n].u=1;
    if(y&&/^(-|do|по|до|a|do dnia)$/.test(bt)){for(let n=x.j;n<=y.j;n++)T[n].u=1;let z=x.s;while(z<=y.s&&R.d.length<200){R.d.push(z);z=add(z,1)}R.r=1;R.a=x.s;R.b=y.s;k++}
    else if(/^(od|с|со|з|from)$/.test(pr)&&A.length===1)R.a=x.s;else if(/^(do|до|по)$/.test(pr)&&A.length===1)R.b=x.s;else R.d.push(x.s)}
  R.n=A.length;return R}
/* dni tygodnia: pojedyncze, zakres „pn-pt”, weekend, dni robocze */
function rzDni(T,per){const o=new Set;T.forEach((t,k)=>{if(t.u||t.n!=null)return;const j=DAYN.findIndex(x=>x.test(t.z));if(j>=0){t.u=1;t.day=j;o.add(j);let a=k-1,b=T[a]?.z;if(/^(-|do|по|до)$/.test(b||'')&&T[a-1]?.day!=null&&j<7){for(let x=T[a-1].day;x!==j;x=(x+1)%7)o.add(x);T[a].u=1}return}
    if(/^(weekend.*|уикенд.*)$/.test(t.z)||/^(выходн(ые|ых|ым)|вихідн(і|их))$/.test(t.z)&&/^(w|в|на|по|у|во)$/.test(T[k-1]?.z||'')&&!T.some(x=>x.day!=null&&x.day<5)){t.u=1;t.day=5;o.add(5);o.add(6)}
    else if(/^(powszedn.*|robocz.*|будн.*|рабочи.*|робоч.*)$/.test(t.z)||!per&&(/^tygodni(u|a)$/.test(t.z)&&/^(w|ciagu)$/.test(T[k-1]?.z||'')||/^неделе$/.test(t.z)&&/^(на|в)$/.test(T[k-1]?.z||''))){t.u=1;for(let x=0;x<5;x++)o.add(x)}});return[...o].sort()}
const rzH=q=>[...new Set(q.tpl.flatMap(t=>t.map(s=>s.h)))].sort((a,b)=>a-b);
/* „na 8”, gdy zmiana zaczyna się o 8:30: bierze prawdziwą godzinę z obsady */
const rzSnap=(q,h)=>{const H=rzH(q);return H.includes(h)?h:h%1===0?H.find(x=>x===h+.5)??H.find(x=>x===h-.5)??h:h};
const DPL=['poniedziałki','wtorki','środy','czwartki','piątki','soboty','niedziele','święta'],dniT=a=>a.map(j=>DPL[j]).join(', ');

const RZO='Liczbę osób na zmianie ustawisz niżej: „Obsada w tygodniu”.';
/* jedna część zdania → lista czynności albo powód, czemu nie */
function rzCl(T,cx){const{q,l}=cx,ids=q.order.filter(p=>q.team[p]),A=[],P1=[],S1=[],K1=[];
  for(const t of T){t.j=t.p?'@':t.n!=null?String(Math.round(t.n*100)/100):t.z;if(t.p){t.u=1;if(!P1.includes(t.p))P1.push(t.p)}}
  let J,off;const re=()=>{let p=0;off=T.map(t=>{const x=p;p+=t.j.length+1;return x});J=T.map(t=>t.j).join(' ')};re();
  const use=(a,b)=>{for(let k=0;k<T.length;k++)if(off[k]>=a&&off[k]<b)T[k].u=1},hit=k=>{const o=[...J.matchAll(RZD[k])];for(const m of o)use(m.index+m[1].length,m.index+m[0].length);return o.length>0};
  /* rodzaje zmian po nazwie z ustawień, np. „wychodzi pierwszy” */
  const ORD=[[/pierwsz/,'pierwsz*|перв*|перш*'],[/drug/,'drug*|втор*|друг*'],[/trzec/,'trzec*|трет*']];
  for(const t of tyA(q)){const n=zk(t.n).replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),oi=ORD.find(x=>x[0].test(zk(t.n)));const m=J.match(new RegExp('(^| )(?:'+n+(oi?'|(?:wychodz\\S*|уход\\S*|выход\\S*|йде|іде) (?:'+oi[1].replace(/\*/g,'\\S*')+')':'')+')(?= |$)'));if(m&&!/^(otwarcie|zamkniecie|do konca)$/.test(zk(t.n))){use(m.index+m[1].length,m.index+m[0].length);K1.push(t.k)}}
  const F={};for(const k in RZD)F[k]=k==='PERW'?J.search(RZD.PERW)>=0:hit(k);
  /* imiona i stanowiska: tylko słowa, których nie zna słownik */
  T.forEach((t,k)=>{if(t.u||t.n!=null||t.dm||t.sl||/^[,;-]$/.test(t.z)||STOPN.has(t.z)||DAYN.some(x=>x.test(t.z))||MONN.some(x=>x.test(t.z)))return;const s=statN(t.r,q),w=whoN(t.r,ids);if(w.length===1){t.u=1;t.p=w[0];t.j='@';if(!P1.includes(w[0]))P1.push(w[0])}else if(s){t.u=1;t.j='#';if(!S1.includes(s))S1.push(s)}else if(w.length>1){t.u=1;cx.amb={r:t.r,w}}});re();
  const at=T.map((t,k)=>t.p?k:-1).filter(k=>k>=0),D=rzDat(T);
  /* liczba z jednostką: 5 dni, 160 godzin, 2 wolne weekendy, 2 osoby */
  const Q=[];T.forEach((t,k)=>{if(t.u||t.n==null||t.hm||t.n%1)return;for(const g of[1,2]){const x=T[k+g];if(!x||g===2&&!/^(woln.*|roboc.*|pracuj.*|peln.*|свобод.*|рабоч.*|полн.*|вільн.*)$/.test(T[k+1].z))continue;const u=Object.keys(UNIN).find(u=>UNIN[u].test(x.z));if(u&&!(u==='h'&&!/^(h|ч)$/.test(x.z)&&F.ARR)){const fr=[T[k+1],T[k+g+1]].some(y=>/^(woln.*|свобод.*|вільн.*)$/.test(y?.z||''))||/^(выходн|вихідн)/.test(x.z);Q.push({n:t.n,u,k,fr});t.u=1;for(let y=k+1;y<=k+g;y++)T[y].u=1;const b=T[k-1],a=T[k-2];if(/^(do|до|-)$/.test(b?.z||'')&&a?.n!=null&&!a.u&&a.n<t.n){Q[Q.length-1].lo=a.n;a.u=1;b.u=1;if(/^(od|от|с|з|від)$/.test(T[k-3]?.z||''))T[k-3].u=1}else if(/^(do|до)$/.test(b?.z||'')){b.u=1;F.MAX=true}return}}
      if(F.PERW&&!Q.length&&t.n<8&&!/^(od|do|po|na|o|с|до|от|в)$/.test(T[k-1]?.z||'')){Q.push({n:t.n,u:'z',k});t.u=1}});
  const lq=Q.some(x=>x.u!=='o');if(F.PERW)F.PERW=lq&&hit('PERW');let w=rzDni(T,lq);if(F.BUT&&w.length)w=[0,1,2,3,4,5,6].filter(j=>!w.includes(j));
  /* rytm „2 na 2”, „два через два” */
  let ry=null;{const s=T.find(t=>t.sl&&!t.u);if(s){ry=s.sl;s.u=1}else{const m=/(^| )(\d) (?:na|x|х|через|на|по) (\d)(?= |$)/.exec(J);if(m&&!T[off.findIndex(x=>x>=m.index+m[1].length)]?.u&&!Q.length){ry=[+m[2],+m[3]];use(m.index+m[1].length,m.index+m[0].length)}}}
  /* godziny: co zostało z liczb; „na” i „o” to godzina przyjścia, „od” i „do” to granice */
  const H=[];let pv='';T.forEach((t,k)=>{if(t.n==null||t.u)return;let c=k-1;while(c>=0&&/^(godz.*|okolo|ok|около|часов|przed|raz)$/.test(T[c].z)&&T[c].z!=='przed')c--;const b=T[c]?.z||'';let pr=/^(od|с|со|з|із|from|po|после|після)$/.test(b)?'od':/^(do|до|przed|перед)$/.test(b)?'do':/^(na|o|о|на|к|ко|в|w|об)$/.test(b)?'na':/^(lub|albo|i|czy|или|либо|и|або|чи|,|\/|oraz)$/.test(b)&&H.length?pv||'na':b==='a'&&H.length&&H[H.length-1].p==='mi'?'mi2':b==='-'&&H.length?'-':/^(miedzy|между|між)$/.test(b)?'mi':'';if(!t.hm&&(t.n<5||t.n>24)&&!(pr==='do'&&t.n<4)&&!(t.n<3&&F.LEA))return;t.u=1;if(pr==='-'&&H.length||pr==='mi2'){const x=H[H.length-1];x.b=t.n;x.p=x.p==='mi'?'mi':x.p}else H.push({n:t.n,p:pr});pv=pr==='mi2'||pr==='-'?pv:pr});
  cx.pred=cx.pred||H.length>0||Q.length>0||D.n>0||w.length>0||!!ry||['ONLY','EXC','USU','ARR','LEA','CLO','OPN','BRK','EVE','TOG','ANYOF','OFF','VAC','CANT','WORK'].some(k=>F[k]);
  T.forEach(t=>{if(/^(miedzy|между|між|po|после|przed|od|do|с|до)$/.test(t.z))t.u=1});
  const own=P1.length>0||S1.length>0;let ps=P1.slice(),st=S1.slice();if((F.ALL||F.KUCH)&&!own){const z=F.KUCH&&!F.ALL?q.st.find(s=>/^piz/.test(nk(s.n)))?.k:'';ps=ids.filter(p=>!z||skOf(q,p)[z]!==1)}const al=F.ALL||F.KUCH;if(F.ELSE&&!own)ps=ids.filter(p=>!cx.seen.has(p));if(!own&&!al&&!F.ELSE&&cx.sub){ps=cx.sub.p.slice();st=cx.sub.s.slice()}
  const who=()=>[...new Set([...ps,...st.flatMap(s=>ruP(q,{s}))])],sub={p:ps,s:st};if(own||al||F.ELSE){cx.sub=sub;for(const p of who())cx.seen.add(p)}
  const ru=(o)=>A.push({k:'ru',r:{p:o.p||ps,...(o.s||!o.p&&st[0]?{s:o.s||st[0]}:{}),w:'',...o,...(w.length?{d:w}:{})}}),no=!ps.length&&!st.length,need=x=>no?(cx.err='Napisz, kogo to dotyczy: imię albo stanowisko.',true):!who().length?(cx.err='Nikt nie ma jeszcze głównego miejsca: '+st.map(s=>stl(q,s)).join(', ')+'. Zaznacz to w „Kto gdzie może pracować”.',true):false,each=f=>{for(const p of who())A.push(f(p))};
  const soft=F.USU||!F.ALW&&!F.ONLY&&!F.NEV,neg=F.NEG||F.CANT,rel=/(?:tylko|jedynie|wylacznie|только|лишь|лише|тільки)(?: (?:razem|w parze|вместе|в паре|разом))? (?:z|ze|с|со|з|із)(?: (?:kims|кем-то|кимось))?(?: (?:z|из|з))? @/.test(J),nrel=/(?:nie|не|ні)(?: (?!z |ze |с |со |з )\S+){0,2} (?:z|ze|с|со|з|із) @/.test(J)&&at.length>1;
  const EN=tyA(q).filter(t=>t.e[0]==='end').map(t=>t.k).join(''),beg=[...new Set(q.tpl.filter((t,i)=>t.length&&(!w.length||w.includes(i))).map(t=>Math.min(...t.map(s=>s.h))))].sort((a,b)=>a-b),lst=[...new Set(q.tpl.filter((t,i)=>t.length&&(!w.length||w.includes(i))).map(t=>Math.max(...t.map(s=>s.h))))].sort((a,b)=>a-b);
  const N=Q.find(x=>x.u==='o'),qd=Q.find(x=>x.u!=='o');
  /* 1. zamiana na konkretny dzień */
  if(F.SWAP&&P1.length>1){if(P1.length>2)cx.err='Do zamiany podaj dwie osoby.';else if(D.d.length&&!D.r&&D.d.length<3)A.push({k:'swap',a:P1[0],b:P1[1],d:D.d[0],e:D.d[1]||D.d[0]});else cx.err='Napisz też dzień zamiany, np. „zamień '+nm(P1[0])+' i '+nm(P1[1])+' 5 stycznia”.';return A}
  /* 2. rytm pracy */
  if(ry){if(need())return A;const d=D.a||D.d[0]||'';each(p=>({k:'ry',p,v:{n:ry[0],f:ry[1],d:d||P(p).ry?.d||(ui.m+'-01'>today()?ui.m+'-01':today())}}));return A}
  /* 3. konkretne daty: wolne, urlop, początek i koniec pracy */
  if(D.n){if(need())return A;const days=D.d.length?D.d:D.a||D.b?null:[];if(H.length===1&&H[0].b==null&&H[0].p!=='do'&&!neg&&!F.OFF&&!F.VAC&&!F.REQ&&days?.length&&days.length<32){T.forEach(t=>{if(/^(jako|dodatkow\S*|drug\S*|pierwsz\S*|trzeci\S*|czwart\S*|osob\S*|втор\S*|перв\S*|трет\S*|четверт\S*|дополнительн\S*|как|человек\S*|долж\S*|быть|друг\S*|перш\S*)$/.test(t.z))t.u=1});each(p=>({k:'shf',p,d:days,h:rzSnap(q,H[0].n)}));return A}
    if(H.length&&!neg&&!F.OFF&&!F.VAC){cx.err='Jedną zmianę wpisz prosto w grafiku: kliknij '+(D.d[0]?dm(D.d[0]):'dzień')+' przy tej osobie.';return A}
    if(F.VAC||F.OFF||F.CANT||F.NEG||F.REQ){let L=days;if(!L){const a=D.a||today(),b=D.b||span(ym(a)).pop();L=[];for(let d=a;d<=b&&L.length<200;d=add(d,1))L.push(d)}each(p=>({k:'off',p,d:L,v:F.VAC?'U':F.REQ?'P':'W'}));return A}
    if(D.r||D.a||D.b){if(D.a)each(p=>({k:'emp',p,f:'od',v:D.a}));if(D.b)each(p=>({k:'emp',p,f:'do',v:D.b}));return A}
    cx.err='Co ma być '+dm(D.d[0])+'? Napisz np. „wolne”, „urlop” albo „nie może”.';return A}
  /* 4. limity i cele */
  if(qd&&!N){const{n,u}=qd,wm=u==='z'||u==='d';if(F.REST&&u==='h'){A.push({k:'set',f:'rest',v:n});return A}
    if(F.ROW){if(no)A.push({k:'set',f:'streak',v:n});else each(p=>({k:'lim',p,f:'sr',v:n}));return A}
    if(need())return A;
    if(F.PERW&&qd.fr&&n<7){each(p=>({k:'lim',p,f:'wk',v:7-n}));return A}
    if(wm&&F.PERW){if(F.MIN&&!F.MAX){cx.err='Najmniejszej liczby zmian w tygodniu nie pilnuję. Wpisz cel w miesiącu, np. „'+nm(who()[0])+' 15 zmian w miesiącu”.';return A}each(p=>({k:'lim',p,f:'wk',v:Math.min(7,n)}));return A}
    if(u==='h'&&!F.PERW&&!F.PERD){each(p=>({k:'lim',p,f:'mh',v:n}));return A}
    if(u==='w'){if(F.MAX){cx.err='Weekendy ustawiam od strony wolnych: napisz np. „2 wolne weekendy w miesiącu”.';return A}each(p=>({k:'lim',p,f:'we',v:Math.min(5,n)}));return A}
    if(wm&&!F.PERD){const m=D.m||'*',x1=F.MIN&&F.MAX?Q.length>1?Q[0].n+Q[1].n-n:(H[0]||T.find(t=>!t.u&&t.n!=null)||{}).n:null,lo=qd.lo??(x1!=null&&x1!==n?Math.min(x1,n):null),hi=qd.lo==null&&lo!=null?Math.max(x1,n):n;if(lo!=null)T.forEach(t=>{if(t.n===lo)t.u=1});each(p=>({k:'rng',p,m,...(lo!=null?{lo,hi,g:Math.round((lo+hi)/2)}:F.MAX?{hi:n,g:n}:F.MIN?{lo:n,g:n}:{g:n})}));return A}
    cx.err='Takiego limitu nie umiem pilnować. Umiem: zmiany w tygodniu i w miesiącu, dni z rzędu, godziny w miesiącu, wolne weekendy.';return A}
  /* 5. z kim i bez kogo */
  if(rel&&at.length>1){const a=T[at[0]].p,b=P1.filter(p=>p!==a);A.push({k:'ru',r:{t:'with',n:1,a,p:b,w:'',...(w.length?{d:w}:{})}});return A}
  if(nrel||F.TOG&&neg&&(P1.length>1||S1.length)){ru({t:'max',n:N?N.n:1,...(F.USU?{soft:1}:{})});return A}
  if(F.TOG&&P1.length>1){for(const a of P1)A.push({k:'ru',r:{t:'with',n:1,a,p:P1.filter(p=>p!==a),w:'',...(F.USU?{soft:1}:{}),...(w.length?{d:w}:{})}});return A}
  const nn=N?.n??T.find(t=>!t.u&&t.n!=null&&t.n<8&&(F.MAX||F.MIN||F.EVERY||F.ANYOF||S1.length))?.n;if(nn!=null)T.forEach(t=>{if(t.n===nn&&!t.hm)t.u=1});
  if(F.MAX&&nn!=null&&(ps.length>1||st.length)&&!H.length){ru({t:'max',n:nn});return A}
  /* 6. kto zamyka i kto otwiera */
  if((F.CLO||F.OPN)&&!H.length&&!no){const end=F.CLO;if(neg){if(end){if([...EN].length>=tyA(q).length)cx.err='Każda zmiana trwa do zamknięcia, więc nie ma czego wyłączyć.';else each(p=>({k:'pos',p,rm:EN}))}else ru({t:'hr',x:beg});return A}
    if(!w.length&&!F.ANYOF&&!F.EVERY&&ps.length===1&&!st.length){if(end)A.push({k:'pos',p:ps[0],v:EN});else ru({t:'hr',h:beg,...(F.ONLY||F.ALW?{}:{soft:1})});return A}
    ru({t:'any',n:nn||1,w:end?'end':'beg',...(F.USU?{soft:1}:{})});return A}
  if(K1.length&&!H.length&&!no){if(neg)each(p=>({k:'pos',p,rm:K1.join('')}));else each(p=>({k:'pos',p,v:K1.join('')}));return A}
  /* 7. godziny */
  if(F.BRK||F.EVE||H.length){if(no){cx.err=N||nn!=null?RZO:'Napisz, kogo to dotyczy: imię albo stanowisko.';return A}
    const ex=F.EXC,h=[],lim={};if(F.BRK&&!H.length)h.push(...beg);if(F.EVE&&!H.length)h.push(...lst);
    for(const x of H){const n=x.n,b=x.b;if(b!=null){if(F.LEA||b-n>4&&!F.ARR||x.p==='od'&&!F.ARR){lim.a=n;lim.b=b}else h.push([n,b])}else if(F.EARL||x.p==='od')lim.a=n;else if(x.p==='do'||F.LEA||F.LATE)lim.b=n;else h.push(rzSnap(q,n))}
    if(lim.a!=null&&lim.b!=null&&F.ARR&&!F.LEA&&lim.b<18){h.push([lim.a,lim.b]);delete lim.a;delete lim.b}
    if(lim.b!=null&&!F.LEA&&(F.ARR||F.LATE&&!F.WORK)&&lim.b<=18&&lim.a==null){h.push([0,lim.b]);delete lim.b;if(!ex&&!neg&&!F.USU)F.ONLY=true}
    if(lim.b!=null&&lim.b<6)lim.b+=24;
    if(lim.a!=null||lim.b!=null){if(neg&&!F.EARL&&!F.LATE&&!h.length){cx.err='Nie wiem, czy chodzi o godzinę przyjścia. Napisz np. „zaczyna najwcześniej o 10” albo „kończy najpóźniej o 20”.';return A}
      if(w.length)each(p=>({k:'wd',p,d:w,v:[lim.a??null,lim.b??null]}));else{if(lim.a!=null)each(p=>({k:'tm',p,f:'from',v:lim.a}));if(lim.b!=null)each(p=>({k:'tm',p,f:'to',v:lim.b}))}}
    if(h.length){const o=neg?{t:'hr',x:h,...(F.USU&&!F.NEV?{soft:1}:{})}:ex?{t:'hr',x:h,soft:1}:{t:'hr',h,...(F.USU||!F.ALW&&!F.ONLY?{soft:1}:{})};ru(o)}return A}
  /* 8. co kto umie */
  if(P1.length&&S1.length&&!w.length&&!F.EVERY&&!F.ANYOF){for(const p of P1)for(const s of S1)A.push({k:'sk',p,s,v:neg?0:F.EXC?3:F.ONLY||F.MAIN||!F.CAN?1:2,only:F.ONLY&&!F.EXC?1:0});return A}
  if(N&&no){cx.err=RZO;return A}
  /* 9. ktoś zawsze musi być */
  if((F.EVERY||F.ANYOF||F.MIN&&nn!=null||nn!=null&&(st.length||ps.length>1)||F.ALW&&w.length)&&!no&&!neg){ru({t:'any',n:Math.max(1,nn||1),...(F.USU?{soft:1}:{})});return A}
  /* 10. dni tygodnia */
  if(w.length){if(need())return A;if(neg||F.OFF||F.VAC||F.REQ)each(p=>({k:'nd',p,add:w}));else each(p=>({k:'nd',p,only:w.filter(j=>j<7)}));return A}
  /* 11. tylko w ostateczności */
  if(F.EXC&&!no){each(p=>({k:'use',p,v:'L'}));return A}
  return A}

/* czy ten kawałek po przecinku ma własną treść, czy to dalszy ciąg listy */
const rzLst=(T,q,ids)=>T.every(t=>t.p||STOPN.has(t.z)||/^[,;-]$/.test(t.z)||DAYN.some(x=>x.test(t.z))||whoN(t.r,ids).length||statN(t.r,q));
function rzLine(src,l,sub,T0){const q=L(l),ids=q.order.filter(p=>q.team[p]),T=T0||rzTok(src),cx={q,l,sub:sub||null,seen:new Set,err:'',amb:null},C=[[]],PRE=/^(na|o|na|od|do|po|przed|miedzy|в|на|к|с|до|от|после|между|о|w|we|у|з|від|nie|не|tylko|только|zwykle|обычно)$/;
  /* imię z dużej litery ma pierwszeństwo przed słownikiem: Max to osoba, „max 5 dni” to limit; „Alę” to nie „ale” */
  T.forEach((t,k)=>{if(!/^\p{Lu}/u.test(t.r)||t.n!=null||T[k+1]?.n!=null&&zk(t.r) in{max:1,maks:1})return;const n=nk(t.r),w=ids.filter(p=>nm(p).split(/\s+/).some(x=>nk(x).length>1&&formN(n,nk(x))<9));if(w.length===1)t.p=w[0]});
  T.forEach((t,k)=>{const c=C[C.length-1];if(!t.p&&/^(,|;|a|ale|natomiast|zas|а|но|зато|проте|але)$/.test(t.r.toLowerCase())&&!(t.z==='a'&&T.slice(Math.max(0,k-3),k).some(x=>/^(miedzy|между|між)$/.test(x.z))))C.push([]);
    else if(/^(i|oraz|и|та|і)$/.test(t.z)&&c.length&&T[k+1]&&(/^(przychodz|zaczyn|koncz|zamyka|otwiera|pracuj|wychodz|schodz|приход|начина|заканчива|закрыва|открыва|работа|уход)/.test(T[k+1].z)||/^(nie|не)$/.test(T[k+1].z)&&T[k+2]&&!/^(z|ze|с|со|razem|вместе)$/.test(T[k+2].z))&&!rzLst(c,q,ids))C.push([]);else c.push(t)});
  /* samo imię, sam dzień albo goła liczba należą do sąsiedniej części */
  const M=[],nam=t=>!!t.p||!STOPN.has(t.z)&&t.n==null&&(whoN(t.r,ids).length>0||!!statN(t.r,q)),num=c=>c.every(t=>t.n!=null||t.dm||STOPN.has(t.z)&&!PRE.test(t.z)||MONN.some(x=>x.test(t.z))||nam(t));
  for(const c of C.filter(c=>c.length)){const lst=rzLst(c,q,ids),bare=c[0].n!=null&&!c[0].hm||!!c[0].dm,p=M[M.length-1],own=c.some(nam),but=/^(oprocz|procz|poza|кроме|окрім|крім)$/.test(c[0].z)||/^(za|за|z)$/.test(c[0].z)&&/^(исключением|wyjatkiem)$/.test(c[1]?.z||'');
    if(p&&(but||p.open===1||lst||p.open===2&&bare&&!own||bare&&!own&&num(c))){p.t.push({r:',',z:','},...c);if(!lst)p.open=0}else M.push({t:c,open:lst?1:num(c)?2:0})}
  const acts=[];for(const m of M){cx.err='';const a=rzCl(m.t,cx);acts.push(...a);if(cx.err&&!a.length)break;if(cx.amb)break}
  const left=M.flatMap(m=>m.t).filter(t=>!t.u&&!/^[,;+-]$/.test(t.z)&&!STOPN.has(t.z)),R={src,acts:rzJoin(acts),err:cx.err,skip:left.map(t=>t.r),sub:cx.sub};
  if(cx.amb){R.err='„'+cx.amb.r+'” to '+cx.amb.w.map(nm).join(' czy ')+'? Napisz pełne imię.';R.acts=[]}
  else{const cap=t=>t.r[0]!==t.r[0].toLowerCase(),nam=left.filter(t=>t.n==null&&/^\p{L}{3,}$/u.test(t.r)),o=nam.find(t=>cap(t)&&(T.indexOf(t)>0||!R.acts.length))||(!cx.sub&&!R.acts.length&&cx.pred?nam[0]:null);/* nieznane imię: lepiej zapytać, niż dodać zasadę bez tej osoby */
    if(o&&cx.pred){rzWho(R,o.r,ids)}
    else if(!R.acts.length&&!R.err)R.err=T.length?'Nie rozumiem tej zasady. Napisz prościej, tak jak w przykładach.':''}
  return R}
/* „zwykle na 10” i „na 14 tylko wyjątkowo” o tej samej osobie to jedna zasada */
function rzJoin(A){const o=[];for(const a of A){if(o.some(x=>same(x,a)))continue;if(a.k==='ru'&&a.r.t==='hr'){const b=o.find(x=>x.k==='ru'&&x.r.t==='hr'&&rzSame(x.r,a.r)&&!x.r.soft===!a.r.soft);if(b){for(const f of['h','x'])if(a.r[f])b.r[f]=[...(b.r[f]||[]),...a.r[f]];rzSort(b.r);continue}rzSort(a.r)}o.push(a)}return o}
const rzSort=r=>{for(const f of['h','x'])if(r[f])r[f]=r[f].filter((x,i,a)=>a.findIndex(y=>same(x,y))===i).sort((x,y)=>(x[0]??x)-(y[0]??y))};
/* ta sama zasada: te same osoby, stanowisko i dni */
const rzSame=(a,b)=>(a.s||'')===(b.s||'')&&same([...(a.p||[])].sort(),[...(b.p||[])].sort())&&same([...(a.d||[])].sort(),[...(b.d||[])].sort());
/* cały tekst czyta rzParse w 21c */

/* co się stanie po dodaniu, zwykłym zdaniem */
function rzTxt(a,nn){if(a.l&&a.l!==ui.l)return inL(a.l,()=>rzTxt({...a,l:''},nn));const q=L(ui.l),n=nn||(a.p&&typeof a.p==='string'?nm(a.p):'');if(a.k==='ru')return ruTxt(a.r,q)+(a.r.soft&&a.r.t!=='hr'?', jeśli się da':'');
  if(a.k==='nd')return a.only?n+' pracuje tylko w: '+dniT(a.only):n+' nie pracuje w: '+dniT(a.add);if(a.k==='wd')return n+' w: '+dniT(a.d)+' może tylko '+winT(a.v);
  if(a.k==='lim')return n+': '+({wk:'najwyżej '+pl(a.v,'zmiana','zmiany','zmian')+' w tygodniu',mh:'najwyżej '+a.v+' h w miesiącu',we:'wolne weekendy w miesiącu: co najmniej '+a.v,wx:'w pozostałe weekendy pracuje',sr:'najwyżej '+pl(a.v,'dzień','dni','dni')+' z rzędu'})[a.f];
  if(a.k==='rng'){const z=x=>pl(x,'zmiana','zmiany','zmian');return n+': '+(a.lo!=null&&a.hi!=null?'od '+a.lo+' do '+a.hi+' zmian':a.hi!=null?'najwyżej '+z(a.hi):a.lo!=null?'co najmniej '+z(a.lo):'cel '+z(a.g))+(a.m==='*'?' w miesiącu':', '+MN[a.m.slice(5)-1]+' '+a.m.slice(0,4))}
  if(a.k==='tm')return n+(a.f==='from'?' zaczyna najwcześniej o '+fH(a.v):' kończy najpóźniej o '+fH(a.v));if(a.k==='ry')return n+' pracuje w rytmie '+a.v.n+' na '+a.v.f+', pierwszy dzień pracy '+dl(a.v.d);
  if(a.k==='emp')return n+(a.f==='od'?' pracuje od '+dl(a.v):' pracuje do '+dl(a.v)+', potem już nie');if(a.k==='use')return n+' tylko w ostateczności, gdy nie ma nikogo innego';
  if(a.k==='off'){const d=a.d;return n+', '+OFF[a.v][1]+': '+(d.length>2&&add(d[0],d.length-1)===d[d.length-1]?dm(d[0])+'–'+dm(d[d.length-1]):d.map(dm).join(', '))}
  if(a.k==='pos'){const k=rzPos(a);return n+' ma tylko zmiany: '+[...k].map(x=>'„'+POS(x,ui.l)+'”').join(', ')}
  if(a.k==='hrs')return n+': '+hrsN(a);if(a.k==='sk')return n+', '+stl(q,a.s)+(a.we?' w weekend':'')+': '+(a.v===4?'uczy się, więc ':'')+SKN[a.v||'']+(a.only?' i nic więcej':'')+(a.wd?', tylko pn–czw':'');if(a.k==='sa')return n+', wszystkie stanowiska'+(a.we?' w weekend':'')+': '+SKN[a.v||''];if(a.k==='xw')return n+(a.al?'':' w weekend')+' tylko jako dodatkowa osoba';if(a.k==='cp')return n+' umie to samo co '+nm(a.f);if(a.k==='bz')return n+': '+(a.v==='o'?'zmiany można oddać, gdy komuś brakuje godzin':'tyle zmian, na ile pozwala dostępność');
  if(a.k==='open')return'Śniadanie: pierwsza osoba przychodzi na '+fH(a.h)+(a.e?' i wychodzi najpóźniej o '+fH(a.e):'');if(a.k==='eve'){const D=inM(ui.m).filter(d=>dix(d)<4&&holiday(add(d,1)));return'Dzień przed świętem (pn–czw) jest jak piątek: dochodzi jedna osoba na '+fH(a.h)+(D.length?', w tym miesiącu '+D.map(dm).join(', '):'')}if(a.k==='shf')return n+', '+a.d.map(dm).join(' i ')+': przychodzi na '+fH(a.h)+', automat tego nie zmieni';if(a.k==='need')return'Na każdej zmianie ktoś na: '+a.s.map(s=>stl(q,s)).join(', ');
  if(a.k==='set')return a.f==='ht'?'Godziny w miesiącu mogą się różnić o '+a.v+' h, dla wszystkich':a.f==='rest'?'Odpoczynek między zmianami: '+a.v+' h, dla wszystkich':'Najwyżej '+pl(a.v,'dzień','dni','dni')+' z rzędu, dla wszystkich';
  if(a.k==='swap')return'Zamiana: '+nm(a.a)+' '+(a.d===a.e?'i '+nm(a.b)+', '+dl(a.d):dm(a.d)+' z '+nm(a.b)+' '+dm(a.e));return''}
const rzPos=a=>{const q=L(ui.l),t=q.team[a.p]?.pos||'',k=a.v?a.v:[...t].filter(x=>!a.rm.includes(x)).join('');return k||t};
/* na co uważać, zanim się zapisze */
function rzWarn(a){if(a.l&&a.l!==ui.l)return inL(a.l,()=>rzWarn({...a,l:''}));const q=L(ui.l);if(a.k==='open'){const o=new Set(q.tpl.filter(t=>t.length).map(t=>Math.min(...t.map(s=>s.h))).filter(h=>h<11&&h!==a.h)),z=[];for(const d of span(ui.m))if(d>today())for(const[p,s]of Object.entries(sh(d,ui.l)))if(s.k&&o.has(s.h))z.push(nm(p)+' '+dm(d));return z.length?'Ręczne zmiany zostają na dawnej godzinie: '+z.join(', ')+'.':''}if(a.k==='shf'){const z=a.d.filter(d=>d<today()),o=a.d.filter(d=>off(d,a.p)&&off(d,a.p)!=='P'),w=a.d.filter(d=>{const y=works(a.p,d);return y&&y.l!==ui.l});return z.length?'Ten dzień już minął: '+z.map(dm).join(', ')+'.':o.length?nm(a.p)+' ma wtedy wolne: '+o.map(dm).join(', ')+'.':w.length?nm(a.p)+' jest wtedy w innym miejscu ('+w.map(dm).join(', ')+'), przeniosę.':''}
  if(a.k==='ru'&&a.r.t==='hr'){const J=[0,1,2,3,4,5,6,7].filter(j=>!a.r.d?.length||a.r.d.includes(j)),H=J.flatMap(j=>q.tpl[j]),bad=(a.r.h||[]).filter(y=>!H.some(s=>hIn([y],s.h)));if(bad.length)return'W obsadzie nie ma zmiany '+hrT(bad)+(a.r.d?.length?' w te dni':'')+'. Dodaj ją niżej w „Obsada w tygodniu”.';
    if(a.r.h?.length)for(const p of ruP(q,a.r)){const t=q.team[p];if(t&&!H.some(s=>hIn(a.r.h,s.h)&&t.pos.includes(s.p)))return nm(p)+' nie może mieć zmiany o tej godzinie: włącz ją w „Kto gdzie może pracować”.'}
    if(a.r.s&&!ruP(q,a.r).length)return'Nikt nie ma jeszcze głównego miejsca: '+stl(q,a.r.s)+'.'}
  if(a.k==='pos'&&!a.v&&![...(q.team[a.p]?.pos||'')].some(x=>!a.rm.includes(x)))return nm(a.p)+' nie miałby żadnej zmiany, więc zostaje, jak było.';
  if(a.k==='hrs'&&a.ml){/* najwięcej zmian przy jego dniach wolnych i limicie dni z rzędu, licząc po 12 h */let n=0,c=0;for(const d of inM(ui.m)){c=canDo(a.p,d)||works(a.p,d)?c+1:0;if(c>srOf(a.p))c=0;if(c)n++}if(n*12<a.ml-(S.set.ht||0))return nm(a.p)+' może mieć w tym miesiącu najwyżej '+pl(n,'zmianę','zmiany','zmian')+', więc '+a.ml+' h nie wyjdzie.'}
  if(a.k==='swap'){const x=sh(a.d,ui.l)[a.a],y=sh(a.e,ui.l)[a.b];if(!x&&!y)return'Tego dnia nikt z nich nie pracuje.'}
  if(a.k==='tm'&&a.f==='from'&&!rzH(q).some(h=>h>=a.v))return'W obsadzie nie ma zmiany od '+fH(a.v)+' albo później.';return''}
/* zapis: nowa zasada godzin zastępuje dawną o tych samych osobach i dniach */
function rzOne(a){if(a.l&&a.l!==ui.l)return inL(a.l,()=>rzOne({...a,l:''}));const q=L(ui.l),y=typeof a.p==='string'?S.people[a.p]:null,t=typeof a.p==='string'?q.team[a.p]:null;
  if(a.k==='ru'){const r=cl(a.r);q.ru=q.ru.filter(e=>ruOk({...e,p:ruP(q,e)}));if(r.t==='hr'){for(const e of q.ru)if(e.t==='hr'&&rzSame(e,r)){if(r.h?.length)delete e.h;if(r.x?.length)delete e.x}const e=q.ru.find(e=>e.t==='hr'&&rzSame(e,r)&&!e.soft===!r.soft&&(e.h?.length||e.x?.length));if(e){if(r.h)e.h=r.h;if(r.x)e.x=r.x;return}q.ru=q.ru.filter(e=>e.t!=='hr'||e.h?.length||e.x?.length||!rzSame(e,r))}else if(q.ru.some(e=>e.t===r.t&&(e.a||'')===(r.a||'')&&(e.w||'')===r.w&&(e.n||1)===(r.n||1)&&rzSame(e,r)))return;r.id='r'+Date.now().toString(36)+(rzOne.n=(rzOne.n||0)+1);q.ru.push(r)}
  else if(a.k==='nd'){const n=a.only?[0,1,2,3,4,5,6].filter(j=>!a.only.includes(j)):[...new Set([...(y.nd||[]),...a.add])].sort();if(n.length)y.nd=n;else delete y.nd}
  else if(a.k==='wd'){for(const j of a.d)if(j<7)(y.wd??={})[j]=a.v}
  else if(a.k==='lim')y[a.f]=a.v;else if(a.k==='rng'){if(a.lo==null&&a.hi==null){t.goal=Math.min(31,a.g);if(t.use)delete t.use}else rngSet(a.p,t,a,a.m)}
  else if(a.k==='tm')t[a.f]=a.v;else if(a.k==='use')t.use=a.v;else if(a.k==='ry')y.ry=a.v;else if(a.k==='emp')y[a.f]=a.v;
  else if(a.k==='off')for(const d of a.d)setOff(d,a.p,a.v);else if(a.k==='pos')t.pos=rzPos(a);
  else if(a.k==='sk'){if(a.we)(t.skw??={})[a.s]=a.v||0;else{if(a.only){t.sk={};delete t.skw}const s=t.sk??={};if(a.v)s[a.s]=a.v;else delete s[a.s];if(a.wd)(t.skw??={})[a.s]=0;else if(t.skw)delete t.skw[a.s]}skwTidy(t)}
  else if(a.k==='sa'){const o=Object.fromEntries(q.st.map(s=>[s.k,a.v]).filter(x=>x[1]));if(a.we)t.skw=o;else{t.sk=o;delete t.skw}skwTidy(t)}else if(a.k==='xw'){const o=Object.fromEntries(Object.keys(t.sk||{}).map(k=>[k,4]));if(a.al){t.sk=o;delete t.skw}else t.skw=o}
  else if(a.k==='cp'){const f=q.team[a.f];if(f){t.sk=cl(f.sk||{});if(f.skw)t.skw=cl(f.skw);else delete t.skw}}else if(a.k==='hrs')hrsSet(y,a);else if(a.k==='bz')y.bz=a.v;else if(a.k==='eve')q.eve=[{p:lastTy(q),h:a.h}];else if(a.k==='need'){for(const s of q.st)if(a.s.includes(s.k)&&![0,1,2,3,4,5,6,7].some(i=>needAt(s,i)))s.need=1}
  else if(a.k==='open')rzOpn(q,a);else if(a.k==='shf')a.d.forEach(d=>rzPut(d,a.p,a.h));else if(a.k==='set')S.set[a.f]=a.v;norm(q)}
/* weekend taki sam jak w tygodniu nie potrzebuje osobnego wpisu */
const skwTidy=t=>{if(!t.skw)return;for(const k in t.skw)if((t.skw[k]||0)===(t.sk?.[k]||0))delete t.skw[k];if(!Object.keys(t.skw).length)delete t.skw};
/* nowa godzina śniadania: obsada w tygodniu, zasady godzin i zmiany od jutra, oprócz ręcznych */
function rzOpn(q,a){const old=new Set;for(const t of q.tpl){const h=Math.min(...t.map(s=>s.h));if(!t.length||h>=11)continue;for(const s of t)if(s.h===h){old.add(h);s.h=a.h;const y=tyOf(q,s.p);if(a.e&&y.e[0]==='max')y.e[1]=a.e}}old.delete(a.h);for(const r of q.ru)if(r.t==='hr')for(const f of['h','x'])if(r[f])r[f]=[...new Set(r[f].map(z=>old.has(z)?a.h:z))];
  for(const m of Object.values(S.months))for(const d in m.sh||{})if(d>today()&&!m.day?.[d]?.[ui.l]?.k)for(const s of Object.values(m.sh[d][ui.l]||{}))if(!s.k&&old.has(s.h))s.h=a.h}
/* zmiana na konkretny dzień: bierze miejsce z obsady o tej godzinie; kto na nim stał, dostaje dawną zmianę tej osoby albo wolne */
function rzPut(d,p,h){const l=ui.l,T=tplOf(d,l),now=sh(d,l),me=now[p];if(d<today())return;const ty=T.slice().sort((x,y)=>Math.abs(x.h-h)-Math.abs(y.h-h))[0]?.p||lastTy(L(l)),o=Object.keys(now).find(x=>x!==p&&!now[x].k&&now[x].h===h);for(const k in S.locs)if(k!==l&&sh(d,k)[p])put(d,k,p,null);if(o){if(me)put(d,l,o,{p:me.p,h:me.h});else if(Object.keys(now).length>=T.length)put(d,l,o,null)}put(d,l,p,{p:ty,h,k:1})}
function rzDo(A){const sw=A.filter(a=>a.k==='swap'),r=A.filter(a=>a.k!=='swap').sort((a,b)=>(b.k==='open')-(a.k==='open'));if(r.length)mutate(()=>r.forEach(rzOne));for(const a of sw){const w=inL(a.l,()=>swapC(a.d,a.a,a.e,a.b));if(w)toast(w,5000)}return r.length}

/* wszystkie ograniczenia ludzi, które nie są zasadami ekipy: jednym zdaniem na osobę */
function rzPpl(q){return q.order.filter(p=>q.team[p]).map(p=>{const x=P(p),t=q.team[p],o=[];if(t.use==='M')o.push('tylko ręcznie, automat nigdy nie wstawia');if(t.use==='L')o.push('tylko w ostateczności');if(t.use==='F')o.push('stały w innym zespole');if(x.od&&x.od>today())o.push('pracuje od '+dl(x.od));if(x.do)o.push('pracuje do '+dl(x.do));if(x.ry)o.push('rytm '+x.ry.n+' na '+x.ry.f);if(x.nd?.length)o.push(x.nd.filter(j=>j<7).length>4?'pracuje tylko w: '+dniT([0,1,2,3,4,5,6].filter(j=>!x.nd.includes(j))):'nie pracuje w: '+dniT(x.nd.slice().sort()));
  for(const[j,w]of Object.entries(x.wd||{}))o.push(DW[j]+' '+winT(w));if(t.from)o.push('zaczyna najwcześniej o '+fH(t.from));if(t.to)o.push('kończy najpóźniej o '+fH(t.to));if(x.wk)o.push('najwyżej '+x.wk+' zmian w tygodniu');if(x.wr!=null)o.push('najwyżej '+pl(x.wr,'zmiana','zmiany','zmian')+' w dni robocze tygodnia'+(x.wp!=null?', najlepiej '+x.wp:''));if(x.sr)o.push('najwyżej '+x.sr+' dni z rzędu'+(x.sx?', wyjątkowo '+x.sx.n+(x.sx.d==='pc'?' (tylko pn–cz)':''):''));if(hrsT(x))o.push(hrsN(x));if(x.pf?.length)o.push('wolne najlepiej w: '+dniT(x.pf));if(x.pr)o.push('podział zmian: '+Object.entries(x.pr).filter(([k])=>S.locs[k]).map(([k,v])=>S.locs[k].n+' '+v+'%').join(', '));if(x.hd)o.push('święto jak zwykły dzień');if(t.cap!=null)o.push('najwyżej '+pl(t.cap,'zmiana','zmiany','zmian')+' w tym grafiku');for(const[f,z]of[['pp','najlepiej'],['pe','awaryjnie']])if(t[f])o.push(z+' zmiana: '+[...t[f]].map(k=>'„'+tyOf(q,k).n+'”').join(', '));if(x.no&&(x.mn?.['*']!=null||x.cap?.['*']!=null))o.push('orientacyjnie zmian: '+rngT(p,null));if(x.we)o.push('wolne weekendy: '+x.we+(x.wx?', w pozostałe pracuje':''));if(x.bz)o.push(x.bz==='o'?'oddaje zmiany, gdy komuś brakuje godzin':'tyle zmian, na ile pozwala dostępność');if(t.skw)o.push('w weekend: '+q.st.filter(s=>t.skw[s.k]!==undefined).map(s=>stl(q,s.k)+' '+SKN[t.skw[s.k]||'']).join(', '));const c=x.cap||{};if(c['*']!=null&&!x.no)o.push('najwyżej '+pl(c['*'],'zmiana','zmiany','zmian')+' w miesiącu');if(c[ui.m]!=null)o.push('najwyżej '+pl(c[ui.m],'zmiana','zmiany','zmian')+', '+MN[ui.m.slice(5)-1]);return o.length?{p,t:o.join('; ')}:null}).filter(Boolean)}

/* --- pole na zasady w zakładce Zasady --- */
let RZT='';
/* to samo dla kilku osób pokazuje w jednej linii */
const rzGrp=A=>{const o=[];for(const a of A){const k=typeof a.p==='string'?JSON.stringify({...a,p:0}):'',b=k&&o.find(x=>x[2]===k);if(b)b[1]+=', '+nm(a.p);else o.push([a,typeof a.p==='string'?nm(a.p):'',k])}return o};
const rzEx=q=>{const T=q.order.filter(p=>q.team[p]).map(nm),a=T[0]||'Ala',b=T[1]||'Olek',c=T[2]||b,H=rzH(q),h=x=>fh(H[Math.min(H.length-1,x)]??10),s=q.st.find(s=>ruP(q,{s:s.k}).length)?.n;return[a+' przychodzi na '+h(1)+(H[2]!=null?' lub '+h(2):'')+(H.length>3?', na '+fh(H[H.length-1])+' tylko wyjątkowo':''),s&&s+' zwykle na '+fh(H[H.length-1]??14),b+' 180-200 godzin',s&&c+' w weekend '+s.toLowerCase()+' w razie potrzeby',a+' i '+b+' nie razem',c+' nie pracuje w poniedziałki',b+' najwyżej 5 dni w tygodniu',c+' kończy najpóźniej o 20','Do zamknięcia zostaje '+a+' albo '+b,b+' urlop od 10 do 17 '+MG[(ui.m.slice(5)-1)]].filter(Boolean)};
const rzBox=q=>`<section><h2>Napisz zasadę</h2><p class="mute">Zwykłym zdaniem, po polsku albo po rosyjsku, każdą w nowej linii. Możesz też wkleić całą notatkę od szefa. Zanim zapiszę, pokażę, jak ją zrozumiałem.${locN().length>1?' Nazwa grafiku w osobnej linii przełącza miejsce.':''}</p><textarea id="rzt" rows="3" autocomplete="off" placeholder="${esc(rzEx(q).slice(0,2).join('\n'))}">${esc(RZT)}</textarea><div id="rzo"></div><details><summary class="mute">Przykłady</summary><div class="lvs" id="rze" style="margin-top:8px">${rzEx(q).map(x=>`<button type="button" class="rzx">${esc(x)}</button>`).join('')}</div></details></section>`;
function rzShow(){const o=$('#rzo');if(!o)return;const R=rzParse(RZT);if(!R.length){o.innerHTML='';return}const PP=l=>L(l).order.filter(p=>L(l).team[p]),many=R.some(r=>r.l!==ui.l),hd=(r,i)=>many&&(!i||R[i-1].l!==r.l)?`<li class="hd">${esc(L(r.l).n)}</li>`:'',sm=r=>[...(r.w||[]).map(x=>`<small class="w">${esc(x)}</small>`),...(r.i||[]).map(x=>`<small class="mute">${esc(x)}</small>`)].join(''),ok=R.reduce((a,r)=>a+(r.acts.length?1:0),0);
  o.innerHTML=`<ul class="rzl">${R.map((r,i)=>hd(r,i)+(r.acts.length?`<li class="ok">${rzGrp(r.acts).map(([a,n])=>{const w=rzWarn(a);return`<b>${esc(rzTxt(a,n))}.</b>${w?`<small class="w">${esc(w)}</small>`:''}`}).join('')}${r.err?`<small class="w">${esc(r.err)}</small>`:''}${r.skip.length?`<small class="w">Pomijam: „${esc(r.skip.join(' '))}”.</small>`:''}${sm(r)}</li>`:r.i?.length&&!r.err?`<li><span>${esc(r.src)}</span>${sm(r)}</li>`:`<li class="no"><span>${esc(r.src)}</span><small class="e">${esc(r.err)}</small>${r.who?`<label class="row">Kto to?<select data-rzw="${esc(r.who)}" data-l="${esc(r.l)}" style="width:auto"><option value="">wybierz</option><option value="+">nowa osoba, dodaj do: ${esc(L(r.l).n)}</option>${PP(r.l).map(p=>`<option value="${esc(p)}">${esc(nm(p))}</option>`).join('')}</select></label>`:''}</li>`)).join('')}</ul>${ok?`<div class="row"><button class="pri" id="rzg">${ok<R.length?'Dodaj te, które rozumiem: '+ok:ok>1?'Dodaj zasady: '+ok:'Dodaj zasadę'}</button></div>`:''}`;
  o.querySelectorAll('[data-rzw]').forEach(s=>s.onchange=()=>{if(!s.value)return;const a=s.dataset.rzw;if(s.value==='+'){mutate(()=>addP(s.dataset.l,a[0].toUpperCase()+a.slice(1)),true);toast('Dodano: '+a+'.');return rzShow()}mutate(()=>{const y=S.people[s.value];y.al=[...(y.al||[]).filter(x=>nk(x)!==nk(a)),a]},true);toast('Zapamiętam: „'+s.dataset.rzw+'” to '+nm(s.value)+'.');rzShow()});
  if($('#rzg'))$('#rzg').onclick=()=>{const g=R.filter(r=>r.acts.length),A=g.flatMap(r=>r.acts);RZT=R.filter(r=>!r.acts.length&&r.src&&(r.err||!r.i?.length)).map(r=>r.src).join('\n');const k=rzDo(A);render();const n=rzNow();toast((k?'Zapisane. ':'')+(k&&n?'W grafiku są teraz uwagi: '+n+'. Kliknij „Popraw grafik”.':k?'Automat będzie tego pilnował.':'Gotowe.'),5000)}}
/* ile rzeczy w pokazywanym miesiącu (od jutra) nie pasuje do zasad */
const rzNow=()=>{const l=ui.l,t=add(today(),1);return any(l,ui.m)?checks(l,ui.m).filter(x=>x.d>=t&&x.v!=='i'&&!/niepotwierdzona/.test(x.x)).length:0};
const rzFix=()=>{const n=rzNow();return n?`<div class="box row"><span style="flex:1 1 220px"><b>Grafik, ${MN[ui.m.slice(5)-1]}:</b> nie pasuje do zasad ${pl(n,'rzecz','rzeczy','rzeczy')}.</span><button class="pri" id="rzp">Popraw grafik</button></div>`:''};
function rzBind(){const t=$('#rzt');if(!t)return;let k;t.oninput=()=>{RZT=t.value;clearTimeout(k);k=setTimeout(rzShow,250)};$('#rze').onclick=e=>{const b=e.target.closest('button');if(!b)return;RZT=(RZT.trim()?RZT.trim()+'\n':'')+b.textContent;t.value=RZT;rzShow();t.focus()};if($('#rzp'))$('#rzp').onclick=()=>{ui.tab='grafik';render();autoDlg('p')};rzShow()}
