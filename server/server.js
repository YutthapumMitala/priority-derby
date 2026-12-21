// PRIORITY DERBY server. Zero dependencies: Node 20+ standard library only.
// Run: node server/server.js   (PORT, HOST_KEY, PUBLIC_URL, MAX_PLAYERS env vars are optional)
// Hosting: render.yaml + DEPLOY-RENDER.md (Render free web service)
'use strict';
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), os = require('node:os');
const PD = require('../public/engine.js');
const QRCode = require('./vendor/qrcode/index.js'), QRL = require('./vendor/qrcode/QRErrorCorrectLevel.js');

const PORT = +process.env.PORT || 3000;
const HOST_KEY = (process.env.HOST_KEY || crypto.randomBytes(3).toString('hex')).toUpperCase();
const MAX_PLAYERS = Math.min(100, +process.env.MAX_PLAYERS || 100); // the workshop is designed for 100 at most
PD.CFG.maxPlayers = MAX_PLAYERS;
const ROOT = path.join(__dirname, '..'), PUB = path.join(ROOT, 'public'), DATA = process.env.DATA_DIR || path.join(ROOT, 'data');
const STATE = path.join(DATA, 'state.json');
fs.mkdirSync(DATA, { recursive: true });

// ---------- state ----------
let room, bots, tokens = {}; // token -> player id. Tokens never leave the server except to their own player.
function fresh() { room = new PD.Room(crypto.randomInt(1, 2 ** 31)); room.s.speed = 1; bots = new PD.Bots(room); tokens = {}; }
function load() {
  try {
    const d = JSON.parse(fs.readFileSync(STATE, 'utf8'));
    if (!d.s || d.s.v !== PD.V) { console.log('ไฟล์ห้องเป็นรุ่นเก่า เริ่มห้องใหม่ (ไฟล์เดิมยังอยู่ที่', STATE + ')'); fs.copyFileSync(STATE, path.join(DATA, 'state-old-' + Date.now() + '.json')); return fresh(); }
    room = PD.Room.restore(d.s); bots = new PD.Bots(room); tokens = d.tokens || {};
    console.log('โหลดห้องเดิมจาก', STATE, '·', room.list().length, 'ผู้เล่น · ช่วง', room.step().id);
  } catch (e) { if (e.code !== 'ENOENT') console.error('อ่าน state ไม่ได้ เริ่มห้องใหม่:', e.message); fresh(); }
}
let saving = false;
function save() { // atomic: write a temp file then rename, so a crash never leaves half a file
  if (saving) return; saving = true;
  const tmp = STATE + '.tmp';
  fs.writeFile(tmp, JSON.stringify({ s: room.s, tokens }), (e) => { if (e) { saving = false; return console.error('บันทึกไม่สำเร็จ', e.message); } fs.rename(tmp, STATE, (e2) => { saving = false; if (e2) console.error('บันทึกไม่สำเร็จ', e2.message); }); });
}
load();

// ---------- urls ----------
function lanIPs() { return Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address); }
// RENDER_EXTERNAL_URL is set by Render itself, so the QR works there without extra setup
const joinUrl = () => process.env.PUBLIC_URL || (process.env.RENDER_EXTERNAL_URL && process.env.RENDER_EXTERNAL_URL + '/') || ('http://' + (lanIPs()[0] || 'localhost') + ':' + PORT + '/');
function qrSvg(text) {
  const q = new QRCode(-1, QRL.M); q.addData(text); q.make();
  const n = q.getModuleCount(), b = 4; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + b) + ' ' + (r + b) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 2 * b) + ' ' + (n + 2 * b) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#111d20"/></svg>';
}

// ---------- projections: each screen gets only what it needs ----------
const strip = (p) => { const o = Object.assign({}, p); delete o._d; return o; };
const mini = (p) => ({ id: p.id, nick: p.nick, role: p.role, avatar: p.avatar, lane: p.lane, status: p.status, rank: p.rank, games: {} });
function base() {
  const s = room.s, o = Object.assign({}, s);
  o.shopQ = []; o.bidQ = []; o.log = s.log.slice(-8);
  if (s.race) o.race = Object.assign({}, s.race, { fx: s.race.fx.slice(-30) });
  return o;
}
function projPlayer(pid) {
  const s = room.s, keep = new Set([pid, ...(s.top10 || [])]);
  if (s.lot) { keep.add(s.lot.leader); s.lot.bids.slice(0, 8).forEach((b) => keep.add(b.id)); }
  s.sold.forEach((x) => keep.add(x.id));
  const o = base(); o.players = {};
  for (const id of keep) { const p = s.players[id]; if (p) o.players[id] = id === pid ? strip(p) : mini(p); }
  o.order = [pid]; o.playerCount = s.order.length;
  return o;
}
function projHost() { const o = base(); o.players = Object.fromEntries(Object.entries(room.s.players).map(([k, p]) => [k, strip(p)])); o.log = room.s.log.slice(-30); o.playerCount = room.s.order.length; return o; }
function projProjector() {
  const s = room.s, st = room.step();
  if (st.kind === 'raceRun' || st.kind === 'lot') { const o = projPlayer(null); delete o.players.null; o.order = s.order.slice(); o.log = s.log.slice(-3); return o; }
  const o = base(); o.playerCount = s.order.length;
  const hidden = new Set(s.wall.hidden); // a hidden answer never reaches the projector
  o.players = Object.fromEntries(Object.entries(s.players).map(([k, p]) => {
    const q = strip(p); q.notes = []; q.games = Object.fromEntries(Object.entries(p.games).map(([g, x]) => [g, Object.assign({}, x, { answer: hidden.has(g + ':' + k) ? null : x.answer })]));
    return [k, q];
  }));
  return o;
}

// ---------- live connections (Server-Sent Events) ----------
const clients = new Set();
function rateFor(c) {
  const k = room.step().kind;
  if (c.view === 'host') return 500;
  if (k === 'raceRun') return c.view === 'projector' ? 100 : 200;
  if (['lot', 'open', 'shopOpen'].includes(k)) return 200;
  return c.view === 'projector' ? 300 : 500;
}
function push(force) {
  const now = Date.now(); let pub = {};
  for (const c of clients) {
    if (!force && !c.urgent && now - c.sent < rateFor(c)) continue;
    let body;
    if (c.view === 'host') body = pub.host || (pub.host = JSON.stringify(projHost()));
    else if (c.view === 'projector') body = pub.proj || (pub.proj = JSON.stringify(projProjector()));
    else body = JSON.stringify(c.pid && room.player(c.pid) ? projPlayer(c.pid) : projPlayer(null));
    if (body === c.last && now - c.sent < 10000 && !c.urgent) continue;
    c.last = body; c.sent = now; c.urgent = false;
    c.res.write('data: {"me":' + JSON.stringify(c.pid || null) + ',"wall":' + now + ',"s":' + body + '}\n\n');
  }
}
const urgent = (pid) => { for (const c of clients) if (c.pid === pid || c.view !== 'player') c.urgent = true; };

// ---------- clock ----------
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.min(1000, now - lastTick); lastTick = now;
  try {
    const humans = room.list().filter((p) => !p.bot).length, target = room.s.botTarget ? Math.min(MAX_PLAYERS, humans + room.s.botTarget) : 0;
    room.tick(dt * (room.s.speed || 1), () => { if (target) { bots.ensure(target); bots.act(); } });
  } catch (e) { console.error('tick error', e); }
  push();
}, 100);
setInterval(save, 3000);

// ---------- request helpers ----------
const MIME = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const REFDIR = path.join(ROOT, 'docs', 'design-references'), REFS = new Set(fs.existsSync(REFDIR) ? fs.readdirSync(REFDIR).filter((f) => /\.(png|jpe?g|webp|json)$/i.test(f)) : []);
const STATIC = new Set(fs.readdirSync(PUB));
// All card/item art lives in one file (public/art.json) to keep the repo small; served at the old /art/<name>.svg URLs.
const ART = JSON.parse(fs.readFileSync(path.join(PUB, 'art.json'), 'utf8'));
function send(res, code, obj) { const b = JSON.stringify(obj); res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(b); }
function body(req) {
  return new Promise((ok, bad) => {
    let n = 0; const chunks = [];
    req.on('data', (c) => { n += c.length; if (n > 16384) { bad(new Error('ข้อมูลใหญ่เกินไป')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { ok(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { bad(new Error('JSON ไม่ถูกต้อง')); } });
  });
}
const buckets = new Map(); // token bucket per caller
function allow(id, burst, perSec) { burst = burst || 40; perSec = perSec || 20; const now = Date.now(); const b = buckets.get(id) || { n: burst, t: now }; b.n = Math.min(burst, b.n + (now - b.t) * perSec / 1000); b.t = now; buckets.set(id, b); if (b.n < 1) return false; b.n--; return true; }
const hostOk = (req, url) => (req.headers['x-host-key'] || url.searchParams.get('key') || '').toUpperCase() === HOST_KEY;

const PLAYER_ACTS = {
  setCriteria: (p, a) => room.setCriteria(p, a[0]), setAvatar: (p, a) => room.setAvatar(p, a[0]),
  submitTask: (p, a) => room.submitTask(p, String(a[0]), a[1]), submitRank: (p, a) => room.submitRank(p, String(a[0]), a[1]),
  submitAnswer: (p, a) => room.submitAnswer(p, String(a[0]), String(a[1] || '')),
  buy: (p, a) => room.buy(p, String(a[0])), bid: (p, a) => room.bid(p, a[0]), ready: (p) => room.setReady(p),
  tap: (p, a) => { const n = Math.max(1, Math.min(10, a[0] | 0)); let r; for (let i = 0; i < n; i++) r = room.tap(p); return r; },
  useItem: (p, a) => room.useItem(p, String(a[0]), a[1] ? String(a[1]) : null, a[2] ? String(a[2]) : null)
};
const TEXT_FIELDS = ['name', 'desc', 'scene', 'constraint', 'event'];
const HOST_ACTS = {
  next: () => (room.next(), { ok: true }),
  jump: (a) => { if (!PD.PHASES.some((x) => x[0] === a[0])) return { err: 'ไม่มีช่วงนี้' }; if (room.phaseIndex(a[0]) <= room.s.step) return { err: 'ย้อนกลับไม่ได้' }; room.jump(a[0]); return { ok: true }; },
  pause: () => { room.s.paused = !room.s.paused; return { ok: true, paused: room.s.paused }; },
  speed: (a) => { const k = +a[0]; if (![1, 5, 20].includes(k)) return { err: 'ความเร็ว 1, 5 หรือ 20' }; room.s.speed = k; return { ok: true }; },
  // Response Wall controls. Answers are only highlighted or hidden, never scored or ranked.
  wall: (a) => {
    const [op, v] = a, w = room.s.wall, flip = (arr) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); };
    const isKey = () => typeof v === 'string' && /^[a-z]+:p\d+$/.test(v) && PD.GAME_IDS.includes(v.split(':')[0]) && room.player(v.split(':')[1]);
    if (op === 'hide' || op === 'hi') { if (!isKey()) return { err: 'ไม่พบคำตอบ' }; flip(op === 'hide' ? w.hidden : w.hi); return { ok: true }; }
    if (op === 'anon') { w.anon = !w.anon; return { ok: true }; }
    if (op === 'pause') { if (!w.paused) w.page = room.wallPage(Math.max(1, Math.ceil(room.wallList().length / 6))); w.paused = !w.paused; return { ok: true }; }
    if (op === 'page') { w.page = Math.max(0, v | 0); w.paused = true; return { ok: true }; }
    if (op === 'fw') { if (v && !PD.CRIT.includes(v)) return { err: 'ไม่มีเกณฑ์นี้' }; w.fw = v || null; w.page = 0; return { ok: true }; }
    if (op === 'fg') { if (v && !PD.GAME_IDS.includes(v)) return { err: 'ไม่มีเกมนี้' }; w.fg = v || null; w.page = 0; return { ok: true }; }
    return { err: 'คำสั่งไม่ถูกต้อง' };
  },
  themeOverride: (a) => { if (a[0] && !PD.CRIT.includes(a[0])) return { err: 'ไม่มีเกณฑ์นี้' }; room.s.themeOverride = a[0] || null; return { ok: true }; },
  themeEdit: (a) => { const [c, f, v] = a; if (!PD.CRIT.includes(c) || !TEXT_FIELDS.includes(f)) return { err: 'แก้ช่องนี้ไม่ได้' }; const t = String(v || '').slice(0, 90); (room.s.themeEdits[c] = room.s.themeEdits[c] || {})[f] = t; return { ok: true }; },
  ult: (a) => { const [k, f, v] = a, c = room.s.ultCfg[k]; if (!c || !(f in c)) return { err: 'ไม่มีค่านี้' }; const n = Math.max(1, Math.min(30, v | 0)); c[f] = n; return { ok: true }; },
  // which external slide is on the projector; the slide files themselves stay on the Host's computer
  slide: (a) => { const o = a[0] || {}, d = o.deck == null ? null : String(o.deck).slice(0, 40), i = o.idx | 0; if (i < 0 || i > 999) return { err: 'หน้าสไลด์ไม่ถูกต้อง' }; room.s.slide = { deck: d, idx: i, on: !!o.on }; return { ok: true }; },
  item: (a) => room.setItemConfig(String(a[0]), a[1]),
  pack: (a) => room.setPackConfig(String(a[0]), a[1]),
  shopSec: (a) => room.setShopSec(a[0] | 0),
  bots: (a) => { const n = Math.max(0, Math.min(MAX_PLAYERS - 1, a[0] | 0)); room.s.botTarget = n; return { ok: true }; },
  kick: (a) => { const p = room.player(a[0]); if (!p) return { err: 'ไม่พบผู้เล่น' }; if (room.s.top10) return { err: 'ล็อก Top 10 แล้ว ลบไม่ได้' }; room.s.order = room.s.order.filter((x) => x !== p.id); delete room.s.players[p.id]; for (const t of Object.keys(tokens)) if (tokens[t] === p.id) delete tokens[t]; return { ok: true }; },
  rename: (a) => { const p = room.player(a[0]), n = String(a[1] || '').trim(); if (!p) return { err: 'ไม่พบผู้เล่น' }; if (!PD.charLen(n) || PD.charLen(n) > 12) return { err: 'ชื่อ 1-12 ตัวอักษร' }; p.nick = n; return { ok: true }; },
  reset: (a) => { if (a[0] !== 'RESET') return { err: 'ต้องยืนยัน' }; save(); try { fs.copyFileSync(STATE, path.join(DATA, 'state-' + Date.now() + '.json')); } catch (e) {} fresh(); applyAll(); return { ok: true }; },
  loadtest: () => ({ ok: true, report: loadTest() })
};
function applyAll() { PD.applyConfig(room.s.config); }
function loadTest() { // in-process rehearsal on a throwaway room; the live room is untouched
  const keep = JSON.stringify(room.s.config), t0 = Date.now(), r = new PD.Room(11), b = new PD.Bots(r); b.ensure(100);
  r.jump('moscow'); while (r.step().kind !== 'open') r.next();
  const ta = Date.now(); r.list().forEach((p) => r.submitAnswer(p.id, 'moscow', 'คำตอบยาวพอสำหรับ Response Wall ทดสอบหนึ่งร้อยคน'));
  const answered = r.wallList().length, answerMs = Date.now() - ta;
  const r2 = new PD.Room(12), b2 = new PD.Bots(r2); b2.ensure(100); const t1 = Date.now();
  while (r2.step().phase !== 'conclusion') r2.tick(1000, () => b2.act());
  PD.applyConfig(JSON.parse(keep));
  return [['ส่งคำตอบพร้อมกัน 100 คน', 'ขึ้น Wall ' + answered + '/100 ใน ' + answerMs + ' ms'], ['จำลองครบ 1 รอบ 100 คน', (Date.now() - t1) + ' ms · ขาย Ultimate ' + r2.s.sold.filter((x) => x.id).length + '/' + r2.s.sold.length], ['รวม', (Date.now() - t0) + ' ms']];
}

// ---------- http ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname;
  try {
    if (req.method === 'GET' && (p === '/' || p === '/host' || p === '/projector' || p === '/play')) { res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store' }); return fs.createReadStream(path.join(PUB, 'index.html')).pipe(res); }
    if (req.method === 'GET' && STATIC.has(p.slice(1))) { res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' }); return fs.createReadStream(path.join(PUB, p.slice(1))).pipe(res); }
    if (req.method === 'GET' && p.startsWith('/art/') && p.endsWith('.svg') && Object.hasOwn(ART, p.slice(5, -4))) { res.writeHead(200, { 'content-type': MIME['.svg'], 'cache-control': 'no-cache' }); return res.end(ART[p.slice(5, -4)]); }
    if (req.method === 'GET' && p === '/qr.svg') { res.writeHead(200, { 'content-type': MIME['.svg'], 'cache-control': 'no-store' }); return res.end(qrSvg(joinUrl())); }
    if (req.method === 'GET' && p.startsWith('/design-ref/')) { // Host-only: owner's design references (docs/design-references), never sent to players
      if (!hostOk(req, url)) return send(res, 401, { err: 'รหัส Host ไม่ถูกต้อง' });
      const f = p.slice(12); if (!REFS.has(f)) return send(res, 404, { err: 'ไม่พบไฟล์' });
      res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'private, max-age=3600' }); return fs.createReadStream(path.join(REFDIR, f)).pipe(res);
    }
    if (req.method === 'GET' && p === '/api/info') return send(res, 200, { joinUrl: joinUrl(), players: room.s.order.length, step: room.step().id });
    if (req.method === 'GET' && p === '/events') {
      const view = ['player', 'host', 'projector'].includes(url.searchParams.get('view')) ? url.searchParams.get('view') : 'player';
      if (view === 'host' && !hostOk(req, url)) return send(res, 401, { err: 'รหัส Host ไม่ถูกต้อง' });
      const tok = url.searchParams.get('token'), pid = tok && tokens[tok] && room.player(tokens[tok]) ? tokens[tok] : null;
      res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
      res.write('retry: 2000\n\n');
      if (tok && !pid) res.write('event: unknown\ndata: {}\n\n'); // token from an older session: the phone joins again
      const c = { res, view, pid, sent: 0, last: '', urgent: true }; clients.add(c);
      req.on('close', () => clients.delete(c));
      return push();
    }
    if (req.method === 'POST' && p === '/api/join') {
      if (!allow(req.socket.remoteAddress + ':join', 300, 30)) return send(res, 429, { err: 'ส่งเร็วเกินไป ลองใหม่' });
      const b = await body(req), r = room.join(b.nick, b.role); // capacity is checked inside join, after the body arrives, so concurrent joins cannot overshoot
      if (r.err) return send(res, r.full ? 403 : 400, r);
      const token = crypto.randomBytes(16).toString('hex'); tokens[token] = r.id; urgent(r.id);
      return send(res, 200, { ok: true, id: r.id, token });
    }
    if (req.method === 'POST' && p === '/api/act') {
      const tok = req.headers['x-token'], pid = tokens[tok];
      if (!pid || !room.player(pid)) return send(res, 401, { err: 'ไม่พบผู้เล่นนี้ในห้อง เข้าห้องใหม่อีกครั้ง' });
      if (!allow(pid)) return send(res, 429, { err: 'ส่งเร็วเกินไป' });
      const b = await body(req), f = PLAYER_ACTS[b.m];
      if (!f || !Array.isArray(b.a)) return send(res, 400, { err: 'คำสั่งไม่ถูกต้อง' });
      const r = f(pid, b.a) || { ok: true }; urgent(pid);
      return send(res, r.err ? 400 : 200, r);
    }
    if (req.method === 'POST' && p === '/api/host') {
      if (!hostOk(req, url)) return send(res, 401, { err: 'รหัส Host ไม่ถูกต้อง' });
      const b = await body(req), f = HOST_ACTS[b.m];
      if (!f || !Array.isArray(b.a)) return send(res, 400, { err: 'คำสั่งไม่ถูกต้อง' });
      const r = f(b.a) || { ok: true }; for (const c of clients) c.urgent = true; push(true);
      return send(res, r.err ? 400 : 200, r);
    }
    send(res, 404, { err: 'ไม่พบหน้า' });
  } catch (e) { if (!res.headersSent) send(res, 400, { err: e.message || 'ผิดพลาด' }); }
});
server.listen(PORT, () => {
  console.log('\nPRIORITY DERBY พร้อมแล้ว');
  console.log('  ผู้เล่น (มือถือ):  ' + joinUrl());
  console.log('  Host:            http://localhost:' + PORT + '/host   รหัส Host: ' + HOST_KEY);
  console.log('  Projector:       http://localhost:' + PORT + '/projector');
  if (lanIPs().length > 1) console.log('  IP อื่นของเครื่องนี้: ' + lanIPs().join(', '));
  console.log('  ข้อมูลห้องบันทึกที่ ' + STATE + '\n');
});
function bye() { try { fs.writeFileSync(STATE, JSON.stringify({ s: room.s, tokens })); } catch (e) {} process.exit(0); }
process.on('SIGINT', bye); process.on('SIGTERM', bye);
module.exports = { server };
