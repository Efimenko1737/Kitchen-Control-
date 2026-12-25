/* składa index.html z części: node zrodla/build.js
   Kolejność plików js/ ma znaczenie (numery na początku nazwy). */
const fs=require('fs'),path=require('path'),D=__dirname,r=f=>fs.readFileSync(path.join(D,f),'utf8');
const js=fs.readdirSync(path.join(D,'js')).filter(f=>f.endsWith('.js')).sort().map(f=>r('js/'+f)).join('').replace(/\/\*\{(sql\/[\w.]+)\}\*\/''/g,(_,f)=>JSON.stringify(r(f)).replace(/<\//g,'<\\/'));
const out=r('glowa.html')+r('styl.css')+'</style>\n</head>\n<body>\n<div id="sbOv" class="hide"></div>\n'+r('grafik.html')+r('strona.html')+r('skrypty.html')+'<script>\n'+js+'</script>\n</body>\n</html>\n';
const to=process.argv[2]||path.join(D,'..','index.html');fs.writeFileSync(to,out);console.log(to,(out.length/1024).toFixed(0)+' KB');
