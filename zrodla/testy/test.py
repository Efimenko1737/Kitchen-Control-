"""Testy Kitchen Control na zmyślonych danych (bez prawdziwych cen i ludzi).
Uruchomienie:  pip install playwright openpyxl && python3 zrodla/testy/test.py
Przeglądarka: Chrome z CHROME albo ta z Playwright. Baza jest udawana (stub.js), nic nie wychodzi do internetu."""
import json,os,re,io,sys,time,threading,zipfile,http.server,functools
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(os.path.dirname(HERE));STUB=open(os.path.join(HERE,'stub.js'),encoding='utf8').read()
CHROME=os.environ.get('CHROME') or next((p for p in('/usr/bin/google-chrome','/usr/bin/chromium') if os.path.exists(p)),None);OK=[0,0]
def t(n,c,x=''):
    OK[0 if c else 1]+=1;print(('  ok  ' if c else 'BŁĄD  ')+n+('' if c else ' | '+str(x)[:500]))
near=lambda a,b,e=.005:a is not None and abs(a-b)<=e
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class App:
    def __init__(s,pw,docs,role='owner',date='2027-01-05T10:00:00',vp=(1280,900),mobile=False,init=''):
        srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=ROOT));threading.Thread(target=srv.serve_forever,daemon=True).start()
        s.br=pw.chromium.launch(**({'executable_path':CHROME} if CHROME else {}),args=['--no-sandbox']);cx=s.br.new_context(viewport={'width':vp[0],'height':vp[1]},locale='pl-PL',timezone_id='Europe/Warsaw',is_mobile=mobile,has_touch=mobile,accept_downloads=True)
        s.pg=p=cx.new_page();s.err=[];p.on('pageerror',lambda e:s.err.append(str(e)));p.on('console',lambda m:s.err.append(m.text) if m.type=='error' else None);p.on('dialog',lambda d:d.accept());p.clock.set_fixed_time(date)
        p.route(re.compile(r'.*supabase-[\d.]+\.js$'),lambda r:r.fulfill(body=STUB,content_type='text/javascript'));p.route(re.compile(r'https?://(?!127\.0\.0\.1).*'),lambda r:r.abort())
        p.add_init_script('window.__DB={docs:new Map(Object.entries('+json.dumps(docs)+')),members:[],invites:[],role:'+json.dumps(role)+',email:"test@example.com",uid:"u1",log:[],avail:{},name:"Test"};'+init)
        p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html');s.wait('document.getElementById("sbOv").classList.contains("hide")');p.wait_for_timeout(200)
    def ev(s,js,*a): return s.pg.evaluate(js,*a)
    def wait(s,x,ms=30000):
        t0=time.time()
        while not s.ev('()=>!!('+x+')'):
            if (time.time()-t0)*1000>ms: raise TimeoutError(x)
            s.pg.wait_for_timeout(40)
    def docs(s): return json.loads(s.ev('()=>JSON.stringify(Object.fromEntries(window.__DB.docs))'))
def P(i,n,price,unit,cat='Produkty spożywcze',sup='Dostawca A',h=(),**k): return{'id':i,'name':n,'cat':cat,'sup':sup,'unit':unit,'price':price,'stock':0,'min':0,'key':'','date':h[-1][0] if h else '2026-12-20','bad':False,'h':[{'d':d,'p':p,'q':q} for d,p,q in h],**k}
L=lambda n,q,u,**k:{'label':n,'qty':q,'unit':u,**k}
def dane():
    D={}
    for p in [P('p1','Ser testowy',20,'kg','Nabiał i jaja',h=[('2026-12-01',18,10),('2026-12-20',20,10)]),P('p2','Mąka testowa 10kg',40,'szt',h=[('2026-12-02',40,5)]),P('p3','Olej testowy 1l',9.2,'szt',h=[('2026-12-02',9.2,2)]),P('p4','Pomidory testowe',5,'kg','Warzywa, owoce i zioła',y=80,h=[('2026-12-03',5,20)]),P('p5','Tacka testowa',30,'opak','Opakowania i chemia',h=[('2026-12-03',30,1)]),P('p6','Ser testowy',17,'kg','Nabiał i jaja','Dostawca B',h=[('2026-12-19',17,1)])]: D['products/'+p['id']]=p
    R=[{'name':'SOS TEST','category':'Bazy i półprodukty','kind':'semi','out':500,'outU':'g','details':['Gotować 1 h.'],'lines':[L('Pomidory',1000,'g',pid='p4'),L('Olej',92,'g',pid='p3')]},{'name':'PIZZA TEST','category':'Pizza','kind':'dish','details':['Piec.'],'lines':[L('Ser',100,'g',pid='p1'),L('Mąka',200,'g',pid='p2'),L('Sos',100,'g',rec='SOS TEST')]},{'name':'SAŁATKA TEST','category':'Sałatki','kind':'dish','details':[],'lines':[L('Ser',0,'g',pid='p1'),L('Pomidory',200,'g',pid='p4')]}]
    for i,r in enumerate(R): D[f'recipes/r{i:03}']={**r,'i':i}
    D['fc/pizza_test']={'price':21.6};D['meta/settings']={'tgt':30,'vat':8,'loc':'Testowa 1'};D['meta/base']={'d':'2026-12-01'}
    pe={k:{'n':k.capitalize(),'t':'zz','r':[{'d':'2026-01-01','v':40,'k':'h'}]} for k in('ala','olek','ewa','jan','ida','max')};T=lambda sk,pos='SG',g=16:{'sk':sk,'pos':pos,'from':0,'goal':g};tpl=[{'p':'S','h':9},{'p':'G','h':12},{'p':'G','h':14}]
    D['graf/ustawienia']={'v':1,'set':{'rest':11,'streak':5,'dl':25,'on':{'st':0,'zz':20.48,'up':20.48,'in':0},'min':{'2026':31.4,'2027':32.3}},'people':pe,'locs':{'r1':{'n':'Test','order':list(pe),'close':[22]*7,'tpl':[tpl]*8,'yr':{'01-01':{'c':1}},'st':[{'k':'z','n':'Pizza','need':1,'end':1,'x':0},{'k':'g','n':'Palniki','need':1,'end':0,'x':1}],'ru':[],'team':{'ala':T({'z':1}),'olek':T({'z':1}),'ewa':T({'g':1}),'jan':T({'g':1}),'ida':T({'g':2}),'max':T({'z':3,'g':2})}}}}
    return D
KS='<?xml version="1.0" encoding="UTF-8"?><Faktura xmlns="http://crd.gov.pl/wzor/2025/06/25/13775/"><Podmiot1><DaneIdentyfikacyjne><NIP>1111111111</NIP><Nazwa>Dostawca A</Nazwa></DaneIdentyfikacyjne></Podmiot1>%s<Fa><P_1>%s</P_1><P_2>%s</P_2><P_13_2>%.2f</P_13_2><RodzajFaktury>VAT</RodzajFaktury>%s</Fa></Faktura>'
def ksef(no,d,rows,addr='',sum_=None):
    o=f'<Podmiot3><DaneIdentyfikacyjne><Nazwa>Lokal</Nazwa></DaneIdentyfikacyjne><Adres><AdresL1>{addr}</AdresL1></Adres><Rola>2</Rola></Podmiot3>' if addr else ''
    return(KS%(o,d,no,sum(q*p for _,_,q,p in rows) if sum_ is None else sum_,''.join(f'<FaWiersz><NrWierszaFa>{i+1}</NrWierszaFa><P_7>{n}</P_7><P_8A>{u}</P_8A><P_8B>{q}</P_8B><P_9A>{p}</P_9A><P_11>{q*p:.2f}</P_11><P_12>5</P_12></FaWiersz>' for i,(n,u,q,p) in enumerate(rows)))).encode()
def faktury(pw):
    print('Faktury');a=App(pw,dane());p=a.pg;a.ev("setTab('invo')");z=io.BytesIO()
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as f:
        f.writestr('a/1.xml',ksef('F/1','2027-01-04',[('Ser testowy','kg',10,24),('Nowy produkt 1kg','szt',2,7)],'Testowa 1, Wrocław'));f.writestr('a/2.xml',ksef('F/2','2027-01-04',[('Ser testowy','kg',3,24)],'Inna 5, Wrocław'));f.writestr('a/3.xml',ksef('F/3','2027-01-04',[('Ser testowy','kg',1,24)],'Testowa 1',99))
    p.set_input_files('#impf',[{'name':'paczka.zip','mimeType':'application/zip','buffer':z.getvalue()}]);a.wait('IMP&&IMP.length===3');r=a.ev("()=>IMP.map(v=>({no:v.no,ex:!!v.ex,ok:v.chk.ok,sel:v.lines.map(l=>l.sel)}))")
    t('paczka ZIP z trzema e-fakturami',[x['no'] for x in r]==['F/1','F/2','F/3'],r);t('znany produkt i nowy',r[0]['sel']==['p1','new'],r[0]);t('inny adres dostawy odznaczony',r[1]['ex'] and not r[0]['ex'],r);t('niezgodna suma wykryta',r[0]['ok'] and not r[2]['ok'],r)
    a.ev("()=>{IMP[2].skip=1;render()}");p.click('[data-act=impGo]');a.wait('!IMP&&IMPRES');p.wait_for_timeout(200);t('cena sera 24 zł, historia +1, nowy produkt',a.ev("P.get('p1').price")==24 and a.ev("P.get('p1').h.length")==3 and a.ev('P.size')==7);t('podwyżka 20% w podsumowaniu',near(a.ev("IMPRES.ch.find(x=>x.id==='p1').pct"),20));t('dania, których dotyczy',a.ev("IMPRES.ch.find(x=>x.id==='p1').d.join()")=='PIZZA TEST',a.ev("IMPRES.ch"))
    p.set_input_files('#impf',[{'name':'1.xml','mimeType':'text/xml','buffer':ksef('F/1','2027-01-04',[('Ser testowy','kg',10,24)])}]);a.wait('IMP');t('ta sama faktura drugi raz',a.ev('IMP[0].dup')==True);a.ev('()=>{IMP=null;render()}');p.click('#invoList details summary >> nth=0') if p.locator('#invoList details').count() else None
    a.ev("()=>{const id=Object.keys(X2.invo)[0];return invoRemove(id)}");p.wait_for_timeout(200);t('cofnięcie faktury przywraca cenę',a.ev("P.get('p1').price")==20 and a.ev("P.get('p1').h.length")==2,a.ev("P.get('p1')"));t('bez błędów',not a.err,a.err);a.br.close()
def sezon(pw):
    print('Sezon i ceny z umowy')
    W='Warzywa, owoce i zioła';D=dane();X=[('s1','Pomidor próbny',W,'kg',[('2026-12-05',10,9)],12),('s2','Cytryna próbna',W,'kg',[('2026-12-05',4,9)],5),('s3','Cebula próbna',W,'kg',[('2026-12-05',2,9)],2),('s4','Masło próbne','Nabiał i jaja','kg',[('2026-12-02',30,9),('2026-12-05',40,9)],36)]+[(f't{i}',f'Towar próbny {i}','Produkty spożywcze','szt',[('2026-12-05',10,1)],10) for i in range(16)]
    for i,n,c,u,h,a in X: q=P(i,n,a,u,c,h=h);q['h'].append({'d':'2026-12-22','p':a,'q':0,'ng':'n1'});q['date']='2026-12-22';D['products/'+i]=q
    D['nego/n1']={'d':'2026-12-22','from':'2026-12-22','st':'ok','ap':1,'at':'2026-12-22T12:00:00.000Z','sup':'Dostawca A','rows':{i:{'n':a,'o':h[-1][1],'q':9,'name':n,'unit':u} for i,n,c,u,h,a in X}}
    a=App(pw,D);p=a.pg;ups="()=>[...P.values()].flatMap(events).filter(e=>e.pct>0&&!e.sea).map(e=>e.p.name).sort()"
    t('umowa przesuwa punkt odniesienia, stare skoki znikają',a.ev("()=>BASE")=='2026-12-22' and a.ev(ups)==[],a.ev(ups))
    a.ev("()=>setTab('invo')");p.set_input_files('#impf',[{'name':'1.xml','mimeType':'text/xml','buffer':ksef('F/9','2027-01-04',[('Pomidor próbny','kg',10,16),('Cytryna próbna','kg',10,6),('Cebula próbna','kg',10,2.5),('Masło próbne','kg',10,40)])}]);a.wait('IMP&&IMP.length');p.click('[data-act=impGo]');a.wait('!IMP&&IMPRES');p.wait_for_timeout(250)
    R=['Cebula próbna','Cytryna próbna','Masło próbne'];t('styczeń: pomidor to sezon, reszta to podwyżki',a.ev(ups)==R,a.ev(ups));x=a.ev("()=>[tkBad('').map(x=>x.name).sort(),tkBad('').reduce((a,x)=>a+x.x,0),ngReal(ngList()[0]).seaB.map(x=>[x.name,x.x])]")
    t('do odzyskania 10 + 5 + 40 = 55 zł, sezonowe 40 zł osobno',x[0]==R and near(x[1],55) and x[2]==[['Pomidor próbny',40]],x);a.ev("()=>setTab('panel')");p.wait_for_timeout(200);k=a.ev("()=>document.getElementById('pnKpi').textContent");t('panel: 3 podwyżki, 1 sezonowa osobno','▲ 3 ▼ 0' in k and 'sezonowe osobno: 1' in k,k)
    a.ev("()=>seaItem('s1','0')");p.wait_for_timeout(200);n1=a.ev(ups);a.ev("()=>seaItem('s1',null)");p.wait_for_timeout(200);t('wyjątek: „to zwykła podwyżka” i z powrotem',n1==R+['Pomidor próbny'] and a.ev(ups)==R,n1)
    a.ev("()=>seaGroup('cytrusy','b','12')");p.wait_for_timeout(200);t('zmiana miesięcy sezonu działa i jest w bazie',a.ev(ups)==['Cebula próbna','Masło próbne'] and a.docs()['meta/settings'].get('sea')=={'cytrusy':[1,10,12]},a.docs()['meta/settings'])
    x=a.ev("()=>{const p=P.get('s1'),f=y=>{p.h.unshift({d:'2026-01-06',p:y,q:5});const r=seaCh(p,'2026-12-22','2027-01-04',16);p.h.shift();return r};return[f(15),f(12)]}");t('rok do roku: 16 zł przy 15 zł to sezon, przy 12 zł podwyżka',x==[True,False],x)
    x=a.ev("()=>{X2.nego.x1={d:'2027-01-05',from:'2027-01-05',st:'ok',ap:1,at:'2027-01-05T08:00:00.000Z',sup:'Dostawca A',rows:{s4:{n:38,o:40,q:9}}};baseSync();const r=[BASE,basePt(P.get('s4')),basePt(P.get('s3')),baseNew()];delete X2.nego.x1;baseSync();return r}");t('mała umowa zmienia tylko swój produkt',x==['2026-12-22',{'d':'2027-01-05','p':38},{'d':'2026-12-22','p':2},1],x)
    a.ev("()=>setBase('2027-01-04')");p.wait_for_timeout(200);t('data ustawiona ręcznie po umowie jest ważniejsza',a.ev("()=>BASE==='2027-01-04'&&!BPM.size") and a.ev(ups)==[] and bool(a.docs()['meta/base'].get('at')),a.docs()['meta/base']);t('bez błędów strony',not a.err,a.err);a.br.close()
def zamowienia(pw):
    print('Zamówienia w kolejności działów')
    D=dane();D['meta/settings']['via']=True;F=dict(fav=True,min=2)
    for p in [P('z1','Olej próbny 5l',30,'szt',h=[('2026-12-20',30,1)],fav=True),P('z2','Kurczak próbny',20,'kg','Mięso i wędliny',h=[('2026-12-20',20,5)],fav=True),P('z3','Nduja próbna',60,'kg','Mięso i wędliny',h=[('2026-12-20',60,1)],fav=True),P('z4','Płyn do mycia próbny',25,'szt','Opakowania i chemia','Dostawca B',h=[('2026-12-20',25,1)],fav=True),P('z5','Marchew próbna',2,'kg','Warzywa, owoce i zioła',h=[('2026-12-20',2,5)],fav=True),P('z6','Krewetki próbne mrożone',40,'szt','Ryby i owoce morza',h=[('2026-12-20',40,3)],fav=True),P('z7','Masło próbne',7,'szt','Nabiał i jaja',h=[('2026-12-20',7,10)],fav=True),P('z8','Mąka próbna 10kg',35,'szt',h=[('2026-12-20',35,2)],fav=True),P('z9','Pomidory pelati próbne 2,5kg',20,'szt','Warzywa, owoce i zioła',h=[('2026-12-20',20,12)]),P('z0','Bez gwiazdki próbne',9,'szt',h=[('2026-12-18',9,1),('2026-12-20',9,1)])]: D['products/'+p['id']]=p
    D['products/z9']['min']=12;D['products/z0']['min']=5
    a=App(pw,D);p=a.pg;nm="()=>zmRowsL().map(p=>p.name)";W=['Olej próbny 5l','Kurczak próbny','Nduja próbna','Płyn do mycia próbny','Marchew próbna','Krewetki próbne mrożone','Masło próbne','Mąka próbna 10kg']
    t('tylko produkty ze ★, w kolejności działów',a.ev(nm)==W,a.ev(nm));a.ev("()=>favOnce()");p.wait_for_timeout(250);W1=W[:3]+['Pomidory pelati próbne 2,5kg']+W[3:];t('pelati dostają ★ raz',a.ev(nm)==W1 and a.docs()['products/z9'].get('fav') and a.docs()['meta/settings'].get('fav1')==1,a.ev(nm))
    a.ev("()=>putP({...P.get('z9'),fav:false})");a.ev("()=>favOnce()");p.wait_for_timeout(200);t('zdjęta gwiazdka nie wraca sama',a.ev(nm)==W);a.ev("()=>putP({...P.get('z9'),fav:true})");p.wait_for_timeout(100)
    S=['Suchy magazyn 1','Mięso i ryby 1','Pizza 2','Chemia i opakowania 1','Warzywa i owoce 1','Mrożonki 1','Nabiał i jaja 1','Mąka 1'];a.ev("()=>setTab('zam')");p.wait_for_timeout(150);h=a.ev("()=>[...document.querySelectorAll('#zmRows h3')].map(x=>x.textContent)");t('nagłówki działów w nowym zamówieniu',h==S,h)
    a.ev("()=>setTab('orders')");p.wait_for_timeout(150);h=a.ev("()=>[...document.querySelectorAll('#oRows .zh')].map(x=>x.textContent)");r=a.ev("()=>[$('oCount').textContent,$('oRest').textContent]");t('te same działy na liście stanów, brak bez ★ jest wypisany pod spodem',h==S and r[0]=='1' and 'Bez gwiazdki próbne (5 szt)' in r[1],(h,r))
    x=a.ev("()=>{for(const k of['z8','z7','z4','z1','z9'])zmDraft().items[k]={pid:k,name:P.get(k).name,sup:P.get(k).sup,unit:'szt',q:2};const v=zmNow();return[zmTextS(v,'Dostawca A').split('\\n').slice(2),zmTextS(v,'Dostawca B').split('\\n').slice(2)]}");t('wiadomość do dostawcy w tej samej kolejności',x==[['Olej próbny 5l: 2 szt','Pomidory pelati próbne 2,5kg: 2 szt','Masło próbne: 2 szt','Mąka próbna 10kg: 2 szt'],['Płyn do mycia próbny: 2 szt']],x)
    p.click('#osEd');p.wait_for_timeout(100);p.select_option('select.oss[data-id=z3]','mies');p.wait_for_timeout(250);a.ev("()=>abcPush()");p.wait_for_timeout(200);d=a.docs();t('dział zmieniony ręcznie i zapisany',a.ev("()=>osOf(P.get('z3'))")=='mies' and any(k.startswith('items/') and v.get('os')=='mies' for k,v in d.items()) and d['meta/abc'].get('s')=={'z3':'mies'},d.get('meta/abc'));t('bez błędów strony',not a.err,a.err);a.br.close()
    K={k:v for k,v in d.items() if not k.startswith('items/')};a=App(pw,K,role='cook');t('kucharz ma tę samą kolejność i tylko ★',a.ev(nm)==[W[0],W[1],W[2],'Pomidory pelati próbne 2,5kg']+W[3:] and a.ev("()=>osOf(P.get('z3'))")=='mies',a.ev(nm));t('bez błędów kucharza',not a.err,a.err);a.br.close()
    for k in list(D):
        if k.startswith('products/'): D[k]={**D[k],'fav':False}
    D['meta/settings']['fav1']=1;a=App(pw,D);r=a.ev(nm);t('bez gwiazdek: jak dotąd, produkty z minimum i kupowane regularnie','Bez gwiazdki próbne' in r and 'Pomidory pelati próbne 2,5kg' in r and 'Olej próbny 5l' not in r,r);a.br.close()
def kropki(pw):
    print('Kropka „do sprawdzenia”')
    D=dane()
    for i in('p1','p2','p3','p4'): D['products/'+i]['fav']=True
    a=App(pw,D,vp=(390,844),mobile=True);p=a.pg;a.ev("()=>setTab('zam')");p.wait_for_timeout(150);dot=lambda i:p.click(f'.zmr[data-k={i}] .zmd');L="()=>[...document.querySelectorAll('#zmRows .zmr')].map(e=>e.dataset.k).sort()"
    dot('p1');dot('p2');dot('p3');dot('p3');t('kropka włącza się i wyłącza, licznik',a.ev("()=>zmLeft()")==['p1','p2'] and '(2)' in p.inner_text('#zmDots'));p.fill('.zmr[data-k=p4] input','3')
    p.reload();a.wait('document.getElementById("sbOv").classList.contains("hide")');a.ev("()=>setTab('zam')");p.wait_for_timeout(150);t('kropki zostają po odświeżeniu',a.ev("()=>zmLeft()")==['p1','p2'])
    p.click('#zmDots');p.wait_for_timeout(100);t('widać tylko zaznaczone',a.ev(L)==['p1','p2'],a.ev(L));p.fill('.zmr[data-k=p1] input','12');p.wait_for_timeout(100);t('wpisana ilość zdejmuje kropkę, wiersz zostaje',a.ev("()=>[zmLeft(),zmDraft().items.p1.q]")==[['p2'],12] and a.ev(L)==['p1','p2'])
    p.click('#zmDots');p.wait_for_timeout(100);t('powrót do całej listy',len(a.ev(L))==4)
    a.ev("()=>{window.__c=[];window.confirm=m=>{__c.push(m);return false}}");p.click('#zmSaveB');p.wait_for_timeout(200);t('zapis ostrzega i pokazuje, co zostało','Mąka testowa 10kg' in a.ev("()=>__c[0]") and a.ev(L)==['p2'] and not any(k.startswith('ord/') for k in a.docs()))
    dot('p2');p.click('#zmSaveB');p.wait_for_timeout(400);o=[v for k,v in a.docs().items() if k.startswith('ord/')];t('bez kropek zapis bez pytania, kropek nie ma w zamówieniu',len(o)==1 and sorted(x['pid'] for x in o[0]['items'])==['p1','p4'] and a.ev("()=>__c.length")==1 and 'chk' not in o[0],o)
    t('mieści się w telefonie, bez błędów',a.ev("()=>document.documentElement.scrollWidth")<=390 and not a.err,a.err);a.br.close()
def telefon(pw):
    print('Nowe zamówienie w telefonie')
    D=dane()
    for i in('p1','p2','p3','p4'): D['products/'+i]['fav']=True
    a=App(pw,D,vp=(390,844),mobile=True);p=a.pg;a.ev("()=>setTab('zam')");p.wait_for_timeout(150);R=a.ev("()=>[...document.querySelectorAll('#zmRows .zmr')].map(e=>e.offsetHeight)");t('niskie wiersze, przyciski co najmniej 44 px',max(R)<=90 and a.ev("()=>[...document.querySelectorAll('#zmRows .zmq .b,#zmRows .zmd')].every(e=>e.offsetHeight>=44)"),R)
    p.click('.zmr[data-k=p1] [data-n="1"]');p.wait_for_timeout(100);h=a.ev("()=>$('zmBar').offsetHeight");t('pasek na dole nie zasłania listy',0<h<=125,h);t('uwaga schowana',not p.is_visible('#zmNote') and not p.is_visible('[data-act=zmClr]'))
    p.click('#zmMore');t('przycisk „Uwaga” ją otwiera',p.is_visible('#zmNote') and p.is_visible('[data-act=zmClr]') and a.ev("()=>document.activeElement.id")=='zmNote');p.fill('#zmNote','Na sobotę rano');p.reload();a.wait('document.getElementById("sbOv").classList.contains("hide")');a.ev("()=>setTab('zam')");p.wait_for_timeout(150);t('wpisana uwaga jest widoczna po odświeżeniu',p.is_visible('#zmNote') and p.input_value('#zmNote')=='Na sobotę rano')
    a.ev("()=>setSet('supC',{'Dostawca A':{m:'a@example.com',t:'600100200'}})");p.click('[data-act=zmShare]');p.wait_for_timeout(200);x=a.ev("()=>[...document.querySelectorAll('#zmOut a.b')].map(e=>[e.textContent,e.offsetHeight>=44,getComputedStyle(e).borderTopWidth])");t('E-mail, WhatsApp i SMS wyglądają jak przyciski',[i[0] for i in x]==['E-mail','WhatsApp','SMS'] and all(i[1] and i[2]=='1px' for i in x),x);p.click('[data-act=zmShare]')
    p.click('#zmSaveB');p.wait_for_timeout(400);o=[v for k,v in a.docs().items() if k.startswith('ord/')];t('uwaga zapisana z zamówieniem, pole znowu schowane',len(o)==1 and o[0]['note']=='Na sobotę rano' and not p.is_visible('#zmNote'),o);t('mieści się w telefonie, bez błędów i zmiennych globalnych',a.ev("()=>document.documentElement.scrollWidth")<=390 and a.ev("()=>typeof window.dn")=='undefined' and not a.err,a.err);a.br.close()
    a=App(pw,D);p=a.pg;a.ev("()=>setTab('zam')");p.click('.zmr[data-k=p1] [data-n="1"]');p.wait_for_timeout(100);t('na komputerze uwaga jest od razu',p.is_visible('#zmNote') and p.is_visible('[data-act=zmClr]') and not p.is_visible('#zmMore'));a.br.close()
def foodcost(pw):
    print('Food cost');a=App(pw,dane());p=a.pg;a.ev("setTab('fc')");c=lambda n:a.ev("n=>{const i=RECIPES.findIndex(r=>r.name===n),x=recipeCost(i);return{t:x.total,m:x.miss}}",n)
    # sos: 1 kg pomidorów po 5 zł przy wydajności 80% = 6,25; 92 g oleju = 0,1 l po 9,20 = 0,92; wychodzi 500 g
    t('półprodukt: odpad i gęstość oleju',near(c('SOS TEST')['t'],7.17),c('SOS TEST'));t('danie: 2,00 + 0,80 + 1,434',near(c('PIZZA TEST')['t'],4.234,.0005),c('PIZZA TEST'));x=a.ev("()=>{const x=dishRows().find(x=>x.r.name==='PIZZA TEST');return[x.net,x.fc]}");t('netto 20 zł, food cost 21,17%',near(x[0],20) and near(x[1],21.17),x)
    t('brak ilości to niepełny koszt',c('SAŁATKA TEST')['m']==1);T=a.ev("()=>{const T=fcTodo();return T.L.map(x=>[x.r.name,x.it.map(z=>z.g.label)])}");t('lista „do uzupełnienia”',T==[['SAŁATKA TEST',['Ser']]],T)
    p.click('[data-act=fcTab][data-k=todo]');p.fill('#fTop [data-act=lnQty]','50');p.press('#fTop [data-act=lnQty]','Tab');p.wait_for_timeout(200);t('po wpisaniu 50 g: 1,00 + 1,25',near(c('SAŁATKA TEST')['t'],2.25) and c('SAŁATKA TEST')['m']==0,c('SAŁATKA TEST'))
    a.ev("()=>{setSet('tgtC',{Pizza:20})}");F=a.ev("()=>fcFix(dishRows().find(x=>x.r.name==='PIZZA TEST'))");t('cel kategorii 20%: cena 23 zł',F and F[0]['t'].startswith('Cena 23 zł') and F[0]['fc']<=20,F);t('zmniejszona porcja też schodzi do celu',len(F)>1 and F[1]['fc']<=20.05,F)
    a.br.close();a=App(pw,dane(),date='2026-12-28T10:00:00');p=a.pg;a.ev("()=>setSet('rule','avg')");x=a.ev("unitInfo(effOffer(P.get('p1'),'m')).price");t('średnia z 30 dni: (18×10 + 20×10) / 20 = 19 zł',near(x,19),x);a.ev("()=>setSet('rule','main')");x=a.ev("unitInfo(effOffer(P.get('p1'),'m')).price");t('reguła domyślna: ostatnia cena 20 zł',near(x,20),x)
    a.ev("()=>{setTab('wyn');WYM='2026-12';render()}");m=a.ev("buyM('2026-12')");t('zakupy grudnia: żywność 715,40, opakowania 30',near(m['f'],10*18+10*20+5*40+2*9.2+20*5+17,.01) and near(m['c'],30),m);p.fill('#wyS','4320');p.press('#wyS','Tab');p.wait_for_timeout(150);t('sprzedaż 4320 brutto = 4000 netto',a.ev("salesN('2026-12')")==4000)
    p.set_input_files('#wyF',[{'name':'kasa.csv','mimeType':'text/csv','buffer':'Nazwa;Ilość;Wartość brutto\r\nPizza Test;100;2160,00\r\nPiwo;50;600,00'.encode('cp1250')}]);p.wait_for_timeout(300);s=a.ev("salesCalc('2026-12')");t('plik z kasy: danie i nieznana nazwa',s['q']=={'pizza_test':100} and near(s['net'],2000) and [u[0] for u in s['un']]==['Piwo'],s);t('bez błędów',not a.err,a.err);a.br.close()
def grafik(pw):
    print('Grafik');RUN="([js,sd])=>{const g=GR;g.S=g.up(JSON.parse(window.__b));const S=g.S,q=S.locs.r1,P=S.people;(new Function)"  # noqa
    a=App(pw,dane());p=a.pg;a.ev("()=>{setTab('graf');GR.ui.m='2027-01';GR.render()}");base=a.ev('JSON.stringify(GR.S)')
    def run(js):
        a.ev("b=>{GR.S=GR.up(JSON.parse(b))}",base);a.ev("()=>{const S=GR.S,q=S.locs.r1,P=S.people;"+js+"}");return a.ev("()=>{const r=GR.runAuto('r1','2027-01-01','2027-01-31',true,1),o={};for(const d of GR.inM('2027-01'))o[d]=Object.fromEntries(Object.entries(GR.sh(d,'r1')).map(([p,s])=>[p,[s.p,s.h,GR.realEnd(d,'r1',s)]]));return{e:r.empty.length,d:o,c:GR.checks('r1','2027-01').filter(x=>x.x).map(x=>x.v+x.x)}}")
    D=lambda r:[x for x in r['d'].values() if x];r=run('');t('30 dni po 3 osoby, Nowy Rok zamknięty, bez problemów',len(D(r))==30 and all(len(x)==3 for x in D(r)) and r['e']==0 and not[c for c in r['c'] if c[0]=='e'],r['c'][:3]);t('codziennie pizza i palniki',all({'ala','olek','max'}&set(x) and {'ewa','jan','ida','max'}&set(x) for x in D(r)))
    r=run("q.ru.push({id:'a',t:'max',n:1,p:['ewa','jan'],w:''})");t('nie razem',not any({'ewa','jan'}<=set(x) for x in D(r)));r=run("q.ru.push({id:'a',t:'with',a:'ida',p:['ewa'],w:''})");t('tylko razem z',all('ewa' in x for x in D(r) if 'ida' in x));r=run("P.ala.ry={n:2,f:2,d:'2027-01-02'}");t('rytm 2 na 2',all((int(d[8:])-2)%4<2 for d,x in r['d'].items() if 'ala' in x))
    r=run("P.ewa.wk=2");import datetime as dt;w={};[w.__setitem__(k,w.get(k,0)+1) for d,x in r['d'].items() if 'ewa' in x for k in[dt.date.fromisoformat(d).isocalendar()[1]]];t('najwyżej 2 w tygodniu',max(w.values())<=2,w);r=run("P.jan.mh=60");t('najwyżej 60 h',sum(x['jan'][2]-x['jan'][1] for x in D(r) if 'jan' in x)<=60);r=run("q.team.ida.to=20");t('kończy do 20',all(x['ida'][2]<=20 for x in D(r) if 'ida' in x))
    r=run("q.ty.push({k:'C',n:'krótka',s:'k',c:'#8e5bd0',e:['len',6]});q.team.ida.pos='C';for(const i of[0,1,2,3,4,5,6])q.tpl[i]=[...q.tpl[i],{p:'C',h:11}]");t('własny rodzaj zmiany, 6 h',all(x['ida'][0]=='C' and x['ida'][2]-x['ida'][1]==6 for x in D(r) if 'ida' in x) and any('ida' in x for x in D(r)));r=run("(S.months['2027-01']??={sh:{},day:{},off:{},rev:{}}).day={'2027-01-09':{r1:{t:[{p:'S',h:9},{p:'G',h:10},{p:'G',h:12},{p:'G',h:14}]}}}");t('jeden dzień z większą obsadą',len(r['d']['2027-01-09'])==4)
    a.ev("()=>{GR.mutate(()=>{GR.S.months['2027-01'].pub='2027-01-02'});GR.flush()}");p.wait_for_timeout(300);d=a.docs();e=d['graf/ekipa'];t('zatwierdzony grafik dla kucharzy bez stawek',any('z' in x for x in e['p']) and '"v"' not in json.dumps(e) and '40' not in json.dumps([x.get('r') for x in e['p']]));t('bez błędów',not a.err,a.err);a.br.close()
    c=App(pw,d,role='cook',vp=(390,844),mobile=True);p=c.pg;c.ev("setTab('dost')");p.wait_for_timeout(300);p.click('[data-act=avWho][data-p=ewa]');p.wait_for_timeout(300);x=p.locator('#dostBox').inner_text();t('kucharz widzi swoje zmiany','Najbliższa zmiana' in x and 'styczeń 2027' in x,x[:200]);t('mieści się w telefonie',c.ev('document.documentElement.scrollWidth')<=390);t('bez błędów',not c.err,c.err);c.br.close()
def role(pw):
    print('Role i zakładki')
    for r in('owner','viewer','cook'):
        a=App(pw,dane(),role=r);T=a.ev("Object.values(VG()).flat().map(x=>x[0])");bad=[]
        for z in T:
            a.ev('t=>setTab(t)',z);a.pg.wait_for_timeout(50)
            if a.ev("!!document.querySelector('.crash')"): bad.append(z)
        t(f'{r}: {len(T)} zakładek',not bad and not a.err,(bad,a.err));t(f'{r}: wynik i grafik ze stawkami '+('są' if r=='owner' else 'niedostępne'),('wyn' in T and 'graf' in T)==(r=='owner'));a.br.close()
FOTO="""async([rows,no,o])=>{/* rysuję zmyśloną fakturę i oddaję ją jako zdjęcie: przechył, cień, ciemny stół */
 const c=document.createElement('canvas');c.width=1654;c.height=2339;const x=c.getContext('2d'),R=(s,X,Y)=>{x.textAlign='right';x.fillText(s,X,Y);x.textAlign='left'};x.fillStyle='#fff';x.fillRect(0,0,1654,2339);x.fillStyle='#111';x.font='26px Arial';
 x.fillText('Hurtownia Testowa Sp. z o.o.',90,110);x.fillText('Data wystawienia: 04.01.2027',1130,110);x.font='bold 38px Arial';x.fillText('Faktura VAT nr '+no,90,230);x.font='bold 24px Arial';
 const K=[90,160,1010,1110,1290,1450,1560];['Lp.','Nazwa towaru'].forEach((s,i)=>x.fillText(s,K[i],330));['Ilość','J.m.','Cena netto','Wartość netto','VAT'].forEach((s,i)=>R(s,K[i+2],330));x.font='24px Arial';let y=380,sum=0;
 rows.forEach(([n,q,u,p],i)=>{const v=Math.round(q*p*100)/100;sum+=v;x.fillText(String(i+1),K[0],y);x.fillText(n,K[1],y);[String(q).replace('.',','),u,p.toFixed(2).replace('.',','),v.toFixed(2).replace('.',','),'5'].forEach((s,j)=>R(s,K[j+2],y));x.fillRect(80,y+14,1500,2);y+=52});
 if(!o.nosum)R('Razem netto: '+sum.toFixed(2).replace('.',','),1560,y+40);const d=document.createElement('canvas');d.width=2000;d.height=2700;const z=d.getContext('2d');z.fillStyle='#4a4038';z.fillRect(0,0,2000,2700);z.translate(1000,1350);z.rotate(o.a||.03);z.drawImage(c,-827,-1169);z.setTransform(1,0,0,1,0,0);const g=z.createLinearGradient(0,0,2000,2700);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.35)');z.fillStyle=g;z.fillRect(0,0,2000,2700);
 const b=await new Promise(r=>d.toBlob(r,'image/jpeg',.85));IMP=null;await impFiles([new File([b],'foto.jpg',{type:'image/jpeg'})]);return{bad:IMPBAD,v:(IMP||[]).map(v=>({no:v.no,d:v.date,skip:v.skip,chk:v.chk,L:v.lines.map(l=>[l.name,l.qty,l.unit,l.price,l.sel])}))}}"""
def zdjecia(pw):
    print('Zdjęcia i wpis z papieru')
    a=App(pw,dane());p=a.pg;a.ev("()=>setTab('invo')");R=[['Mąka pszenna 1 kg',10,'szt',3.2],['Parmezan 1 kg',1.25,'kg',61.4],['Oliwa z oliwek 5 l',2,'szt',148.9],['Rukola 500 g',7,'szt',9.35]]
    r=a.ev(FOTO,[R,'HT/7/2027',{}]);v=r['v'][0] if r['v'] else None;t('zdjęcie: numer, data i suma',v and v['no']=='HT/7/2027' and v['d']=='2027-01-04' and v['chk']['ok'] and not v['skip'],r);t('zdjęcie: ilości, jednostki i ceny',v and [x[1:4] for x in v['L']]==[x[1:] for x in R],v)
    r=a.ev(FOTO,[R[:2],'HT/8/2027',{'nosum':1,'a':-.02}]);v=r['v'][0] if r['v'] else None;t('zdjęcie bez sumy: nie wczytuję, dopóki ktoś nie sprawdzi',v and v['skip'] and not v['chk']['ok'],r)
    p.click('[data-act="fxOpen"]');p.fill('[data-fx=doc]','108,75');p.keyboard.press('Tab');p.wait_for_timeout(120);p.click('[data-act="fxOk"]');p.wait_for_timeout(200);t('po wpisaniu sumy z papieru: zgodna',a.ev("()=>IMP[0].chk.ok&&!IMP[0].skip"));p.click('[data-act="impCancel"]')
    p.click('[data-act="fxNew"]');p.wait_for_timeout(100);p.fill('[data-fx=sup]','Dostawca A');p.keyboard.press('Tab');p.wait_for_timeout(100);p.fill('[data-pick=fix]','Nowy towar');p.wait_for_timeout(150);p.click('#fixBox .pr button[data-nm]');p.wait_for_timeout(100);p.fill('.fxr [data-fx=qty]','4');p.keyboard.press('Tab');p.wait_for_timeout(80);p.fill('.fxr [data-fx=val]','50');p.keyboard.press('Tab');p.wait_for_timeout(100);p.click('[data-act="fxOk"]');p.wait_for_timeout(200)
    t('wpis z papieru: cena z wartości',a.ev("()=>IMP[0].lines[0].price===12.5&&IMP[0].man===1"));p.click('[data-act="impGo"]');a.wait('IMPRES');p.wait_for_timeout(700);t('wpis zapisany w bazie',any(k.startswith('invo/') for k in a.docs()));t('bez błędów strony',not a.err,a.err);a.br.close()
def przepisy(pw):
    print('Przepis z tekstu')
    a=App(pw,dane());p=a.pg;a.ev("()=>setTab('fc')")
    one="()=>EDIT&&({n:EDIT.name,L:EDIT.lines.map(l=>[l.label,l.qty,l.unit,l.pid]),t:EDIT.tech})"
    a.ev("x=>rcText(x)",'Sos próbny\nMąka – 100 g\nOlej – 2 łyżki\nCukier – 2 łyżki\nSól – do smaku\nPrzygotowanie:\n1. Wymieszać.');r=a.ev(one);t('składniki, łyżki płynu w ml, reszta do zważenia',r and r['L']==[['Mąka',100,'g',None],['Olej',30,'ml',None],['Cukier (2 łyżki)','','g',None],['Sól','','g','-']] and r['t']=='Wymieszać.',r)
    a.ev("()=>{EDIT=null}");a.ev("x=>rcText(x)",'SOS A\nSkładniki:\nMąka – 1 kg\nWoda – 0,5 l\nSposób przygotowania:\nWymieszać.\nPODANIE\nNa ciepło.\nSOS B\nSkładniki:\nJajka – 2 szt.\nMąka | 65 g\nSOS C\nSkładniki:\nMąka – 5–7 g');r=a.ev("()=>CARDS&&CARDS.map(x=>[x.c.name,x.c.lines.length,x.c.details.length])");t('trzy przepisy, podtytuł nie jest przepisem',r==[['SOS A',2,3],['SOS B',2,0],['SOS C',1,0]],r);t('zakres „5–7 g” to średnia',a.ev("()=>CARDS[2].c.lines[0].qty")==6);t('bez błędów strony',not a.err,a.err);a.br.close()
if __name__=='__main__':
    with sync_playwright() as pw:
        for f in(faktury,sezon,zamowienia,kropki,telefon,zdjecia,przepisy,foodcost,grafik,role): f(pw)
    print(f'\nRazem: {OK[0]} dobrze, {OK[1]} źle');sys.exit(1 if OK[1] else 0)
