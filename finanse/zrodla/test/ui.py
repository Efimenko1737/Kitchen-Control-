import sys,time,json,os,subprocess
from playwright.sync_api import sync_playwright
OUT='/tmp/shots';os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen(['python3','-m','http.server','8099','-d','/home/claude/fin/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.6)
TABS={'dash':[],'docs':['todo','files','imp'],'inv':['zakup','sprz'],'bank':['ops','an','stm','acc'],'sale':['dni','cmp','items','parts','kasa'],'pay':['match','list','recv','cal','dbl'],'sup':['list','cmp','neg','kart'],'price':['list','map'],'cost':['mies','man','plans','str','maj'],'staff':[],'stock':['rec','cnt','use','waste','menu'],'ev':['pre','vou','evt'],'fin':['pnl','mies','cmp','bil','cf','vat','bep','chan','mkt'],'plan':['bud','ebud','f13','f12','sc','sim'],'rep':['rap','al','act'],'set':['org','cel','cat','rul','per','usr','his','kop'],'help':[]}
try:
  with sync_playwright() as p:
    b=p.chromium.launch();errs=[]
    for w,h,nm in((1440,900,'d'),(390,844,'m')):
      pg=b.new_page(viewport={'width':w,'height':h});pg.on('console',lambda m:errs.append((nm,m.type,m.text)) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:errs.append((nm,'pageerror',str(e))))
      pg.goto('http://localhost:8099/');pg.wait_for_selector('[data-a=wDemo]');pg.screenshot(path=f'{OUT}/{nm}_start.png');pg.click('[data-a=wDemo]');pg.wait_for_selector('.kpis')
      for m,ts in TABS.items():
        for t in(ts or['']):
          t0=time.time();pg.evaluate("([m,t])=>go(m,t)",[m,t]);dt=time.time()-t0
          bad=pg.evaluate("()=>{const x=[...document.querySelectorAll('#main .note.bad')].map(e=>e.textContent).filter(t=>/napotkał błąd/.test(t));const u=/undefined|NaN|\\[object/.exec(document.getElementById('main').innerText);const ov=document.documentElement.scrollWidth-innerWidth;return [x,u&&document.getElementById('main').innerText.substr(Math.max(0,u.index-60),120),ov]}")
          if bad[0] or bad[1] or bad[2]>1 or dt>.7: print(nm,m,t,round(dt,2),bad)
          if nm=='d' or m in('dash','docs','inv','fin','pay','sale','rep','plan'): pg.screenshot(path=f'{OUT}/{nm}_{m}_{t}.png',full_page=(nm=='d'))
      pg.close()
    print('błędy konsoli:',errs[:12])
    b.close()
finally: srv.kill()
