import sys,time,json,os,subprocess,urllib.request
from playwright.sync_api import sync_playwright
D='/tmp/smp/';ok=0;bad=[]
def T(n,c,i=''):
    global ok
    if c: ok+=1
    else: bad.append(n);print('ŹLE',n,str(i)[:400])
subprocess.run('cd test && bash stack.sh >/dev/null 2>&1',shell=True,timeout=100)
AN=json.load(urllib.request.urlopen('http://localhost:3002/anon'))['anon']
def sql(q): return subprocess.run(['psql','-h','/tmp','-p','5544','-U','postgres','-At','-c',q],capture_output=True,text=True).stdout.strip()
srv=subprocess.Popen(['python3','-m','http.server','8099','-d','/home/claude/fin/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    def page(n):
        c=b.new_context(viewport={'width':1280,'height':860},accept_downloads=True);g=c.new_page();g.on('pageerror',lambda e:errs.append(n+': '+str(e)));g.goto('http://localhost:8099/');return g
    o=page('own');o.click('[data-a=w1]');o.screenshot(path='/tmp/shots/w1.png');o.click('[data-a=w2]');T('kod SQL w kreatorze',o.input_value('#sqlT').strip()==open('baza.sql').read().strip());o.screenshot(path='/tmp/shots/w2.png');o.click('[data-a=w3]')
    # klucz tajny odrzucony
    import base64;sk='x.'+base64.urlsafe_b64encode(b'{"role":"service_role"}').decode().rstrip('=')+'.y'*12
    o.fill('#cU','http://localhost:3002');o.fill('#cK',sk);o.click('[data-a=w3ok]');o.wait_for_timeout(200);T('klucz service_role odrzucony i wyczyszczony','tajny' in o.inner_text('#cE') and o.input_value('#cK')=='',o.inner_text('#cE'))
    o.fill('#cK','eyJzbGFi.zły.klucz.aaaaaaaaaaaaaaaa');o.click('[data-a=w3ok]');o.wait_for_timeout(900);T('zły klucz: komunikat',o.locator('#cE .note').count()==1,o.inner_text('#start')[:200])
    o.fill('#cK',AN);o.click('[data-a=w3ok]');o.wait_for_selector('#aE');T('połączono, krok konta',o.locator('text=Utwórz swoje konto').count()==1)
    o.fill('#aE','szef@test.pl');o.fill('#aP','bardzodlugie1');o.click('[data-a=aUp]');o.wait_for_selector('#rN',timeout=15000);o.fill('#rF','Testowa sp. z o.o.');o.fill('#rN','1111111111');o.click('[data-a=wRestOk]');o.wait_for_selector('#app:not([hidden])',timeout=15000);T('właściciel',sql("select role from members")=='owner' and sql('select count(*) from cats')=='39' and sql('select count(*) from places')=='2')
    E=o.evaluate
    def up(g,*f):
        g.evaluate("()=>go('docs','todo')");g.set_input_files('#drop input',[D+x for x in f]);g.wait_for_timeout(300);g.wait_for_function("()=>document.getElementById('busy').hidden",timeout=60000);g.wait_for_timeout(700)
    up(o,'2222222222-20261110-AAAAAA-BBBBBB-01.xml','ksef_paczka.zip','zielony.pdf');T('5 faktur w bazie',sql('select count(*) from invoices')=='5',sql('select count(*) from invoices'));T('oryginał w bazie',int(sql('select min(length(data)) from files'))>500)
    o.click('[data-a=selOk]');o.click('[data-a=apprSel]');o.wait_for_timeout(700);T('zatwierdzone',int(sql("select count(*) from invoices where st='ok'"))>=4,o.inner_text('#toast'))
    up(o,'wyciag.sta','pos.xlsx','place.csv');o.locator('[data-a=qbank]').first.click();o.wait_for_timeout(900)
    for _ in range(2): o.locator('[data-a=qtab]').first.click();o.wait_for_timeout(1200)
    T('bank, sprzedaż, płace w bazie',(sql('select count(*) from tx'),sql('select count(*) from sales'),sql('select count(*) from costs'))==('5','60','3'),(sql('select count(*) from tx'),sql('select count(*) from sales'),sql('select count(*) from costs'),o.inner_text('#toast')))
    E("()=>go('pay','match')");o.click('[data-a=sgAll]');o.click('#askOk');o.wait_for_timeout(800);T('płatności połączone',sql('select count(*) from links')=='3',sql('select count(*) from links'))
    v=E("()=>pnl('2026-11','all').ebitda")
    # zaproszenia
    def inv(role,pl=None):
        E("()=>go('set','usr')");o.wait_for_selector('#inR');o.select_option('#inR',role)
        if pl: o.select_option('#inP',label=pl)
        o.click('[data-a=inv1]');o.wait_for_selector('dialog textarea');t=o.input_value('dialog textarea');E("()=>dx()");return t
    def join(n,mail,msg):
        g=page(n);g.click('[data-a=wInv]');g.fill('#iM',msg);g.click('[data-a=wInvOk]');g.wait_for_selector('#aE');g.fill('#aE',mail);g.fill('#aP','haslohaslo1');g.click('[data-a=aUp]');g.wait_for_selector('#app:not([hidden])',timeout=15000);return g
    mA=inv('acc');mM=inv('mgr','Siesta Nuova');mV=inv('view');o.wait_for_timeout(400);T('3 zaproszenia',sql('select count(*) from invites')=='3')
    a=join('acc','ksieg@test.pl',mA);m=join('mgr','men@test.pl',mM);w=join('view','wsp@test.pl',mV);T('role',sql("select string_agg(role,',' order by role) from members")=='acc,mgr,owner,view',sql("select string_agg(role,',' order by role) from members"));T('kody zużyte',sql('select count(*) from invites')=='0')
    T('księgowa widzi ten sam wynik',a.evaluate("()=>pnl('2026-11','all').ebitda")==v);T('wspólnik widzi wynik',w.evaluate("()=>pnl('2026-11','all').ebitda")==v)
    # wspólnik nic nie zmieni
    w.evaluate("()=>save([ins('partners',{name:'X'})],'')");w.wait_for_timeout(300);T('wspólnik bez zapisu',sql("select count(*) from partners where name='X'")=='0');T('wspólnik: brak przycisku dodawania',w.evaluate("()=>{go('cost','man');return document.querySelectorAll('[data-a=add]').length}")==0);r=w.evaluate("async()=>{const x=await ST.sb.rpc('app_write',{ops:[{t:'partners',op:'ins',row:{id:'hack',name:'H'}}],why:null});return x.error&&x.error.code}");T('wspólnik: baza odmawia',r=='42501',r)
    # menedżer
    T('menedżer: moduły',m.evaluate("()=>mods().map(x=>x[0]).join()")=='docs,inv,sale,staff,stock,ev',m.evaluate("()=>mods().map(x=>x[0]).join()"));z=m.evaluate("()=>[rows('tx').length,rows('costs').length,rows('budgets').length,[...new Set(rows('sales').map(s=>nm('places',s.place_id)))].join(),[...new Set(rows('invoices').map(s=>nm('places',s.place_id)))].join()]");T('menedżer: tylko swoje',z==[0,0,0,'Siesta Nuova','Siesta Nuova'],z)
    for mod in ['docs','inv','sale','staff','stock','ev','help']:
        m.evaluate("x=>go(x)",mod);t=m.inner_text('#main');T('menedżer ekran '+mod,'napotkał błąd' not in t and 'undefined' not in t and 'NaN' not in t,t[:150])
    m.screenshot(path='/tmp/shots/mgr.png');up(m,'zdjecie.png');T('menedżer: wgrał zdjęcie jako szkic',sql("select st||place_id from invoices where src='ocr'")==('draft'+E("()=>rows('places').find(p=>p.short==='Siesta Nuova').id")),(sql("select st,place_id from invoices where src='ocr'"),m.inner_text('#toast')))
    m.evaluate("()=>save([ins('sales',{place_id:ST.place,d:'2026-12-01',gross:5000,net:4545.45,vat:454.55,st:'ok'})],'Zapisano')");m.wait_for_timeout(500);T('menedżer: dodał dzień',sql("select count(*) from sales where d='2026-12-01'")=='1')
    # odświeżanie u właściciela
    E("()=>ST.sync().then(()=>render())");o.wait_for_timeout(800);T('właściciel widzi dane menedżera',E("()=>rows('sales').some(s=>s.d==='2026-12-01')&&rows('invoices').some(i=>i.src==='ocr')"))
    # konflikt: dwie osoby zmieniają tę samą fakturę
    a.evaluate("()=>ST.sync()");a.wait_for_timeout(600);E("()=>{const i=rows('invoices').find(i=>i.no==='FV/11/2026/101');return save([upd('invoices',i.id,{note:'właściciel'})],'','a')}");o.wait_for_timeout(400);a.evaluate("()=>{const i=rows('invoices').find(i=>i.no==='FV/11/2026/101');return save([upd('invoices',i.id,{note:'księgowa'})],'','b')}");a.wait_for_timeout(900);T('konflikt zatrzymany',sql("select note from invoices where no='FV/11/2026/101'")=='właściciel' and 'Ktoś zmienił' in a.inner_text('#toast'),a.inner_text('#toast'));T('po konflikcie świeże dane',a.evaluate("()=>rows('invoices').find(i=>i.no==='FV/11/2026/101').note")=='właściciel')
    # usunięcie widoczne u drugiej osoby
    E("()=>{const s=rows('sales').find(s=>s.d==='2026-12-01');return save([del('sales',s.id)],'','test usunięcia')}");o.wait_for_timeout(400);a.evaluate("()=>ST.sync()");a.wait_for_timeout(800);T('usunięcie dociera',not a.evaluate("()=>rows('sales').some(s=>s.d==='2026-12-01')"))
    # historia i przywracanie, cofnięcie importu
    E("()=>go('set','his')");o.wait_for_selector('#his table');T('historia z autorem',o.locator('#his tr:has-text("men@test.pl")').count()>0);o.locator('#his tr:has-text("test usunięcia") [data-a=rest]').first.click();o.click('#askOk');o.wait_for_timeout(900);T('przywrócenie usuniętego',sql("select count(*) from sales where d='2026-12-01'")=='1',o.inner_text('#toast'))
    E("()=>go('docs','imp')");o.locator('tr:has-text("pos.xlsx") [data-a=undo]').click();o.fill('#askW','test');o.click('#askOk');o.wait_for_timeout(1200);T('cofnięcie importu w bazie',sql("select count(*) from sales")=='1' and E("()=>rows('sales').length")==1,(sql("select count(*) from sales"),E("()=>rows('sales').length")))
    # podgląd oryginału z bazy
    E("()=>invDlg(rows('invoices').find(i=>i.no==='7788/2026').id)");o.wait_for_selector('dialog canvas.orig',timeout=15000);T('oryginał PDF z bazy',True);E("()=>dx()")
    # odebranie dostępu
    E("()=>go('set','usr')");o.wait_for_selector('[data-a=usrDel]');o.locator('tr:has-text("wsp@test.pl") [data-a=usrDel]').click();o.click('#askOk');o.wait_for_timeout(600);T('dostęp odebrany',sql('select count(*) from members')=='3');T('po odebraniu nic nie widzi',w.evaluate("async()=>(await ST.sb.from('invoices').select('id')).data.length")==0)
    # obca osoba bez zaproszenia
    q=page('obcy');q.evaluate("c=>{localStorage.setItem('fin_conn',JSON.stringify(c))}",{'u':'http://localhost:3002','k':AN});q.reload();q.wait_for_selector('#aE');q.fill('#aE','obcy@test.pl');q.fill('#aP','haslohaslo1');q.click('[data-a=aUp]');q.wait_for_selector('#iC');T('obcy: tylko pole na kod',True);q.fill('#iC','zlykod');q.click('[data-a=iOk]');q.wait_for_timeout(700);T('zły kod',q.locator('text=Kod jest nieprawidłowy').count()==1,q.inner_text('#start')[:200])
    # przeniesienie kopii z komputera do bazy
    E("()=>go('set','kop')");o.set_input_files('input[data-c=bkIn]','/tmp/bk.json');o.wait_for_selector('#askOk');o.click('#askOk');o.wait_for_timeout(5000);print('kopia do bazy:',o.inner_text('#toast'))
    n=json.load(open('/tmp/bk.json'));T('kopia lokalna trafiła do bazy',all(int(sql(f'select count(*) from {t} where id=any(array[{",".join(chr(39)+r["id"]+chr(39) for r in n["t"][t])}])'))==len(n['t'][t]) for t in ('files','products','lines','links','costs') if n['t'][t]),o.inner_text('#toast'));T('restauracje się nie zdublowały',sql('select count(*) from places')=='2' and sql('select count(*) from firms')=='1',sql('select name from places'))
    o.reload();o.wait_for_selector('#app:not([hidden])',timeout=20000);T('po odświeżeniu nadal zalogowany',E("()=>ST.role")=='owner')
    print('błędy',errs[:6]);b.close()
finally: srv.kill()
print('chmura:',ok,'ok,',len(bad),'źle')
