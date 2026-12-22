// PRIORITY DERBY engine: rules + in-memory room. Runs in the browser (window.PD) and in Node (module.exports). No dependencies.
// All state lives in room.s (plain JSON) so it can be snapshotted, saved and restored.
(function (root) {
  'use strict';
  const SC = typeof module !== 'undefined' && module.exports ? require('./scenarios.js') : root.PD_SCENARIOS;

  // ---------- criteria ----------
  const CRIT = ['bv', 'un', 'ce', 'tr', 'dp', 'tu'];
  // Short names on the phone (1-2 words); the one-line description is for the projector.
  const CRIT_TH = { bv: 'ทำเงิน', un: 'ผู้ใช้ขาดไม่ได้', ce: 'ประหยัด', tr: 'ลดเสี่ยง', dp: 'ปลดล็อกงานอื่น', tu: 'ด่วน' };
  const CRIT_EN = { bv: 'Business Value', un: 'User Necessity', ce: 'Cost & Effort', tr: 'Technical Risk', dp: 'Dependency', tu: 'Time Urgency' };
  const CRIT_DESC = {
    bv: 'ได้รายได้หรือกำไรเพิ่ม', un: 'ไม่มีแล้วผู้ใช้ทำงานหลักไม่ได้', ce: 'ใช้เงิน เวลา คน น้อย',
    tr: 'ลดโอกาสที่ระบบจะพัง', dp: 'ต้องเสร็จก่อน งานอื่นถึงเริ่มได้', tu: 'ช้าแล้วเสียโอกาส'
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
  const KANO_TH = { M: 'ต้องมี', O: 'ยิ่งมากยิ่งดี', A: 'ว้าว', I: 'เฉย ๆ', R: 'ไม่อยากได้', Q: 'ขัดกันเอง' };
  const KANO_CLS = ['M', 'O', 'A', 'I', 'R'];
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
    // The bank is written answer-first (M before W, Kano M-O-A-R); show it in a fixed scrambled order so position never hints the answer.
    const PERM = [[2, 0, 3, 1], [1, 3, 0, 2], [3, 2, 0, 1], [1, 0, 3, 2]], pi = PERM[(CRIT.indexOf(world) + GAME_IDS.indexOf(game)) % 4];
    if (cards.length === 4) cards.splice(0, 4, ...pi.map((i) => cards[i]));
    const o = { world, game, title: p.title, story: p.story, question: p.question, cards };
    if (game === 'moscow') o.gate = p.gate;
    return o;
  }
  const DEF = Object.fromEntries(CRIT.flatMap((w) => GAME_IDS.map((g) => [w + '.' + g, expand(w, g)])));
  let PACKS = clone(DEF);
  const pack = (world, game) => PACKS[world + '.' + game];
  // There are no per-player worlds any more: the whole room plays one story set (the Host picks it), so the projector can show it.
  const WORLDS = Object.fromEntries(CRIT.map((c) => [c, { name: SC.S[c].world, scene: SC.S[c].scene }]));

  // ---------- black market after each game: coins = that game's score, spent on points ----------
  // shortcut: prices and limits are prototype defaults, re-tune after a real class.
  const MARKET = {
    plus: { name: 'POWER UP', desc: '+1 คะแนนให้ตัวเอง', price: 3, max: 2 },
    guard: { name: 'SHIELD', desc: 'กันการโจมตี 1 ครั้ง', price: 2, max: 1 },
    // attacks: aimed at one of the 3 players nearest you (bomb hits all 3). A shield blocks one attack.
    hit: { name: 'HIT', desc: '−1 คะแนน', price: 3, max: 2, target: true },
    steal: { name: 'STEAL', desc: 'ขโมย 1 คะแนนมาเป็นของคุณ', price: 5, max: 1, target: true },
    bomb: { name: 'BOMB', desc: '−1 คะแนน ทั้ง 3 คน', price: 6, max: 1, target: true, all: true },
    drain: { name: 'DRAIN', desc: 'ทำให้เสีย 3 เหรียญ', price: 2, max: 1, target: true }
  };

  // ---------- shop, auction, race ----------
  // shortcut: prices, stock and effect sizes are prototype defaults chosen by Claude, not measured in a real class. Host can edit price/stock/max; confirm before production.
  // max = copies per person, 0 = no limit: racer passives are a scramble for a small shared stock (iron_will stops at 6 = the 90% resist ceiling, stamina at 10 = the tired part of the race).
  // use 'passive' = small cheap stat that works by itself; 'self' / 'target' = active skill the player taps.
  const ITEMS = {
    speed_boost: { shop: 'racer', type: 'boost', name: 'ความเร็ว', price: 2, stock: 15, max: 0, use: 'passive', desc: 'เร็วขึ้น 0.5%', fx: { buff: 0.5 } },
    stamina_boost: { shop: 'racer', type: 'boost', name: 'อึด', price: 2, stock: 10, max: 0, use: 'passive', desc: 'เหนื่อยช้าลง 1 วิ', fx: { stamina: 1 } },
    start_dash: { shop: 'racer', type: 'boost', name: 'ออกตัวไว', price: 2, stock: 10, max: 0, use: 'passive', desc: 'เริ่มนำ 2 เมตร', fx: { start: 2 } },
    tap_power: { shop: 'racer', type: 'boost', name: 'แรงกด', price: 2, stock: 10, max: 0, use: 'passive', desc: 'กด RUN แรงขึ้น 3%', fx: { tap: 3 } },
    iron_will: { shop: 'racer', type: 'boost', name: 'ใจเหล็ก', price: 2, stock: 6, max: 0, use: 'passive', desc: 'โดนป่วนเบาลง 15%', fx: { resist: 15 } },
    final_kick: { shop: 'racer', type: 'boost', name: 'สปรินต์ท้าย', price: 2, stock: 10, max: 0, use: 'passive', desc: '10 วิสุดท้าย +1%', fx: { kick: 1 } },
    horse_shield: { shop: 'racer', type: 'boost', name: 'Shield', price: 12, stock: 6, max: 1, use: 'self', desc: 'กันทุกอย่าง 4 วิ', fx: { immune: 4 } },
    acceleration: { shop: 'racer', type: 'boost', name: 'Acceleration', price: 8, stock: 10, max: 2, use: 'self', desc: 'เร็วขึ้น 3% นาน 4 วิ', fx: { buff: 3, dur: 4 } },
    skill_recovery: { shop: 'racer', type: 'boost', name: 'Skill Recovery', price: 9, stock: 10, max: 1, use: 'self', desc: 'ล้างผลโจมตีที่โดนอยู่', fx: { cleanse: 1 } },
    sharp_aim: { shop: 'non', type: 'support', name: 'เล็งแม่น', price: 2, stock: 60, max: 3, use: 'passive', desc: 'ไอเทมของคุณนานขึ้น 20%', fx: { dur: 20 } },
    big_power: { shop: 'non', type: 'support', name: 'พลังแรง', price: 2, stock: 60, max: 2, use: 'passive', desc: 'ไอเทมของคุณแรงขึ้น 0.2%', fx: { power: 0.2 } },
    extra_free: { shop: 'non', type: 'support', name: 'สกิลฟรี +1', price: 3, stock: 60, max: 1, use: 'passive', desc: 'ใช้ CHEER/BANANA ฟรีเพิ่ม 1 ครั้ง', fx: { free: 1 } },
    cheer_boost: { shop: 'non', type: 'support', name: 'Cheer Boost', price: 5, stock: 40, max: 2, use: 'target', desc: 'ม้าเร็วขึ้น 0.5% นาน 6 วิ', fx: { buff: 0.5, dur: 6 } },
    guardian_charm: { shop: 'non', type: 'support', name: 'Guardian Charm', price: 10, stock: 20, max: 1, use: 'target', desc: 'ให้โล่กัน 1 ครั้ง', fx: { shield: 1 } },
    recovery_signal: { shop: 'non', type: 'support', name: 'Recovery Signal', price: 7, stock: 20, max: 1, use: 'target', desc: 'ล้างผลโจมตีให้ม้า', fx: { cleanse: 1 } },
    banana_peel: { shop: 'non', type: 'sabotage', name: 'Banana Peel', price: 5, stock: 40, max: 2, use: 'target', desc: 'ม้าช้าลง 0.5% นาน 5 วิ', fx: { debuff: 0.5, dur: 5 } },
    dark_snare: { shop: 'non', type: 'trap', name: 'Dark Snare', price: 11, stock: 20, max: 1, use: 'target', desc: 'ม้าช้าลง 1.5% นาน 5 วิ', fx: { debuff: 1.5, dur: 5 } },
    disrupt_signal: { shop: 'non', type: 'disrupt', name: 'Disrupt Signal', price: 7, stock: 20, max: 1, use: 'target', desc: 'ล้างบัพของม้า', fx: { dispel: 1 } }
  };
  // phase 1 = Racer auction (Top 10, self), phase 2 = Supporter auction (outside Top 10, aimed at a horse)
  const ULTS = {
    nitro: { phase: 1, name: 'NITRO OVERDRIVE', desc: 'เร็วขึ้น 30% นาน 8 วินาที' },
    fortress: { phase: 1, name: 'ROYAL FORTRESS', desc: 'ล้างผลโจมตี กันทุกอย่าง 15 วินาที และเร็วขึ้น 5%' },
    accel_core: { phase: 1, name: 'ACCELERATION CORE', desc: 'เร็วขึ้น 15% นาน 15 วินาที' },
    stamina_over: { phase: 1, name: 'STAMINA OVERDRIVE', desc: 'ไม่เหนื่อยจนจบ และเร็วขึ้น 8% นาน 10 วินาที' },
    second_wind: { phase: 1, name: 'SECOND WIND', desc: 'ล้างผลโจมตี แล้วเร็วขึ้น 25% นาน 6 วินาที' },
    grandstand: { phase: 2, name: 'GRANDSTAND CHEER', desc: 'ม้าเป้าหมายเร็วขึ้น 20% นาน 8 วินาที', target: true },
    shuffle: { phase: 2, name: 'CHAOS COMMAND', desc: 'สุ่มสลับตำแหน่งม้าทุกตัวที่ยังไม่เข้าเส้นชัย ใช้ไม่ได้ใน 10 วินาทีสุดท้าย' },
    // chaos lots: no speed change, they make the racer's own phone hard to use (and the horse wobble on the projector)
    jitter: { phase: 2, name: 'JITTER RUN', desc: 'ปุ่ม RUN ของม้าเป้าหมายหดเล็กแล้ววิ่งหนีไปมาทั่วจอ 6 วินาที ม้าเดินเป๋ข้ามเลน', target: true },
    ink: { phase: 2, name: 'INK BOMB', desc: 'สาดหมึกเต็มจอมือถือม้าเป้าหมาย 6 วินาที มองไม่เห็นอะไรเลย', target: true },
    tornado: { phase: 2, name: 'TORNADO', desc: 'ปุ่ม RUN ของนักแข่งทุกคนหมุนติ้วไปมา 4 วินาที ม้าทุกตัวเซ (ตัวที่มีโล่รอด)' },
    guardian_sig: { phase: 2, name: 'GUARDIAN SIGNAL', desc: 'ม้าเป้าหมายกันทุกอย่าง 12 วินาที และเร็วขึ้น 5%', target: true }
  };
  const LOTS = { 1: Object.keys(ULTS).filter((k) => ULTS[k].phase === 1), 2: Object.keys(ULTS).filter((k) => ULTS[k].phase === 2) };
  const FREE_SKILL = { support: { name: 'CHEER', fx: { buff: 0.5, dur: 6 } }, sabotage: { name: 'BANANA', fx: { debuff: 0.5, dur: 5 } } };
  const DEFAULT_ITEMS = clone(ITEMS);

  // Points per game: technique 4 (one per card) + star card on your own criteria 6.
  const PTS = { tech: 4, crit: 6 };
  const CFG = {
    tieMs: 50, maxPlayers: 100, gold: 100, shopSec: 60, shuffleLockSec: 10,
    auction: { start: 10, inc: 2, base: 30, snipe: 5, ext: 5, max: 50 },
    // shortcut: race length and speeds are prototype defaults for a 30 s race, re-tune after a real class.
    race: { sec: 30, length: 210, tapCap: 8, buffCap: 3, debuffCap: 3, base: 3, tapGain: 6, fatigueAt: 20, fatigue: 2 },
    // shortcut: Ultimate sizes are set to feel big in a 30 s race; re-tune after a real class. Host can edit them.
    ult: { nitro: { pct: 30, dur: 8 }, fortress: { dur: 15 }, accel_core: { pct: 15, dur: 15 }, second_wind: { pct: 25, dur: 6 }, grandstand: { pct: 20, dur: 8 }, guardian_sig: { dur: 12 }, jitter: { dur: 6 }, ink: { dur: 6 }, tornado: { dur: 4 } }
  };

  // ---------- steps (min = official minute in the 60-minute timeline) ----------
  // Each technique: look at the projector, tap on the phone (technique + one star card), answer on the projector, black market.
  // A talk step has no timer: the teacher explains with slides, then the Host moves on.
  const TALK = (phase, min) => ({ id: phase + '.talk', phase, kind: 'talk', slot: phase, dur: null, min });
  const TALK_SLOTS = [['criteria', 'ก่อนเลือกเกณฑ์'], ['moscow', 'ก่อน MoSCoW'], ['kano', 'ก่อน Kano'], ['evc', 'ก่อน EVC'], ['wsjf', 'ก่อน WSJF'], ['shop', 'ก่อนแจก 100 Gold'], ['conclusion', 'สรุปเนื้อหา (ตอนจบ)']];
  const G = (g, min) => [TALK(g, min)].concat([['scenario', 30], ['task', 75], ['reveal', 30], ['market', 30]].map(([k, d]) => ({ id: g + '.' + k, phase: g, kind: k, dur: d, min: null })));
  const STEPS = [
    { id: 'join', phase: 'join', kind: 'join', dur: 180, min: 0 },
    { id: 'profile', phase: 'profile', kind: 'profile', dur: 180, min: 3 },
    TALK('criteria', 6),
    { id: 'criteria', phase: 'criteria', kind: 'criteria', dur: 120, min: null },
    ...G('moscow', 9), ...G('kano', 12), ...G('evc', 15), ...G('wsjf', 18),
    { id: 'top10', phase: 'top10', kind: 'top10', dur: 90, min: 21 },
    TALK('shop', 23),
    { id: 'shop.brief', phase: 'shop', kind: 'shopBrief', dur: 30, min: null },
    { id: 'shop.open', phase: 'shop', kind: 'shopOpen', dur: null },
    { id: 'shop.wrap', phase: 'shop', kind: 'shopWrap', dur: 30 },
    { id: 'auction.brief', phase: 'auction', kind: 'auctionBrief', dur: 30, min: 25 },
    ...LOTS[1].map((l) => ({ id: 'auction.' + l, phase: 'auction', kind: 'lot', lot: l, dur: null })),
    { id: 'auction.mid', phase: 'auction', kind: 'auctionMid', dur: 15 },
    ...LOTS[2].map((l) => ({ id: 'auction.' + l, phase: 'auction', kind: 'lot', lot: l, dur: null })),
    { id: 'auction.wrap', phase: 'auction', kind: 'auctionWrap', dur: 30 },
    { id: 'race.brief', phase: 'race', kind: 'raceBrief', dur: 90, min: 31 },
    { id: 'race.run', phase: 'race', kind: 'raceRun', dur: null, min: 33 },
    { id: 'race.result', phase: 'race', kind: 'raceResult', dur: 120 },
    { id: 'recap', phase: 'conclusion', kind: 'recap', dur: null, min: 35 }, // built-in summary slide, stays until the Host moves on
    TALK('conclusion', null), // the teacher's own content-summary slides (page range set by the Host), after the built-in recap
    { id: 'conclusion', phase: 'conclusion', kind: 'conclusion', dur: 1500, min: null }
  ];
  const PHASES = [['join', 'QR Lobby', 0], ['profile', 'ชื่อ บทบาท ชุด', 3], ['criteria', 'เลือกเกณฑ์', 6], ['moscow', 'MoSCoW', 9], ['kano', 'Kano', 12], ['evc', 'EVC', 15], ['wsjf', 'WSJF', 18],
    ['top10', 'Top 10 + Derby', 21], ['shop', 'ร้านค้า', 23], ['auction', 'ประมูล 2 เฟส', 25], ['race', 'Racer Lobby + แข่ง', 31], ['conclusion', 'สรุปผล + สไลด์', 35]];

  // ---------- pure scoring ----------
  const r1 = (x) => Math.round(x * 10) / 10;
  function weights(picks) {
    if (!Array.isArray(picks) || picks.length !== 3 || new Set(picks).size !== 3 || !picks.every((p) => CRIT.includes(p))) throw new Error('criteria must be 3 distinct ids');
    const w = Object.fromEntries(CRIT.map((c) => [c, 0]));
    picks.forEach((c, i) => { w[c] = 3 - i; });
    return w;
  }
  const cardFit = (card, w) => CRIT.reduce((s, c) => s + w[c] * card.fit[c], 0);
  // Criteria Alignment 0-6: the one "star card" the player taps, against the best and worst card for their own weighted criteria.
  // Cards with equal fit give the same score, so ties never cost points.
  function pickScore(id, cards, picks) {
    const w = weights(picks), c = cards.find((x) => x.id === id);
    if (!c) throw new Error('pick one of the 4 cards');
    const order = cards.map((x) => ({ id: x.id, fit: cardFit(x, w) })).sort((a, b) => b.fit - a.fit);
    const best = order[0].fit, worst = order[order.length - 1].fit, got = cardFit(c, w);
    return { score: best === worst ? PTS.crit : r1(PTS.crit * (got - worst) / (best - worst)), got, best, worst, order };
  }
  // The correct class or placement per card. Kano: the class the standard table gives the interview (players answer with two sliders).
  function answerKey(pk) {
    const g = pk.game;
    if (g === 'evc') return evcBins(pk.cards);
    if (g === 'wsjf') return wsjfKey(pk.cards);
    return Object.fromEntries(pk.cards.map((c) => [c.id, g === 'kano' ? kanoClass(c.iv) : c.key]));
  }
  // Kano has no wrong answer: the class of the interview = 1, any other pair of sliders = 0.1-0.9 by how near it is (8 steps = furthest).
  function kanoNear(got, key) {
    if (kanoClass(got) === kanoClass(key)) return 1;
    const gap = [0, 1].reduce((s, i) => s + Math.abs(KANO_ANS.indexOf(got[i]) - KANO_ANS.indexOf(key[i])), 0);
    return Math.max(0.1, r1(1 - gap / 8));
  }
  // Technique Mastery 0-4: 1 point per card in every game.
  function techniqueChecks(pk, placed) {
    const ak = answerKey(pk);
    return pk.cards.map((c) => { const raw = placed ? placed[c.id] : undefined, kano = pk.game === 'kano' && Array.isArray(raw), got = pk.game === 'kano' ? (kano ? kanoClass(raw) : undefined) : raw;
      const pts = kano ? kanoNear(raw, c.iv) : got === ak[c.id] ? 1 : 0; return { id: c.id, key: ak[c.id], got, ok: pts > 0, pts }; });
  }
  const techniqueScore = (pk, placed) => r1(techniqueChecks(pk, placed).reduce((s, x) => s + x.pts, 0));
  function validatePlacement(pk, placed) {
    if (!placed || typeof placed !== 'object' || Array.isArray(placed)) return 'ไม่มีข้อมูลการวาง';
    const ids = pk.cards.map((c) => c.id);
    for (const id of ids) if (placed[id] === undefined) return 'วางการ์ดให้ครบ 4 ใบ';
    if (pk.game === 'moscow') { if (ids.some((id) => !['M', 'S', 'C', 'W'].includes(placed[id]))) return 'ชั้นไม่ถูกต้อง'; if (ids.filter((id) => placed[id] === 'M').length > pk.gate) return 'ชั้น MUST เกิน ' + pk.gate + ' ใบ'; }
    if (pk.game === 'kano' && ids.some((id) => !Array.isArray(placed[id]) || placed[id].length !== 2 || !placed[id].every((x) => KANO_ANS.includes(x)))) return 'เลื่อนให้ครบ 2 แถบทุกใบ';
    if (pk.game === 'evc' && ids.some((id) => !['B', 'O', 'D'].includes(placed[id]))) return 'ช่อง EVC ไม่ถูกต้อง';
    if (pk.game === 'wsjf' && (ids.some((id) => ![0, 1, 2, 3].includes(placed[id])) || new Set(ids.map((id) => placed[id])).size !== 4)) return 'แต่ละช่องวางได้ 1 ใบ';
    return null;
  }
  // Every pack (default or Host-edited) must pass this before it can be played. Keeps answer keys grounded in the technique.
  function validatePack(pk) {
    const errs = [], lvl = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, txt = (s, n) => typeof s === 'string' && s.trim() && [...s].length <= n;
    if (!pk || !Array.isArray(pk.cards) || pk.cards.length !== 4) return ['need 4 cards'];
    if (!txt(pk.title, 60) || !txt(pk.story, 200)) errs.push('title/story text');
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

  // ---------- rng ----------
  function rand(s) { // mulberry32 on s.rng
    let t = (s.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- room ----------
  const V = 5; // bump when the saved state shape changes; the server starts a fresh room for an older file
  function Room(seed) {
    this.s = {
      v: V, rng: seed >>> 0 || 7, t: 0, step: 0, stepAt: 0, speed: 1, paused: false, hold: false,
      players: {}, order: [], nextId: 1,
      games: Object.fromEntries(GAME_IDS.map((g) => [g, { scored: false }])),
      set: 'bv', mlog: [], talk: {}, top10: null, shopSec: CFG.shopSec,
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
  P.world = function () { return this.s.set; };
  P.pack = function (p, game) { return pack(this.s.set, game); };
  P.setSet = function (w) { if (!CRIT.includes(w)) return { err: 'ไม่มีชุดโจทย์นี้' }; if (this.s.step >= this.phaseIndex('moscow')) return { err: 'เกมเริ่มแล้ว เปลี่ยนชุดโจทย์ไม่ได้' }; this.s.set = w; return { ok: true }; };

  // Capacity is checked and the player added in the same synchronous call, so two joins can never both take the last seat.
  P.join = function (nick, role, isBot) {
    nick = String(nick || '').trim(); role = String(role || '').trim();
    if (!charLen(nick) || charLen(nick) > 12) return { err: 'ชื่อเล่นต้องมี 1 ถึง 12 ตัวอักษร' };
    if (!charLen(role) || charLen(role) > 40) return { err: 'บทบาทต้องมี 1 ถึง 40 ตัวอักษร' };
    if (this.past('top10')) return { err: 'ห้องเลยช่วงลงทะเบียนแล้ว' };
    if (this.s.order.length >= CFG.maxPlayers) return { err: 'ROOM FULL ห้องเต็มแล้ว ' + CFG.maxPlayers + '/' + CFG.maxPlayers + ' คน', full: true };
    const id = 'p' + this.s.nextId++;
    this.s.players[id] = { id, nick, role, bot: !!isBot, joinedAt: this.s.t, crit: null, avatar: null, games: {},
      status: null, gold: CFG.gold, items: {}, used: {}, freeN: 0, ults: [], ultUsed: {}, notes: [],
      coins: 0, bonus: 0, guard: 0, mk: {} };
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
  P.gameState = function (p, game) { return p.games[game] || (p.games[game] = { placed: null, pick: null, tech: 0, crit: 0 }); };
  P.submitTask = function (id, game, placed) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'task') return { err: 'ไม่อยู่ในช่วงภารกิจ' };
    const e = validatePlacement(this.pack(p, game), placed); if (e) return { err: e };
    this.gameState(p, game).placed = clone(placed); return { ok: true };
  };
  // The star card: the one card that fits the player's own criteria best. Same step as the technique, changeable until time runs out.
  P.submitPick = function (id, game, cardId) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'task') return { err: 'ไม่อยู่ในช่วงภารกิจ' };
    if (!p.crit) return { err: 'ยังไม่ได้เลือกเกณฑ์' };
    if (!this.pack(p, game).cards.some((c) => c.id === cardId)) return { err: 'เลือกการ์ด 1 ใบจาก 4 ใบ' };
    this.gameState(p, game).pick = cardId; return { ok: true };
  };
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
      gs.tech = gs.placed ? techniqueScore(pk, gs.placed) : 0;
      gs.crit = gs.pick && p.crit ? pickScore(gs.pick, pk.cards, p.crit).score : 0;
      p.coins = (p.coins || 0) + Math.round(gs.tech + gs.crit); // black-market coins = this game's score
    }
    this.s.games[game].scored = true;
  };
  P.learning = function (p) { return r1(GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].tech + p.games[g].crit : 0), 0)); };
  // Leaderboard score = learning + black-market points, never below 0. Gold and the race never change it.
  P.total = function (p) { return Math.max(0, r1(this.learning(p) + (p.bonus || 0))); };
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
  // Who a player may sabotage: the 3 nearest above them (for the leader, the 3 chasing below).
  // Fixed when the market opens (p.mtg) so the 3 buttons on the phone don't jump while everyone buys.
  P.marketTargets = function (p, rk) {
    if (!rk && p.mtg && this.step().kind === 'market') return p.mtg.map((id) => this.player(id)).filter(Boolean);
    rk = rk || this.ranked(); const i = rk.indexOf(p), out = [];
    for (let k = i - 1; k >= 0 && out.length < 3; k--) out.push(rk[k]);
    for (let k = i + 1; k < rk.length && out.length < 3; k++) out.push(rk[k]);
    return out;
  };
  P.marketBuy = function (id, item, targetId) {
    const p = this.player(id), st = this.step(), it = MARKET[item];
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.kind !== 'market') return { err: 'ตลาดมืดยังไม่เปิด' };
    if (!it) return { err: 'ไม่มีสินค้านี้' };
    const mk = p.mk[st.phase] || (p.mk[st.phase] = {});
    if ((mk[item] || 0) >= it.max) return { err: 'รอบนี้ซื้อ ' + it.name + ' ครบแล้ว' };
    if (p.coins < it.price) return { err: 'เหรียญไม่พอ' };
    if (item === 'guard' && p.guard) return { err: 'มีโล่อยู่แล้ว' };
    let victims = [];
    if (it.all) victims = this.marketTargets(p);
    else if (it.target) { const t = this.player(targetId); if (!t || !this.marketTargets(p).includes(t)) return { err: 'เลือกเป้าจาก 3 คนที่อยู่ใกล้คุณ' }; victims = [t]; }
    if (it.target && !victims.length) return { err: 'ยังไม่มีเป้า' };
    p.coins -= it.price; mk[item] = (mk[item] || 0) + 1;
    const log = (to, res) => { this.s.mlog.push({ t: this.s.t, by: id, to, item, res }); if (this.s.mlog.length > 40) this.s.mlog.shift(); };
    if (item === 'plus') { p.bonus = (p.bonus || 0) + 1; log(null, 'ok'); }
    if (item === 'guard') { p.guard = 1; log(null, 'ok'); }
    let blocked = 0;
    for (const t of victims) {
      if (t.guard) { t.guard = 0; blocked++; this.note(t, 'โล่กัน ' + it.name + ' ของ ' + p.nick + ' ไว้ได้', 'good'); log(t.id, 'blocked'); continue; }
      if (item === 'drain') { t.coins = Math.max(0, (t.coins || 0) - 3); this.note(t, p.nick + ' ทำให้คุณเสีย 3 เหรียญ', 'bad'); }
      else { t.bonus = (t.bonus || 0) - 1; this.note(t, 'โดน ' + it.name + ' จาก ' + p.nick + ' −1 คะแนน', 'bad'); }
      if (item === 'steal') p.bonus = (p.bonus || 0) + 1;
      log(t.id, 'ok');
    }
    return { ok: true, blocked, hits: victims.length - blocked };
  };
  P.freeLeft = function (p) { return 1 + (p.items.extra_free || 0) - (p.freeN || 0); };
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
      else if (it.max && have >= it.max) err = 'ซื้อ ' + it.name + ' ครบจำนวนแล้ว';
      else if (p.gold < it.price) err = 'Gold ไม่พอ';
      if (err) { this.note(p, 'ซื้อ ' + it.name + ' ไม่สำเร็จ: ' + err + ' (ไม่เสียเงิน)', 'bad'); return; }
      this.s.stock[x.item]--; p.items[x.item] = have + 1; p.gold -= it.price;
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
      const n = (k) => (it[k] || 0) * Object.values(ITEMS[k].fx)[0]; // passive stats stack per copy bought
      R.runners[id] = { id, dist: n('start_dash'), taps: 0, accepted: 0, tapTimes: [], effects: [], shields: 0, stamina: n('stamina_boost'), immuneUntil: 0, finishAt: null, power: 0,
        tapMul: 1 + n('tap_power') / 100, resist: n('iron_will'), kick: n('final_kick') };
      for (let i = 0; i < (it.speed_boost || 0); i++) R.runners[id].effects.push({ kind: 'buff', pct: ITEMS.speed_boost.fx.buff, until: FOREVER, src: id, name: ITEMS.speed_boost.name });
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
    if (fx.debuff || fx.dispel || fx.chaos) {
      if (r.immuneUntil > t) { R.fx.push({ t, id: targetId, text: 'กันได้', tone: 'shield' }); return 'blocked'; }
      if (r.shields > 0) { r.shields--; R.fx.push({ t, id: targetId, text: 'โล่กันได้', tone: 'shield' }); return 'blocked'; }
    }
    if (fx.cleanse) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); R.fx.push({ t, id: targetId, text: 'ฟื้นตัว', tone: 'buff' }); }
    if (fx.buff) { r.effects.push({ kind: 'buff', pct: fx.buff, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '+' + fx.buff + '%', tone: 'buff' }); }
    if (fx.debuff) { const pct = r1(fx.debuff * (1 - Math.min(90, r.resist || 0) / 100)); r.effects.push({ kind: 'debuff', pct, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '-' + pct + '%', tone: 'debuff' }); }
    if (fx.shield) { r.shields += fx.shield; R.fx.push({ t, id: targetId, text: '+โล่', tone: 'shield' }); }
    if (fx.dispel) { r.effects = r.effects.filter((e) => !(e.kind === 'buff' && e.until < FOREVER && !e.ult)); R.fx.push({ t, id: targetId, text: 'ล้างบัพ', tone: 'debuff' }); }
    if (fx.immune) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); r.immuneUntil = t + fx.immune * 1000; R.fx.push({ t, id: targetId, text: 'กันทุกอย่าง', tone: 'shield' }); }
    if (fx.chaos) { r.effects.push({ kind: 'chaos', type: fx.chaos, until: t + fx.dur * 1000, src, name }); R.fx.push({ t, id: targetId, text: name, tone: 'chaos' }); }
    if (fx.noFatigue) { r.stamina = 999; R.fx.push({ t, id: targetId, text: 'ไม่เหนื่อย', tone: 'buff' }); }
    if (R.fx.length > 80) R.fx.splice(0, R.fx.length - 80);
    return 'ok';
  };
  P.ultFx = function (u) {
    const c = this.s.ultCfg;
    return { nitro: { buff: c.nitro.pct, dur: c.nitro.dur }, fortress: { immune: c.fortress.dur, buff: 5, dur: c.fortress.dur }, accel_core: { buff: c.accel_core.pct, dur: c.accel_core.dur }, stamina_over: { noFatigue: 1, buff: 8, dur: 10 },
      second_wind: { cleanse: 1, buff: c.second_wind.pct, dur: c.second_wind.dur }, grandstand: { buff: c.grandstand.pct, dur: c.grandstand.dur }, guardian_sig: { immune: c.guardian_sig.dur, buff: 5, dur: c.guardian_sig.dur },
      jitter: { chaos: 'jitter', dur: (c.jitter || CFG.ult.jitter).dur }, ink: { chaos: 'ink', dur: (c.ink || CFG.ult.ink).dur }, tornado: { chaos: 'spin', dur: (c.tornado || CFG.ult.tornado).dur } }[u];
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
      if (u === 'tornado') { // hits every racer at once
        p.ultUsed[u] = true; const out = Object.keys(R.runners).map((rid) => this.applyFx(rid, this.ultFx(u), id, name, true));
        this.logEv(p.nick + ' ใช้ ' + name + ' โดน ' + out.filter((x) => x === 'ok').length + ' ตัว'); return { ok: true, blocked: out.every((x) => x === 'blocked') };
      }
      if (ULTS[u].phase === 1) { if (p.status !== 'racer') return { err: 'ใช้กับม้าตัวเอง' }; target = id; } else if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.ultUsed[u] = true; res = this.applyFx(target, this.ultFx(u), id, name, true);
    } else if (item === 'free') {
      if (p.status !== 'nonracer') return { err: 'สกิลฟรีเฉพาะผู้เล่นนอก Top 10' };
      if (this.freeLeft(p) <= 0) return { err: 'ใช้สกิลฟรีหมดแล้ว' };
      if (!FREE_SKILL[mode]) return { err: 'เลือกช่วยหรือป่วน' };
      if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.freeN = (p.freeN || 0) + 1; name = FREE_SKILL[mode].name; res = this.applyFx(target, this.supFx(p, FREE_SKILL[mode].fx), id, name);
    } else {
      const it = ITEMS[item];
      if (!it || it.use === 'passive') return { err: 'ไอเทมนี้ทำงานเองตั้งแต่เริ่มแข่ง' };
      if ((p.items[item] || 0) - (p.used[item] || 0) <= 0) return { err: 'ไม่มีไอเทมนี้เหลือ' };
      if (it.use === 'self') { if (!R.runners[id]) return { err: 'ใช้ได้เฉพาะนักแข่ง' }; target = id; } else if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.used[item] = (p.used[item] || 0) + 1; name = it.name; res = this.applyFx(target, it.use === 'target' ? this.supFx(p, it.fx) : it.fx, id, name);
    }
    this.logEv(p.nick + ' ใช้ ' + name + (target !== id ? ' กับ ' + this.player(target).nick : '') + (res === 'blocked' ? ' แต่ถูกกัน' : ''));
    return { ok: true, blocked: res === 'blocked' };
  };
  // A supporter's passives (Sharp Aim, Big Power) make their timed buffs and debuffs longer and stronger.
  P.supFx = function (p, fx) {
    const o = Object.assign({}, fx), pow = (p.items.big_power || 0) * ITEMS.big_power.fx.power, aim = (p.items.sharp_aim || 0) * ITEMS.sharp_aim.fx.dur;
    if (o.buff) o.buff = r1(o.buff + pow); if (o.debuff) o.debuff = r1(o.debuff + pow);
    if (o.dur) o.dur = r1(o.dur * (1 + aim / 100));
    return o;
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
    const rc = CFG.race; let own = 0, buff = 0, deb = 0, ub = 0, ud = 0; // own = passives bought in the shop: outside the buff cap, so every copy counts
    r.effects = r.effects.filter((e) => e.until > t);
    for (const e of r.effects) { if (e.kind === 'buff') { if (e.ult) ub += e.pct; else if (e.until >= FOREVER) own += e.pct; else buff += e.pct; } else if (e.kind === 'debuff') { if (e.ult) ud += e.pct; else deb += e.pct; } }
    const el = (t - this.s.race.startAt) / 1000, fat = Math.max(0, el - rc.fatigueAt - r.stamina) * rc.fatigue;
    const kick = this.s.race.endsAt - t <= 10000 ? r.kick || 0 : 0;
    return 1 + (own + Math.min(buff, rc.buffCap) - Math.min(deb, rc.debuffCap) + ub - ud - fat + kick) / 100;
  };
  P.raceTick = function (dt) {
    const R = this.s.race, rc = CFG.race; if (!R || R.done) return;
    const t = this.s.t;
    for (const r of Object.values(R.runners)) {
      if (r.finishAt) continue;
      const rate = r.tapTimes.filter((x) => x > t - 1000).length;
      const v = (rc.base + rc.tapGain * (r.tapMul || 1) * Math.min(rate, rc.tapCap) / rc.tapCap) * this.raceMult(r, t);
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
  // Move time on. While the Host holds the countdown (s.hold) every deadline moves along with it: the time left stays put,
  // but answers, purchases, bids and horses keep going. s.paused is the other one: it freezes the whole game.
  P.advance = function (d) {
    const s = this.s; s.t += d;
    if (!s.hold) return;
    s.stepAt += d; if (s.shopEndsAt) s.shopEndsAt += d;
    if (s.lot && !s.lot.closed) { s.lot.startedAt += d; s.lot.endsAt += d; }
    if (s.race && !s.race.done) s.race.endsAt += d;
  };
  P.enter = function () {
    const st = this.step();
    this.s.stepAt = this.s.enterAt = this.s.t; this.s.hold = false; // a hold belongs to one step, the next one counts down again
    if (st.kind === 'talk') { const m = this.s.talk[st.slot]; if (m) this.s.slide = { deck: m.deck, idx: m.from, on: true }; }
    if (st.kind === 'reveal') this.scoreGame(st.phase);
    if (st.kind === 'market') { const rk = this.ranked(); for (const p of rk) p.mtg = this.marketTargets(p, rk).map((x) => x.id); }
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
    if (st.kind === 'talk' && this.s.slide) this.s.slide.on = false;
  };
  // Host: which deck pages each talk step shows (0-based, inclusive).
  P.setTalk = function (slot, v) {
    if (!TALK_SLOTS.some((x) => x[0] === slot)) return { err: 'ไม่มีช่วงนี้' };
    if (!v) { delete this.s.talk[slot]; return { ok: true }; }
    const n = (x) => Number.isInteger(x) && x >= 0 && x < 1000;
    if (typeof v.deck !== 'string' || !v.deck || v.deck.length > 40 || !n(v.from) || !n(v.to) || v.to < v.from) return { err: 'หน้าเริ่มต้องไม่มากกว่าหน้าจบ' };
    this.s.talk[slot] = { deck: v.deck, from: v.from, to: v.to }; return { ok: true };
  };
  // Host edits. Items only before the shop opens; a pack only before its game starts, and it must pass validatePack.
  P.setItemConfig = function (item, v) {
    if (!ITEMS[item]) return { err: 'ไม่มีสินค้านี้' };
    if (this.s.step >= STEPS.findIndex((x) => x.kind === 'shopOpen')) return { err: 'ร้านเปิดไปแล้ว แก้ไม่ได้' };
    const n = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    if (!v || !n(v.price, 1, 100) || !n(v.stock, 0, 500) || !n(v.max, 0, 9)) return { err: 'ราคา 1-100, สต็อก 0-500, ซื้อได้ต่อคน 1-9 (0 = ไม่จำกัด)' };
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
  P.setShopSec = function (sec) { if (!Number.isInteger(sec) || sec < 20 || sec > 180) return { err: 'เวลาร้าน 20-180 วินาที' }; if (this.s.step >= STEPS.findIndex((x) => x.kind === 'shopOpen')) return { err: 'ร้านเปิดไปแล้ว' }; this.s.shopSec = sec; return { ok: true }; };
  P.next = function () { if (this.s.step >= STEPS.length - 1) return false; this.leave(); this.s.step++; this.enter(); return true; };
  P.jump = function (phase) { const target = this.phaseIndex(phase); while (this.s.step < target) this.next(); };
  P.reset = function (seed) { const r = new Room(seed); this.s = r.s; applyConfig(this.s.config); };
  // Advance virtual time by dt ms (already scaled by speed). perSlice runs every 100 ms of virtual time (bots act there).
  P.tick = function (dt, perSlice) {
    const st = this.step(), slice = 100;
    if (this.s.paused) return false;
    for (let done = 0; done < dt; done += slice) {
      const d = Math.min(slice, dt - done);
      this.advance(d);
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
    const room = this.room, s = room.s, st = room.step(), el = s.t - (s.enterAt || 0); // enterAt, not stepAt: bots keep playing while the countdown is held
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
          else for (const c of pk.cards) placed[c.id] = g === 'kano' ? (sharp() ? c.iv.slice() : [KANO_ANS[Math.floor(rand(s) * 5)], KANO_ANS[Math.floor(rand(s) * 5)]]) : sharp() ? ak[c.id] : 'SCW'[Math.floor(rand(s) * 3)];
          room.submitTask(p.id, g, placed);
          if (p.crit) { const w = weights(p.crit), best = pk.cards.slice().sort((a, b) => cardFit(b, w) - cardFit(a, w))[0].id; room.submitPick(p.id, g, rand(s) < 0.5 ? best : pk.cards[Math.floor(rand(s) * 4)].id); }
        }
        if (st.kind === 'market' && due(p, 25)) {
          const ks = Object.keys(MARKET), k = ks[Math.floor(rand(s) * ks.length)], t = room.marketTargets(p)[0];
          room.marketBuy(p.id, k, t && t.id);
        }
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
          if (own) room.useItem(p.id, own, target); else if (room.freeLeft(p) > 0) room.useItem(p.id, 'free', target, sab ? 'sabotage' : 'support');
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
    ok('การ์ดเด็ดที่ดีที่สุดได้ 6', pickScore(best[0], cards, picks).score === 6);
    ok('การ์ดเด็ดที่แย่ที่สุดได้ 0', pickScore(best[3], cards, picks).score === 0);
    const f = { bv: 2, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 };
    const tie = [{ id: 'a', fit: f }, { id: 'b', fit: f }, { id: 'c', fit: Object.assign({}, f, { bv: 1 }) }, { id: 'd', fit: Object.assign({}, f, { bv: 0, un: 1 }) }];
    ok('การ์ดเสมอกันได้คะแนนเท่ากัน', pickScore('a', tie, picks).score === pickScore('b', tie, picks).score);
    ok('เกณฑ์ต่างกัน การ์ดเด็ดต่างกัน', pickScore(best[0], cards, ['ce', 'tr', 'dp']).score !== 6 || pickScore(best[1], cards, ['ce', 'tr', 'dp']).score !== pickScore(best[1], cards, picks).score);
    ok('เกณฑ์ซ้ำถูกปฏิเสธ', (() => { try { weights(['bv', 'bv', 'un']); return false; } catch (e) { return true; } })());
    ok('Kano ใช้ตารางมาตรฐาน', ['bv-k1', 'bv-k2', 'bv-k3', 'bv-k4'].map((id) => kanoClass(DEF['bv.kano'].cards.find((c) => c.id === id).iv)).join('') === 'MOAR');
    ok('ตำแหน่งการ์ดไม่บอกคำตอบ', DEF['bv.moscow'].cards[0].key !== 'M' || DEF['un.moscow'].cards[0].key !== 'M');
    ok('Kano เลื่อนตรงสัมภาษณ์ได้เต็ม 4', techniqueScore(DEF['bv.kano'], Object.fromEntries(DEF['bv.kano'].cards.map((c) => [c.id, c.iv]))) === 4);
    const pairs = KANO_ANS.flatMap((f1) => KANO_ANS.map((d1) => [f1, d1]));
    ok('Kano ทุกคำตอบได้ 0.1 ถึง 1 ไม่มีผิด', Object.values(DEF).filter((p) => p.game === 'kano').every((p) => p.cards.every((c) => pairs.every((v) => { const s = kanoNear(v, c.iv); return s >= 0.1 && s <= 1 && (s === 1) === (kanoClass(v) === kanoClass(c.iv)); }))));
    ok('MoSCoW เทคนิคเต็ม 4', techniqueScore(DEF['bv.moscow'], { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'S', 'bv-m4': 'W' }) === 4);
    ok('ชั้น MUST เกินที่กำหนดถูกปฏิเสธ', validatePlacement(DEF['bv.moscow'], { 'bv-m1': 'M', 'bv-m2': 'M', 'bv-m3': 'M', 'bv-m4': 'W' }) !== null);
    ok('EVC คุ้มที่สุดไม่ใช่แค่ประโยชน์สูงสุด', evcKey(DEF['bv.evc'].cards).best === 'bv-e2');
    ok('WSJF งานใหญ่คุณค่าสูงไม่ได้มาก่อนเสมอ', wsjfKey(DEF['bv.wsjf'].cards)['bv-w3'] === 3);
    return out;
  }

  const API = { CRIT, CRIT_TH, CRIT_EN, CRIT_DESC, CLUE_TH, TECH, KANO_TYPES, KANO_TH, KANO_CLS, kanoClass, evcKey, evcBins, EVC_BINS, answerKey, wsjfKey, evcNet, LV, LV3, SIZE3,
    GAME_IDS, FOREVER, WORLDS, MARKET, TALK_SLOTS, ITEMS, ULTS, LOTS, FREE_SKILL, PTS, CFG, STEPS, PHASES, V,
    pack, packKeys: () => Object.keys(DEF), defaultPack: (k) => clone(DEF[k]), validatePack,
    applyConfig, pickScore, techniqueChecks, techniqueScore, charLen, Room, Bots, selfTest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PD = API;
})(typeof self !== 'undefined' ? self : this);
