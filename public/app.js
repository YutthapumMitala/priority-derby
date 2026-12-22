// App shell: server connection (SSE + POST), rendering, actions, drag and drop, sound.
// Views live in views-*.js and read window.H. The room on this page is a read-only copy of the server's.
{
  const H = window.H = {};
  H.V = window.V || {};
  const $ = (q) => document.querySelector(q);
  H.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  H.mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  H.GATES = [['#D7262E', '#fff'], ['#ffffff', '#111d20'], ['#1D4FB8', '#fff'], ['#FFD400', '#111d20'], ['#0B7F38', '#fff'], ['#111111', '#FFD400'], ['#F47A20', '#111d20'], ['#F7A1C4', '#111d20'], ['#2BB5B8', '#111d20'], ['#6B2D8F', '#fff']];
  H.STEP_TH = { join: 'QR Lobby', talk: 'อธิบาย (สไลด์)', profile: 'ชื่อ บทบาท ชุด', criteria: 'เลือกเกณฑ์', scenario: 'สถานการณ์', task: 'เล่น', reveal: 'เฉลย', market: 'ตลาดมืด', top10: 'ล็อก Top 10', shopBrief: 'เตรียมเปิดร้าน', shopOpen: 'ร้านเปิด', shopWrap: 'ปิดร้าน', auctionBrief: 'เตรียมประมูล', lot: 'ประมูล', auctionMid: 'สลับเฟสประมูล', auctionWrap: 'สรุปประมูล', raceBrief: 'เตรียมแข่ง', raceRun: 'กำลังแข่ง', raceResult: 'ผลการแข่ง', recap: 'สรุปหลังแข่ง', conclusion: 'สรุป' };
  // Anime character as a cached image (chara.js). Small sizes show head and shoulders so faces stay readable.
  H.avatar = (av, n, size) => {
    size = size || 56; const bust = size < 60;
    return '<img src="' + window.PDCHAR.url(av, bust ? 'portrait' : 'main') + '" width="' + size + '" height="' + (bust ? size : Math.round(size * 1.75)) + '" alt="" style="flex:none' + (bust ? ';border-radius:50%;background:var(--p3)' : '') + '">';
  };
  H.scene = (kind, w) => {
    const S = {
      shop: '<rect x="20" y="40" width="120" height="70" fill="#fff" stroke="#111d20" stroke-width="3"/><path d="M14 40 L146 40 L136 18 L24 18Z" fill="#de0468" stroke="#111d20" stroke-width="3"/><path d="M36 18 L32 40 M58 18 L56 40 M80 18 L80 40 M102 18 L104 40 M124 18 L128 40" stroke="#fff" stroke-width="5"/><rect x="34" y="60" width="36" height="50" fill="#5fd0e4" stroke="#111d20" stroke-width="3"/><rect x="86" y="58" width="40" height="26" fill="#ffd34d" stroke="#111d20" stroke-width="3"/>',
      campus: '<path d="M80 10 L148 40 L12 40Z" fill="#0f7588" stroke="#111d20" stroke-width="3"/><rect x="22" y="40" width="116" height="70" fill="#fff" stroke="#111d20" stroke-width="3"/><path d="M40 50 v52 M64 50 v52 M96 50 v52 M120 50 v52" stroke="#d4dfe2" stroke-width="8"/><rect x="70" y="72" width="20" height="38" fill="#de0468" stroke="#111d20" stroke-width="3"/>',
      trip: '<rect x="34" y="36" width="92" height="66" rx="10" fill="#ffd34d" stroke="#111d20" stroke-width="3"/><path d="M62 36 v-14 h36 v14" fill="none" stroke="#111d20" stroke-width="4"/><path d="M34 62 h92" stroke="#111d20" stroke-width="3"/><circle cx="56" cy="104" r="6" fill="#111d20"/><circle cx="104" cy="104" r="6" fill="#111d20"/><text x="80" y="88" text-anchor="middle" font-family="Chakra Petch" font-weight="700" font-size="20" fill="#111d20">฿</text>',
      shield: '<path d="M80 10 L134 28 Q134 84 80 110 Q26 84 26 28Z" fill="#7fb2ff" stroke="#111d20" stroke-width="3"/><path d="M58 58 L74 74 L104 42" fill="none" stroke="#111d20" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>',
      festival: '<path d="M10 20 Q80 50 150 20" fill="none" stroke="#111d20" stroke-width="3"/><path d="M26 27 l8 22 l8 -18Z M58 35 l8 22 l8 -20Z M92 35 l8 22 l6 -22Z M124 27 l6 22 l8 -24Z" fill="#de0468" stroke="#111d20" stroke-width="2.5"/><rect x="40" y="70" width="80" height="40" fill="#a6e22e" stroke="#111d20" stroke-width="3"/><path d="M40 70 L80 52 L120 70Z" fill="#6a3fe0" stroke="#111d20" stroke-width="3"/>',
      clock: '<circle cx="80" cy="62" r="46" fill="#fff" stroke="#111d20" stroke-width="4"/><path d="M80 62 V30 M80 62 L104 74" stroke="#de0468" stroke-width="7" stroke-linecap="round"/><circle cx="80" cy="62" r="5" fill="#111d20"/><text x="80" y="104" text-anchor="middle" font-family="Chakra Petch" font-weight="700" font-size="14" fill="#111d20">24H</text>',
      track: '<rect x="0" y="62" width="160" height="58" fill="#4caf50"/><path d="M0 74 h160 M0 92 h160 M0 110 h160" stroke="#fff" stroke-width="2"/><rect x="0" y="20" width="160" height="42" fill="#d8f3f8"/><path d="M10 62 v-22 h50 v22" fill="#fff" stroke="#111d20" stroke-width="2.5"/><path d="M6 40 h58 l-6 -10 h-46z" fill="#de0468" stroke="#111d20" stroke-width="2.5"/>'
    };
    return '<svg viewBox="0 0 160 120" width="' + (w || 160) + '" height="' + Math.round((w || 160) * 0.75) + '" role="img" aria-label="ภาพประกอบธีม">' + (S[kind] || S.shop) + '</svg>';
  };
  H.critChips = (picks) => picks ? picks.map((c, i) => '<span class="chip"><b class="num">' + (i + 1) + '</b>' + window.PDART.crit(c, 14) + ' ' + PD.CRIT_TH[c] + ' <span class="muted">×' + (3 - i) + '</span></span>').join('') : '<span class="chip">ยังไม่เลือกเกณฑ์</span>';
  H.nick = (id) => { const p = H.room.player(id); return p ? p.nick : '-'; };
  H.player = () => H.me && H.room.player(H.me);

  // ---------- state ----------
  const UI0 = () => ({ nick: '', role: '', picks: [], av: { hair: 1, style: 0, silk: 2, pattern: 0, acc: 1, up: 0, low: 0, neck: 0, glv: 0, shoe: 0, jc: 0, sc: 2, lc: 0, tc: 3 }, avDone: false, pose: 'full', sel: null, placed: {}, ci: {}, atk: 'hit', shopTab: 'passive', raceTarget: null, raceMode: null, bidAdd: 2, msg: null, tests: null, load: null, resetArm: false, cfgOpen: null });
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} } };
  H.store = store;
  H.UI0 = UI0; H.ui = UI0(); H.me = null; H.speed = 1; H.room = PD.Room.restore(new PD.Room(1).s); H.online = false;
  let base = { t: 0, recv: Date.now() };

  // ---------- connection ----------
  let es = null;
  // Free hosts (Render) put the server to sleep after 15 min with no incoming request, and a live SSE stream
  // does not count. The projector and host screens stay open all class, so they knock every 5 minutes.
  // shortcut: only these two views ping; enough while either screen is open, add players if a class runs without them.
  setInterval(() => { if (H.view === 'projector' || H.view === 'host') fetch('/api/info', { cache: 'no-store' }).catch(() => {}); }, 300000);
  function connect() {
    if (es) es.close();
    const q = new URLSearchParams({ view: H.view === 'host' ? 'host' : H.view === 'projector' ? 'projector' : 'player' });
    if (H.view === 'player' && store.get('pd-token')) q.set('token', store.get('pd-token'));
    if (H.view === 'host') { if (!store.get('pd-host')) { H.online = false; return render(true); } q.set('key', store.get('pd-host')); }
    es = new EventSource('/events?' + q);
    es.onmessage = (e) => onState(JSON.parse(e.data));
    es.addEventListener('unknown', () => { store.set('pd-token', null); H.me = null; H.ui = UI0(); H.flash('ห้องเริ่มรอบใหม่ เข้าห้องอีกครั้ง', 'info'); });
    es.onerror = () => { H.online = false; liveBar(); if (H.view === 'host') fetch('/events?view=host&key=' + encodeURIComponent(store.get('pd-host') || '')).then((r) => { if (r.status === 401) { store.set('pd-host', null); H.flash('รหัส Host ไม่ถูกต้อง', 'bad'); es.close(); render(true); } else r.body && r.body.cancel(); }).catch(() => {}); };
  }
  function onState(m) {
    const prev = H.room.s;
    H.room = PD.Room.restore(m.s); H.me = m.me; H.speed = m.s.speed || 1; H.online = true;
    base = { t: m.s.t, recv: Date.now() };
    document.body.dataset.clock = m.s.hold ? 'stop' : ''; // CSS labels every timer while the Host holds the countdown
    sounds(prev, m.s);
    liveBar();
  }
  async function post(url, data, headers) {
    try {
      const r = await fetch(url, { method: 'POST', headers: Object.assign({ 'content-type': 'application/json' }, headers || {}), body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({ err: 'ตอบกลับไม่ถูกต้อง' }));
      if (r.status === 401 && url === '/api/act') { store.set('pd-token', null); H.me = null; connect(); }
      if (r.status === 401 && url === '/api/host') { store.set('pd-host', null); connect(); }
      return j;
    } catch (e) { return { err: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองอีกครั้ง' }; }
  }
  H.call = async (m, a, okText) => { const r = await post('/api/act', { m, a }, { 'x-token': store.get('pd-token') || '' }); return H.res(r, okText); };
  H.hostCall = async (m, a, okText) => { const r = await post('/api/host', { m, a }, { 'x-host-key': store.get('pd-host') || '' }); return H.res(r, okText); };
  H.join = async (nick, role) => {
    const r = await post('/api/join', { nick, role });
    if (r.ok) { store.set('pd-token', r.token); H.me = r.id; H.ui.picks = []; connect(); }
    return H.res(r, 'เข้าห้องแล้ว');
  };
  H.hostLogin = (key) => { store.set('pd-host', String(key || '').trim().toUpperCase()); connect(); };
  H.flash = (text, tone) => { H.ui.msg = { text, tone: tone || 'info', at: Date.now() }; render(); };
  H.res = (r, okText) => { if (r && r.err) H.flash(r.err, 'bad'); else if (okText) H.flash(okText, 'good'); else render(); return r; };

  // ---------- loop ----------
  let tapQ = 0, lastTapSend = 0;
  const smooth = () => { if (H.online && !H.room.s.paused) H.room.advance(base.t + (Date.now() - base.recv) * H.speed - H.room.s.t); }; // smooth timers between updates
  function frame() {
    smooth();
    if (tapQ && Date.now() - lastTapSend > 150) { const n = tapQ; tapQ = 0; lastTapSend = Date.now(); post('/api/act', { m: 'tap', a: [n] }, { 'x-token': store.get('pd-token') || '' }); }
    render(); live(); myFx(); myChaos(); myNotes();
  }
  function anim() { // canvases animate at screen rate; state arrives 2-10 times a second
    if (!document.hidden) {
      smooth();
      if ((H.view === 'projector' || H.view === 'host') && H.V.drawRace) H.V.drawRace(); // host shows a live mini projector
    }
    requestAnimationFrame(anim);
  }
  H.tap = () => { tapQ++; const r = H.player() && H.room.s.race && H.room.s.race.runners[H.me]; if (r) r.taps++; };
  // RUN pad lives outside #view so the 10-per-second re-render never replaces it mid-press (that dropped taps on some phones).
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let runpad = null, recent = [];
  // Every press answers at once: a ripple where the finger landed (outside #view) and a tiny buzz on phones that support it.
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('button:not(:disabled), [role=tab]'); if (!b || b.id === 'runpad') return;
    if (navigator.vibrate && H.view === 'player') try { navigator.vibrate(8); } catch (x) { /* some browsers block vibrate */ }
    if (reduce()) return;
    const r = document.createElement('i'); r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); r.addEventListener('animationend', () => r.remove());
  }, { passive: true });
  function runPad() {
    runpad = document.createElement('button');
    runpad.id = 'runpad'; runpad.type = 'button'; runpad.hidden = true; runpad.setAttribute('aria-label', 'RUN แตะรัว ๆ ให้ม้าวิ่ง');
    runpad.innerHTML = '<span>RUN</span><small>แตะรัว ๆ</small>';
    const hit = (e) => {
      e.preventDefault(); H.tap(); const now = Date.now(); recent = recent.filter((x) => x > now - 1000); recent.push(now);
      runpad.classList.toggle('blaze', recent.length >= 5);
      if (reduce()) return;
      const f = document.createElement('i'); f.className = 'flame'; f.style.left = (20 + Math.random() * 60) + '%'; f.style.setProperty('--dx', (Math.random() * 40 - 20) + 'px');
      runpad.appendChild(f); f.addEventListener('animationend', () => f.remove());
    };
    if (window.PointerEvent) runpad.addEventListener('pointerdown', hit); else { runpad.addEventListener('touchstart', hit, { passive: false }); runpad.addEventListener('mousedown', hit); }
    runpad.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') hit(e); });
    runpad.addEventListener('contextmenu', (e) => e.preventDefault());
    document.body.appendChild(runpad);
    const fx = document.createElement('div'); fx.id = 'fxlayer'; fx.setAttribute('aria-live', 'polite'); document.body.appendChild(fx);
    const ink = document.createElement('div'); ink.id = 'inklayer'; ink.setAttribute('aria-hidden', 'true'); document.body.appendChild(ink);
  }
  // When Gold or coins change, bump the number and float the difference above it (the float lives outside #view, so re-renders don't cut it).
  const lastMoney = {};
  function moneyMoved() {
    for (const el of document.querySelectorAll('#view [data-money]')) {
      const k = el.dataset.money, v = +el.textContent, was = lastMoney[k]; lastMoney[k] = v;
      if (was === undefined || was === v || H.view !== 'player') continue;
      el.classList.add(v > was ? 'up' : 'down');
      if (reduce()) continue;
      const r = el.getBoundingClientRect(), f = document.createElement('b');
      f.className = 'mfloat ' + (v > was ? 'up' : 'down'); f.textContent = (v > was ? '+' : '') + (v - was);
      f.style.left = (r.right + 6) + 'px'; f.style.top = r.top + 'px'; document.body.appendChild(f); f.addEventListener('animationend', () => f.remove());
    }
  }
  // JITTER / INK / TORNADO aimed at my horse: the phone itself gets hard to use (body[data-chaos] drives the CSS).
  function myChaos() {
    const R = H.room.s.race, r = R && R.runners[H.me], live = H.view === 'player' && r && H.room.step().kind === 'raceRun';
    const c = live ? r.effects.find((e) => e.kind === 'chaos' && e.until > H.room.s.t) : null, v = c ? c.type : '';
    if (document.body.dataset.chaos !== v) document.body.dataset.chaos = v;
  }
  // Flash the screen when my horse is hit, shielded or boosted (race.fx entries aimed at me).
  let fxSeen = 0;
  function myFx() {
    const R = H.room.s.race, el = document.getElementById('fxlayer');
    if (!el || H.view !== 'player' || !R || !R.runners[H.me]) return;
    const mine = R.fx.filter((f) => f.id === H.me && f.t > fxSeen); if (!mine.length) return;
    fxSeen = mine[mine.length - 1].t; const f = mine[mine.length - 1];
    H.fx(f.tone === 'debuff' ? 'hit' : f.tone === 'shield' ? 'block' : f.tone === 'buff' ? 'buff' : 'swap', f.text);
  }
  // One full-screen flash + short text, restarted on every call.
  H.fx = (cls, text) => { const el = document.getElementById('fxlayer'); if (!el) return; el.className = ''; void el.offsetWidth; el.className = 'show ' + cls; el.textContent = text; };
  // Black market: someone just attacked me (a new note arrives while the market is open).
  let noteSeen = null;
  function myNotes() {
    const p = H.view === 'player' && H.player(), n = p && p.notes[p.notes.length - 1]; if (!n) return;
    if (noteSeen === null || n.t <= noteSeen) { noteSeen = Math.max(noteSeen || 0, n.t); return; }
    noteSeen = n.t; if (H.room.step().kind === 'market') H.fx(n.tone === 'bad' ? 'hit' : n.tone === 'good' ? 'block' : 'buff', n.text);
  }
  const LIVE = {
    minute: () => { const base0 = PD.STEPS.slice(0, H.room.s.step + 1).reverse().find((x) => x.min != null).min; const into = (H.room.s.t - H.room.s.stepAt) / 1000; return H.mmss((base0 * 60 + Math.max(0, into)) * 1000); },
    stepname: () => { const st = H.room.step(), g = PD.TECH[st.phase]; return (g ? g.title.split(' · ')[0] + ' · ' : '') + H.STEP_TH[st.kind]; },
    timer: () => H.mmss(H.room.stepLeft())
  };
  H.LIVE = LIVE;
  function live() {
    for (const el of document.querySelectorAll('[data-live]')) { const f = LIVE[el.dataset.live]; if (f) { const v = f(el); if (el.textContent !== String(v)) el.textContent = v; } }
    for (const el of document.querySelectorAll('[data-live-w]')) { const f = LIVE[el.dataset.liveW]; if (f) el.style.width = f(el) + '%'; }
  }
  function liveBar() { const el = $('#net'); if (el) { el.textContent = H.online ? 'ออนไลน์' : 'กำลังเชื่อมต่อ…'; el.className = 'net ' + (H.online ? 'on' : 'off'); } }
  let last = '', lastView = '';
  let enterKey = '', enterAt = 0;
  function render(force) {
    if (!H.V || !H.V[H.view] || drag || (down && !force)) return;
    if (H.ui.msg && Date.now() - H.ui.msg.at > 4500) H.ui.msg = null;
    const html = H.V[H.view]();
    if (!force && html === last && lastView === H.view) return;
    // Re-rendering replaces every element, which would restart running animations. A shared clock lets them resume in phase,
    // and the entrance animation for a new step continues from where it was instead of replaying.
    const now = performance.now() | 0, key = H.view + ':' + H.room.step().id;
    if (key !== enterKey) { enterKey = key; enterAt = now; }
    document.documentElement.style.setProperty('--clock', -now + 'ms');
    document.documentElement.style.setProperty('--enter', -(now - enterAt) + 'ms');
    const a = document.activeElement;
    if (!force && a && a.tagName === 'SELECT') return; // keep an open dropdown open
    if (!force && a && a.closest && a.closest('[data-hold]')) return; // Host is typing in a settings box
    const id = a && a.id, sel = a && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
    $('#view').innerHTML = html; last = html; lastView = H.view;
    if (runpad) runpad.hidden = !document.querySelector('#view [data-runslot]');
    moneyMoved(); fit();
    for (const el of document.querySelectorAll('[data-bind=nick],[data-bind=role]')) el.value = H.ui[el.dataset.bind] || '';
    if (id) { const b = document.getElementById(id); if (b) { b.focus({ preventScroll: true }); if (sel && b.setSelectionRange) try { b.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
    live();
  }
  // Projector: content taller than the 16:9 stage (100 names, long feeds) is scaled down to fit instead of being cut off.
  // The box is widened by 1/k first so it reflows, then scaled by k; cqw text sizes still follow the stage.
  function fit() {
    for (const f of document.querySelectorAll('.stage .pad > .fit')) {
      f.style.transform = f.style.width = '';
      const room = f.parentNode.clientHeight; let k = 1;
      for (let i = 0; i < 4 && f.offsetHeight * k > room + 1; i++) { k = Math.max(0.45, room / f.offsetHeight); f.style.width = 100 / k + '%'; }
      if (f.offsetHeight * k > room + 1) k = Math.max(0.45, room / f.offsetHeight);
      if (k < 1) f.style.transform = 'scale(' + k + ')';
    }
  }
  addEventListener('resize', fit);
  document.addEventListener('load', (e) => { if (e.target.tagName === 'IMG' && e.target.closest('.fit')) fit(); }, true); // late images change the height
  H.render = render;
  function route() {
    const p = location.pathname.replace(/\/$/, ''), h = location.hash.slice(1);
    const v = p === '/host' ? 'host' : p === '/projector' ? 'projector' : ['player', 'host', 'projector'].includes(h) ? h : 'player';
    const changed = v !== H.view; H.view = v;
    document.body.dataset.view = v;
    if (changed || !es) connect();
    render(true);
  }

  // ---------- sound (WebAudio, no files) ----------
  const AC = window.AudioContext || window.webkitAudioContext; let ac = null;
  H.soundOn = () => store.get('pd-sound') === null ? H.view === 'projector' : store.get('pd-sound') === '1';
  H.toggleSound = () => { store.set('pd-sound', H.soundOn() ? '0' : '1'); if (H.soundOn()) sfx('ok'); soundBtn(); };
  function soundBtn() { const b = $('#snd'); if (b) { b.textContent = H.soundOn() ? 'เสียง เปิด' : 'เสียง ปิด'; b.setAttribute('aria-pressed', H.soundOn()); } }
  function sfx(name) {
    if (!H.soundOn() || !AC) return;
    try {
      ac = ac || new AC(); if (ac.state === 'suspended') ac.resume();
      const seq = { bid: [[660, 0, .08], [880, .07, .1]], sold: [[523, 0, .18], [659, .12, .18], [784, .24, .35]], go: [[440, 0, .12], [440, .5, .12], [440, 1, .12], [880, 1.5, .4]], ding: [[1175, 0, .18]], ok: [[784, 0, .1], [1047, .08, .14]], bad: [[220, 0, .2]] }[name] || [];
      for (const [f, at, d] of seq) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); }
    } catch (e) {}
  }
  H.sfx = sfx;
  function sounds(a, b) {
    if (!a || !b || a.v !== b.v) return;
    const st = PD.STEPS[b.step];
    if (a.lot && b.lot && a.lot.lot === b.lot.lot) { if (b.lot.top > a.lot.top) sfx('bid'); if (b.lot.closed && !a.lot.closed) sfx('sold'); }
    if (st.kind === 'raceRun' && PD.STEPS[a.step].kind !== 'raceRun') sfx('go');
    if (H.view === 'player' && H.me) { const pa = a.players[H.me], pb = b.players[H.me]; if (pa && pb && pb.notes.length && (pa.notes.length !== pb.notes.length || pa.notes[pa.notes.length - 1]?.t !== pb.notes[pb.notes.length - 1]?.t)) sfx(pb.notes[pb.notes.length - 1].tone === 'bad' ? 'bad' : 'ok'); }
  }

  // ---------- a finger is down inside #view ----------
  // Nothing re-renders until it lifts: replacing the element mid-press kills a slider drag and swallows taps.
  // Lifting off a slider always commits it, because a thumb released where it already stood fires no change event.
  let down = 0, presses = 0, slide = null;
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest || !e.target.closest('#view')) return;
    down = ++presses; slide = e.target.matches('input[type=range]') ? { el: e.target, moved: false, done: false } : null;
  }, true);
  const lift = (e) => {
    const id = down, s = slide; if (!id) return;
    setTimeout(() => { // after the click or change event that belongs to this press
      if (down === id) down = 0;
      if (s && !s.done && (e.type === 'pointerup' || s.moved)) { s.done = true; const f = H.A[s.el.dataset.change]; if (f) f(s.el.value, s.el); }
    }, 80);
  };
  document.addEventListener('pointerup', lift, true); document.addEventListener('pointercancel', lift, true);
  document.addEventListener('click', () => { down = 0; }, true);

  // ---------- drag and drop: card picture [data-drag=cardId] onto [data-drop="action:arg"] (tap still works) ----------
  // A press only becomes a drag after 6px of movement, so a tap on the picture still selects the card.
  let drag = null, press = null, swallowClick = 0, swallowEl = null;
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('[data-drag]'); if (!g) return;
    press = { g, x: e.clientX, y: e.clientY, pid: e.pointerId };
    // Android Chrome sends pointercancel once it decides a touch is a scroll; capturing now (with touch-action:none on the handle) keeps the drag ours.
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
  });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-drag]')) e.preventDefault(); });
  const startDrag = (e) => {
    const g = press.g; press = null;
    const card = g.closest('[data-card]') || g, r = card.getBoundingClientRect();
    const ghost = card.cloneNode(true); ghost.classList.add('ghost'); Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 50, pointerEvents: 'none' });
    document.body.appendChild(ghost);
    drag = { id: g.dataset.drag, el: g, ghost, dx: e.clientX - r.left, dy: e.clientY - r.top, over: null };
    try { g.setPointerCapture(e.pointerId); } catch (x) {}
    H.ui.sel = drag.id;
    drag.x = e.clientX; drag.y = e.clientY;
    const edge = () => { // drop zones are often below the fold on a phone: scroll while the finger rests near an edge
      if (!drag) return;
      const v = drag.y > innerHeight - 70 ? 12 : drag.y < 70 ? -12 : 0;
      if (v) { scrollBy(0, v); overAt(drag.x, drag.y); }
      requestAnimationFrame(edge);
    };
    requestAnimationFrame(edge);
  };
  const overAt = (x, y) => {
    const t = document.elementFromPoint(x, y), d = t && t.closest('[data-drop]');
    if (drag.over && drag.over !== d) drag.over.classList.remove('over');
    if (d) d.classList.add('over'); drag.over = d;
  };
  document.addEventListener('pointermove', (e) => {
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) startDrag(e);
    if (!drag) return;
    drag.ghost.style.left = e.clientX - drag.dx + 'px'; drag.ghost.style.top = e.clientY - drag.dy + 'px';
    drag.x = e.clientX; drag.y = e.clientY; overAt(e.clientX, e.clientY);
  });
  const endDrag = (e) => {
    press = null;
    if (!drag) return;
    const d = drag.over, id = drag.id; swallowEl = drag.el; drag.ghost.remove(); if (d) d.classList.remove('over'); drag = null;
    swallowClick = Date.now() + 400; // the click that follows a drag must not toggle the selection again
    if (d && e.type === 'pointerup') { const [act, ...rest] = d.dataset.drop.split(':'); H.ui.sel = id; const f = H.A[act]; if (f) f(rest.join(':')); }
    render(true);
  };
  document.addEventListener('click', (e) => { if (Date.now() < swallowClick && swallowEl && swallowEl.contains(e.target)) { e.stopPropagation(); e.preventDefault(); swallowClick = 0; } }, true);
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);

  // ---------- actions: data-act="name" data-arg="x" ----------
  H.A = {};
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    const f = H.A[b.dataset.act]; if (f) { e.preventDefault(); f(b.dataset.arg, b); }
  });
  document.addEventListener('input', (e) => { if (slide && slide.el === e.target) slide.moved = true; const t = e.target, k = t.dataset && t.dataset.bind; if (k && H.bind[k]) H.bind[k](t.value, t); });
  document.addEventListener('change', (e) => { if (slide && slide.el === e.target) { slide.done = true; down = 0; } const t = e.target, k = t.dataset && t.dataset.change; if (k && H.A[k]) H.A[k](t.value, t); });
  document.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target.dataset.submit; if (f && H.A[f]) H.A[f](e.target); });
  H.bind = {};
  H.A.sound = () => H.toggleSound();

  function boot() {
    runPad();
    for (const k of Object.keys(H.V)) if (k.startsWith('init')) H.V[k]();
    addEventListener('hashchange', route); route(); soundBtn(); liveBar();
    setInterval(frame, 100); requestAnimationFrame(anim);
  }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot); else boot();
}
