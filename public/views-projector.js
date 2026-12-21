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
    return '<div class="pgrid" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + pk.cards.map((c, i) => '<div class="pbox">' + ART.cardPic(c, 'full', pk.world) + '<div class="num" style="color:var(--np2);font-size:1.4cqw;margin-top:.6cqw">' + (i + 1) + '</div><div style="font-size:1.6cqw;font-weight:700;color:#fff;line-height:1.3">' + c.name + '</div><div class="ps">' + (c.desc || '') + '</div>' +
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
    const h = H(), R = h.room, st = R.step(), sl = R.s.slide || {};
    // External slides (Part B): shown when the Host turns them on, and always for the conclusion. Files come from this browser's storage.
    if (sl.deck && (sl.on || st.kind === 'conclusion')) return '<div class="proj"><div class="stage slide"><div id="slidebox" data-key="' + h.esc(sl.deck) + ':' + sl.idx + '"></div><button class="fsb" data-act="fullscreen">เต็มจอ (F)</button></div></div>';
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
      cls = ' lobbybg';
      const ready = (R.s.top10 || []).filter((id) => R.player(id).ready).length;
      inner = '<div class="ph">RACER LOBBY · ' + PD.CFG.race.length + ' เมตร · ' + PD.CFG.race.sec + ' วินาที · พร้อม ' + ready + '/10</div><h1 class="pt" style="font-size:3.4cqw">เตรียมเข้าเกต</h1><div class="pgrid rlobby">' +
        (R.s.top10 || []).map((id, i) => { const p = R.player(id), g = h.GATES[(p.lane - 1) % 10]; return '<div class="pbox rl' + (p.ready ? ' ok' : '') + '" style="animation-delay:' + i * 0.05 + 's"><span class="gate num" style="background:' + g[0] + ';color:' + g[1] + '">' + p.lane + '</span>' +
          '<img src="' + window.PDCHAR.url(p.avatar, 'main') + '" alt="" width="120" height="210"><div class="wn">' + h.esc(p.nick) + '</div>' +
          '<div class="rlit">' + Object.keys(p.items).map((k) => ART.img(k, 40, ';width:2.4cqw;height:auto;border-radius:.3cqw;background:' + ART.tint(k))).join('') + p.ults.map((u) => ART.img(u, 40, ';width:2.4cqw;height:auto;border-radius:.3cqw;box-shadow:0 0 0 .15cqw var(--ngold);background:' + ART.tint(u))).join('') + '</div>' +
          '<div class="ps">' + (p.ults.map((u) => PD.ULTS[u].name).join(', ') || 'ไม่มี Ultimate') + '</div><div class="rdy">' + (p.ready ? 'READY' : 'รอ') + '</div></div>'; }).join('') + '</div>';
    } else if (st.kind === 'raceRun' || (st.kind === 'raceResult' && R.s.race && R.s.race.result)) {
      return '<div class="proj"><div class="stage"><canvas id="race" aria-label="' + (st.kind === 'raceRun' ? 'สนามแข่งสด' : 'แท่นรางวัลในสนาม') + '"></canvas></div></div>';
    } else {
      inner = '<div class="ph">สรุป Workshop</div><h1 class="pt">รอสไลด์สรุปจากผู้สอน</h1><p class="pl">Host เลือกชุดสไลด์ในหน้า Host แล้วสไลด์จะขึ้นที่นี่</p>';
    }
    return '<div class="proj"><div class="stage' + cls + '"><div class="pad">' + inner + '</div>' + clock + '</div></div>';
  };

  // ---------- race canvas ----------
  V.initProjector = () => {
    fetch('/api/info').then((r) => r.json()).then((j) => { H().joinUrl = j.joinUrl; H().render(true); }).catch(() => {});
    H().A.fullscreen = () => { const v = document.getElementById('view'); if (document.fullscreenElement) document.exitFullscreen(); else if (v.requestFullscreen) v.requestFullscreen(); };
    addEventListener('keydown', (e) => { if (H().view === 'projector' && (e.key === 'f' || e.key === 'F') && !e.target.closest('input,textarea')) H().A.fullscreen(); });
    setInterval(() => { // fill the slide box from this browser's storage whenever the shown slide changes
      const box = document.getElementById('slidebox'); if (!box || box.dataset.loaded === box.dataset.key) return;
      const key = box.dataset.loaded = box.dataset.key, i = key.lastIndexOf(':'), deck = key.slice(0, i), idx = +key.slice(i + 1);
      window.PDLOCAL.all('decks').then((ds) => { const d = ds.find((x) => x.id === deck), s = d && d.slides[idx]; if (box.dataset.key === key) box.innerHTML = s ? window.PDLOCAL.slideHtml(s) : '<p class="pl" style="padding:4cqw;color:#fff">ไม่พบสไลด์นี้ในเบราว์เซอร์เครื่องนี้ เปิดหน้า Projector บนเครื่องเดียวกับหน้า Host</p>'; })
        .catch(() => { box.innerHTML = '<p class="pl" style="padding:4cqw;color:#fff">เบราว์เซอร์นี้เปิดที่เก็บไฟล์ไม่ได้</p>'; });
    }, 250);
  };
  // Race camera (Part M2): 2D pseudo-3D, three-quarter view of the track. The camera fits every runner, so all 10 stay on screen;
  // far lanes are smaller and shifted (front-oblique), background layers move slower than the track (parallax).
  // After the finish the same scene shows the podium on the track (Part M7).
  V.drawRace = () => {
    const h = H(), R = h.room, race = R.s.race, cv = document.getElementById('race');
    if (!cv || !race) return;
    const W = cv.clientWidth, Hh = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const t = R.s.t, L = PD.CFG.race.length, ids = Object.keys(race.runners), done = race.done, el = (t - race.startAt) / 1000;
    const ds = ids.map((id) => race.runners[id].dist), minD = Math.min(...ds), maxD = Math.max(...ds);
    const span = done ? 70 : Math.max(50, Math.min(150, maxD - minD + 34)), camX = done ? L - 20 : Math.max(0, Math.min(L - span + 14, minD - 10));
    const TW = W * 0.79; // track area; the leaderboard sits on the right
    // sky and lights
    const sky = c.createLinearGradient(0, 0, 0, Hh * 0.36); sky.addColorStop(0, '#0b1a20'); sky.addColorStop(1, '#1c3c48'); c.fillStyle = sky; c.fillRect(0, 0, W, Hh);
    for (let k = 0; k < 6; k++) { const x = ((k * 260 - camX * 2) % (W + 260) + W + 260) % (W + 260) - 130; c.fillStyle = '#ffffff18'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x - 60, Hh * 0.34); c.lineTo(x + 60, Hh * 0.34); c.fill(); c.fillStyle = '#fff7c2'; c.fillRect(x - 10, Hh * 0.02, 20, 6); }
    // far skyline (slow), stands with crowd (medium)
    c.fillStyle = '#16303a'; for (let x = -((camX * 1.5) % 90); x < W; x += 90) { c.fillRect(x, Hh * 0.13, 50, Hh * 0.1); c.fillRect(x + 54, Hh * 0.17, 30, Hh * 0.06); }
    const standT = Hh * 0.2, standB = Hh * 0.34;
    c.fillStyle = '#14262d'; c.fillRect(0, standT, W, standB - standT); c.fillStyle = '#de0468'; c.fillRect(0, standT - 6, W, 6);
    const cols = ['#fc5e8e', '#5fd0e4', '#ffd34d', '#a6e22e', '#e5f5f9'];
    c.globalAlpha = 0.65; for (let y = standT + 8; y < standB - 4; y += 11) for (let x = ((y / 11) % 2) * 7 - (camX * 5 % 14); x < W; x += 14) { c.fillStyle = cols[(Math.floor(x / 14) + Math.floor(y / 11) + Math.floor(t / 400)) % 5]; c.beginPath(); c.arc(x, y + Math.sin((x + t / 70) / 9) * 1.4, 2.8, 0, 7); c.fill(); } c.globalAlpha = 1;
    // track: 10 lanes, far (lane 1) at the top, near (lane 10) at the bottom
    const top = standB + 4, bot = Hh * 0.985, n = 10;
    const edge = (i) => top + (bot - top) * Math.pow(i / n, 1.25); // lanes widen toward the camera
    const sc = (i) => 0.55 + 0.45 * ((i + 0.5) / n), skew = (i) => (1 - sc(i)) * W * 0.12;
    const X = (d, i) => W * 0.04 + skew(i) + (d - camX) / span * TW * (0.82 + 0.18 * sc(i));
    for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#2f8f4e' : '#37a058'; c.fillRect(0, edge(i), W, edge(i + 1) - edge(i)); }
    c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.5; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(0, edge(i)); c.lineTo(W, edge(i)); c.stroke(); }
    c.font = '600 ' + Math.round(W * 0.01) + 'px Chakra Petch'; c.fillStyle = '#e5f5f9';
    for (let m = Math.ceil(camX / 10) * 10; m <= camX + span + 10; m += 10) { c.globalAlpha = 0.35; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(X(m, 0), edge(0)); c.lineTo(X(m, n - 1), edge(n)); c.lineTo(X(m, n - 1) + 2, edge(n)); c.lineTo(X(m, 0) + 2, edge(0)); c.fill(); c.globalAlpha = 1; c.fillStyle = '#e5f5f9'; c.fillText(m + 'm', X(m, 0) + 4, edge(0) + 12); }
    if (L <= camX + span + 20) { // finish line across every lane + arch
      for (let i = 0; i < n; i++) { const x = X(L, i), y0 = edge(i), y1 = edge(i + 1), sz = (y1 - y0) / 3; for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) { c.fillStyle = (k + j) % 2 ? '#111' : '#fff'; c.fillRect(x + j * sz, y0 + k * sz, sz, sz); } }
      const ax = X(L, 0); c.fillStyle = '#de0468'; c.fillRect(ax - 4, standT - 10, 8, edge(0) - standT + 10); c.fillRect(ax - 70, standT - 24, 140, 20); c.fillStyle = '#fff'; c.font = 'italic 700 ' + Math.round(W * 0.013) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText('FINISH', ax, standT - 9); c.textAlign = 'left';
    }
    const order = ids.slice().sort((a, b) => race.runners[b].dist - race.runners[a].dist);
    const pod = done && race.result ? race.result.slice(0, 3).map((x) => x.id) : [];
    // runners, far lane first so nearer girls overlap them
    ids.map((id) => R.player(id)).sort((a, b) => a.lane - b.lane).forEach((p) => {
      if (pod.includes(p.id)) return; // podium girls are drawn on the podium
      const r = race.runners[p.id], i = p.lane - 1, lh = edge(i + 1) - edge(i), y = edge(i) + lh * 0.8, s = lh * 2.1 / 5.6, x = X(r.dist, i); // girl stands about two lanes tall
      c.fillStyle = '#00000033'; c.beginPath(); c.ellipse(x, y, s * 2.2, s * 0.5, 0, 0, 7); c.fill();
      if (r.immuneUntil > t) { c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - s * 2.6, s * 3, 0, 7); c.stroke(); }
      else if (r.shields) { c.strokeStyle = '#7fb2ff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - s * 2.6, s * 2.9, 0, 7); c.stroke(); }
      const hit = r.effects.some((e) => e.kind === 'debuff'), boost = r.effects.some((e) => e.kind === 'buff' && e.until !== Infinity);
      if (boost && !r.finishAt) { c.strokeStyle = '#3ddc84aa'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - s * (3 + k), y - s * (1 + k * 1.2)); c.lineTo(x - s * (6 + k * 2), y - s * (1 + k * 1.2)); c.stroke(); } }
      const pose = r.finishAt ? (order[0] === p.id ? 'win' : 'f1') : hit ? 'stumble' : 'f' + (Math.floor(t / 60 + i * 3) % 8);
      const img = window.PDCHAR.sprite(p.avatar, p.lane, pose), hh = s * 5.6, ww = hh / 1.133;
      if (img.complete && img.naturalWidth) c.drawImage(img, x - ww / 2, y + s * 0.6 - hh, ww, hh);
      if (hit || boost) { const e = r.effects.filter((q) => q.until !== Infinity && q.until > t).sort((a, b) => b.until - a.until)[0]; if (e) { const bx = x + ww * 0.32, by = y - hh * 0.95, rr = s * 1.3; c.fillStyle = e.kind === 'debuff' ? '#d42a24' : '#0a8048'; c.beginPath(); c.arc(bx, by, rr, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '700 ' + Math.round(rr * 1.1) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText((e.kind === 'debuff' ? '▼' : '▲') + Math.ceil((e.until - t) / 1000), bx, by + rr * 0.4); c.textAlign = 'left'; } }
      c.font = '700 ' + Math.round(s * 1.05) + 'px Anuphan'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#0b1a20'; const tag = p.lane + ' ' + p.nick; c.strokeText(tag, x, y + s * 1.7); c.fillStyle = '#fff'; c.fillText(tag, x, y + s * 1.7); c.textAlign = 'left';
    });
    if (done && race.result) { // podium in the track, just past the finish line
      const cx = TW * 0.66, base = edge(8), bw = W * 0.09, hts = [Hh * 0.16, Hh * 0.11, Hh * 0.08];
      [[1, -1], [0, 0], [2, 1]].forEach(([k, slot]) => { const x0 = cx + slot * (bw + 6) - bw / 2, hgt = hts[k]; c.fillStyle = ['#ffd34d', '#d9e2e7', '#e8a26a'][k]; c.fillRect(x0, base - hgt, bw, hgt); c.strokeStyle = '#3a2a35'; c.lineWidth = 2.5; c.strokeRect(x0, base - hgt, bw, hgt);
        c.fillStyle = '#3a2a35'; c.font = 'italic 700 ' + Math.round(W * 0.03) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText(String(k + 1), x0 + bw / 2, base - hgt / 2 + W * 0.011);
        const x = race.result[k]; if (!x) return; const p = R.player(x.id), img = window.PDCHAR.sprite(p.avatar, p.lane, 'win'), sh = Hh * (k ? 0.22 : 0.26), sw = sh / 1.133;
        if (img.complete && img.naturalWidth) c.drawImage(img, x0 + bw / 2 - sw / 2, base - hgt - sh * 0.95, sw, sh);
        c.font = '700 ' + Math.round(W * 0.013) + 'px Anuphan'; c.lineWidth = 3; c.strokeStyle = '#0b1a20'; c.strokeText(p.nick, x0 + bw / 2, base - hgt - sh - 4); c.fillStyle = '#fff'; c.fillText(p.nick, x0 + bw / 2, base - hgt - sh - 4); c.textAlign = 'left'; });
      for (let k = 0; k < 60; k++) { const fx = (k * 97 + t / 6) % W, fy = ((k * 53) % Hh + t / 9 * (1 + k % 3)) % Hh; c.fillStyle = cols[k % 5]; c.fillRect(fx, fy, 5, 9); }
    }
    for (const f of race.fx) {
      const age = (t - f.t) / 1000; if (age > 1.6 || age < 0 || done) continue;
      const p = R.player(f.id), r = race.runners[f.id]; if (!p) continue;
      const i = p.lane - 1, s = (edge(i + 1) - edge(i)) * 2.1 / 5.6, x = X(r.dist, i), y = edge(i) - s * 3 - age * s * 2;
      c.globalAlpha = 1 - age / 1.6; c.fillStyle = f.tone === 'debuff' ? '#ff6b5e' : f.tone === 'buff' ? '#3ddc84' : f.tone === 'shuffle' ? '#b9a7f5' : '#7fb2ff';
      c.font = '700 ' + Math.round(W * 0.018) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText(f.text, x, y); c.globalAlpha = 1; c.textAlign = 'left';
    }
    const banner = (txt, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.font = 'italic 700 ' + Math.round(W * 0.07) + 'px Chakra Petch'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#0b1a20'; c.strokeText(txt, TW / 2, Hh * 0.3); c.fillText(txt, TW / 2, Hh * 0.3); c.globalAlpha = 1; c.textAlign = 'left'; };
    if (!done && el < 1.6) banner('GO!', '#ffd34d', 1 - el / 1.6);
    if (!done && race.shuffleAt && t - race.shuffleAt < 2500) banner('CHAOS COMMAND!', '#b9a7f5', 1 - (t - race.shuffleAt) / 2500);
    c.fillStyle = '#fff'; c.font = 'italic 700 ' + Math.round(W * 0.022) + 'px Chakra Petch'; c.fillText(done ? 'FINAL RESULT' : 'LIVE RACE', W * 0.02, Hh * 0.06);
    if (!done) { c.fillStyle = '#ffd34d'; c.font = '700 ' + Math.round(W * 0.02) + 'px Chakra Petch'; c.textAlign = 'right'; c.fillText(h.mmss(R.stepLeft()), TW, Hh * 0.06); c.textAlign = 'left'; }
    // leaderboard 1-10 beside the track: leader in gold, last place marked
    const bx = W * 0.805, by = Hh * 0.04, rowH = Hh * 0.088, list = done ? race.result.map((x) => x.id) : order;
    c.fillStyle = '#0b1a20e6'; c.fillRect(bx, by, W * 0.185, rowH * 10 + 10);
    list.forEach((id, k) => { const p = R.player(id), g = h.GATES[(p.lane - 1) % 10], y = by + 5 + rowH * k; c.fillStyle = k === 0 ? '#ffd34d33' : k === 9 ? '#ff6b5e22' : '#00000000'; c.fillRect(bx, y, W * 0.185, rowH - 2);
      c.fillStyle = g[0]; c.fillRect(bx + 8, y + rowH * 0.22, rowH * 0.5, rowH * 0.5); c.fillStyle = g[1]; c.font = '700 ' + Math.round(rowH * 0.32) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText(p.lane, bx + 8 + rowH * 0.25, y + rowH * 0.58);
      c.textAlign = 'left'; c.fillStyle = k === 0 ? '#ffd34d' : k === 9 ? '#ff9b91' : '#e5f5f9'; c.font = '700 ' + Math.round(rowH * 0.36) + 'px Anuphan'; c.fillText((k + 1) + ' ' + p.nick, bx + 14 + rowH * 0.5, y + rowH * 0.62);
      c.textAlign = 'right'; c.fillText(Math.round(race.runners[id].dist) + 'm', bx + W * 0.185 - 8, y + rowH * 0.62); c.textAlign = 'left'; });
    const lg = R.s.log[R.s.log.length - 1];
    if (lg && !done) { c.fillStyle = '#0b1a20cc'; c.fillRect(0, Hh - W * 0.026, TW + W * 0.01, W * 0.026); c.fillStyle = '#e5f5f9'; c.font = '600 ' + Math.round(W * 0.012) + 'px Anuphan'; c.fillText(lg.text, W * 0.02, Hh - W * 0.008); }
  };
}
