# Walks the whole class with 100 bots and checks that the Projector never runs off the screen, at several window sizes.
# usage: python3 tests/projector_fit.py   -> prints any step/size where the page scrolls or something pokes out of the 16:9 stage
import asyncio, json, os, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
PORT=3902; KEY='FIT001'; BASE=f'http://127.0.0.1:{PORT}'
SIZES=[(1920,1080),(1366,768),(1280,720),(1366,625),(1024,768),(1280,1024)]
env=dict(os.environ,PORT=str(PORT),HOST_KEY=KEY,DATA_DIR='/tmp/pd-fit')
subprocess.run(['rm','-rf',env['DATA_DIR']]); os.makedirs('shots',exist_ok=True)
srv=subprocess.Popen(['node','server/server.js'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.STDOUT); time.sleep(1.2)
def host(m,*a):
    r=urllib.request.Request(BASE+'/api/host',data=json.dumps({'m':m,'a':list(a)}).encode(),headers={'content-type':'application/json','x-host-key':KEY}); return json.loads(urllib.request.urlopen(r).read())
def step(): return json.loads(urllib.request.urlopen(BASE+'/api/info').read())['step']
PROBE='''() => {
  const st = document.querySelector('.stage'), d = document.documentElement, bad = [];
  if (d.scrollHeight > innerHeight + 1 || d.scrollWidth > innerWidth + 1) bad.push('page scrolls ' + d.scrollWidth + 'x' + d.scrollHeight);
  if (!st) return bad;
  const s = st.getBoundingClientRect();
  if (s.bottom > innerHeight + 1 || s.right > innerWidth + 1) bad.push('stage off screen');
  for (const el of st.querySelectorAll('*')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.bottom > s.bottom + 2 || r.right > s.right + 2 || r.left < s.left - 2 || r.top < s.top - 2) { bad.push((el.className || el.tagName) + ' ' + Math.round(r.bottom - s.bottom) + 'px'); if (bad.length > 4) break; }
  }
  return bad;
}'''
async def main():
  fails={}
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    pages=[]
    for w,hh in SIZES:
      pg=await (await b.new_context(viewport={'width':w,'height':hh})).new_page(); await pg.goto(BASE+'/projector'); pages.append(((w,hh),pg))
    host('bots',100); host('speed',20)
    seen=set()
    for _ in range(400):
      sid=step()
      if sid not in seen:
        seen.add(sid); await asyncio.sleep(1.4)
        for (w,hh),pg in pages:
          bad=await pg.evaluate(PROBE)
          if os.environ.get('SHOTS') and (w,hh)==(1366,768): await pg.screenshot(path=f'shots/fitall-{sid}.png')
          if bad: fails.setdefault(sid,[]).append(f'{w}x{hh}: '+'; '.join(bad)); await pg.screenshot(path=f'shots/fit-{sid}-{w}x{hh}.png')
      if sid=='conclusion': break
      if sid in ('race.run',) : await asyncio.sleep(2.5)
      host('next'); await asyncio.sleep(0.25)
    await b.close()
  srv.terminate()
  print('steps checked', len(seen))
  for k,v in fails.items(): print(k, *v, sep='\n   ')
  print('FIT OK' if not fails else 'FIT FAIL')
asyncio.run(main())
