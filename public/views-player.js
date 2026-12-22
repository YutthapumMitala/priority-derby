// Player phone view. The projector carries the reading; the phone shows pictures and big buttons. Actions are registered on H.A.
{
  const V = window.V = window.V || {};
  const H = () => window.H;
  const R = () => H().room;
  const ART = window.PDART;
  const GAME_NO = { moscow: 1, kano: 2, evc: 3, wsjf: 4 };
  const ROLE_EX = ['ลิงแม่ลูกอ่อน', 'พนักงานเซเว่น', 'เจ้าของร้านกาแฟ', 'แม่ค้าออนไลน์', 'ผู้จัดการโครงการ', 'นักศึกษา', 'ประธานชมรม', 'คุณยายเชียร์ทุกนัด'];
  // Big answer buttons: [value, big label, small Thai label, fill, text colour]. Every fill passes 4.5:1 with its text.
  const OPTS = {
    moscow: [['M', 'MUST', 'ขาดไม่ได้', '#d42a24', '#fff'], ['S', 'SHOULD', 'ควรมี', '#f47a20', '#111d20'], ['C', 'COULD', 'มีก็ดี', '#0f7588', '#fff'], ['W', "WON'T", 'ยังไม่ทำ', '#4a5c62', '#fff']],
    kano: [['M', 'ต้องมี', 'ไม่มีแล้วโกรธ', '#d42a24', '#fff'], ['O', 'ยิ่งมากยิ่งดี', 'มีมากพอใจมาก', '#1f66d6', '#fff'], ['A', 'ว้าว', 'มีแล้วประทับใจ', '#de0468', '#fff'], ['I', 'เฉย ๆ', 'มีไม่มีก็ได้', '#d4dfe2', '#111d20'], ['R', 'ไม่อยากได้', 'มีแล้วรำคาญ', '#4b2aa8', '#fff']],
    evc: [['B', 'คุ้มมาก', 'ได้ > จ่าย', '#0a8048', '#fff'], ['O', 'พอได้', 'พอ ๆ กัน', '#f5b301', '#111d20'], ['D', 'ควรรอ', 'จ่าย > ได้', '#4a5c62', '#fff']]
  };
  const WSJF_TH = ['ทำก่อน', 'ถัดไป', 'เร็ว ๆ นี้', 'ไว้ทีหลัง'];
  const lab = (g, k) => { if (g === 'kano' && Array.isArray(k)) k = k[0] && k[1] ? PD.kanoClass(k) : null; return k == null ? '-' : g === 'wsjf' ? WSJF_TH[k] : (OPTS[g].find((o) => o[0] === k) || [0, '-'])[1]; };
  const isSet = (g, v) => g === 'kano' ? Array.isArray(v) && !!v[0] && !!v[1] : v !== undefined;
  // Kano satisfaction scale, left to right, with a face per level.
  const LV5 = [['dislike', 'ไม่ชอบ', '#d42a24', 'M8 16.6 q4 -4 8 0'], ['live', 'พอทนได้', '#e0661b', 'M8 16 q4 -1.8 8 0'], ['neutral', 'เฉย ๆ', '#6f8085', 'M8 15.6 h8'], ['expect', 'ควรมีอยู่แล้ว', '#0f7588', 'M8 14.6 q4 2 8 0'], ['like', 'ชอบ', '#0a8048', 'M7.6 13.6 q4.4 5 8.8 0']];
  const face = (i, sz) => '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="' + LV5[i][2] + '"/><circle cx="8.5" cy="10" r="1.5" fill="#fff"/><circle cx="15.5" cy="10" r="1.5" fill="#fff"/><path d="' + LV5[i][3] + '" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"/></svg>';
  const TICK = '<svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 L5 9 L10 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>', CROSS = '<svg width="14" height="14" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3 L9 9 M9 3 L3 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const mark = (ok) => '<i aria-label="' + (ok ? 'ถูก' : 'ยังไม่ถูก') + '">' + (ok ? TICK : CROSS) + '</i>';
  const coin = '<i class="coin" aria-hidden="true"></i>';

  function hud(p) {
    const h = H();
    if (!p) return '<div class="hud"><div class="who"><b>PRIORITY DERBY</b><span>ห้อง DERBY-7Q</span></div><span class="pill s num" data-live="timer"></span></div>';
    const inGames = PD.GAME_IDS.includes(R().step().phase), rk = rankOf(p);
    return '<div class="hud"><span class="avh">' + h.avatar(p.avatar, p.lane || '', 40) + (rk ? '<span class="hang" aria-label="อันดับ ' + rk + '"><i></i><b class="num">#' + rk + '</b></span>' : '') + '</span>' + '<div class="who"><b>' + h.esc(p.nick) + '</b><span>' + h.esc(p.role) + '</span></div>' +
      '<span class="pill s num" title="คะแนน">' + R().total(p) + '</span>' + (inGames ? '<span class="pill c num" title="เหรียญตลาดมืด">' + coin + (p.coins || 0) + '</span>' : '') +
      (p.status ? '<span class="pill g num" title="Gold">' + p.gold + ' G</span>' : '') + '</div>';
  }
  // Live rank: race place while racing, locked Top 10 rank after it, else the server's live rank once a game is scored.
  function rankOf(p) {
    const race = R().s.race, st = R().step();
    if (race && race.runners[p.id] && st.phase === 'race') return Object.keys(race.runners).sort((a, b) => race.runners[b].dist - race.runners[a].dist).indexOf(p.id) + 1;
    if (p.rank) return p.rank;
    if (!R().s.games.moscow.scored) return 0;
    return R().s.myRank || (R().s.order.length > 1 ? R().ranked().indexOf(p) + 1 : 0);
  }
  function toast(p) {
    const h = H(), m = h.ui.msg;
    let out = m ? '<div class="toast ' + m.tone + '" role="status">' + h.esc(m.text) + '</div>' : '';
    const n = p && p.notes[p.notes.length - 1];
    if (n && R().s.t - n.t < 6000 * Math.max(1, h.speed)) out += '<div class="toast ' + (n.tone === 'good' ? 'good' : n.tone === 'bad' ? 'bad' : 'info') + '" role="status">' + h.esc(n.text) + '</div>';
    return '<div class="toasts">' + out + '</div>'; // always there and 0 high: a message never pushes the buttons away from a finger
  }
  const stepsBar = (n) => '<div class="steps" aria-label="ขั้นที่ ' + n + ' จาก 4">' + [1, 2, 3, 4].map((i) => '<span class="' + (i <= n ? 'd' : '') + '"></span>').join('') + '</div>';
  const count = () => { const n = Math.min(PD.CFG.maxPlayers, R().s.playerCount || R().list().length); return n + '/' + PD.CFG.maxPlayers; };

  // ---------- registration: nickname, role, outfit, criteria ----------
  function joinView() {
    const h = H(), u = h.ui;
    if (R().past('top10')) return '<div class="card">ห้องนี้เลยช่วงลงทะเบียนแล้ว ดูจอโปรเจกเตอร์ได้เลย</div>';
    if ((R().s.playerCount || 0) >= PD.CFG.maxPlayers) return '<div class="card full"><b class="num" style="font-size:28px">ROOM FULL</b><p style="margin:4px 0 0">ห้องเต็มแล้ว ' + count() + ' คน</p></div>';
    if (!u.joinStep) return stepsBar(1) + '<h1 class="ptitle">เรียกคุณว่าอะไรดี</h1>' +
      '<label class="f">ชื่อเล่น <span class="muted">(<span data-live="len" data-arg="nick"></span>/12)</span><input class="t big" id="nick" data-bind="nick" maxlength="12" autocomplete="nickname" spellcheck="false"></label>' +
      '<button class="primary" data-act="nickNext">ต่อไป</button>';
    return stepsBar(2) + '<h1 class="ptitle">คุณคือใครในเรื่องนี้</h1>' +
      '<label class="f">บทบาท <span class="muted">(<span data-live="len" data-arg="role"></span>/40)</span><input class="t big" id="role" data-bind="role" maxlength="40" placeholder="พิมพ์อะไรก็ได้"></label>' +
      '<p class="muted hint">หากไม่มีความคิดอะไร แตะเลือกได้เลย</p><div class="row">' + ROLE_EX.map((r) => '<button class="mini pillb" data-act="roleEx" data-arg="' + h.esc(r) + '">' + h.esc(r) + '</button>').join('') + '</div>' +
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
    // Each option is a small picture of your own character wearing it (name kept as the label for screen readers).
    const ZOOM = { style: 'head', acc: 'head', up: 'torso', neck: 'neck', pattern: 'torso', glv: 'hands', low: 'legs', shoe: 'feet' };
    const txt = (key, arr, label) => '<div><b style="font-size:14px">' + label + '</b><div class="thumbs">' + arr.map((t, i) => '<button class="thumb' + (a[key] === i ? ' on' : '') + '" aria-label="' + h.esc(t) + '" aria-pressed="' + (a[key] === i) + '" data-act="av" data-arg="' + key + ':' + i + '"><img src="' + D.url(Object.assign({}, a, { [key]: i }), ZOOM[key]) + '" alt="" width="64" height="64"><small>' + h.esc(t) + '</small></button>').join('') + '</div></div>';
    const tabs = [['hair', 'ผมและตา'], ['top', 'เสื้อ'], ['bottom', 'ท่อนล่าง'], ['extra', 'เครื่องประดับ']];
    const body = { hair: sw('hair', D.HAIR, 'สีผม') + txt('style', D.STYLE_TH, 'ทรงผม') + sw('silk', D.SILK, 'สีประจำตัว'),
      top: txt('up', D.UP_TH, 'เสื้อตัวนอก') + sw('jc', D.OUTFIT, 'สีเสื้อตัวนอก') + sw('sc', D.OUTFIT, 'สีเสื้อตัวใน') + txt('neck', D.NECK_TH, 'ผูกคอ') + sw('rc', D.OUTFIT, 'สีริบบิ้นหรือเนกไท'),
      bottom: txt('low', D.LOW_TH, 'ท่อนล่าง') + sw('lc', D.OUTFIT, 'สีกระโปรงหรือกางเกง') + sw('tc', D.OUTFIT, 'สีถุงน่อง') + txt('shoe', D.SHOE_TH, 'รองเท้า'),
      extra: txt('acc', D.ACC_TH, 'เครื่องประดับผม') + txt('pattern', D.PATTERN_TH, 'เครื่องประดับนักแข่ง') + txt('glv', D.GLOVE_TH, 'ถุงมือ') + sw('ac', D.OUTFIT, 'สีเครื่องประดับ') }[tab];
    return stepsBar(3) + '<h1 class="ptitle">แต่งนักแข่งของคุณ</h1>' +
      '<div class="card academy avprev">' + avPreview(a, h.ui.pose) +
      '<div class="row" style="justify-content:center">' + [['idle', 'ครึ่งตัว'], ['full', 'เต็มตัว'], ['run', 'ท่าวิ่ง']].map(([k, t]) => '<button class="mini' + (h.ui.pose === k ? ' on' : '') + '" style="width:auto" aria-pressed="' + (h.ui.pose === k) + '" data-act="pose" data-arg="' + k + '">' + t + '</button>').join('') + '</div></div>' +
      '<div class="avtabs" role="tablist">' + tabs.map(([k, t]) => '<button role="tab" aria-selected="' + (tab === k) + '" class="' + (tab === k ? 'on' : '') + '" data-act="avTab" data-arg="' + k + '">' + t + '</button>').join('') + '</div>' +
      body + '<button class="primary" data-act="avOk">ต่อไป เลือกเกณฑ์</button>';
  }
  // Criteria: icon + short name only. The meaning of each one is on the projector.
  function critView(p) {
    const u = H().ui;
    return stepsBar(4) + '<h1 class="ptitle">อะไรสำคัญกับคุณ</h1><p class="muted hint">แตะ 3 ข้อ เรียงจากสำคัญที่สุด</p>' +
      '<div class="critgrid">' + PD.CRIT.map((c) => { const i = u.picks.indexOf(c), on = i >= 0;
        return '<button class="critcard' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="pick" data-arg="' + c + '"><span class="ci" style="background:' + ART.CRIT_COLOR[c] + '">' + ART.crit(c, 30) + '</span>' +
          (on ? '<span class="rank num" aria-label="อันดับ ' + (i + 1) + '">' + (i + 1) + '</span>' : '') + '<b>' + PD.CRIT_TH[c] + '</b></button>'; }).join('') + '</div>' +
      '<button class="primary" data-act="critOk"' + (u.picks.length === 3 ? '' : ' disabled') + '>' + (u.picks.length === 3 ? 'ยืนยัน' : 'เลือกอีก ' + (3 - u.picks.length) + ' ข้อ') + '</button>';
  }
  function lobby(p, st) {
    const h = H();
    return '<div class="card academy wait"><img class="bob" src="' + window.PDCHAR.url(p.avatar, 'main') + '" width="150" height="263" alt="ตัวละครของคุณ">' +
      '<div class="wi"><span class="ready">READY</span><b style="font-size:20px">' + h.esc(p.nick) + '</b><span class="muted">' + h.esc(p.role) + '</span><span class="num muted">ในห้อง ' + count() + ' คน</span></div></div>' +
      (p.crit ? '<div class="card"><div>' + h.critChips(p.crit) + '</div></div>' : '') +
      '<div class="look"><b>ดูจอ</b><span>' + (st.kind === 'criteria' ? 'เกณฑ์ล็อกเมื่อเกมแรกเริ่ม' : 'รอเพื่อน ๆ เข้าห้อง') + ' · <span class="num" data-live="timer"></span></span></div>';
  }

  // Talk step: the teacher explains on the projector; phones just wait.
  function talkView(p, st) {
    const h = H(), slot = (PD.TALK_SLOTS.find((x) => x[0] === st.slot) || [0, ''])[1];
    return '<div class="card academy wait"><img class="bob" src="' + window.PDCHAR.url(p.avatar, 'main') + '" width="150" height="263" alt="ตัวละครของคุณ"><div class="wi"><span class="ready">LISTEN</span><b style="font-size:20px">' + h.esc(p.nick) + '</b><span class="muted">' + h.esc(p.role) + '</span></div></div>' +
      '<div class="look"><b>ดูจอ</b><span>ฟังครูอธิบาย' + (slot ? ' · ' + slot.replace('ก่อน', 'ต่อไป: ') : '') + '</span></div>';
  }

  // ---------- game screens ----------
  const head = (g, sub) => '<div class="ghead"><span class="kicker">เกม ' + GAME_NO[g] + '/4 · ' + sub + '</span><span class="gtime num" data-live="timer"></span></div><h1 class="ptitle">' + PD.TECH[g].title.split(' · ')[0] + '</h1>';
  const pic = (c, w) => ART.cardPic(c, w, R().world());
  function draft(g, p) {
    const u = H().ui, gs = p.games[g];
    if (!u.placed[g]) u.placed[g] = gs && gs.placed ? JSON.parse(JSON.stringify(gs.placed)) : {};
    return u.placed[g];
  }
  // One short line of facts per card; the full story stays on the projector.
  function info(g, c) {
    const h = H(), I = (k) => ART.icon(k, 12), lvl = ['น้อย', 'กลาง', 'มาก'], lh = ['ต่ำ', 'กลาง', 'สูง'];
    if (g === 'evc') return '<span class="ctags"><span class="tag v">' + I('star') + 'ได้' + lvl[c.tags.benefit] + '</span><span class="tag v">' + I('warn') + 'ขาดแล้วเสีย' + lvl[c.tags.penalty] + '</span><span class="tag r">' + I('purse') + 'จ่าย' + lvl[c.tags.cost] + '</span><span class="tag r">' + I('shield') + 'เสี่ยง' + lvl[c.tags.risk] + '</span></span>';
    if (g === 'wsjf') return '<span class="ctags"><span class="tag r">' + I('warn') + 'รอแล้วเสีย' + lh[c.v - 1] + '</span><span class="tag y">' + I('clock') + 'ด่วน' + lh[c.u - 1] + '</span><span class="tag ' + (c.size === 1 ? 'v' : 'r') + '">' + I('box') + 'งาน' + PD.SIZE3[c.size] + '</span></span>';
    if (g === 'kano') return '<span class="said y">มี: "' + h.esc(c.say[0]) + '"</span><span class="said n">ไม่มี: "' + h.esc(c.say[1]) + '"</span>';
    return '<span class="ds">' + h.esc(c.desc || '') + '</span>';
  }
  function scenarioView(g, p) {
    const h = H(), pk = R().pack(p, g);
    return head(g, 'ดูโจทย์') + '<div class="look"><b>ดูจอ</b><span>' + h.esc(pk.title) + '</span></div>' +
      '<div class="order sm">' + pk.cards.map((c, i) => '<div class="ocard">' + pic(c, 'full') + '<b><span class="num">' + (i + 1) + '</span> ' + h.esc(c.name) + '</b></div>').join('') + '</div>' +
      (p.crit ? '<div class="card"><span class="muted" style="font-size:13px">เกณฑ์ของคุณ ใช้เลือกการ์ดเด็ด</span><div>' + h.critChips(p.crit) + '</div></div>' : '');
  }
  // Task: one card at a time with big buttons (WSJF: tap the 4 jobs in order), then the star card. Saved automatically.
  function taskView(g, p) {
    const u = H().ui, pk = R().pack(p, g), d = draft(g, p), gs = p.games[g] || {}, full = pk.cards.every((c) => isSet(g, d[c.id]));
    let at = u.ci[g];
    if (at === undefined) at = u.ci[g] = full ? (gs.pick ? 'done' : 'star') : 0;
    const dot = (arg, label, cur, set) => '<button class="cdot' + (cur ? ' cur' : '') + (set ? ' set' : '') + '" aria-current="' + cur + '" data-act="goCard" data-arg="' + arg + '">' + label + '</button>';
    const dots = '<div class="cdots">' + (g === 'wsjf' ? dot(0, 'ลำดับ 1→4', at === 0, full) : pk.cards.map((c, i) => dot(i, i + 1, at === i, isSet(g, d[c.id]))).join('')) + dot('star', '★ การ์ดเด็ด', at === 'star', !!gs.pick) + '</div>';
    const body = at === 'star' ? starView(g, p, pk) : at === 'done' ? doneView(g, p, pk, d) : g === 'wsjf' ? wsjfView(pk, d) : g === 'kano' ? kanoCard(pk, d, at) : oneCard(g, pk, d, at);
    return head(g, at === 'star' ? 'การ์ดเด็ด' : at === 'done' ? 'ส่งแล้ว' : 'เล่น') + dots + body;
  }
  function oneCard(g, pk, d, i) {
    const h = H(), c = pk.cards[i], opts = OPTS[g], must = pk.cards.filter((x) => d[x.id] === 'M').length;
    return '<div class="bigcard">' + pic(c, 'full') + '<div class="bcb"><span class="num cno">' + (i + 1) + '/4</span><b>' + h.esc(c.name) + '</b>' + info(g, c) + '</div></div>' +
      (g === 'moscow' ? '<p class="gatep">MUST ใส่ได้ ' + pk.gate + ' ใบ · ใช้แล้ว <b class="num">' + must + '</b></p>' : '') +
      '<div class="opts o' + opts.length + '">' + opts.map(([k, big, small, bg, fg]) => '<button class="opt' + (d[c.id] === k ? ' on' : '') + '" style="--ob:' + bg + ';--of:' + fg + '" aria-pressed="' + (d[c.id] === k) + '" data-act="put" data-arg="' + k + '"><b>' + big + '</b><small>' + small + '</small></button>').join('') + '</div>';
  }
  // Kano: the original two sliders (if it exists / if it is missing), big, one card at a time; the class shows as you slide.
  function kanoCard(pk, d, i) {
    const h = H(), c = pk.cards[i], v = d[c.id] || [null, null], cls = isSet('kano', v) ? PD.kanoClass(v) : null;
    const scale = (side, label, quote) => { const k = v[side] ? LV5.findIndex((x) => x[0] === v[side]) : -1;
      return '<div class="kbig' + (k < 0 ? ' unset' : '') + '"><div class="said ' + (side ? 'n' : 'y') + '"><b>' + label + '</b> "' + h.esc(quote) + '"</div>' +
        '<input type="range" min="0" max="4" step="1" value="' + (k < 0 ? 2 : k) + '" data-bind="kanoSlide" data-change="kanoSet" data-arg="' + c.id + ':' + side + '" aria-label="' + label + ' ผู้ใช้รู้สึก" style="--kc:' + (k < 0 ? '#b9c6ca' : LV5[k][2]) + '">' +
        '<div class="kfaces">' + LV5.map((x, j) => '<button class="kf' + (j === k ? ' on' : '') + '" data-act="kanoSet" data-arg="' + c.id + ':' + side + ':' + j + '" aria-label="' + x[1] + '" aria-pressed="' + (j === k) + '">' + face(j, 40) + '<small>' + x[1] + '</small></button>').join('') + '</div></div>'; };
    return '<div class="bigcard">' + pic(c, 'full') + '<div class="bcb"><span class="num cno">' + (i + 1) + '/4</span><b>' + h.esc(c.name) + '</b></div></div>' +
      scale(0, 'ถ้ามี', c.say[0]) + scale(1, 'ถ้าไม่มี', c.say[1]) +
      '<div class="kres' + (cls ? '' : ' wait') + '">' + (cls ? 'หมวด Kano: <b>' + PD.KANO_TH[cls] + '</b>' : 'เลื่อนให้ครบ 2 แถบ') + '</div>' +
      '<button class="primary" data-act="nextCard"' + (cls ? '' : ' disabled') + '>' + (i < 3 ? 'การ์ดถัดไป' : 'ไปเลือก ★ การ์ดเด็ด') + '</button>';
  }
  function wsjfView(pk, d) {
    const h = H();
    return '<p class="muted hint">แตะงานตามลำดับที่จะทำ 1 → 4 · แตะซ้ำเพื่อเอาออก</p><div class="order">' + pk.cards.map((c) => { const k = d[c.id];
      return '<button class="ocard' + (k !== undefined ? ' on' : '') + '" aria-pressed="' + (k !== undefined) + '" data-act="order" data-arg="' + c.id + '">' + pic(c, 'full') + '<b>' + h.esc(c.name) + '</b>' + info('wsjf', c) +
        (k !== undefined ? '<i class="onum num">' + (k + 1) + '</i><em>' + WSJF_TH[k] + '</em>' : '') + '</button>'; }).join('') + '</div>';
  }
  function starView(g, p, pk) {
    const h = H(), gs = p.games[g] || {};
    if (!p.crit) return '<div class="card">คุณไม่ได้เลือกเกณฑ์ไว้ รอบนี้ข้ามการ์ดเด็ด</div>';
    return '<div class="ask"><b>การ์ดไหนตรงเกณฑ์คุณที่สุด?</b><div>' + h.critChips(p.crit) + '</div></div><div class="order">' +
      pk.cards.map((c) => '<button class="ocard' + (gs.pick === c.id ? ' on' : '') + '" aria-pressed="' + (gs.pick === c.id) + '" data-act="pick1" data-arg="' + c.id + '">' + pic(c, 'full') + '<b>' + h.esc(c.name) + '</b>' + ART.clues(c) + (gs.pick === c.id ? '<i class="onum">★</i>' : '') + '</button>').join('') + '</div>';
  }
  function doneView(g, p, pk, d) {
    const h = H(), gs = p.games[g] || {};
    return '<div class="okbig"><b>ส่งแล้ว</b><span>รอเฉลยบนจอ · แตะการ์ดเพื่อแก้ได้จนหมดเวลา</span></div><div class="order sm">' +
      pk.cards.map((c, i) => '<button class="ocard' + (gs.pick === c.id ? ' on' : '') + '" data-act="goCard" data-arg="' + (g === 'wsjf' ? 0 : i) + '">' + pic(c, 'full') + '<b>' + h.esc(c.name) + '</b><em>' + lab(g, d[c.id]) + '</em>' + (gs.pick === c.id ? '<i class="onum">★</i>' : '') + '</button>').join('') + '</div>' +
      (gs.placed ? '' : '<div class="toast bad">ยังไม่ได้บันทึก แตะการ์ดแล้วเลือกใหม่อีกครั้ง</div>');
  }
  // One line per game, so the reveal is mostly pictures.
  const TIP = V.TIP = { moscow: 'MUST = ขาดแล้วงานหลักไม่สำเร็จ', kano: 'ดูคู่กันเสมอ: ตอนมี กับ ตอนไม่มี', evc: 'คุ้ม = ได้มากกว่าจ่าย ไม่ใช่ได้มากที่สุด', wsjf: 'รอแล้วเสียหายมาก + งานเล็ก = ทำก่อน' };
  function revealView(g, p) {
    const h = H(), pk = R().pack(p, g), gs = p.games[g] || { tech: 0, crit: 0 }, checks = PD.techniqueChecks(pk, gs.placed), byId = (id) => pk.cards.find((c) => c.id === id);
    const tot = Math.round((gs.tech + gs.crit) * 10) / 10, best = p.crit ? PD.pickScore(pk.cards[0].id, pk.cards, p.crit).order[0].id : null;
    const thumb = (id, label) => '<span>' + pic(byId(id), 'full') + '<small>' + label + '</small></span>';
    return head(g, 'เฉลย') + '<div class="gain"><b class="num">+' + tot + '</b><span>เทคนิค <b class="num">' + gs.tech + '</b>/' + PD.PTS.tech + ' · การ์ดเด็ด <b class="num">' + gs.crit + '</b>/' + PD.PTS.crit + '</span><span class="cl">' + coin + 'ได้ ' + Math.round(tot) + ' เหรียญ</span></div>' +
      '<div class="tip">' + TIP[g] + '</div>' +
      '<div class="rgrid">' + checks.map((x) => { const c = byId(x.id);
        return '<div class="rcard ' + (x.ok ? 'ok' : 'no') + '">' + pic(c, 'full') + '<span class="rmark">' + (g === 'kano' && x.ok ? '<b class="num rpt">+' + x.pts + '</b>' : mark(x.ok)) + '</span><b>' + h.esc(c.name) + '</b><span class="rkey">' + lab(g, x.key) + '</span>' + (x.pts === 1 ? '' : '<span class="rgot' + (x.ok ? ' near' : '') + '">คุณ: ' + lab(g, x.got) + '</span>') + '</div>'; }).join('') + '</div>' +
      (best ? '<div class="card starres"><b>★ การ์ดเด็ด</b><div class="rthumbs">' + (gs.pick ? thumb(gs.pick, 'ของคุณ') : '<span class="muted">ไม่ได้เลือก</span>') + thumb(best, 'ดีที่สุดสำหรับคุณ') + '</div></div>' : '');
  }
  // Black market: coins from this game buy points. Attacks aim at the 3 players nearest you (fixed when the market opens).
  const ATK = ['hit', 'steal', 'bomb', 'drain'];
  function marketView(g, p) {
    const h = H(), u = h.ui, M = PD.MARKET, mk = (p.mk || {})[g] || {}, left = (k) => M[k].max - (mk[k] || 0), atk = ATK.includes(u.atk) ? u.atk : 'hit';
    const tg = R().s.targets || R().marketTargets(p).map((t) => ({ id: t.id, nick: t.nick, avatar: t.avatar, score: R().total(t) }));
    const off = (k) => p.coins < M[k].price || left(k) <= 0 || (k === 'guard' && p.guard);
    const item = (k) => '<button class="mbuy ' + k + '" data-act="mbuy" data-arg="' + k + '"' + (off(k) ? ' disabled' : '') + '><b>' + M[k].name + '</b><small>' + M[k].desc + '</small><span class="price num">' + coin + M[k].price + '</span><em>' + (k === 'guard' && p.guard ? 'มีโล่อยู่แล้ว' : 'เหลือ ' + left(k) + ' ครั้ง') + '</em></button>';
    return head(g, 'ตลาดมืด') + money('c', p.coins, 'เหรียญตลาดมืด', 'อันดับ ' + (R().s.myRank || rankOf(p) || '-') + ' · ' + R().total(p) + ' คะแนน') +
      '<div class="mitems">' + item('plus') + item('guard') + '</div>' +
      '<div class="msab"><div class="atks" role="tablist">' + ATK.map((k) => '<button role="tab" aria-selected="' + (atk === k) + '" class="' + (atk === k ? 'on' : '') + '" data-act="atk" data-arg="' + k + '"><b>' + M[k].name + '</b><small class="num">' + coin + M[k].price + '</small></button>').join('') + '</div>' +
        '<div class="row" style="justify-content:space-between"><b class="adesc">' + M[atk].desc + '</b><small>เหลือ ' + left(atk) + ' ครั้ง</small></div>' +
        (M[atk].all ? '<button class="tgt all" data-act="mbuy" data-arg="' + atk + '"' + (off(atk) || !tg.length ? ' disabled' : '') + '><span class="tav">' + tg.map((t) => h.avatar(t.avatar, '', 40)).join('') + '</span><b>ยิงทั้ง ' + tg.length + ' คน</b><em>−1</em></button>' :
        '<div class="tgts">' + (tg.length ? tg.map((t) => '<button class="tgt" data-act="mbuy" data-arg="' + atk + ':' + t.id + '"' + (off(atk) ? ' disabled' : '') + '>' + h.avatar(t.avatar, '', 48) + '<b>' + h.esc(t.nick) + '</b><span class="num">' + t.score + ' คะแนน</span><em>' + (atk === 'drain' ? '−3' + coin : atk === 'steal' ? '+1' : '−1') + '</em></button>').join('') : '<span class="muted">ยังไม่มีเป้า</span>') + '</div>') + '</div>';
  }

  // ---------- after the games ----------
  // Score receipt: every point traced to where it came from, then the rule behind each column.
  function summary(p) {
    const h = H(), r1 = (x) => Math.round(x * 10) / 10, bonus = p.bonus || 0;
    const rows = PD.GAME_IDS.map((g) => { const x = p.games[g] || { tech: 0, crit: 0 };
      return '<tr><th>' + PD.TECH[g].title.split(' · ')[0] + '</th><td class="num">' + x.tech + '<small>/' + PD.PTS.tech + '</small></td><td class="num">' + x.crit + '<small>/' + PD.PTS.crit + '</small></td><td class="num"><b>' + r1(x.tech + x.crit) + '</b></td></tr>'; }).join('');
    return '<div class="receipt"><div class="rtot"><span><small>คะแนนรวม</small><b class="num">' + R().total(p) + '</b></span>' + (p.rank ? '<span><small>อันดับ</small><b class="num">' + p.rank + '</b></span>' : '') + '</div>' +
      '<table><thead><tr><th></th><th>เทคนิค</th><th>★ การ์ดเด็ด</th><th>รวม</th></tr></thead><tbody>' + rows +
      '<tr class="mk"><th>ตลาดมืด</th><td colspan="2">ซื้อ +1 และโดนโจมตี</td><td class="num"><b>' + (bonus > 0 ? '+' : '') + bonus + '</b></td></tr></tbody></table>' +
      '<div class="why"><b>คะแนนมาจากอะไร</b>' +
        '<p><span class="k t">เทคนิค</span>การ์ดละ 1 ถ้าจัดถูกตามหลักของเทคนิคนั้น เกมละเต็ม ' + PD.PTS.tech + ' · Kano ไม่มีผิด ได้ 0.1 ถึง 1 ตามความใกล้เคียง</p>' +
        '<p><span class="k s">★ การ์ดเด็ด</span>เต็ม ' + PD.PTS.crit + ' ถ้าเลือกใบที่ตรงเกณฑ์ของคุณที่สุด' + (p.crit ? ' (' + p.crit.map((c, i) => PD.CRIT_TH[c] + ' ×' + (3 - i)).join(', ') + ')' : '') + ' ใบที่ตรงน้อยที่สุดได้ 0</p>' +
        '<p><span class="k m">ตลาดมืด</span>บวกหรือลบตามที่ซื้อและโดน คะแนนรวมไม่ติดลบ</p>' +
        '<p class="muted">Gold ร้านค้า ประมูล และผลการแข่งไม่นับเป็นคะแนน</p></div></div>';
  }
  function statusCard(p) {
    if (p.status === 'racer') return '<div class="card" style="background:var(--ink);color:#fff"><b style="font-size:20px">คุณติด Top 10</b><p style="margin:4px 0 0">อันดับ ' + p.rank + ' · เลนที่ ' + p.lane + '</p></div>';
    if (p.status) return '<div class="card"><b>อันดับ ' + p.rank + ' · ผู้ช่วยข้างสนาม</b><p class="muted" style="margin:4px 0 0">ช่วยหรือป่วนม้าตัวไหนก็ได้</p></div>';
    return '';
  }
  // The money you can spend, big and always in the same shape. data-money lets the app float a +/- when it changes.
  const money = (kind, v, label, sub) => '<div class="wal ' + kind + '"><i class="' + (kind === 'c' ? 'coin' : 'gcoin') + '" aria-hidden="true"></i><span><small>' + label + '</small><b class="num" data-money="' + kind + '">' + v + '</b></span>' + (sub ? '<em>' + sub + '</em>' : '') + '</div>';
  const walletCard = (p) => money('g', p.gold, 'Gold ของคุณ', 'ใช้ประมูลและซื้อของ');
  function inventory(p) {
    const its = Object.keys(p.items).map((k) => PD.ITEMS[k].name + ' ×' + p.items[k]), us = p.ults.map((u) => PD.ULTS[u].name);
    return '<div class="card"><b>ของที่มี</b><p style="margin:4px 0 0;font-size:14px">' + (its.concat(us).join(' · ') || 'ยังไม่มี') + '</p></div>';
  }
  // Final shop: PASSIVE (cheap small stats, many kinds, stack) and ACTIVE (skills you tap), big buy buttons.
  function shopView(p, st) {
    const h = H(), sh = R().shopOf(p), tab = h.ui.shopTab === 'active' ? 'active' : 'passive';
    if (!sh) return '<div class="card">ร้านเปิดสำหรับผู้เล่นที่ผ่านช่วงจัดอันดับ Top 10</div>';
    const open = st.kind === 'shopOpen';
    const items = Object.entries(PD.ITEMS).filter(([, v]) => v.shop === sh && (v.use === 'passive') === (tab === 'passive'));
    const pips = (n, max) => '<span class="pips" aria-label="มี ' + n + ' จาก ' + max + '">' + Array.from({ length: max }, (_, i) => '<i class="' + (i < n ? 'f' : '') + '"></i>').join('') + '</span>';
    return '<div class="ghead"><span class="kicker">' + (sh === 'racer' ? 'RACER SHOP · ม้าของคุณ' : 'SUPPORTER SHOP · ช่วยหรือป่วน') + '</span><span class="gtime num">' + (open || st.kind === 'shopBrief' ? '<span data-live="timer"></span>' : 'ปิด') + '</span></div>' +
      money('g', p.gold, 'Gold ของคุณ', 'ที่เหลือใช้ประมูลต่อ') +
      '<div class="seg" role="tablist">' + [['passive', 'PASSIVE', sh === 'racer' ? 'ซื้อซ้ำได้จนของหมด' : 'ถูก เสริมทีละนิด'], ['active', 'ACTIVE', 'สกิลกดใช้']].map(([k, t, s]) => '<button role="tab" aria-selected="' + (tab === k) + '" class="' + (tab === k ? 'on' : '') + '" data-act="shopTab" data-arg="' + k + '"><b>' + t + '</b><small>' + s + '</small></button>').join('') + '</div>' +
      (st.kind === 'shopBrief' ? '<div class="look"><b>ใกล้เปิด</b><span>ดูของไว้ก่อน ร้านเปิดแล้วกดได้ทันที</span></div>' : !open ? '<div class="look"><b>ร้านปิดแล้ว</b><span>Gold ที่เหลือใช้ประมูล</span></div>' : '') +
      '<div class="shopg">' + items.map(([k, it]) => { const have = p.items[k] || 0, can = open && p.gold >= it.price && !(it.max && have >= it.max) && R().s.stock[k] > 0;
        return '<div class="sitem"><span class="sart" style="background:' + ART.tint(k) + '">' + ART.img(k, 120, ';width:100%;height:auto') + '</span><b>' + it.name + '</b><small>' + it.desc + '</small>' + (it.max ? pips(have, it.max) : '<span class="stk">คุณมี <b class="num">' + have + '</b></span>') +
          '<span class="stk">ในคลังเหลือ <b class="num" data-live="stock" data-arg="' + k + '"></b></span>' + // filled in place, so a stock change never replaces the button under a finger
          '<button class="buy" data-act="buy" data-arg="' + k + '"' + (can ? '' : ' disabled') + '>' + (it.max && have >= it.max ? 'ครบแล้ว' : R().s.stock[k] <= 0 ? 'หมด' : 'ซื้อ <span class="num">' + it.price + ' G</span>') + '</button></div>'; }).join('') + '</div>';
  }
  function lotView(p) {
    const h = H(), lot = R().s.lot, u = h.ui;
    if (!lot) return '';
    const U = PD.ULTS[lot.lot], mine = R().canBid(p, lot), wins = p.ults.length;
    const headTxt = '<p class="kicker">' + (lot.phase === 1 ? 'RACER AUCTION · เฉพาะ Top 10' : 'SUPPORTER AUCTION · ผู้เล่นนอก Top 10') + ' · เหลือ <span class="num" data-live="timer"></span></p><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="thumb ult" style="background:' + ART.tint(lot.lot) + '">' + ART.img(lot.lot, 104) + '</span><div><h1 class="ptitle">' + U.name + '</h1><p style="margin:0">' + U.desc + '</p></div></div>';
    const top = '<div class="card" style="background:var(--ink);color:#fff"><div class="row" style="justify-content:space-between;font-size:13px;color:var(--nmuted)"><span>ราคาสูงสุด</span><span>' + (lot.leader === p.id ? '<b style="color:var(--nbuff)">คุณนำ</b>' : 'ผู้นำ') + '</span></div><div class="row" style="justify-content:space-between"><span class="num" style="font-size:44px">' + (lot.top || '-') + '</span><b>' + (lot.leader ? h.esc(h.nick(lot.leader)) : 'ยังไม่มี') + '</b></div>' + (lot.closed ? '<div class="sold">SOLD</div>' : '') + '</div>';
    if (!mine) return headTxt + top + '<div class="card">' + (lot.closed ? 'ปิดประมูลแล้ว' : 'รายการนี้สำหรับอีกกลุ่ม ดูบนจอโปรเจกเตอร์') + '</div>';
    const min = lot.top ? lot.top + PD.CFG.auction.inc : PD.CFG.auction.start, offer = lot.top ? lot.top + u.bidAdd : PD.CFG.auction.start, lead = lot.leader === p.id;
    return headTxt + money('g', p.gold, 'Gold ของคุณ', 'ชนะแล้ว ' + wins + ' ชิ้น · ขั้นต่ำ ' + min + ' G') + top +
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
      // Only what matters while racing: where you are, your tap-skills (big), and RUN (a fixed pad outside this view).
      const me = race.runners[p.id], L = PD.CFG.race.length, rank = ids.indexOf(p.id) + 1, gate = h.GATES[(p.lane - 1) % 10];
      const self = Object.keys(p.items).filter((k) => PD.ITEMS[k].use === 'self');
      const skill = (arg, k, name, sub, off) => '<button class="skill" data-act="useSelf" data-arg="' + arg + '"' + (off ? ' disabled' : '') + '>' + ART.img(k, 64, ';border-radius:10px;background:' + ART.tint(k)) + '<b>' + name + '</b><small>' + sub + '</small></button>';
      const skills = self.map((k) => skill(k, k, PD.ITEMS[k].name, left(k) > 0 ? 'เหลือ ' + left(k) : 'ใช้แล้ว', !run || left(k) <= 0))
        .concat(p.ults.map((x) => skill('ult:' + x, x, PD.ULTS[x].name, p.ultUsed[x] ? 'ใช้แล้ว' : x === 'shuffle' && chaosLock ? 'ล็อก 10 วิท้าย' : 'ULTIMATE', !run || p.ultUsed[x] || (x === 'shuffle' && chaosLock))));
      return '<div class="rtop"><span class="gate num" style="background:' + gate[0] + ';color:' + gate[1] + '">' + p.lane + '</span><span class="rwho"><b>อันดับ <span class="num">' + rank + '</span>/10</b><small class="num">' + Math.round(me.dist) + ' / ' + L + ' ม.</small></span><span class="rtime num" data-live="timer"></span></div>' +
        '<div class="field" aria-label="ระยะทาง ' + Math.round(me.dist) + ' จาก ' + L + ' เมตร"><i style="width:' + me.dist / L * 100 + '%"></i>' +
          ids.filter((id) => id !== p.id).map((id) => '<span class="dot" style="left:' + race.runners[id].dist / L * 100 + '%;background:' + h.GATES[(R().player(id).lane - 1) % 10][0] + '"></span>').join('') +
          '<span class="me num" style="left:' + me.dist / L * 100 + '%;background:' + gate[0] + ';color:' + gate[1] + '">' + p.lane + '</span><span class="flag"></span></div>' +
        (skills.length ? '<div class="skills">' + skills.join('') + '</div>' : '') + '<div class="runslot" data-runslot></div>';
    }
    const sup = [], dis = [];
    const free = R().freeLeft(p);
    if (free > 0) { sup.push(['free:support', 'CHEER ฟรี ×' + free, '+0.5% นาน 6 วิ']); dis.push(['free:sabotage', 'BANANA ฟรี ×' + free, '-0.5% นาน 5 วิ']); }
    for (const k of Object.keys(p.items)) { const it = PD.ITEMS[k]; if (it.use === 'target' && left(k) > 0) (it.type === 'support' ? sup : dis).push([k, it.name + ' ×' + left(k), it.desc]); }
    const CHAOS = ['jitter', 'ink']; // aimed ults that mess with a racer go under DISRUPT
    for (const x of p.ults) if (!p.ultUsed[x] && PD.ULTS[x].target) (CHAOS.includes(x) ? dis : sup).push(['ult:' + x, PD.ULTS[x].name, PD.ULTS[x].desc]);
    const tgt = u.raceTarget && race.runners[u.raceTarget], mode = u.raceMode, list = mode === 'sabotage' ? dis : sup;
    return '<p class="kicker">Non-Racer · ช่วยหรือป่วนก็ได้ · เหลือ <span class="num" data-live="timer"></span></p><h1 class="ptitle">' + (tgt ? 'เลน ' + R().player(u.raceTarget).lane + ' ' + h.esc(h.nick(u.raceTarget)) : 'แตะการ์ดม้าเป้าหมาย') + '</h1>' +
      (tgt ? '<div class="grid2"><button class="sup' + (mode === 'support' ? ' on' : '') + '" data-act="raceMode" data-arg="support"' + (sup.length ? '' : ' disabled') + '>SUPPORT<small>' + sup.length + ' อย่าง</small></button><button class="dis' + (mode === 'sabotage' ? ' on' : '') + '" data-act="raceMode" data-arg="sabotage"' + (dis.length ? '' : ' disabled') + '>DISRUPT<small>' + dis.length + ' อย่าง</small></button></div>' +
        (mode ? '<div class="uselist">' + list.map(([k, n, d]) => '<button data-act="useOn" data-arg="' + k + '"' + (run ? '' : ' disabled') + '><b>' + n + '</b><small>' + d + '</small></button>').join('') + '</div>' : '') : '') +
      horseCards(race, u.raceTarget) + (p.ults.includes('shuffle') ? ult('shuffle', chaosLock) : '') + (p.ults.includes('tornado') ? ult('tornado', false) : '');
  }
  V.player = () => {
    const h = H(), st = R().step(), p = h.player(), u = h.ui;
    let body;
    if (!p) body = joinView();
    else if (!u.avDone && !p.avatar && !R().past('moscow')) body = avatarView(p);
    else if (st.kind === 'talk' && st.phase !== 'conclusion') body = talkView(p, st); // the end-of-class talk keeps the score receipt on the phone
    else if (!p.crit && st.kind === 'criteria') body = critView(p);
    else if (PD.GAME_IDS.includes(st.phase)) {
      const g = st.phase;
      body = st.kind === 'scenario' ? scenarioView(g, p) : st.kind === 'task' ? taskView(g, p) : st.kind === 'market' ? marketView(g, p) : revealView(g, p);
    } else if (st.kind === 'top10') body = '<p class="derby">YOUR PRIORITY. YOUR STRATEGY. NOW THE DERBY BEGINS.</p>' + summary(p) + '<div class="score"><div class="big">' + p.rank + '</div><div>อันดับจาก ' + (R().s.playerCount || R().list().length) + ' คน</div></div>' + statusCard(p) + walletCard(p);
    else if (st.phase === 'shop') body = shopView(p, st);
    else if (st.kind === 'auctionBrief' || st.kind === 'auctionMid') body = '<h1 class="ptitle">' + (st.kind === 'auctionMid' ? 'ต่อไป Supporter Auction' : 'ประมูล 2 เฟส') + '</h1>' + walletCard(p) +
      '<div class="mysteryp"><span class="q">?</span><b>ของประมูลเป็นความลับ</b><span>เปิดทีละชิ้น ไม่รู้ว่ามีอะไรและมีกี่ชิ้น</span></div>' +
      '<div class="look"><b>' + (st.kind === 'auctionMid' || p.status === 'nonracer' ? 'ผู้ช่วย' : 'Top 10') + '</b><span>' + (p.status === 'racer' ? 'รอบแรกเป็นของคุณ · ชนะได้หลายชิ้นถ้า Gold พอ' : 'รอบสองเป็นของคุณ · ของป่วนสุดเพี้ยนรออยู่') + '</span></div>';
    else if (st.kind === 'lot') body = lotView(p);
    else if (st.kind === 'auctionWrap') body = '<h1 class="ptitle">ผลประมูล</h1>' + R().s.sold.map((x) => '<div class="card row" style="justify-content:space-between"><b>' + PD.ULTS[x.lot].name + '</b><span>' + (x.id ? h.esc(h.nick(x.id)) + ' · ' + x.price + ' G' : 'ไม่มีผู้ประมูล') + '</span></div>').join('') + walletCard(p);
    else if (st.kind === 'raceBrief') body = '<p class="kicker">RACER LOBBY · ประตูเปิดใน <span class="num" data-live="timer"></span></p><h1 class="ptitle">เตรียมเข้าเกต</h1>' + statusCard(p) + inventory(p) +
      (p.status === 'racer' ? (p.ready ? '<div class="toast good">พร้อมแข่งแล้ว รอประตูเปิด</div>' : '<button class="primary" data-act="ready">พร้อมแข่ง</button>') + '<div class="look"><b>RUN</b><span>เริ่มแข่งแล้วกดรัว ๆ</span></div>' : '<div class="look"><b>เลือกม้า</b><span>แตะม้า → SUPPORT หรือ DISRUPT → แตะไอเทม</span></div>');
    else if (st.phase === 'race') body = raceView(p, st);
    else if (st.phase === 'conclusion') body = '<h1 class="ptitle">สรุปของ ' + h.esc(p.nick) + '</h1>' + summary(p) + statusCard(p);
    else body = lobby(p, st);
    return '<div class="phone">' + hud(p) + '<div class="pbody">' + toast(p) + body + '</div></div>';
  };

  // ---------- actions ----------
  V.initPlayer = () => {
    const h = H(), a = h.A;
    h.bind.nick = (v) => { h.ui.nick = v; };
    h.bind.role = (v) => { h.ui.role = v; };
    h.LIVE.len = (el) => PD.charLen(h.ui[el.dataset.arg]);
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
    const g = () => h.room.step().phase, pk = () => h.room.pack(h.player(), g());
    // Saves the draft as soon as all 4 cards are placed (and again after every change), then moves on.
    const save = (game) => { const x = h.ui.placed[game], k = pk(); if (k.cards.every((c) => isSet(game, x[c.id]))) return h.call('submitTask', [game, x], 'บันทึกแล้ว'); h.render(); };
    const nextAt = (game, from) => { const x = h.ui.placed[game], cs = pk().cards, p = h.player(); for (let k = 1; k <= 4; k++) { const i = (from + k) % 4; if (!isSet(game, x[cs[i].id])) return i; } return p.games[game] && p.games[game].pick ? 'done' : 'star'; };
    // Kano slider (change event gives the value) or a face button (value in the arg): id:side[:level]. Moving on is a separate tap.
    const kanoPut = (arg) => { const [id, side, k] = arg.split(':'), x = h.ui.placed.kano; x[id] = (x[id] || [null, null]).slice(); x[id][+side] = LV5[+k][0]; };
    a.kanoSet = (v, el) => { kanoPut(el && el.tagName === 'INPUT' ? el.dataset.arg + ':' + v : v); save('kano'); };
    // While the thumb moves: pick the answer and light its face right away (no re-render, that would drop the drag). Release saves it.
    h.bind.kanoSlide = (v, el) => { kanoPut(el.dataset.arg + ':' + v); const box = el.closest('.kbig'); box.classList.remove('unset'); el.style.setProperty('--kc', LV5[+v][2]);
      box.querySelectorAll('.kf').forEach((b, j) => { b.classList.toggle('on', j === +v); b.setAttribute('aria-pressed', j === +v); }); };
    a.nextCard = () => { const game = g(); h.ui.ci[game] = nextAt(game, h.ui.ci[game]); h.render(); };
    a.atk = (k) => { h.ui.atk = k; h.render(); };
    a.goCard = (v) => { h.ui.ci[g()] = v === 'star' || v === 'done' ? v : +v; h.render(); };
    a.put = (k) => { const game = g(), i = h.ui.ci[game], c = pk().cards[i], x = h.ui.placed[game]; if (!c) return;
      if (k === 'M' && pk().cards.filter((y) => x[y.id] === 'M' && y.id !== c.id).length >= pk().gate) return h.res({ err: 'MUST เต็มแล้ว (' + pk().gate + ' ใบ) เปลี่ยนใบอื่นออกก่อน' });
      x[c.id] = k; h.ui.ci[game] = nextAt(game, i); save(game); };
    // WSJF: tapping a job gives it the next free place; tapping it again removes it and closes the gap.
    a.order = (id) => { const game = g(), x = h.ui.placed[game];
      if (x[id] !== undefined) { const k = x[id]; delete x[id]; for (const c of Object.keys(x)) if (x[c] > k) x[c]--; }
      else x[id] = Object.keys(x).length;
      if (Object.keys(x).length === 4) h.ui.ci[game] = nextAt(game, 0); save(game); };
    a.pick1 = async (id) => { const game = g(), r = await h.call('submitPick', [game, id], 'เลือกการ์ดเด็ดแล้ว'); if (r && r.ok) { h.ui.ci[game] = 'done'; h.render(); } };
    a.mbuy = async (arg) => { const [k, t] = arg.split(':'); const r = await h.call('market', [k, t || null]); if (!r || !r.ok) return; const M = PD.MARKET[k];
      h.fx(k === 'plus' ? 'buff' : k === 'guard' ? 'block' : r.hits ? 'atk' : 'block', k === 'plus' ? '+1 คะแนน' : k === 'guard' ? 'SHIELD ON' : r.hits ? M.name + '! โดน ' + r.hits + ' คน' : 'โดนโล่กันไว้'); };
    a.shopTab = (v) => { h.ui.shopTab = v; h.render(); };
    a.buy = (k) => h.call('buy', [k]); // the result arrives as a note a moment later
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
