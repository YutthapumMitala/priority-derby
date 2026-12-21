// PRIORITY DERBY engine: rules + in-memory room. Runs in the browser (window.PD) and in Node (module.exports). No dependencies.
// All state lives in room.s (plain JSON) so it can be snapshotted, saved and restored.
(function (root) {
  'use strict';
  const SC = typeof module !== 'undefined' && module.exports ? require('./scenarios.js') : root.PD_SCENARIOS;

  // ---------- criteria ----------
  const CRIT = ['bv', 'un', 'ce', 'tr', 'dp', 'tu'];
  const CRIT_TH = { bv: 'คุณค่าทางธุรกิจ', un: 'ความจำเป็นต่อผู้ใช้', ce: 'ต้นทุนและแรงงาน', tr: 'ความเสี่ยงทางเทคนิค', dp: 'การพึ่งพากัน', tu: 'ความเร่งด่วน' };
  const CRIT_EN = { bv: 'Business Value', un: 'User Necessity', ce: 'Cost & Effort', tr: 'Technical Risk', dp: 'Dependency', tu: 'Time Urgency' };
  const CRIT_DESC = {
    bv: 'งานนี้ช่วยให้เป้าหมายหรือรายได้ของโครงการสำเร็จมากแค่ไหน', un: 'ผู้ใช้ต้องมีสิ่งนี้เพื่อทำงานหลักให้สำเร็จหรือไม่',
    ce: 'ใช้เงิน เวลา และคนน้อย ยิ่งประหยัดยิ่งตรงเกณฑ์นี้', tr: 'ช่วยลดความเสี่ยงหรือความไม่แน่นอนได้มากแค่ไหน',
    dp: 'ทำแล้วปลดล็อกให้งานอื่นเดินต่อได้หรือไม่', tu: 'ถ้าช้าจะเสียหายหรือเสียโอกาสแค่ไหน'
  };
  // Hidden clue text: shown under a card without the criterion name, revealed after the player submits.
  const CLUE_TH = { bv: 'เพิ่มรายได้หรือคุณค่า', un: 'ช่วยให้บริการหลักทำงานได้', ce: 'ลดภาระงานและค่าใช้จ่าย', tr: 'ลดความเสี่ยง', dp: 'เปิดทางให้งานอื่นดำเนินต่อ', tu: 'ช่วยให้ทันกำหนดเวลา' };

  // ---------- techniques ----------
  const GAME_IDS = ['moscow', 'kano', 'evc', 'wsjf'];
  const TECH = {
    moscow: { title: 'MoSCoW · Priority Shelves', shelves: [['M', 'MUST', 'ขาดแล้วเป้าหมายหลักไม่สำเร็จ'], ['S', 'SHOULD', 'สำคัญแต่มีทางเลือกชั่วคราว'], ['C', 'COULD', 'มีแล้วดี แต่รอได้'], ['W', "WON'T", 'ตกลงว่าจะยังไม่ทำในรอบนี้']] },
    kano: { title: 'Kano · User Reaction Match' },
    evc: { title: 'EVC · Best Value Deal' },
    wsjf: { title: 'WSJF · Deadline Queue', slots: ['DO FIRST', 'NEXT', 'SOON', 'LATER'] }
  };
  const KANO_ANS = ['like', 'expect', 'neutral', 'live', 'dislike'];
  const KANO_ANS_TH = { like: 'ชอบ', expect: 'ควรมีอยู่แล้ว', neutral: 'เฉย ๆ', live: 'พอทนได้', dislike: 'ไม่ชอบ' };
  const KANO_TABLE = [['Q', 'A', 'A', 'A', 'O'], ['R', 'I', 'I', 'I', 'M'], ['R', 'I', 'I', 'I', 'M'], ['R', 'I', 'I', 'I', 'M'], ['R', 'R', 'R', 'R', 'Q']];
  const kanoClass = ([f, d]) => KANO_TABLE[KANO_ANS.indexOf(f)][KANO_ANS.indexOf(d)];
  // Passive buffs last the whole race. A finite number, so it survives JSON (state.json, SSE) unlike Infinity.
  const FOREVER = 9e15;
  const KANO_TH = { M: 'ต้องมี', O: 'ยิ่งมากยิ่งดี', A: 'ว้าว ดึงดูดใจ', I: 'ไม่มีผล', R: 'ไม่อยากได้', Q: 'ขัดกันเอง' };
  const KANO_TYPES = [['M', 'Must-be', 'มีแล้วก็เป็นเรื่องปกติ แต่ไม่มีแล้วไม่พอใจ'], ['O', 'One-dimensional', 'มีดีขึ้นก็พอใจมากขึ้น ไม่มีแล้วไม่พอใจ'], ['A', 'Attractive', 'มีแล้วประทับใจ แต่ไม่มีอาจไม่รู้สึกขาด'], ['I', 'Indifferent', 'มีหรือไม่มีแทบไม่แตกต่าง'], ['R', 'Reverse', 'มีแล้วกลับไม่ชอบ']];
  const LV = ['น้อย', 'ปานกลาง', 'สูง'], LV3 = [null, 'ต่ำ', 'ปานกลาง', 'สูง'], SIZE3 = [null, 'เล็ก', 'กลาง', 'ใหญ่'];
  // EVC qualitative rule: value (benefit + harm if missing) against burden (cost + risk). Never shown to players as numbers.
  const evcNet = (c) => c.tags.benefit + c.tags.penalty - c.tags.cost - c.tags.risk;
  // WSJF: cost of delay (value lost + urgency) divided by job size. Players only see Low / Medium / High.
  const wsjfScore = (c) => (c.v + c.u) / c.size;
  function evcKey(cards) { const s = cards.slice().sort((a, b) => evcNet(b) - evcNet(a)); return { best: s[0].id, defer: s[s.length - 1].id }; }
  // EVC bins for every card: B = best value (คุ้มมาก), O = okay (พอได้), D = defer (ควรรอ).
  const EVC_BINS = [['B', 'คุ้มมาก'], ['O', 'พอได้'], ['D', 'ควรรอ']];
  function evcBins(cards) { const k = evcKey(cards); return Object.fromEntries(cards.map((c) => [c.id, c.id === k.best ? 'B' : c.id === k.defer ? 'D' : 'O'])); }
  function wsjfKey(cards) { const s = cards.slice().sort((a, b) => wsjfScore(b) - wsjfScore(a)); return Object.fromEntries(s.map((c, i) => [c.id, i])); }

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const fitObj = (f) => Object.fromEntries(CRIT.map((k, i) => [k, +f[i]]));
  // Expand the compact bank into plain objects (the same shape the Host edits as JSON).
  function expand(world, game) {
    const w = SC.S[world], p = w[game];
    const cards = p.cards.map((c) => {
      const o = { id: c.id, name: c.n, desc: c.d, icon: c.ic, fit: fitObj(c.f) };
      if (game === 'moscow') Object.assign(o, { key: c.k, why: c.w });
      if (game === 'kano') Object.assign(o, { iv: c.iv.slice(), say: c.say.slice() });
      if (game === 'evc') o.tags = { benefit: c.t[0], penalty: c.t[1], cost: c.t[2], risk: c.t[3] };
      if (game === 'wsjf') Object.assign(o, { v: c.v, u: c.u, size: c.s, dl: c.dl, loss: c.loss });
      return o;
    });
    const o = { world, game, title: p.title, story: p.story, question: p.question, cards };
    if (game === 'moscow') o.gate = p.gate;
    return o;
  }
  const DEF = Object.fromEntries(CRIT.flatMap((w) => GAME_IDS.map((g) => [w + '.' + g, expand(w, g)])));
  let PACKS = clone(DEF);
  const pack = (world, game) => PACKS[world + '.' + game];
  const WORLDS = Object.fromEntries(CRIT.map((c) => [c, { name: SC.S[c].world, scene: SC.S[c].scene }]));
  const CONSTRAINT = { bv: 'ต้องเห็นผลกำไรเร็ว', un: 'ผู้ใช้ต้องได้รับบริการก่อน', ce: 'งบประมาณต่ำ', tr: 'ต้องลดความเสี่ยง', dp: 'มีงานอื่นต้องเสร็จก่อน', tu: 'กำหนดส่งใกล้มาก' };
  const EVENT = { bv: 'คู่แข่งเปิดร้านข้าง ๆ', un: 'ผู้ใช้เพิ่มขึ้นสองเท่า', ce: 'งบถูกตัดครึ่งหนึ่ง', tr: 'เกิดเหตุขัดข้อง', dp: 'ทีมหนึ่งส่งงานช้า', tu: 'กำหนดเวลาเลื่อนเร็วขึ้น' };

  // ---------- shop, auction, race ----------
  // shortcut: prices, stock and effect sizes are prototype defaults chosen by Claude, not measured in a real class. Host can edit price/stock/max; confirm before production.
  const ITEMS = {
    speed_boost: { shop: 'racer', type: 'boost', name: 'Speed Boost', price: 8, stock: 10, max: 2, use: 'passive', desc: 'อัปเกรดตัวละคร: เร็วขึ้น 0.5% ทั้งการแข่ง', fx: { buff: 0.5 } },
    stamina_boost: { shop: 'racer', type: 'boost', name: 'Stamina Boost', price: 8, stock: 8, max: 1, use: 'passive', desc: 'อัปเกรดตัวละคร: เริ่มเหนื่อยช้าลง 2 วินาที', fx: { stamina: 2 } },
    horse_shield: { shop: 'racer', type: 'boost', name: 'Shield', price: 20, stock: 6, max: 1, use: 'self', desc: 'สกิลกด: กันการโจมตีทุกอย่าง 4 วินาที', fx: { immune: 4 } },
    acceleration: { shop: 'racer', type: 'boost', name: 'Acceleration', price: 14, stock: 10, max: 2, use: 'self', desc: 'สกิลกด: เร็วขึ้น 3% นาน 4 วินาที', fx: { buff: 3, dur: 4 } },
    skill_recovery: { shop: 'racer', type: 'boost', name: 'Skill Recovery', price: 16, stock: 10, max: 1, use: 'self', desc: 'สกิลกด: ล้างผลโจมตีที่ตัวเองโดนอยู่', fx: { cleanse: 1 } },
    cheer_boost: { shop: 'non', type: 'support', name: 'Cheer Boost', price: 8, stock: 40, max: 2, use: 'target', desc: 'ม้าเป้าหมายเร็วขึ้น 0.5% นาน 6 วินาที', fx: { buff: 0.5, dur: 6 } },
    guardian_charm: { shop: 'non', type: 'support', name: 'Guardian Charm', price: 16, stock: 20, max: 1, use: 'target', desc: 'ให้โล่กันการโจมตี 1 ครั้ง', fx: { shield: 1 } },
    recovery_signal: { shop: 'non', type: 'support', name: 'Recovery Signal', price: 12, stock: 20, max: 1, use: 'target', desc: 'ล้างผลโจมตีที่ม้าเป้าหมายโดนอยู่', fx: { cleanse: 1 } },
    banana_peel: { shop: 'non', type: 'sabotage', name: 'Banana Peel', price: 8, stock: 40, max: 2, use: 'target', desc: 'ม้าเป้าหมายช้าลง 0.5% นาน 5 วินาที', fx: { debuff: 0.5, dur: 5 } },
    dark_snare: { shop: 'non', type: 'trap', name: 'Dark Snare', price: 18, stock: 20, max: 1, use: 'target', desc: 'ม้าเป้าหมายช้าลง 1.5% นาน 5 วินาที', fx: { debuff: 1.5, dur: 5 } },
    disrupt_signal: { shop: 'non', type: 'disrupt', name: 'Disrupt Signal', price: 12, stock: 20, max: 1, use: 'target', desc: 'ล้างบัพชั่วคราวของม้าเป้าหมาย', fx: { dispel: 1 } }
  };
  const ITEM_TYPE_TH = { boost: 'เสริมนักแข่ง', support: 'ช่วยเหลือ', sabotage: 'ปั่นป่วน', trap: 'กับดัก', disrupt: 'รบกวน' };
  // phase 1 = Racer auction (Top 10, self), phase 2 = Supporter auction (outside Top 10, aimed at a horse)
  const ULTS = {
    nitro: { phase: 1, name: 'NITRO OVERDRIVE', desc: 'ม้าตัวเองเร็วขึ้น 12% นาน 8 วินาที' },
    fortress: { phase: 1, name: 'ROYAL FORTRESS', desc: 'ล้างผลโจมตี และกันการโจมตีใหม่ 8 วินาที' },
    accel_core: { phase: 1, name: 'ACCELERATION CORE', desc: 'เร็วขึ้น 6% นาน 12 วินาที' },
    stamina_over: { phase: 1, name: 'STAMINA OVERDRIVE', desc: 'ไม่เหนื่อยจนจบการแข่ง' },
    second_wind: { phase: 1, name: 'SECOND WIND', desc: 'ล้างผลโจมตี แล้วเร็วขึ้น 10% นาน 5 วินาที' },
    grandstand: { phase: 2, name: 'GRANDSTAND CHEER', desc: 'ม้าเป้าหมายเร็วขึ้น 8% นาน 6 วินาที', target: true },
    shuffle: { phase: 2, name: 'CHAOS COMMAND', desc: 'สุ่มสลับตำแหน่งม้าทุกตัวที่ยังไม่เข้าเส้นชัย ใช้ไม่ได้ใน 10 วินาทีสุดท้าย' },
    guardian_sig: { phase: 2, name: 'GUARDIAN SIGNAL', desc: 'ม้าเป้าหมายกันการโจมตีทุกอย่าง 6 วินาที', target: true }
  };
  const LOTS = { 1: Object.keys(ULTS).filter((k) => ULTS[k].phase === 1), 2: Object.keys(ULTS).filter((k) => ULTS[k].phase === 2) };
  const FREE_SKILL = { support: { name: 'CHEER', fx: { buff: 0.5, dur: 6 } }, sabotage: { name: 'BANANA', fx: { debuff: 0.5, dur: 5 } } };
  const DEFAULT_ITEMS = clone(ITEMS);

  const CFG = {
    tieMs: 50, ansMin: 1, ansMax: 180, maxPlayers: 100, gold: 100, shopSec: 60, shopCap: 40, shuffleLockSec: 10,
    auction: { start: 10, inc: 2, base: 30, snipe: 5, ext: 5, max: 50 },
    // shortcut: race length and speeds are prototype defaults for a 30 s race, re-tune after a real class.
    race: { sec: 30, length: 210, tapCap: 8, buffCap: 3, debuffCap: 3, base: 3, tapGain: 6, fatigueAt: 20, fatigue: 2 },
    ult: { nitro: { pct: 12, dur: 8 }, fortress: { dur: 8 }, accel_core: { pct: 6, dur: 12 }, second_wind: { pct: 10, dur: 5 }, grandstand: { pct: 8, dur: 6 }, guardian_sig: { dur: 6 } }
  };

  // ---------- steps (min = official minute in the 60-minute timeline) ----------
  const G = (g, min) => [['scenario', 30], ['task', 100], ['rank', 70], ['open', 60], ['reveal', 40]].map(([k, d], i) => ({ id: g + '.' + k, phase: g, kind: k, dur: d, min: i ? null : min }));
  const STEPS = [
    { id: 'join', phase: 'join', kind: 'join', dur: 180, min: 0 },
    { id: 'profile', phase: 'profile', kind: 'profile', dur: 180, min: 3 },
    { id: 'criteria', phase: 'criteria', kind: 'criteria', dur: 240, min: 6 },
    ...G('moscow', 10), ...G('kano', 15), ...G('evc', 20), ...G('wsjf', 25),
    { id: 'wall', phase: 'wall', kind: 'wall', dur: 180, min: 30 },
    { id: 'top10', phase: 'top10', kind: 'top10', dur: 120, min: 33 },
    { id: 'shop.brief', phase: 'shop', kind: 'shopBrief', dur: 45, min: 35 },
    { id: 'shop.open', phase: 'shop', kind: 'shopOpen', dur: null },
    { id: 'shop.wrap', phase: 'shop', kind: 'shopWrap', dur: 120 },
    { id: 'auction.brief', phase: 'auction', kind: 'auctionBrief', dur: 30, min: 40 },
    ...LOTS[1].map((l) => ({ id: 'auction.' + l, phase: 'auction', kind: 'lot', lot: l, dur: null })),
    { id: 'auction.mid', phase: 'auction', kind: 'auctionMid', dur: 15 },
    ...LOTS[2].map((l) => ({ id: 'auction.' + l, phase: 'auction', kind: 'lot', lot: l, dur: null })),
    { id: 'auction.wrap', phase: 'auction', kind: 'auctionWrap', dur: 45 },
    { id: 'race.brief', phase: 'race', kind: 'raceBrief', dur: 120, min: 46 },
    { id: 'race.run', phase: 'race', kind: 'raceRun', dur: null, min: 48 },
    { id: 'race.result', phase: 'race', kind: 'raceResult', dur: 150 },
    { id: 'conclusion', phase: 'conclusion', kind: 'conclusion', dur: 540, min: 51 }
  ];
  const PHASES = [['join', 'QR Lobby', 0], ['profile', 'ชื่อ บทบาท ชุด', 3], ['criteria', 'เลือกเกณฑ์', 6], ['moscow', 'MoSCoW', 10], ['kano', 'Kano', 15], ['evc', 'EVC', 20], ['wsjf', 'WSJF', 25],
    ['wall', 'Response Wall + คะแนน', 30], ['top10', 'Top 10 + Derby', 33], ['shop', 'ร้านค้า', 35], ['auction', 'ประมูล 2 เฟส', 40], ['race', 'Racer Lobby + แข่ง', 46], ['conclusion', 'สรุปด้วยสไลด์', 51]];

  // ---------- pure scoring ----------
  const r1 = (x) => Math.round(x * 10) / 10;
  function weights(picks) {
    if (!Array.isArray(picks) || picks.length !== 3 || new Set(picks).size !== 3 || !picks.every((p) => CRIT.includes(p))) throw new Error('criteria must be 3 distinct ids');
    const w = Object.fromEntries(CRIT.map((c) => [c, 0]));
    picks.forEach((c, i) => { w[c] = 3 - i; });
    return w;
  }
  const cardFit = (card, w) => CRIT.reduce((s, c) => s + w[c] * card.fit[c], 0);
  const POS_W = [3, 2, 1];
  // Criteria Alignment 0-8: the player's top 3 against the best and worst order possible for their own criteria.
  // Equal-fit cards give the same value whichever way round they go, so ties never cost points.
  function criteriaScore(ranking, cards, picks) {
    const w = weights(picks), byId = Object.fromEntries(cards.map((c) => [c.id, c]));
    if (!Array.isArray(ranking) || ranking.length !== 3 || new Set(ranking).size !== 3 || !ranking.every((id) => byId[id])) throw new Error('ranking must be 3 distinct cards');
    const fits = cards.map((c) => cardFit(c, w));
    const desc = [...fits].sort((a, b) => b - a), asc = [...fits].sort((a, b) => a - b);
    const best = POS_W.reduce((s, pw, k) => s + pw * desc[k], 0), worst = POS_W.reduce((s, pw, k) => s + pw * asc[k], 0);
    const got = ranking.reduce((s, id, k) => s + POS_W[k] * cardFit(byId[id], w), 0);
    const score = best === worst ? 8 : r1(8 * (got - worst) / (best - worst));
    const order = cards.map((c) => ({ id: c.id, fit: cardFit(c, w) })).sort((a, b) => b.fit - a.fit);
    return { score, got, best, worst, order };
  }
  // The correct placement for any game (also used by bots and tests). Kano is the two satisfaction answers [if present, if missing].
  function answerKey(pk) {
    const g = pk.game;
    if (g === 'evc') return evcBins(pk.cards);
    if (g === 'wsjf') return wsjfKey(pk.cards);
    return Object.fromEntries(pk.cards.map((c) => [c.id, g === 'kano' ? c.iv.slice() : c.key]));
  }
  // Technique Mastery 0-2: 4 checks x 0.5 in every game. Kano is judged on the class the two answers give, by the standard table.
  function techniqueChecks(pk, placed) {
    const g = pk.game;
    const ak = answerKey(pk);
    return pk.cards.map((c) => {
      const raw = placed ? placed[c.id] : undefined, key = g === 'kano' ? kanoClass(c.iv) : ak[c.id], got = g === 'kano' ? (Array.isArray(raw) ? kanoClass(raw) : undefined) : raw;
      return { id: c.id, key, got, ok: got === key, pts: 0.5 };
    });
  }
  const techniqueScore = (pk, placed) => techniqueChecks(pk, placed).reduce((s, x) => s + (x.ok ? x.pts : 0), 0);
  function validatePlacement(pk, placed) {
    if (!placed || typeof placed !== 'object' || Array.isArray(placed)) return 'ไม่มีข้อมูลการวาง';
    const ids = pk.cards.map((c) => c.id);
    for (const id of ids) if (placed[id] === undefined) return 'วางการ์ดให้ครบ 4 ใบ';
    if (pk.game === 'moscow') { if (ids.some((id) => !['M', 'S', 'C', 'W'].includes(placed[id]))) return 'ชั้นไม่ถูกต้อง'; if (ids.filter((id) => placed[id] === 'M').length > pk.gate) return 'ชั้น MUST เกิน ' + pk.gate + ' ใบ'; }
    if (pk.game === 'kano' && ids.some((id) => !Array.isArray(placed[id]) || placed[id].length !== 2 || !placed[id].every((x) => KANO_ANS.includes(x)))) return 'เลื่อนระดับความพึงพอใจให้ครบทั้ง 2 แถบทุกใบ';
    if (pk.game === 'evc' && ids.some((id) => !['B', 'O', 'D'].includes(placed[id]))) return 'ช่อง EVC ไม่ถูกต้อง';
    if (pk.game === 'wsjf' && (ids.some((id) => ![0, 1, 2, 3].includes(placed[id])) || new Set(ids.map((id) => placed[id])).size !== 4)) return 'แต่ละช่องวางได้ 1 ใบ';
    return null;
  }
  // Every pack (default or Host-edited) must pass this before it can be played. Keeps answer keys grounded in the technique.
  function validatePack(pk) {
    const errs = [], lvl = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, txt = (s, n) => typeof s === 'string' && s.trim() && [...s].length <= n;
    if (!pk || !Array.isArray(pk.cards) || pk.cards.length !== 4) return ['need 4 cards'];
    if (!txt(pk.title, 60) || !txt(pk.story, 200) || !txt(pk.question, 220)) errs.push('title/story/question text');
    if (!String(pk.question).includes('{role}')) errs.push('question must include {role}');
    // The player's criterion ranked 1 is the world, so every pack needs one clear best card (fit 3) and one runner-up (fit 2) for it.
    if (pk.world && CRIT.includes(pk.world) && pk.cards.every((c) => c.fit)) { const f = pk.cards.map((c) => c.fit[pk.world]); if (f.filter((x) => x === 3).length !== 1 || f.filter((x) => x === 2).length !== 1) errs.push('world criterion needs exactly one card at 3 and one at 2'); }
    for (const c of pk.cards) {
      if (!txt(c.name, 40) || !txt(c.desc || '-', 80)) errs.push(c.id + ' name/desc');
      if (!c.fit || CRIT.some((k) => !lvl(c.fit[k], 0, 3))) errs.push(c.id + ' fit must be 0-3');
    }
    if (errs.length) return errs;
    for (const k of CRIT) if (new Set(pk.cards.map((c) => c.fit[k])).size === 1) errs.push('criterion ' + k + ' cannot tell cards apart');
    const g = pk.game;
    if (g === 'moscow') {
      if (!lvl(pk.gate, 1, 3)) errs.push('gate 1-3');
      if (pk.cards.some((c) => !['M', 'S', 'C', 'W'].includes(c.key))) errs.push('key M/S/C/W');
      if (pk.cards.filter((c) => c.key === 'M').length > pk.gate) errs.push('more Must than gate');
    }
    if (g === 'kano') for (const c of pk.cards) {
      if (!Array.isArray(c.iv) || c.iv.length !== 2 || !c.iv.every((x) => KANO_ANS.includes(x))) errs.push(c.id + ' interview');
      else if (kanoClass(c.iv) === 'Q') errs.push(c.id + ' questionable');
      if (!Array.isArray(c.say) || c.say.length !== 2 || !c.say.every((s) => txt(s, 80))) errs.push(c.id + ' quotes');
    }
    if (g === 'evc') {
      if (pk.cards.some((c) => !c.tags || ['benefit', 'penalty', 'cost', 'risk'].some((t) => !lvl(c.tags[t], 0, 2)))) return errs.concat('evc tags 0-2');
      const nets = pk.cards.map(evcNet).sort((a, b) => b - a), k = evcKey(pk.cards), maxB = Math.max(...pk.cards.map((c) => c.tags.benefit));
      if (nets[0] === nets[1] || nets[2] === nets[3]) errs.push('best and defer must be unique');
      if (pk.cards.find((c) => c.id === k.best).tags.benefit === maxB) errs.push('best value must not simply be the highest benefit');
    }
    if (g === 'wsjf') {
      if (pk.cards.some((c) => !lvl(c.v, 1, 3) || !lvl(c.u, 1, 3) || !lvl(c.size, 1, 3) || !txt(c.dl, 30) || !txt(c.loss, 60))) return errs.concat('wsjf v/u/size 1-3, dl, loss');
      if (new Set(pk.cards.map((c) => wsjfScore(c).toFixed(4))).size !== 4) errs.push('cost of delay / size must give 4 distinct places');
    }
    return errs;
  }
  // Host overrides live in room.s.config and are re-applied over the defaults (one room per server).
  function applyConfig(cfg) {
    cfg = cfg || {};
    PACKS = clone(DEF);
    for (const [k, v] of Object.entries(cfg.packs || {})) if (PACKS[k]) PACKS[k] = clone(v);
    for (const k of Object.keys(ITEMS)) { const o = (cfg.items || {})[k]; Object.assign(ITEMS[k], clone(DEFAULT_ITEMS[k]), o ? { price: o.price, stock: o.stock, max: o.max } : {}); }
  }
  const charLen = (s) => [...String(s || '').trim()].length;
  const themeFor = (picks) => picks ? { main: picks[0], constraint: picks[1], event: picks[2] } : null;
  // Global world = criterion with the highest summed weight. Ties are listed so the Host can choose.
  function globalTheme(players) {
    const sum = Object.fromEntries(CRIT.map((c) => [c, 0]));
    for (const p of players) if (p.crit) p.crit.forEach((c, i) => { sum[c] += 3 - i; });
    const max = Math.max(...Object.values(sum)), tie = CRIT.filter((c) => sum[c] === max);
    return { top: tie[0], sum, tie: tie.length > 1 ? tie : [] };
  }

  // ---------- rng ----------
  function rand(s) { // mulberry32 on s.rng
    let t = (s.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- room ----------
  const V = 2; // bump when the saved state shape changes; the server starts a fresh room for an older file
  function Room(seed) {
    this.s = {
      v: V, rng: seed >>> 0 || 7, t: 0, step: 0, stepAt: 0, speed: 1, paused: false,
      players: {}, order: [], nextId: 1,
      games: Object.fromEntries(GAME_IDS.map((g) => [g, { openAt: null, scored: false }])),
      wall: { hidden: [], hi: [], anon: false, paused: false, page: 0, fw: null, fg: null },
      themeOverride: null, themeEdits: {}, global: null, top10: null, shopSec: CFG.shopSec,
      stock: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.stock])), shopQ: [], shopEndsAt: null,
      lot: null, sold: [], bidQ: [],
      race: null, slide: { deck: null, idx: 0, on: false }, ultCfg: clone(CFG.ult), log: [], config: { packs: {}, items: {} }, botTarget: 0
    };
  }
  Room.restore = (s) => { const r = new Room(1); r.s = s; applyConfig(s.config); return r; };
  const P = Room.prototype;
  P.step = function () { return STEPS[this.s.step]; };
  P.player = function (id) { return this.s.players[id]; };
  P.list = function () { return this.s.order.map((id) => this.s.players[id]).filter(Boolean); };
  P.note = function (p, text, tone) { p.notes.push({ t: this.s.t, text, tone: tone || 'info' }); if (p.notes.length > 8) p.notes.shift(); };
  P.logEv = function (text) { this.s.log.push({ t: this.s.t, text }); if (this.s.log.length > 60) this.s.log.shift(); };
  P.phaseIndex = function (ph) { return STEPS.findIndex((x) => x.phase === ph); };
  P.stepLeft = function () {
    const st = this.step(), s = this.s;
    if (st.kind === 'lot') return s.lot ? Math.max(0, s.lot.endsAt - s.t) : 0;
    if (st.kind === 'raceRun') return s.race ? Math.max(0, s.race.endsAt - s.t) : 0;
    if (st.kind === 'shopOpen') return s.shopEndsAt ? Math.max(0, s.shopEndsAt - s.t) : 0;
    return Math.max(0, s.stepAt + st.dur * 1000 - s.t);
  };
  P.past = function (phase) { return this.s.step >= this.phaseIndex(phase); };
  P.worldTop = function () { return this.s.themeOverride || (this.s.global && this.s.global.top) || globalTheme(this.list()).top; };
  P.world = function (p) { return p && p.crit ? p.crit[0] : this.worldTop(); };
  P.pack = function (p, game) { return pack(this.world(p), game); };

  // Capacity is checked and the player added in the same synchronous call, so two joins can never both take the last seat.
  P.join = function (nick, role, isBot) {
    nick = String(nick || '').trim(); role = String(role || '').trim();
    if (!charLen(nick) || charLen(nick) > 12) return { err: 'ชื่อเล่นต้องมี 1 ถึง 12 ตัวอักษร' };
    if (!charLen(role) || charLen(role) > 40) return { err: 'บทบาทต้องมี 1 ถึง 40 ตัวอักษร' };
    if (this.past('top10')) return { err: 'ห้องเลยช่วงลงทะเบียนแล้ว' };
    if (this.s.order.length >= CFG.maxPlayers) return { err: 'ROOM FULL ห้องเต็มแล้ว ' + CFG.maxPlayers + '/' + CFG.maxPlayers + ' คน', full: true };
    const id = 'p' + this.s.nextId++;
    this.s.players[id] = { id, nick, role, bot: !!isBot, joinedAt: this.s.t, crit: null, avatar: null, games: {},
      status: null, gold: CFG.gold, shopSpent: 0, items: {}, used: {}, freeUsed: false, ults: [], ultUsed: {}, notes: [] };
    this.s.order.push(id);
    return { ok: true, id };
  };
  P.setCriteria = function (id, picks) {
    const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (this.s.step >= this.phaseIndex('moscow')) return { err: 'เกณฑ์ล็อกแล้วก่อนเกมแรก' };
    try { weights(picks); } catch (e) { return { err: 'เลือก 3 เกณฑ์ไม่ซ้ำกัน' }; }
    p.crit = picks.slice(); return { ok: true };
  };
  const clampI = (v, max) => Math.max(0, Math.min(max, v | 0));
  const AV_OUTFIT = [['up', 5], ['low', 4], ['neck', 2], ['glv', 1], ['shoe', 2], ['jc', 9], ['sc', 9], ['lc', 9], ['rc', 9], ['tc', 9], ['ac', 9]];
  P.setAvatar = function (id, av) { const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' }; if (!av || typeof av !== 'object') return { err: 'ข้อมูลตัวละครไม่ถูกต้อง' }; p.avatar = { hair: clampI(av.hair, 5), style: clampI(av.style, 3), silk: clampI(av.silk, 9), pattern: clampI(av.pattern, 3), acc: clampI(av.acc, 6) };
    for (const [k, max] of AV_OUTFIT) if (av[k] != null) p.avatar[k] = clampI(av[k], max); // outfit pieces are optional: missing ones draw the default uniform
    return { ok: true }; };
  P.gameState = function (p, game) { return p.games[game] || (p.games[game] = { world: null, placed: null, ranking: null, answer: null, answerAt: null, tech: 0, crit: 0 }); };
  P.submitTask = function (id, game, placed) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'task') return { err: 'ไม่อยู่ในช่วงภารกิจ' };
    const e = validatePlacement(this.pack(p, game), placed); if (e) return { err: e };
    const gs = this.gameState(p, game); gs.placed = clone(placed); gs.world = this.world(p); return { ok: true };
  };
  P.submitRank = function (id, game, ranking) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'rank') return { err: 'ไม่อยู่ในช่วงจัดอันดับ' };
    if (!p.crit) return { err: 'ยังไม่ได้เลือกเกณฑ์' };
    try { criteriaScore(ranking, this.pack(p, game).cards, p.crit); } catch (e) { return { err: 'เลือก 3 ใบไม่ซ้ำกัน' }; }
    this.gameState(p, game).ranking = ranking.slice(); return { ok: true };
  };
  // Open answers are never scored and never ranked; they go to the Response Wall.
  P.submitAnswer = function (id, game, text) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'open') return { err: 'ไม่อยู่ในช่วงคำถามปลายเปิด' };
    const n = charLen(text);
    if (n < CFG.ansMin) return { err: 'พิมพ์คำตอบก่อนส่ง' };
    if (n > CFG.ansMax) return { err: 'ไม่เกิน ' + CFG.ansMax + ' ตัวอักษร' };
    const gs = this.gameState(p, game);
    if (gs.answer) return { err: 'ส่งคำตอบไปแล้ว' };
    gs.answer = String(text).trim(); gs.answerAt = this.s.t; gs.world = this.world(p);
    return { ok: true };
  };
  // Every answer on the wall, oldest first. Order is arrival time, never a judgement.
  P.wallList = function (opt) {
    const w = this.s.wall, out = [];
    opt = opt || {};
    for (const p of this.list()) for (const g of GAME_IDS) {
      const gs = p.games[g]; if (!gs || !gs.answer) continue;
      const key = g + ':' + p.id;
      if (!opt.all && w.hidden.includes(key)) continue;
      const fg = opt.game || w.fg; if (fg && g !== fg) continue;
      if (w.fw && gs.world !== w.fw) continue;
      out.push({ key, id: p.id, game: g, world: gs.world, text: gs.answer, at: gs.answerAt, hi: w.hi.includes(key), hidden: w.hidden.includes(key) });
    }
    return out.sort((a, b) => (b.hi - a.hi) || a.at - b.at);
  };
  P.wallPage = function (n) { const w = this.s.wall; return w.paused ? w.page : Math.floor(this.s.t / 8000) % Math.max(1, n); };
  P.drain = function (q, fn) {
    const now = this.s.t, tie = CFG.tieMs;
    const ready = q.filter((x) => x.t <= now - tie).sort((a, b) => a.t - b.t);
    if (!ready.length) return;
    const keep = q.filter((x) => x.t > now - tie); q.length = 0; q.push(...keep);
    for (let i = 0; i < ready.length;) { // requests inside one tie window are ordered by a seeded shuffle: the fair, transparent random rule
      let j = i; while (j + 1 < ready.length && ready[j + 1].t - ready[i].t < tie) j++;
      shuffle(this.s, ready.slice(i, j + 1)).forEach(fn); i = j + 1;
    }
  };
  P.scoreGame = function (game) {
    for (const p of this.list()) {
      const gs = this.gameState(p, game), pk = this.pack(p, game);
      gs.world = this.world(p);
      gs.tech = gs.placed ? techniqueScore(pk, gs.placed) : 0;
      gs.crit = gs.ranking && p.crit ? criteriaScore(gs.ranking, pk.cards, p.crit).score : 0;
    }
    this.s.games[game].scored = true;
  };
  P.learning = function (p) { return r1(GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].tech + p.games[g].crit : 0), 0)); };
  P.total = P.learning; // Gold and the race never add to the learning score
  P.critSum = function (p) { return GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].crit : 0), 0); };
  P.ranked = function () {
    return this.list().slice().sort((a, b) => this.total(b) - this.total(a) || this.critSum(b) - this.critSum(a) || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  };
  P.lockTop10 = function () {
    const r = this.ranked();
    r.forEach((p, i) => { p.status = i < 10 ? 'racer' : 'nonracer'; p.rank = i + 1; p.lane = i < 10 ? i + 1 : null; });
    this.s.top10 = r.slice(0, 10).map((p) => p.id);
    for (const p of r.slice(0, 10)) this.note(p, 'คุณติด Top 10 ได้ลงแข่ง เลนที่ ' + p.lane, 'good');
    for (const p of r.slice(10)) this.note(p, 'คุณอยู่อันดับ ' + p.rank + ' ใช้ Non-Racer Shop ช่วยหรือป่วนม้าได้', 'info');
    this.logEv('ล็อก Top 10 แล้ว');
  };
  P.shopOf = function (p) { return p.status === 'racer' ? 'racer' : p.status === 'nonracer' ? 'non' : null; };
  P.wallet = function (p) { return p.gold; };
  P.buy = function (id, item) {
    const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (this.step().kind !== 'shopOpen') return { err: 'ร้านยังไม่เปิดหรือปิดแล้ว' };
    if (!ITEMS[item]) return { err: 'ไม่มีสินค้านี้' };
    if (ITEMS[item].shop !== this.shopOf(p)) return { err: 'สินค้านี้อยู่ในร้านของอีกกลุ่ม' };
    this.s.shopQ.push({ t: this.s.t, id, item }); return { ok: true, pending: true };
  };
  P.settleShop = function () {
    this.drain(this.s.shopQ, (x) => {
      const p = this.player(x.id), it = ITEMS[x.item], have = p.items[x.item] || 0;
      let err = null;
      if (x.t > this.s.shopEndsAt) err = 'ร้านปิดแล้ว';
      else if (this.s.stock[x.item] <= 0) err = 'ของหมดแล้ว';
      else if (have >= it.max) err = 'ซื้อ ' + it.name + ' ครบจำนวนแล้ว';
      else if (p.gold < it.price) err = 'Gold ไม่พอ';
      else if ((p.shopSpent || 0) + it.price > CFG.shopCap) err = 'ร้านใช้ได้ไม่เกิน ' + CFG.shopCap + ' Gold เก็บที่เหลือไว้ประมูล';
      if (err) { this.note(p, 'ซื้อ ' + it.name + ' ไม่สำเร็จ: ' + err + ' (ไม่เสียเงิน)', 'bad'); return; }
      this.s.stock[x.item]--; p.items[x.item] = have + 1; p.gold -= it.price; p.shopSpent = (p.shopSpent || 0) + it.price;
      this.note(p, 'ซื้อ ' + it.name + ' สำเร็จ -' + it.price + ' Gold', 'good');
    });
  };
  P.openLot = function (lot) {
    const a = CFG.auction;
    this.s.lot = { lot, phase: ULTS[lot].phase, top: 0, leader: null, startedAt: this.s.t, endsAt: this.s.t + a.base * 1000, bids: [], closed: false, extended: 0 };
    this.logEv('เปิดประมูล ' + ULTS[lot].name);
  };
  // One person may win several lots. Only one lot is open at a time and the price is taken when it closes, so Gold is never spent twice.
  P.canBid = function (p, lot) { return !!lot && !lot.closed && (lot.phase === 1 ? p.status === 'racer' : p.status === 'nonracer'); };
  P.bid = function (id, amount) {
    const p = this.player(id), lot = this.s.lot;
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (!lot || lot.closed || this.step().kind !== 'lot') return { err: 'ไม่มีการประมูลที่เปิดอยู่' };
    if (!this.canBid(p, lot)) return { err: 'ประมูลรอบนี้ไม่ใช่ของกลุ่มคุณ' };
    if (!Number.isInteger(amount)) return { err: 'ราคาต้องเป็นเลขเต็ม' };
    this.s.bidQ.push({ t: this.s.t, id, amount }); return { ok: true, pending: true };
  };
  P.settleBids = function () {
    const lot = this.s.lot, a = CFG.auction;
    this.drain(this.s.bidQ, (x) => {
      const p = this.player(x.id);
      let err = null;
      if (!lot || lot.closed || x.t >= lot.endsAt) err = 'หมดเวลาแล้ว';
      else if (!this.canBid(p, lot)) err = 'ไม่มีสิทธิ์ประมูลรายการนี้';
      else if (x.amount < (lot.top ? lot.top + a.inc : a.start)) err = 'ต้องเสนออย่างน้อย ' + (lot.top ? lot.top + a.inc : a.start) + ' Gold';
      else if (x.amount > p.gold) err = 'Gold ไม่พอ';
      else if (lot.leader === x.id) err = 'คุณนำอยู่แล้ว';
      if (err) { this.note(p, 'เสนอ ' + x.amount + ' ไม่สำเร็จ: ' + err, 'bad'); return; }
      const prev = lot.leader;
      lot.top = x.amount; lot.leader = x.id; lot.bids.unshift({ id: x.id, amount: x.amount, t: x.t });
      if (lot.bids.length > 40) lot.bids.length = 40;
      if (prev && prev !== x.id) this.note(this.player(prev), 'โดนแซงที่ ' + x.amount + ' Gold (ยังไม่เสียเงิน)', 'bad');
      if (lot.endsAt - x.t <= a.snipe * 1000) { // anti-sniping
        const cap = lot.startedAt + a.max * 1000, next = Math.min(lot.endsAt + a.ext * 1000, cap);
        if (next > lot.endsAt) { lot.endsAt = next; lot.extended++; }
      }
    });
  };
  P.closeLot = function () {
    const lot = this.s.lot; if (!lot || lot.closed) return;
    this.s.t += CFG.tieMs; this.settleBids(); this.s.t -= CFG.tieMs; lot.closed = true;
    const p = lot.leader && this.player(lot.leader);
    if (p && p.gold >= lot.top) {
      p.gold -= lot.top; p.ults.push(lot.lot);
      this.s.sold.push({ lot: lot.lot, id: p.id, price: lot.top });
      this.note(p, 'ชนะประมูล ' + ULTS[lot.lot].name + ' ที่ ' + lot.top + ' Gold', 'good');
      this.logEv(ULTS[lot.lot].name + ' ขายให้ ' + p.nick + ' ' + lot.top + ' Gold');
    } else { this.s.sold.push({ lot: lot.lot, id: null, price: 0 }); this.logEv(ULTS[lot.lot].name + ' ไม่มีผู้ประมูล'); }
  };

  // ---------- race ----------
  // Racer Lobby: each Top 10 racer taps READY before the gates open (shown on the projector; the race starts on the Host's clock either way).
  P.setReady = function (id) {
    const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (p.status !== 'racer') return { err: 'เฉพาะนักแข่ง Top 10' };
    if (this.step().kind !== 'raceBrief') return { err: 'ยังไม่ถึงช่วงเตรียมแข่ง' };
    p.ready = true; return { ok: true };
  };
  P.startRace = function () {
    const rc = CFG.race, racers = this.s.top10 || [];
    const R = { startAt: this.s.t, endsAt: this.s.t + rc.sec * 1000, finished: [], runners: {}, fx: [], done: false };
    for (const id of racers) {
      const p = this.player(id), it = p.items;
      R.runners[id] = { id, dist: 0, taps: 0, accepted: 0, tapTimes: [], effects: [], shields: 0, stamina: (it.stamina_boost || 0) * ITEMS.stamina_boost.fx.stamina, immuneUntil: 0, finishAt: null, power: 0 };
      for (let i = 0; i < (it.speed_boost || 0); i++) R.runners[id].effects.push({ kind: 'buff', pct: ITEMS.speed_boost.fx.buff, until: FOREVER, src: id, name: 'Speed Boost' });
    }
    this.s.race = R; this.logEv('เริ่มแข่งม้า');
  };
  P.tap = function (id) {
    const R = this.s.race, r = R && R.runners[id];
    if (!r || R.done || this.step().kind !== 'raceRun') return { err: 'ไม่อยู่ในการแข่ง' };
    r.taps++;
    const t = this.s.t; r.tapTimes = r.tapTimes.filter((x) => x > t - 1000);
    if (r.tapTimes.length >= CFG.race.tapCap) return { ok: true, capped: true }; // server ignores taps above 8 per second
    r.tapTimes.push(t); r.accepted++; return { ok: true };
  };
  P.applyFx = function (targetId, fx, src, name, isUlt) {
    const R = this.s.race, r = R.runners[targetId], t = this.s.t; if (!r) return 'ไม่พบม้าเป้าหมาย';
    if (fx.debuff || fx.dispel) {
      if (r.immuneUntil > t) { R.fx.push({ t, id: targetId, text: 'กันได้', tone: 'shield' }); return 'blocked'; }
      if (r.shields > 0) { r.shields--; R.fx.push({ t, id: targetId, text: 'โล่กันได้', tone: 'shield' }); return 'blocked'; }
    }
    if (fx.cleanse) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); R.fx.push({ t, id: targetId, text: 'ฟื้นตัว', tone: 'buff' }); }
    if (fx.buff) { r.effects.push({ kind: 'buff', pct: fx.buff, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '+' + fx.buff + '%', tone: 'buff' }); }
    if (fx.debuff) { r.effects.push({ kind: 'debuff', pct: fx.debuff, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '-' + fx.debuff + '%', tone: 'debuff' }); }
    if (fx.shield) { r.shields += fx.shield; R.fx.push({ t, id: targetId, text: '+โล่', tone: 'shield' }); }
    if (fx.dispel) { r.effects = r.effects.filter((e) => !(e.kind === 'buff' && e.until < FOREVER && !e.ult)); R.fx.push({ t, id: targetId, text: 'ล้างบัพ', tone: 'debuff' }); }
    if (fx.immune) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); r.immuneUntil = t + fx.immune * 1000; R.fx.push({ t, id: targetId, text: 'กันทุกอย่าง', tone: 'shield' }); }
    if (fx.noFatigue) { r.stamina = 999; R.fx.push({ t, id: targetId, text: 'ไม่เหนื่อย', tone: 'buff' }); }
    if (R.fx.length > 80) R.fx.splice(0, R.fx.length - 80);
    return 'ok';
  };
  P.ultFx = function (u) {
    const c = this.s.ultCfg;
    return { nitro: { buff: c.nitro.pct, dur: c.nitro.dur }, fortress: { immune: c.fortress.dur }, accel_core: { buff: c.accel_core.pct, dur: c.accel_core.dur }, stamina_over: { noFatigue: 1 },
      second_wind: { cleanse: 1, buff: c.second_wind.pct, dur: c.second_wind.dur }, grandstand: { buff: c.grandstand.pct, dur: c.grandstand.dur }, guardian_sig: { immune: c.guardian_sig.dur } }[u];
  };
  // item: an item id, 'free', or 'ult:<lot id>'. mode is 'support' or 'sabotage' for the free skill.
  P.useItem = function (id, item, target, mode) {
    const p = this.player(id), R = this.s.race;
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (!R || R.done || this.step().kind !== 'raceRun') return { err: 'ใช้ได้เฉพาะตอนแข่ง' };
    if (target && !R.runners[target]) return { err: 'เลือกม้าเป้าหมายในสนาม' };
    let res, name;
    if (String(item).startsWith('ult:')) {
      const u = item.slice(4);
      if (!ULTS[u] || !p.ults.includes(u)) return { err: 'คุณไม่มี Ultimate นี้' };
      if (p.ultUsed[u]) return { err: 'ใช้ ' + ULTS[u].name + ' ไปแล้ว' };
      if (u === 'shuffle') return this.useShuffle(p);
      name = ULTS[u].name;
      if (ULTS[u].phase === 1) { if (p.status !== 'racer') return { err: 'ใช้กับม้าตัวเอง' }; target = id; } else if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.ultUsed[u] = true; res = this.applyFx(target, this.ultFx(u), id, name, true);
    } else if (item === 'free') {
      if (p.status !== 'nonracer') return { err: 'สกิลฟรีเฉพาะผู้เล่นนอก Top 10' };
      if (p.freeUsed) return { err: 'ใช้สกิลฟรีไปแล้ว' };
      if (!FREE_SKILL[mode]) return { err: 'เลือกช่วยหรือป่วน' };
      if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.freeUsed = true; name = FREE_SKILL[mode].name; res = this.applyFx(target, FREE_SKILL[mode].fx, id, name);
    } else {
      const it = ITEMS[item];
      if (!it || it.use === 'passive') return { err: 'ไอเทมนี้ทำงานเองตั้งแต่เริ่มแข่ง' };
      if ((p.items[item] || 0) - (p.used[item] || 0) <= 0) return { err: 'ไม่มีไอเทมนี้เหลือ' };
      if (it.use === 'self') { if (!R.runners[id]) return { err: 'ใช้ได้เฉพาะนักแข่ง' }; target = id; } else if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.used[item] = (p.used[item] || 0) + 1; name = it.name; res = this.applyFx(target, it.fx, id, name);
    }
    this.logEv(p.nick + ' ใช้ ' + name + (target !== id ? ' กับ ' + this.player(target).nick : '') + (res === 'blocked' ? ' แต่ถูกกัน' : ''));
    return { ok: true, blocked: res === 'blocked' };
  };
  P.useShuffle = function (p) {
    const R = this.s.race, t = this.s.t;
    if (R.endsAt - t <= CFG.shuffleLockSec * 1000) return { err: 'ใช้ไม่ได้ใน ' + CFG.shuffleLockSec + ' วินาทีสุดท้าย' };
    const live = Object.values(R.runners).filter((r) => !r.finishAt); // finished horses keep their place
    const d = shuffle(this.s, live.map((r) => r.dist));
    live.forEach((r, i) => { r.dist = d[i]; R.fx.push({ t, id: r.id, text: 'สลับ!', tone: 'shuffle' }); });
    p.ultUsed.shuffle = true; R.shuffleAt = t;
    this.logEv(p.nick + ' ใช้ ' + ULTS.shuffle.name + ' สลับตำแหน่งม้า ' + live.length + ' ตัว');
    return { ok: true };
  };
  P.raceMult = function (r, t) {
    const rc = CFG.race; let buff = 0, deb = 0, ub = 0, ud = 0;
    r.effects = r.effects.filter((e) => e.until > t);
    for (const e of r.effects) { if (e.kind === 'buff') { if (e.ult) ub += e.pct; else buff += e.pct; } else { if (e.ult) ud += e.pct; else deb += e.pct; } }
    const el = (t - this.s.race.startAt) / 1000, fat = Math.max(0, el - rc.fatigueAt - r.stamina) * rc.fatigue;
    return 1 + (Math.min(buff, rc.buffCap) - Math.min(deb, rc.debuffCap) + ub - ud - fat) / 100;
  };
  P.raceTick = function (dt) {
    const R = this.s.race, rc = CFG.race; if (!R || R.done) return;
    const t = this.s.t;
    for (const r of Object.values(R.runners)) {
      if (r.finishAt) continue;
      const rate = r.tapTimes.filter((x) => x > t - 1000).length;
      const v = (rc.base + rc.tapGain * Math.min(rate, rc.tapCap) / rc.tapCap) * this.raceMult(r, t);
      r.dist = Math.min(rc.length, r.dist + v * dt / 1000); r.power = Math.round(v * 10) / 10;
      if (r.dist >= rc.length) { r.finishAt = t; R.finished.push(r.id); }
    }
    if (R.finished.length === Object.keys(R.runners).length || t >= R.endsAt) this.finishRace();
  };
  P.finishRace = function () {
    const R = this.s.race; if (!R || R.done) return;
    R.done = true;
    R.result = Object.values(R.runners).sort((a, b) => (a.finishAt || Infinity) - (b.finishAt || Infinity) || b.dist - a.dist).map((r, i) => ({ id: r.id, place: i + 1, dist: Math.round(r.dist), taps: r.taps, accepted: r.accepted, finishAt: r.finishAt }));
    if (R.result.length) this.logEv('จบการแข่ง ' + this.player(R.result[0].id).nick + ' ชนะ');
  };

  // ---------- clock ----------
  P.enter = function () {
    const st = this.step();
    this.s.stepAt = this.s.t;
    if (st.kind === 'scenario' && !this.s.global) this.s.global = globalTheme(this.list());
    if (st.kind === 'open') this.s.games[st.phase].openAt = this.s.t;
    if (st.kind === 'reveal') this.scoreGame(st.phase);
    if (st.kind === 'top10') this.lockTop10();
    if (st.kind === 'shopOpen') this.s.shopEndsAt = this.s.t + this.s.shopSec * 1000;
    if (st.kind === 'lot') this.openLot(st.lot);
    if (st.kind === 'raceRun') this.startRace();
  };
  P.leave = function () {
    const st = this.step();
    if (st.kind === 'shopOpen') { this.s.t += CFG.tieMs; this.settleShop(); this.s.t -= CFG.tieMs; }
    if (st.kind === 'lot') this.closeLot();
    if (st.kind === 'raceRun') this.finishRace();
  };
  // Host edits. Items only before the shop opens; a pack only before its game starts, and it must pass validatePack.
  P.setItemConfig = function (item, v) {
    if (!ITEMS[item]) return { err: 'ไม่มีสินค้านี้' };
    if (this.s.step >= this.phaseIndex('shop') + 1) return { err: 'ร้านเปิดไปแล้ว แก้ไม่ได้' };
    const n = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    if (!v || !n(v.price, 1, 100) || !n(v.stock, 0, 500) || !n(v.max, 1, 3)) return { err: 'ราคา 1-100, สต็อก 0-500, ซื้อได้ต่อคน 1-3' };
    this.s.config.items[item] = { price: v.price, stock: v.stock, max: v.max };
    applyConfig(this.s.config); this.s.stock[item] = v.stock; return { ok: true };
  };
  P.setPackConfig = function (key, pk) {
    const d = DEF[key]; if (!d) return { err: 'ไม่มีชุดสถานการณ์นี้' };
    if (this.s.step >= this.phaseIndex(d.game)) return { err: 'เกมนี้เริ่มไปแล้ว แก้ไม่ได้' };
    if (!pk || typeof pk !== 'object') return { err: 'ข้อมูลไม่ถูกต้อง' };
    const ids = d.cards.map((c) => c.id);
    if (!Array.isArray(pk.cards) || pk.cards.map((c) => c && c.id).join() !== ids.join()) return { err: 'ต้องมีการ์ด 4 ใบ id เดิมตามลำดับ: ' + ids.join(', ') };
    const next = Object.assign(clone(pk), { world: d.world, game: d.game });
    const errs = validatePack(next);
    if (errs.length) return { err: 'ข้อมูลไม่ผ่าน: ' + errs.join(', ') };
    this.s.config.packs[key] = next; applyConfig(this.s.config); return { ok: true };
  };
  P.setShopSec = function (sec) { if (!Number.isInteger(sec) || sec < 20 || sec > 180) return { err: 'เวลาร้าน 20-180 วินาที' }; if (this.s.step > this.phaseIndex('shop')) return { err: 'ร้านเปิดไปแล้ว' }; this.s.shopSec = sec; return { ok: true }; };
  P.next = function () { if (this.s.step >= STEPS.length - 1) return false; this.leave(); this.s.step++; this.enter(); return true; };
  P.jump = function (phase) { const target = this.phaseIndex(phase); while (this.s.step < target) this.next(); };
  P.reset = function (seed) { const r = new Room(seed); this.s = r.s; applyConfig(this.s.config); };
  // Advance virtual time by dt ms (already scaled by speed). perSlice runs every 100 ms of virtual time (bots act there).
  P.tick = function (dt, perSlice) {
    const st = this.step(), slice = 100;
    if (this.s.paused) return false;
    for (let done = 0; done < dt; done += slice) {
      const d = Math.min(slice, dt - done);
      this.s.t += d;
      if (perSlice) perSlice();
      const cur = this.step();
      if (cur.kind === 'shopOpen') { this.settleShop(); if (this.s.t >= this.s.shopEndsAt + CFG.tieMs) { this.next(); continue; } }
      if (cur.kind === 'lot') { this.settleBids(); if (this.s.lot && this.s.t >= this.s.lot.endsAt + CFG.tieMs) { this.next(); continue; } }
      if (cur.kind === 'raceRun') { this.raceTick(d); if (this.s.race.done) { this.next(); continue; } }
      if (cur.dur && this.s.t >= this.s.stepAt + cur.dur * 1000) this.next();
    }
    return st !== this.step();
  };

  // ---------- bots (rehearsal only) ----------
  const NICKS = ['ปลาทู', 'มะนาว', 'ต้นข้าว', 'ฟ้าใส', 'บิว', 'แพนเค้ก', 'โอ๊ต', 'หมูกรอบ', 'จิ๊บ', 'ส้มโอ', 'เต๋า', 'ใบเตย', 'ก้อง', 'พิซซ่า', 'เมฆ', 'นัท', 'แอ๋ม', 'ปั้น', 'ข้าวปั้น', 'ทิว', 'ฝน', 'เจได', 'มิว', 'Fern', 'แบงก์', 'ภูมิ', 'กิ๊ฟ', 'ต่อ', 'ออม', 'เนย'];
  const ROLES = ['ลิงแม่ลูกอ่อน', 'พนักงานเซเว่น', 'เจ้าของร้านกาแฟ', 'นักศึกษาปีหนึ่ง', 'ผู้จัดการโครงการ', 'แม่ค้าออนไลน์', 'นักธุรกิจ', 'นักศึกษา', 'คนขายตั๋ว', 'ประธานชมรม', 'แม่ค้าข้าวเหนียวหมู', 'โปรแกรมเมอร์', 'คุณยายเชียร์ทุกนัด', 'ช่างภาพ'];
  const ANSWERS = ['ต้องมีสิ่งที่ทำให้บริการหลักใช้ได้ก่อน ของตกแต่งเลื่อนไปก่อนได้', 'ไฟฟ้ากับน้ำประปา ปกติไม่เคยคิดถึง แต่ดับเมื่อไรหงุดหงิดมาก', 'เลือกของที่เสี่ยงน้อยกว่าก่อน เพราะทรัพยากรมีน้อย พลาดแล้วเสียหายหนัก', 'ดูว่าอะไรรอแล้วเสียหายมากที่สุด และทำเสร็จเร็ว ทำอันนั้นก่อน', 'ไวไฟในมหาวิทยาลัย ใช้ทุกวันจนลืม พอล่มทีงานส่งไม่ได้', 'ขอเลือกเรื่องความปลอดภัยก่อน แม้ของอื่นดูน่าสนใจกว่า'];
  function Bots(room) { this.room = room; }
  Bots.prototype.ensure = function (n) {
    const s = this.room.s;
    let made = 0;
    while (this.room.list().length < n && made < 200) {
      const i = s.nextId;
      const r = this.room.join(NICKS[i % NICKS.length] + (i > NICKS.length ? i : ''), ROLES[Math.floor(rand(s) * ROLES.length)], true);
      if (!r.ok) break;
      const id = r.id, picks = shuffle(s, CRIT.slice()).slice(0, 3);
      this.room.setCriteria(id, picks); this.room.setAvatar(id, { hair: Math.floor(rand(s) * 6), style: Math.floor(rand(s) * 4), silk: Math.floor(rand(s) * 10), pattern: Math.floor(rand(s) * 4), acc: Math.floor(rand(s) * 7) });
      made++;
    }
  };
  // Each bot acts once per step at a random moment, like real players arriving at different times.
  Bots.prototype.act = function () {
    const room = this.room, s = room.s, st = room.step(), el = s.t - s.stepAt;
    const bots = room.list().filter((p) => p.bot);
    const due = (p, maxSec) => { p._d = p._d || {}; const k = st.id; if (p._d[k] === undefined) p._d[k] = rand(s) * maxSec * 1000; if (p._d[k] === -1 || el < p._d[k]) return false; p._d[k] = -1; return true; };
    for (const p of bots) {
      if (GAME_IDS.includes(st.phase)) {
        const g = st.phase, pk = room.pack(p, g), sharp = () => rand(s) < 0.65;
        if (st.kind === 'task' && due(p, 70)) {
          const placed = {};
          const ak = answerKey(pk);
          if (g === 'evc') for (const c of pk.cards) placed[c.id] = sharp() ? ak[c.id] : 'BOD'[Math.floor(rand(s) * 3)];
          else if (g === 'wsjf') { const k = wsjfKey(pk.cards), ord = shuffle(s, [0, 1, 2, 3]); pk.cards.forEach((c, i) => { placed[c.id] = rand(s) < 0.6 ? k[c.id] : ord[i]; }); if (new Set(Object.values(placed)).size !== 4) Object.assign(placed, k); }
          else for (const c of pk.cards) placed[c.id] = sharp() ? ak[c.id] : g === 'kano' ? [KANO_ANS[Math.floor(rand(s) * 5)], KANO_ANS[Math.floor(rand(s) * 5)]] : 'SCW'[Math.floor(rand(s) * 3)];
          room.submitTask(p.id, g, placed);
        }
        if (st.kind === 'rank' && p.crit && due(p, 50)) {
          const w = weights(p.crit), sorted = pk.cards.slice().sort((a, b) => cardFit(b, w) - cardFit(a, w)).map((c) => c.id);
          room.submitRank(p.id, g, rand(s) < 0.5 ? sorted.slice(0, 3) : shuffle(s, sorted.slice()).slice(0, 3));
        }
        if (st.kind === 'open' && due(p, 50)) room.submitAnswer(p.id, g, ANSWERS[Math.floor(rand(s) * ANSWERS.length)]);
      }
      if (st.kind === 'shopOpen' && due(p, 15)) {
        const mine = Object.keys(ITEMS).filter((k) => ITEMS[k].shop === room.shopOf(p));
        for (const k of shuffle(s, mine).slice(0, 1 + Math.floor(rand(s) * 3))) room.buy(p.id, k);
      }
      if (st.kind === 'lot' && s.lot && room.canBid(p, s.lot) && rand(s) < 0.02) {
        const lot = s.lot, next = lot.top ? lot.top + CFG.auction.inc * (1 + Math.floor(rand(s) * 3)) : CFG.auction.start;
        if (lot.leader !== p.id && next <= p.gold * 0.6) room.bid(p.id, next);
      }
      if (st.kind === 'raceRun' && s.race && !s.race.done) {
        const R = s.race;
        if (R.runners[p.id]) {
          if (rand(s) < 0.7) room.tap(p.id);
          const own = Object.keys(p.items).find((k) => ITEMS[k].use === 'self' && p.items[k] - (p.used[k] || 0) > 0);
          if (own && rand(s) < 0.01) room.useItem(p.id, own);
          const u = p.ults.find((x) => !p.ultUsed[x]); if (u && rand(s) < 0.01) room.useItem(p.id, 'ult:' + u);
        } else if (p.status === 'nonracer' && rand(s) < 0.004) {
          const ids = Object.keys(R.runners), lead = ids.slice().sort((a, b) => R.runners[b].dist - R.runners[a].dist)[0];
          const sab = rand(s) < 0.5, target = sab ? lead : ids[Math.floor(rand(s) * ids.length)];
          const own = Object.keys(p.items).find((k) => ITEMS[k].use === 'target' && p.items[k] - (p.used[k] || 0) > 0);
          const u = p.ults.find((x) => !p.ultUsed[x]);
          if (own) room.useItem(p.id, own, target); else if (!p.freeUsed) room.useItem(p.id, 'free', target, sab ? 'sabotage' : 'support');
          else if (u) room.useItem(p.id, 'ult:' + u, target);
        }
      }
    }
  };

  // ---------- self-test ----------
  function selfTest() {
    const out = [], ok = (name, cond, detail) => out.push({ name, pass: !!cond, detail: detail || '' });
    const bad = Object.entries(DEF).map(([k, v]) => [k, validatePack(v)]).filter(([, e]) => e.length);
    ok('ชุดสถานการณ์ 24 ชุดผ่านการตรวจ', Object.keys(DEF).length === 24 && !bad.length, bad.map(([k, e]) => k + ': ' + e.join(', ')).join(' | '));
    const ids = Object.values(DEF).flatMap((p) => p.cards.map((c) => c.id));
    ok('id การ์ดไม่ซ้ำกันทั้งคลัง', new Set(ids).size === ids.length);
    const picks = ['bv', 'un', 'tu'], cards = DEF['bv.evc'].cards, w = weights(picks);
    const best = cards.slice().sort((a, b) => cardFit(b, w) - cardFit(a, w)).map((c) => c.id);
    ok('ลำดับดีที่สุดได้ 8', criteriaScore(best.slice(0, 3), cards, picks).score === 8);
    ok('ลำดับแย่ที่สุดได้ 0', criteriaScore(best.slice().reverse().slice(0, 3), cards, picks).score === 0);
    const f = { bv: 2, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 };
    const tie = [{ id: 'a', fit: f }, { id: 'b', fit: f }, { id: 'c', fit: Object.assign({}, f, { bv: 1 }) }, { id: 'd', fit: Object.assign({}, f, { bv: 0, un: 1 }) }];
    ok('การ์ดเสมอสลับกันไม่เสียคะแนน', criteriaScore(['a', 'b', 'c'], tie, picks).score === criteriaScore(['b', 'a', 'c'], tie, picks).score);
    ok('เกณฑ์ต่างกัน คะแนนต่างกัน', criteriaScore(best.slice(0, 3), cards, picks).score !== criteriaScore(best.slice(0, 3), cards, ['ce', 'tr', 'dp']).score);
    ok('เกณฑ์ซ้ำถูกปฏิเสธ', (() => { try { weights(['bv', 'bv', 'un']); return false; } catch (e) { return true; } })());
    ok('Kano ใช้ตารางมาตรฐาน', DEF['bv.kano'].cards.map((c) => kanoClass(c.iv)).join('') === 'MOAR');
    ok('MoSCoW เทคนิคเต็ม 2', techniqueScore(DEF['bv.moscow'], { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'S', 'bv-m4': 'W' }) === 2);
    ok('ชั้น MUST เกินที่กำหนดถูกปฏิเสธ', validatePlacement(DEF['bv.moscow'], { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'M', 'bv-m4': 'W' }) !== null);
    ok('EVC คุ้มที่สุดไม่ใช่แค่ประโยชน์สูงสุด', evcKey(DEF['bv.evc'].cards).best === 'bv-e2');
    ok('WSJF งานใหญ่คุณค่าสูงไม่ได้มาก่อนเสมอ', wsjfKey(DEF['bv.wsjf'].cards)['bv-w3'] === 3);
    ok('ธีมกลางคิดจากน้ำหนักรวม', globalTheme([{ crit: ['tu', 'bv', 'un'] }, { crit: ['bv', 'tu', 'ce'] }, { crit: ['tu', 'ce', 'dp'] }]).top === 'tu');
    ok('ธีมกลางเสมอกันให้ Host เลือก', globalTheme([{ crit: ['tu', 'bv', 'un'] }, { crit: ['bv', 'tu', 'un'] }]).tie.join() === 'bv,tu');
    return out;
  }

  const API = { CRIT, CRIT_TH, CRIT_EN, CRIT_DESC, CLUE_TH, TECH, KANO_ANS_TH, KANO_TYPES, KANO_TH, KANO_TUTORIAL: SC.KANO_TUTORIAL, kanoClass, evcKey, evcBins, EVC_BINS, answerKey, KANO_ANS, wsjfKey, evcNet, LV, LV3, SIZE3,
    GAME_IDS, FOREVER, WORLDS, CONSTRAINT, EVENT, ITEMS, ITEM_TYPE_TH, ULTS, LOTS, FREE_SKILL, CFG, STEPS, PHASES, V,
    pack, packKeys: () => Object.keys(DEF), defaultPack: (k) => clone(DEF[k]), validatePack,
    applyConfig, criteriaScore, techniqueChecks, techniqueScore, themeFor, globalTheme, charLen, Room, Bots, selfTest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PD = API;
})(typeof self !== 'undefined' ? self : this);
