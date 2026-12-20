// Projector view (16:9 stage scaled with container units) + race canvas.
{
  const V = window.V = window.V || {};
  const H = () => window.H;
  const ART = window.PDART;
  const PHC = ['', 'var(--ngold)', 'var(--np1)', 'var(--np2)'], PHT = ['', 'TOP 10', 'SUPPORTER / SABOTEUR', 'ทุกคน'];
  // picture sized in container units so it scales with the projector stage
  const pic = (id, cqw) => '<span class="artf" style="display:block;width:' + cqw + 'cqw;flex:none;background:' + ART.tint(id) + '">' + ART.img(id, 160, ';width:100%;height:auto') + '</span>';
  const NO = { moscow: 1, kano: 2, evc: 3, wsjf: 4 };
  const clock = '<div class="pclock" data-live="timer"></div>';

  function roleWall(R, h) {
    const ps = R.list().slice(-24).reverse();
    return '<div class="pgrid" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:66cqw">' + ps.slice(0, 18).map((p) => '<div class="pbox" style="display:flex;gap:.8cqw;align-items:center;padding:.7cqw 1cqw">' + h.avatar(p.avatar, '', 34) + '<div style="min-width:0"><div style="font-size:1.3cqw;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + h.esc(p.nick) + '</div><div class="ps" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + h.esc(p.role) + '</div></div></div>').join('') + '</div>';
  }
  function gameCards(g) {
    const G = PD.GAMES[g];
    return '<div class="pgrid" style="grid-template-columns:repeat(4,minmax(0,1fr))">' + G.cards.map((c, i) => '<div class="pbox">' + pic(c.id, 19).replace('width:19cqw', 'width:100%') + '<div class="num" style="color:var(--np2);font-size:1.4cqw;margin-top:.6cqw">' + (i + 1) + '</div><div style="font-size:1.6cqw;font-weight:700;color:#fff;line-height:1.3">' + c.name + '</div>' +
      (c.tags ? '<div class="ps" style="margin-top:.4cqw">' + Object.values(c.tags).join(' · ') + '</div>' : '') + (c.interview ? '<div class="ps" style="margin-top:.4cqw">พลิกดูผลสัมภาษณ์บนมือถือ</div>' : '') + '</div>').join('') + '</div>';
  }
  function keyLabel(g, k) {
    if (g === 'moscow') return { M: 'ต้องมี', S: 'ควรมี', C: 'มีก็ดี', W: 'ยังไม่ทำ' }[k];
    if (g === 'kano') return { M: 'Must-be', O: 'One-dimensional', A: 'Attractive', I: 'Indifferent', R: 'Reverse' }[k];
    if (g === 'evc') return 'คุณค่า' + ['ต่ำ', 'กลาง', 'สูง'][k[0]] + ' / ภาระ' + ['น้อย', 'กลาง', 'มาก'][k[1]];
    return PD.GAMES.wsjf.slots[k];
  }
  function leaders(R, h, n) {
    return R.ranked().slice(0, n).map((p, i) => '<div class="row" style="justify-content:space-between;font-size:1.5cqw;padding:.3cqw 0;border-bottom:1px solid var(--night3)"><span><b class="num" style="color:' + (i ? 'var(--nmuted)' : 'var(--ngold)') + '">' + (i + 1) + '</b> <b style="color:#fff">' + h.esc(p.nick) + '</b> <span class="ps">' + h.esc(p.role) + '</span></span><span class="num" style="color:var(--ngold)">' + R.total(p) + '</span></div>').join('');
  }
  function gameView(R, h, st) {
    const g = st.phase, G = PD.GAMES[g], n = R.list().length, gs = (p) => p.games[g] || {};
    const top = '<div class="ph">เกม ' + NO[g] + '/4 · ' + h.STEP_TH[st.kind] + '</div><h1 class="pt">' + G.title + '</h1>';
    if (st.kind === 'scenario' || st.kind === 'task' || st.kind === 'rank') {
      const done = st.kind === 'task' ? R.list().filter((p) => gs(p).placed).length : st.kind === 'rank' ? R.list().filter((p) => gs(p).ranking).length : 0;
      return top + '<p class="pl" style="max-width:70cqw">' + G.scenario + '</p><div style="margin-top:1.4cqw">' + gameCards(g) + '</div>' +
        (st.kind !== 'scenario' ? '<div style="margin-top:1.6cqw"><div class="row" style="justify-content:space-between" ><span class="pl">' + (st.kind === 'task' ? 'ส่งภารกิจแล้ว' : 'จัดอันดับตามเกณฑ์ตัวเองแล้ว (8 จาก 10 คะแนน)') + '</span><span class="num pl">' + done + '/' + n + '</span></div><div class="pbar" style="margin-top:.5cqw"><i style="width:' + done / n * 100 + '%"></i></div></div>' : '');
    }
    if (st.kind === 'open') {
      const winners = R.s.games[g].bonus.map((x) => R.player(x.id).nick);
      return top + '<div class="pbox" style="font-size:2cqw;line-height:1.5;color:#fff;max-width:62cqw">' + h.esc(G.question.replace('{role}', '[บทบาทของคุณ]')) + '</div>' +
        '<div style="position:absolute;right:0;top:7cqw;width:24cqw" class="pbox"><div class="ph" style="color:var(--ngold)">QUICK INSIGHT BONUS</div><div class="num" style="font-size:7cqw;color:#fff;line-height:1"><span data-live="bonusLeft"></span></div><div class="ps">ช่องที่เหลือ จาก 10</div><div class="pbar" style="margin-top:.8cqw"><i data-live-w="bonusBar" style="background:var(--ngold)"></i></div><div class="ps" style="margin-top:.4cqw" data-live="bonusSec"></div>' +
        '<div style="margin-top:1cqw;font-size:1.3cqw;color:#fff">' + winners.map((w, i) => (i + 1) + '. ' + h.esc(w)).join('<br>') + '</div></div>' +
        '<p class="ps" style="margin-top:1.4cqw">ไม่มีถูกผิด ระบบไม่ให้คะแนนข้อความ 10 คนแรกที่ส่งคำตอบ 20 ตัวอักษรขึ้นไปใน 20 วินาทีได้ +0.5</p>';
    }
    const checks = G.cards.map((c) => { const key = g === 'kano' ? PD.kanoClass(c.interview) : c.key; const right = R.list().filter((p) => PD.techniqueChecks(g, gs(p).placed).find((x) => x.id === c.id).ok).length; return { c, key, pct: Math.round(right / n * 100) }; });
    const pins = R.s.games[g].pinned.slice(-3).map((id) => R.player(id));
    return top + '<div class="pgrid" style="grid-template-columns:1.25fr 1fr;align-items:start"><div class="pgrid">' + checks.map((x) => '<div class="pbox row" style="gap:1cqw;flex-wrap:nowrap">' + pic(x.c.id, 6) + '<span class="num" style="min-width:9cqw;font-size:1.5cqw;color:var(--np2)">' + keyLabel(g, x.key) + '</span><span style="flex:1"><b style="color:#fff;font-size:1.5cqw">' + x.c.name + '</b><br><span class="ps">' + x.c.why + '</span></span><span class="num" style="font-size:1.8cqw;color:var(--nbuff)">' + x.pct + '%</span></div>').join('') +
      (pins.length ? '<div class="ph" style="margin-top:.6cqw;color:var(--np1)">คำตอบที่ Host เลือก</div>' + pins.map((p) => '<div class="pbox" style="font-size:1.4cqw;color:#fff">"' + h.esc(p.games[g].answer) + '"<div class="ps">' + h.esc(p.nick) + ' · ' + h.esc(p.role) + '</div></div>').join('') : '') + '</div>' +
      '<div class="pbox"><div class="ph" style="color:var(--ngold)">อันดับสะสม</div>' + leaders(R, h, 8) + '<div class="ps" style="margin-top:.6cqw">ตรงเกณฑ์ 8 + เทคนิค 2 + โบนัส ต่อเกม</div></div></div>';
  }
  function shopCol(R, g, label, ink) {
    return '<div class="pbox"><div class="ph" style="color:' + ink + '">' + label + '</div>' + Object.entries(PD.ITEMS).filter(([, v]) => v.shop === g).map(([k, it]) => '<div class="row" style="margin-top:1cqw;flex-wrap:nowrap;gap:1cqw;align-items:flex-start">' + pic(k, 5.5) + '<div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between;font-size:1.5cqw"><b style="color:#fff">' + it.name + '</b><span class="num">' + R.s.stock[k] + '/' + it.stock + '</span></div><div class="ps">' + it.price + ' Gold · ' + it.desc + '</div><div class="pbar" style="margin-top:.3cqw"><i style="width:' + R.s.stock[k] / it.stock * 100 + '%;background:' + ink + '"></i></div></div></div>').join('') + '</div>';
  }

  V.projector = () => {
    const h = H(), R = h.room, st = R.step();
    let inner = '', overlay = '';
    if (['join', 'intro', 'criteria'].includes(st.kind)) {
      const qr = '<div style="position:absolute;right:0;top:5cqw;width:22cqw;text-align:center" class="pbox"><img src="/qr.svg" alt="QR สำหรับเข้าห้อง" style="width:100%;border-radius:.8cqw;background:#fff"><div class="num" style="font-size:1.3cqw;margin-top:.5cqw;color:#fff;word-break:break-all">' + h.esc(h.joinUrl || '') + '</div></div>';
      inner = qr + '<div class="ph">' + (st.kind === 'join' ? 'สแกน QR เพื่อเข้าห้อง' : st.kind === 'intro' ? 'แนะนำ Workshop' : 'เลือกเกณฑ์ 3 อันดับ') + '</div><h1 class="pt">PRIORITY DERBY</h1><p class="pl" style="max-width:56cqw">' + (st.kind === 'criteria' ? 'เกณฑ์ที่คุณเลือกคิดเป็น 80% ของคะแนนทุกเกม อันดับ 1 ×3 อันดับ 2 ×2 อันดับ 3 ×1' : 'ตั้งชื่อเล่น เขียนบทบาทของตัวเอง เลือกเกณฑ์ แล้วแต่งนักแข่ง บทบาทไม่มีผลต่อคะแนน') + '</p>' +
        '<div class="row" style="gap:2cqw;margin:1cqw 0 1.6cqw"><span class="num" style="font-size:5cqw;color:var(--ngold)">' + R.list().length + '</span><span class="pl">คนในห้อง · เลือกเกณฑ์แล้ว ' + R.list().filter((p) => p.crit).length + '</span></div>' + '<div class="ph" style="color:var(--np1)">ROLE WALL</div><div style="margin-top:.6cqw">' + roleWall(R, h) + '</div>';
    } else if (PD.GAME_IDS.includes(st.phase)) inner = gameView(R, h, st);
    else if (st.kind === 'top10') {
      inner = '<div class="ph">ล็อกแล้ว · คะแนนเรียนรู้ + Quick Insight Bonus</div><h1 class="pt">TOP 10 RACERS</h1><div class="pgrid" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-top:1cqw">' +
        R.s.top10.map((id, i) => { const p = R.player(id); return '<div class="pbox" style="text-align:center"><div class="num" style="color:var(--ngold);font-size:1.6cqw">' + (i + 1) + '</div>' + h.avatar(p.avatar, p.lane, 70) + '<div style="font-size:1.5cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="ps">' + h.esc(p.role) + '</div><div class="num" style="font-size:1.6cqw">' + R.total(p) + '</div></div>'; }).join('') +
        '</div><p class="pl" style="margin-top:1.4cqw">คนที่เหลือ ' + (R.list().length - 10) + ' คน เลือกฝ่าย Supporter หรือ Saboteur บนมือถือ</p>';
    } else if (st.kind === 'world') {
      const top = R.s.themeOverride || R.s.global.top, t = h.themeOf(top), sum = R.s.global.sum, max = Math.max(1, ...Object.values(sum));
      overlay = '<div class="morph" aria-hidden="true"><svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">' + h.scene('track').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</svg><div class="pt" style="position:absolute;left:4.5cqw;bottom:4cqw;color:var(--ink)">ออกจากสนามฝึกม้า…</div></div>';
      inner = '<div><div class="ph">ออกจากสนามฝึกม้า · เข้าสู่โลกธุรกิจและชีวิตประจำวัน</div><h1 class="pt">' + h.esc(t.name) + '</h1><p class="pl">' + h.esc(t.desc) + (R.s.themeOverride ? ' · Host เลือกธีมนี้' : ' · มาจากน้ำหนักเกณฑ์รวมของทั้งห้อง') + '</p>' +
        '<div class="pgrid" style="grid-template-columns:30cqw 1fr;align-items:center;margin-top:1cqw"><div class="pbox" style="display:flex;justify-content:center;background:#eff9fc">' + h.scene(t.scene, 360) + '</div><div class="pgrid">' + PD.CRIT.map((c) => '<div class="row" style="flex-wrap:nowrap;font-size:1.4cqw"><span style="width:16cqw">' + PD.CRIT_TH[c] + '</span><span class="pbar" style="flex:1;height:1.4cqw"><i style="width:' + sum[c] / max * 100 + '%;background:' + (c === top ? 'var(--ngold)' : 'var(--np1)') + '"></i></span><span class="num" style="width:5cqw;text-align:right">' + sum[c] + '</span></div>').join('') +
        '<p class="ps">ทุกคนยังมีเส้นทางธีมส่วนตัวบนมือถือ: ธีมหลักจากเกณฑ์อันดับ 1 ข้อจำกัดจากอันดับ 2 เหตุการณ์พิเศษจากอันดับ 3</p></div></div></div>';
    } else if (st.kind === 'alloc') {
      const grp = [['racer', 'RACER', 'var(--ngold)'], ['supporter', 'SUPPORTER', 'var(--nbuff)'], ['saboteur', 'SABOTEUR', 'var(--ndebuff)']];
      inner = '<div class="ph">Hundred-Dollar Test · ทุกคนได้ 100 Gold</div><h1 class="pt">แบ่งงบแยกฝ่าย</h1><div class="pgrid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:1cqw">' + grp.map(([g, label, ink]) => {
        const ps = R.list().filter((p) => R.group(p) === g), done = ps.filter((p) => p.budget);
        return '<div class="pbox"><div class="ph" style="color:' + ink + '">' + label + '</div><div class="num" style="font-size:3cqw;color:#fff">' + done.length + '/' + ps.length + '</div><div class="ps">ยืนยันงบแล้ว</div>' + PD.BUDGET[g].map(([k, n]) => { const avg = done.length ? Math.round(done.reduce((s, p) => s + p.budget[k], 0) / done.length) : 0; return '<div style="margin-top:.8cqw"><div class="row" style="justify-content:space-between;font-size:1.4cqw"><span>' + n + '</span><span class="num">' + avg + '</span></div><div class="pbar"><i style="width:' + avg + '%;background:' + ink + '"></i></div></div>'; }).join('') + '</div>';
      }).join('') + '</div><p class="ps" style="margin-top:1cqw">ตัวเลขคือค่าเฉลี่ย Gold ต่อหมวด เงินที่ไม่ได้ใช้ซื้อของจะรวมเข้า Auction Reserve</p>';
    } else if (st.phase === 'shop') {
      inner = '<div class="ph">' + (st.kind === 'shopOpen' ? 'ร้านเปิด ใครกดก่อนได้ก่อน' : st.kind === 'shopBrief' ? 'ร้านกำลังจะเปิด' : 'ร้านปิดแล้ว') + '</div><h1 class="pt">CLOSED SHOPS</h1><div class="pgrid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:1cqw">' +
        shopCol(R, 'racer', 'RACER SHOP', 'var(--ngold)') + shopCol(R, 'supporter', 'SUPPORTER SHOP', 'var(--nbuff)') + shopCol(R, 'saboteur', 'SABOTEUR SHOP', 'var(--ndebuff)') + '</div>';
    } else if (st.kind === 'auctionBrief' || st.kind === 'auctionWrap') {
      inner = '<div class="ph">Open Ascending Auction · เริ่ม 10 Gold · เพิ่มครั้งละ 2 ขึ้นไป</div><h1 class="pt">' + (st.kind === 'auctionWrap' ? 'ผลประมูล' : 'ประมูล 3 เฟส') + '</h1><div class="pgrid" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-top:1cqw">' +
        Object.entries(PD.ULTS).map(([k, u]) => { const s = R.s.sold.find((x) => x.lot === k); return '<div class="pbox"><div class="ph" style="color:' + PHC[u.phase] + '">PHASE ' + u.phase + ' · ' + PHT[u.phase] + '</div>' + pic(k, 12) + '<div style="font-family:Chakra Petch;font-weight:700;font-style:italic;font-size:2.4cqw;color:#fff">' + u.name + '</div><div class="pl">' + u.desc + '</div>' + (s ? '<div class="num" style="font-size:2cqw;color:var(--nbuff);margin-top:.6cqw">' + (s.id ? 'SOLD · ' + h.esc(h.nick(s.id)) + ' · ' + s.price + ' G' : 'ไม่มีผู้ประมูล') + '</div>' : '') + '</div>'; }).join('') + '</div>';
    } else if (st.kind === 'lot' && R.s.lot) {
      const lot = R.s.lot, u = PD.ULTS[lot.lot];
      inner = '<div class="ph" style="color:' + PHC[lot.phase] + '">PHASE ' + lot.phase + ' · ' + ['', 'เฉพาะ TOP 10', 'เฉพาะ SUPPORTER / SABOTEUR', 'เปิดให้ทุกคน'][lot.phase] + '</div><div class="row" style="flex-wrap:nowrap;gap:2cqw">' + pic(lot.lot, 16) + '<div><h1 class="pt" style="font-size:6cqw">' + u.name + '</h1><p class="pl">' + u.desc + '</p></div></div>' +
        '<div class="pgrid" style="grid-template-columns:1.3fr 1fr;margin-top:1.4cqw;align-items:start"><div class="pbox"><div class="ps">ราคาสูงสุด</div><div class="num" style="font-size:9cqw;line-height:1;color:#fff">' + (lot.top || 10) + '<span style="font-size:3cqw;color:var(--ngold)"> G</span></div><div style="font-size:2.2cqw;font-weight:700;color:var(--ngold)">' + (lot.leader ? h.esc(h.nick(lot.leader)) : 'รอข้อเสนอแรก') + '</div>' + (lot.extended ? '<div class="ps">ต่อเวลาแล้ว ' + lot.extended + ' ครั้ง</div>' : '') + '</div>' +
        '<div class="pbox"><div class="ps">ข้อเสนอล่าสุด</div>' + lot.bids.slice(0, 7).map((b, i) => '<div class="row" style="justify-content:space-between;font-size:1.5cqw;color:' + (i ? 'var(--nmuted)' : '#fff') + '"><span>' + h.esc(h.nick(b.id)) + '</span><span class="num">' + b.amount + '</span></div>').join('') + '</div></div>' +
        (lot.closed ? '<div style="position:absolute;right:0;top:0;transform:rotate(8deg);border:.4cqw solid var(--ndebuff);color:var(--ndebuff);font-family:Chakra Petch;font-weight:700;font-size:6cqw;padding:0 2cqw">SOLD</div>' : '');
    } else if (st.kind === 'raceBrief') {
      inner = '<div class="ph">LIVE RACE · ' + PD.CFG.race.length + ' เมตร · 30 ถึง 40 วินาที</div><h1 class="pt">เตรียมเข้าเกต</h1><div class="pgrid" style="grid-template-columns:repeat(5,minmax(0,1fr));margin-top:1cqw">' +
        (R.s.top10 || []).map((id) => { const p = R.player(id); return '<div class="pbox" style="text-align:center">' + h.avatar(p.avatar, p.lane, 64) + '<div style="font-size:1.4cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="ps">' + (Object.keys(p.items).map((k) => PD.ITEMS[k].name).join(', ') || 'ไม่มีไอเทม') + (p.ultimate ? ' · ' + PD.ULTS[p.ultimate].name : '') + '</div></div>'; }).join('') + '</div>' +
        '<p class="pl" style="margin-top:1cqw">Race Power = กด RUN + บัพ + ฝ่ายเชียร์ − ฝ่ายป่วน · บัพธรรมดารวมไม่เกิน +3% ป่วนธรรมดาไม่เกิน −3%</p>';
    } else if (st.kind === 'raceRun') {
      return '<div class="proj"><div class="stage"><canvas id="race" aria-label="สนามแข่งสด"></canvas></div></div>';
    } else if (st.kind === 'raceResult' && R.s.race && R.s.race.result) {
      const res = R.s.race.result;
      inner = '<div class="ph">ผลการแข่ง</div><h1 class="pt">' + h.esc(h.nick(res[0].id)) + ' ชนะ</h1><div class="pgrid" style="grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin-top:1cqw">' +
        [1, 0, 2].map((i) => { const x = res[i]; if (!x) return '<div></div>'; const p = R.player(x.id); return '<div class="pbox" style="text-align:center;padding-bottom:' + [5, 3, 1.5][i] + 'cqw">' + h.avatar(p.avatar, p.lane, 90) + '<div class="num" style="font-size:3cqw;color:var(--ngold)">' + x.place + '</div><div style="font-size:1.6cqw;font-weight:700;color:#fff">' + h.esc(p.nick) + '</div><div class="ps">กด ' + x.taps + ' ครั้ง · นับ ' + x.accepted + '</div></div>'; }).join('') + '</div>' +
        '<div class="ps" style="margin-top:1cqw">' + res.slice(3).map((x) => x.place + '. ' + h.esc(h.nick(x.id))).join(' · ') + '</div><p class="ps">ผลแข่งไม่เปลี่ยนคะแนนเรียนรู้</p>';
    } else {
      const top = R.s.themeOverride || (R.s.global && R.s.global.top), race = R.s.race && R.s.race.result;
      inner = '<div class="ph">สรุป Workshop</div><h1 class="pt">เลือกด้วยเกณฑ์ ไม่ใช่ด้วยความรู้สึก</h1><div class="pgrid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-top:1cqw">' +
        [['MoSCoW', 'ต้องมี คือขาดแล้วระบบใช้ไม่ได้ ไม่ใช่ทุกอย่างที่ชอบ'], ['Kano', 'ความพอใจขึ้นกับทั้งตอนมีและตอนไม่มีฟีเจอร์'], ['EVC', 'คุณค่าสูงไม่ได้แปลว่าคุ้ม ต้องดูภาระด้วย'], ['WSJF', 'งานที่รอแล้วเสียหายมากและทำได้ไวควรทำก่อน']].map(([t, d]) => '<div class="pbox"><div class="ph" style="color:var(--np1)">' + t + '</div><div class="pl" style="color:#fff">' + d + '</div></div>').join('') + '</div>' +
        '<p class="pl" style="margin-top:1.2cqw">' + (top ? 'ธีมของห้อง: ' + h.esc(h.themeOf(top).name) + ' · ' : '') + (race ? 'ผู้ชนะการแข่ง: ' + h.esc(h.nick(race[0].id)) + ' · ' : '') + 'คะแนนเรียนรู้สูงสุด: ' + h.esc(R.ranked()[0] ? R.ranked()[0].nick : '-') + '</p>';
    }
    return '<div class="proj"><div class="stage"><div class="pad">' + inner + '</div>' + clock + overlay + '</div></div>';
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
    // sky + stands (night palette, same as every projector screen)
    c.fillStyle = '#0b1a20'; c.fillRect(0, 0, W, Hh);
    const standB = Hh * 0.24;
    c.fillStyle = '#14262d'; c.fillRect(0, Hh * 0.08, W, standB - Hh * 0.08);
    const cols = ['#fc5e8e', '#5fd0e4', '#ffd34d', '#a6e22e', '#e5f5f9'];
    c.globalAlpha = 0.6; for (let y = Hh * 0.11; y < standB - 6; y += 12) for (let x = ((y / 12) % 2) * 8 - (camX * 6 % 16); x < W * 0.78; x += 16) { c.fillStyle = cols[(Math.floor(x / 16) + Math.floor(y / 12) + Math.floor(t / 500)) % 5]; c.beginPath(); c.arc(x, y + Math.sin((x + t / 60) / 9) * 1.5, 3, 0, 7); c.fill(); } c.globalAlpha = 1;
    c.fillStyle = '#de0468'; c.fillRect(0, Hh * 0.05, W, Hh * 0.03);
    // track lanes with gentle perspective (far lanes smaller)
    const top = standB + 6, bot = Hh * 0.97, vp = W * 0.5;
    c.fillStyle = '#2f8f4e'; c.fillRect(0, top - 6, W, bot - top + 6);
    const laneY = (i) => top + (bot - top) * (Math.pow((i + 0.5) / 10, 0.85));
    const sc = (i) => 0.55 + 0.45 * (i / 9);
    const X = (d, i) => { const base = W * 0.06 + (d - camX) / span * W * 0.86; return vp + (base - vp) * (0.85 + 0.15 * sc(i)); };
    c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.5;
    for (let i = 0; i <= 10; i++) { const y = top + (bot - top) * Math.pow(i / 10, 0.85); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let m = Math.ceil(camX / 10) * 10; m <= camX + span + 10; m += 10) { const x = X(m, 9); c.fillStyle = '#ffffff22'; c.fillRect(x, top, 2, bot - top); c.fillStyle = '#e5f5f9'; c.font = '600 ' + Math.round(W * 0.011) + 'px Chakra Petch'; c.fillText(m + 'm', x + 3, top + 14); }
    if (L <= camX + span + 5) { const fx = X(L, 9); for (let y = top; y < bot; y += 8) { c.fillStyle = (Math.floor(y / 8) % 2) ? '#fff' : '#111'; c.fillRect(fx, y, 8, 8); } }
    // runners
    const order = ids.slice().sort((a, b) => race.runners[b].dist - race.runners[a].dist);
    ids.map((id) => R.player(id)).sort((a, b) => a.lane - b.lane).forEach((p) => {
      const r = race.runners[p.id], i = p.lane - 1, y = laneY(i), s = sc(i) * W * 0.011, x = X(r.dist, i);
            if (r.immuneUntil > t) { c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.beginPath(); c.arc(x, y - s * 1.2, s * 2.3, 0, 7); c.stroke(); }
      else if (r.shields) { c.strokeStyle = '#7fb2ff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - s * 1.2, s * 2.2, 0, 7); c.stroke(); }
      if (r.effects.some((e) => e.kind === 'debuff')) { c.fillStyle = '#ff6b5e55'; c.beginPath(); c.arc(x, y - s, s * 2.4, 0, 7); c.fill(); }
      if (r.effects.some((e) => e.kind === 'buff' && e.until !== Infinity)) { c.fillStyle = '#3ddc8455'; c.beginPath(); c.arc(x - s * 1.4, y - s, s * 1.8, 0, 7); c.fill(); }
      const pose = r.finishAt ? (order[0] === p.id ? 'win' : 'r1') : r.effects.some((e) => e.kind === 'debuff') ? 'stumble' : 'r' + (Math.floor(t / 90 + i * 2) % 4);
      const img = window.PDCHAR.sprite(p.avatar, p.lane, pose), hh = s * 5.6, ww = hh / 1.133; // taller than the old chibi, so smaller to keep each girl in her lane
      if (img.complete && img.naturalWidth) c.drawImage(img, x - ww / 2, y + s * 0.9 - hh, ww, hh);
      c.font = '700 ' + Math.round(s * 0.95) + 'px Anuphan'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#0b1a20'; c.strokeText(p.nick, x, y + s * 1.5); c.fillStyle = '#fff'; c.fillText(p.nick, x, y + s * 1.5);
      c.textAlign = 'left';
    });
    // effect pops
    for (const f of race.fx) {
      const age = (t - f.t) / 1000; if (age > 1.6 || age < 0) continue;
      const p = R.player(f.id), r = race.runners[f.id]; if (!p) continue;
      const i = p.lane - 1, s = sc(i) * W * 0.011, x = X(r.dist, i), y = laneY(i) - s * 3.6 - age * s * 2;
      c.globalAlpha = 1 - age / 1.6; c.fillStyle = f.tone === 'debuff' ? '#ff6b5e' : f.tone === 'buff' ? '#3ddc84' : f.tone === 'shuffle' ? '#b9a7f5' : '#7fb2ff';
      c.font = '700 ' + Math.round(W * 0.018) + 'px Chakra Petch'; c.textAlign = 'center'; c.fillText(f.text, x, y); c.globalAlpha = 1; c.textAlign = 'left';
    }
    if (race.shuffleAt && t - race.shuffleAt < 2500) { // big banner so the room sees why the order jumped
      c.globalAlpha = 1 - (t - race.shuffleAt) / 2500; c.fillStyle = '#7c5ce0'; c.font = 'italic 700 ' + Math.round(W * 0.06) + 'px Chakra Petch'; c.textAlign = 'center';
      c.fillText('CHAOS SHUFFLE!', W / 2, Hh * 0.3); c.globalAlpha = 1; c.textAlign = 'left';
    }
    // HUD: title, timer, leaderboard
    c.fillStyle = '#fff'; c.font = 'italic 700 ' + Math.round(W * 0.022) + 'px Chakra Petch'; c.fillText('LIVE RACE', W * 0.02, Hh * 0.045 + W * 0.012);
    c.fillStyle = '#ffd34d'; c.font = '700 ' + Math.round(W * 0.02) + 'px Chakra Petch'; c.textAlign = 'right'; c.fillText(h.mmss(R.stepLeft()), W * 0.98, Hh * 0.045 + W * 0.012); c.textAlign = 'left';
    const bx = W * 0.79, by = Hh * 0.1, rowH = W * 0.017;
    c.fillStyle = '#0b1a20dd'; c.fillRect(bx, by, W * 0.19, rowH * 10.6);
    order.forEach((id, k) => { const p = R.player(id); c.fillStyle = k ? '#e5f5f9' : '#ffd34d'; c.font = '700 ' + Math.round(rowH * 0.7) + 'px Anuphan'; c.fillText((k + 1) + '. ' + p.nick, bx + 8, by + rowH * (k + 0.9)); c.textAlign = 'right'; c.fillText(Math.round(race.runners[id].dist) + 'm', bx + W * 0.19 - 8, by + rowH * (k + 0.9)); c.textAlign = 'left'; });
    const lg = R.s.log[R.s.log.length - 1];
    if (lg) { c.fillStyle = '#0b1a20cc'; c.fillRect(0, Hh - W * 0.028, W, W * 0.028); c.fillStyle = '#e5f5f9'; c.font = '600 ' + Math.round(W * 0.013) + 'px Anuphan'; c.fillText(lg.text, W * 0.02, Hh - W * 0.009); }
  };
}
