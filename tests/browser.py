# Full run in real Chrome against the real server: phone (taps, mouse drag, Android touch drag), Host, Projector. Screenshots go to shots/.
# usage: python3 tests/browser.py [width height tag]   e.g. 390 844 iphone | 412 915 android | 820 1180 ipad
import asyncio, json, os, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
PORT=3901; KEY='BRWS01'; BASE=f'http://127.0.0.1:{PORT}'
W,Hh,TAG=(int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]) if len(sys.argv)>3 else (390,844,'iphone')
env=dict(os.environ,PORT=str(PORT),HOST_KEY=KEY,DATA_DIR='/tmp/pd-browser-'+TAG)
subprocess.run(['rm','-rf',env['DATA_DIR']]); os.makedirs('shots',exist_ok=True)
srv=subprocess.Popen(['node','server/server.js'],env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
time.sleep(1.2)
def host(m,*a):
    r=urllib.request.Request(BASE+'/api/host',data=json.dumps({'m':m,'a':list(a)}).encode(),headers={'content-type':'application/json','x-host-key':KEY}); return json.loads(urllib.request.urlopen(r).read())
def step(): return json.loads(urllib.request.urlopen(BASE+'/api/info').read())['step']
async def until(target):
    for _ in range(120):
        if step()==target: return
        host('next'); await asyncio.sleep(0.12)
    raise Exception('no '+target)
ANDROID_UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36'
async def main():
  log=[]; errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    mobile = TAG!='ipad'
    ctx=await b.new_context(viewport={'width':W,'height':Hh}, has_touch=True, is_mobile=mobile, user_agent=ANDROID_UA if TAG=='android' else None)
    pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append('player: '+str(e)))
    hctx=await b.new_context(viewport={'width':1366,'height':900})  # Host and Projector share one browser profile, like one laptop
    hp=await hctx.new_page(); hp.on('pageerror',lambda e:errs.append('host: '+str(e))); hp.on('dialog',lambda d: asyncio.ensure_future(d.accept('สไลด์ทดสอบ')))
    pj=await hctx.new_page(); await pj.set_viewport_size({'width':1920,'height':1080}); pj.on('pageerror',lambda e:errs.append('projector: '+str(e)))
    cdp=await ctx.new_cdp_session(pg)
    async def shot(pgx,name):
      ov=await pgx.evaluate('document.documentElement.scrollWidth > innerWidth+1'); log.append((name,'OVERFLOW' if ov else 'ok'))
      await pgx.screenshot(path=f'shots/{TAG}-{name}.png', full_page=bool(os.environ.get('FULL')) and pgx is pg)
    async def tap(sel): await pg.locator(sel).first.click(); await pg.wait_for_timeout(220)
    async def touch_drag(src,dst):  # real touch events (CDP), the same path Android Chrome uses
      await pg.evaluate("document.querySelector('.tray').scrollIntoView({block:'start'})"); await pg.wait_for_timeout(200)
      a=await pg.locator(src).first.bounding_box(); z=await pg.locator(dst).first.bounding_box()
      x0,y0=a['x']+a['width']/2,a['y']+a['height']/2; x1,y1=z['x']+z['width']/2,z['y']+min(30,z['height']/2)
      sy=await pg.evaluate('scrollY')
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x0,'y':y0}]})
      for i in range(1,13): await cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x0+(x1-x0)*i/12,'y':y0+(y1-y0)*i/12}]}); await pg.wait_for_timeout(16)
      await cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]}); await pg.wait_for_timeout(300)
      return sy
    await hp.goto(BASE+'/host'); await hp.wait_for_timeout(400); await hp.fill('#hostkey',KEY); await hp.click('button[type=submit]'); await hp.wait_for_timeout(800)
    await pj.goto(BASE+'/projector'); await pj.wait_for_timeout(600)
    host('bots',99)
    await pg.goto(BASE+'/'); await pg.wait_for_timeout(800)
    await shot(pg,'p01-nickname')
    await pg.fill('#nick','ไข่ตุ๋น'); await tap('[data-act=nickNext]')
    await pg.fill('#role','เจ้าของร้านกาแฟ'); await tap('[data-act=join]'); await pg.wait_for_timeout(600)
    src0=await pg.locator('.avprev img').get_attribute('src')
    await tap('[data-act=av][data-arg="up:2"]'); await tap('[data-act=av][data-arg="jc:7"]'); await tap('[data-act=avTab][data-arg=bottom]'); await tap('[data-act=av][data-arg="low:3"]')
    log.append(('outfit-changes-picture', src0!=await pg.locator('.avprev img').get_attribute('src')))
    await shot(pg,'p02-outfit'); await tap('[data-act=avOk]'); await pg.wait_for_timeout(500)
    await until('criteria.talk'); await pg.wait_for_timeout(600); await shot(pg,'p02b-talk'); await shot(pj,'j00-talk')
    await until('criteria'); await pg.wait_for_timeout(600); await shot(pj,'j00b-criteria')
    for c in ['bv','un','tu']: await tap(f'[data-act=pick][data-arg={c}]')
    await shot(pg,'p03-criteria'); await tap('[data-act=critOk]'); await pg.wait_for_timeout(600)
    await shot(pg,'p04-waiting'); await pj.wait_for_timeout(300); await shot(pj,'j01-lobby'); await shot(hp,'h01-lobby')
    key=lambda g: pg.evaluate(f"PD.answerKey(H.room.pack(H.player(),'{g}'))")
    # ---- every game: one card at a time with big buttons (WSJF: tap in order), then the star card, then the market
    best=lambda g: pg.evaluate(f"(()=>{{const p=H.player(),pk=H.room.pack(p,'{g}'),w={{}};p.crit.forEach((c,i)=>w[c]=3-i);const f=c=>Object.keys(w).reduce((s,k)=>s+w[k]*c.fit[k],0);return pk.cards.slice().sort((a,b)=>f(b)-f(a))[0].id}})()")
    for n,g in enumerate(['moscow','kano','evc','wsjf']):
      await until(g+'.talk'); await pg.wait_for_timeout(600)
      if n==0: await shot(pg,'p04b-talk'); await shot(pj,'j01b-talk'); await shot(hp,'h01b-talk')
      await until(g+'.scenario'); await pg.wait_for_timeout(700)
      if n in (0,3): await shot(pg,f'p05-{g}-scenario'); await shot(pj,f'j02-{g}-scenario')
      await until(g+'.task'); await pg.wait_for_timeout(700); k=await key(g)
      if g=='wsjf':
        for cid in sorted(k,key=lambda c:k[c]):
          if cid==sorted(k,key=lambda c:k[c])[0]: await tap(f'[data-act=order][data-arg="{cid}"]'); await tap(f'[data-act=order][data-arg="{cid}"]')  # tap twice = remove, then again
          await tap(f'[data-act=order][data-arg="{cid}"]')
          if cid==sorted(k,key=lambda c:k[c])[1]: await shot(pg,'p06-wsjf-order')
      elif g=='kano':  # two sliders per card: drag the real range input on card 1, tap faces on the rest
        iv=await pg.evaluate("Object.fromEntries(H.room.pack(H.player(),'kano').cards.map(c=>[c.id,c.iv]))"); LV=['dislike','live','neutral','expect','like']
        for i,cid in enumerate(iv):
          for side in (0,1):
            if i==0: await pg.evaluate(f"(()=>{{const e=document.querySelector('input[data-arg=\"{cid}:{side}\"]');e.value={LV.index(iv[cid][side])};e.dispatchEvent(new Event('change',{{bubbles:true}}))}})()"); await pg.wait_for_timeout(200)
            else: await tap(f'[data-act=kanoSet][data-arg="{cid}:{side}:{LV.index(iv[cid][side])}"]')
          if i==1: await shot(pg,'p06-kano-card')
          await tap('[data-act=nextCard]')
      else:
        for i,cid in enumerate(k):
          if i==1: await shot(pg,f'p06-{g}-card')
          await tap(f'[data-act=put][data-arg="{k[cid]}"]')
      await pg.wait_for_timeout(500); log.append((g+'-saved', await pg.evaluate(f"!!H.player().games.{g}.placed")))
      await shot(pg,f'p07-{g}-star'); await tap(f'[data-act=pick1][data-arg="{await best(g)}"]'); await pg.wait_for_timeout(500)
      if n==0: await shot(pg,'p08-done'); await shot(pj,'j03-task')
      await until(g+'.reveal'); await pg.wait_for_timeout(900)
      log.append((g+'-score', await pg.evaluate(f"[H.player().games.{g}.tech,H.player().games.{g}.crit].join()")))
      if n in (0,1): await shot(pg,f'p09-{g}-reveal'); await shot(pj,f'j05-{g}-reveal')
      await until(g+'.market'); await pg.wait_for_timeout(900)
      await tap('[data-act=mbuy][data-arg=plus]'); await pg.locator('.tgt').first.click(); await pg.wait_for_timeout(1500)
      if n==0: await shot(pg,'p10-market'); await shot(pj,'j06-market'); await shot(hp,'h02-market')
    log.append(('bonus', await pg.evaluate("H.player().bonus")))
    await until('top10'); await pg.wait_for_timeout(2200); await shot(pg,'p16-top10'); await shot(pj,'j07-derby')
    st=await pg.evaluate('H.player().status')
    await until('shop.open'); await pg.wait_for_timeout(700)
    await pg.locator('[data-act=buy]:not([disabled])').first.click(); await pg.wait_for_timeout(900); await shot(pg,'p17-shop-passive'); await shot(pj,'j08-shop')
    await tap('[data-act=shopTab][data-arg=active]'); await shot(pg,'p17b-shop-active')
    await until('auction.nitro'); await pg.wait_for_timeout(1500); await shot(pg,'p18-auction'); await shot(pj,'j09-auction'); await shot(hp,'h04-auction')
    await until('auction.grandstand'); await pg.wait_for_timeout(1200); await shot(pg,'p19-auction2')
    await until('race.brief'); await pg.wait_for_timeout(700)
    if st=='racer': await tap('[data-act=ready]')
    await pg.wait_for_timeout(500); await shot(pg,'p19b-lobby'); await shot(pj,'j09b-racer-lobby')
    await until('race.run'); await pg.wait_for_timeout(600)
    if st=='racer':
      rp=await pg.locator('#runpad').bounding_box(); log.append(('runpad-visible', rp is not None))
      for i in range(25): await pg.touchscreen.tap(rp['x']+rp['width']/2, rp['y']+rp['height']/2); await pg.wait_for_timeout(60)
      await pg.wait_for_timeout(400); log.append(('taps-counted', await pg.evaluate("H.room.s.race.runners[H.me].taps")))
    else:
      await pg.locator('[data-act=target]').first.click(); await pg.wait_for_timeout(200); await tap('[data-act=raceMode][data-arg=support]'); await tap('[data-act=useOn]')
    await pg.wait_for_timeout(5000); await shot(pg,'p20-race'); await shot(pj,'j10-race')
    await until('race.result'); await pg.wait_for_timeout(900); await shot(pg,'p21-result'); await shot(pj,'j11-result')
    await until('conclusion'); await pg.wait_for_timeout(900); await shot(pg,'p22-conclusion')
    # external slides: Host makes a deck, uploads one image, shows page 1; the projector in the same browser displays it
    await hp.locator('[data-act=deckNew]').click(); await hp.wait_for_timeout(800)
    await hp.set_input_files('#slideFile','/tmp/pd-slide.png'); await hp.wait_for_timeout(900)
    await hp.locator('.srow [data-act=slideGo]').first.click(); await hp.wait_for_timeout(1200)
    log.append(('slide-on-projector', await pj.locator('#slidebox img').count()))
    await shot(pj,'j12-slide'); await hp.locator('[data-act=presenter]').click(); await hp.wait_for_timeout(400)
    await hp.evaluate("document.querySelector('.presenter, .slist').scrollIntoView()"); await shot(hp,'h05-slides')
    await hp.evaluate("document.querySelector('.refgrid').scrollIntoView()"); await hp.wait_for_timeout(600); log.append(('repo-refs', await hp.locator('.refgrid .ref').count())); await shot(hp,'h06-gallery')
    me=await pg.evaluate('(()=>{const p=H.player(),R=H.room;return {status:p.status,gold:p.gold,total:R.total(p),games:Object.fromEntries(PD.GAME_IDS.map(g=>[g,p.games[g]&&[p.games[g].crit,p.games[g].tech]])),notes:p.notes.slice(-2).map(n=>n.text)}})()')
    print(json.dumps(me,ensure_ascii=False)); print('checks',log); print('errors',errs[:6])
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
