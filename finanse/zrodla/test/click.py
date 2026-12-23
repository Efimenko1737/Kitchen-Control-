import time,json,os,subprocess
from playwright.sync_api import sync_playwright
ok=0;bad=[]
def T(n,c,i=''):
    global ok
    if c: ok+=1
    else: bad.append(n);print('ŹLE',n,str(i)[:400])
srv=subprocess.Popen(['python3','-m','http.server','8099','-d','/home/claude/fin/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
try:
  with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for W,H in((1360,900),(390,844)):
      c=b.new_context(viewport={'width':W,'height':H},accept_downloads=True,has_touch=W<500);pg=c.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None);E=pg.evaluate;pg.goto('http://localhost:8099/');pg.click('[data-a=wDemo]');pg.wait_for_selector('.kpis');G=lambda m,k='':(E("([m,k])=>go(m,k)",[m,k]),pg.wait_for_timeout(60));X=lambda:E("()=>DLS.slice().forEach(d=>d.close())");n=f'{W}: '
      # każde okno edycji
      for t in E("()=>Object.keys(T).filter(t=>rows(t).length&&!['settings','batches','files','links','lines','periods','templates','sale_items','sale_parts','budgets'].includes(t))"):
          E("t=>A.ed(null,{t,id:rows(t)[0].id})",t);pg.wait_for_timeout(40);d=pg.locator('dialog');T(n+'okno '+t,d.count()==1);tx=d.last.inner_text() if d.count() else '';T(n+'okno '+t+' treść','undefined' not in tx and 'NaN' not in tx and '[object' not in tx,tx[:200]);ov=E("()=>{const d=dTop();return d?d.scrollWidth-d.clientWidth:0}");T(n+'okno '+t+' szerokość',ov<=1,ov);X()
      # dodaj koszt z podziałem kwotowym
      G('cost','man');pg.locator('[data-a=add]:has-text("Dodaj inny koszt")').click();f=pg.locator('dialog');f.locator('[name=name]').fill('Test podziału');f.locator('[name=amount]').fill('1 000,00');f.locator('[name=cat_id]').select_option('c_other');f.locator('[data-sp=p1]').fill('250');f.locator('[data-sp=p2]').fill('700');f.locator('[data-ok]').click();pg.wait_for_timeout(100);T(n+'zły podział zatrzymany','Podział' in pg.inner_text('#toast'));f.locator('[data-sp=p2]').fill('750');f.locator('[data-ok]').click();pg.wait_for_timeout(150);T(n+'podział kwotowy → %',E("()=>{const c=rows('costs').find(c=>c.name==='Test podziału');return c&&c.amount===1000&&c.split.p1===25&&c.split.p2===75}"),E("()=>rows('costs').find(c=>c.name==='Test podziału')"))
      # zmiana ceny czynszu wymaga powodu
      E("()=>invDlg(rows('invoices').find(i=>i.partner_id==='s4'&&!isClosed(i.place_id,mOf(i.issue))).id)");pg.wait_for_timeout(200);pg.fill('dialog [name=note]','uwaga');pg.click('dialog [data-sv]');pg.wait_for_timeout(100);T(n+'powód wymagany','powód' in pg.inner_text('#toast'));pg.fill('dialog [data-why]','test');pg.click('dialog [data-sv]');pg.wait_for_timeout(200);T(n+'zapis z powodem',pg.locator('dialog').count()==0 and E("()=>rows('invoices').some(i=>i.note==='uwaga')"))
      # nowa faktura ręcznie z pozycją
      G('inv','zakup');pg.click('[data-a=newInv]');pg.wait_for_selector('dialog .lns');pg.fill('dialog [name=no]','RECZNA/1');pg.fill('dialog [name=partner]','Nowy Dostawca Test');pg.fill('dialog [name=net]','100');pg.fill('dialog [name=vat]','23');T(n+'brutto samo się liczy',pg.input_value('dialog [name=gross]')=='123');pg.click('dialog [data-la]');r=pg.locator('dialog .lns tbody tr').last;r.locator('[data-l=name]').fill('Serwetki 100 szt');r.locator('[data-l=qty]').fill('2');r.locator('[data-l=price]').fill('50');r.locator('[data-l=rate]').fill('23');T(n+'wartość pozycji',r.locator('[data-l=net]').input_value()=='100');pg.select_option('dialog .fm [name=cat_id]','c_pack');pg.click('dialog [data-ap]');pg.wait_for_timeout(250);T(n+'faktura ręczna zatwierdzona',E("()=>{const i=rows('invoices').find(i=>i.no==='RECZNA/1');return i&&i.st==='ok'&&i.gross===123&&rows('partners').some(p=>p.name==='Nowy Dostawca Test')&&of('lines','invoice_id',i.id).length===1}"),pg.inner_text('#toast'))
      # receptura
      G('stock','rec');pg.click('[data-a=newRec]');pg.fill('dialog [name=name]','Test danie');pg.fill('dialog [name=gross]','54');pg.click('dialog [data-ra]');pg.select_option('dialog [data-rb] [data-k=p]','pr_mozz');pg.fill('dialog [data-rb] [data-k=q]','0,2');pg.wait_for_timeout(50);tx=pg.inner_text('dialog [data-rs]');T(n+'koszt porcji na żywo','Koszt porcji' in tx and '%' in tx,tx);pg.click('dialog [data-ok]');pg.wait_for_timeout(150);T(n+'receptura zapisana',E("()=>rows('recipes').some(r=>r.name==='Test danie'&&r.items.length===1&&r.items[0].q===.2)"))
      E("()=>A.ed(null,{t:'recipes',id:rows('recipes').find(r=>r.name==='Test danie').id})");pg.fill('dialog [data-rb] [data-k=q]','0,3');pg.click('dialog [data-ok]');pg.wait_for_timeout(150);T(n+'zmiana samego składnika',E("()=>rows('recipes').find(r=>r.name==='Test danie').items[0].q")==.3)
      # inwentaryzacja
      G('stock','cnt');pg.click('[data-a=newStk]');pg.select_option('dialog [name=place_id]','p1');pg.fill('dialog [name=d]','2026-12-15');pg.click('dialog [data-ra]');pg.select_option('dialog [data-rb] [data-k=p]','pr_mozz');pg.fill('dialog [data-rb] [data-k=q]','10');pg.wait_for_timeout(50);T(n+'wartość spisu z ceny',float(pg.input_value('dialog [name=value]').replace(',','.'))>250,pg.input_value('dialog [name=value]'));pg.click('dialog [data-ok]');pg.wait_for_timeout(150);T(n+'spis zapisany',E("()=>rows('stocks').some(s=>s.d==='2026-12-15'&&s.items.length===1)"),pg.inner_text('#toast'))
      # operacja: kategoria, reguła, połączenie z fakturą
      E("()=>txDlg(rows('tx').find(t=>t.partner==='Demo Kwiaciarnia').id)");pg.select_option('dialog [name=cat_id]','c_other');pg.click('dialog [data-a=mkRule]');pg.wait_for_timeout(60);pg.locator('dialog').last.locator('[data-ok]').click();pg.wait_for_timeout(150);T(n+'reguła z operacji',E("()=>rows('rules').some(r=>r.pat==='Demo Kwiaciarnia'&&r.cat_id==='c_other'&&r.side==='out')"));pg.fill('dialog [name=_why]','kwiaty');pg.click('dialog [data-ok]');pg.wait_for_timeout(150);T(n+'kategoria operacji',E("()=>rows('tx').find(t=>t.partner==='Demo Kwiaciarnia').cat_id")=='c_other');E("()=>txDlg(rows('tx').find(t=>t.partner==='Demo Montaż').id)");pg.click('dialog [data-a=pickInv]');pg.wait_for_timeout(80);pg.locator('dialog').last.locator('[data-a=lnk]').first.click();pg.wait_for_timeout(150);T(n+'ręczne połączenie',E("()=>of('links','tx_id',rows('tx').find(t=>t.partner==='Demo Montaż').id).length")==1)
      # dopasowanie hurtem, alarm → działanie, symulator, budżet, cele
      G('pay','match');k=E("()=>suggest().length");pg.click('[data-a=sgAll]');pg.click('#askOk');pg.wait_for_timeout(250);T(n+'wszystkie pewne',E("()=>suggest().filter(s=>s.conf==='pewne').length")==0,k)
      G('dash');pg.locator('[data-a=alAct]').first.click();pg.fill('dialog [name=who]','Anna');pg.click('dialog [data-ok]');pg.wait_for_timeout(150);T(n+'działanie z alarmu',E("()=>rows('actions').some(a=>a.akey&&a.who==='Anna')"))
      G('plan','sim');E("()=>{const e=document.querySelector('[data-f=p]');e.value=5;e.dispatchEvent(new Event('input',{bubbles:true}))}");T(n+'symulator',E("()=>{const o=pnl(S.m,S.pl);return Math.abs(simR(o,S.sim).e-(o.ebitda+o.sales*.05))<.05}"))
      E("()=>{S.pl='p1';go('plan','ebud')}");e=pg.locator('[data-c=bud]').first;e.fill('123456');e.press('Tab');pg.wait_for_timeout(150);T(n+'budżet zapisany',E("()=>rows('budgets').some(b=>b.amount===123456)"));E("()=>{S.pl='all'}");G('set','cel');pg.fill('[data-c=tgt][data-f=labor]','36');pg.press('[data-c=tgt][data-f=labor]','Tab');pg.wait_for_timeout(120);T(n+'cel zapisany',E("()=>TGT().labor")==36)
      # produkty: przypisanie nazwy
      G('price','map');u=pg.locator('[data-a=mapOne]');T(n+'nazwy bez produktu',u.count()>0);u.first.click();pg.click('dialog [data-ok]');pg.wait_for_timeout(250);T(n+'przypisano nazwę',pg.locator('dialog').count()==0,pg.inner_text('#toast'))
      # raporty i eksport
      for r in('day','week','month','year','part'):
          G('rep','rap');pg.select_option('[data-c=rt]',r);pg.wait_for_timeout(60);tx=pg.inner_text('article');T(n+'raport '+r,'DEMONSTRACYJNE' in tx and 'NaN' not in tx and 'undefined' not in tx and pg.locator('article section').count()>2,tx[:100])
          with pg.expect_download() as d: pg.click('[data-a=rxls]')
          d.value.save_as(f'/tmp/rep_{r}.xlsx');T(n+'excel '+r,os.path.getsize(f'/tmp/rep_{r}.xlsx')>5000)
      with pg.expect_download() as d: pg.click('[data-a=rcsv]')
      d.value.save_as('/tmp/rep.csv');T(n+'csv',open('/tmp/rep.csv',encoding='utf-8-sig').read().count('\n')>20)
      if W>500: pg.select_option('[data-c=rt]','month');pg.pdf(path='/tmp/rep.pdf',format='A4',print_background=True)
      # wyszukiwanie i sortowanie
      G('inv','zakup');pg.fill('[data-gq]','zielony');pg.wait_for_timeout(260);t=pg.locator('.gb tbody tr').count();T(n+'wyszukiwanie',0<t<30 and all('Zielony' in x for x in pg.locator('.gb tbody tr').all_inner_texts()));
      if W>500: pg.click('[data-gs][data-k=net]');v=[E("s=>pn(s)",x) for x in pg.locator('.gb tbody tr td:nth-child(5)').all_inner_texts()];T(n+'sortowanie',v==sorted(v,reverse=True),v[:5])
      # telefon: menu
      if W<500: pg.click('.burger');pg.wait_for_timeout(300);pg.screenshot(path='/tmp/shots/m_menu.png');pg.click('#nav [data-m=sale]');T(n+'menu telefonu',pg.inner_text('#ttl')=='Sprzedaż POS' and not E("()=>document.body.classList.contains('nav')"))
      c.close()
    print('błędy konsoli',list(set(errs))[:8]);b.close()
finally: srv.kill()
print('klikanie:',ok,'ok,',len(bad),'źle')
