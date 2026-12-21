// Player phone view. Pure render from room state + local drafts (H.ui). Actions are registered on H.A.
{
  const V = window.V = window.V || {};
  const H = () => window.H;
  const R = () => H().room;
  const ART = window.PDART;
  const GAME_NO = { moscow: 1, kano: 2, evc: 3, wsjf: 4 };
  const ROLE_EX = ['ลิงแม่ลูกอ่อน', 'พนักงานเซเว่น', 'เจ้าของร้านกาแฟ', 'แม่ค้าออนไลน์', 'ผู้จัดการโครงการ', 'นักศึกษา', 'ประธานชมรม', 'คุณยายเชียร์ทุกนัด'];
  const SHELF = Object.fromEntries(PD.TECH.moscow.shelves.map(([k, en, th]) => [k, { en, th }]));
  const KTYPE = Object.fromEntries(PD.KANO_TYPES.map(([k, en, th]) => [k, { en, th }]));
  const KEYLABEL = {
    moscow: (k) => SHELF[k] ? SHELF[k].en : '-',
    kano: (k) => KTYPE[k] ? KTYPE[k].en : '-',
    wsjf: (k) => k == null ? '-' : PD.TECH.wsjf.slots[k]
  };
  const q = (pk, p) => pk.question.replace('{role}', p.role);
  const TICK = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 L5 9 L10 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>', CROSS = '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3 L9 9 M9 3 L3 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const mark = (ok) => '<i aria-label="' + (ok ? 'ถูก' : 'ยังไม่ถูก') + '">' + (ok ? TICK : CROSS) + '</i>';
  const CHEV = (d) => '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>', CROSSI = CHEV('M3 3 L11 11 M11 3 L3 11');
  // Move Up / Move Down for any ordered list (ranking, WSJF queue). Small, so the list keeps the original compact size.
  const arrows = (act, i, up, down) => '<button class="mini ar" aria-label="เลื่อนขึ้น" data-act="' + act + '" data-arg="' + i + ':-1"' + (up ? '' : ' disabled') + '>' + CHEV('M3 9 L7 5 L11 9') + '</button><button class="mini ar" aria-label="เลื่อนลง" data-act="' + act + '" data-arg="' + i + ':1"' + (down ? '' : ' disabled') + '>' + CHEV('M3 5 L7 9 L11 5') + '</button>';

  function hud(p) {
    const h = H();
    if (!p) return '<div class="hud"><div class="who"><b>PRIORITY DERBY</b><span>ห้อง DERBY-7Q</span></div><span class="pill s num" data-live="timer"></span></div>';
    const gold = p.status ? '<span class="pill g num" title="Gold ที่เหลือ">' + p.gold + ' G</span>' : '';
    return '<div class="hud">' + h.avatar(p.avatar, p.lane || '', 40) + '<div class="who"><b>' + h.esc(p.nick) + '</b><span>' + h.esc(p.role) + '</span></div>' +
      '<span class="pill s num" title="คะแนนเรียนรู้">' + R().total(p) + '</span>' + gold + '</div>';
  }
  function toast(p) {
    const h = H(), m = h.ui.msg;
    let out = m ? '<div class="toast ' + m.tone + '" role="status">' + h.esc(m.text) + '</div>' : '';
    const n = p && p.notes[p.notes.length - 1];
    if (n && R().s.t - n.t < 6000 * Math.max(1, h.speed)) out += '<div class="toast ' + (n.tone === 'good' ? 'good' : n.tone === 'bad' ? 'bad' : 'info') + '" role="status">' + h.esc(n.text) + '</div>';
    return out;
  }
  const stepsBar = (n) => '<div class="steps" aria-label="ขั้นที่ ' + n + ' จาก 4">' + [1, 2, 3, 4].map((i) => '<span class="' + (i <= n ? 'd' : '') + '"></span>').join('') + '</div>';
  const count = () => { const n = Math.min(PD.CFG.maxPlayers, R().s.playerCount || R().list().length); return n + '/' + PD.CFG.maxPlayers; };

  // ---------- registration: nickname, role, outfit, criteria ----------
  function joinView() {
    const h = H(), u = h.ui;
    if (R().past('top10')) return '<div class="card">ห้องนี้เลยช่วงลงทะเบียนแล้ว ดูจอโปรเจกเตอร์ได้เลย</div>';
    if ((R().s.playerCount || 0) >= PD.CFG.maxPlayers) return '<div class="card full"><b class="num" style="font-size:28px">ROOM FULL</b><p style="margin:4px 0 0">ห้องเต็มแล้ว ' + count() + ' คน ดูกิจกรรมบนจอโปรเจกเตอร์ได้เลย</p></div>';
    if (!u.joinStep) return stepsBar(1) + '<p class="kicker">ขั้นที่ 1 จาก 4 · ชื่อเล่น · ในห้อง <span class="num">' + count() + '</span></p><h1 class="ptitle">เรียกคุณว่าอะไรดี</h1>' +
      '<label class="f">ชื่อเล่น <span class="muted">(<span data-live="len" data-arg="nick"></span>/12)</span><input class="t" id="nick" data-bind="nick" maxlength="12" autocomplete="nickname" spellcheck="false"></label>' +
      '<p class="muted" style="margin:0">ชื่อนี้ขึ้นบนกระดานคะแนนและจอโปรเจกเตอร์</p><button class="primary" data-act="nickNext">ต่อไป</button>';
    return stepsBar(2) + '<p class="kicker">ขั้นที่ 2 จาก 4 · บทบาท</p><h1 class="ptitle">คุณคือใครในเรื่องนี้</h1>' +
      '<label class="f">บทบาทของคุณ <span class="muted">(<span data-live="len" data-arg="role"></span>/40)</span><input class="t" id="role" data-bind="role" maxlength="40" placeholder="พิมพ์อะไรก็ได้"></label>' +
      '<div><p class="muted" style="margin:0 0 6px;font-size:13px">ไม่มีไอเดีย แตะยืมได้</p><div class="row">' + ROLE_EX.map((r) => '<button class="mini" style="width:auto;border-radius:var(--r-full)" data-act="roleEx" data-arg="' + h.esc(r) + '">' + h.esc(r) + '</button>').join('') + '</div></div>' +
      '<p class="muted" style="margin:0;font-size:14px">บทบาทไม่มีผลต่อคะแนน แต่จะถูกใส่ในทุกสถานการณ์และคำถามปลายเปิด</p>' +
      '<div class="row"><button data-act="nickBack">ย้อนกลับ</button><button class="primary" style="flex:1;width:auto" data-act="join">ต่อไป แต่งชุด</button></div>';
  }
  function avPreview(a, pose) { // preview before saving; nothing is sent until avOk
    const D = window.PDCHAR;
    if (pose === 'run') return '<img src="' + D.spriteUrl(a, 7, 'run') + '" width="240" height="272" alt="ตัวละครท่าวิ่ง">';
    if (pose === 'idle') return '<img src="' + D.url(a, 'main') + '" width="170" height="298" alt="ตัวละครครึ่งตัว">';
    return '<img src="' + D.url(a, 'full') + '" width="104" height="318" alt="ตัวละครเต็มตัว">';
  }
  // Outfit (Part H): every option swaps a real garment layer; the preview stays pinned so each tap shows the change at once.
  function avatarView(p) {
    const h = H(), a = h.ui.av, D = window.PDCHAR, tab = h.ui.avTab || 'top';
    const sw = (key, arr, label) => '<div><b style="font-size:14px">' + label + '</b><div class="row" style="margin-top:6px">' + arr.map((c, i) => '<button class="swatch' + (a[key] === i ? ' on' : '') + '" aria-label="' + label + ' ' + (i + 1) + '" aria-pressed="' + (a[key] === i) + '" style="background:' + c + '" data-act="av" data-arg="' + key + ':' + i + '"></button>').join('') + '</div></div>';
    const txt = (key, arr, label) => '<div><b style="font-size:14px">' + label + '</b><div class="row" style="margin-top:6px">' + arr.map((t, i) => '<button class="mini' + (a[key] === i ? ' on' : '') + '" style="width:auto" aria-pressed="' + (a[key] === i) + '" data-act="av" data-arg="' + key + ':' + i + '">' + t + '</button>').join('') + '</div></div>';
    const tabs = [['hair', 'ผมและตา'], ['top', 'เสื้อ'], ['bottom', 'ท่อนล่าง'], ['extra', 'เครื่องประดับ']];
    const body = { hair: sw('hair', D.HAIR, 'สีผม') + txt('style', D.STYLE_TH, 'ทรงผม') + sw('silk', D.SILK, 'สีประจำตัว (ดวงตา เบอร์แข่ง)'),
      top: txt('up', D.UP_TH, 'เสื้อตัวนอก') + sw('jc', D.OUTFIT, 'สีเสื้อตัวนอก') + sw('sc', D.OUTFIT, 'สีเสื้อตัวใน') + txt('neck', D.NECK_TH, 'ผูกคอ') + sw('rc', D.OUTFIT, 'สีริบบิ้นหรือเนกไท'),
      bottom: txt('low', D.LOW_TH, 'ท่อนล่าง') + sw('lc', D.OUTFIT, 'สีกระโปรงหรือกางเกง') + sw('tc', D.OUTFIT, 'สีถุงน่อง') + txt('shoe', D.SHOE_TH, 'รองเท้า'),
      extra: txt('acc', D.ACC_TH, 'เครื่องประดับผม') + txt('pattern', D.PATTERN_TH, 'เครื่องประดับนักแข่ง') + txt('glv', D.GLOVE_TH, 'ถุงมือ') + sw('ac', D.OUTFIT, 'สีเครื่องประดับ') }[tab];
    return stepsBar(3) + '<p class="kicker">ขั้นที่ 3 จาก 4 · แต่งชุด</p><h1 class="ptitle">นักแข่งของ ' + h.esc(p.nick) + '</h1>' +
      '<div class="card academy avprev">' + avPreview(a, h.ui.pose) +
      '<div class="row" style="justify-content:center">' + [['idle', 'ครึ่งตัว'], ['full', 'เต็มตัว'], ['run', 'ท่าวิ่ง']].map(([k, t]) => '<button class="mini' + (h.ui.pose === k ? ' on' : '') + '" style="width:auto" aria-pressed="' + (h.ui.pose === k) + '" data-act="pose" data-arg="' + k + '">' + t + '</button>').join('') + '</div></div>' +
      '<div class="avtabs" role="tablist">' + tabs.map(([k, t]) => '<button role="tab" aria-selected="' + (tab === k) + '" class="' + (tab === k ? 'on' : '') + '" data-act="avTab" data-arg="' + k + '">' + t + '</button>').join('') + '</div>' +
      body + '<button class="primary" data-act="avOk">ต่อไป เลือกเกณฑ์</button>';
  }
  // Criteria: icon, Thai and English name, short description, selected state and a numbered rank badge (not only a coloured border).
  function critView(p) {
    const u = H().ui;
    return stepsBar(4) + '<p class="kicker">ขั้นที่ 4 จาก 4 · เกณฑ์ของคุณ</p><h1 class="ptitle">อะไรสำคัญกับคุณที่สุด</h1>' +
      '<p class="muted" style="margin:0">แตะเรียง 3 อันดับ อันดับ 1 คิด ×3 อันดับ 2 ×2 อันดับ 3 ×1 เกณฑ์อันดับ 1 เลือกโลกของสถานการณ์ทั้ง 4 เกม และล็อกก่อนเกมแรก</p>' +
      '<div class="critgrid">' + PD.CRIT.map((c) => { const i = u.picks.indexOf(c), on = i >= 0;
        return '<button class="critcard' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="pick" data-arg="' + c + '"><span class="ci" style="background:' + ART.CRIT_COLOR[c] + '">' + ART.crit(c, 26) + '</span>' +
          (on ? '<span class="rank num" aria-label="อันดับ ' + (i + 1) + '">' + (i + 1) + '</span>' : '') +
          '<b>' + PD.CRIT_TH[c] + '</b><span class="en">' + PD.CRIT_EN[c] + '</span><span class="ds">' + PD.CRIT_DESC[c] + '</span></button>'; }).join('') + '</div>' +
      (u.picks.length ? '<div class="card" style="font-size:14px">โลกของคุณ: <b>' + PD.WORLDS[u.picks[0]].name + '</b></div>' : '') +
      '<button class="primary" data-act="critOk"' + (u.picks.length === 3 ? '' : ' disabled') + '>' + (u.picks.length === 3 ? 'ยืนยันเกณฑ์' : 'เลือกอีก ' + (3 - u.picks.length) + ' ข้อ') + '</button>';
  }
  // Waiting room: own character (idle bob), nickname, role, primary criterion, Ready, players in the room.
  function lobby(p, st) {
    const h = H(), c = p.crit && p.crit[0];
    return '<div class="card academy wait"><img class="bob" src="' + window.PDCHAR.url(p.avatar, 'main') + '" width="150" height="263" alt="ตัวละครของคุณ">' +
      '<div class="wi"><span class="ready">READY</span><b style="font-size:20px">' + h.esc(p.nick) + '</b><span class="muted">' + h.esc(p.role) + '</span>' +
      (c ? '<span class="chip">' + ART.crit(c, 15) + ' ' + PD.CRIT_TH[c] + '</span>' : '') + '<span class="num muted">ในห้อง ' + count() + ' คน</span></div></div>' +
      (p.crit ? '<div class="card"><b>เกณฑ์ของคุณ</b><div style="margin-top:6px">' + h.critChips(p.crit) + '</div><p class="muted" style="margin:6px 0 0;font-size:13px">โลกของคุณ: ' + PD.WORLDS[c].name + '</p></div>' : '') +
      '<div class="toast info">' + (st.kind === 'criteria' ? 'เกณฑ์ล็อกเมื่อเกมแรกเริ่ม' : 'รอเพื่อน ๆ เข้าห้อง') + ' · เหลือ <span class="num" data-live="timer"></span></div>';
  }

  // ---------- game screens ----------
  function worldCard(p, g, full) {
    const h = H(), w = R().world(p), pk = R().pack(p, g), t = h.worldOf(w), th = PD.themeFor(p.crit);
    return '<div class="card world" style="background:' + ART.WORLD_TINT[w] + '"><div class="row" style="flex-wrap:nowrap;gap:10px;align-items:flex-start">' + h.scene(t.scene, 76) +
      '<div style="min-width:0"><span class="kicker">' + ART.crit(w, 13) + ' ' + h.esc(t.name) + '</span><b style="display:block;font-size:17px;line-height:1.3">' + h.esc(pk.title) + '</b>' +
      (full ? '<p style="margin:4px 0 0;font-size:14px">' + h.esc(pk.story) + '</p>' : '') + '</div></div>' +
      (full && th ? '<div class="row" style="margin-top:8px;gap:4px"><span class="chip">ข้อจำกัด: ' + h.esc(h.worldOf(th.constraint).constraint) + '</span><span class="chip">เหตุการณ์: ' + h.esc(h.worldOf(th.event).event) + '</span></div>' : '') +
      (full ? '<p style="margin:8px 0 0;font-size:14px">ในฐานะ <b>' + h.esc(p.role) + '</b> คุณจะจัดการงานนี้อย่างไร</p>' : '') + '</div>';
  }
  // Header from the PlayerWSJF board: step + dark timer, italic title, and the 4 phase tabs of every game.
  const TABS = [['task', 'ภารกิจ'], ['rank', 'จัดอันดับ'], ['open', 'คำถาม'], ['reveal', 'เฉลย']];
  function head(g, step) {
    const kind = R().step().kind, at = TABS.findIndex(([k]) => k === kind), dur = (k) => (PD.STEPS.find((s) => s.id === g + '.' + k) || {}).dur;
    return '<div class="ghead"><span class="kicker">เกม ' + GAME_NO[g] + '/4 · ' + step + '</span><span class="gtime num" data-live="timer"></span></div><h1 class="ptitle">' + PD.TECH[g].title + '</h1>' +
      '<div class="ptabs">' + TABS.map(([k, th], i) => '<span class="' + (i === at ? 'cur' : i < at ? 'done' : '') + '">' + th + (k !== 'reveal' && dur(k) ? ' ' + dur(k) + ' วิ' : '') + '</span>').join('') + '</div>';
  }
  function draft(g, p) {
    const u = H().ui, gs = p.games[g];
    if (!u.placed[g]) u.placed[g] = gs && gs.placed ? JSON.parse(JSON.stringify(gs.placed)) : {};
    return u.placed[g];
  }
  function cardTags(g, c) {
    const I = (k) => ART.icon(k, 12), lvl = ['น้อย', 'ปานกลาง', 'มาก'], lh = ['ต่ำ', 'กลาง', 'สูง'];
    if (g === 'evc') return '<span class="tag v">' + I('star') + 'ได้' + PD.LV[c.tags.benefit] + '</span><span class="tag v">' + I('warn') + 'ไม่มีแล้วเสีย' + PD.LV[c.tags.penalty] + '</span><span class="tag r">' + I('purse') + 'ใช้ทรัพยากร' + lvl[c.tags.cost] + '</span><span class="tag r">' + I('shield') + 'เสี่ยง' + lvl[c.tags.risk] + '</span>';
    if (g === 'wsjf') return '<span class="tag r">' + I('warn') + 'รอแล้วเสียหาย' + lh[c.v - 1] + '</span><span class="tag y">' + I('clock') + 'ด่วน' + lh[c.u - 1] + '</span><span class="tag ' + (c.size === 1 ? 'v' : 'r') + '">' + I('box') + 'งาน' + PD.SIZE3[c.size] + '</span>';
    return '<span class="ds">' + H().esc(c.desc || '') + '</span>';
  }
  // Compact 2-column card from the board: picture, number, name, small tags. Tap selects; drag the picture onto a lane.
  function ccard(g, c, i, w, placedAt) {
    const h = H(), sel = h.ui.sel === c.id;
    return '<button class="ccard' + (sel ? ' on' : '') + (placedAt ? ' placed' : '') + '" data-card="' + c.id + '" data-act="sel" data-arg="' + c.id + '" aria-pressed="' + sel + '">' +
      '<span class="ch"><span class="cpic" data-drag="' + c.id + '">' + ART.cardPic(c, 44, w) + '</span><span class="cno num">' + (i + 1) + '</span><b>' + h.esc(c.name) + '</b></span>' +
      '<span class="ctags">' + cardTags(g, c) + '</span>' + (placedAt ? '<span class="cat">' + placedAt + '</span>' : '') + '</button>';
  }
  const tray = (g, pk, w, at) => '<div class="tray">' + pk.cards.map((c, i) => ccard(g, c, i, w, at(c))).join('') + '</div>';
  // Lane from the board: label, colour bar, then what sits in it. The whole lane is a drop target.
  const lane = (act, arg, en, th, ink, inner, ctrl) => '<div class="lane" data-drop="' + act + ':' + arg + '"><button class="lhd" data-act="' + act + '" data-arg="' + arg + '" aria-label="วางที่ ' + en + '"><span class="ll"><b>' + en + '</b><small>' + th + '</small></span><span class="lbar" style="background:' + ink + '"></span></button><div class="lin">' + inner + '</div>' + (ctrl || '') + '</div>';
  const chipCard = (c, w, i) => '<button class="lchip" data-act="unplace" data-arg="' + c.id + '" aria-label="เอา ' + H().esc(c.name) + ' ออก">' + ART.cardPic(c, 40, w) + '<span>' + (i + 1) + ' ' + H().esc(c.name) + '</span></button>';
  const laneHint = (pk) => { const s = H().ui.sel, i = pk.cards.findIndex((c) => c.id === s); return '<span class="lhint">' + (i >= 0 ? 'แตะเพื่อวางการ์ด ' + (i + 1) : 'แตะการ์ดก่อน แล้วแตะช่องนี้') + '</span>'; };
  // Kano satisfaction scale, left to right, with a face for each level.
  const LV5 = [['dislike', 'ไม่ชอบ', '#d42a24', 'M8 16.6 q4 -4 8 0'], ['live', 'พอทนได้', '#e0661b', 'M8 16 q4 -1.8 8 0'], ['neutral', 'เฉย ๆ', '#6f8085', 'M8 15.6 h8'], ['expect', 'ควรมีอยู่แล้ว', '#0f7588', 'M8 14.6 q4 2 8 0'], ['like', 'ชอบ', '#0a8048', 'M7.6 13.6 q4.4 5 8.8 0']];
  const bigFace = (i, s) => '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="' + LV5[i][2] + '"/><circle cx="8.5" cy="10" r="1.5" fill="#fff"/><circle cx="15.5" cy="10" r="1.5" fill="#fff"/><path d="' + LV5[i][3] + '" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/></svg>';
  const lvOf = (a) => LV5.findIndex((x) => x[0] === a);
  function kanoScale(id, side, val, label) {
    const i = val == null ? -1 : lvOf(val);
    return '<div class="kscale' + (i < 0 ? ' unset' : '') + '"><div class="kq"><b>' + label + '</b><span class="kv" style="color:' + (i < 0 ? 'var(--muted)' : LV5[i][2]) + '">' + (i < 0 ? 'ยังไม่เลือก' : LV5[i][1]) + '</span></div>' +
      '<input type="range" min="0" max="4" step="1" value="' + (i < 0 ? 2 : i) + '" data-change="kanoSet" data-arg="' + id + ':' + side + '" aria-label="' + label + '" style="--kc:' + (i < 0 ? '#b9c6ca' : LV5[i][2]) + '">' +
      '<div class="kfaces">' + LV5.map((x, k) => '<button class="kf' + (k === i ? ' on' : '') + '" data-act="kanoSet" data-arg="' + id + ':' + side + ':' + k + '" aria-label="' + x[1] + '" aria-pressed="' + (k === i) + '">' + bigFace(k, 30) + '<small>' + x[1] + '</small></button>').join('') + '</div></div>';
  }
  const EVC_INK = { B: '#0a8048', O: '#e0a300', D: '#7d8d92' };
  function taskView(g, p) {
    const h = H(), pk = R().pack(p, g), w = R().world(p), d = draft(g, p), done = p.games[g] && p.games[g].placed;
    let ui = '', n = 0;
    if (g === 'moscow') {
      ui = '<p class="muted hint">แตะการ์ด แล้วแตะชั้นที่ใช่ หรือลากรูปไปวาง</p>' + tray(g, pk, w, (c) => d[c.id] && SHELF[d[c.id]].en) +
        '<div class="grid2">' + PD.TECH.moscow.shelves.map(([k, en, th]) => {
          const items = pk.cards.filter((c) => d[c.id] === k);
          return '<div class="bucket" data-drop="drop:' + k + '"' + (k === 'M' ? ' style="box-shadow:0 0 0 2.5px var(--p2)"' : '') + '><button class="hd" data-act="drop" data-arg="' + k + '" aria-label="วางบนชั้น ' + en + '"><span class="letter">' + k + '</span><span class="bicon">' + ART.icon(ART.BUCKET[k], 18) + '</span><span><b style="display:block;font-size:14px">' + en + '</b><span class="muted" style="font-size:12px;font-weight:500">' + items.length + ' ใบ' + (k === 'M' ? ' · รับ ' + pk.gate + ' ใบ' : '') + '</span></span></button>' +
            '<span class="muted bdesc">' + th + '</span>' + items.map((c) => chipCard(c, w, pk.cards.indexOf(c))).join('') + '</div>';
        }).join('') + '</div>';
      n = pk.cards.filter((c) => d[c.id] !== undefined).length;
    } else if (g === 'kano') {
      ui = '<p class="muted hint">อ่านคำพูดของผู้ใช้ แล้วเลื่อนระดับความพึงพอใจ 2 แถบ ระบบบอกหมวด Kano ให้เอง</p>' +
        pk.cards.map((c, i) => { const v = d[c.id] || [null, null], cls = v[0] && v[1] ? PD.kanoClass(v) : null;
          return '<div class="iv card"><div class="row" style="flex-wrap:nowrap;gap:10px">' + ART.cardPic(c, 64, w) + '<div style="min-width:0"><span class="num muted" style="font-size:12px">ผู้ใช้คนที่ ' + (i + 1) + '/4</span><b style="display:block">' + h.esc(c.name) + '</b></div></div>' +
            '<div class="said y"><span class="sl">ถ้ามีฟีเจอร์นี้</span>"' + h.esc(c.say[0]) + '"</div>' + kanoScale(c.id, 0, v[0], 'ถ้ามี ผู้ใช้รู้สึก') +
            '<div class="said n"><span class="sl">ถ้าไม่มีฟีเจอร์นี้</span>"' + h.esc(c.say[1]) + '"</div>' + kanoScale(c.id, 1, v[1], 'ถ้าไม่มี ผู้ใช้รู้สึก') +
            '<div class="kres' + (cls ? '' : ' wait') + '">' + (cls ? 'หมวด Kano: <b>' + PD.KANO_TH[cls] + '</b> <span class="muted">' + (KTYPE[cls] ? KTYPE[cls].en : '') + '</span>' : 'เลื่อนให้ครบ 2 แถบเพื่อดูหมวด') + '</div></div>'; }).join('');
      n = pk.cards.filter((c) => d[c.id] && d[c.id][0] && d[c.id][1]).length;
    } else if (g === 'evc') {
      const bins = PD.EVC_BINS, th = { B: 'คุณค่ามากกว่าภาระ', O: 'คุณค่าพอ ๆ กับภาระ', D: 'ภาระมากกว่าคุณค่า' };
      ui = '<p class="muted hint">ทุกใบต้องมีช่อง: ดูสิ่งที่ได้ (เขียว) เทียบกับสิ่งที่ต้องจ่าย (แดง)</p>' + tray(g, pk, w, (c) => d[c.id] && bins.find((b) => b[0] === d[c.id])[1]) +
        '<div class="lanes">' + bins.map(([k, en]) => { const items = pk.cards.filter((c) => d[c.id] === k); return lane('evcPut', k, en, th[k], EVC_INK[k], items.map((c) => chipCard(c, w, pk.cards.indexOf(c))).join('') || laneHint(pk)); }).join('') + '</div>';
      n = pk.cards.filter((c) => d[c.id] !== undefined).length;
    } else {
      const TH = ['ทำทันที', 'ถัดไป', 'เร็ว ๆ นี้', 'ไว้ทีหลัง'], INK = ['#d42a24', '#f47a20', '#0f7588', '#4a5c62'];
      ui = '<p class="muted hint">งานที่รอแล้วเสียหายมากและทำได้ไว ควรได้ทำก่อน · แตะการ์ดแล้วแตะช่อง</p>' + tray(g, pk, w, (c) => d[c.id] !== undefined && PD.TECH.wsjf.slots[d[c.id]]) +
        '<div class="lanes">' + PD.TECH.wsjf.slots.map((s, k) => { const c = pk.cards.find((x) => d[x.id] === k);
          return lane('slot', k, s, TH[k], INK[k], c ? '<span class="lone">' + ART.cardPic(c, 40, w) + '<b>' + h.esc(c.name) + '</b></span>' : laneHint(pk),
            c ? '<span class="arr">' + arrows('slotMove', k, k > 0, k < 3) + '<button class="mini" aria-label="เอาออก" data-act="unplace" data-arg="' + c.id + '">' + CROSSI + '</button></span>' : ''); }).join('') + '</div>';
      n = pk.cards.filter((c) => d[c.id] !== undefined).length;
    }
    return head(g, 'ภารกิจหลัก') + worldCard(p, g) + ui +
      '<div class="sbar"><span class="muted">' + (g === 'kano' ? 'เลือกแล้ว' : 'วางแล้ว') + '<b class="num">' + n + '/4</b></span><button class="primary" data-act="sendTask" data-arg="' + g + '">' + (done ? 'ส่งใหม่ (แก้ได้จนหมดเวลา)' : 'ส่งแล้วไปจัดอันดับ') + '</button></div>' +
      (done ? '<div class="toast good">ส่งแล้ว ต่อไปจัดอันดับตามเกณฑ์ของคุณ</div>' : '');
  }
  function scenarioView(g, p) {
    const h = H(), pk = R().pack(p, g), w = R().world(p), T = PD.KANO_TUTORIAL, cls = PD.kanoClass(T.iv);
    return head(g, 'สถานการณ์') + worldCard(p, g, true) +
      (g === 'kano' ? '<div class="card tut"><span class="kicker">ตัวอย่างก่อนเล่น · ไม่คิดคะแนน</span><b style="display:block">' + h.esc(T.n) + '</b>' +
        '<div class="row" style="gap:12px;margin-top:6px;flex-wrap:nowrap"><span class="kex">' + bigFace(lvOf(T.iv[0]), 40) + '<small>ถ้ามี: ' + LV5[lvOf(T.iv[0])][1] + '</small></span><span class="kex">' + bigFace(lvOf(T.iv[1]), 40) + '<small>ถ้าไม่มี: ' + LV5[lvOf(T.iv[1])][1] + '</small></span>' +
        '<span class="kex" style="flex:1"><b style="font-size:20px">= ' + PD.KANO_TH[cls] + '</b><small>' + KTYPE[cls].en + '</small></span></div></div>' : '') +
      '<div class="tray">' + pk.cards.map((c, i) => '<div class="ccard"><span class="ch"><span class="cpic">' + ART.cardPic(c, 44, w) + '</span><span class="cno num">' + (i + 1) + '</span><b>' + h.esc(c.name) + '</b></span><span class="ctags">' + cardTags(g, c) + '</span></div>').join('') + '</div>';
  }
  // Ranking: tap to pick 3, then Move Up / Move Down. No drag needed on any phone.
  // Original compact rows (thumbnail 56, clue symbols, Priority tag) + the new Move Up / Move Down for picked cards.
  function rankView(g, p) {
    const h = H(), pk = R().pack(p, g), w = R().world(p), u = h.ui, r = u.rank[g] || (u.rank[g] = (p.games[g] && p.games[g].ranking) ? p.games[g].ranking.slice() : []);
    const done = p.games[g] && p.games[g].ranking, rows = r.map((id) => pk.cards.find((c) => c.id === id)).concat(pk.cards.filter((c) => !r.includes(c.id)));
    if (!p.crit) return head(g, 'จัดอันดับ') + '<div class="card">คุณยังไม่ได้เลือกเกณฑ์ จึงจัดอันดับรอบนี้ไม่ได้ (ได้ 0 จาก 8)</div>';
    return head(g, 'จัดอันดับตามเกณฑ์ของคุณ') + '<p class="muted" style="margin:0;font-size:14px">เลือก 3 จาก 4 การ์ดที่ตรงกับเกณฑ์ของคุณที่สุด เรียงอันดับ 1 ถึง 3 ส่วนนี้คิด 8 จาก 10 คะแนน</p>' +
      '<div class="card night" style="background:var(--ink)"><div style="font-size:12px;color:var(--nmuted)">เกณฑ์ของคุณในฐานะ ' + h.esc(p.role) + '</div><div style="margin-top:4px">' + h.critChips(p.crit) + '</div></div>' +
      rows.map((c) => { const i = r.indexOf(c.id), on = i >= 0;
        return '<div class="rrow"><button class="cardbtn' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="rankPick" data-arg="' + c.id + '"' + (!on && r.length >= 3 ? ' disabled' : '') + '><span class="no" style="border-radius:50%;background:' + (on ? 'var(--p2)' : 'var(--line)') + '">' + (on ? i + 1 : '') + '</span>' + ART.cardPic(c, 56, w) +
          '<span style="flex:1;display:flex;flex-direction:column;gap:4px;min-width:0"><span>' + h.esc(c.name) + '</span>' + ART.clues(c) + '</span>' + (on ? '<span class="tag y">Priority ' + (i + 1) + '</span>' : '') + '</button>' +
          (on ? '<span class="arr">' + arrows('rankMove', i, i > 0, i < r.length - 1) + '</span>' : '') + '</div>'; }).join('') +
      '<p class="muted" style="margin:0;font-size:12.5px">สัญลักษณ์ใต้ชื่อการ์ดคือจุดเด่นของการ์ดนั้น ชื่อเกณฑ์จะเฉลยหลังส่ง</p>' +
      '<button class="primary" data-act="sendRank" data-arg="' + g + '"' + (r.length === 3 ? '' : ' disabled') + '>' + (r.length === 3 ? (done ? 'ส่งใหม่' : 'ยืนยันอันดับ') : 'เลือกอีก ' + (3 - r.length) + ' ใบ') + '</button>' +
      (done ? '<div class="toast good">ส่งแล้ว</div>' : '');
  }
  function openView(g, p) {
    const h = H(), gs = p.games[g], pk = R().pack(p, g);
    return head(g, 'คำถามปลายเปิด') + worldCard(p, g) +
      '<div class="card" style="font-weight:600;line-height:1.55">' + h.esc(q(pk, p)) + '</div>' +
      (gs && gs.answer ? '<div class="card"><b>คำตอบของคุณ</b><p style="margin:6px 0 0">' + h.esc(gs.answer) + '</p></div><div class="toast good">ส่งแล้ว คำตอบขึ้น Response Wall ไม่มีการให้คะแนนหรือจัดอันดับ</div>'
        : '<p class="muted" style="margin:0;font-size:13.5px">ไม่มีถูกผิด ไม่มีคะแนน และไม่ต้องแข่งกันส่ง ใช้เวลาคิดได้เต็มที่</p><label class="f">คำตอบของคุณ <span class="muted">(<span data-live="len" data-arg="ans:' + g + '"></span>/180)</span><textarea class="t" id="ans-' + g + '" data-bind="ans" data-arg="' + g + '" maxlength="180"></textarea></label><button class="primary" data-act="sendAns" data-arg="' + g + '">ส่งคำตอบ</button>');
  }
  function scoreBox(gs) {
    const tot = Math.round((gs.tech + gs.crit) * 10) / 10;
    return '<div class="score"><div style="text-align:center"><div class="big">' + tot + '</div><div style="font-size:12px;color:var(--nmuted)">คะแนนรอบนี้ /10</div></div><div style="flex:1;font-size:14px;display:flex;flex-direction:column;gap:4px">' +
      '<div class="row" style="justify-content:space-between"><span>ตรงเกณฑ์</span><b class="num">' + gs.crit + '/8</b></div><div class="track" style="background:var(--night3)"><i style="width:' + gs.crit / 8 * 100 + '%;background:var(--ngold)"></i></div>' +
      '<div class="row" style="justify-content:space-between"><span>เทคนิค</span><b class="num">' + gs.tech + '/2</b></div><div class="track" style="background:var(--night3)"><i style="width:' + gs.tech / 2 * 100 + '%;background:var(--np1)"></i></div></div></div>';
  }
  // One line per game, so the reveal is mostly pictures.
  const TIP = { moscow: 'MUST = ขาดแล้วงานหลักไม่สำเร็จ', kano: 'ดูคู่กันเสมอ: ตอนมี กับ ตอนไม่มี', evc: 'คุ้ม = คุณค่ามากกว่าภาระ ไม่ใช่ได้มากที่สุด', wsjf: 'รอแล้วเสียหายมาก + งานเล็ก = ทำก่อน' };
  const ansLabel = (g, k) => g === 'kano' ? PD.KANO_TH[k] || '-' : g === 'evc' ? ((PD.EVC_BINS.find((b) => b[0] === k) || [0, '-'])[1]) : KEYLABEL[g](k);
  function revealView(g, p) {
    const h = H(), pk = R().pack(p, g), w = R().world(p), gs = p.games[g] || { tech: 0, crit: 0 };
    const checks = PD.techniqueChecks(pk, gs.placed), byId = (id) => pk.cards.find((c) => c.id === id);
    const crit = gs.ranking && p.crit ? PD.criteriaScore(gs.ranking, pk.cards, p.crit) : null;
    const thumbs = (ids) => '<div class="rthumbs">' + ids.map((id, i) => '<span><i class="num">' + (i + 1) + '</i>' + ART.cardPic(byId(id), 64, w) + '<small>' + h.esc(byId(id).name) + '</small></span>').join('') + '</div>';
    return head(g, 'เฉลย') + scoreBox(gs) +
      '<div class="tip">' + TIP[g] + '</div>' +
      '<div class="rgrid">' + checks.map((x) => { const c = byId(x.id);
        return '<div class="rcard ' + (x.ok ? 'ok' : 'no') + '">' + ART.cardPic(c, 'full', w) + '<span class="rmark">' + mark(x.ok) + '</span>' +
          '<b>' + h.esc(c.name) + '</b><span class="rkey">' + ansLabel(g, x.key) + '</span>' + (x.ok ? '' : '<span class="rgot">คุณตอบ ' + (x.got === undefined ? '-' : ansLabel(g, x.got)) + '</span>') + ART.clues(c) + '</div>'; }).join('') + '</div>' +
      '<div class="card"><div class="row" style="justify-content:space-between"><b>จัดอันดับตามเกณฑ์</b><span class="num"><b>' + gs.crit + '</b>/8</span></div><div style="margin-top:6px">' + h.critChips(p.crit) + '</div>' +
        (crit ? '<div class="rrow2"><span class="muted">ดีที่สุด</span>' + thumbs(crit.order.slice(0, 3).map((o) => o.id)) + '</div><div class="rrow2"><span class="muted">ของคุณ</span>' + thumbs(gs.ranking) + '</div>' : '<p class="muted" style="margin:6px 0 0">ไม่ได้ส่งอันดับรอบนี้</p>') + '</div>';
  }

  // ---------- after the games ----------
  function summary(p) {
    return '<div class="score"><div style="text-align:center"><div class="big">' + R().total(p) + '</div><div style="font-size:12px;color:var(--nmuted)">จาก 40</div></div><div style="flex:1;font-size:14px">' +
      PD.GAME_IDS.map((g) => { const x = p.games[g] || { tech: 0, crit: 0 }; return '<div class="row" style="justify-content:space-between"><span>' + PD.TECH[g].title.split(' · ')[0] + '</span><span class="num">' + x.crit + ' + ' + x.tech + '</span></div>'; }).join('') + '</div></div>' +
      '<p class="muted" style="margin:0;font-size:13px">ตัวเลขคือ Criteria Alignment + Technique Mastery คะแนนนี้ไม่เปลี่ยนจาก Gold หรือผลแข่ง</p>';
  }
  function statusCard(p) {
    if (p.status === 'racer') return '<div class="card" style="background:var(--ink);color:#fff"><b style="font-size:20px">คุณติด Top 10</b><p style="margin:4px 0 0">อันดับ ' + p.rank + ' · เลนที่ ' + p.lane + ' · ใช้ Racer Shop และ Racer Auction</p></div>';
    if (p.status) return '<div class="card"><b>อันดับ ' + p.rank + ' · Non-Racer</b><p class="muted" style="margin:4px 0 0">ซื้อได้ทั้งไอเทมช่วยและป่วนในร้านเดียว ไม่ต้องเลือกฝ่าย</p></div>';
    return '';
  }
  const walletCard = (p) => '<div class="card row wallet" style="justify-content:space-between"><b>Gold ของคุณ</b><span class="num">' + p.gold + ' G</span></div>';
  function inventory(p) {
    const its = Object.keys(p.items).map((k) => PD.ITEMS[k].name + ' ×' + p.items[k]), us = p.ults.map((u) => PD.ULTS[u].name);
    return '<div class="card"><b>ของที่มี</b><p style="margin:4px 0 0;font-size:14px">' + (its.concat(us).join(' · ') || 'ยังไม่มี') + '</p></div>';
  }
  function shopView(p, st) {
    const h = H(), sh = R().shopOf(p);
    if (!sh) return '<div class="card">ร้านเปิดสำหรับผู้เล่นที่ผ่านช่วงจัดอันดับ Top 10</div>';
    const items = Object.entries(PD.ITEMS).filter(([, v]) => v.shop === sh), open = st.kind === 'shopOpen';
    return '<p class="kicker">' + (sh === 'racer' ? 'RACER SHOP · เฉพาะ Top 10' : 'NON-RACER SHOP · ช่วยและป่วนในร้านเดียว') + ' · ' + (open ? 'ปิดใน <span class="num" data-live="timer"></span>' : st.kind === 'shopBrief' ? 'เปิดใน <span class="num" data-live="timer"></span>' : 'ปิดแล้ว') + '</p><h1 class="ptitle">' + (open ? 'ร้านเปิดแล้ว ใครกดก่อนได้ก่อน' : 'ร้านค้าของคุณ') + '</h1>' +
      walletCard(p) + '<p class="muted" style="margin:0;font-size:13.5px">ร้านใช้ได้อีก <b class="num">' + (PD.CFG.shopCap - (p.shopSpent || 0)) + ' G</b> จาก ' + PD.CFG.shopCap + ' G · ที่เหลือเก็บไว้ประมูล</p>' +
      items.map(([k, it]) => '<div class="card row" style="flex-wrap:nowrap;align-items:flex-start;gap:12px"><span class="thumb tile" style="background:' + ART.tint(k) + '">' + ART.img(k, 76) + '<b class="cnt num" data-live="stock" data-arg="' + k + '"></b></span><div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between"><b>' + it.name + '</b><span class="num">' + it.price + ' G</span></div>' +
        '<span class="tag ' + (it.type === 'support' || it.type === 'boost' ? 'v' : 'r') + '">' + PD.ITEM_TYPE_TH[it.type] + '</span><div class="muted" style="font-size:13px">' + it.desc + '</div>' +
        '<div class="row" style="justify-content:space-between;margin-top:6px;font-size:13px"><span>คงเหลือ <b class="num" data-live="stock" data-arg="' + k + '"></b> · ซื้อได้ ' + it.max + ' ชิ้น' + (p.items[k] ? ' · มี ' + p.items[k] : '') + '</span>' +
        (open ? '<button class="dark" data-act="buy" data-arg="' + k + '"' + (p.gold < it.price || (p.shopSpent || 0) + it.price > PD.CFG.shopCap || (p.items[k] || 0) >= it.max ? ' disabled' : '') + '>ซื้อ</button>' : '') + '</div></div></div>').join('') + inventory(p);
  }
  function lotView(p) {
    const h = H(), lot = R().s.lot, u = h.ui;
    if (!lot) return '';
    const U = PD.ULTS[lot.lot], mine = R().canBid(p, lot), wins = p.ults.length;
    const headTxt = '<p class="kicker">' + (lot.phase === 1 ? 'RACER AUCTION · เฉพาะ Top 10' : 'SUPPORTER AUCTION · ผู้เล่นนอก Top 10') + ' · เหลือ <span class="num" data-live="timer"></span></p><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="thumb ult" style="background:' + ART.tint(lot.lot) + '">' + ART.img(lot.lot, 104) + '</span><div><h1 class="ptitle">' + U.name + '</h1><p style="margin:0">' + U.desc + '</p></div></div>';
    const top = '<div class="card" style="background:var(--ink);color:#fff"><div class="row" style="justify-content:space-between;font-size:13px;color:var(--nmuted)"><span>ราคาสูงสุด</span><span>' + (lot.leader === p.id ? '<b style="color:var(--nbuff)">คุณนำ</b>' : 'ผู้นำ') + '</span></div><div class="row" style="justify-content:space-between"><span class="num" style="font-size:44px">' + (lot.top || '-') + '</span><b>' + (lot.leader ? h.esc(h.nick(lot.leader)) : 'ยังไม่มี') + '</b></div>' + (lot.closed ? '<div class="sold">SOLD</div>' : '') + '</div>';
    if (!mine) return headTxt + top + '<div class="card">' + (lot.closed ? 'ปิดประมูลแล้ว' : 'รายการนี้สำหรับอีกกลุ่ม ดูบนจอโปรเจกเตอร์') + '</div>';
    const min = lot.top ? lot.top + PD.CFG.auction.inc : PD.CFG.auction.start, offer = lot.top ? lot.top + u.bidAdd : PD.CFG.auction.start, lead = lot.leader === p.id;
    return headTxt + top + '<div class="grid3"><div class="card"><span class="muted" style="font-size:12px">Gold</span><br><b class="num">' + p.gold + '</b></div><div class="card"><span class="muted" style="font-size:12px">ชนะแล้ว</span><br><b class="num">' + wins + '</b></div><div class="card"><span class="muted" style="font-size:12px">ขั้นต่ำ</span><br><b class="num">' + min + '</b></div></div>' +
      (lot.top ? '<div class="grid3">' + [2, 5, 10].map((n) => '<button class="' + (u.bidAdd === n ? 'on' : '') + '" aria-pressed="' + (u.bidAdd === n) + '" data-act="bidAdd" data-arg="' + n + '">+' + n + '</button>').join('') + '</div>' : '') +
      '<button class="primary" data-act="bid" data-arg="' + offer + '"' + (lead || offer > p.gold ? ' disabled' : '') + '>' + (lead ? 'คุณนำอยู่ รอดูว่าใครแซง' : offer > p.gold ? 'Gold ไม่พอ' : 'เสนอ ' + offer + ' Gold') + '</button>' +
      '<p class="muted" style="margin:0;font-size:12.5px;text-align:center">จ่ายเมื่อชนะเท่านั้น · ชนะได้หลายรายการถ้า Gold พอ · เสนอใน 5 วินาทีสุดท้าย เวลาต่อ +5</p>';
  }
  // 10 horse cards: number, avatar, nickname, rank, progress, status. Tap one to target it.
  function horseCards(race, sel) {
    const h = H(), ids = Object.keys(race.runners).sort((a, b) => race.runners[b].dist - race.runners[a].dist), L = PD.CFG.race.length, t = R().s.t;
    return '<div class="horses">' + Object.keys(race.runners).sort((a, b) => R().player(a).lane - R().player(b).lane).map((id) => { const r = race.runners[id], q2 = R().player(id), rank = ids.indexOf(id) + 1;
      const st = r.immuneUntil > t ? 'กันทุกอย่าง' : r.effects.some((e) => e.kind === 'debuff') ? 'โดนป่วน' : r.effects.some((e) => e.kind === 'buff' && e.until < PD.FOREVER) ? 'เร่งอยู่' : r.shields ? 'มีโล่' : r.finishAt ? 'เข้าเส้นชัย' : 'วิ่งอยู่';
      return '<button class="horse' + (sel === id ? ' on' : '') + '" aria-pressed="' + (sel === id) + '" data-act="target" data-arg="' + id + '"><span class="hn num" style="background:' + h.GATES[(q2.lane - 1) % 10][0] + ';color:' + h.GATES[(q2.lane - 1) % 10][1] + '">' + q2.lane + '</span>' + h.avatar(q2.avatar, q2.lane, 40) +
        '<span class="hi"><b>' + h.esc(q2.nick) + '</b><span class="muted">อันดับ ' + rank + ' · ' + st + '</span><span class="track"><i style="width:' + r.dist / L * 100 + '%"></i></span></span></button>'; }).join('') + '</div>';
  }
  function raceView(p, st) {
    const h = H(), race = R().s.race, u = h.ui, t = R().s.t;
    if (!race) return '';
    if (st.kind === 'raceResult') return '<h1 class="ptitle">ผลการแข่ง</h1><p class="muted" style="margin:0">ดูแท่นรางวัลบนจอโปรเจกเตอร์</p>' + race.result.map((x) => '<div class="row card" style="justify-content:space-between"><span><b class="num">' + x.place + '</b> ' + h.esc(h.nick(x.id)) + '</span><span class="num muted">' + x.dist + ' ม. · กด ' + x.taps + '</span></div>').join('');
    const run = st.kind === 'raceRun', ids = Object.keys(race.runners).sort((a, b) => race.runners[b].dist - race.runners[a].dist);
    const left = (k) => (p.items[k] || 0) - (p.used[k] || 0), chaosLock = run && race.endsAt - t <= PD.CFG.shuffleLockSec * 1000;
    const ult = (x, locked) => '<button class="ultb" data-act="useSelf" data-arg="ult:' + x + '"' + (!run || p.ultUsed[x] || locked ? ' disabled' : '') + '>' + ART.img(x, 52, ';border-radius:var(--r-s);background:' + ART.tint(x)) +
      '<span><b>' + PD.ULTS[x].name + '</b><small>' + (p.ultUsed[x] ? 'ใช้แล้ว · เหลือ 0' : locked ? 'ล็อก 10 วินาทีสุดท้าย' : 'พร้อมใช้ · เหลือ 1 ครั้ง') + '</small><small>' + PD.ULTS[x].desc + '</small></span></button>';
    if (p.status === 'racer') {
      // Layout of the PlayerRun board: gate + rank + timer, field track, attack banner, buff chips, round RUN, items at the bottom.
      const me = race.runners[p.id], L = PD.CFG.race.length, rank = ids.indexOf(p.id) + 1, gate = h.GATES[(p.lane - 1) % 10];
      const artOf = (n) => n === 'CHEER' ? 'cheer_boost' : n === 'BANANA' ? 'banana_peel' : Object.keys(PD.ITEMS).find((k) => PD.ITEMS[k].name === n) || Object.keys(PD.ULTS).find((k) => PD.ULTS[k].name === n);
      const forever = (e) => e.until >= PD.FOREVER;
      const live = me.effects.filter((e) => forever(e) || e.until > t), deb = live.filter((e) => e.kind === 'debuff'), buffs = live.filter((e) => e.kind === 'buff');
      const groups = {}; for (const e of buffs) { const k = e.name; groups[k] = groups[k] || { n: 0, pct: 0, timed: !forever(e) }; groups[k].n++; groups[k].pct += e.pct; }
      const sum = Math.min(PD.CFG.race.buffCap, buffs.filter((e) => !e.ult).reduce((s, e) => s + e.pct, 0)) + buffs.filter((e) => e.ult).reduce((s, e) => s + e.pct, 0);
      const rate = (me.tapTimes || []).filter((x) => x > t - 1000).length, self = Object.keys(p.items).filter((k) => PD.ITEMS[k].use === 'self'), pass = Object.keys(p.items).filter((k) => PD.ITEMS[k].use === 'passive');
      const tile = (k, n, sub) => '<span class="itile">' + ART.img(k, 44, ';border-radius:8px;background:' + ART.tint(k)) + '<span><b>' + n + '</b><small>' + sub + '</small></span></span>';
      return '<div class="rtop"><span class="gate num" style="background:' + gate[0] + ';color:' + gate[1] + '">' + p.lane + '</span><span class="rwho"><b>' + h.esc(p.nick) + '</b><small>อันดับตอนนี้ <b class="num">' + rank + '</b> / 10</small></span><span class="rtime num" data-live="timer"></span></div>' +
        '<div class="field" aria-label="ระยะทาง ' + Math.round(me.dist) + ' จาก ' + L + ' เมตร"><i style="width:' + me.dist / L * 100 + '%"></i>' +
          ids.filter((id) => id !== p.id).map((id) => '<span class="dot" style="left:' + race.runners[id].dist / L * 100 + '%;background:' + h.GATES[(R().player(id).lane - 1) % 10][0] + '"></span>').join('') +
          '<span class="me num" style="left:' + me.dist / L * 100 + '%;background:' + gate[0] + ';color:' + gate[1] + '">' + p.lane + '</span><span class="flag"></span></div>' +
        deb.map((e) => '<div class="hit">' + (artOf(e.name) ? ART.img(artOf(e.name), 44, ';border-radius:8px;background:#fff') : '') + '<span><b>โดน ' + h.esc(e.name) + ' · ช้าลง ' + e.pct + '%</b><small>จาก ' + h.esc(h.nick(e.src) || 'ฝ่ายป่วน') + ' · อีก ' + Math.ceil((e.until - t) / 1000) + ' วินาทีหาย</small></span><b class="num">-' + e.pct + '%</b></div>').join('') +
        '<div class="bchips">' + Object.entries(groups).map(([n, x]) => '<span class="bc' + (x.timed ? ' t' : '') + '">' + h.esc(n) + (x.n > 1 ? ' ×' + x.n : '') + ' +' + Math.round(x.pct * 10) / 10 + '%</span>').join('') +
          (me.immuneUntil > t ? '<span class="bc t">กันทุกอย่าง ' + Math.ceil((me.immuneUntil - t) / 1000) + 's</span>' : '') + (me.shields ? '<span class="bc t">โล่ ×' + me.shields + '</span>' : '') +
          '<span class="bc n">เร็วขึ้นรวม +' + Math.round(sum * 10) / 10 + '% (เพดาน +' + PD.CFG.race.buffCap + '%)</span></div>' +
        '<div class="runwrap">' + (run ? '<button class="runc" data-tap="1" aria-label="RUN กดเพื่อวิ่ง"><span>RUN</span><small>แตะรัว ๆ ให้ม้าวิ่ง</small></button>' : '<div class="card">กด RUN รัว ๆ เมื่อเริ่มแข่ง</div>') +
          '<div class="rnums"><span><b class="num">' + me.taps + '</b><small>ครั้งที่กด</small></span><span><b class="num">' + rate + '<em>/' + PD.CFG.race.tapCap + '</em></b><small>ครั้ง/วินาที</small></span><span><b class="num">' + Math.round(me.dist) + '<em> ม.</em></b><small>ระยะ</small></span></div></div>' +
        '<div class="mybag"><b class="muted">ไอเทมของคุณ</b><div class="grid2">' +
          pass.map((k) => tile(k, PD.ITEMS[k].name + (p.items[k] > 1 ? ' ×' + p.items[k] : ''), 'ทำงานเองทั้งการแข่ง')).join('') +
          self.map((k) => '<button class="itile use" data-act="useSelf" data-arg="' + k + '"' + (!run || left(k) <= 0 ? ' disabled' : '') + '>' + ART.img(k, 44, ';border-radius:8px;background:' + ART.tint(k)) + '<span><b>' + PD.ITEMS[k].name + ' ×' + left(k) + '</b><small>' + (left(k) > 0 ? 'แตะเพื่อใช้' : 'ใช้แล้ว') + '</small></span></button>').join('') +
          (pass.length + self.length ? '' : '<span class="muted" style="font-size:13px">ไม่มีไอเทม</span>') + '</div>' + p.ults.map((x) => ult(x, x === 'shuffle' && chaosLock)).join('') + '</div>';
    }
    const sup = [], dis = [];
    if (!p.freeUsed) { sup.push(['free:support', 'CHEER ฟรี', '+0.5% นาน 6 วินาที']); dis.push(['free:sabotage', 'BANANA ฟรี', '-0.5% นาน 5 วินาที']); }
    for (const k of Object.keys(p.items)) { const it = PD.ITEMS[k]; if (it.use === 'target' && left(k) > 0) (it.type === 'support' ? sup : dis).push([k, it.name + ' ×' + left(k), it.desc]); }
    for (const x of p.ults) if (!p.ultUsed[x] && PD.ULTS[x].target) sup.push(['ult:' + x, PD.ULTS[x].name, PD.ULTS[x].desc]);
    const tgt = u.raceTarget && race.runners[u.raceTarget], mode = u.raceMode, list = mode === 'sabotage' ? dis : sup;
    return '<p class="kicker">Non-Racer · ช่วยหรือป่วนก็ได้ · เหลือ <span class="num" data-live="timer"></span></p><h1 class="ptitle">' + (tgt ? 'เลน ' + R().player(u.raceTarget).lane + ' ' + h.esc(h.nick(u.raceTarget)) : 'แตะการ์ดม้าเป้าหมาย') + '</h1>' +
      (tgt ? '<div class="grid2"><button class="sup' + (mode === 'support' ? ' on' : '') + '" data-act="raceMode" data-arg="support"' + (sup.length ? '' : ' disabled') + '>SUPPORT<small>' + sup.length + ' อย่าง</small></button><button class="dis' + (mode === 'sabotage' ? ' on' : '') + '" data-act="raceMode" data-arg="sabotage"' + (dis.length ? '' : ' disabled') + '>DISRUPT<small>' + dis.length + ' อย่าง</small></button></div>' +
        (mode ? '<div class="uselist">' + list.map(([k, n, d]) => '<button data-act="useOn" data-arg="' + k + '"' + (run ? '' : ' disabled') + '><b>' + n + '</b><small>' + d + '</small></button>').join('') + '</div>' : '') : '') +
      horseCards(race, u.raceTarget) + (p.ults.includes('shuffle') ? ult('shuffle', chaosLock) : '');
  }
  V.player = () => {
    const h = H(), st = R().step(), p = h.player(), u = h.ui;
    let body;
    if (!p) body = joinView();
    else if (!u.avDone && !p.avatar && !R().past('moscow')) body = avatarView(p);
    else if (!p.crit && !R().past('moscow')) body = critView(p);
    else if (PD.GAME_IDS.includes(st.phase)) {
      const g = st.phase;
      body = st.kind === 'scenario' ? scenarioView(g, p) : st.kind === 'task' ? taskView(g, p) : st.kind === 'rank' ? rankView(g, p) : st.kind === 'open' ? openView(g, p) : revealView(g, p);
    } else if (st.kind === 'wall') body = '<p class="kicker">Response Wall + Score Reveal</p><h1 class="ptitle">คะแนนรวม 4 เกม</h1>' + summary(p) + '<div class="toast info">คำตอบปลายเปิดของทุกคนกำลังขึ้นจอโปรเจกเตอร์ ไม่มีการจัดอันดับคำตอบ</div>';
    else if (st.kind === 'top10') body = '<p class="derby">YOUR PRIORITY. YOUR STRATEGY. NOW THE DERBY BEGINS.</p><div class="score"><div class="big">' + R().total(p) + '</div><div>อันดับ ' + p.rank + ' จาก ' + (R().s.playerCount || R().list().length) + '</div></div>' + statusCard(p) + walletCard(p);
    else if (st.phase === 'shop') body = shopView(p, st);
    else if (st.kind === 'auctionBrief' || st.kind === 'auctionMid') body = '<h1 class="ptitle">' + (st.kind === 'auctionMid' ? 'ต่อไป Supporter Auction' : 'ประมูล 2 เฟส') + '</h1><div class="card"><b>1 · Racer Auction</b><br>' + PD.LOTS[1].map((x) => PD.ULTS[x].name).join(', ') + ' · เฉพาะ Top 10</div><div class="card"><b>2 · Supporter Auction</b><br>' + PD.LOTS[2].map((x) => PD.ULTS[x].name).join(', ') + ' · ผู้เล่นนอก Top 10</div><p class="muted" style="margin:0">ชนะได้หลายรายการถ้า Gold พอ จ่ายเมื่อชนะเท่านั้น</p>' + walletCard(p);
    else if (st.kind === 'lot') body = lotView(p);
    else if (st.kind === 'auctionWrap') body = '<h1 class="ptitle">ผลประมูล</h1>' + R().s.sold.map((x) => '<div class="card row" style="justify-content:space-between"><b>' + PD.ULTS[x.lot].name + '</b><span>' + (x.id ? h.esc(h.nick(x.id)) + ' · ' + x.price + ' G' : 'ไม่มีผู้ประมูล') + '</span></div>').join('') + walletCard(p);
    else if (st.kind === 'raceBrief') body = '<p class="kicker">RACER LOBBY · ประตูเปิดใน <span class="num" data-live="timer"></span></p><h1 class="ptitle">เตรียมเข้าเกต</h1>' + statusCard(p) + inventory(p) +
      (p.status === 'racer' ? (p.ready ? '<div class="toast good">พร้อมแข่งแล้ว รอประตูเปิด</div>' : '<button class="primary" data-act="ready">พร้อมแข่ง</button>') + '<div class="card">ระหว่างแข่ง กด RUN รัว ๆ ปุ่ม Ultimate แยกอยู่ด้านบน</div>' : '<div class="card">ระหว่างแข่ง แตะการ์ดม้า แล้วเลือก SUPPORT หรือ DISRUPT แล้วแตะไอเทม</div>');
    else if (st.phase === 'race') body = raceView(p, st);
    else if (st.kind === 'conclusion') body = '<h1 class="ptitle">สรุปของ ' + h.esc(p.nick) + '</h1>' + summary(p) + statusCard(p);
    else body = lobby(p, st);
    return '<div class="phone">' + hud(p) + '<div class="pbody">' + toast(p) + body + '</div></div>';
  };

  // ---------- actions ----------
  V.initPlayer = () => {
    const h = H(), a = h.A;
    h.bind.nick = (v) => { h.ui.nick = v; };
    h.bind.role = (v) => { h.ui.role = v; };
    h.bind.ans = (v, el) => { h.ui.ans[el.dataset.arg] = v; };
    h.LIVE.len = (el) => { const k = el.dataset.arg; const v = k.startsWith('ans:') ? h.ui.ans[k.slice(4)] : h.ui[k]; return PD.charLen(v); };
    h.LIVE.stock = (el) => h.room.s.stock[el.dataset.arg];
    a.nickNext = () => { const n = PD.charLen(h.ui.nick); if (!n || n > 12) return h.res({ err: 'ชื่อเล่นต้องมี 1 ถึง 12 ตัวอักษร' }); h.ui.joinStep = 1; h.render(); };
    a.nickBack = () => { h.ui.joinStep = 0; h.render(); };
    a.roleEx = (r) => { h.ui.role = r; const el = document.getElementById('role'); if (el) el.value = r; h.render(); };
    a.join = () => { const n = PD.charLen(h.ui.role); if (!n || n > 40) return h.res({ err: 'บทบาทต้องมี 1 ถึง 40 ตัวอักษร' }); h.join(h.ui.nick, h.ui.role); };
    a.pick = (c) => { const p = h.ui.picks, i = p.indexOf(c); if (i >= 0) p.splice(i, 1); else if (p.length < 3) p.push(c); h.render(); };
    a.critOk = () => h.call('setCriteria', [h.ui.picks], 'ล็อกเกณฑ์แล้ว');
    a.av = (arg) => { const [k, v] = arg.split(':'); h.ui.av[k] = +v; h.render(); };
    a.pose = (v) => { h.ui.pose = v; h.render(); };
    a.avTab = (v) => { h.ui.avTab = v; h.render(); };
    a.avOk = async () => { const r = await h.call('setAvatar', [h.ui.av], 'บันทึกชุดแล้ว'); if (r && r.ok) h.ui.avDone = true; };
    a.sel = (id) => { h.ui.sel = h.ui.sel === id ? null : id; h.render(); };
    const g = () => h.room.step().phase, d = () => h.ui.placed[g()], pk = () => h.room.pack(h.player(), g());
    a.drop = (k) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะการ์ดก่อน' }); const gate = pk().gate; if (k === 'M' && pk().cards.filter((c) => d()[c.id] === 'M' && c.id !== id).length >= gate) return h.res({ err: 'ชั้น MUST เต็มแล้ว (' + gate + ' ใบ) ย้ายใบเดิมออกก่อน' }); d()[id] = k; h.ui.sel = null; h.render(); };
    a.unplace = (id) => { delete d()[id]; h.ui.sel = id; h.render(); };
    // Kano slider (change event gives the value) or a face button (value in the arg): id:side[:level]
    a.kanoSet = (v, el) => { const parts = (el && el.tagName === 'INPUT' ? el.dataset.arg + ':' + v : v).split(':'), id = parts[0], x = d(); x[id] = (x[id] || [null, null]).slice(); x[id][+parts[1]] = LV5[+parts[2]][0]; h.render(); };
    a.evcPut = (k) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะการ์ดก่อน' }); d()[id] = k; h.ui.sel = null; h.render(); };
    a.slot = (k) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะงานก่อน' }); const x = d(); for (const c of Object.keys(x)) if (x[c] === +k) delete x[c]; x[id] = +k; h.ui.sel = null; h.render(); };
    a.slotMove = (arg) => { const [k, dir] = arg.split(':').map(Number), x = d(), j = k + dir, a1 = Object.keys(x).find((c) => x[c] === k), b1 = Object.keys(x).find((c) => x[c] === j); if (j < 0 || j > 3) return; x[a1] = j; if (b1) x[b1] = k; h.render(); };
    a.sendTask = (game) => { const x = h.ui.placed[game]; h.call('submitTask', [game, Object.fromEntries(Object.entries(x || {}).filter(([, v]) => v !== undefined))], 'ส่งภารกิจแล้ว'); };
    a.rankPick = (id) => { const r = h.ui.rank[g()], i = r.indexOf(id); if (i >= 0) r.splice(i, 1); else if (r.length < 3) r.push(id); h.render(); };
    a.rankMove = (arg) => { const [i, dir] = arg.split(':').map(Number), r = h.ui.rank[g()], j = i + dir; if (j < 0 || j >= r.length) return; [r[i], r[j]] = [r[j], r[i]]; h.render(); };
    a.sendRank = (game) => h.call('submitRank', [game, h.ui.rank[game]], 'ส่งอันดับแล้ว');
    a.sendAns = (game) => { const n = PD.charLen(h.ui.ans[game]); if (n < PD.CFG.ansMin) return h.res({ err: 'พิมพ์คำตอบก่อนส่ง' }); h.call('submitAnswer', [game, h.ui.ans[game] || ''], 'ส่งคำตอบแล้ว'); };
    a.buy = (k) => h.call('buy', [k], 'ส่งคำสั่งซื้อแล้ว รอผล');
    a.bidAdd = (n) => { h.ui.bidAdd = +n; h.render(); };
    a.bid = (amt) => h.call('bid', [+amt], 'ส่งราคาแล้ว');
    a.useSelf = (k) => h.call('useItem', [k], 'ใช้แล้ว');
    a.ready = () => h.call('ready', [], 'พร้อมแข่งแล้ว');
    a.target = (id) => { if (h.player() && h.player().status === 'racer') return; h.ui.raceTarget = id; h.render(); };
    a.raceMode = (m) => { h.ui.raceMode = m; h.render(); };
    // one tap uses the item on the chosen horse; the server checks inventory and rights again
    a.useOn = async (k) => { const [item, mode] = k.startsWith('free:') ? ['free', k.slice(5)] : [k, null]; const r = await h.call('useItem', [item, h.ui.raceTarget, mode]); if (r && r.ok) h.flash(r.blocked ? 'ใช้แล้ว แต่ม้าเป้าหมายกันได้' : 'ใช้แล้ว', 'good'); };
  };
}
