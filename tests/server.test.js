// node tests/server.test.js : starts the real server and drives it with 100 HTTP clients (join, SSE, actions).
const { spawn } = require('node:child_process'), http = require('node:http'), assert = require('assert'), path = require('path'), fs = require('fs'), os = require('os');
const PORT = 3100 + Math.floor(Math.random() * 500), KEY = 'T3ST99', DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pd-'));
const base = 'http://127.0.0.1:' + PORT;
const srv = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'server.js')], { env: Object.assign({}, process.env, { PORT, HOST_KEY: KEY, DATA_DIR: DATA }), stdio: ['ignore', 'pipe', 'inherit'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const agent = new http.Agent({ keepAlive: true, maxSockets: 400 });
function req(method, p, body, headers) {
  return new Promise((ok, bad) => {
    const t0 = Date.now(), r = http.request(base + p, { method, agent, headers: Object.assign({ 'content-type': 'application/json' }, headers || {}) }, (res) => { let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => { lat.push(Date.now() - t0); try { ok(Object.assign({ status: res.statusCode }, JSON.parse(d))); } catch (e) { ok({ status: res.statusCode, raw: d }); } }); });
    r.on('error', bad); if (body) r.write(JSON.stringify(body)); r.end();
  });
}
const lat = [];
const host = (m, a) => req('POST', '/api/host', { m, a: a || [] }, { 'x-host-key': KEY });
function sse(view, token) { // keeps the latest state each client received
  const c = { last: null, n: 0, bytes: 0 };
  const q = '/events?view=' + view + (token ? '&token=' + token : '') + (view === 'host' ? '&key=' + KEY : '');
  http.get(base + q, { agent: false }, (res) => { let buf = ''; res.on('data', (d) => { c.bytes += d.length; buf += d; let i; while ((i = buf.indexOf('\n\n')) >= 0) { const msg = buf.slice(0, i); buf = buf.slice(i + 2); const line = msg.split('\n').find((l) => l.startsWith('data: ')); if (line) { c.last = JSON.parse(line.slice(6)); c.n++; } } }); });
  return c;
}
(async () => {
  await new Promise((r) => srv.stdout.on('data', (d) => { if (String(d).includes('พร้อมแล้ว')) r(); }));
  const out = {};
  assert.strictEqual((await req('POST', '/api/host', { m: 'next', a: [] }, { 'x-host-key': 'WRONG' })).status, 401, 'host key required');
  // 100 players join at once
  let t0 = Date.now();
  const joins = await Promise.all(Array.from({ length: 100 }, (_, i) => req('POST', '/api/join', { nick: 'ผู้เล่น' + i, role: ['สัตวแพทย์', 'นักศึกษา', 'เจ้าของฟาร์มม้า'][i % 3] })));
  out.join100 = { ms: Date.now() - t0, ok: joins.filter((j) => j.ok).length };
  assert.strictEqual(out.join100.ok, 100);
  const P = joins.map((j) => ({ id: j.id, tok: j.token }));
  const act = (p, m, a) => req('POST', '/api/act', { m, a }, { 'x-token': p.tok });
  const streams = P.map((p) => sse('player', p.tok)); const proj = sse('projector'), hs = sse('host');
  const CR = ['bv', 'un', 'ce', 'tr', 'dp', 'tu'];
  await Promise.all(P.map((p, i) => act(p, 'setCriteria', [[CR[i % 6], CR[(i + 1) % 6], CR[(i + 2) % 6]]])));
  await Promise.all(P.map((p, i) => act(p, 'setAvatar', [{ hair: i % 6, style: i % 4, silk: i % 10, pattern: i % 4, acc: i % 7 }])));
  assert.ok((await act({ tok: 'nope' }, 'tap', [1])).status === 401, 'unknown token refused');
  const go = async (id) => { for (let k = 0; k < 80; k++) { const s = await req('GET', '/api/info'); const st = hs.last && hs.last.s; if (st && require('../public/engine.js').STEPS[st.step].id === id) return; await host('next'); await sleep(150); } throw new Error('could not reach ' + id); };
  for (const g of ['moscow', 'kano', 'evc', 'wsjf']) {
    const PD = require('../public/engine.js');
    await go(g + '.task');
    const placed = { moscow: { m1: 'M', m2: 'M', m3: 'S', m4: 'C' }, kano: { k1: 'A', k2: 'M', k3: 'O', k4: 'I' }, evc: { e1: [2, 1], e2: [1, 2], e3: [1, 0], e4: [0, 1] }, wsjf: { w1: 0, w2: 1, w3: 2, w4: 3 } }[g];
    t0 = Date.now(); const rs = await Promise.all(P.map((p) => act(p, 'submitTask', [g, placed]))); out['task_' + g] = { ms: Date.now() - t0, ok: rs.filter((r) => r.ok).length };
    await go(g + '.rank');
    await Promise.all(P.map((p) => act(p, 'submitRank', [g, PD.GAMES[g].cards.slice(0, 3).map((c) => c.id)])));
    await go(g + '.open');
    t0 = Date.now(); await Promise.all(P.map((p) => act(p, 'submitAnswer', [g, 'คำตอบทดสอบจากผู้เล่นจริงผ่านเครือข่าย ยาวพอสำหรับโบนัส']))); out['answers_' + g] = { ms: Date.now() - t0 };
    await sleep(400);
    await go(g + '.reveal'); await sleep(700);
    const st = hs.last.s; assert.strictEqual(st.games[g].bonus.length, 10, 'exactly 10 bonuses in ' + g);
  }
  await go('top10'); await sleep(600);
  let st = hs.last.s; assert.strictEqual(st.top10.length, 10);
  const racers = new Set(st.top10), non = P.filter((p) => !racers.has(p.id));
  await Promise.all(non.map((p, i) => act(p, 'setSide', [i % 2 ? 'saboteur' : 'supporter'])));
  await host('item', ['dark_snare', { price: 6, stock: 1, max: 1 }]);
  await go('alloc');
  await Promise.all(P.map((p) => { const g = racers.has(p.id) ? ['speed', 'stamina', 'defense'] : non.indexOf(p) % 2 ? ['sabotage', 'trap', 'disrupt'] : ['cheer', 'protection', 'support']; return act(p, 'allocate', [Object.fromEntries([...g.map((k) => [k, 20]), ['reserve', 40]])]); }));
  await go('shop.open');
  const sab = non.filter((p, i) => i % 2);
  t0 = Date.now(); await Promise.all(sab.map((p) => act(p, 'buy', ['dark_snare']))); out.lastItem = { buyers: sab.length, ms: Date.now() - t0 };
  const wrong = await act([...racers].map((id) => P.find((p) => p.id === id))[0], 'buy', ['banana_peel']); assert.ok(wrong.err, 'racer blocked from saboteur shop');
  await sleep(600); st = hs.last.s; assert.strictEqual(st.stock.dark_snare, 0); out.lastItem.sold = sab.filter((p) => st.players[p.id].items.dark_snare).length; assert.strictEqual(out.lastItem.sold, 1);
  await go('auction.nitro');
  t0 = Date.now(); const bids = await Promise.all(P.map((p) => act(p, 'bid', [10]))); out.bid100 = { ms: Date.now() - t0, accepted: bids.filter((b) => b.ok).length };
  await sleep(500); st = hs.last.s; assert.ok(racers.has(st.lot.leader), 'phase 1 leader is a racer'); assert.strictEqual(st.lot.top, 10);
  await go('race.run');
  t0 = Date.now(); for (let k = 0; k < 20; k++) { await Promise.all([...racers].map((id) => act(P.find((p) => p.id === id), 'tap', [5]))); await sleep(100); } out.taps = { ms: Date.now() - t0 };
  await sleep(300); st = hs.last.s; const acc = Object.values(st.race.runners).map((r) => r.accepted); out.taps.acceptedMax = Math.max(...acc); out.taps.pressed = st.race.runners[[...racers][0]].taps;
  assert.ok(out.taps.acceptedMax <= 8 * 3 + 8, 'tap cap holds over the network');
  // persistence: state file written
  await sleep(3200); assert.ok(fs.existsSync(path.join(DATA, 'state.json')), 'state saved');
  out.sse = { playerMsgsAvg: Math.round(streams.reduce((s, c) => s + c.n, 0) / streams.length), playerKBAvg: Math.round(streams.reduce((s, c) => s + c.bytes, 0) / streams.length / 1024), projectorMsgs: proj.n, projectorKB: Math.round(proj.bytes / 1024) };
  assert.ok(streams.every((c) => c.last && c.last.me), 'every phone receives its own state');
  assert.ok(streams.every((c) => Object.keys(c.last.s.players).length <= 40), 'phones get a slim state');
  lat.sort((a, b) => a - b); out.latencyMs = { p50: lat[Math.floor(lat.length / 2)], p95: lat[Math.floor(lat.length * 0.95)], max: lat[lat.length - 1], requests: lat.length };
  console.log(JSON.stringify(out, null, 1));
  console.log('server tests passed');
  srv.kill('SIGTERM'); process.exit(0);
})().catch((e) => { console.error('FAILED', e); srv.kill('SIGTERM'); process.exit(1); });
