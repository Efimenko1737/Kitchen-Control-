/* składa index.html z części: node zrodla/build.js
   Kolejność plików js/ ma znaczenie (numery na początku nazwy). */
const fs=require('fs'),path=require('path'),D=__dirname,r=f=>fs.readFileSync(path.join(D,f),'utf8');
const js=fs.readdirSync(path.join(D,'js')).filter(f=>f.endsWith('.js')).sort().map(f=>r('js/'+f)).join('').replace(/\/\*\{((?:sql|funkcje)\/[\w.-]+)\}\*\/''/g,(_,f)=>JSON.stringify(r(f)).replace(/<\//g,'<\\/'));
/* CSP: działa tylko ten jeden skrypt o tym skrócie, więc kod wstrzyknięty w dane (np. w nazwę z faktury) się nie uruchomi */
const body='\n'+js,sha='sha256-'+require('crypto').createHash('sha256').update(body,'utf8').digest('base64');
const out=r('glowa.html').replace('{SHA}',sha)+r('styl.css')+'</style>\n</head>\n<body>\n<div id="sbOv" class="hide"></div>\n'+r('grafik.html')+r('strona.html')+r('skrypty.html')+'<script>'+body+'</script>\n</body>\n</html>\n';
const to=process.argv[2]||path.join(D,'..','index.html');fs.writeFileSync(to,out);/* numer wersji dla programu otwartego z ikony, który nie ma przycisku odświeżania */
if(!process.argv[2])fs.writeFileSync(path.join(D,'..','wersja.json'),JSON.stringify({v:/const NEWV='([\d.]+)'/.exec(js)[1]})+'\n');console.log(to,(out.length/1024).toFixed(0)+' KB');
