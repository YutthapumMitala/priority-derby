// Player phone view. Pure render from room state + local drafts (H.ui). Actions are registered on H.A.
{
  const V = window.V = window.V || {};
  const H = () => window.H;
  const ART = window.PDART;
  const GAME_NO = { moscow: 1, kano: 2, evc: 3, wsjf: 4 };
  const ROLE_EX = ['ลิงแม่ลูกอ่อน', 'พนักงานเซเว่น', 'เจ้าของฟาร์มม้า', 'นักเดิมพันมืออาชีพ', 'ผู้จัดการสนามแข่ง', 'สัตวแพทย์', 'นักธุรกิจ', 'นักศึกษา'];
  const KEYLABEL = {
    moscow: (k) => ({ M: 'ต้องมี', S: 'ควรมี', C: 'มีก็ดี', W: 'ยังไม่ทำรอบนี้' }[k] || '-'),
    kano: (k) => ({ M: 'ต้องมี', O: 'ยิ่งมากยิ่งดี', A: 'ดึงดูดใจ', I: 'ไม่มีผล', R: 'ไม่ต้องการ' }[k] || '-'),
    evc: (k) => Array.isArray(k) ? 'คุณค่า' + ['ต่ำ', 'กลาง', 'สูง'][k[0]] + ' · ภาระ' + ['น้อย', 'กลาง', 'มาก'][k[1]] : '-',
    wsjf: (k) => k == null ? '-' : PD.GAMES.wsjf.slots[k]
  };
  const q = (g, p) => PD.GAMES[g].question.replace('{role}', p.role);

  function hud(p) {
    const h = H(), R = h.room;
    if (!p) return '<div class="hud"><div class="who"><b>ยังไม่เข้าห้อง</b><span>ห้อง DERBY-7Q</span></div><span class="pill s num" data-live="timer"></span></div>';
    const gold = p.budget ? '<span class="pill g num" title="Gold ที่เหลือ">' + R.wallet(p) + ' G</span>' : '';
    return '<div class="hud">' + h.avatar(p.avatar, p.lane || '', 40) + '<div class="who"><b>' + h.esc(p.nick) + '</b><span>' + h.esc(p.role) + '</span></div>' +
      '<span class="pill s num" title="คะแนนเรียนรู้ + โบนัส">' + R.total(p) + '</span>' + gold + '</div>';
  }
  function toast(p) {
    const h = H(), m = h.ui.msg, R = h.room;
    let out = m ? '<div class="toast ' + m.tone + '" role="status">' + h.esc(m.text) + '</div>' : '';
    const n = p && p.notes[p.notes.length - 1];
    if (n && R.s.t - n.t < 6000 * Math.max(1, h.speed)) out += '<div class="toast ' + (n.tone === 'good' ? 'good' : n.tone === 'bad' ? 'bad' : 'info') + '" role="status">' + h.esc(n.text) + '</div>';
    return out;
  }
  const stepsBar = (n) => '<div class="steps" aria-label="ขั้นที่ ' + n + ' จาก 4">' + [1, 2, 3, 4].map((i) => '<span class="' + (i <= n ? 'd' : '') + '"></span>').join('') + '</div>';

  // ---------- registration ----------
  function joinView() {
    const h = H(), u = h.ui;
    if (h.room.past('top10')) return '<div class="card">ห้องนี้เลยช่วงลงทะเบียนแล้ว ดูจอโปรเจกเตอร์ได้เลย</div>';
    if (!u.joinStep) return stepsBar(1) + '<p class="kicker">ขั้นที่ 1 จาก 4 · ชื่อเล่น</p><h1 class="ptitle">เรียกคุณว่าอะไรดี</h1>' +
      '<label class="f">ชื่อเล่น <span class="muted">(<span data-live="len" data-arg="nick"></span>/12)</span><input class="t" id="nick" data-bind="nick" maxlength="12" autocomplete="nickname" spellcheck="false"></label>' +
      '<p class="muted" style="margin:0">ชื่อนี้ขึ้นบนกระดานคะแนนและจอโปรเจกเตอร์</p><button class="primary" data-act="nickNext">ต่อไป</button>';
    return stepsBar(2) + '<p class="kicker">ขั้นที่ 2 จาก 4 · บทบาท</p><h1 class="ptitle">คุณคือใครในสนามนี้</h1>' +
      '<label class="f">บทบาทของคุณ <span class="muted">(<span data-live="len" data-arg="role"></span>/40)</span><input class="t" id="role" data-bind="role" maxlength="40" placeholder="พิมพ์อะไรก็ได้"></label>' +
      '<div><p class="muted" style="margin:0 0 6px;font-size:13px">ไม่มีไอเดีย แตะยืมได้</p><div class="row">' + ROLE_EX.map((r) => '<button class="mini" style="width:auto;border-radius:var(--r-full)" data-act="roleEx" data-arg="' + h.esc(r) + '">' + h.esc(r) + '</button>').join('') + '</div></div>' +
      '<p class="muted" style="margin:0;font-size:14px">บทบาทไม่มีผลต่อคะแนน แต่จะถูกใส่ในคำถามปลายเปิดของทุกเกม และขึ้นบน Role Wall</p>' +
      '<div class="row"><button data-act="nickBack">ย้อนกลับ</button><button class="primary" style="flex:1;width:auto" data-act="join">ต่อไป เลือกเกณฑ์</button></div>';
  }
  function critView(p) {
    const h = H(), u = h.ui;
    return stepsBar(3) + '<p class="kicker">ขั้นที่ 3 จาก 4 · เกณฑ์ (×3 ×2 ×1)</p><h1 class="ptitle">อะไรสำคัญกับคุณที่สุด</h1>' +
      '<p class="muted" style="margin:0">แตะเรียง 3 อันดับ ไม่มีถูกผิด เกณฑ์นี้คิดเป็น 80% ของคะแนนทุกเกม และล็อกก่อนเกมแรก</p>' +
      PD.CRIT.map((c) => { const i = u.picks.indexOf(c); return '<button class="cardbtn' + (i >= 0 ? ' on' : '') + '" aria-pressed="' + (i >= 0) + '" data-act="pick" data-arg="' + c + '"><span class="no" style="background:' + (i >= 0 ? 'var(--p2)' : 'var(--line)') + '">' + (i >= 0 ? i + 1 : '') + '</span><span><b style="display:block">' + PD.CRIT_TH[c] + ' <span class="muted" style="font-weight:500;font-size:12px">' + PD.CRIT_EN[c] + '</span></b><span class="muted" style="font-size:13px;font-weight:500">' + PD.CRIT_DESC[c] + '</span></span></button>'; }).join('') +
      '<button class="primary" data-act="critOk"' + (u.picks.length === 3 ? '' : ' disabled') + '>' + (u.picks.length === 3 ? 'ยืนยันเกณฑ์' : 'เลือกอีก ' + (3 - u.picks.length) + ' ข้อ') + '</button>';
  }
  function avPreview(a, pose) { // preview before saving; nothing is sent until avOk
    const D = window.PDCHAR;
    if (pose === 'run') return '<img src="' + D.spriteUrl(a, 7, 'run') + '" width="240" height="272" alt="ตัวละครท่าวิ่ง">';
    if (pose === 'full') return '<img src="' + D.url(a, 'full') + '" width="140" height="429" alt="ตัวละครเต็มตัว">';
    return '<img src="' + D.url(a, 'main') + '" width="220" height="385" alt="ตัวละครครึ่งตัว">';
  }
  function avatarView(p) {
    const h = H(), a = h.ui.av, D = window.PDCHAR;
    const sw = (key, arr, label) => '<div><b style="font-size:14px">' + label + '</b><div class="row" style="margin-top:6px">' + arr.map((c, i) => '<button class="swatch' + (a[key] === i ? ' on' : '') + '" aria-label="' + label + ' ' + (i + 1) + '" aria-pressed="' + (a[key] === i) + '" style="background:' + c + '" data-act="av" data-arg="' + key + ':' + i + '"></button>').join('') + '</div></div>';
    const txt = (key, arr, label) => '<div><b style="font-size:14px">' + label + '</b><div class="row" style="margin-top:6px">' + arr.map((t, i) => '<button class="' + (a[key] === i ? 'on' : '') + '" aria-pressed="' + (a[key] === i) + '" data-act="av" data-arg="' + key + ':' + i + '">' + t + '</button>').join('') + '</div></div>';
    return stepsBar(4) + '<p class="kicker">ขั้นที่ 4 จาก 4 · แต่งตัวละคร</p><h1 class="ptitle">นักแข่งของ ' + h.esc(p.nick) + '</h1>' +
      '<div class="card academy" style="display:flex;flex-direction:column;align-items:center">' + avPreview(a, h.ui.pose) +
      '<div class="row">' + [['idle', 'ครึ่งตัว'], ['full', 'เต็มตัว'], ['run', 'ท่าวิ่ง']].map(([k, t]) => '<button class="' + (h.ui.pose === k ? 'on' : '') + '" aria-pressed="' + (h.ui.pose === k) + '" data-act="pose" data-arg="' + k + '">' + t + '</button>').join('') + '</div></div>' +
      sw('hair', D.HAIR, 'สีผม') + txt('style', D.STYLE_TH, 'ทรงผม') + sw('silk', D.SILK, 'สีประจำตัว (ริบบิ้น ดวงตา เบอร์)') + txt('pattern', D.PATTERN_TH, 'ลายชุด') + txt('acc', D.ACC_TH, 'เครื่องประดับ') +
      '<button class="primary" data-act="avOk">เข้าห้อง Workshop</button>';
  }

  // ---------- game screens ----------
  function placedDraft(g, p) {
    const u = H().ui, gs = p.games[g];
    if (!u.placed[g]) u.placed[g] = gs && gs.placed ? JSON.parse(JSON.stringify(gs.placed)) : {};
    return u.placed[g];
  }
  function cardTags(g, c) {
    const I = (k, s) => ART.icon(k, s || 12);
    if (g === 'evc') return '<span class="tag v">' + I('star') + 'ประโยชน์ ' + c.tags.benefit + '</span><span class="tag v">' + I('warn') + 'ไม่ทำโดนปรับ ' + c.tags.penalty + '</span><span class="tag">' + I('purse') + 'ต้นทุน ' + c.tags.cost + '</span><span class="tag">' + I('riskshield') + 'เสี่ยง ' + c.tags.risk + '</span>';
    if (g === 'wsjf') return '<span class="tag r">' + I('hourglass') + 'รอแล้วเสียหาย ' + c.tags.delay + '</span><span class="tag y">' + I('calendar') + 'เส้นตาย ' + c.tags.deadline + '</span><span class="tag r">' + I('warn') + 'ถ้าช้า: ' + c.tags.loss + '</span><span class="tag">' + I('box', ART.SIZE[c.tags.size] || 14) + 'งาน' + c.tags.size + '</span><span class="tag y">' + I('clock') + c.tags.urgency + '</span>';
    return '';
  }
  function trayBtn(g, c, i, d) {
    const h = H(), sel = h.ui.sel === c.id, placed = d[c.id] !== undefined;
    return '<div class="acard' + (sel ? ' on' : '') + (placed ? ' placed' : '') + '" data-card="' + c.id + '">' +
      '<span class="art" data-drag="' + c.id + '" data-act="sel" data-arg="' + c.id + '">' + ART.frame(c.id, 160) + '<span class="no">' + (i + 1) + '</span></span>' +
      '<button class="bd" data-act="sel" data-arg="' + c.id + '" aria-pressed="' + sel + '"><b>' + h.esc(c.name) + '</b><span class="ds">' + h.esc(c.desc || '') + '</span>' +
      (cardTags(g, c) ? '<span class="tags">' + cardTags(g, c) + '</span>' : '') + (placed ? '<span class="tag v">วางแล้ว · ' + KEYLABEL[g](d[c.id]) + '</span>' : '') + '</button></div>';
  }
  function taskView(g, p) {
    const h = H(), G = PD.GAMES[g], d = placedDraft(g, p), done = p.games[g] && p.games[g].placed;
    let ui = '';
    if (g === 'moscow') {
      ui = '<div class="deck">' + G.cards.filter((c) => d[c.id] === undefined).map((c) => trayBtn(g, c, G.cards.indexOf(c), d)).join('') + '</div>' +
        '<div class="grid2">' + G.buckets.map(([k, th]) => {
          const items = G.cards.filter((c) => d[c.id] === k);
          const gate = k === 'M' ? ' · รับ ' + G.gate + ' ใบ' : '';
          return '<div class="bucket" data-drop="drop:' + k + '" style="' + (k === 'M' ? 'box-shadow:0 0 0 2.5px var(--p2)' : '') + '"><button class="hd" data-act="drop" data-arg="' + k + '" aria-label="วางในช่อง ' + th + '"><span class="letter">' + k + '</span><span class="bicon">' + ART.icon(ART.BUCKET[k], 18) + '</span><span><b style="display:block;font-size:14px">' + th + '</b><span class="muted" style="font-size:12px;font-weight:500">' + items.length + ' ใบ' + gate + '</span></span></button>' +
            items.map((c) => '<div class="row" data-card="' + c.id + '" style="flex-wrap:nowrap;gap:4px">' + '<span class="thumb" data-drag="' + c.id + '" style="background:' + ART.tint(c.id) + '">' + ART.img(c.id, 40) + '</span>' + '<button class="mini" data-act="unplace" data-arg="' + c.id + '">' + (G.cards.indexOf(c) + 1) + ' ' + h.esc(c.name) + '</button></div>').join('') + '</div>';
        }).join('') + '</div>';
    } else if (g === 'kano') {
      ui = G.cards.map((c, i) => {
        const f = h.ui.flip[c.id];
        const front = '<button class="flip' + (f ? ' back' : '') + '" data-act="flip" data-arg="' + c.id + '" aria-label="พลิกการ์ด ' + (i + 1) + '">' +
          (f ? '<b>' + h.esc(c.name) + '</b><span class="said y">ถ้ามีฟีเจอร์นี้ ผู้ใช้ส่วนใหญ่ตอบ <b>"' + PD.KANO_ANS_TH[c.interview[0]] + '"</b></span><span class="said n">ถ้าไม่มี ผู้ใช้ส่วนใหญ่ตอบ <b>"' + PD.KANO_ANS_TH[c.interview[1]] + '"</b></span>'
            : '<span class="kf">' + ART.frame(c.id, 160) + '<span class="kt"><span class="num" style="color:var(--np1);font-size:13px">การ์ด ' + (i + 1) + ' / 4</span><b style="font-size:19px">' + h.esc(c.name) + '</b><span style="font-size:13px;color:var(--nmuted)">' + h.esc(c.desc || '') + '</span><span style="font-size:13px;color:var(--nmuted)">แตะเพื่อพลิกดูผลสัมภาษณ์</span></span></span>') + '</button>';
        const cats = f ? '<div class="row" role="radiogroup" aria-label="หมวด Kano การ์ด ' + (i + 1) + '">' + G.buckets.map(([k, th]) => '<button role="radio" aria-checked="' + (d[c.id] === k) + '" class="mini' + (d[c.id] === k ? ' on' : '') + '" style="width:auto" data-act="kano" data-arg="' + c.id + ':' + k + '">' + th + '</button>').join('') + '</div>' : '';
        return '<div style="display:flex;flex-direction:column;gap:6px">' + front + cats + '</div>';
      }).join('');
    } else if (g === 'evc') {
      const cells = [];
      for (let v = 2; v >= 0; v--) {
        cells.push('<span style="display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--p1)">' + ['ต่ำ', 'กลาง', 'สูง'][v] + '</span>');
        for (let b = 0; b <= 2; b++) {
          const items = G.cards.filter((c) => Array.isArray(d[c.id]) && d[c.id][0] === v && d[c.id][1] === b);
          cells.push('<button data-act="cell" data-arg="' + v + ':' + b + '" data-drop="cell:' + v + ':' + b + '" aria-label="คุณค่า' + ['ต่ำ', 'กลาง', 'สูง'][v] + ' ภาระ' + ['น้อย', 'กลาง', 'มาก'][b] + '" style="' + (v === 2 && b === 0 ? 'background:var(--p3)' : '') + '">' + items.map((c) => '<span class="no" style="width:28px;height:28px;border-radius:var(--r-s);background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center" class="num">' + (G.cards.indexOf(c) + 1) + '</span>').join('') + '</button>');
        }
      }
      ui = '<div class="deck">' + G.cards.map((c, i) => trayBtn(g, c, i, d)).join('') + '</div>' +
        '<div><div class="row muted" style="justify-content:space-between;font-size:12px;font-weight:700"><span>แกนตั้ง: คุณค่า (ประโยชน์ + ค่าปรับ)</span><span>มุมฟ้า = คุ้มสุด</span></div><div class="mx" style="margin-top:6px">' + cells.join('') +
        '<span></span><span class="muted" style="text-align:center;font-size:11px;font-weight:700">ภาระน้อย</span><span class="muted" style="text-align:center;font-size:11px;font-weight:700">ภาระกลาง</span><span class="muted" style="text-align:center;font-size:11px;font-weight:700">ภาระมาก</span></div></div>';
    } else {
      ui = '<div class="deck">' + G.cards.map((c, i) => trayBtn(g, c, i, d)).join('') + '</div>' + G.slots.map((s, k) => {
        const c = G.cards.find((x) => d[x.id] === k);
        return '<button class="cardbtn" data-act="slot" data-arg="' + k + '" data-drop="slot:' + k + '" style="border-left:6px solid ' + ['#d42a24', '#f47a20', '#0f7588', '#4a5c62'][k] + '"><span style="width:92px;flex:none;font-size:13px">' + s + '</span><span style="flex:1">' + (c ? '<b>' + (G.cards.indexOf(c) + 1) + ' ' + h.esc(c.name) + '</b>' : '<span class="muted">' + (h.ui.sel ? 'แตะเพื่อวางการ์ดที่เลือก' : 'ว่าง') + '</span>') + '</span></button>';
      }).join('');
    }
    const n = G.cards.filter((c) => d[c.id] !== undefined).length;
    return head(g, 'ภารกิจหลัก', G.scenario) + (g === 'kano' ? '' : '<p class="muted" style="margin:0;font-size:12.5px">ลากรูปการ์ดไปวาง หรือแตะการ์ดแล้วแตะช่อง · ปัดซ้ายขวาเพื่อดูการ์ดครบ 4 ใบ</p>') + ui +
      '<button class="primary" data-act="sendTask" data-arg="' + g + '">' + (done ? 'ส่งใหม่ (แก้ได้จนหมดเวลา)' : 'ส่งภารกิจ · วางแล้ว ' + n + '/4') + '</button>' +
      (done ? '<div class="toast good">ส่งแล้ว รอช่วงจัดอันดับตามเกณฑ์</div>' : '');
  }
  function head(g, step, sub) {
    return '<p class="kicker">เกม ' + GAME_NO[g] + '/4 · ' + step + ' · เหลือ <span class="num" data-live="timer"></span></p><h1 class="ptitle">' + PD.GAMES[g].title + '</h1>' + (sub ? '<p class="muted" style="margin:0;font-size:14px">' + sub + '</p>' : '');
  }
  function rankView(g, p) {
    const h = H(), G = PD.GAMES[g], u = h.ui, r = u.rank[g] || (u.rank[g] = (p.games[g] && p.games[g].ranking) ? p.games[g].ranking.slice() : []);
    const done = p.games[g] && p.games[g].ranking;
    if (!p.crit) return head(g, 'จัดอันดับ') + '<div class="card">คุณยังไม่ได้เลือกเกณฑ์ จึงจัดอันดับรอบนี้ไม่ได้ (ได้ 0 จาก 8)</div>';
    return head(g, 'จัดอันดับตามเกณฑ์ของคุณ', 'เลือก 3 จาก 4 การ์ดที่ตรงกับเกณฑ์ของคุณที่สุด เรียงอันดับ 1 ถึง 3 ส่วนนี้คิด 8 จาก 10 คะแนน') +
      '<div class="card night" style="background:var(--ink)"><div style="font-size:12px;color:var(--nmuted)">เกณฑ์ของคุณในฐานะ ' + h.esc(p.role) + '</div><div style="margin-top:4px">' + h.critChips(p.crit) + '</div></div>' +
      G.cards.map((c) => { const i = r.indexOf(c.id); return '<button class="cardbtn' + (i >= 0 ? ' on' : '') + '" aria-pressed="' + (i >= 0) + '" data-act="rankPick" data-arg="' + c.id + '"><span class="no" style="border-radius:50%;background:' + (i >= 0 ? 'var(--p2)' : 'var(--line)') + '">' + (i >= 0 ? i + 1 : '') + '</span><span class="thumb" style="background:' + ART.tint(c.id) + '">' + ART.img(c.id, 56) + '</span><span style="flex:1;display:flex;flex-direction:column;gap:4px"><span>' + h.esc(c.name) + '</span>' + ART.clues(c) + '</span>' + (i >= 0 ? '<span class="tag y">Priority ' + (i + 1) + '</span>' : '') + '</button>'; }).join('') +
      '<p class="muted" style="margin:0;font-size:12.5px">สัญลักษณ์ใต้ชื่อการ์ดคือจุดเด่นของการ์ดนั้น ชื่อเกณฑ์จะเฉลยหลังส่ง</p>' +
      '<button class="primary" data-act="sendRank" data-arg="' + g + '"' + (r.length === 3 ? '' : ' disabled') + '>' + (r.length === 3 ? (done ? 'ส่งใหม่' : 'ยืนยันอันดับ') : 'เลือกอีก ' + (3 - r.length) + ' ใบ') + '</button>' +
      (done ? '<div class="toast good">ส่งแล้ว</div>' : '');
  }
  function openView(g, p) {
    const h = H(), gs = p.games[g];
    const sent = gs && gs.answer;
    return head(g, 'คำถามปลายเปิด', 'ไม่มีถูกผิด คำตอบไม่ถูกให้คะแนนอัตโนมัติ Host อาจเลือกขึ้นจอ') +
      '<div class="card" style="font-weight:600;line-height:1.55">' + h.esc(q(g, p)) + '</div>' +
      '<div class="card night" style="background:var(--ink)"><div class="row" style="justify-content:space-between"><b style="color:var(--ngold)">QUICK INSIGHT BONUS +0.5</b><span class="num">เหลือ <span data-live="bonusLeft"></span> ช่อง</span></div>' +
      '<div class="track" style="margin-top:8px;background:var(--night3)"><i data-live-w="bonusBar" style="background:var(--ngold)"></i></div><div style="font-size:12px;color:var(--nmuted);margin-top:4px"><span data-live="bonusSec"></span> · 10 คนแรกที่ส่งคำตอบ 20 ตัวอักษรขึ้นไป</div></div>' +
      (sent ? '<div class="card"><b>คำตอบของคุณ</b><p style="margin:6px 0 0">' + h.esc(gs.answer) + '</p></div>' + (gs.bonus ? '<div class="toast good">ได้โบนัส +0.5 แล้ว</div>' : '<div class="toast info">ส่งแล้ว ' + (R().s.games[g].bonus.length >= 10 ? 'โบนัสเต็มก่อน' : 'กำลังตรวจลำดับโบนัส') + '</div>')
        : '<label class="f">คำตอบของคุณ <span class="muted">(<span data-live="len" data-arg="ans:' + g + '"></span>/180 · อย่างน้อย 20)</span><textarea class="t" id="ans-' + g + '" data-bind="ans" data-arg="' + g + '" maxlength="180"></textarea></label><button class="primary" data-act="sendAns" data-arg="' + g + '">ส่งคำตอบ</button>');
  }
  const R = () => H().room;
  function revealView(g, p) {
    const h = H(), G = PD.GAMES[g], gs = p.games[g] || {};
    const checks = PD.techniqueChecks(g, gs.placed);
    let crit = null; if (gs.ranking && p.crit) crit = PD.criteriaScore(gs.ranking, G.cards, p.crit);
    const name = (id) => G.cards.find((c) => c.id === id).name;
    const tot = Math.round((gs.tech + gs.crit + (gs.bonus || 0)) * 10) / 10;
    return head(g, 'เฉลย') +
      '<div class="score"><div style="text-align:center"><div class="big">' + tot + '</div><div style="font-size:12px;color:var(--nmuted)">คะแนนรอบนี้</div></div><div style="flex:1;font-size:14px;display:flex;flex-direction:column;gap:4px">' +
      '<div class="row" style="justify-content:space-between"><span>ตรงเกณฑ์ตัวเอง</span><b class="num">' + gs.crit + '/8</b></div><div class="track" style="background:var(--night3)"><i style="width:' + gs.crit / 8 * 100 + '%;background:var(--ngold)"></i></div>' +
      '<div class="row" style="justify-content:space-between"><span>เทคนิค</span><b class="num">' + gs.tech + '/2</b></div><div class="track" style="background:var(--night3)"><i style="width:' + gs.tech / 2 * 100 + '%;background:var(--np1)"></i></div>' +
      '<div class="row" style="justify-content:space-between"><span>Quick Insight Bonus</span><b class="num">+' + (gs.bonus || 0) + '</b></div></div></div>' +
      '<div class="card"><b>ตรงเกณฑ์ของคุณ ' + gs.crit + '/8</b>' + (crit ? '<p class="muted" style="margin:4px 0 8px;font-size:13px">ลำดับที่ดีที่สุดสำหรับเกณฑ์ของคุณ (ตัวเลข = ความตรงเกณฑ์) การ์ดที่เท่ากันสลับกันได้ไม่เสียคะแนน</p>' +
        '<div class="grid2" style="font-size:13.5px"><div><b>ลำดับดีที่สุด</b>' + crit.order.slice(0, 3).map((o, i) => '<div>' + (i + 1) + '. ' + h.esc(name(o.id)) + ' <span class="num muted">(' + o.fit + ')</span></div>').join('') + '</div>' +
        '<div><b>ที่คุณวาง</b>' + gs.ranking.map((id, i) => { const f = crit.order.find((o) => o.id === id).fit; return '<div>' + (i + 1) + '. ' + h.esc(name(id)) + ' <span class="num muted">(' + f + ')</span></div>'; }).join('') + '</div></div>' : '<p class="muted">ไม่ได้ส่งอันดับรอบนี้</p>') + '</div>' +
      '<div class="card"><b>เทคนิค ' + gs.tech + '/2</b><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">' +
      checks.map((x) => { const c = G.cards.find((y) => y.id === x.id); return '<div class="check ' + (x.ok ? 'ok' : 'no') + '"><i aria-label="' + (x.ok ? 'ถูก' : 'ยังไม่ถูก') + '">' + (x.ok ? '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 L5 9 L10 3" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>' : '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3 L9 9 M9 3 L3 9" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>') + '</i><span class="thumb" style="background:' + ART.tint(c.id) + '">' + ART.img(c.id, 44) + '</span><span><b>' + h.esc(c.name) + ' · ' + KEYLABEL[g](x.key) + '</b><br><span class="muted">' + h.esc(c.why) + (x.ok ? '' : ' (คุณวาง ' + KEYLABEL[g](x.got) + ')') + '</span></span></div>'; }).join('') + '</div></div>' +
      '<div class="card"><b>เฉลยสัญลักษณ์คำใบ้</b><div style="display:flex;flex-direction:column;gap:8px;margin-top:8px">' + G.cards.map((c) => '<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><span class="thumb" style="background:' + ART.tint(c.id) + '">' + ART.img(c.id, 44) + '</span><span><b style="font-size:14px">' + h.esc(c.name) + '</b><br>' + ART.cluesNamed(c) + '</span></div>').join('') + '</div></div>';
  }
  // ---------- commerce & race ----------
  function sideView(p) {
    const h = H();
    if (p.status === 'racer') return '<div class="card" style="background:var(--ink);color:#fff"><b style="font-size:20px">คุณติด Top 10</b><p style="margin:4px 0 0">อันดับ ' + p.rank + ' · เลนที่ ' + p.lane + ' · ร้านและการประมูลของคุณคือฝั่ง Racer</p></div>';
    if (p.side) return '<div class="card"><b>อันดับ ' + p.rank + ' · ฝ่าย' + (p.side === 'supporter' ? 'เชียร์ (Supporter)' : 'ป่วน (Saboteur)') + '</b><p class="muted" style="margin:4px 0 0">ล็อกแล้ว ใช้ร้านและการประมูลของ Non-Racer</p></div>';
    return '<div class="card"><b>อันดับ ' + p.rank + ' · เลือกฝ่ายก่อนเปิดร้าน</b><p class="muted" style="margin:4px 0 8px;font-size:14px">เลือกแล้วล็อก แก้ไม่ได้</p><div class="grid2">' +
      '<button data-act="side" data-arg="supporter" style="min-height:96px;text-align:left;padding:10px"><b style="color:var(--buff)">Supporter</b><br><span class="muted" style="font-weight:500;font-size:13px">ช่วยม้าที่คุณเชียร์ ร้าน Cheer, Protection, Support</span></button>' +
      '<button data-act="side" data-arg="saboteur" style="min-height:96px;text-align:left;padding:10px"><b style="color:var(--debuff)">Saboteur</b><br><span class="muted" style="font-weight:500;font-size:13px">ป่วนม้าเป้าหมาย ร้าน Sabotage, Trap, Disrupt</span></button></div></div>';
  }
  function worldView(p) {
    const h = H(), R = h.room, th = p.crit ? PD.themeFor(p.crit) : null;
    const G = R.s.themeOverride || (R.s.global && R.s.global.top);
    const t = th ? h.themeOf(th.main) : null;
    return '<p class="kicker">ออกจากสนามฝึกม้า · เข้าสู่โลกธุรกิจและชีวิตประจำวัน</p><h1 class="ptitle">เส้นทางธีมของคุณ</h1>' +
      (t ? '<div class="card" style="display:flex;gap:12px;align-items:center">' + h.scene(t.scene, 120) + '<div><div class="kicker">ธีมหลัก · ' + PD.CRIT_TH[th.main] + '</div><b style="font-size:18px">' + h.esc(t.name) + '</b><p class="muted" style="margin:2px 0 0;font-size:14px">' + h.esc(t.desc) + '</p></div></div>' +
        '<div class="grid2"><div class="card"><div class="kicker">ข้อจำกัด · ' + PD.CRIT_TH[th.constraint] + '</div><b>' + h.esc(h.themeOf(th.constraint).constraint) + '</b></div><div class="card"><div class="kicker">เหตุการณ์พิเศษ · ' + PD.CRIT_TH[th.event] + '</div><b>' + h.esc(h.themeOf(th.event).event) + '</b></div></div>' : '<div class="card">ไม่มีเกณฑ์ จึงไม่มีธีมส่วนตัว</div>') +
      (G ? '<div class="card" style="background:var(--p3)"><span class="muted" style="font-size:13px">ธีมกลางของห้องบนจอ</span><br><b>' + h.esc(h.themeOf(G).name) + '</b></div>' : '') + (p.status ? sideView(p) : '');
  }
  function allocView(p) {
    const h = H(), R = h.room, g = R.group(p), u = h.ui;
    if (!g) return sideView(p);
    const cats = PD.BUDGET[g];
    if (p.budget) return '<h1 class="ptitle">งบ 100 Gold ของคุณ</h1>' + cats.map(([k, n]) => '<div class="row card" style="justify-content:space-between"><b>' + n + '</b><span class="num">' + p.budget[k] + ' G</span></div>').join('') + '<div class="toast good">ยืนยันแล้ว รอร้านเปิด</div>';
    const b = u.budget[g] || (u.budget[g] = Object.fromEntries(cats.map(([k]) => [k, 25])));
    const sum = cats.reduce((s, [k]) => s + b[k], 0);
    const buys = (k) => Object.values(PD.ITEMS).filter((it) => it.cat === k).map((it) => it.name).join(', ') || 'ประมูล Ultimate และเงินที่เหลือทุกหมวด';
    return '<p class="kicker">Hundred-Dollar Test · ฝั่ง ' + ({ racer: 'Racer', supporter: 'Supporter', saboteur: 'Saboteur' })[g] + ' · เหลือ <span class="num" data-live="timer"></span></p><h1 class="ptitle">แบ่ง 100 Gold</h1>' +
      '<p class="muted" style="margin:0;font-size:14px">กระเป๋าแต่ละใบคือเพดานเงินซื้อของประเภทนั้น เงินที่ไม่ได้ใช้จะรวมเข้า Auction Reserve ตอนประมูล Gold ไม่เกี่ยวกับคะแนนเรียนรู้</p>' +
      cats.map(([k, n]) => '<div class="card"><div class="row" style="justify-content:space-between"><b>' + n + '</b><span class="num" style="font-size:22px">' + b[k] + '</span></div><div class="muted" style="font-size:12.5px">ใช้ซื้อ: ' + buys(k) + '</div><div class="row" style="margin-top:6px">' +
        [-10, -1, 1, 10].map((d) => '<button style="flex:1" data-act="bud" data-arg="' + k + ':' + d + '" aria-label="' + n + ' ' + (d > 0 ? 'เพิ่ม' : 'ลด') + ' ' + Math.abs(d) + '">' + (d > 0 ? '+' : '') + d + '</button>').join('') + '</div></div>').join('') +
      '<div class="card row" style="justify-content:space-between;' + (sum === 100 ? '' : 'box-shadow:0 0 0 2px var(--debuff)') + '"><b>รวม</b><span class="num" style="font-size:22px">' + sum + ' / 100</span></div>' +
      '<button class="primary" data-act="sendBudget"' + (sum === 100 ? '' : ' disabled') + '>' + (sum === 100 ? 'ยืนยันงบ (แก้ไม่ได้)' : (sum > 100 ? 'เกิน ' + (sum - 100) : 'ยังเหลือ ' + (100 - sum)) + ' Gold') + '</button>';
  }
  function shopView(p, st) {
    const h = H(), R = h.room, g = R.group(p);
    if (!g || !p.budget) return '<div class="card">คุณยังไม่ได้จัดสรรงบ จึงซื้อของไม่ได้ เงินทั้งหมดจะไม่มีในรอบนี้</div>';
    const items = Object.entries(PD.ITEMS).filter(([, v]) => v.shop === g);
    const owned = Object.values(p.items).reduce((s, n) => s + n, 0);
    const open = st.kind === 'shopOpen';
    return '<p class="kicker">' + ({ racer: 'RACER SHOP', supporter: 'SUPPORTER SHOP', saboteur: 'SABOTEUR SHOP' })[g] + ' · ' + (open ? 'ปิดใน <span class="num" data-live="timer"></span>' : st.kind === 'shopBrief' ? 'เปิดใน <span class="num" data-live="timer"></span>' : 'ปิดแล้ว') + '</p><h1 class="ptitle">' + (open ? 'ร้านเปิดแล้ว กดเลย' : 'ร้านค้าของฝ่ายคุณ') + '</h1>' +
      '<p class="muted" style="margin:0;font-size:14px">ซื้อได้ ' + owned + '/3 ชิ้น · ซื้อไม่ทันไม่เสียเงิน · ของในร้านอื่นซื้อไม่ได้</p>' +
      items.map(([k, it]) => '<div class="card row" style="flex-wrap:nowrap;align-items:flex-start;gap:12px"><span class="thumb tile" style="background:' + ART.tint(k) + '">' + ART.img(k, 76) + '<b class="cnt num" data-live="stock" data-arg="' + k + '"></b></span><div style="flex:1;min-width:0"><div class="row" style="justify-content:space-between"><b>' + it.name + '</b><span class="num">' + it.price + ' G</span></div><div class="muted" style="font-size:13px">' + it.desc + '</div>' +
        '<div class="row" style="justify-content:space-between;margin-top:6px;font-size:13px"><span>คงเหลือ <b class="num" data-live="stock" data-arg="' + k + '"></b> · กระเป๋า ' + it.cat + ' <b class="num">' + R.left(p, it.cat) + ' G</b>' + (p.items[k] ? ' · มี ' + p.items[k] : '') + '</span>' +
        (open ? '<button class="dark" data-act="buy" data-arg="' + k + '">ซื้อ</button>' : '') + '</div></div></div>').join('') +
      '<div class="card row" style="justify-content:space-between"><b>เงินที่จะไปประมูล</b><span class="num" style="font-size:20px">' + R.wallet(p) + ' G</span></div>';
  }
  function lotView(p) {
    const h = H(), R = h.room, lot = R.s.lot, u = h.ui;
    if (!lot) return '';
    const U = PD.ULTS[lot.lot], mine = R.canBid(p, lot);
    const headTxt = '<p class="kicker">ประมูล Phase ' + lot.phase + ' · ' + (lot.phase === 1 ? 'เฉพาะ Top 10' : lot.phase === 2 ? 'เฉพาะ Supporter และ Saboteur' : 'เปิดให้ทุกคน') + ' · เหลือ <span class="num" data-live="timer"></span></p><div class="row" style="flex-wrap:nowrap;gap:12px"><span class="thumb ult" style="background:' + ART.tint(lot.lot) + '">' + ART.img(lot.lot, 104) + '</span><div><h1 class="ptitle">' + U.name + '</h1><p style="margin:0">' + U.desc + '</p></div></div>';
    const top = '<div class="card" style="background:var(--ink);color:#fff"><div class="row" style="justify-content:space-between;font-size:13px;color:var(--nmuted)"><span>ราคาสูงสุด</span><span>' + (lot.leader === p.id ? '<b style="color:var(--nbuff)">คุณนำ</b>' : 'ผู้นำ') + '</span></div><div class="row" style="justify-content:space-between"><span class="num" style="font-size:44px">' + (lot.top || '-') + '</span><b>' + (lot.leader ? h.esc(h.nick(lot.leader)) : 'ยังไม่มี') + '</b></div></div>';
    if (!mine) return headTxt + top + '<div class="card">' + (lot.phase === 3 ? (p.shuffle ? 'คุณได้ไอเทมนี้แล้ว' : 'ต้องผ่านช่วงจัดอันดับ Top 10 ก่อนจึงประมูลได้') : p.ultimate ? 'คุณได้ Ultimate ไปแล้ว 1 ชิ้น' : 'รายการนี้สำหรับอีกกลุ่ม ห้ามข้ามกลุ่ม ดูบนจอโปรเจกเตอร์') + '</div>';
    const min = lot.top ? lot.top + PD.CFG.auction.inc : PD.CFG.auction.start, offer = lot.top ? lot.top + u.bidAdd : PD.CFG.auction.start, w = R.wallet(p), lead = lot.leader === p.id;
    return headTxt + top + '<div class="grid3"><div class="card"><span class="muted" style="font-size:12px">เงินประมูล</span><br><b class="num">' + w + '</b></div><div class="card"><span class="muted" style="font-size:12px">ถูกกันไว้</span><br><b class="num">' + (lead ? lot.top : 0) + '</b></div><div class="card"><span class="muted" style="font-size:12px">ขั้นต่ำ</span><br><b class="num">' + min + '</b></div></div>' +
      (lot.top ? '<div class="grid3">' + [2, 5, 10].map((n) => '<button class="' + (u.bidAdd === n ? 'on' : '') + '" data-act="bidAdd" data-arg="' + n + '">+' + n + '</button>').join('') + '</div>' : '') +
      '<button class="primary" data-act="bid" data-arg="' + offer + '"' + (lead || offer > w ? ' disabled' : '') + '>' + (lead ? 'คุณนำอยู่ รอดูว่าใครแซง' : offer > w ? 'เงินไม่พอ' : 'เสนอ ' + offer + ' Gold') + '</button>' +
      '<p class="muted" style="margin:0;font-size:12.5px;text-align:center">แพ้ไม่เสียเงิน · ชนะได้ไม่เกิน 1 ชิ้น · เสนอใน 5 วินาทีสุดท้าย เวลาต่อ +5</p>';
  }
  // CHAOS SHUFFLE needs no target: one button, locked in the last 10 seconds of the race.
  function shuffleBtn(p, run) {
    if (!p.shuffle) return '';
    const R = H().room, race = R.s.race, locked = run && race && race.endsAt - R.s.t <= PD.CFG.shuffleLockSec * 1000;
    return '<button class="dark row" style="justify-content:center;gap:10px" data-act="useShuffle"' + (p.shuffleUsed || !run || locked ? ' disabled' : '') + '>' + ART.img('shuffle', 40, ';border-radius:var(--r-s);background:' + ART.tint('shuffle')) +
      (p.shuffleUsed ? 'ใช้ CHAOS SHUFFLE แล้ว' : locked ? 'ล็อก 10 วินาทีสุดท้าย' : 'ใช้ CHAOS SHUFFLE สลับตำแหน่งม้าทุกตัว') + '</button>';
  }
  function raceView(p, st) {
    const h = H(), R = h.room, race = R.s.race, u = h.ui;
    if (!race) return '';
    const ids = Object.keys(race.runners).sort((a, b) => race.runners[b].dist - race.runners[a].dist);
    const L = PD.CFG.race.length;
    const lanes = ids.map((id, i) => { const r = race.runners[id], q2 = R.player(id), sel = u.raceTarget === id;
      return '<button class="lane' + (sel ? ' on' : '') + '" style="width:100%;min-height:40px;padding:2px 8px" data-act="target" data-arg="' + id + '"><span class="num">' + (i + 1) + '</span>' + h.avatar(q2.avatar, q2.lane, 22) + '<span style="width:70px;text-align:left;white-space:nowrap;overflow:hidden">' + h.esc(q2.nick) + '</span><span class="track" style="flex:1"><i style="width:' + r.dist / L * 100 + '%;background:' + h.GATES[((q2.avatar || {}).silk | 0) % 10][0] + '"></i></span>' + (r.shields ? '<span class="tag">โล่ ' + r.shields + '</span>' : '') + (r.effects.some((e) => e.kind === 'debuff') ? '<span class="tag r">โดน</span>' : '') + '</button>'; }).join('');
    if (st.kind === 'raceResult') return '<h1 class="ptitle">ผลการแข่ง</h1>' + race.result.map((x) => '<div class="row card" style="justify-content:space-between"><span><b class="num">' + x.place + '</b> ' + h.esc(h.nick(x.id)) + '</span><span class="num muted">' + x.dist + ' ม. · กด ' + x.taps + '</span></div>').join('');
    const run = st.kind === 'raceRun';
    if (p.status === 'racer') {
      const me = race.runners[p.id], place = ids.indexOf(p.id) + 1;
      return '<p class="kicker">เลน ' + p.lane + ' · อันดับตอนนี้ ' + place + ' · เหลือ <span class="num" data-live="timer"></span></p>' +
        '<div class="track"><i style="width:' + me.dist / L * 100 + '%"></i></div>' +
        (run ? '<button class="run" data-tap="1" aria-label="กดวิ่ง">RUN</button>' : '<div class="card">กด RUN รัว ๆ เมื่อเริ่มแข่ง ระบบนับสูงสุด 8 ครั้งต่อวินาที</div>') +
        '<div class="row" style="justify-content:space-between"><span>กดแล้ว <b class="num">' + me.taps + '</b> · นับ <b class="num">' + me.accepted + '</b></span><span>โล่ <b class="num">' + me.shields + '</b></span></div>' +
        (p.ultimate ? '<button class="dark" data-act="useUlt"' + (p.ultUsed || !run ? ' disabled' : '') + '>' + (p.ultUsed ? 'ใช้ ' + PD.ULTS[p.ultimate].name + ' แล้ว' : 'ใช้ ' + PD.ULTS[p.ultimate].name) + '</button>' : '') + shuffleBtn(p, run) +
        '<div class="card" style="display:flex;flex-direction:column;gap:2px">' + lanes + '</div>';
    }
    const items = Object.keys(p.items).filter((k) => PD.ITEMS[k].use === 'target' && p.items[k] - (p.used[k] || 0) > 0);
    const opts = (p.side && !p.freeUsed ? [['free', PD.FREE_SKILL[p.side].name + ' (ฟรี 1 ครั้ง)']] : []).concat(items.map((k) => [k, PD.ITEMS[k].name])).concat(p.ultimate && !p.ultUsed ? [['ult', PD.ULTS[p.ultimate].name]] : []);
    const ready = run && u.raceItem && u.raceTarget && race.runners[u.raceTarget];
    return '<p class="kicker">ฝ่าย' + (p.side === 'saboteur' ? 'ป่วน' : 'เชียร์') + ' · เหลือ <span class="num" data-live="timer"></span></p><h1 class="ptitle">1 เลือกไอเทม 2 เลือกม้า 3 ยืนยัน</h1>' +
      (opts.length ? '<div class="row">' + opts.map(([k, n]) => '<button class="' + (u.raceItem === k ? 'on' : '') + '" data-act="raceItem" data-arg="' + k + '">' + n + '</button>').join('') + '</div>' : '<div class="card">ไม่มีไอเทมเหลือแล้ว เชียร์อยู่ข้างสนามได้</div>') +
      (u.raceItem === 'ult' && p.ultimate === 'grandstand' ? '<div class="grid2"><button class="' + (u.gsMode === 'support' ? 'on' : '') + '" data-act="gsMode" data-arg="support">Support Mode</button><button class="' + (u.gsMode === 'sabotage' ? 'on' : '') + '" data-act="gsMode" data-arg="sabotage">Sabotage Mode</button></div>' : '') +
      '<div class="card" style="display:flex;flex-direction:column;gap:2px">' + lanes + '</div>' +
      '<button class="primary" data-act="useItem"' + (ready ? '' : ' disabled') + '>' + (ready ? 'ยืนยันใช้กับ ' + h.esc(h.nick(u.raceTarget)) : 'เลือกไอเทมและม้าก่อน') + '</button>' + shuffleBtn(p, run);
  }
  function conclusionView(p) {
    const h = H(), R = h.room;
    return '<h1 class="ptitle">สรุปของ ' + h.esc(p.nick) + '</h1>' +
      '<div class="score"><div style="text-align:center"><div class="big">' + R.total(p) + '</div><div style="font-size:12px;color:var(--nmuted)">จาก 42</div></div><div style="flex:1;font-size:14px">' +
      PD.GAME_IDS.map((g) => { const x = p.games[g] || { tech: 0, crit: 0, bonus: 0 }; return '<div class="row" style="justify-content:space-between"><span>' + PD.GAMES[g].title.split(' · ')[0] + '</span><span class="num">' + x.crit + ' + ' + x.tech + (x.bonus ? ' + 0.5' : '') + '</span></div>'; }).join('') + '</div></div>' +
      '<div class="card">ตัวเลขคือ ตรงเกณฑ์ + เทคนิค + โบนัส คะแนนนี้ไม่เปลี่ยนจาก Gold หรือผลแข่ง</div>' + (p.status ? sideView(p) : '');
  }
  function lobby(p, st) {
    const h = H();
    return '<div class="card" style="display:flex;gap:12px;align-items:center">' + h.avatar(p.avatar, '', 72) + '<div><b style="font-size:18px">' + h.esc(p.nick) + '</b><div class="muted">' + h.esc(p.role) + '</div></div></div>' +
      '<div class="card"><b>เกณฑ์ของคุณ</b><div style="margin-top:6px">' + h.critChips(p.crit) + '</div></div>' +
      '<div class="toast info">' + (st.kind === 'join' ? 'รอเพื่อน ๆ เข้าห้อง' : st.kind === 'intro' ? 'ฟังผู้นำเสนอแนะนำเกม' : 'เกณฑ์จะล็อกเมื่อเกมแรกเริ่ม') + ' · เหลือ <span class="num" data-live="timer"></span></div>';
  }

  V.player = () => {
    const h = H(), R = h.room, st = R.step(), p = h.player(), u = h.ui;
    let body;
    if (!p) body = joinView();
    else if (!p.crit && R.s.step < R.phaseIndex('moscow')) body = critView(p);
    else if (!u.avDone && !p.avatar) body = avatarView(p);
    else if (PD.GAME_IDS.includes(st.phase)) {
      const g = st.phase, G = PD.GAMES[g];
      body = st.kind === 'scenario' ? head(g, 'สถานการณ์', G.scenario) + '<div class="card">ในฐานะ <b>' + h.esc(p.role) + '</b> ลองคิดว่าถ้าเป็นงานของคุณ คุณจะเลือกอะไร</div>' + G.cards.map((c, i) => '<div class="cardbtn card"><span class="no">' + (i + 1) + '</span><span>' + h.esc(c.name) + '<br>' + cardTags(g, c) + '</span></div>').join('')
        : st.kind === 'task' ? taskView(g, p) : st.kind === 'rank' ? rankView(g, p) : st.kind === 'open' ? openView(g, p) : revealView(g, p);
    } else if (st.kind === 'top10') body = '<h1 class="ptitle">คะแนนรวมและ Top 10</h1><div class="score"><div class="big">' + R.total(p) + '</div><div>อันดับ ' + p.rank + ' จาก ' + (R.s.playerCount || R.list().length) + '<br><span style="color:var(--nmuted);font-size:13px">คะแนนเรียนรู้ ' + R.learning(p) + ' + โบนัส ' + p.bonusTotal + '</span></div></div>' + sideView(p);
    else if (st.kind === 'world') body = worldView(p);
    else if (st.kind === 'alloc') body = allocView(p);
    else if (st.phase === 'shop') body = shopView(p, st);
    else if (st.kind === 'auctionBrief') body = '<h1 class="ptitle">ประมูล 3 เฟส</h1><div class="card"><b>Phase 1 · Racer</b><br>NITRO OVERDRIVE และ ROYAL FORTRESS เฉพาะ Top 10</div><div class="card"><b>Phase 2 · Supporter / Saboteur</b><br>GRANDSTAND COMMAND เฉพาะคนนอก Top 10</div><div class="card"><b>Phase 3 · ทุกคน</b><br>CHAOS SHUFFLE สุ่มสลับตำแหน่งม้าทุกตัว ใครได้ Ultimate แล้วก็ยังประมูลได้</div><div class="card row" style="justify-content:space-between"><b>เงินประมูลของคุณ</b><span class="num">' + R.wallet(p) + ' G</span></div>';
    else if (st.kind === 'lot') body = lotView(p);
    else if (st.kind === 'auctionWrap') body = '<h1 class="ptitle">ผลประมูล</h1>' + R.s.sold.map((x) => '<div class="card row" style="justify-content:space-between"><b>' + PD.ULTS[x.lot].name + '</b><span>' + (x.id ? h.esc(h.nick(x.id)) + ' · ' + x.price + ' G' : 'ไม่มีผู้ประมูล') + '</span></div>').join('');
    else if (st.kind === 'raceBrief') body = '<h1 class="ptitle">เตรียมแข่ง</h1>' + sideView(p) + '<div class="card"><b>ไอเทมของคุณ</b><br>' + (Object.keys(p.items).map((k) => PD.ITEMS[k].name + ' ×' + p.items[k]).join(', ') || 'ไม่มี') + (p.ultimate ? '<br>Ultimate: ' + PD.ULTS[p.ultimate].name : '') + (p.shuffle ? '<br>' + PD.ULTS.shuffle.name + ' (กดใช้ได้ 1 ครั้ง)' : '') + '</div>';
    else if (st.phase === 'race') body = raceView(p, st);
    else if (st.kind === 'conclusion') body = conclusionView(p);
    else body = lobby(p, st);
    return '<div class="phone">' + hud(p) + '<div class="pbody">' + toast(p) + body + '</div></div>';
  };

  // ---------- actions ----------
  const A = () => H().A;
  V.initPlayer = () => {
    const h = H(), a = h.A;
    h.bind.nick = (v) => { h.ui.nick = v; };
    h.bind.role = (v) => { h.ui.role = v; };
    h.bind.ans = (v, el) => { h.ui.ans[el.dataset.arg] = v; };
    h.LIVE.len = (el) => { const k = el.dataset.arg; const v = k.startsWith('ans:') ? h.ui.ans[k.slice(4)] : h.ui[k]; return PD.charLen(v); };
    h.LIVE.bonusLeft = () => { const g = h.room.step().phase, x = h.room.s.games[g]; return x ? Math.max(0, PD.CFG.bonusSlots - x.bonus.length) : 0; };
    h.LIVE.bonusSec = () => { const g = h.room.step().phase, x = h.room.s.games[g]; if (!x || x.openAt == null) return ''; const left = x.openAt + PD.CFG.bonusSec * 1000 - h.room.s.t; return left > 0 ? 'โบนัสปิดใน ' + Math.ceil(left / 1000) + ' วินาที' : 'หมดเวลาโบนัส ยังส่งคำตอบได้'; };
    h.LIVE.bonusBar = () => { const g = h.room.step().phase, x = h.room.s.games[g]; if (!x || x.openAt == null) return 0; return Math.max(0, Math.min(100, (x.openAt + PD.CFG.bonusSec * 1000 - h.room.s.t) / (PD.CFG.bonusSec * 10))); };
    h.LIVE.stock = (el) => h.room.s.stock[el.dataset.arg];
    a.nickNext = () => { const n = PD.charLen(h.ui.nick); if (!n || n > 12) return h.res({ err: 'ชื่อเล่นต้องมี 1 ถึง 12 ตัวอักษร' }); h.ui.joinStep = 1; h.render(); };
    a.nickBack = () => { h.ui.joinStep = 0; h.render(); };
    a.roleEx = (r) => { h.ui.role = r; const el = document.getElementById('role'); if (el) el.value = r; h.render(); };
    a.join = () => { const n = PD.charLen(h.ui.role); if (!n || n > 40) return h.res({ err: 'บทบาทต้องมี 1 ถึง 40 ตัวอักษร' }); h.join(h.ui.nick, h.ui.role); };
    a.pick = (c) => { const p = h.ui.picks, i = p.indexOf(c); if (i >= 0) p.splice(i, 1); else if (p.length < 3) p.push(c); h.render(); };
    a.critOk = () => h.call('setCriteria', [h.ui.picks], 'ล็อกเกณฑ์แล้ว');
    a.av = (arg) => { const [k, v] = arg.split(':'); h.ui.av[k] = +v; h.render(); };
    a.pose = (v) => { h.ui.pose = v; h.render(); };
    a.avOk = async () => { const r = await h.call('setAvatar', [h.ui.av], 'พร้อมแล้ว'); if (r && r.ok) h.ui.avDone = true; };
    a.sel = (id) => { h.ui.sel = h.ui.sel === id ? null : id; h.render(); };
    const g = () => h.room.step().phase, d = () => h.ui.placed[g()];
    a.drop = (k) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะการ์ดก่อน' }); if (k === 'M' && PD.GAMES.moscow.cards.filter((c) => d()[c.id] === 'M' && c.id !== id).length >= PD.GAMES.moscow.gate) return h.res({ err: 'ประตู Release เต็มแล้ว (2 ใบ) ย้ายใบเดิมออกก่อน' }); d()[id] = k; h.ui.sel = null; h.render(); };
    a.unplace = (id) => { delete d()[id]; h.ui.sel = id; h.render(); };
    a.flip = (id) => { h.ui.flip[id] = !h.ui.flip[id]; h.render(); };
    a.kano = (arg) => { const [id, k] = arg.split(':'); d()[id] = k; h.render(); };
    a.cell = (arg) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะการ์ดก่อน' }); d()[id] = arg.split(':').map(Number); h.ui.sel = null; h.render(); };
    a.slot = (k) => { const id = h.ui.sel; if (!id) return h.res({ err: 'แตะการ์ดก่อน' }); const x = d(); for (const c of Object.keys(x)) if (x[c] === +k) delete x[c]; x[id] = +k; h.ui.sel = null; h.render(); };
    a.sendTask = (game) => h.call('submitTask', [game, h.ui.placed[game]], 'ส่งภารกิจแล้ว');
    a.rankPick = (id) => { const r = h.ui.rank[g()], i = r.indexOf(id); if (i >= 0) r.splice(i, 1); else if (r.length < 3) r.push(id); h.render(); };
    a.sendRank = (game) => h.call('submitRank', [game, h.ui.rank[game]], 'ส่งอันดับแล้ว');
    a.sendAns = (game) => { const n = PD.charLen(h.ui.ans[game]); if (n < 20) return h.res({ err: 'อย่างน้อย 20 ตัวอักษร (ตอนนี้ ' + n + ')' }); h.call('submitAnswer', [game, h.ui.ans[game] || ''], 'ส่งคำตอบแล้ว'); };
    a.side = (s) => h.call('setSide', [s], 'ล็อกฝ่ายแล้ว');
    a.bud = (arg) => { const [k, dv] = arg.split(':'), grp = h.room.group(h.player()), b = h.ui.budget[grp]; b[k] = Math.max(0, Math.min(100, b[k] + +dv)); h.render(); };
    a.sendBudget = () => { const grp = h.room.group(h.player()); h.call('allocate', [h.ui.budget[grp]], 'ยืนยันงบแล้ว'); };
    a.buy = (k) => h.call('buy', [k], 'ส่งคำสั่งซื้อแล้ว รอผล');
    a.bidAdd = (n) => { h.ui.bidAdd = +n; h.render(); };
    a.bid = (amt) => h.call('bid', [+amt], 'ส่งราคาแล้ว');
    a.useUlt = () => h.call('useItem', ['ult'], 'ใช้ Ultimate แล้ว');
    a.useShuffle = () => h.call('useItem', ['shuffle'], 'สลับตำแหน่งแล้ว');
    a.raceItem = (k) => { h.ui.raceItem = h.ui.raceItem === k ? null : k; h.render(); };
    a.target = (id) => { if (h.player() && h.player().status === 'racer') return; h.ui.raceTarget = id; h.render(); };
    a.gsMode = (m) => { h.ui.gsMode = m; h.render(); };
    a.useItem = async () => { const r = await h.call('useItem', [h.ui.raceItem, h.ui.raceTarget, h.ui.gsMode]); if (r && r.ok) { h.ui.raceItem = null; h.flash(r.blocked ? 'ใช้แล้ว แต่ม้าเป้าหมายกันได้' : 'ใช้แล้ว', 'good'); } };
  };
}
