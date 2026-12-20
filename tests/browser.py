# Full run in real browsers against the real server: phone (clicks + drag), Host, Projector. Screenshots go to shots/.
import asyncio, json, os, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
PORT=3901; KEY='BRWS01'; BASE=f'http://127.0.0.1:{PORT}'
W,Hh,TAG=(int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]) if len(sys.argv)>3 else (390,844,'iphone')
env=dict(os.environ,PORT=str(PORT),HOST_KEY=KEY,DATA_DIR='/tmp/pd-browser-'+TAG)
subprocess.run(['rm','-rf',env['DATA_DIR']])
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
async def main():
  log=[]; errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pg=await b.new_page(viewport={'width':W,'height':Hh}, has_touch=False)
    pg.on('pageerror',lambda e:errs.append('player: '+str(e)))
    hp=await b.new_page(viewport={'width':1366,'height':900}); hp.on('pageerror',lambda e:errs.append('host: '+str(e)))
    pj=await b.new_page(viewport={'width':1920,'height':1080}); pj.on('pageerror',lambda e:errs.append('projector: '+str(e)))
    async def shot(pgx,name):
      ov=await pgx.evaluate('document.documentElement.scrollWidth > innerWidth+1'); log.append((name,'OVERFLOW' if ov else 'ok'))
      await pgx.screenshot(path=f'shots/{TAG}-{name}.png')
    async def click(sel): await pg.locator(sel).first.click(); await pg.wait_for_timeout(250)
    await hp.goto(BASE+'/host'); await hp.wait_for_timeout(400); await hp.fill('#hostkey',KEY); await hp.click('button[type=submit]'); await hp.wait_for_timeout(800)
    await pj.goto(BASE+'/projector'); await pj.wait_for_timeout(600)
    host('bots',99)
    await pg.goto(BASE+'/'); await pg.wait_for_timeout(800)
    await shot(pg,'p01-nickname')
    await pg.fill('#nick','ไข่ตุ๋น'); await click('[data-act=nickNext]')
    await pg.fill('#role','สัตวแพทย์ประจำสนาม'); await click('[data-act=join]'); await pg.wait_for_timeout(600)
    for c in ['bv','un','tu']: await click(f'[data-act=pick][data-arg={c}]')
    await shot(pg,'p02-criteria'); await click('[data-act=critOk]'); await pg.wait_for_timeout(500)
    await click('[data-act=av][data-arg="style:2"]'); await click('[data-act=av][data-arg="acc:3"]'); await click('[data-act=pose][data-arg=run]')
    await pg.wait_for_timeout(500); await shot(pg,'p03-avatar'); await click('[data-act=avOk]'); await pg.wait_for_timeout(600)
    await pj.wait_for_timeout(300); await shot(pj,'j01-lobby'); await shot(hp,'h01-lobby')
    await until('moscow.task'); await pg.wait_for_timeout(700)
    # real drag: grip of card m1 onto the Must bucket
    g=pg.locator('[data-drag=m1]').first; bx=await g.bounding_box(); tgt=await pg.locator('[data-drop="drop:M"]').first.bounding_box()
    await pg.mouse.move(bx['x']+bx['width']/2,bx['y']+bx['height']/2); await pg.mouse.down(); await pg.mouse.move(tgt['x']+40,tgt['y']+30,steps=12); await pg.mouse.up(); await pg.wait_for_timeout(300)
    dragged=await pg.evaluate("H.ui.placed.moscow && H.ui.placed.moscow.m1"); log.append(('drag-m1-to-M',dragged))
    for cid,k in [('m2','M'),('m3','S'),('m4','C')]: await click(f'[data-act=sel][data-arg={cid}]'); await click(f'[data-drop="drop:{k}"] [data-act=drop]')
    await shot(pg,'p04-moscow'); await click('[data-act=sendTask]'); await pg.wait_for_timeout(400)
    await until('moscow.rank'); await pg.wait_for_timeout(700)
    for cid in ['m2','m1','m3']: await click(f'[data-act=rankPick][data-arg={cid}]')
    await click('[data-act=sendRank]')
    await until('moscow.open'); await pg.wait_for_timeout(700)
    await pg.fill('#ans-moscow','ระบบยืนยันตัวตนต้องมีก่อน เพราะไม่มีแล้วแข่งไม่ได้เลย สกินม้าเลื่อนไปก่อน'); await click('[data-act=sendAns]'); await pg.wait_for_timeout(900)
    await shot(pg,'p05-open-bonus'); await shot(pj,'j02-open'); 
    await until('moscow.reveal'); await pg.wait_for_timeout(900); await shot(pg,'p06-reveal'); await shot(pj,'j03-reveal'); await shot(hp,'h02-reveal')
    await until('top10'); await pg.wait_for_timeout(900); await shot(pg,'p07-top10'); await shot(pj,'j04-top10')
    st=await pg.evaluate('H.player().status')
    if st=='nonracer': await click('[data-act=side][data-arg=saboteur]')
    await until('world'); await pg.wait_for_timeout(900); await shot(pg,'p08-world'); await pj.wait_for_timeout(4500); await shot(pj,'j05-world')
    await until('alloc'); await pg.wait_for_timeout(800)
    await pg.locator('[data-act=bud]').first.click(); await pg.wait_for_timeout(200); await pg.locator('[data-act=bud]').last.click(); await pg.wait_for_timeout(200)
    await shot(pg,'p09-alloc'); await click('[data-act=sendBudget]')
    await until('shop.open'); await pg.wait_for_timeout(700)
    await pg.locator('[data-act=buy]').first.click(); await pg.wait_for_timeout(900); await shot(pg,'p10-shop'); await shot(pj,'j06-shop')
    await until('auction.nitro'); await pg.wait_for_timeout(1500); await shot(pg,'p11-auction'); await shot(pj,'j07-auction'); await shot(hp,'h03-auction')
    await until('race.run'); await pg.wait_for_timeout(600)
    if st=='racer':
      for i in range(25): await pg.locator('[data-tap]').dispatch_event('pointerdown'); await pg.wait_for_timeout(60)
    else:
      await click('[data-act=raceItem]'); await pg.locator('[data-act=target]').first.click(); await pg.wait_for_timeout(200); await click('[data-act=useItem]')
    await pg.wait_for_timeout(5000); await shot(pg,'p12-race'); await shot(pj,'j08-race'); await shot(hp,'h04-race')
    await until('race.result'); await pg.wait_for_timeout(900); await shot(pg,'p13-result'); await shot(pj,'j09-result')
    await until('conclusion'); await pg.wait_for_timeout(900); await shot(pg,'p14-conclusion'); await shot(pj,'j10-conclusion')
    me=await pg.evaluate('(()=>{const p=H.player(),R=H.room;return {status:p.status,side:p.side,total:R.total(p),moscow:p.games.moscow,notes:p.notes.slice(-3).map(n=>n.text)}})()')
    print(json.dumps(me,ensure_ascii=False)); print('checks',log); print('errors',errs[:6])
    await b.close()
try: asyncio.run(main())
finally: srv.terminate()
