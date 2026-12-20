// Host control panel. Every change goes to the server with the Host key.
{
  const V = window.V = window.V || {};
  const H = () => window.H;

  function login() {
    const h = H();
    return '<div class="phone" style="justify-content:center"><div class="pbody" style="flex:none"><h1 class="ptitle">เข้าสู่หน้า Host</h1><p class="muted" style="margin:0">ใส่รหัส Host ที่แสดงในหน้าต่างที่รันเซิร์ฟเวอร์</p>' +
      (h.ui.msg ? '<div class="toast ' + h.ui.msg.tone + '">' + h.esc(h.ui.msg.text) + '</div>' : '') +
      '<form data-submit="hostLogin" style="display:flex;flex-direction:column;gap:10px"><label class="f">รหัส Host<input class="t" id="hostkey" name="key" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button class="primary" type="submit">เข้าสู่ระบบ</button></form></div></div>';
  }
  function timeline() {
    const h = H(), R = h.room, cur = R.step().phase, ci = PD.PHASES.findIndex((x) => x[0] === cur);
    return '<section><h2>ไทม์ไลน์ 60 นาที</h2><ol class="tl">' + PD.PHASES.map(([id, th, min], i) => '<li class="' + (i === ci ? 'cur' : i < ci ? 'done' : '') + '"><span class="num">' + String(min).padStart(2, '0') + ':00</span><span>' + th + '</span></li>').join('') + '</ol>' +
      '<div style="display:flex;flex-direction:column;gap:6px;margin-top:12px">' +
      '<div class="row"><button style="flex:1" data-act="pause">' + (R.s.paused ? 'เล่นต่อ' : 'หยุดเวลา') + '</button>' + [1, 5, 20].map((k) => '<button class="' + (h.speed === k ? 'on' : '') + '" data-act="speed" data-arg="' + k + '" aria-label="ความเร็ว ' + k + ' เท่า">' + k + '×</button>').join('') + '</div>' +
      (h.speed > 1 ? '<p class="toast bad" style="margin:0">เวลาเดินเร็ว ' + h.speed + ' เท่า ใช้ตอนซ้อมเท่านั้น</p>' : '') +
      '<button class="dark" data-act="next">ข้ามไปขั้นถัดไป</button>' +
      '<label class="f" style="font-weight:600">ข้ามไปช่วง<select class="t" data-change="jumpTo" id="jumpTo"><option value="">เลือกช่วง</option>' + PD.PHASES.map(([id, th], i) => i > ci ? '<option value="' + id + '">' + th + '</option>' : '').join('') + '</select></label>' +
      '<button data-act="jumpTo" data-arg="conclusion" style="color:var(--debuff)">ข้ามไปสรุป</button></div></section>';
  }
  function stats() {
    const h = H(), R = h.room, st = R.step(), ps = R.list(), n = ps.length, g = PD.GAMES[st.phase] ? st.phase : null;
    const s = [['ผู้เล่น', n], ['คนจริง', ps.filter((p) => !p.bot).length]];
    if (g) {
      const gs = (p) => p.games[g] || {};
      s.push(['ส่งภารกิจ', ps.filter((p) => gs(p).placed).length + '/' + n], ['ส่งอันดับ', ps.filter((p) => gs(p).ranking).length + '/' + n], ['คำตอบ', ps.filter((p) => gs(p).answer).length + '/' + n], ['โบนัส', R.s.games[g].bonus.length + '/10']);
    } else if (R.s.top10) {
      s.push(['Racer', ps.filter((p) => p.status === 'racer').length], ['Supporter', ps.filter((p) => p.side === 'supporter').length], ['Saboteur', ps.filter((p) => p.side === 'saboteur').length], ['ยืนยันงบ', ps.filter((p) => p.budget).length + '/' + n]);
    } else s.push(['เลือกเกณฑ์', ps.filter((p) => p.crit).length + '/' + n], ['แต่งตัวแล้ว', ps.filter((p) => p.avatar).length + '/' + n]);
    return '<div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">' + s.map(([k, v]) => '<div class="stat"><b>' + v + '</b><span>' + k + '</span></div>').join('') + '</div>';
  }
  function answers(g) {
    const h = H(), R = h.room, pin = R.s.games[g].pinned, bonusIds = R.s.games[g].bonus.map((x) => x.id);
    const list = R.list().filter((p) => p.games[g] && p.games[g].answer).sort((a, b) => a.games[g].answerAt - b.games[g].answerAt);
    return '<h3 style="font-size:15px;margin-top:12px">คำตอบปลายเปิด · ' + PD.GAMES[g].title.split(' · ')[0] + ' (' + list.length + ')</h3><p class="muted" style="margin:2px 0 0;font-size:12.5px">ระบบไม่ให้คะแนนข้อความ เลือกคำตอบขึ้นจอได้</p><div class="scroll" style="max-height:320px">' +
      list.map((p) => '<div class="ans"><p><b>' + h.esc(p.nick) + '</b> <span class="muted">· ' + h.esc(p.role) + (bonusIds.includes(p.id) ? ' · <b style="color:var(--buff)">โบนัส</b>' : '') + '</span><br>' + h.esc(p.games[g].answer) + '</p><button class="' + (pin.includes(p.id) ? 'dark' : '') + '" data-act="pin" data-arg="' + g + ':' + p.id + '" aria-pressed="' + pin.includes(p.id) + '">' + (pin.includes(p.id) ? 'อยู่บนจอ' : 'ขึ้นจอ') + '</button></div>').join('') + '</div>';
  }
  function context() {
    const h = H(), R = h.room, st = R.step();
    const lastGame = [...PD.GAME_IDS].reverse().find((g) => R.s.games[g].openAt != null);
    let out = '';
    if (lastGame && (PD.GAME_IDS.includes(st.phase) || st.kind === 'top10')) out += answers(lastGame);
    if (R.s.top10 && (st.kind === 'top10' || st.phase === 'world')) out += '<h3 style="font-size:15px;margin-top:12px">Top 10 (ล็อกแล้ว)</h3>' + R.s.top10.map((id, i) => { const p = R.player(id); return '<div class="row" style="justify-content:space-between;font-size:14px;padding:3px 0"><span><b class="num">' + (i + 1) + '</b> ' + h.esc(p.nick) + ' <span class="muted">' + h.esc(p.role) + '</span></span><span class="num">' + R.total(p) + '</span></div>'; }).join('');
    if (st.phase === 'shop') out += '<h3 style="font-size:15px;margin-top:12px">สต็อกสด</h3><table class="tbl"><tr><th>ร้าน</th><th>สินค้า</th><th class="r">เหลือ</th><th class="r">ขายแล้ว</th></tr>' + Object.entries(PD.ITEMS).map(([k, it]) => '<tr><td>' + it.shop + '</td><td>' + it.name + '</td><td class="r num">' + R.s.stock[k] + '</td><td class="r num">' + (it.stock - R.s.stock[k]) + '</td></tr>').join('') + '</table>';
    if (st.phase === 'auction') {
      const lot = R.s.lot;
      out += '<h3 style="font-size:15px;margin-top:12px">การประมูล</h3>' + (lot ? '<p style="margin:4px 0"><b>' + PD.ULTS[lot.lot].name + '</b> · Phase ' + lot.phase + ' · สูงสุด <b class="num">' + (lot.top || '-') + '</b> โดย ' + (lot.leader ? h.esc(h.nick(lot.leader)) : '-') + ' · ต่อเวลา ' + lot.extended + ' ครั้ง' + (lot.closed ? ' · <b>SOLD</b>' : '') + '</p>' +
        '<p class="muted" style="font-size:12.5px;margin:0">ปุ่ม "หยุดเวลา" ใช้หยุดการประมูลชั่วคราวได้</p><div class="scroll" style="max-height:200px"><table class="tbl"><tr><th>ผู้เสนอ</th><th class="r">ราคา</th></tr>' + lot.bids.slice(0, 30).map((b) => '<tr><td>' + h.esc(h.nick(b.id)) + '</td><td class="r num">' + b.amount + '</td></tr>').join('') + '</table></div>' : '') +
        R.s.sold.map((x) => '<p style="margin:4px 0;font-size:14px">' + PD.ULTS[x.lot].name + ': ' + (x.id ? h.esc(h.nick(x.id)) + ' ' + x.price + ' G' : 'ไม่มีผู้ประมูล') + '</p>').join('');
    }
    if (st.phase === 'race' && R.s.race) {
      const race = R.s.race, ids = Object.keys(race.runners).sort((a, b) => race.runners[b].dist - race.runners[a].dist);
      out += '<h3 style="font-size:15px;margin-top:12px">สนามแข่ง</h3>' + ids.map((id, i) => { const r = race.runners[id]; return '<div class="row" style="font-size:13px"><span class="num" style="width:20px">' + (i + 1) + '</span><span style="width:90px">' + h.esc(h.nick(id)) + '</span><span class="track" style="flex:1"><i style="width:' + r.dist / PD.CFG.race.length * 100 + '%"></i></span><span class="num" style="width:56px;text-align:right">' + r.accepted + '/' + r.taps + '</span></div>'; }).join('') + '<p class="muted" style="font-size:12px;margin:4px 0 0">ตัวเลขขวา = ครั้งที่นับ / ครั้งที่กด (นับสูงสุด 8 ต่อวินาที)</p>';
    }
    out += '<h3 style="font-size:15px;margin-top:12px">เหตุการณ์ล่าสุด</h3><div class="scroll" style="max-height:160px;font-size:13px">' + R.s.log.slice(-12).reverse().map((x) => '<div><span class="num muted">' + h.mmss(x.t) + '</span> ' + h.esc(x.text) + '</div>').join('') + '</div>';
    return out;
  }
  function table() {
    const h = H(), R = h.room, ps = R.s.top10 ? R.ranked() : R.list(), canKick = !R.s.top10;
    return '<section style="grid-column:1/-1"><div class="row" style="justify-content:space-between"><h2>ผู้เล่น · บทบาท · เกณฑ์ · คะแนน</h2><span class="muted" style="font-size:13px">บทบาทเป็นข้อความอิสระ ไม่ถูกใช้ให้คะแนน · T เทคนิค (เต็ม 8) · C ตรงเกณฑ์ (เต็ม 32) · B โบนัส</span></div>' +
      '<div class="scroll" style="max-height:420px"><table class="tbl"><thead><tr><th>#</th><th>ชื่อเล่น</th><th>บทบาท</th><th>เกณฑ์ ×3 ×2 ×1</th>' + PD.GAME_IDS.map((g) => '<th class="r">' + g.toUpperCase() + '</th>').join('') + '<th class="r">T</th><th class="r">C</th><th class="r">B</th><th class="r">รวม</th><th>สถานะ</th><th class="r">Gold</th><th></th></tr></thead><tbody>' +
      ps.map((p, i) => { const T = PD.GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].tech : 0), 0), C = R.critSum(p);
        return '<tr><td class="num">' + (i + 1) + '</td><td><b>' + h.esc(p.nick) + '</b>' + (p.bot ? ' <span class="muted">(บอท)</span>' : '') + '</td><td>' + h.esc(p.role) + '</td><td>' + (p.crit ? p.crit.map((c) => PD.CRIT_TH[c]).join(' · ') : '-') + '</td>' +
          PD.GAME_IDS.map((g) => '<td class="r num">' + (p.games[g] && R.s.games[g].scored ? Math.round((p.games[g].tech + p.games[g].crit) * 10) / 10 : '') + '</td>').join('') +
          '<td class="r num">' + T + '</td><td class="r num">' + Math.round(C * 10) / 10 + '</td><td class="r num">' + p.bonusTotal + '</td><td class="r num"><b>' + R.total(p) + '</b></td><td>' + (p.status === 'racer' ? 'Racer' : p.side ? (p.side === 'supporter' ? 'Supporter' : 'Saboteur') : p.status ? 'ยังไม่เลือกฝ่าย' : '') + (p.ultimate ? ' · ' + PD.ULTS[p.ultimate].name : '') + '</td><td class="r num">' + (p.budget ? R.wallet(p) : '') + '</td>' +
          '<td style="white-space:nowrap"><button class="mini" style="width:auto;min-height:32px" data-act="rename" data-arg="' + p.id + '">แก้ชื่อ</button>' + (canKick ? ' <button class="mini" style="width:auto;min-height:32px;color:var(--debuff)" data-act="kick" data-arg="' + p.id + '">ลบ</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }
  function world() {
    const h = H(), R = h.room, gl = R.s.global || PD.globalTheme(R.list()), max = Math.max(1, ...Object.values(gl.sum));
    const pick = R.s.themeOverride || gl.top;
    const field = (c, f, v, label) => '<input class="t" style="padding:8px" id="th-' + f + '-' + c + '" data-change="thText" data-arg="' + c + ':' + f + '" value="' + h.esc(v) + '" maxlength="90" aria-label="' + label + ' ' + PD.CRIT_TH[c] + '" placeholder="' + label + '">';
    return '<section data-hold><h2>ธีมโลกตามเกณฑ์</h2><p class="muted" style="margin:0 0 6px;font-size:13px">ธีมกลาง = เกณฑ์ที่น้ำหนักรวมสูงสุด (อันดับ 1 = 3, 2 = 2, 3 = 1)</p>' +
      PD.CRIT.map((c) => '<div class="row" style="font-size:13px"><span style="width:120px">' + PD.CRIT_TH[c] + '</span><span class="track" style="flex:1"><i style="width:' + gl.sum[c] / max * 100 + '%;background:' + (c === gl.top ? 'var(--gold)' : 'var(--p1)') + '"></i></span><span class="num" style="width:36px;text-align:right">' + gl.sum[c] + '</span></div>').join('') +
      '<label class="f" style="margin-top:8px;font-weight:600">Override ธีมกลาง<select class="t" id="themeOv" data-change="themeOv"><option value="">ใช้ผลคำนวณ (' + PD.CRIT_TH[gl.top] + ')</option>' + PD.CRIT.map((c) => '<option value="' + c + '"' + (R.s.themeOverride === c ? ' selected' : '') + '>' + PD.CRIT_TH[c] + '</option>').join('') + '</select></label>' +
      '<details style="margin-top:10px"' + (h.ui.cfgOpen === 'theme' ? ' open' : '') + ' data-open="theme"><summary style="font-weight:700;cursor:pointer;min-height:32px">แก้ชื่อ ฉาก คำอธิบาย ข้อจำกัด เหตุการณ์ และภาพ</summary>' +
      PD.CRIT.map((c) => { const t = h.themeOf(c); return '<div style="border-top:1px solid #e4eef1;padding:8px 0;display:flex;flex-direction:column;gap:4px' + (c === pick ? ';background:#fff8e0' : '') + '"><b style="font-size:13px">' + PD.CRIT_TH[c] + '</b>' +
        field(c, 'name', t.name, 'ชื่อธีม') + field(c, 'desc', t.desc, 'คำอธิบาย') + field(c, 'constraint', t.constraint, 'ข้อจำกัด (เมื่อเป็นอันดับ 2)') + field(c, 'event', t.event, 'เหตุการณ์พิเศษ (เมื่อเป็นอันดับ 3)') +
        '<select class="t" style="padding:8px" id="th-s-' + c + '" data-change="thScene" data-arg="' + c + '" aria-label="ภาพประกอบ">' + [['shop', 'ร้านค้า'], ['campus', 'มหาวิทยาลัย'], ['trip', 'กระเป๋าเดินทาง'], ['shield', 'โล่'], ['festival', 'เทศกาล'], ['clock', 'นาฬิกา']].map(([s, n]) => '<option value="' + s + '"' + (t.scene === s ? ' selected' : '') + '>ภาพ: ' + n + '</option>').join('') + '</select></div>'; }).join('') + '</details></section>';
  }
  function settings() {
    const h = H(), R = h.room, c = R.s.ultCfg, shopOpened = R.s.step > R.phaseIndex('shop');
    const f = (k, f2, label) => '<label class="f" style="font-weight:600;font-size:13px">' + label + '<input class="t" style="padding:8px" type="number" min="1" max="30" id="u-' + k + '-' + f2 + '" data-change="ult" data-arg="' + k + ':' + f2 + '" value="' + c[k][f2] + '"></label>';
    const items = '<details' + (h.ui.cfgOpen === 'items' ? ' open' : '') + ' data-open="items" style="margin-top:10px"><summary style="font-weight:700;cursor:pointer;min-height:32px">ราคาและสต็อกไอเทม' + (shopOpened ? ' (ร้านเปิดแล้ว แก้ไม่ได้)' : '') + '</summary><table class="tbl"><tr><th>ไอเทม</th><th class="r">ราคา</th><th class="r">สต็อก</th><th class="r">ต่อคน</th></tr>' +
      Object.entries(PD.ITEMS).map(([k, it]) => '<tr><td>' + it.name + '<br><span class="muted" style="font-size:11px">' + it.shop + '</span></td>' + ['price', 'stock', 'max'].map((fl) => '<td class="r"><input class="t" style="padding:4px 6px;width:64px;text-align:right" type="number" id="it-' + k + '-' + fl + '" data-change="itemCfg" data-arg="' + k + ':' + fl + '" value="' + it[fl] + '"' + (shopOpened ? ' disabled' : '') + ' aria-label="' + it.name + ' ' + fl + '"></td>').join('') + '</tr>').join('') + '</table></details>';
    const games = '<details' + (h.ui.cfgOpen === 'games' ? ' open' : '') + ' data-open="games" style="margin-top:10px"><summary style="font-weight:700;cursor:pointer;min-height:32px">ค่าความเข้ากับเกณฑ์และเฉลย (JSON)</summary><p class="muted" style="font-size:12px;margin:4px 0">fit = 0, 1, 2 ต่อเกณฑ์ bv un ce tr dp tu · แก้ได้ก่อนเกมนั้นเริ่ม ระบบตรวจให้ก่อนบันทึก</p>' +
      PD.GAME_IDS.map((g) => { const started = R.s.step >= R.phaseIndex(g); return '<div style="margin-top:8px"><b style="font-size:13px">' + PD.GAMES[g].title + '</b><textarea class="t" id="gcfg-' + g + '" style="min-height:120px;font-family:ui-monospace,monospace;font-size:12px"' + (started ? ' disabled' : '') + '>' + h.esc(JSON.stringify(PD.GAMES[g].cards.map((c) => ({ id: c.id, name: c.name, fit: c.fit, key: c.key, interview: c.interview })), null, 1)) + '</textarea><button style="margin-top:4px" data-act="saveGame" data-arg="' + g + '"' + (started ? ' disabled' : '') + '>' + (started ? 'เกมเริ่มแล้ว' : 'บันทึก ' + g) + '</button></div>'; }).join('') + '</details>';
    return '<section data-hold><h2>ตั้งค่าเกม</h2><div class="grid2">' + f('nitro', 'pct', 'Nitro %') + f('nitro', 'dur', 'Nitro วินาที') + f('fortress', 'dur', 'Fortress วินาที') + f('grandstand', 'pct', 'Grandstand %') + f('grandstand', 'dur', 'Grandstand วินาที') + '</div>' + items + games + '</section>';
  }
  function demo() {
    const h = H(), t = h.ui.tests, L = h.ui.load, R = h.room;
    return '<section><h2>ห้องและการซ้อม</h2>' +
      '<p class="muted" style="margin:0 0 8px;font-size:13px">ผู้เล่นเข้าที่ลิงก์บนจอ Projector · บอทใช้ตอนซ้อมเท่านั้น</p><div style="display:flex;flex-direction:column;gap:6px">' +
      '<div class="row"><button style="flex:1" data-act="bots" data-arg="99">เติมบอทจนครบ 100</button><button data-act="bots" data-arg="0">ปิดบอท</button></div>' +
      (R.s.botTarget ? '<p class="toast info" style="margin:0">บอทเปิดอยู่ ' + R.list().filter((p) => p.bot).length + ' ตัว</p>' : '') +
      '<button data-act="reset" style="color:var(--debuff)">' + (h.ui.resetArm ? 'กดอีกครั้งเพื่อยืนยัน เริ่มห้องใหม่ (สำรองข้อมูลเดิมไว้)' : 'เริ่มห้องใหม่') + '</button>' +
      '<button data-act="selftest">ตรวจกติกา (self-test)</button><button data-act="loadtest">ซ้อมโหลด 100 คน (ห้องแยก)</button><button class="ghost" data-act="logout">ออกจากระบบ Host</button></div>' +
      (t ? '<div style="margin-top:8px;font-size:13px"><b>' + t.filter((x) => x.pass).length + '/' + t.length + ' ผ่าน</b>' + t.map((x) => '<div style="color:' + (x.pass ? 'var(--buff)' : 'var(--debuff)') + '">' + (x.pass ? 'ผ่าน · ' : 'ไม่ผ่าน · ') + h.esc(x.name) + '</div>').join('') + '</div>' : '') +
      (L ? '<div style="margin-top:8px;font-size:13px">' + L.map((x) => '<div><b>' + h.esc(x[0]) + '</b> ' + h.esc(x[1]) + '</div>').join('') + '</div>' : '') + '</section>';
  }
  V.host = () => {
    const h = H(), R = h.room, st = R.step(), g = PD.GAMES[st.phase];
    if (!h.store.get('pd-host')) return login();
    if (!h.online) return '<div class="phone"><div class="pbody"><div class="toast info">กำลังเชื่อมต่อเซิร์ฟเวอร์…</div>' + (h.ui.msg ? '<div class="toast ' + h.ui.msg.tone + '">' + h.esc(h.ui.msg.text) + '</div>' : '') + '</div></div>';
    return '<div class="host"><div style="display:flex;flex-direction:column;gap:14px">' + timeline() + demo() + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:14px"><section><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + (g ? g.title + ' · ' : '') + h.STEP_TH[st.kind] + '</h2><span class="num" style="font-size:22px">' + (R.s.paused ? 'หยุดอยู่ · ' : '') + 'เหลือ <span data-live="timer"></span></span></div>' +
      (h.ui.msg ? '<div class="toast ' + h.ui.msg.tone + '">' + h.esc(h.ui.msg.text) + '</div>' : '') + stats() + context() + '</section></div>' +
      '<div style="display:flex;flex-direction:column;gap:14px">' + world() + settings() + '</div>' + table() + '</div>';
  };

  V.initHost = () => {
    const h = H(), a = h.A, call = h.hostCall;
    a.hostLogin = (form) => h.hostLogin(form.key.value);
    a.logout = () => { h.store.set('pd-host', null); h.render(true); };
    a.pause = () => call('pause', []);
    a.speed = (k) => call('speed', [+k]);
    a.next = () => call('next', []);
    a.jumpTo = (ph) => { if (ph) call('jump', [ph], 'ข้ามไป ' + PD.PHASES.find((x) => x[0] === ph)[1]); };
    a.pin = (arg) => { const [g, id] = arg.split(':'); call('pin', [g, id]); };
    a.themeOv = (v) => call('themeOverride', [v || null], 'เปลี่ยนธีมกลางแล้ว');
    a.thScene = (v, el) => call('themeEdit', [el.dataset.arg, 'scene', v]);
    a.thText = (v, el) => { const [c, f] = el.dataset.arg.split(':'); call('themeEdit', [c, f, v], 'บันทึกแล้ว'); };
    a.ult = (v, el) => { const [k, f] = el.dataset.arg.split(':'); call('ult', [k, f, parseInt(v, 10) || 1], 'บันทึกแล้ว'); };
    a.itemCfg = (v, el) => { const [k, f] = el.dataset.arg.split(':'), it = PD.ITEMS[k], next = { price: it.price, stock: it.stock, max: it.max }; next[f] = parseInt(v, 10); call('item', [k, next], 'บันทึก ' + it.name + ' แล้ว'); };
    a.saveGame = (g) => { let cards; try { cards = JSON.parse(document.getElementById('gcfg-' + g).value); } catch (e) { return h.flash('JSON ไม่ถูกต้อง: ' + e.message, 'bad'); } call('game', [g, cards], 'บันทึกการ์ด ' + g + ' แล้ว'); };
    document.addEventListener('toggle', (e) => { const d = e.target; if (d.dataset && d.dataset.open) { if (d.open) h.ui.cfgOpen = d.dataset.open; else if (h.ui.cfgOpen === d.dataset.open) h.ui.cfgOpen = null; } }, true);
    a.bots = (n) => call('bots', [+n], +n ? 'เปิดบอทแล้ว' : 'ปิดบอทแล้ว');
    a.kick = (id) => call('kick', [id], 'ลบผู้เล่นแล้ว');
    a.rename = (id) => { const p = h.room.player(id), n = window.prompt('ชื่อเล่นใหม่ของ ' + (p ? p.nick : ''), p ? p.nick : ''); if (n) call('rename', [id, n], 'แก้ชื่อแล้ว'); };
    a.reset = () => { if (!h.ui.resetArm) { h.ui.resetArm = true; h.render(); setTimeout(() => { h.ui.resetArm = false; h.render(); }, 5000); return; } h.ui.resetArm = false; call('reset', ['RESET'], 'เริ่มห้องใหม่แล้ว'); };
    a.selftest = () => { h.ui.tests = PD.selfTest(); h.render(true); };
    a.loadtest = async () => { h.flash('กำลังซ้อมโหลด…'); const r = await call('loadtest', []); if (r && r.report) { h.ui.load = r.report; h.render(true); } };
  };
}
