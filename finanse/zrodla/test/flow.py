import sys,time,json,os,subprocess
from playwright.sync_api import sync_playwright
D='/tmp/smp/';ok=0;bad=[]
def T(n,c,i=''):
    global ok
    if c: ok+=1
    else: bad.append((n,i));print('ŹLE',n,i)
srv=subprocess.Popen(['python3','-m','http.server','8099','-d','/home/claude/fin/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();cx=b.new_context(viewport={'width':1440,'height':900},accept_downloads=True);pg=cx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);reqs=[];pg.on('request',lambda r:reqs.append(r.url))
    E=lambda s,*a:pg.evaluate(s,*a)
    pg.goto('http://localhost:8099/');pg.click('[data-a=wLoc]');pg.wait_for_selector('#rN');pg.fill('#rF','Testowa sp. z o.o.');pg.fill('#rN','1111111111');pg.click('[data-a=wRestOk]');pg.wait_for_selector('#app:not([hidden])')
    T('start lokalny',E("()=>rows('places').length===2&&rows('cats').length>30"));T('pusta baza: ekran startowy',pg.locator('text=Zacznij tutaj').count()==1)
    def up(*f,t=60000):
        E("()=>go('docs','todo')");pg.set_input_files('#drop input',[D+x for x in f]);pg.wait_for_timeout(300);pg.wait_for_function("()=>document.getElementById('busy').hidden",timeout=t);pg.wait_for_timeout(200)
    # KSeF + ZIP
    up('2222222222-20261110-AAAAAA-BBBBBB-01.xml','ksef_paczka.zip');I=E("()=>rows('invoices').map(i=>({no:i.no,k:i.kind,t:i.typ,g:i.gross,n:i.net,v:i.vat,p:nm('places',i.place_id),c:i.cat_id,st:i.st,ks:i.ksef,s:i.src,pa:i.partner,chk:i.chk}))")
    M={i['no']:i for i in I};T('4 faktury',len(I)==4,I);a=M.get('FV/11/2026/101',{});T('KSeF kwoty',a.get('g')==1222.68 and a.get('n')==1148 and a.get('v')==74.68,a);T('restauracja z adresu',a.get('p')=='Via Vittoria' and M['FV/11/2026/140']['p']=='Siesta Nuova',(a.get('p'),M['FV/11/2026/140']['p']));T('numer KSeF z nazwy pliku',a.get('ks')=='2222222222-20261110-AAAAAA-BBBBBB-01',a.get('ks'));T('korekta',M['KOR/11/2026/3']['t']=='KOR' and M['KOR/11/2026/3']['g']==-73.29,M['KOR/11/2026/3']);T('faktura sprzedaży rozpoznana',M['FS/2026/11/7']['k']=='sprz',M['FS/2026/11/7']);T('kategoria towar',a.get('c')=='c_food',a.get('c'))
    T('pozycje: chemia osobno',E("()=>rows('lines').some(l=>/zmywarki/.test(l.name)&&l.cat_id==='c_pack')"));T('jednostki',E("()=>{const l=rows('lines').find(l=>/Oliwa/.test(l.name));return l.base===10&&l.bunit==='l'}"))
    up('2222222222-20261110-AAAAAA-BBBBBB-01.xml');T('ten sam plik pominięty',pg.locator('dialog >> text=Pominięte duplikaty').count()==1 and E("()=>rows('invoices').length")==4);E("()=>DLS.slice().forEach(d=>d.close())")
    # PDF i zdjęcie
    up('zielony.pdf');z=E("()=>{const i=rows('invoices').find(i=>i.no==='7788/2026');return i&&{...i,L:of('lines','invoice_id',i.id)}}");T('PDF nagłówek',z and z['gross']==288.02 and z['nip']=='3333333333' and z['issue']=='2026-11-12' and z['due']=='2026-11-26',z);T('PDF pozycje',z and len(z['L'])==3 and z['L'][0]['qty']==12.5 and z['L'][0]['price']==9.4 and abs(sum(l['net'] for l in z['L'])-274.3)<.01,z and z['L']);T('PDF restauracja',z and E("i=>nm('places',i)",z['place_id'])=='Siesta Nuova')
    t0=time.time();up('zdjecie.png',t=120000);o=E("()=>{const i=rows('invoices').find(i=>i.src==='ocr');return i&&{...i,L:of('lines','invoice_id',i.id)}}");print('OCR',round(time.time()-t0,1),'s',o and (o['no'],o['partner'],o['nip'],o['issue'],o['gross'],[(l['name'],l['qty'],l['net']) for l in o['L']],o['chk']));T('OCR zdjęcie',o and o['gross']==288.02 and o['nip']=='3333333333',o)
    T('nic nie wychodzi na zewnątrz',all(r.startswith(('http://localhost:8099','blob:','data:')) for r in reqs),[r for r in reqs if not r.startswith(('http://localhost:8099','blob:','data:'))])
    # zatwierdzanie
    E("()=>go('docs','todo')");pg.click('[data-a=selOk]');n=E("()=>GS.do_zatwierdzenia.sel.size");pg.click('[data-a=apprSel]');pg.wait_for_timeout(300);T('zbiorcze zatwierdzenie',n>=4 and E("()=>rows('invoices').filter(i=>i.st==='ok').length")==n,n);T('kontrahent raz',E("()=>rows('partners').filter(p=>p.nip==='2222222222').length")==1,E("()=>rows('partners').map(p=>p.name)"))
    E("()=>invDlg(rows('invoices').find(i=>i.src==='ocr').id)");pg.wait_for_selector('dialog .orig');pg.screenshot(path='/tmp/shots/f_inv.png');pg.click('dialog [data-ap]');pg.wait_for_timeout(300);T('zatwierdzenie z okna',E("()=>rows('invoices').find(i=>i.src==='ocr').st")=='ok',pg.inner_text('#toast'))
    # bank
    up('wyciag.sta','camt.xml');T('2 wyciągi w kolejce',E("()=>QUE.length")==2);T('saldo się zgadza',pg.locator('.card.q >> text=saldo się zgadza').count()==2);pg.screenshot(path='/tmp/shots/f_bank.png');pg.locator('[data-a=qbank]').first.click();pg.wait_for_timeout(300);pg.locator('[data-a=qbank]').first.click();pg.wait_for_timeout(300);T('operacje',E("()=>rows('tx').length")==7,E("()=>rows('tx').length"));T('rachunki utworzone',E("()=>rows('accounts').length")==2)
    c=E("()=>rows('tx').map(t=>[t.title,t.cat_id,t.incost])");T('kategorie operacji',[x[1] for x in c if 'kart' in x[0]]==['c_karty'] and [x for x in c if 'ZUS' in x[0]][0][1]=='c_zus' and [x for x in c if 'prowadzenie' in x[0]][0][1:]==['c_bank',True],c)
    up('wyciag.sta');T('ten sam wyciąg pominięty',E("()=>QUE.length")==0);E("()=>DLS.slice().forEach(d=>d.close())")
    s=E("()=>suggest().map(s=>[s.conf,s.why,s.tx.amount,s.L.map(q=>[q.i.no,q.a])])");print(json.dumps(s,ensure_ascii=False));T('dopasowania',len(s)==4 and sorted(x[0] for x in s)==['pewne','pewne','pewne','prawdopodobne'],s)
    E("()=>go('pay','match')");pg.click('[data-a=sgAll]');pg.click('#askOk');pg.wait_for_timeout(300);T('opłacone',E("()=>['FV/11/2026/101','FV/11/2026/140','KOR/11/2026/3','FS/2026/11/7'].map(n=>openA(rows('invoices').find(i=>i.no===n)))")==[0,0,0,0],E("()=>['FV/11/2026/101','FV/11/2026/140','KOR/11/2026/3','FS/2026/11/7'].map(n=>openA(rows('invoices').find(i=>i.no===n)))"))
    if E("()=>suggest().length"): pg.locator('[data-a=sgOk]').first.click();pg.wait_for_timeout(200)
    T('płatność częściowa',E("()=>invSt(rows('invoices').find(i=>i.no==='7788/2026'))[0].startsWith('częściowo')&&Math.abs(openA(rows('invoices').find(i=>i.no==='7788/2026'))-65.88)<.001"),E("()=>invSt(rows('invoices').find(i=>i.no==='7788/2026'))"))
    # POS xlsx, csv z rachunkami, dbf, dania, płace
    up('pos.xlsx');q=E("()=>QUE[0]&&({k:QUE[0].kind,m:QUE[0].map,n:tabRows(QUE[0]).O.length,b:tabRows(QUE[0]).bad})");T('POS rozpoznany',q and q['k']=='sales' and q['n']==60 and not q['b'],q);pg.screenshot(path='/tmp/shots/f_tab.png');pg.click('[data-a=qtab]');pg.wait_for_timeout(400);T('60 dni sprzedaży',E("()=>rows('sales').length")==60 and E("()=>rows('sales').filter(s=>nm('places',s.place_id)==='Via Vittoria').length")==30,E("()=>rows('sales').length"));T('kwoty POS',E("()=>{const s=rows('sales').find(s=>s.d==='2026-11-09'&&nm('places',s.place_id)==='Via Vittoria');return s.gross===9333&&s.fiscal===9283&&s.receipts===80}"),E("()=>rows('sales').find(s=>s.d==='2026-11-09')"))
    up('pos.xlsx');E("()=>DLS.slice().forEach(d=>d.close())");T('szablon zapamiętany',E("()=>rows('templates').length")==1)
    up('rachunki.csv');q=E("()=>({k:QUE[0].kind,m:QUE[0].map})");E("()=>{QUE[0].pl=rows('places')[0].id;render()}");r=E("()=>tabRows(QUE[0])");print(json.dumps(r,ensure_ascii=False)[:500],q);T('rachunki do dni',len(r['O'])==2 and r['O'][0]['receipts']==6 and r['O'][0]['gross']==624 and r['O'][0]['cash']==210 and r['O'][0]['card']==414,r['O'][:1]);pg.click('[data-a=qtab]');pg.wait_for_timeout(300)
    up('towary.dbf');q=E("()=>QUE[0]&&({k:QUE[0].kind,m:QUE[0].map,r:QUE[0].R})");print(json.dumps(q,ensure_ascii=False));T('DBF',q and q['k']=='items' and 'Żurek śląski' in json.dumps(q['r'],ensure_ascii=False),q);E("()=>{QUE.length=0;render()}")
    up('dania.csv');E("()=>{QUE[0].pl=rows('places')[0].id;render()}");q=E("()=>({k:QUE[0].kind,p:QUE[0].per,r:tabRows(QUE[0])})");T('dania z okresem',q['k']=='items' and q['p']==['2026-11-01','2026-11-30'] and len(q['r']['O'])==2 and q['r']['O'][0]['net']==13333.33,q);pg.click('[data-a=qtab]');pg.wait_for_timeout(300)
    up('place.csv');q=E("()=>({k:QUE[0].kind,r:tabRows(QUE[0])})");T('płace',q['k']=='payroll' and [o['amount'] for o in q['r']['O']]==[52000,31500.5,40000] and q['r']['O'][0]['month']=='2026-11',q);pg.click('[data-a=qtab]');pg.wait_for_timeout(300);T('koszty pracy zapisane',E("()=>pnl('2026-11','all').staff")==123500.5)
    # wynik: liczony niezależnie w Pythonie
    import datetime as dt
    S={'z':0,'s':0}
    for d in range(1,31):
        for l,k in(('z',1),('s',.6)): g=round((9000+d*37)*k,2);S[l]+=round(g/1.1,2)
    r=E("()=>{const o=pnl('2026-11','all');return[o.s.net,o.g.food,o.g.pack,o.staff,o.g.fees,o.ebitda,o.s.off]}");print(r);food=round(20*31.2+4*107+10*34.9+2*190-2*34.9+274.3*2,2);T('sprzedaż netto',abs(r[0]-round(S['z']+S['s'],2))<.02,(r[0],S));T('towar kuchnia',abs(r[1]-food)<.011,(r[1],food));T('chemia osobno',r[2]==96);T('opłata bankowa z wyciągu',r[4]==89,r[4]);T('EBITDA',abs(r[5]-(S['z']+S['s']-food-96-123500.5-89))<.05,r[5])
    # zamknięty miesiąc
    E("()=>{S.m='2026-11';go('set','per')}");
    pg.locator('tr:has-text("listopad 2026") [data-a=perT]').first.click();pg.click('#askOk');pg.wait_for_timeout(300);T('miesiąc zamknięty',E("()=>isClosed(rows('places')[0].id,'2026-11')"));E("async()=>{const i=rows('invoices').find(i=>i.no==='FV/11/2026/101');return await save([upd('invoices',i.id,{note:'x'})],'','t')}");T('blokada zamkniętego',E("()=>!rows('invoices').find(i=>i.no==='FV/11/2026/101').note") and 'zamknięty' in pg.inner_text('#toast'),pg.inner_text('#toast'))
    pg.locator('tr:has-text("listopad 2026") [data-a=perT]').first.click();pg.fill('#askW','spóźniona faktura');pg.click('#askOk');pg.wait_for_timeout(300);T('otwarcie z powodem',not E("()=>isClosed(rows('places')[0].id,'2026-11')"))
    # cofnięcie importu i przywrócenie
    n=E("()=>rows('sales').length");E("()=>go('docs','imp')");pg.locator('tr:has-text("pos.xlsx") [data-a=undo]').click();pg.fill('#askW','test');pg.click('#askOk');pg.wait_for_timeout(400);T('import cofnięty',E("()=>rows('sales').length")==n-60)
    E("()=>go('set','his')");pg.wait_for_selector('#his table');T('historia',pg.locator('#his tr').count()>20);pg.locator('#his tr:has-text("dzień sprzedaży") [data-a=rest]').first.click();pg.click('#askOk');pg.wait_for_timeout(400);T('przywrócono dzień',E("()=>rows('sales').length")==n-59,E("()=>rows('sales').length"))
    # kopia i odtworzenie
    E("()=>go('set','kop')")
    with pg.expect_download() as di: pg.click('[data-a=bkOut]')
    di.value.save_as('/tmp/bk.json');J=json.load(open('/tmp/bk.json'));T('kopia z oryginałami',len(J['files'])>=6 and len(J['t']['invoices'])==6,(len(J['files']),len(J['t']['invoices'])));cnt={k:len(v) for k,v in J['t'].items()}
    with pg.expect_download() as di: pg.click('[data-a=bkXls]')
    di.value.save_as('/tmp/bk.xlsx');T('excel',os.path.getsize('/tmp/bk.xlsx')>8000)
    pg.reload();pg.wait_for_selector('#app:not([hidden])');T('dane po odświeżeniu',E("()=>rows('invoices').length")==6 and E("async()=>!!(await ST.file(rows('files')[0].id))"))
    cx2=b.new_context();p2=cx2.new_page();p2.on('pageerror',lambda e:errs.append('p2 '+str(e)));p2.goto('http://localhost:8099/');p2.click('[data-a=wLoc]');p2.wait_for_selector('#rN');
    p2.evaluate("()=>begin()");p2.evaluate("()=>go('set','kop')");p2.set_input_files('input[data-c=bkIn]','/tmp/bk.json');p2.click('#askOk');p2.wait_for_timeout(1500);c2=p2.evaluate("()=>Object.fromEntries(Object.keys(T).map(t=>[t,DB[t].size]))");T('odtworzenie: te same liczby',all(c2[k]==v for k,v in cnt.items()),{k:(v,c2[k]) for k,v in cnt.items() if c2[k]!=v});T('odtworzenie: ten sam wynik',p2.evaluate("()=>pnl('2026-11','all').ebitda")==E("()=>pnl('2026-11','all').ebitda"));T('odtworzenie: oryginał',p2.evaluate("async()=>(await ST.file(rows('files')[0].id)).length>100"))
    E("()=>go('dash')");pg.wait_for_timeout(200);pg.screenshot(path='/tmp/shots/f_dash.png',full_page=True)
    print('błędy konsoli',errs[:8])
    b.close()
finally: srv.kill()
print('przebieg:',ok,'ok,',len(bad),'źle')
