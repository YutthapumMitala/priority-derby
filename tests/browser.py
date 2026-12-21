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
    for c in ['bv','un','tu']: await tap(f'[data-act=pick][data-arg={c}]')
    await shot(pg,'p03-criteria'); await tap('[data-act=critOk]'); await pg.wait_for_timeout(600)
    await shot(pg,'p04-waiting'); await pj.wait_for_timeout(300); await shot(pj,'j01-lobby'); await shot(hp,'h01-lobby')
    key=lambda g: pg.evaluate(f"PD.answerKey(H.room.pack(H.player(),'{g}'))")
    # ---- MoSCoW: one touch drag, one mouse drag, the rest by tap-to-place
    await until('moscow.scenario'); await pg.wait_for_timeout(700); await shot(pg,'p05-scenario'); await shot(pj,'j02-scenario')
    await until('moscow.task'); await pg.wait_for_timeout(700)
    k=await key('moscow'); ids=list(k.keys())
    sy=await touch_drag(f'[data-drag="{ids[0]}"]','.bucket[data-drop="drop:'+k[ids[0]]+'"]')
    log.append(('touch-drag', await pg.evaluate(f"H.ui.placed.moscow['{ids[0]}']")))
    g=pg.locator(f'[data-drag="{ids[1]}"]').first; bx=await g.bounding_box(); tg=await pg.locator('.bucket[data-drop="drop:'+k[ids[1]]+'"]').first.bounding_box()
    await pg.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); await pg.mouse.down(); await pg.mouse.move(tg['x']+tg['width']/2,tg['y']+tg['height']/2,steps=12); await pg.mouse.up(); await pg.wait_for_timeout(300)
    log.append(('mouse-drag', await pg.evaluate(f"H.ui.placed.moscow['{ids[1]}']")))
    for cid in ids[2:]: await tap(f'[data-act=sel][data-arg="{cid}"]'); await tap(f'[data-drop="drop:{k[cid]}"] [data-act=drop]')
    await shot(pg,'p06-moscow'); await shot(pj,'j03-task'); await tap('[data-act=sendTask]')
    await until('moscow.rank'); await pg.wait_for_timeout(700)
    best=await pg.evaluate("(()=>{const p=H.player(),pk=H.room.pack(p,'moscow'),w={};p.crit.forEach((c,i)=>w[c]=3-i);const f=c=>Object.keys(w).reduce((s,k)=>s+w[k]*c.fit[k],0);return pk.cards.slice().sort((a,b)=>f(b)-f(a)).map(c=>c.id).slice(0,3)})()")
    for cid in [best[1],best[0],best[2]]: await tap(f'[data-act=rankPick][data-arg="{cid}"]')
    await tap('[data-act=rankMove][data-arg="1:-1"]'); log.append(('move-up', await pg.evaluate("H.ui.rank.moscow.join()")==','.join(best)))
    await shot(pg,'p07-rank'); await tap('[data-act=sendRank]')
    await until('moscow.open'); await pg.wait_for_timeout(700)
    await pg.fill('#ans-moscow','ระบบรับเงินต้องมีก่อน เพราะไม่มีแล้วขายไม่ได้ ส่วนเครื่องไอศกรีมรอได้'); await pg.dispatch_event('#ans-moscow','input'); await tap('[data-act=sendAns]')
    await pg.wait_for_timeout(1200); await shot(pg,'p08-open'); await shot(pj,'j04-wall-open')
    await until('moscow.reveal'); await pg.wait_for_timeout(900); await shot(pg,'p09-reveal'); await shot(pj,'j05-reveal'); await shot(hp,'h02-reveal')
    # ---- Kano, EVC, WSJF
    await until('kano.scenario'); await pg.wait_for_timeout(700); await shot(pg,'p10-kano-tutorial')
    await until('kano.task'); await pg.wait_for_timeout(700); k=await key('kano')
    LV=['dislike','live','neutral','expect','like']
    for n,(cid,v) in enumerate(k.items()):
      for side in (0,1):
        if n==0:  # slide the real range input on the first card
          sel=f'input[data-arg="{cid}:{side}"]'
          await pg.evaluate(f"(()=>{{const e=document.querySelector('{sel}');e.value={LV.index(v[side])};e.dispatchEvent(new Event('change',{{bubbles:true}}))}})()"); await pg.wait_for_timeout(150)
        else: await tap(f'[data-act=kanoSet][data-arg="{cid}:{side}:{LV.index(v[side])}"]')
    log.append(('kano-slider', await pg.evaluate(f"JSON.stringify(H.ui.placed.kano)")==json.dumps(k,separators=(',',':'),ensure_ascii=False) or await pg.evaluate("H.ui.placed.kano")))
    await shot(pg,'p11-kano'); await tap('[data-act=sendTask]')
    await until('evc.task'); await pg.wait_for_timeout(700); k=await key('evc')
    for cid,v in k.items(): await tap(f'[data-act=sel][data-arg="{cid}"]'); await tap(f'[data-drop="evcPut:{v}"] [data-act=evcPut]')
    await shot(pg,'p12-evc'); await tap('[data-act=sendTask]')
    await until('evc.reveal'); await pg.wait_for_timeout(800); await shot(pg,'p13-evc-reveal')
    log.append(('tech-kano-evc', await pg.evaluate("[H.player().games.kano.tech,H.player().games.evc.tech].join()")))
    await until('wsjf.task'); await pg.wait_for_timeout(700); k=await key('wsjf')
    order=sorted(k,key=lambda c:k[c]); first=order[1]; second=order[0]  # place 2 in the wrong order, fix with Move
    await tap(f'[data-act=sel][data-arg="{first}"]'); await tap('[data-drop="slot:0"] [data-act=slot]')
    await tap(f'[data-act=sel][data-arg="{second}"]'); await tap('[data-drop="slot:1"] [data-act=slot]')
    await tap('[data-act=slotMove][data-arg="1:-1"]')
    for cid in order[2:]: await tap(f'[data-act=sel][data-arg="{cid}"]'); await tap(f'[data-drop="slot:{k[cid]}"] [data-act=slot]')
    log.append(('wsjf-queue', await pg.evaluate("JSON.stringify(H.ui.placed.wsjf)")==json.dumps({c:k[c] for c in sorted(k,key=lambda c:k[c])},separators=(',',':')) or await pg.evaluate("H.ui.placed.wsjf")))
    await shot(pg,'p14-wsjf'); await tap('[data-act=sendTask]')
    await until('wall'); await pg.wait_for_timeout(900); await shot(pg,'p15-score'); await shot(pj,'j06-wall'); await shot(hp,'h03-wall')
    await until('top10'); await pg.wait_for_timeout(2200); await shot(pg,'p16-top10'); await shot(pj,'j07-derby')
    st=await pg.evaluate('H.player().status')
    await until('shop.open'); await pg.wait_for_timeout(700)
    await pg.locator('[data-act=buy]').first.click(); await pg.wait_for_timeout(900); await shot(pg,'p17-shop'); await shot(pj,'j08-shop')
    await until('auction.nitro'); await pg.wait_for_timeout(1500); await shot(pg,'p18-auction'); await shot(pj,'j09-auction'); await shot(hp,'h04-auction')
    await until('auction.grandstand'); await pg.wait_for_timeout(1200); await shot(pg,'p19-auction2')
    await until('race.brief'); await pg.wait_for_timeout(700)
    if st=='racer': await tap('[data-act=ready]')
    await pg.wait_for_timeout(500); await shot(pg,'p19b-lobby'); await shot(pj,'j09b-racer-lobby')
    await until('race.run'); await pg.wait_for_timeout(600)
    if st=='racer':
      for i in range(25): await pg.locator('[data-tap]').dispatch_event('pointerdown'); await pg.wait_for_timeout(60)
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
    me=await pg.evaluate('(()=>{const p=H.player(),R=H.room;return {status:p.status,gold:p.gold,total:R.total(p),games:Object.fromEntries(PD.GAME_IDS.map(g=>[g,p.games[g]&&[p.games[g].crit,p.games[g].tech,p.games[g].world]])),notes:p.notes.slice(-2).map(n=>n.text)}})()')
    print(json.dumps(me,ensure_ascii=False)); print('checks',log); print('errors',errs[:6])
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
