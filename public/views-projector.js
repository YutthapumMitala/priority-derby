// Projector view (16:9 stage scaled with container units) + race canvas.
{
  const V = window.V = window.V || {};
  const H = () => window.H;
  const ART = window.PDART;
  const NO = { moscow: 1, kano: 2, evc: 3, wsjf: 4 };
  const clock = '<div class="pclock" data-live="timer"></div>';
  const pic = (id, cqw) => '<span class="artf" style="display:block;width:' + cqw + 'cqw;flex:none;background:' + ART.tint(id) + '">' + ART.img(id, 160, ';width:100%;height:auto') + '</span>';
  const PH = { 1: ['RACER AUCTION · เฉพาะ TOP 10', 'var(--ngold)'], 2: ['SUPPORTER AUCTION · ผู้เล่นนอก TOP 10', 'var(--nbuff)'] };

  // QR lobby: logo, big QR, room code, countdown, count/max, connection, role wall with entrance animation.
  function lobby(R, h, st) {
    const ps = R.list(), n = Math.min(PD.CFG.maxPlayers, ps.length), t = R.s.t;
    const cards = ps.slice(-18).reverse().map((p) => '<div class="pbox who' + (t - p.joinedAt < 4000 ? ' enter' : '') + '">' + h.avatar(p.avatar, '', 34) + '<div style="min-width:0"><div class="wn">' + h.esc(p.nick) + '</div><div class="ps ell">' + h.esc(p.role) + '</div></div>' + (p.crit ? '<span class="wc" title="' + PD.CRIT_TH[p.crit[0]] + '">' + ART.crit(p.crit[0], 16) + '</span>' : '') + '</div>').join('');
    return '<div class="lobby"><div class="lq"><img src="/qr.svg" alt="QR สำหรับเข้าห้อง" class="qr"><div class="num code">ห้อง DERBY-7Q</div><div class="num ps" style="word-break:break-all;color:#fff">' + h.esc(h.joinUrl || '') + '</div></div>' +
      '<div class="lm"><div class="row" style="gap:1cqw;flex-wrap:nowrap"><img src="/logo-mark.svg" alt="" width="48" height="48" style="width:4cqw;height:4cqw"><span class="ph">' + (st.kind === 'join' ? 'สแกน QR เพื่อเข้าห้อง' : st.kind === 'profile' ? 'ตั้งชื่อ บทบาท แต่งชุด' : 'เลือกเกณฑ์ 3 อันดับ') + '</span></div>' +
      '<h1 class="pt" style="font-size:5.4cqw">PRIORITY DERBY</h1>' +
      '<div class="row" style="gap:2cqw;align-items:baseline"><span class="num pcount">' + n + '<span>/' + PD.CFG.maxPlayers + '</span></span><span class="pl">คนในห้อง · เลือกเกณฑ์แล้ว ' + ps.filter((p) => p.crit).length + ' · เริ่มใน <b class="num" data-live="timer"></b></span></div>' +
      (n >= PD.CFG.maxPlayers ? '<div class="pbox" style="color:var(--ngold);font-weight:700;font-size:1.6cqw;margin-top:.6cqw">ROOM FULL · ห้องเต็มแล้ว</div>' : '') +
      '<div class="ph" style="color:var(--np1);margin-top:1.2cqw">ROLE WALL</div><div class="pgrid rolewall">' + cards + '</div></div></div>';
  }
  function cardsRow(pk, g) {
    return '<div class="pgrid" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + pk.cards.map((c, i) => '<div class="pbox">' + ART.cardPic(c, 260, pk.world).replace(/width:260px;height:195px/, 'width:100%;aspect-ratio:4/3') + '<div class="num" style="color:var(--np2);font-size:1.4cqw;margin-top:.6cqw">' + (i + 1) + '</div><div style="font-size:1.6cqw;font-weight:700;color:#fff;line-height:1.3">' + c.name + '</div><div class="ps">' + (c.desc || '') + '</div>' +
      (g === 'wsjf' ? '<div class="ps" style="margin-top:.3cqw">Deadline ' + c.dl + ' · งาน' + PD.SIZE3[c.size] + '</div>' : '') + (g === 'kano' ? '<div class="ps" style="margin-top:.3cqw">"' + c.say[0] + '" / "' + c.say[1] + '"</div>' : '') + '</div>').join('') + '</div>';
  }
  function worldStrip(R, h, pk) {
    const w = pk.world, t = h.worldOf(w);
    return '<div class="row" style="flex-wrap:nowrap;gap:1.4cqw;margin:.4cqw 0 1cqw"><span class="pbox" style="padding:.4cqw;background:' + ART.WORLD_TINT[w] + '">' + h.scene(t.scene, 120).replace('width="120" height="90"', 'width="100%" height="100%" style="width:9cqw;height:6.75cqw;display:block"') + '</span><div><div class="ph" style="color:var(--np1)">' + ART.crit(w, 18) + ' โลกของห้อง: ' + h.esc(t.name) + (R.s.themeOverride ? ' · Host เลือก' : '') + '</div><div style="font-size:2.2cqw;font-weight:700;color:#fff">' + h.esc(pk.title) + '</div><div class="pl">' + h.esc(pk.story) + '</div></div></div>';
  }
  // Response Wall: 6 answers a page, rotating every 8 seconds unless the Host pauses. Order is arrival time, never a ranking.
  function wall(R, h, game) {
    const list = R.wallList({ game }), per = 6, pages = Math.max(1, Math.ceil(list.length / per)), pg = R.wallPage(pages) % pages, w = R.s.wall;
    const items = list.slice(pg * per, pg * per + per);
    return '<div class="row" style="justify-content:space-between"><span class="ph" style="color:var(--ngold)">RESPONSE WALL · ' + list.length + ' คำตอบ' + (w.fw ? ' · โลก ' + PD.WORLDS[w.fw].name : '') + '</span><span class="ps num">หน้า ' + (pg + 1) + '/' + pages + (w.paused ? ' · หยุดหมุน' : '') + '</span></div>' +
      '<div class="pgrid wallg">' + (items.length ? items.map((x) => { const p = R.player(x.id); return '<div class="pbox wa' + (x.hi ? ' hi' : '') + '"><div class="wt">"' + h.esc(x.text) + '"</div><div class="ps">' + (w.anon ? 'ผู้เข้าร่วม' : h.esc(p.nick) + ' · ' + h.esc(p.role)) + '</div><div class="ps">' + ART.crit(x.world, 13) + ' ' + PD.WORLDS[x.world].name + ' · ' + PD.TECH[x.game].title.split(' · ')[0] + '</div></div>'; }).join('') : '<div class="pbox ps">รอคำตอบแรก</div>') + '</div>' +
      '<p class="ps" style="margin-top:.8cqw">ไม่มีถูกผิด ไม่มีคะแนน และไม่จัดอันดับคำตอบ</p>';
  }
  function leaders(R, h, n) {
    return R.ranked().slice(0, n).map((p, i) => '<div class="row" style="justify-content:space-between;font-size:1.5cqw;padding:.3cqw 0;border-bottom:1px solid var(--night3)"><span><b class="num" style="color:' + (i ? 'var(--nmuted)' : 'var(--ngold)') + '">' + (i + 1) + '</b> <b style="color:#fff">' + h.esc(p.nick) + '</b> <span class="ps">' + h.esc(p.role) + '</span></span><span class="num" style="color:var(--ngold)">' + R.total(p) + '</span></div>').join('');
  }
  function keyLabel(g, k) {
    if (g === 'moscow') return { M: 'MUST', S: 'SHOULD', C: 'COULD', W: "WON'T" }[k];
    if (g === 'kano') return (PD.KANO_TYPES.find((x) => x[0] === k) || [0, '-'])[1];
    return PD.TECH.wsjf.slots[k];
  }
  function gameView(R, h, st) {
    const g = st.phase, top = R.worldTop(), pk = PD.pack(top, g), n = R.list().length, gs = (p) => p.games[g] || {};
    const headline = '<div class="ph">เกม ' + NO[g] + '/4 · ' + h.STEP_TH[st.kind] + '</div><h1 class="pt" style="font-size:3.4cqw">' + PD.TECH[g].title + '</h1>';
    if (st.kind === 'scenario' || st.kind === 'task' || st.kind === 'rank') {
      const done = st.kind === 'task' ? R.list().filter((p) => gs(p).placed).length : st.kind === 'rank' ? R.list().filter((p) => gs(p).ranking).length : 0;
      return headline + worldStrip(R, h, pk) + cardsRow(pk, g) + '<p class="ps" style="margin-top:.6cqw">บนมือถือ แต่ละคนเล่นในโลกตามเกณฑ์อันดับ 1 ของตัวเอง กติกาเดียวกัน ต่างแค่ฉากและเนื้อหา</p>' +
        (st.kind !== 'scenario' ? '<div style="margin-top:.6cqw"><div class="row" style="justify-content:space-between"><span class="pl">' + (st.kind === 'task' ? 'ส่งภารกิจแล้ว' : 'จัดอันดับตามเกณฑ์ตัวเองแล้ว (8 จาก 10 คะแนน)') + '</span><span class="num pl">' + done + '/' + n + '</span></div><div class="pbar" style="margin-top:.5cqw"><i style="width:' + done / Math.max(1, n) * 100 + '%"></i></div></div>' : '');
    }
    if (st.kind === 'open') return headline + '<div class="pbox" style="font-size:1.8cqw;line-height:1.45;color:#fff;margin-bottom:1cqw">' + h.esc(pk.question.replace('{role}', '[บทบาทของคุณ]')) + '</div>' + wall(R, h, g);
    const mine = R.list().filter((p) => gs(p).world === top), ck = PD.techniqueChecks(pk, null);
    const pct = (i) => mine.length ? Math.round(mine.filter((p) => PD.techniqueChecks(pk, gs(p).placed)[i].ok).length / mine.length * 100) : 0;
    const name = (id) => pk.cards.find((c) => c.id === id).name;
    const rows = g === 'evc' ? ck.map((x, i) => '<div class="pbox row" style="gap:1cqw;flex-wrap:nowrap"><span class="num" style="min-width:9cqw;font-size:1.6cqw;color:var(--np2)">' + (x.id === 'best' ? 'คุ้มที่สุด' : 'ควรรอ') + '</span><b style="flex:1;color:#fff;font-size:1.6cqw">' + name(x.key) + '</b><span class="num" style="font-size:1.8cqw;color:var(--nbuff)">' + pct(i) + '%</span></div>').join('')
      : ck.map((x, i) => { const c = pk.cards.find((y) => y.id === x.id); return '<div class="pbox row" style="gap:1cqw;flex-wrap:nowrap"><span class="num" style="min-width:10cqw;font-size:1.5cqw;color:var(--np2)">' + keyLabel(g, x.key) + '</span><span style="flex:1"><b style="color:#fff;font-size:1.5cqw">' + c.name + '</b>' + (c.why ? '<br><span class="ps">' + c.why + '</span>' : '') + '</span><span class="num" style="font-size:1.8cqw;color:var(--nbuff)">' + pct(i) + '%</span></div>'; }).join('');
    return headline + '<div class="pgrid" style="grid-template-columns:1.25fr 1fr;align-items:start"><div class="pgrid"><div class="ps">เฉลยโลก ' + PD.WORLDS[top].name + ' · % ที่ตอบถูกในผู้เล่นโลกนี้ ' + mine.length + ' คน · โลกอื่นดูเฉลยของตัวเองบนมือถือ</div>' + rows + '</div>' +
      '<div class="pbox"><div class="ph" style="color:var(--ngold)">อันดับสะสม</div>' + leaders(R, h, 8) + '<div class="ps" style="margin-top:.6cqw">Criteria Alignment 8 + Technique Mastery 2 ต่อเกม</div></div></div>';
  }
  function shopCol(R, sh, label, ink) {
    return '<div class="pbox"><div class="ph" style="color:' + ink + '">' + label + '</div>' + Object.entries(PD.ITEMS).filter(([, v]) => v.shop === sh).map(([k, it]) => '<div class="row" style="margin-top:.8cqw;flex-wrap:nowrap;gap:1cqw;align-items:flex-start">' + pic(k, 5) + '<div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between;font-size:1.4cqw"><b style="color:#fff">' + it.name + '</b><span class="num">' + R.s.stock[k] + '/' + it.stock + '</span></div><div class="ps">' + it.price + ' Gold · ' + PD.ITEM_TYPE_TH[it.type] + ' · ' + it.desc + '</div><div class="pbar" style="margin-top:.3cqw"><i style="width:' + R.s.stock[k] / Math.max(1, it.stock) * 100 + '%;background:' + ink + '"></i></div></div></div>').join('') + '</div>';
  }
  function lots(R, h, phase) {
    return PD.LOTS[phase].map((k) => { const u = PD.ULTS[k], s = R.s.sold.find((x) => x.lot === k); return '<div class="pbox">' + pic(k, 8) + '<div style="font-family:Chakra Petch;font-weight:700;font-style:italic;font-size:1.7cqw;color:#fff">' + u.name + '</div><div class="ps">' + u.desc + '</div>' + (s ? '<div class="num" style="font-size:1.5cqw;color:var(--nbuff);margin-top:.4cqw">' + (s.id ? 'SOLD · ' + h.esc(h.nick(s.id)) + ' · ' + s.price + ' G' : 'ไม่มีผู้ประมูล') + '</div>' : '') + '</div>'; }).join('');
  }

  V.projector = () => {
    const h = H(), R = h.room, st = R.step();
    let inner = '', cls = '';
    if (['join', 'profile', 'criteria'].includes(st.kind)) { inner = lobby(R, h, st); cls = ' lobbybg'; }
    else if (PD.GAME_IDS.includes(st.phase)) inner = gameView(R, h, st);
    else if (st.kind === 'wall') inner = '<div class="ph">Open Response Wall + Score Reveal</div><h1 class="pt" style="font-size:3.4cqw">ความคิดของทั้งห้อง</h1><div class="pgrid" style="grid-template-columns:1.6fr 1fr;align-items:start"><div>' + wall(R, h, null) + '</div><div class="pbox"><div class="ph" style="color:var(--ngold)">คะแนนเรียนรู้</div>' + leaders(R, h, 10) + '</div></div>';
    else if (st.kind === 'top10') {
      cls = ' lobbybg';
      inner = '<p class="derbyt">YOUR PRIORITY. YOUR STRATEGY.<br><span>NOW THE DERBY BEGINS.</span></p><div class="pgrid t10" style="grid-template-columns:repeat(5,minmax(0,1fr))">' +
        R.s.top10.map((id, i) => { const p = R.player(id); return '<div class="pbox" style="text-align:center;animation-delay:' + (1.6 + i * 0.08) + 's"><div class="num" style="color:var(--ngold);font-size:1.6cqw">' + (i + 1) + '</div>' + h.avatar(p.avatar, p.lane, 64) + '<div style="font-size:1.4cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="num ps">' + R.total(p) + '</div></div>'; }).join('') + '</div>';
    } else if (st.phase === 'shop') {
      inner = '<div class="ph">' + (st.kind === 'shopOpen' ? 'ร้านเปิด ใครกดก่อนได้ก่อน · ทุกคนเริ่มที่ ' + PD.CFG.gold + ' Gold' : st.kind === 'shopBrief' ? 'ร้านกำลังจะเปิด · ทุกคนได้ ' + PD.CFG.gold + ' Gold' : 'ร้านปิดแล้ว · Gold ที่เหลือใช้ประมูล') + '</div><h1 class="pt" style="font-size:3.4cqw">CLOSED SHOP</h1><div class="pgrid" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
        shopCol(R, 'racer', 'RACER SHOP · TOP 10', 'var(--ngold)') + shopCol(R, 'non', 'NON-RACER SHOP · ช่วยและป่วนในร้านเดียว', 'var(--nbuff)') + '</div>';
    } else if (['auctionBrief', 'auctionMid', 'auctionWrap'].includes(st.kind)) {
      inner = '<div class="ph">Open Ascending Auction · เริ่ม ' + PD.CFG.auction.start + ' Gold · ชนะได้หลายรายการถ้า Gold พอ</div><h1 class="pt" style="font-size:3.4cqw">' + (st.kind === 'auctionWrap' ? 'ผลประมูล' : st.kind === 'auctionMid' ? 'ต่อไป SUPPORTER AUCTION' : 'ประมูล 2 เฟส') + '</h1>' +
        [1, 2].map((ph) => '<div class="ph" style="color:' + PH[ph][1] + ';margin-top:.6cqw">' + PH[ph][0] + '</div><div class="pgrid" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-top:.4cqw">' + lots(R, h, ph) + '</div>').join('');
    } else if (st.kind === 'lot' && R.s.lot) {
      const lot = R.s.lot, u = PD.ULTS[lot.lot];
      inner = '<div class="ph" style="color:' + PH[lot.phase][1] + '">' + PH[lot.phase][0] + '</div><div class="row" style="flex-wrap:nowrap;gap:2cqw">' + pic(lot.lot, 16) + '<div><h1 class="pt" style="font-size:5.4cqw">' + u.name + '</h1><p class="pl">' + u.desc + '</p></div></div>' +
        '<div class="pgrid" style="grid-template-columns:1.3fr 1fr;margin-top:1.4cqw;align-items:start"><div class="pbox"><div class="ps">ราคาปัจจุบัน</div><div class="num" style="font-size:9cqw;line-height:1;color:#fff">' + (lot.top || PD.CFG.auction.start) + '<span style="font-size:3cqw;color:var(--ngold)"> G</span></div><div style="font-size:2.2cqw;font-weight:700;color:var(--ngold)">' + (lot.leader ? h.esc(h.nick(lot.leader)) : 'รอข้อเสนอแรก') + '</div>' + (lot.extended ? '<div class="ps">Anti-sniping ต่อเวลาแล้ว ' + lot.extended + ' ครั้ง</div>' : '') + '</div>' +
        '<div class="pbox"><div class="ps">ข้อเสนอล่าสุด</div>' + lot.bids.slice(0, 7).map((b, i) => '<div class="row" style="justify-content:space-between;font-size:1.5cqw;color:' + (i ? 'var(--nmuted)' : '#fff') + '"><span>' + h.esc(h.nick(b.id)) + '</span><span class="num">' + b.amount + '</span></div>').join('') + '</div></div>' +
        (lot.closed ? '<div class="soldp">SOLD</div>' : '');
    } else if (st.kind === 'raceBrief') {
      inner = '<div class="ph">LIVE RACE · ' + PD.CFG.race.length + ' เมตร · ' + PD.CFG.race.sec + ' วินาที</div><h1 class="pt" style="font-size:3.4cqw">เตรียมเข้าเกต</h1><div class="pgrid" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-top:1cqw">' +
        (R.s.top10 || []).map((id) => { const p = R.player(id); return '<div class="pbox" style="text-align:center">' + h.avatar(p.avatar, p.lane, 64) + '<div style="font-size:1.4cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="ps">' + (Object.keys(p.items).map((k) => PD.ITEMS[k].name).concat(p.ults.map((u) => PD.ULTS[u].name)).join(', ') || 'ไม่มีไอเทม') + '</div></div>'; }).join('') + '</div>' +
        '<p class="pl" style="margin-top:1cqw">Race Power = กด RUN + บัพ − ผลโจมตี · บัพธรรมดารวมไม่เกิน +3% ผลโจมตีธรรมดาไม่เกิน −3%</p>';
    } else if (st.kind === 'raceRun') {
      return '<div class="proj"><div class="stage"><canvas id="race" aria-label="สนามแข่งสด"></canvas></div></div>';
    } else if (st.kind === 'raceResult' && R.s.race && R.s.race.result) {
      const res = R.s.race.result;
      inner = '<div class="ph">ผลการแข่ง</div><h1 class="pt">' + h.esc(h.nick(res[0].id)) + ' ชนะ</h1><div class="pgrid" style="grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin-top:1cqw">' +
        [1, 0, 2].map((i) => { const x = res[i]; if (!x) return '<div></div>'; const p = R.player(x.id); return '<div class="pbox" style="text-align:center;padding-bottom:' + [5, 3, 1.5][i] + 'cqw">' + h.avatar(p.avatar, p.lane, 90) + '<div class="num" style="font-size:3cqw;color:var(--ngold)">' + x.place + '</div><div style="font-size:1.6cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="ps">กด ' + x.taps + ' ครั้ง · นับ ' + x.accepted + '</div></div>'; }).join('') + '</div>' +
        '<div class="ps" style="margin-top:1cqw">' + res.slice(3).map((x) => x.place + '. ' + h.esc(h.nick(x.id))).join(' · ') + '</div><p class="ps">ผลแข่งไม่เปลี่ยนคะแนนเรียนรู้</p>';
    } else {
      // shortcut: the conclusion is meant to show the Host's own uploaded slides; that arrives in Phase 3.
      inner = '<div class="ph">สรุป Workshop</div><h1 class="pt">พักจอ รอสไลด์สรุปของผู้สอน</h1><p class="pl">ช่วงสรุปใช้สไลด์ที่ Host อัปโหลดจากภายนอก (เพิ่มในเฟส 3)</p>';
    }
    return '<div class="proj"><div class="stage' + cls + '"><div class="pad">' + inner + '</div>' + clock + '</div></div>';
  };

  // ---------- race canvas ----------
  V.initProjector = () => { fetch('/api/info').then((r) => r.json()).then((j) => { H().joinUrl = j.joinUrl; H().render(true); }).catch(() => {}); };
  V.drawRace = () => {
    const h = H(), R = h.room, race = R.s.race, cv = document.getElementById('race');
    if (!cv || !race) return;
    const W = cv.clientWidth, Hh = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = R.s.t, L = PD.CFG.race.length, ids = Object.keys(race.runners);
    const lead = Math.max(...ids.map((id) => race.runners[id].dist)), camX = Math.max(0, Math.min(L - 55, lead - 45)), span = 60;
    c.fillStyle = '#0b1a20'; c.fillRect(0, 0, W, Hh);
    const standB = Hh * 0.24;
    c.fillStyle = '#14262d'; c.fillRect(0, Hh * 0.08, W, standB - Hh * 0.08);
    const cols = ['#fc5e8e', '#5fd0e4', '#ffd34d', '#a6e22e', '#e5f5f9'];
    c.globalAlpha = 0.6; for (let y = Hh * 0.11; y < standB - 6; y += 12) for (let x = ((y / 12) % 2) * 8 - (camX * 6 % 16); x < W * 0.78; x += 16) { c.fillStyle = cols[(Math.floor(x / 16) + Math.floor(y / 12) + Math.floor(t / 500)) % 5]; c.beginPath(); c.arc(x, y + Math.sin((x + t / 60) / 9) * 1.5, 3, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#de0468'; c.fillRect(0, Hh * 0.05, W, Hh * 0.03);
    const top = standB + 6, bot = Hh * 0.97, vp = W * 0.5;
    c.fillStyle = '#2f8f4e'; c.fillRect(0, top - 6, W, bot - top + 6);
    const laneY = (i) => top + (bot - top) * (Math.pow((i + 0.5) / 10, 0.85));
    const sc = (i) => 0.55 + 0.45 * (i / 9);
    const X = (d, i) => { const base = W * 0.06 + (d - camX) / span * W * 0.86; return vp + (base - vp) * (0.85 + 0.15 * sc(i)); };
    c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5;
    for (let i = 0; i <= 10; i++) { const y = top + (bot - top) * Math.pow(i / 10, 0.85); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let m = Math.ceil(camX / 10) * 10; m <= camX + span + 10; m += 10) { const x = X(m, 9); c.fillStyle = '#ffffff22'; c.fillRect(x, top, 2, bot - top); c.fillStyle = '#e5f5f9'; c.font = '600 ' + Math.round(W * 0.011) + 'px Chakra Petch'; c.fillText(m + 'm', x + 3, top + 14); }
    if (L <= camX + span + 5) { const fx = X(L, 9); for (let y = top; y < bot; y += 8) { c.fillStyle = (Math.floor(y / 8) % 2) ? '#fff' : '#111'; c.fillRect(fx, y, 8, 8); } }
    const order = ids.slice().sort((a, b) => race.runners[b].dist - race.runners[a].dist);
    ids.map((id) => R.player(id)).sort((a, b) => a.lane - b.lane).forEach((p) => {
      const r = race.runners[p.id], i = p.lane - 1, y = laneY(i), s = sc(i) * W * 0.011, x = X(r.dist, i);
      if (r.immuneUntil > t) { c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - s * 1.2, s * 2.3, 0, 7); c.stroke(); }
      else if (r.shields) { c.strokeStyle = '#7fb2ff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - s * 1.2, s * 2.2, 0, 7); c.stroke(); }
      if (r.effects.some((e) => e.kind === 'debuff')) { c.fillStyle = '#ff6b5e55'; c.beginPath(); c.arc(x, y - s, s * 2.4, 0, 7); c.fill(); }
      if (r.effects.some((e) => e.kind === 'buff' && e.until !== Infinity)) { c.fillStyle = '#3ddc8455'; c.beginPath(); c.arc(x - s * 1.4, y - s, s * 1.8, 0, 7); c.fill(); }
      const pose = r.finishAt ? (order[0] === p.id ? 'win' : 'r1') : r.effects.some((e) => e.kind === 'debuff') ? 'stumble' : 'r' + (Math.floor(t / 90 + i * 2) % 4);
      const img = window.PDCHAR.sprite(p.avatar, p.lane, pose), hh = s * 5.6, ww = hh / 1.133;
      if (img.complete && img.naturalWidth) c.drawImage(img, x - ww / 2, y + s * 0.9 - hh, ww, hh);
      c.font = '700 ' + Math.round(s * 0.95) + 'px Anuphan'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#0b1a20'; c.strokeText(p.nick, x, y + s * 1.5); c.fillStyle = '#fff'; c.fillText(p.nick, x, y + s * 1.5);
      c.textAlign = 'left';
    });
    for (const f of race.fx) {
      const age = (t - f.t) / 1000; if (age > 1.6 || age < 0) continue;
      const p = R.player(f.id), r = race.runners[f.id]; if (!p) continue;
      const i = p.lane - 1, s = sc(i) * W * 0.011, x = X(r.dist, i), y = laneY(i) - s * 3.6 - age * s * 2;
      c.globalAlpha = 1 - age / 1.6; c.fillStyle = f.tone === 'debuff' ? '#ff6b5e' : f.tone === 'buff' ? '#3ddc84' : f.tone === 'shuffle' ? '#b9a7f5' : '#7fb2ff';
      c.font = '700 ' + Math.round(W * 0.018) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText(f.text, x, y); c.globalAlpha = 1; c.textAlign = 'left';
    }
    if (race.shuffleAt && t - race.shuffleAt < 2500) { // big banner so the room sees why the order jumped
      c.globalAlpha = 1 - (t - race.shuffleAt) / 2500; c.fillStyle = '#7c5ce0'; c.font = 'italic 700 ' + Math.round(W * 0.06) + 'px Chakra Petch'; c.textAlign = 'center';
      c.fillText('CHAOS COMMAND!', W / 2, Hh * 0.3); c.globalAlpha = 1; c.textAlign = 'left';
    }
    c.fillStyle = '#fff'; c.font = 'italic 700 ' + Math.round(W * 0.022) + 'px Chakra Petch'; c.fillText('LIVE RACE', W * 0.02, Hh * 0.045 + W * 0.012);
    c.fillStyle = '#ffd34d'; c.font = '700 ' + Math.round(W * 0.02) + 'px Chakra Petch'; c.textAlign = 'right'; c.fillText(h.mmss(R.stepLeft()), W * 0.98, Hh * 0.045 + W * 0.012); c.textAlign = 'left';
    const bx = W * 0.79, by = Hh * 0.1, rowH = W * 0.017;
    c.fillStyle = '#0b1a20dd'; c.fillRect(bx, by, W * 0.19, rowH * 10.6);
    order.forEach((id, k) => { const p = R.player(id); c.fillStyle = k ? '#e5f5f9' : '#ffd34d'; c.font = '700 ' + Math.round(rowH * 0.7) + 'px Anuphan'; c.fillText((k + 1) + '. ' + p.nick, bx + 8, by + rowH * (k + 0.9)); c.textAlign = 'right'; c.fillText(Math.round(race.runners[id].dist) + 'm', bx + W * 0.19 - 8, by + rowH * (k + 0.9)); c.textAlign = 'left'; });
    const lg = R.s.log[R.s.log.length - 1];
    if (lg) { c.fillStyle = '#0b1a20cc'; c.fillRect(0, Hh - W * 0.028, W, W * 0.028); c.fillStyle = '#e5f5f9'; c.font = '600 ' + Math.round(W * 0.013) + 'px Anuphan'; c.fillText(lg.text, W * 0.02, Hh - W * 0.009); }
  };
}
