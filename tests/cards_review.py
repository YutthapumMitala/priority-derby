# Card-art review run: real server + real browser, full-page shots of every technique's cards on a phone size,
# plus the projector. Usage: python3 tests/cards_review.py 390 844 iphone   (shots go to shots/review-<tag>-*.png)
import asyncio, json, os, subprocess, sys, time, urllib.request
from playwright.async_api import async_playwright
PORT = 3902; KEY = 'REVIEW'; BASE = f'http://127.0.0.1:{PORT}'
W, Hh, TAG = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (390, 844, 'iphone')
env = dict(os.environ, PORT=str(PORT), HOST_KEY=KEY, DATA_DIR='/tmp/pd-review-' + TAG)
subprocess.run(['rm', '-rf', env['DATA_DIR']])
srv = subprocess.Popen(['node', 'server/server.js'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
time.sleep(1.2)
def host(m, *a):
    r = urllib.request.Request(BASE + '/api/host', data=json.dumps({'m': m, 'a': list(a)}).encode(), headers={'content-type': 'application/json', 'x-host-key': KEY})
    return json.loads(urllib.request.urlopen(r).read())
def step(): return json.loads(urllib.request.urlopen(BASE + '/api/info').read())['step']
async def until(target):
    for _ in range(160):
        if step() == target: return
        host('next'); await asyncio.sleep(0.1)
    raise Exception('no ' + target)

async def main():
    log, errs = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': W, 'height': Hh}); pg.on('pageerror', lambda e: errs.append('phone: ' + str(e)))
        pj = await b.new_page(viewport={'width': 1920, 'height': 1080}); pj.on('pageerror', lambda e: errs.append('projector: ' + str(e)))
        async def shot(x, name, full=True):
            ov = await x.evaluate('document.documentElement.scrollWidth > innerWidth+1')
            broken = await x.evaluate("[...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src)")
            log.append((name, 'OVERFLOW' if ov else 'ok', broken))
            await x.screenshot(path=f'shots/review-{TAG}-{name}.png', full_page=full)
        async def click(sel): await pg.locator(sel).first.click(); await pg.wait_for_timeout(200)
        await pj.goto(BASE + '/projector'); host('bots', 40)
        await pg.goto(BASE + '/'); await pg.wait_for_timeout(700)
        await pg.fill('#nick', 'ไข่ตุ๋น'); await click('[data-act=nickNext]')
        await pg.fill('#role', 'สัตวแพทย์ประจำสนาม'); await click('[data-act=join]'); await pg.wait_for_timeout(500)
        for c in ['bv', 'un', 'tu']: await click(f'[data-act=pick][data-arg={c}]')
        await click('[data-act=critOk]'); await pg.wait_for_timeout(400); await click('[data-act=avOk]')
        for g in ['moscow', 'kano', 'evc', 'wsjf']:
            await until(g + '.task'); await pg.wait_for_timeout(700)
            if g == 'moscow':
                await shot(pg, 'moscow-1-task')
                art = pg.locator('[data-drag=m1]').first; await art.scroll_into_view_if_needed(); bx = await art.bounding_box()
                tgt = await pg.locator('[data-drop="drop:M"]').first.bounding_box()
                await pg.mouse.move(bx['x'] + bx['width'] / 2, bx['y'] + bx['height'] / 2); await pg.mouse.down()
                await pg.mouse.move(bx['x'] + bx['width'] / 2, Hh - 30, steps=8); await pg.wait_for_timeout(900)  # rest near the edge: page scrolls
                tgt = await pg.locator('[data-drop="drop:M"]').first.bounding_box()
                await pg.mouse.move(tgt['x'] + 40, min(tgt['y'] + 30, Hh - 75), steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
                log.append(('drag m1 -> M', await pg.evaluate('H.ui.placed.moscow && H.ui.placed.moscow.m1')))
                await click('[data-act=sel][data-arg=m2]'); log.append(('tap selects m2', await pg.evaluate('H.ui.sel')))
                await click('[data-drop="drop:S"] [data-act=drop]')
                await shot(pg, 'moscow-2-placed')
                await shot(pj, 'proj-moscow-task', False)
            elif g == 'kano':
                await click('[data-act=flip][data-arg=k2]'); await shot(pg, 'kano-task')
            else:
                await shot(pg, g + '-task')
            await until(g + '.rank'); await pg.wait_for_timeout(600)
            for cid in [x + str(i) for x in g[0] for i in (2, 1, 3)]: await click(f'[data-act=rankPick][data-arg={cid}]')
            await shot(pg, g + '-rank')
            if g == 'moscow':
                await click('[data-act=sendRank]')
                await until('moscow.reveal'); await pg.wait_for_timeout(700); await shot(pg, 'moscow-reveal'); await shot(pj, 'proj-moscow-reveal', False)
        await until('top10'); await pg.wait_for_timeout(500)
        if await pg.evaluate('H.player().status') == 'nonracer': await click('[data-act=side][data-arg=supporter]')
        await until('alloc'); await pg.wait_for_timeout(600)
        await pg.locator('[data-act=bud]').first.click(); await pg.locator('[data-act=bud]').last.click(); await click('[data-act=sendBudget]')
        await until('shop.open'); await pg.wait_for_timeout(700); await shot(pg, 'shop'); await shot(pj, 'proj-shop', False)
        await until('auction.nitro'); await pg.wait_for_timeout(1200); await shot(pg, 'auction'); await shot(pj, 'proj-auction', False)
        await until('auction.shuffle'); await pg.wait_for_timeout(1000); await shot(pg, 'auction-shuffle'); await shot(pj, 'proj-auction-shuffle', False)
        await click('[data-act=bid]'); await pg.wait_for_timeout(400)
        for _ in range(80):  # let the lot run out so the player can win it
            if step() != 'auction.shuffle': break
            btn = pg.locator('[data-act=bid]')
            if await btn.count() and await btn.first.is_enabled():
                await pg.locator('[data-act=bidAdd][data-arg="10"]').first.click() if await pg.locator('[data-act=bidAdd]').count() else None
                await btn.first.click()
            await asyncio.sleep(0.5)
        log.append(('won shuffle', await pg.evaluate('H.player().shuffle')))
        await until('race.run'); await pg.wait_for_timeout(2500)
        if await pg.evaluate('H.player().shuffle'):
            await click('[data-act=useShuffle]'); await pg.wait_for_timeout(500)
            log.append(('used shuffle', await pg.evaluate('H.player().shuffleUsed')))
            await shot(pg, 'race-shuffle'); await shot(pj, 'proj-race-shuffle', False)
        await b.close()
    srv.terminate()
    for x in log: print(x)
    print('errors', errs)
asyncio.run(main())
