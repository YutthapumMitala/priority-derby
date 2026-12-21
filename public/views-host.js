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
    const h = H(), R = h.room, st = R.step(), ps = R.list(), n = ps.length, g = PD.TECH[st.phase] ? st.phase : null;
    const s = [['ผู้เล่น', Math.min(n, PD.CFG.maxPlayers) + '/' + PD.CFG.maxPlayers], ['คนจริง', ps.filter((p) => !p.bot).length]];
    if (g) {
      const gs = (p) => p.games[g] || {};
      s.push(['ส่งภารกิจ', ps.filter((p) => gs(p).placed).length + '/' + n], ['ส่งอันดับ', ps.filter((p) => gs(p).ranking).length + '/' + n], ['คำตอบ', ps.filter((p) => gs(p).answer).length + '/' + n]);
    } else if (R.s.top10) {
      s.push(['Racer', ps.filter((p) => p.status === 'racer').length], ['Non-Racer', ps.filter((p) => p.status === 'nonracer').length], ['Gold รวมที่เหลือ', ps.reduce((a, p) => a + p.gold, 0)]);
    } else s.push(['เลือกเกณฑ์', ps.filter((p) => p.crit).length + '/' + n], ['แต่งตัวแล้ว', ps.filter((p) => p.avatar).length + '/' + n]);
    return '<div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">' + s.map(([k, v]) => '<div class="stat"><b>' + v + '</b><span>' + k + '</span></div>').join('') + '</div>';
  }
  // Response Wall moderation: highlight, hide, filter, anonymous mode, pause. Nothing here scores or ranks an answer.
  function wallPanel() {
    const h = H(), R = h.room, w = R.s.wall, all = R.wallList({ all: true }), list = all.filter((x) => (!w.fg || x.game === w.fg) && (!w.fw || x.world === w.fw));
    const pages = Math.max(1, Math.ceil(R.wallList().length / 6)), pg = R.wallPage(pages) % pages;
    return '<h3 style="font-size:15px;margin-top:12px">Response Wall (' + all.length + ' คำตอบ)</h3><div data-hold class="row" style="gap:6px">' +
      '<select class="t" style="width:auto;padding:6px" data-change="wallFw" id="wallFw" aria-label="กรองตามเกณฑ์"><option value="">ทุกโลก</option>' + PD.CRIT.map((c) => '<option value="' + c + '"' + (w.fw === c ? ' selected' : '') + '>' + PD.WORLDS[c].name + '</option>').join('') + '</select>' +
      '<select class="t" style="width:auto;padding:6px" data-change="wallFg" id="wallFg" aria-label="กรองตามสถานการณ์"><option value="">ทุกเกม</option>' + PD.GAME_IDS.map((g) => '<option value="' + g + '"' + (w.fg === g ? ' selected' : '') + '>' + PD.TECH[g].title.split(' · ')[0] + '</option>').join('') + '</select>' +
      '<button class="' + (w.anon ? 'dark' : '') + '" aria-pressed="' + w.anon + '" data-act="wall" data-arg="anon">ไม่แสดงชื่อ</button><button class="' + (w.paused ? 'dark' : '') + '" aria-pressed="' + w.paused + '" data-act="wall" data-arg="pause">' + (w.paused ? 'หมุนต่อ' : 'หยุดหมุน') + '</button>' +
      '<button data-act="wallPage" data-arg="' + Math.max(0, pg - 1) + '" aria-label="หน้าก่อน">ก่อน</button><span class="num">หน้า ' + (pg + 1) + '/' + pages + '</span><button data-act="wallPage" data-arg="' + ((pg + 1) % pages) + '" aria-label="หน้าถัดไป">ถัดไป</button></div>' +
      '<div class="scroll" style="max-height:320px">' + list.map((x) => { const p = R.player(x.id); return '<div class="ans"' + (x.hidden ? ' style="opacity:.5"' : '') + '><p><b>' + h.esc(p.nick) + '</b> <span class="muted">· ' + h.esc(p.role) + ' · ' + PD.WORLDS[x.world].name + ' · ' + PD.TECH[x.game].title.split(' · ')[0] + '</span><br>' + h.esc(x.text) + '</p>' +
        '<span style="display:flex;flex-direction:column;gap:4px"><button class="' + (x.hi ? 'dark' : '') + '" aria-pressed="' + x.hi + '" data-act="wall" data-arg="hi:' + x.key + '">' + (x.hi ? 'ไฮไลต์อยู่' : 'ไฮไลต์') + '</button><button style="color:var(--debuff)" aria-pressed="' + x.hidden + '" data-act="wall" data-arg="hide:' + x.key + '">' + (x.hidden ? 'แสดงกลับ' : 'ซ่อน') + '</button></span></div>'; }).join('') + '</div>';
  }
  function context() {
    const h = H(), R = h.room, st = R.step();
    let out = '';
    if (PD.GAME_IDS.includes(st.phase) || st.kind === 'wall' || st.kind === 'top10') out += wallPanel();
    if (R.s.top10 && st.kind === 'top10') out += '<h3 style="font-size:15px;margin-top:12px">Top 10 (ล็อกแล้ว)</h3>' + R.s.top10.map((id, i) => { const p = R.player(id); return '<div class="row" style="justify-content:space-between;font-size:14px;padding:3px 0"><span><b class="num">' + (i + 1) + '</b> ' + h.esc(p.nick) + ' <span class="muted">' + h.esc(p.role) + '</span></span><span class="num">' + R.total(p) + '</span></div>'; }).join('');
    if (st.phase === 'shop') out += '<h3 style="font-size:15px;margin-top:12px">สต็อกสด</h3><table class="tbl"><tr><th>ร้าน</th><th>สินค้า</th><th class="r">เหลือ</th><th class="r">ขายแล้ว</th></tr>' + Object.entries(PD.ITEMS).map(([k, it]) => '<tr><td>' + (it.shop === 'racer' ? 'Racer' : 'Non-Racer') + '</td><td>' + it.name + '</td><td class="r num">' + R.s.stock[k] + '</td><td class="r num">' + (it.stock - R.s.stock[k]) + '</td></tr>').join('') + '</table>';
    if (st.phase === 'auction') {
      const lot = R.s.lot;
      out += '<h3 style="font-size:15px;margin-top:12px">การประมูล</h3>' + (lot ? '<p style="margin:4px 0"><b>' + PD.ULTS[lot.lot].name + '</b> · ' + (lot.phase === 1 ? 'Racer' : 'Supporter') + ' · สูงสุด <b class="num">' + (lot.top || '-') + '</b> โดย ' + (lot.leader ? h.esc(h.nick(lot.leader)) : '-') + ' · ต่อเวลา ' + lot.extended + ' ครั้ง' + (lot.closed ? ' · <b>SOLD</b>' : '') + '</p>' +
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
    return '<section style="grid-column:1/-1"><div class="row" style="justify-content:space-between"><h2>ผู้เล่น · บทบาท · เกณฑ์ · คะแนน</h2><span class="muted" style="font-size:13px">บทบาทเป็นข้อความอิสระ ไม่ถูกใช้ให้คะแนน · T Technique Mastery (เต็ม 8) · C Criteria Alignment (เต็ม 32)</span></div>' +
      '<div class="scroll" style="max-height:420px"><table class="tbl"><thead><tr><th>#</th><th>ชื่อเล่น</th><th>บทบาท</th><th>เกณฑ์ ×3 ×2 ×1</th>' + PD.GAME_IDS.map((g) => '<th class="r">' + g.toUpperCase() + '</th>').join('') + '<th class="r">T</th><th class="r">C</th><th class="r">รวม</th><th>สถานะ</th><th class="r">Gold</th><th></th></tr></thead><tbody>' +
      ps.map((p, i) => { const T = PD.GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].tech : 0), 0), C = R.critSum(p);
        return '<tr><td class="num">' + (i + 1) + '</td><td><b>' + h.esc(p.nick) + '</b>' + (p.bot ? ' <span class="muted">(บอท)</span>' : '') + '</td><td>' + h.esc(p.role) + '</td><td>' + (p.crit ? p.crit.map((c) => PD.CRIT_TH[c]).join(' · ') : '-') + '</td>' +
          PD.GAME_IDS.map((g) => '<td class="r num">' + (p.games[g] && R.s.games[g].scored ? Math.round((p.games[g].tech + p.games[g].crit) * 10) / 10 : '') + '</td>').join('') +
          '<td class="r num">' + T + '</td><td class="r num">' + Math.round(C * 10) / 10 + '</td><td class="r num"><b>' + R.total(p) + '</b></td><td>' + (p.status === 'racer' ? 'Racer' : p.status ? 'Non-Racer' : '') + (p.ults.length ? ' · ' + p.ults.map((u) => PD.ULTS[u].name).join(', ') : '') + '</td><td class="r num">' + (p.status ? p.gold : '') + '</td>' +
          '<td style="white-space:nowrap"><button class="mini" style="width:auto;min-height:32px" data-act="rename" data-arg="' + p.id + '">แก้ชื่อ</button>' + (canKick ? ' <button class="mini" style="width:auto;min-height:32px;color:var(--debuff)" data-act="kick" data-arg="' + p.id + '">ลบ</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }
  function world() {
    const h = H(), R = h.room, gl = R.s.global || PD.globalTheme(R.list()), max = Math.max(1, ...Object.values(gl.sum)), pick = R.worldTop();
    const field = (c, f, v, label) => '<input class="t" style="padding:8px" id="th-' + f + '-' + c + '" data-change="thText" data-arg="' + c + ':' + f + '" value="' + h.esc(v) + '" maxlength="90" aria-label="' + label + ' ' + PD.CRIT_TH[c] + '" placeholder="' + label + '">';
    return '<section data-hold><h2>โลกของห้อง (Global Theme)</h2><p class="muted" style="margin:0 0 6px;font-size:13px">มือถือแต่ละคนใช้โลกตามเกณฑ์อันดับ 1 ของตัวเอง จอ Projector ใช้โลกที่น้ำหนักรวมสูงสุด (อันดับ 1 = 3, 2 = 2, 3 = 1)</p>' +
      PD.CRIT.map((c) => '<div class="row" style="font-size:13px"><span style="width:120px">' + window.PDART.crit(c, 14) + ' ' + PD.CRIT_TH[c] + '</span><span class="track" style="flex:1"><i style="width:' + gl.sum[c] / max * 100 + '%;background:' + (c === pick ? 'var(--gold)' : 'var(--p1)') + '"></i></span><span class="num" style="width:36px;text-align:right">' + gl.sum[c] + '</span></div>').join('') +
      (gl.tie.length && !R.s.themeOverride ? '<div class="toast bad" style="margin-top:6px">คะแนนเสมอกัน: ' + gl.tie.map((c) => PD.CRIT_TH[c]).join(', ') + ' เลือกโลกของห้องด้านล่าง</div>' : '') +
      '<label class="f" style="margin-top:8px;font-weight:600">เลือกโลกของห้องเอง<select class="t" id="themeOv" data-change="themeOv"><option value="">ใช้ผลคำนวณ (' + PD.WORLDS[gl.top].name + ')</option>' + PD.CRIT.map((c) => '<option value="' + c + '"' + (R.s.themeOverride === c ? ' selected' : '') + '>' + PD.WORLDS[c].name + '</option>').join('') + '</select></label>' +
      '<details style="margin-top:10px"' + (h.ui.cfgOpen === 'theme' ? ' open' : '') + ' data-open="theme"><summary style="font-weight:700;cursor:pointer;min-height:32px">แก้ชื่อโลก ฉาก ข้อจำกัด และเหตุการณ์</summary>' +
      PD.CRIT.map((c) => { const t = h.worldOf(c); return '<div style="border-top:1px solid #e4eef1;padding:8px 0;display:flex;flex-direction:column;gap:4px' + (c === pick ? ';background:#fff8e0' : '') + '"><b style="font-size:13px">' + PD.CRIT_TH[c] + '</b>' +
        field(c, 'name', t.name, 'ชื่อโลก') + field(c, 'constraint', t.constraint, 'ข้อจำกัด (เมื่อเป็นอันดับ 2)') + field(c, 'event', t.event, 'เหตุการณ์ (เมื่อเป็นอันดับ 3)') +
        '<select class="t" style="padding:8px" id="th-s-' + c + '" data-change="thScene" data-arg="' + c + '" aria-label="ภาพประกอบ">' + [['shop', 'ร้านค้า'], ['campus', 'มหาวิทยาลัย'], ['trip', 'กระเป๋าเดินทาง'], ['shield', 'โล่'], ['festival', 'เทศกาล'], ['clock', 'นาฬิกา']].map(([s2, n]) => '<option value="' + s2 + '"' + (t.scene === s2 ? ' selected' : '') + '>ภาพ: ' + n + '</option>').join('') + '</select></div>'; }).join('') + '</details></section>';
  }
  function settings() {
    const h = H(), R = h.room, c = R.s.ultCfg, shopOpened = R.s.step > R.phaseIndex('shop');
    const f = (k, f2, label) => '<label class="f" style="font-weight:600;font-size:13px">' + label + '<input class="t" style="padding:8px" type="number" min="1" max="30" id="u-' + k + '-' + f2 + '" data-change="ult" data-arg="' + k + ':' + f2 + '" value="' + c[k][f2] + '"></label>';
    const items = '<details' + (h.ui.cfgOpen === 'items' ? ' open' : '') + ' data-open="items" style="margin-top:10px"><summary style="font-weight:700;cursor:pointer;min-height:32px">ราคาและสต็อกไอเทม' + (shopOpened ? ' (ร้านเปิดแล้ว แก้ไม่ได้)' : '') + '</summary><table class="tbl"><tr><th>ไอเทม</th><th class="r">ราคา</th><th class="r">สต็อก</th><th class="r">ต่อคน</th></tr>' +
      Object.entries(PD.ITEMS).map(([k, it]) => '<tr><td>' + it.name + '<br><span class="muted" style="font-size:11px">' + it.shop + '</span></td>' + ['price', 'stock', 'max'].map((fl) => '<td class="r"><input class="t" style="padding:4px 6px;width:64px;text-align:right" type="number" id="it-' + k + '-' + fl + '" data-change="itemCfg" data-arg="' + k + ':' + fl + '" value="' + it[fl] + '"' + (shopOpened ? ' disabled' : '') + ' aria-label="' + it.name + ' ' + fl + '"></td>').join('') + '</tr>').join('') + '</table></details>';
    const key = h.ui.packKey || 'bv.moscow', pk = PD.pack(...key.split('.')), started = R.s.step >= R.phaseIndex(pk.game);
    const games = '<details' + (h.ui.cfgOpen === 'games' ? ' open' : '') + ' data-open="games" style="margin-top:10px"><summary style="font-weight:700;cursor:pointer;min-height:32px">ชุดสถานการณ์ 24 ชุด (JSON)</summary><p class="muted" style="font-size:12px;margin:4px 0">fit 0-3 ต่อเกณฑ์ bv un ce tr dp tu · Kano iv = คำตอบตอนมี/ไม่มี · EVC tags 0-2 · WSJF v u size 1-3 · ระบบตรวจหลักวิชาก่อนบันทึก แก้ได้ก่อนเกมนั้นเริ่ม</p>' +
      '<select class="t" style="padding:8px" id="packKey" data-change="packKey" aria-label="เลือกชุดสถานการณ์">' + PD.packKeys().map((k) => { const [w, g] = k.split('.'); return '<option value="' + k + '"' + (k === key ? ' selected' : '') + '>' + PD.WORLDS[w].name + ' · ' + PD.TECH[g].title.split(' · ')[0] + '</option>'; }).join('') + '</select>' +
      '<textarea class="t" id="pcfg" style="min-height:220px;font-family:ui-monospace,monospace;font-size:12px;margin-top:6px"' + (started ? ' disabled' : '') + '>' + h.esc(JSON.stringify((({ world, game, ...rest }) => rest)(pk), null, 1)) + '</textarea>' +
      '<div class="row" style="margin-top:4px"><button data-act="savePack" data-arg="' + key + '"' + (started ? ' disabled' : '') + '>' + (started ? 'เกมเริ่มแล้ว' : 'บันทึกชุดนี้') + '</button><button data-act="resetPack" data-arg="' + key + '"' + (started ? ' disabled' : '') + '>คืนค่าเริ่มต้น</button></div></details>';
    return '<section data-hold><h2>ตั้งค่าเกม</h2><label class="f" style="font-weight:600;font-size:13px">เวลาเปิดร้าน (วินาที)<input class="t" style="padding:8px" type="number" min="20" max="180" id="shopSec" data-change="shopSec" value="' + R.s.shopSec + '"' + (shopOpened ? ' disabled' : '') + '></label>' +
      '<div class="grid2">' + f('nitro', 'pct', 'Nitro %') + f('nitro', 'dur', 'Nitro วินาที') + f('fortress', 'dur', 'Fortress วินาที') + f('accel_core', 'pct', 'Acceleration Core %') + f('accel_core', 'dur', 'Acceleration Core วินาที') + f('second_wind', 'pct', 'Second Wind %') + f('grandstand', 'pct', 'Grandstand %') + f('grandstand', 'dur', 'Grandstand วินาที') + f('guardian_sig', 'dur', 'Guardian Signal วินาที') + '</div>' + items + games + '</section>';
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
  // ---------- SLIDE PRESENTATION (Part B): decks live in this browser's IndexedDB; the projector window in the same browser shows them ----------
  const CATS = ['Character Design', 'Outfit Design', 'Player UI', 'Host UI', 'Projector', 'Game Activities', 'Racing Scene', 'Icons', 'Item Illustrations', 'Backgrounds', 'Slide Design'];
  function slidesPanel() {
    const h = H(), R = h.room, u = h.ui, decks = u.decks || [], sl = R.s.slide || {}, deck = decks.find((d) => d.id === (u.deckSel || sl.deck)) || decks[0];
    const live = deck && sl.deck === deck.id, cur = live ? sl.idx : -1, L = window.PDLOCAL;
    const thumb = (x) => x.kind === 'pdf' ? '<span class="sthumb pdf">PDF<br>หน้า ' + x.page + '</span>' : '<img class="sthumb" src="' + L.url(x.fid, x.blob) + '" alt="" width="96" height="54">';
    return '<section style="grid-column:1/-1" data-hold><div class="row" style="justify-content:space-between"><h2 style="margin:0">SLIDE PRESENTATION</h2><span class="muted" style="font-size:13px">ไฟล์อยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น · เปิดหน้า Projector บนเครื่องเดียวกัน</span></div>' +
      '<div class="row" style="margin-top:8px"><select class="t" style="width:auto;padding:8px" id="deckSel" data-change="deckSel" aria-label="เลือกชุดสไลด์">' + (decks.length ? decks.map((d) => '<option value="' + d.id + '"' + (deck && d.id === deck.id ? ' selected' : '') + '>' + h.esc(d.name) + ' (' + d.slides.length + ')</option>').join('') : '<option>ยังไม่มีชุดสไลด์</option>') + '</select>' +
      '<button data-act="deckNew">ชุดใหม่</button>' + (deck ? '<button data-act="deckRename">เปลี่ยนชื่อชุด</button><button style="color:var(--debuff)" data-act="deckDel">ลบชุด</button>' : '') +
      (deck ? '<label class="upl">เพิ่มไฟล์ PDF, PNG, JPG, WebP<input type="file" id="slideFile" data-change="slideFiles" accept=".pdf,.png,.jpg,.jpeg,.webp,.pptx" multiple></label>' : '') + '<a class="lnk" href="/projector" target="pdproj">เปิดหน้า Projector</a></div>' +
      (deck ? '<div class="row" style="margin-top:8px"><button data-act="slideGo" data-arg="' + Math.max(0, cur - 1) + '"' + (live ? '' : ' disabled') + '>ก่อนหน้า</button><button class="dark" data-act="slideGo" data-arg="' + (cur < 0 ? 0 : Math.min(deck.slides.length - 1, cur + 1)) + '">' + (cur < 0 ? 'เริ่มที่หน้า 1' : 'ถัดไป') + '</button>' +
        '<button class="' + (live && sl.on ? 'dark' : '') + '" aria-pressed="' + !!(live && sl.on) + '" data-act="slideOn">' + (live && sl.on ? 'กำลังแสดงบนจอ' : 'แสดงบนจอ Projector') + '</button><button class="' + (u.presenter ? 'dark' : '') + '" data-act="presenter">Presenter Mode</button>' +
        '<span class="muted" style="font-size:13px">ช่วงสรุปแสดงชุดนี้อัตโนมัติ · บนจอ Projector กด F หรือปุ่มเต็มจอ</span></div>' +
        (u.presenter && live && deck.slides[cur] ? '<div class="presenter"><div class="pcur">' + L.slideHtml(deck.slides[cur]) + '</div><div class="pside"><b>หน้า ' + (cur + 1) + '/' + deck.slides.length + ' · ' + h.esc(deck.slides[cur].name) + '</b>' +
          (deck.slides[cur + 1] ? '<span class="muted">ถัดไป</span>' + thumb(deck.slides[cur + 1]) : '<span class="muted">หน้าสุดท้าย</span>') + '<b>Speaker Notes</b><p class="notes">' + h.esc(deck.slides[cur].notes || 'ไม่มีบันทึก') + '</p></div></div>' : '') +
        '<div class="slist">' + deck.slides.map((x, i) => '<div class="srow' + (i === cur ? ' cur' : '') + '"><button class="sgo" data-act="slideGo" data-arg="' + i + '" aria-label="แสดงหน้า ' + (i + 1) + '">' + thumb(x) + '<span class="num">' + (i + 1) + '</span></button>' +
          '<div class="sfields"><input class="t" style="padding:6px" id="sn-' + x.id + '" data-change="slideName" data-arg="' + x.id + '" value="' + h.esc(x.name) + '" aria-label="ชื่อสไลด์ ' + (i + 1) + '"><textarea class="t" style="min-height:44px;padding:6px;font-size:13px" id="sno-' + x.id + '" data-change="slideNotes" data-arg="' + x.id + '" placeholder="Speaker notes (เห็นเฉพาะ Host)" aria-label="บันทึกผู้พูด ' + (i + 1) + '">' + h.esc(x.notes || '') + '</textarea></div>' +
          '<span class="arr"><button class="mini ar" aria-label="เลื่อนขึ้น" data-act="slideMove" data-arg="' + i + ':-1"' + (i ? '' : ' disabled') + '>ขึ้น</button><button class="mini ar" aria-label="เลื่อนลง" data-act="slideMove" data-arg="' + i + ':1"' + (i < deck.slides.length - 1 ? '' : ' disabled') + '>ลง</button><button class="mini ar" style="color:var(--debuff)" aria-label="ลบสไลด์" data-act="slideDel" data-arg="' + x.id + '">ลบ</button></span></div>').join('') +
        (deck.slides.length ? '' : '<p class="muted">ยังไม่มีสไลด์ เพิ่มไฟล์ด้านบน (PowerPoint ให้ Export เป็น PDF หรือรูปก่อน)</p>') + '</div>' : '') + '</section>';
  }
  // ---------- DESIGN REFERENCE GALLERY (Part A2): repo references (docs/design-references) + images the owner adds on this computer ----------
  function galleryPanel() {
    const h = H(), u = h.ui, key = encodeURIComponent(h.store.get('pd-host') || ''), f = u.refCat || '', L = window.PDLOCAL;
    const card = (r, src, local) => '<div class="ref">' + (r.kind === 'pdf' ? '<a class="sthumb pdf" href="' + src + '" target="_blank" rel="noopener">PDF</a>' : '<a href="' + src + '" target="_blank" rel="noopener"><img src="' + src + '" alt="' + h.esc(r.name) + '" loading="lazy" width="200" height="150"></a>') +
      '<b>' + h.esc(r.name) + '</b><span class="tag">' + h.esc(r.category) + '</span><span class="muted">' + h.esc(r.description || '') + '</span><span><b>หน้าจอ:</b> ' + h.esc(r.target || '-') + '</span><span><b>บันทึก:</b> ' + h.esc(r.notes || '-') + '</span>' +
      (local ? '<button class="mini" style="color:var(--debuff)" data-act="refDel" data-arg="' + r.id + '">ลบ</button>' : '<span class="muted" style="font-size:11px">จาก Repository</span>') + '</div>';
    const repo = (u.repoRefs || []).filter((r) => !f || r.category === f), mine = (u.refs || []).filter((r) => !f || r.category === f);
    return '<section style="grid-column:1/-1" data-hold><div class="row" style="justify-content:space-between"><h2 style="margin:0">DESIGN REFERENCE GALLERY</h2><span class="muted" style="font-size:13px">สำหรับทีมพัฒนาเท่านั้น ไม่แสดงให้ผู้เล่น · ห้ามใช้เป็น Production Asset</span></div>' +
      '<div class="row" style="margin-top:8px"><select class="t" style="width:auto;padding:8px" id="refCat" data-change="refCat" aria-label="กรองหมวด"><option value="">ทุกหมวด</option>' + CATS.map((c) => '<option' + (c === f ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>' +
      '<details' + (u.cfgOpen === 'refAdd' ? ' open' : '') + ' data-open="refAdd"><summary style="font-weight:700;cursor:pointer;min-height:40px;display:flex;align-items:center">เพิ่มภาพ Reference</summary><div class="refform">' +
      '<label class="f">ไฟล์ (PNG, JPG, WebP, PDF)<input type="file" id="refFile" accept=".png,.jpg,.jpeg,.webp,.pdf"></label><label class="f">ชื่อ<input class="t" id="refName" maxlength="60"></label>' +
      '<label class="f">หมวด<select class="t" id="refCatNew">' + CATS.map((c) => '<option>' + c + '</option>').join('') + '</select></label><label class="f">คำอธิบาย<input class="t" id="refDesc" maxlength="160"></label>' +
      '<label class="f">หน้าจอเป้าหมาย<input class="t" id="refTarget" maxlength="80"></label><label class="f">Design Notes<input class="t" id="refNotes" maxlength="200"></label><button class="dark" data-act="refAdd">บันทึก</button></div></details></div>' +
      '<div class="refgrid">' + repo.map((r) => card(r, '/design-ref/' + r.file + '?key=' + key)).join('') + mine.map((r) => card(r, L.url(r.id, r.blob), true)).join('') + '</div></section>';
  }
  async function loadLocal() {
    const h = H(), L = window.PDLOCAL;
    try { h.ui.decks = (await L.all('decks')).sort((a, b) => a.created - b.created); h.ui.refs = await L.all('refs'); } catch (e) { h.flash('เบราว์เซอร์นี้เก็บไฟล์ในเครื่องไม่ได้: ' + e.message, 'bad'); }
    if (!h.ui.repoRefs && h.store.get('pd-host')) fetch('/design-ref/index.json?key=' + encodeURIComponent(h.store.get('pd-host'))).then((r) => r.ok ? r.json() : []).then((j) => { h.ui.repoRefs = j; h.render(true); }).catch(() => {});
    h.render(true);
  }
  V.host = () => {
    const h = H(), R = h.room, st = R.step(), g = PD.TECH[st.phase];
    if (!h.store.get('pd-host')) return login();
    if (!h.ui.localLoaded) { h.ui.localLoaded = true; loadLocal(); }
    if (!h.online) return '<div class="phone"><div class="pbody"><div class="toast info">กำลังเชื่อมต่อเซิร์ฟเวอร์…</div>' + (h.ui.msg ? '<div class="toast ' + h.ui.msg.tone + '">' + h.esc(h.ui.msg.text) + '</div>' : '') + '</div></div>';
    return '<div class="host"><div style="display:flex;flex-direction:column;gap:14px">' + timeline() + demo() + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:14px"><section><div class="row" style="justify-content:space-between"><h2 style="margin:0">' + (g ? g.title + ' · ' : '') + h.STEP_TH[st.kind] + '</h2><span class="num" style="font-size:22px">' + (R.s.paused ? 'หยุดอยู่ · ' : '') + 'เหลือ <span data-live="timer"></span></span></div>' +
      (h.ui.msg ? '<div class="toast ' + h.ui.msg.tone + '">' + h.esc(h.ui.msg.text) + '</div>' : '') + stats() + context() + '</section></div>' +
      '<div style="display:flex;flex-direction:column;gap:14px">' + world() + settings() + '</div>' + table() + slidesPanel() + galleryPanel() + '</div>';
  };

  V.initHost = () => {
    const h = H(), a = h.A, call = h.hostCall;
    a.hostLogin = (form) => h.hostLogin(form.key.value);
    const L = window.PDLOCAL, deckNow = () => (h.ui.decks || []).find((d) => d.id === (h.ui.deckSel || (h.room.s.slide || {}).deck)) || (h.ui.decks || [])[0];
    const saveDeck = async (d) => { await L.put('decks', d); await loadLocal(); };
    a.deckSel = (v) => { h.ui.deckSel = v; h.render(true); };
    a.deckNew = async () => { const n = window.prompt('ชื่อชุดสไลด์', 'สไลด์ Workshop'); if (!n) return; const d = { id: L.uid(), name: n.slice(0, 60), created: Date.now(), slides: [] }; h.ui.deckSel = d.id; await saveDeck(d); };
    a.deckRename = async () => { const d = deckNow(); const n = d && window.prompt('ชื่อชุดสไลด์ใหม่', d.name); if (n) { d.name = n.slice(0, 60); await saveDeck(d); } };
    a.deckDel = async () => { const d = deckNow(); if (d && window.confirm('ลบชุด "' + d.name + '" และสไลด์ทั้งหมดในเครื่องนี้? กู้คืนไม่ได้')) { await L.del('decks', d.id); h.ui.deckSel = null; await loadLocal(); } };
    a.slideFiles = async (v, el) => {
      const d = deckNow(); if (!d) return;
      for (const f of el.files) {
        if (/\.pptx$/i.test(f.name)) { h.flash('PPTX แปลงในเบราว์เซอร์ไม่ได้ ให้ Export เป็น PDF หรือรูปจาก PowerPoint ก่อน', 'bad'); continue; }
        if (!/\.(pdf|png|jpe?g|webp)$/i.test(f.name)) { h.flash('ไม่รองรับไฟล์ ' + f.name, 'bad'); continue; }
        const base = f.name.replace(/\.[^.]+$/, '');
        if (/\.pdf$/i.test(f.name)) { let n = await L.pdfPages(f); if (!n) n = parseInt(window.prompt('ไฟล์ ' + f.name + ' มีกี่หน้า', '10'), 10) || 1; const fid = L.uid(); for (let i = 1; i <= Math.min(n, 300); i++) d.slides.push({ id: L.uid(), fid, kind: 'pdf', blob: f, page: i, name: base + ' หน้า ' + i, notes: '' }); }
        else { const id = L.uid(); d.slides.push({ id, fid: id, kind: 'img', blob: f, page: 1, name: base, notes: '' }); }
      }
      await saveDeck(d); h.flash('เพิ่มสไลด์แล้ว', 'good');
    };
    const slideSet = (o) => { const d = deckNow(), sl = h.room.s.slide || {}; return call('slide', [Object.assign({ deck: d && d.id, idx: sl.deck === (d && d.id) ? sl.idx : 0, on: sl.deck === (d && d.id) && sl.on }, o)]); };
    a.slideGo = (i) => slideSet({ idx: +i });
    a.slideOn = () => { const sl = h.room.s.slide || {}, d = deckNow(); slideSet({ on: !(sl.on && sl.deck === (d && d.id)) }); };
    a.presenter = () => { h.ui.presenter = !h.ui.presenter; h.render(true); };
    const slideEdit = async (id, f) => { const d = deckNow(), x = d && d.slides.find((y) => y.id === id); if (x) { f(x, d); await saveDeck(d); } };
    a.slideName = (v, el) => slideEdit(el.dataset.arg, (x) => { x.name = String(v).slice(0, 80); });
    a.slideNotes = (v, el) => slideEdit(el.dataset.arg, (x) => { x.notes = String(v).slice(0, 2000); });
    a.slideMove = (arg) => { const [i, dir] = arg.split(':').map(Number), d = deckNow(), j = i + dir; if (!d || j < 0 || j >= d.slides.length) return; [d.slides[i], d.slides[j]] = [d.slides[j], d.slides[i]]; saveDeck(d); };
    a.slideDel = (id) => slideEdit(id, (x, d) => { d.slides = d.slides.filter((y) => y.id !== id); });
    a.refCat = (v) => { h.ui.refCat = v; h.render(true); };
    a.refAdd = async () => {
      const $ = (id) => document.getElementById(id), f = $('refFile').files[0], name = $('refName').value.trim();
      if (!f || !name) return h.flash('เลือกไฟล์และใส่ชื่อก่อน', 'bad');
      if (!/\.(png|jpe?g|webp|pdf)$/i.test(f.name)) return h.flash('รองรับ PNG, JPG, WebP และ PDF', 'bad');
      await L.put('refs', { id: L.uid(), blob: f, kind: /\.pdf$/i.test(f.name) ? 'pdf' : 'img', name: name.slice(0, 60), category: $('refCatNew').value, description: $('refDesc').value.slice(0, 160), target: $('refTarget').value.slice(0, 80), notes: $('refNotes').value.slice(0, 200), added: Date.now() });
      await loadLocal(); h.flash('บันทึกภาพ Reference แล้ว', 'good');
    };
    a.refDel = async (id) => { if (window.confirm('ลบภาพนี้ออกจากเครื่องนี้?')) { await L.del('refs', id); await loadLocal(); } };
    a.logout = () => { h.store.set('pd-host', null); h.render(true); };
    a.pause = () => call('pause', []);
    a.speed = (k) => call('speed', [+k]);
    a.next = () => call('next', []);
    a.jumpTo = (ph) => { if (ph) call('jump', [ph], 'ข้ามไป ' + PD.PHASES.find((x) => x[0] === ph)[1]); };
    a.wall = (arg) => { const i = arg.indexOf(':'); call('wall', i < 0 ? [arg] : [arg.slice(0, i), arg.slice(i + 1)]); };
    a.wallPage = (n) => call('wall', ['page', +n]);
    a.wallFw = (v) => call('wall', ['fw', v || null]);
    a.wallFg = (v) => call('wall', ['fg', v || null]);
    a.shopSec = (v) => call('shopSec', [parseInt(v, 10) || 0], 'บันทึกเวลาร้านแล้ว');
    a.packKey = (v) => { h.ui.packKey = v; h.render(true); };
    a.resetPack = (k) => call('pack', [k, PD.defaultPack(k)], 'คืนค่าเริ่มต้นแล้ว');
    a.themeOv = (v) => call('themeOverride', [v || null], 'เปลี่ยนโลกของห้องแล้ว');
    a.thScene = (v, el) => call('themeEdit', [el.dataset.arg, 'scene', v]);
    a.thText = (v, el) => { const [c, f] = el.dataset.arg.split(':'); call('themeEdit', [c, f, v], 'บันทึกแล้ว'); };
    a.ult = (v, el) => { const [k, f] = el.dataset.arg.split(':'); call('ult', [k, f, parseInt(v, 10) || 1], 'บันทึกแล้ว'); };
    a.itemCfg = (v, el) => { const [k, f] = el.dataset.arg.split(':'), it = PD.ITEMS[k], next = { price: it.price, stock: it.stock, max: it.max }; next[f] = parseInt(v, 10); call('item', [k, next], 'บันทึก ' + it.name + ' แล้ว'); };
    a.savePack = (k) => { let pk; try { pk = JSON.parse(document.getElementById('pcfg').value); } catch (e) { return h.flash('JSON ไม่ถูกต้อง: ' + e.message, 'bad'); } call('pack', [k, pk], 'บันทึกชุดสถานการณ์แล้ว'); };
    document.addEventListener('toggle', (e) => { const d = e.target; if (d.dataset && d.dataset.open) { if (d.open) h.ui.cfgOpen = d.dataset.open; else if (h.ui.cfgOpen === d.dataset.open) h.ui.cfgOpen = null; } }, true);
    a.bots = (n) => call('bots', [+n], +n ? 'เปิดบอทแล้ว' : 'ปิดบอทแล้ว');
    a.kick = (id) => call('kick', [id], 'ลบผู้เล่นแล้ว');
    a.rename = (id) => { const p = h.room.player(id), n = window.prompt('ชื่อเล่นใหม่ของ ' + (p ? p.nick : ''), p ? p.nick : ''); if (n) call('rename', [id, n], 'แก้ชื่อแล้ว'); };
    a.reset = () => { if (!h.ui.resetArm) { h.ui.resetArm = true; h.render(); setTimeout(() => { h.ui.resetArm = false; h.render(); }, 5000); return; } h.ui.resetArm = false; call('reset', ['RESET'], 'เริ่มห้องใหม่แล้ว'); };
    a.selftest = () => { h.ui.tests = PD.selfTest(); h.render(true); };
    a.loadtest = async () => { h.flash('กำลังซ้อมโหลด…'); const r = await call('loadtest', []); if (r && r.report) { h.ui.load = r.report; h.render(true); } };
  };
}
