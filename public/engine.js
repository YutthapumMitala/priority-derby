// PRIORITY DERBY prototype engine: rules + in-memory mock server.
// Runs in the browser (window.PD) and in Node (module.exports). No dependencies.
// All state lives in room.s (plain JSON) so it can be snapshotted and reset.
(function (root) {
  'use strict';

  // ---------- content ----------
  const CRIT = ['bv', 'un', 'ce', 'tr', 'dp', 'tu'];
  const CRIT_TH = { bv: 'คุณค่าทางธุรกิจ', un: 'ความจำเป็นต่อผู้ใช้', ce: 'ต้นทุนและแรงงาน', tr: 'ความเสี่ยงทางเทคนิค', dp: 'การพึ่งพากัน', tu: 'ความเร่งด่วน' };
  const CRIT_EN = { bv: 'Business Value', un: 'User Necessity', ce: 'Cost & Effort', tr: 'Technical Risk', dp: 'Dependency', tu: 'Time Urgency' };
  const CRIT_DESC = {
    bv: 'งานนี้ช่วยให้เป้าหมายของโครงการสำเร็จมากแค่ไหน', un: 'ผู้ใช้ต้องมีสิ่งนี้เพื่อทำงานหลักให้สำเร็จหรือไม่',
    ce: 'ประหยัดทรัพยากร งานที่ใช้เงิน เวลา คนน้อย ยิ่งตรงเกณฑ์นี้', tr: 'งานนี้ช่วยลดความเสี่ยงหรือความไม่แน่นอนได้มากแค่ไหน',
    dp: 'ทำงานนี้แล้วปลดล็อกงานอื่นให้เดินต่อได้หรือไม่', tu: 'ถ้าช้าจะเสียหายหรือเสียโอกาสแค่ไหน'
  };

  const KANO_ANS = ['like', 'expect', 'neutral', 'live', 'dislike'];
  const KANO_ANS_TH = { like: 'ชอบมาก', expect: 'คาดหวังอยู่แล้ว', neutral: 'เฉย ๆ', live: 'พอทนได้', dislike: 'ไม่ชอบ' };
  const KANO_TABLE = [['Q', 'A', 'A', 'A', 'O'], ['R', 'I', 'I', 'I', 'M'], ['R', 'I', 'I', 'I', 'M'], ['R', 'I', 'I', 'I', 'M'], ['R', 'R', 'R', 'R', 'Q']];
  const kanoClass = ([f, d]) => KANO_TABLE[KANO_ANS.indexOf(f)][KANO_ANS.indexOf(d)];

  // Fit 0-2 per criterion. Host can read the reason line for each card.
  const GAMES = {
    moscow: {
      title: 'MoSCoW · Release Gate', gate: 2,
      scenario: 'สนามแข่งจะเปิดระบบรอบแรกพรุ่งนี้ แต่ทำได้ไม่ครบทุกอย่าง ประตู Release รับงาน "ต้องมี" ได้แค่ 2 ใบ',
      buckets: [['M', 'ต้องมี'], ['S', 'ควรมี'], ['C', 'มีก็ดี'], ['W', 'ยังไม่ทำรอบนี้']],
      question: 'ในบทบาท {role} หากคุณต้องเปิดบริการให้ได้ภายในวันพรุ่งนี้ และมีทรัพยากรไม่พอทุกอย่าง คุณจะยืนยันให้สิ่งใดต้องมี และยอมเลื่อนสิ่งใดออกไป? เพราะอะไร?',
      cards: [
        { id: 'm1', name: 'ยืนยันตัวตนผู้แข่งก่อนลงสนาม', desc: 'ตรวจว่าผู้แข่งและม้าเป็นตัวจริงก่อนเข้าประตูปล่อยตัว', key: 'M', why: 'ไม่มีแล้วแข่งไม่ได้ตามกติกา', fit: { bv: 1, un: 2, ce: 1, tr: 2, dp: 2, tu: 2 } },
        { id: 'm2', name: 'บันทึกผลการแข่งขันอัตโนมัติ', desc: 'ส่งเวลาและอันดับเข้าระบบทันทีเมื่อเข้าเส้นชัย', key: 'M', why: 'ผลแข่งคือหัวใจของระบบ', fit: { bv: 2, un: 2, ce: 1, tr: 1, dp: 1, tu: 1 } },
        { id: 'm3', name: 'จออันดับสดบนอัฒจันทร์', desc: 'จอใหญ่บนอัฒจันทร์โชว์อันดับระหว่างแข่ง', key: 'S', why: 'อยากได้มาก แต่ไม่มีก็ยังแข่งได้', fit: { bv: 2, un: 1, ce: 0, tr: 0, dp: 0, tu: 1 } },
        { id: 'm4', name: 'ตกแต่งสกินม้า', desc: 'ให้เจ้าของเลือกสีและลายชุดของม้าได้', key: 'C', why: 'สนุกขึ้น ไม่กระทบงานหลัก', fit: { bv: 1, un: 0, ce: 2, tr: 0, dp: 0, tu: 0 } }
      ]
    },
    kano: {
      title: 'Kano · Customer Reaction Lab',
      scenario: 'ทีมสัมภาษณ์ผู้ชมมาแล้ว ด้านหลังการ์ดมีคำตอบตอนมีฟีเจอร์และตอนไม่มี จัดหมวดตามตาราง Kano',
      buckets: [['M', 'ต้องมี (Must-be)'], ['O', 'ยิ่งมากยิ่งดี (One-dimensional)'], ['A', 'ดึงดูดใจ (Attractive)'], ['I', 'ไม่มีผล (Indifferent)'], ['R', 'ไม่ต้องการ (Reverse)']],
      question: 'จากประสบการณ์ในชีวิตประจำวันของคุณ มีบริการหรือสิ่งใดที่คุณรู้สึกว่าเป็นเรื่องปกติจนแทบไม่สังเกต แต่เมื่อมันหายไปกลับทำให้ไม่พอใจ? เพราะอะไร?',
      cards: [
        { id: 'k1', name: 'แจ้งเตือนเมื่อม้าที่เชียร์ใกล้ลงแข่ง', desc: 'เตือนบนมือถือก่อนม้าที่เชียร์ลงสนาม', interview: ['like', 'neutral'], why: 'มีแล้วว้าว ไม่มีก็ไม่ว่า', fit: { bv: 1, un: 1, ce: 2, tr: 0, dp: 0, tu: 1 } },
        { id: 'k2', name: 'ชำระค่าเข้าชมออนไลน์', desc: 'จ่ายค่าเข้าชมด้วยมือถือ ไม่ต้องต่อคิว', interview: ['expect', 'dislike'], why: 'คาดหวังอยู่แล้ว ขาดแล้วโกรธ', fit: { bv: 2, un: 2, ce: 0, tr: 1, dp: 1, tu: 2 } },
        { id: 'k3', name: 'มุมกล้องถ่ายทอดสดหลายมุม', desc: 'สลับดูการแข่งได้หลายมุมกล้อง', interview: ['like', 'dislike'], why: 'ยิ่งมีมากยิ่งพอใจ', fit: { bv: 2, un: 1, ce: 0, tr: 0, dp: 0, tu: 0 } },
        { id: 'k4', name: 'เพลงประกอบตอนเปิดแอป', desc: 'มีเพลงสั้น ๆ เล่นทุกครั้งที่เปิดแอป', interview: ['neutral', 'neutral'], why: 'มีหรือไม่มีก็เฉย ๆ', fit: { bv: 0, un: 0, ce: 2, tr: 0, dp: 0, tu: 0 } }
      ]
    },
    evc: {
      title: 'EVC · Resource Rescue',
      scenario: 'งบมีจำกัด วางงานลงกระดาน คุณค่า × ภาระ นี่คือ EVC แบบ Qualitative Workshop ไม่ใช้สูตรคำนวณ',
      question: 'ในฐานะ {role} คุณเคยต้องเลือกระหว่างสิ่งที่มีประโยชน์มากแต่ต้องใช้ทรัพยากรสูง กับสิ่งที่มีประโยชน์น้อยกว่าแต่เสี่ยงน้อยกว่าหรือไม่? คุณจะเลือกอย่างไร?',
      cards: [
        { id: 'e1', name: 'ตรวจสารต้องห้ามในม้า', desc: 'ตรวจตัวอย่างจากม้าก่อนแข่ง เพื่อความยุติธรรม', tags: { benefit: 'สูง', penalty: 'สูง', cost: 'กลาง', risk: 'กลาง' }, key: [2, 1], why: 'คุณค่าสูงมาก ภาระกลาง', fit: { bv: 2, un: 1, ce: 0, tr: 2, dp: 1, tu: 2 } },
        { id: 'e2', name: 'พยากรณ์ผลการแข่งด้วย AI', desc: 'ระบบทายผลการแข่งจากข้อมูลย้อนหลัง', tags: { benefit: 'กลาง', penalty: 'ต่ำ', cost: 'สูง', risk: 'สูง' }, key: [1, 2], why: 'ดูหรู แต่ภาระสูงสุด', fit: { bv: 2, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 } },
        { id: 'e3', name: 'แผนที่ที่จอดรถในสนาม', desc: 'แผนที่บอกช่องจอดว่างในสนาม', tags: { benefit: 'กลาง', penalty: 'กลาง', cost: 'ต่ำ', risk: 'ต่ำ' }, key: [1, 0], why: 'คุณค่ากลาง ภาระต่ำ คุ้ม', fit: { bv: 1, un: 2, ce: 2, tr: 1, dp: 0, tu: 1 } },
        { id: 'e4', name: 'สะสมแต้มผู้ชม', desc: 'ผู้ชมเก็บแต้มทุกครั้งที่มา แล้วแลกของรางวัล', tags: { benefit: 'ต่ำ', penalty: 'ต่ำ', cost: 'กลาง', risk: 'ต่ำ' }, key: [0, 1], why: 'คุณค่าต่ำ ยังไม่คุ้ม', fit: { bv: 1, un: 0, ce: 1, tr: 0, dp: 1, tu: 0 } }
      ]
    },
    wsjf: {
      title: 'WSJF · Deadline Dispatch',
      scenario: 'งานที่รอแล้วเสียหายมาก และทำเสร็จได้ไว ควรได้ทำก่อน อ่านป้ายแล้วเรียงลงไทม์ไลน์',
      slots: ['ทำทันที · Do First', 'ถัดไป · Next', 'เร็ว ๆ นี้ · Soon', 'ไว้ทีหลัง · Later'],
      question: 'เมื่อคุณมีเวลาและแรงจำกัดในชีวิตจริง คุณใช้วิธีใดตัดสินใจว่าสิ่งไหนควรทำก่อน แม้ว่าสิ่งอื่นจะดูมีคุณค่ามากกว่า?',
      cards: [
        { id: 'w1', name: 'แก้ระบบจับเวลาเพี้ยน', desc: 'นาฬิกาจับเวลาบางลู่เดินไม่ตรง', tags: { delay: 'สูงมาก', deadline: 'พรุ่งนี้', loss: 'ผลแข่งผิดทั้งวัน', size: 'เล็ก', urgency: 'ด่วนมาก' }, key: 0, why: 'เสียหายสูงมาก งานเล็ก', fit: { bv: 1, un: 2, ce: 2, tr: 2, dp: 1, tu: 2 } },
        { id: 'w2', name: 'แจ้งเตือนความปลอดภัยในสนาม', desc: 'แจ้งเตือนคนในสนามเมื่อมีจุดอันตราย', tags: { delay: 'สูง', deadline: 'สัปดาห์นี้', loss: 'เสี่ยงอุบัติเหตุ', size: 'กลาง', urgency: 'ด่วน' }, key: 1, why: 'เสียหายสูง งานกลาง', fit: { bv: 1, un: 2, ce: 1, tr: 1, dp: 0, tu: 2 } },
        { id: 'w3', name: 'แสดงอันดับสดบนแอป', desc: 'อันดับระหว่างแข่งขึ้นบนแอปผู้ชม', tags: { delay: 'สูง', deadline: 'เดือนหน้า', loss: 'ผู้ชมเบื่อ', size: 'ใหญ่', urgency: 'ปานกลาง' }, key: 2, why: 'เสียหายสูง แต่งานใหญ่', fit: { bv: 2, un: 1, ce: 0, tr: 0, dp: 2, tu: 1 } },
        { id: 'w4', name: 'ตกแต่งสกินม้า', desc: 'ให้เจ้าของเลือกสีและลายชุดของม้าได้', tags: { delay: 'ต่ำ', deadline: 'ไม่มี', loss: 'แทบไม่มี', size: 'เล็ก', urgency: 'ไม่ด่วน' }, key: 3, why: 'เสียหายต่ำ', fit: { bv: 1, un: 0, ce: 2, tr: 0, dp: 0, tu: 0 } }
      ]
    }
  };
  const GAME_IDS = ['moscow', 'kano', 'evc', 'wsjf'];
  const clone = (x) => JSON.parse(JSON.stringify(x));

  const THEMES = {
    bv: { name: 'ร้านเล็กขยายสาขา', scene: 'shop', desc: 'คุณเปิดร้านเล็กที่กำลังจะขยายสาขาแรก' },
    un: { name: 'บริการจำเป็นในมหาวิทยาลัย', scene: 'campus', desc: 'คุณดูแลบริการที่นักศึกษาต้องใช้ทุกวัน' },
    ce: { name: 'ทริปและธุรกิจงบจำกัด', scene: 'trip', desc: 'คุณต้องทำให้ได้มากที่สุดด้วยงบเท่าเดิม' },
    tr: { name: 'งานบริการที่ต้องมีแผนสำรอง', scene: 'shield', desc: 'คุณดูแลงานที่พลาดไม่ได้ ต้องมีแผนรองรับ' },
    dp: { name: 'งานเทศกาลหลายฝ่าย', scene: 'festival', desc: 'งานแต่ละส่วนต้องเสร็จตามลำดับ' },
    tu: { name: 'ภารกิจเปิดร้านใน 24 ชั่วโมง', scene: 'clock', desc: 'ทุกอย่างต้องพร้อมภายในวันเดียว' }
  };
  const CONSTRAINT = { bv: 'ต้องเห็นผลกำไรเร็ว', un: 'ผู้ใช้ต้องได้รับบริการก่อน', ce: 'งบประมาณต่ำ', tr: 'ต้องลดความเสี่ยง', dp: 'มีงานอื่นต้องเสร็จก่อน', tu: 'Deadline ใกล้' };
  const EVENT = { bv: 'คู่แข่งเปิดร้านข้าง ๆ', un: 'ลูกค้าเพิ่มขึ้นสองเท่า', ce: 'งบถูกตัดครึ่งหนึ่ง', tr: 'เกิดเหตุฉุกเฉิน', dp: 'ทีมหนึ่งส่งงานช้า', tu: 'กำหนดเวลาเลื่อนเร็วขึ้น' };

  const BUDGET = {
    racer: [['speed', 'Speed'], ['stamina', 'Stamina'], ['defense', 'Defense'], ['reserve', 'Auction Reserve']],
    supporter: [['cheer', 'Cheer'], ['protection', 'Protection'], ['support', 'Support'], ['reserve', 'Auction Reserve']],
    saboteur: [['sabotage', 'Sabotage'], ['trap', 'Trap'], ['disrupt', 'Disrupt'], ['reserve', 'Auction Reserve']]
  };
  // shortcut: prices, stock and effects are prototype defaults chosen by Claude, review before production.
  const ITEMS = {
    speed_boost: { shop: 'racer', cat: 'speed', name: 'Speed Boost', price: 2, stock: 8, max: 2, use: 'passive', desc: 'ม้าตัวเองเร็วขึ้น 0.5% ทั้งการแข่ง', fx: { buff: 0.5 } },
    stamina_boost: { shop: 'racer', cat: 'stamina', name: 'Stamina Boost', price: 4, stock: 6, max: 1, use: 'passive', desc: 'เริ่มเหนื่อยช้าลง 1 วินาที', fx: { stamina: 1 } },
    horse_shield: { shop: 'racer', cat: 'defense', name: 'Horse Shield', price: 6, stock: 5, max: 1, use: 'passive', desc: 'กันการโจมตี 1 ครั้ง', fx: { shield: 1 } },
    cheer_boost: { shop: 'supporter', cat: 'cheer', name: 'Cheer Boost', price: 2, stock: 20, max: 1, use: 'target', desc: 'ม้าเป้าหมายเร็วขึ้น 0.5% นาน 6 วินาที', fx: { buff: 0.5, dur: 6 } },
    guardian_charm: { shop: 'supporter', cat: 'protection', name: 'Guardian Charm', price: 5, stock: 12, max: 1, use: 'target', desc: 'ให้โล่กันการโจมตี 1 ครั้งกับม้าเป้าหมาย', fx: { shield: 1 } },
    recovery_signal: { shop: 'supporter', cat: 'support', name: 'Recovery Signal', price: 4, stock: 12, max: 1, use: 'target', desc: 'ล้างผลโจมตีที่ม้าเป้าหมายโดนอยู่', fx: { cleanse: 1 } },
    banana_peel: { shop: 'saboteur', cat: 'sabotage', name: 'Banana Peel', price: 2, stock: 20, max: 1, use: 'target', desc: 'ม้าเป้าหมายช้าลง 0.5% นาน 5 วินาที', fx: { debuff: 0.5, dur: 5 } },
    dark_snare: { shop: 'saboteur', cat: 'trap', name: 'Dark Snare', price: 6, stock: 12, max: 1, use: 'target', desc: 'ม้าเป้าหมายช้าลง 1.5% นาน 5 วินาที', fx: { debuff: 1.5, dur: 5 } },
    disrupt_signal: { shop: 'saboteur', cat: 'disrupt', name: 'Disrupt Signal', price: 4, stock: 12, max: 1, use: 'target', desc: 'ล้างบัพชั่วคราวของม้าเป้าหมาย', fx: { dispel: 1 } }
  };
  const DEFAULTS = { games: clone(GAMES), items: clone(ITEMS) };
  // Host overrides live in room.s.config and are re-applied over the defaults (one room per server).
  function applyConfig(cfg) {
    cfg = cfg || {};
    for (const g of GAME_IDS) { const d = DEFAULTS.games[g], o = (cfg.games || {})[g]; GAMES[g].cards = clone(d.cards).map((c) => { const x = o && o.find((y) => y.id === c.id); return x ? Object.assign(c, { fit: x.fit, key: x.key !== undefined ? x.key : c.key, interview: x.interview || c.interview }) : c; }); }
    for (const k of Object.keys(ITEMS)) { const o = (cfg.items || {})[k]; Object.assign(ITEMS[k], clone(DEFAULTS.items[k]), o ? { price: o.price, stock: o.stock, max: o.max } : {}); }
  }
  const FREE_SKILL = { supporter: { name: 'CHEER', fx: { buff: 0.5, dur: 6 } }, saboteur: { name: 'BANANA', fx: { debuff: 0.5, dur: 5 } } };
  const ULTS = {
    nitro: { phase: 1, name: 'NITRO OVERDRIVE', desc: 'ม้าตัวเองเร็วขึ้น 12% นาน 8 วินาที' },
    fortress: { phase: 1, name: 'ROYAL FORTRESS', desc: 'ล้างผลโจมตี และกันการโจมตีใหม่ 8 วินาที' },
    grandstand: { phase: 2, name: 'GRANDSTAND COMMAND', desc: 'เลือกตอนใช้: ช่วยม้า หรือป่วนม้าเป้าหมาย' },
    shuffle: { phase: 3, name: 'CHAOS SHUFFLE', desc: 'สุ่มสลับตำแหน่งม้าทุกตัวที่ยังไม่เข้าเส้นชัย ใช้ไม่ได้ใน 10 วินาทีสุดท้าย' }
  };

  const CFG = {
    tieMs: 50, bonusSec: 20, bonusSlots: 10, bonusPts: 0.5, ansMin: 20, ansMax: 180,
    shopSec: 35, shopMaxItems: 3, shuffleLockSec: 10,
    auction: { start: 10, inc: 2, base: 30, snipe: 5, ext: 5, max: 50 },
    race: { sec: 40, length: 280, tapCap: 8, buffCap: 3, debuffCap: 3, base: 3, tapGain: 6, fatigueAt: 26, fatigue: 2 },
    ult: { nitro: { pct: 12, dur: 8 }, fortress: { dur: 8 }, grandstand: { pct: 8, dur: 6 } }
  };

  // Workshop steps. min = official minute in the 60-minute timeline.
  const G = (g, min) => [['scenario', 25], ['task', 95], ['rank', 75], ['open', 45], ['reveal', 60]].map(([k, d], i) => ({ id: g + '.' + k, phase: g, kind: k, dur: d, min: i ? null : min }));
  const STEPS = [
    { id: 'join', phase: 'join', kind: 'join', dur: 240, min: 0 },
    { id: 'intro', phase: 'intro', kind: 'intro', dur: 120, min: 4 },
    { id: 'criteria', phase: 'criteria', kind: 'criteria', dur: 240, min: 6 },
    ...G('moscow', 10), ...G('kano', 15), ...G('evc', 20), ...G('wsjf', 25),
    { id: 'top10', phase: 'top10', kind: 'top10', dur: 120, min: 30 },
    { id: 'world', phase: 'world', kind: 'world', dur: 180, min: 32 },
    { id: 'alloc', phase: 'alloc', kind: 'alloc', dur: 360, min: 35 },
    { id: 'shop.brief', phase: 'shop', kind: 'shopBrief', dur: 60, min: 41 },
    { id: 'shop.open', phase: 'shop', kind: 'shopOpen', dur: CFG.shopSec },
    { id: 'shop.wrap', phase: 'shop', kind: 'shopWrap', dur: 145 },
    { id: 'auction.brief', phase: 'auction', kind: 'auctionBrief', dur: 30, min: 45 },
    { id: 'auction.nitro', phase: 'auction', kind: 'lot', lot: 'nitro', dur: null },
    { id: 'auction.fortress', phase: 'auction', kind: 'lot', lot: 'fortress', dur: null },
    { id: 'auction.grandstand', phase: 'auction', kind: 'lot', lot: 'grandstand', dur: null },
    { id: 'auction.shuffle', phase: 'auction', kind: 'lot', lot: 'shuffle', dur: null },
    { id: 'auction.wrap', phase: 'auction', kind: 'auctionWrap', dur: 60 },
    { id: 'race.brief', phase: 'race', kind: 'raceBrief', dur: 60, min: 51 },
    { id: 'race.run', phase: 'race', kind: 'raceRun', dur: null },
    { id: 'race.result', phase: 'race', kind: 'raceResult', dur: 180 },
    { id: 'conclusion', phase: 'conclusion', kind: 'conclusion', dur: 240, min: 56 }
  ];
  const PHASES = [['join', 'ชื่อเล่น บทบาท อวาตาร์', 0], ['intro', 'แนะนำ', 4], ['criteria', 'เลือกเกณฑ์', 6], ['moscow', 'MoSCoW', 10], ['kano', 'Kano', 15], ['evc', 'EVC', 20], ['wsjf', 'WSJF', 25],
    ['top10', 'คะแนนรวมและล็อก Top 10', 30], ['world', 'เปลี่ยนโลกตามเกณฑ์', 32], ['alloc', 'แบ่ง 100 Gold', 35], ['shop', 'ร้านค้าแยกฝ่าย', 41], ['auction', 'ประมูล 3 เฟส', 45], ['race', 'แข่งม้า', 51], ['conclusion', 'สรุป', 56]];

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
  // Criteria Alignment 0-8: the player's ranking against the best and worst possible order for their own criteria.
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
  // Technique Mastery 0-2: four checks, 0.5 each.
  function techniqueChecks(game, placed) {
    const g = GAMES[game];
    return g.cards.map((c) => {
      const v = placed ? placed[c.id] : undefined;
      let key = c.key;
      if (game === 'kano') key = kanoClass(c.interview);
      const ok = game === 'evc' ? Array.isArray(v) && v[0] === key[0] && v[1] === key[1] : v === key;
      return { id: c.id, ok, key, got: v };
    });
  }
  const techniqueScore = (game, placed) => techniqueChecks(game, placed).filter((x) => x.ok).length * 0.5;
  function validatePlacement(game, placed) {
    const g = GAMES[game];
    if (!placed || typeof placed !== 'object') return 'ไม่มีข้อมูลการวาง';
    for (const c of g.cards) if (placed[c.id] === undefined) return 'วางการ์ดให้ครบ 4 ใบ';
    if (game === 'moscow' && g.cards.filter((c) => placed[c.id] === 'M').length > g.gate) return 'ช่องต้องมีเกิน ' + g.gate + ' ใบ';
    if (game === 'wsjf' && new Set(g.cards.map((c) => placed[c.id])).size !== 4) return 'แต่ละช่องวางได้ 1 ใบ';
    return null;
  }
  function validateRound(game) {
    const g = GAMES[game], errs = [];
    if (g.cards.length !== 4) errs.push('need 4 cards');
    for (const c of g.cards) for (const k of CRIT) if (![0, 1, 2].includes(c.fit[k])) errs.push(c.id + ' fit ' + k);
    for (const k of CRIT) if (new Set(g.cards.map((c) => c.fit[k])).size === 1) errs.push('criterion ' + k + ' cannot tell cards apart');
    if (game === 'moscow' && g.cards.filter((c) => c.key === 'M').length > g.gate) errs.push('more Must than gate');
    if (game === 'kano') for (const c of g.cards) if (kanoClass(c.interview) === 'Q') errs.push(c.id + ' questionable');
    return errs;
  }
  const charLen = (s) => [...String(s || '').trim()].length;
  function themeFor(picks) {
    if (!picks) return null;
    return { main: picks[0], constraint: picks[1], event: picks[2] };
  }
  function globalTheme(players) {
    const sum = Object.fromEntries(CRIT.map((c) => [c, 0]));
    for (const p of players) if (p.crit) p.crit.forEach((c, i) => { sum[c] += 3 - i; });
    let top = CRIT[0];
    for (const c of CRIT) if (sum[c] > sum[top]) top = c; // ties keep criteria order
    return { top, sum };
  }
  function validateBudget(group, budget) {
    const keys = BUDGET[group].map((b) => b[0]);
    if (!budget || typeof budget !== 'object') return 'ไม่มีงบ';
    if (Object.keys(budget).some((k) => !keys.includes(k))) return 'มีหมวดที่ไม่ใช่ของฝ่ายคุณ';
    let sum = 0;
    for (const k of keys) { const v = budget[k]; if (!Number.isInteger(v) || v < 0) return 'จำนวนต้องเป็นเลขเต็ม 0 ขึ้นไป'; sum += v; }
    if (sum !== 100) return 'ต้องรวมให้ได้ 100 พอดี (ตอนนี้ ' + sum + ')';
    return null;
  }

  // ---------- rng ----------
  function rand(s) { // mulberry32 on s.rng
    let t = (s.rng += 0x6D2B79F5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------- room (mock server) ----------
  function Room(seed) {
    this.s = {
      v: 1, rng: seed >>> 0 || 7, t: 0, step: 0, stepAt: 0, speed: 1, paused: false,
      players: {}, order: [], nextId: 1,
      games: Object.fromEntries(GAME_IDS.map((g) => [g, { openAt: null, bonus: [], q: [], scored: false, pinned: [] }])),
      themeOverride: null, themeEdits: {}, global: null, top10: null,
      stock: Object.fromEntries(Object.entries(ITEMS).map(([k, v]) => [k, v.stock])), shopQ: [], shopEndsAt: null, shopLog: [],
      lot: null, sold: [], bidQ: [],
      race: null, ultCfg: JSON.parse(JSON.stringify(CFG.ult)), log: [], config: { games: {}, items: {} }, botTarget: 0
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
  P.stepLeft = function () { const st = this.step(); if (st.kind === 'lot') return this.s.lot ? Math.max(0, this.s.lot.endsAt - this.s.t) : 0; if (st.kind === 'raceRun') return this.s.race ? Math.max(0, this.s.race.endsAt - this.s.t) : 0; return Math.max(0, this.s.stepAt + st.dur * 1000 - this.s.t); };
  P.past = function (phase) { return this.s.step >= this.phaseIndex(phase); };

  P.join = function (nick, role, isBot) {
    nick = String(nick || '').trim(); role = String(role || '').trim();
    if (!charLen(nick) || charLen(nick) > 12) return { err: 'ชื่อเล่นต้องมี 1 ถึง 12 ตัวอักษร' };
    if (!charLen(role) || charLen(role) > 40) return { err: 'บทบาทต้องมี 1 ถึง 40 ตัวอักษร' };
    if (this.past('top10')) return { err: 'ห้องเลยช่วงลงทะเบียนแล้ว' };
    const id = 'p' + this.s.nextId++;
    this.s.players[id] = { id, nick, role, bot: !!isBot, joinedAt: this.s.t, crit: null, avatar: null, games: {}, bonusTotal: 0,
      status: null, side: null, budget: null, spent: {}, items: {}, used: {}, freeUsed: false, ultimate: null, ultUsed: false, shuffle: false, shuffleUsed: false, notes: [] };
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
  P.setAvatar = function (id, av) { const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' }; if (!av || typeof av !== 'object') return { err: 'ข้อมูลตัวละครไม่ถูกต้อง' }; p.avatar = { hair: clampI(av.hair, 5), style: clampI(av.style, 3), silk: clampI(av.silk, 9), pattern: clampI(av.pattern, 3), acc: clampI(av.acc, 6) }; return { ok: true }; };
  P.gameState = function (p, game) { return p.games[game] || (p.games[game] = { placed: null, ranking: null, answer: null, answerAt: null, tech: 0, crit: 0, bonus: 0 }); };
  P.submitTask = function (id, game, placed) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'task') return { err: 'ไม่อยู่ในช่วงภารกิจ' };
    const e = validatePlacement(game, placed); if (e) return { err: e };
    this.gameState(p, game).placed = JSON.parse(JSON.stringify(placed)); return { ok: true };
  };
  P.submitRank = function (id, game, ranking) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'rank') return { err: 'ไม่อยู่ในช่วงจัดอันดับ' };
    if (!p.crit) return { err: 'ยังไม่ได้เลือกเกณฑ์' };
    try { criteriaScore(ranking, GAMES[game].cards, p.crit); } catch (e) { return { err: 'เลือก 3 ใบไม่ซ้ำกัน' }; }
    this.gameState(p, game).ranking = ranking.slice(); return { ok: true };
  };
  // Answers go through a queue so ties within tieMs are ordered fairly at random.
  P.submitAnswer = function (id, game, text) {
    const p = this.player(id), st = this.step();
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (st.phase !== game || st.kind !== 'open') return { err: 'ไม่อยู่ในช่วงคำถามปลายเปิด' };
    const n = charLen(text);
    if (n < CFG.ansMin) return { err: 'อย่างน้อย ' + CFG.ansMin + ' ตัวอักษร (ตอนนี้ ' + n + ')' };
    if (n > CFG.ansMax) return { err: 'ไม่เกิน ' + CFG.ansMax + ' ตัวอักษร' };
    const gs = this.gameState(p, game);
    if (gs.answer) return { err: 'ส่งคำตอบไปแล้ว' };
    gs.answer = String(text).trim(); gs.answerAt = this.s.t;
    this.s.games[game].q.push({ t: this.s.t, id });
    return { ok: true };
  };
  P.drain = function (q, fn) {
    const now = this.s.t, tie = CFG.tieMs;
    const ready = q.filter((x) => x.t <= now - tie).sort((a, b) => a.t - b.t);
    if (!ready.length) return;
    const keep = q.filter((x) => x.t > now - tie); q.length = 0; q.push(...keep);
    for (let i = 0; i < ready.length;) {
      let j = i; while (j + 1 < ready.length && ready[j + 1].t - ready[i].t < tie) j++;
      shuffle(this.s, ready.slice(i, j + 1)).forEach(fn); i = j + 1;
    }
  };
  P.settleBonus = function (game) {
    const g = this.s.games[game];
    this.drain(g.q, (x) => {
      const p = this.player(x.id), gs = this.gameState(p, game);
      if (g.bonus.length >= CFG.bonusSlots || gs.bonus || x.t > g.openAt + CFG.bonusSec * 1000) return;
      gs.bonus = CFG.bonusPts; p.bonusTotal = r1(p.bonusTotal + CFG.bonusPts); g.bonus.push({ id: x.id, t: x.t });
      this.note(p, 'ได้ Quick Insight Bonus +0.5 (คนที่ ' + g.bonus.length + ')', 'good');
    });
  };
  P.scoreGame = function (game) {
    const cards = GAMES[game].cards;
    for (const p of this.list()) {
      const gs = this.gameState(p, game);
      gs.tech = gs.placed ? techniqueScore(game, gs.placed) : 0;
      gs.crit = gs.ranking && p.crit ? criteriaScore(gs.ranking, cards, p.crit).score : 0;
    }
    this.s.games[game].scored = true;
  };
  P.learning = function (p) { return r1(GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].tech + p.games[g].crit : 0), 0)); };
  P.total = function (p) { return r1(this.learning(p) + p.bonusTotal); };
  P.critSum = function (p) { return GAME_IDS.reduce((s, g) => s + (p.games[g] ? p.games[g].crit : 0), 0); };
  P.ranked = function () {
    return this.list().slice().sort((a, b) => this.total(b) - this.total(a) || this.learning(b) - this.learning(a) || this.critSum(b) - this.critSum(a) || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  };
  P.lockTop10 = function () {
    const r = this.ranked();
    r.forEach((p, i) => { p.status = i < 10 ? 'racer' : 'nonracer'; p.rank = i + 1; p.lane = i < 10 ? i + 1 : null; });
    this.s.top10 = r.slice(0, 10).map((p) => p.id);
    for (const p of r.slice(0, 10)) this.note(p, 'คุณติด Top 10 ได้ลงแข่ง เลนที่ ' + p.lane, 'good');
    for (const p of r.slice(10)) this.note(p, 'คุณอยู่อันดับ ' + p.rank + ' เลือกฝ่ายเชียร์หรือฝ่ายป่วน', 'info');
    this.logEv('ล็อก Top 10 แล้ว');
  };
  P.setSide = function (id, side) {
    const p = this.player(id);
    if (!p || p.status !== 'nonracer') return { err: 'เฉพาะผู้เล่นนอก Top 10' };
    if (!['supporter', 'saboteur'].includes(side)) return { err: 'เลือกฝ่ายไม่ถูกต้อง' };
    if (p.side) return { err: 'เลือกฝ่ายไปแล้ว ล็อกแล้ว' };
    if (this.s.step >= this.phaseIndex('shop')) return { err: 'เลยเวลาเลือกฝ่าย' };
    p.side = side; return { ok: true };
  };
  P.group = function (p) { return p.status === 'racer' ? 'racer' : p.side; };
  P.allocate = function (id, budget) {
    const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (this.step().phase !== 'alloc') return { err: 'ไม่อยู่ในช่วงแบ่ง Gold' };
    const g = this.group(p); if (!g) return { err: 'เลือกฝ่ายก่อน' };
    if (p.budget) return { err: 'ยืนยันไปแล้ว แก้ไม่ได้' };
    const e = validateBudget(g, budget); if (e) return { err: e };
    p.budget = Object.assign({}, budget); return { ok: true };
  };
  P.left = function (p, cat) { return (p.budget ? p.budget[cat] || 0 : 0) - (p.spent[cat] || 0); };
  P.wallet = function (p) { if (!p.budget) return 0; return Object.keys(p.budget).reduce((s, k) => s + this.left(p, k), 0); };
  P.buy = function (id, item) {
    const p = this.player(id); if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (this.step().kind !== 'shopOpen') return { err: 'ร้านยังไม่เปิดหรือปิดแล้ว' };
    if (!ITEMS[item]) return { err: 'ไม่มีสินค้านี้' };
    if (ITEMS[item].shop !== this.group(p)) return { err: 'ร้านนี้ไม่ใช่ของฝ่ายคุณ' };
    this.s.shopQ.push({ t: this.s.t, id, item }); return { ok: true, pending: true };
  };
  P.settleShop = function () {
    this.drain(this.s.shopQ, (x) => {
      const p = this.player(x.id), it = ITEMS[x.item], have = p.items[x.item] || 0;
      const total = Object.values(p.items).reduce((s, n) => s + n, 0);
      let err = null;
      if (x.t > this.s.shopEndsAt) err = 'ร้านปิดแล้ว';
      else if (it.shop !== this.group(p)) err = 'ร้านนี้ไม่ใช่ของฝ่ายคุณ';
      else if (this.s.stock[x.item] <= 0) err = 'ของหมดแล้ว';
      else if (total >= CFG.shopMaxItems) err = 'ซื้อครบ 3 ชิ้นแล้ว';
      else if (have >= it.max) err = 'ซื้อ ' + it.name + ' ครบจำนวนแล้ว';
      else if (this.left(p, it.cat) < it.price) err = 'เงินในกระเป๋า ' + it.cat + ' ไม่พอ';
      if (err) { this.note(p, 'ซื้อ ' + it.name + ' ไม่สำเร็จ: ' + err + ' (ไม่เสียเงิน)', 'bad'); this.s.shopLog.push({ t: x.t, id: x.id, item: x.item, ok: false }); return; }
      this.s.stock[x.item]--; p.items[x.item] = have + 1; p.spent[it.cat] = (p.spent[it.cat] || 0) + it.price;
      this.s.shopLog.push({ t: x.t, id: x.id, item: x.item, ok: true });
      this.note(p, 'ซื้อ ' + it.name + ' สำเร็จ -' + it.price + ' Gold', 'good');
    });
  };
  P.openLot = function (lot) {
    const a = CFG.auction;
    this.s.lot = { lot, phase: ULTS[lot].phase, top: 0, leader: null, startedAt: this.s.t, endsAt: this.s.t + a.base * 1000, bids: [], closed: false, extended: 0 };
    this.logEv('เปิดประมูล ' + ULTS[lot].name);
  };
  // Phase 3 (shuffle) is open to everyone ranked, even players who already won an Ultimate.
  P.canBid = function (p, lot) {
    if (!lot || lot.closed) return false;
    if (lot.phase === 3) return !p.shuffle && (p.status === 'racer' || p.status === 'nonracer');
    return !p.ultimate && (lot.phase === 1 ? p.status === 'racer' : p.status === 'nonracer');
  };
  P.bid = function (id, amount) {
    const p = this.player(id), lot = this.s.lot;
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (!lot || lot.closed || this.step().kind !== 'lot') return { err: 'ไม่มีการประมูลที่เปิดอยู่' };
    if (!this.canBid(p, lot)) return { err: p.ultimate ? 'คุณชนะ Ultimate ไปแล้ว 1 ชิ้น' : 'ประมูลรอบนี้ไม่ใช่ของกลุ่มคุณ' };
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
      else if (x.amount > this.wallet(p)) err = 'เงินประมูลไม่พอ';
      else if (lot.leader === x.id) err = 'คุณนำอยู่แล้ว';
      if (err) { this.note(p, 'เสนอ ' + x.amount + ' ไม่สำเร็จ: ' + err, 'bad'); return; }
      const prev = lot.leader;
      lot.top = x.amount; lot.leader = x.id; lot.bids.unshift({ id: x.id, amount: x.amount, t: x.t });
      if (prev && prev !== x.id) this.note(this.player(prev), 'โดนแซงที่ ' + x.amount + ' Gold เงินที่กันไว้คืนแล้ว', 'bad');
      if (lot.endsAt - x.t <= a.snipe * 1000) {
        const cap = lot.startedAt + a.max * 1000, next = Math.min(lot.endsAt + a.ext * 1000, cap);
        if (next > lot.endsAt) { lot.endsAt = next; lot.extended++; }
      }
    });
  };
  P.closeLot = function () {
    const lot = this.s.lot; if (!lot || lot.closed) return;
    this.s.t += CFG.tieMs; this.settleBids(); this.s.t -= CFG.tieMs; lot.closed = true;
    if (lot.leader) {
      const p = this.player(lot.leader);
      if (lot.lot === 'shuffle') p.shuffle = true; else p.ultimate = lot.lot;
      p.spent.reserve = (p.spent.reserve || 0); // pay from wallet: reserve first, then other leftovers
      let due = lot.top;
      for (const k of ['reserve', ...Object.keys(p.budget).filter((k) => k !== 'reserve')]) { const take = Math.min(due, this.left(p, k)); p.spent[k] = (p.spent[k] || 0) + take; due -= take; }
      this.s.sold.push({ lot: lot.lot, id: p.id, price: lot.top });
      this.note(p, 'ชนะประมูล ' + ULTS[lot.lot].name + ' ที่ ' + lot.top + ' Gold', 'good');
      this.logEv(ULTS[lot.lot].name + ' ขายให้ ' + p.nick + ' ' + lot.top + ' Gold');
    } else { this.s.sold.push({ lot: lot.lot, id: null, price: 0 }); this.logEv(ULTS[lot.lot].name + ' ไม่มีผู้ประมูล'); }
  };

  // ---------- race ----------
  P.startRace = function () {
    const rc = CFG.race, racers = this.s.top10 || [];
    const R = { startAt: this.s.t, endsAt: this.s.t + rc.sec * 1000, finished: [], runners: {}, fx: [], done: false };
    for (const id of racers) {
      const p = this.player(id), it = p.items;
      R.runners[id] = { id, dist: 0, taps: 0, accepted: 0, tapTimes: [], effects: [], shields: (it.horse_shield || 0), stamina: (it.stamina_boost || 0), immuneUntil: 0, finishAt: null, power: 0 };
      for (let i = 0; i < (it.speed_boost || 0); i++) R.runners[id].effects.push({ kind: 'buff', pct: ITEMS.speed_boost.fx.buff, until: Infinity, src: id, name: 'Speed Boost' });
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
    const hostile = fx.debuff || fx.dispel;
    if (hostile) {
      if (r.immuneUntil > t) { R.fx.push({ t, id: targetId, text: 'กันได้', tone: 'shield' }); return 'blocked'; }
      if (r.shields > 0) { r.shields--; R.fx.push({ t, id: targetId, text: 'โล่กันได้', tone: 'shield' }); return 'blocked'; }
    }
    if (fx.buff) { r.effects.push({ kind: 'buff', pct: fx.buff, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '+' + fx.buff + '%', tone: 'buff' }); }
    if (fx.debuff) { r.effects.push({ kind: 'debuff', pct: fx.debuff, until: t + fx.dur * 1000, src, name, ult: !!isUlt }); R.fx.push({ t, id: targetId, text: '-' + fx.debuff + '%', tone: 'debuff' }); }
    if (fx.shield) { r.shields += fx.shield; R.fx.push({ t, id: targetId, text: '+โล่', tone: 'shield' }); }
    if (fx.cleanse) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); R.fx.push({ t, id: targetId, text: 'ฟื้นตัว', tone: 'buff' }); }
    if (fx.dispel) { r.effects = r.effects.filter((e) => !(e.kind === 'buff' && e.until !== Infinity && !e.ult)); R.fx.push({ t, id: targetId, text: 'ล้างบัพ', tone: 'debuff' }); }
    if (fx.immune) { r.effects = r.effects.filter((e) => e.kind !== 'debuff'); r.immuneUntil = t + fx.immune * 1000; R.fx.push({ t, id: targetId, text: 'FORTRESS', tone: 'shield' }); }
    if (R.fx.length > 80) R.fx.splice(0, R.fx.length - 80);
    return 'ok';
  };
  P.useItem = function (id, item, target, mode) {
    const p = this.player(id), R = this.s.race;
    if (!p) return { err: 'ไม่พบผู้เล่น' };
    if (!R || R.done || this.step().kind !== 'raceRun') return { err: 'ใช้ได้เฉพาะตอนแข่ง' };
    if (target && !R.runners[target]) return { err: 'เลือกม้าเป้าหมายในสนาม' };
    let res, name;
    if (item === 'shuffle') return this.useShuffle(p);
    if (item === 'free') {
      if (p.status !== 'nonracer' || !p.side) return { err: 'สกิลฟรีเฉพาะฝ่ายเชียร์และฝ่ายป่วน' };
      if (p.freeUsed) return { err: 'ใช้สกิลฟรีไปแล้ว' };
      if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.freeUsed = true; name = FREE_SKILL[p.side].name; res = this.applyFx(target, FREE_SKILL[p.side].fx, id, name);
    } else if (item === 'ult') {
      const u = p.ultimate, c = this.s.ultCfg;
      if (!u) return { err: 'คุณไม่มี Ultimate' };
      if (p.ultUsed) return { err: 'ใช้ Ultimate ไปแล้ว' };
      name = ULTS[u].name;
      if (u === 'nitro' || u === 'fortress') { if (p.status !== 'racer') return { err: 'ใช้กับม้าตัวเอง' }; target = id; }
      if (u === 'grandstand') { if (!target) return { err: 'เลือกม้าเป้าหมาย' }; if (!['support', 'sabotage'].includes(mode)) return { err: 'เลือกโหมดช่วยหรือป่วน' }; }
      p.ultUsed = true;
      const fx = u === 'nitro' ? { buff: c.nitro.pct, dur: c.nitro.dur } : u === 'fortress' ? { immune: c.fortress.dur } : mode === 'support' ? { buff: c.grandstand.pct, dur: c.grandstand.dur } : { debuff: c.grandstand.pct, dur: c.grandstand.dur };
      res = this.applyFx(target, fx, id, name, true);
    } else {
      const it = ITEMS[item];
      if (!it || it.use !== 'target') return { err: 'ไอเทมนี้ทำงานเองตั้งแต่เริ่มแข่ง' };
      if ((p.items[item] || 0) - (p.used[item] || 0) <= 0) return { err: 'ไม่มีไอเทมนี้เหลือ' };
      if (!target) return { err: 'เลือกม้าเป้าหมาย' };
      p.used[item] = (p.used[item] || 0) + 1; name = it.name; res = this.applyFx(target, it.fx, id, name);
    }
    this.logEv(p.nick + ' ใช้ ' + name + ' กับ ' + this.player(target).nick + (res === 'blocked' ? ' แต่ถูกกัน' : ''));
    return { ok: true, blocked: res === 'blocked' };
  };
  P.useShuffle = function (p) {
    const R = this.s.race, t = this.s.t;
    if (!p.shuffle) return { err: 'คุณไม่มี ' + ULTS.shuffle.name };
    if (p.shuffleUsed) return { err: 'ใช้ ' + ULTS.shuffle.name + ' ไปแล้ว' };
    if (R.endsAt - t <= CFG.shuffleLockSec * 1000) return { err: 'ใช้ไม่ได้ใน ' + CFG.shuffleLockSec + ' วินาทีสุดท้าย' };
    const live = Object.values(R.runners).filter((r) => !r.finishAt); // finished horses keep their place
    const d = live.map((r) => r.dist);
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand(this.s) * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
    live.forEach((r, i) => { r.dist = d[i]; R.fx.push({ t, id: r.id, text: 'สลับ!', tone: 'shuffle' }); });
    p.shuffleUsed = true; R.shuffleAt = t;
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
    this.logEv('จบการแข่ง ' + this.player(R.result[0].id).nick + ' ชนะ');
  };

  // ---------- clock ----------
  P.enter = function () {
    const st = this.step();
    this.s.stepAt = this.s.t;
    if (st.kind === 'open') this.s.games[st.phase].openAt = this.s.t;
    if (st.kind === 'reveal') { this.settleBonus(st.phase); this.scoreGame(st.phase); }
    if (st.kind === 'top10') this.lockTop10();
    if (st.kind === 'world') this.s.global = globalTheme(this.list());
    if (st.kind === 'shopOpen') this.s.shopEndsAt = this.s.t + CFG.shopSec * 1000;
    if (st.kind === 'lot') this.openLot(st.lot);
    if (st.kind === 'raceRun') this.startRace();
  };
  P.leave = function () {
    const st = this.step();
    if (st.kind === 'open') this.settleBonusFinal(st.phase);
    if (st.kind === 'shopOpen') { this.s.t += CFG.tieMs; this.settleShop(); this.s.t -= CFG.tieMs; }
    if (st.kind === 'lot') this.closeLot();
    if (st.kind === 'raceRun') this.finishRace();
  };
  P.settleBonusFinal = function (game) { const keep = this.s.t; this.s.t += CFG.tieMs; this.settleBonus(game); this.s.t = keep; };
  // Host edits. Items only before the shop opens; a game only before it starts, and the round must still pass validateRound.
  P.setItemConfig = function (item, v) {
    if (!ITEMS[item]) return { err: 'ไม่มีสินค้านี้' };
    if (this.s.step >= this.phaseIndex('shop') + 1) return { err: 'ร้านเปิดไปแล้ว แก้ไม่ได้' };
    const n = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
    if (!v || !n(v.price, 1, 100) || !n(v.stock, 0, 500) || !n(v.max, 1, 3)) return { err: 'ราคา 1-100, สต็อก 0-500, ซื้อได้ต่อคน 1-3' };
    this.s.config.items[item] = { price: v.price, stock: v.stock, max: v.max };
    applyConfig(this.s.config); this.s.stock[item] = v.stock; return { ok: true };
  };
  P.setGameConfig = function (game, cards) {
    if (!GAMES[game]) return { err: 'ไม่มีเกมนี้' };
    if (this.s.step >= this.phaseIndex(game)) return { err: 'เกมนี้เริ่มไปแล้ว แก้ไม่ได้' };
    if (!Array.isArray(cards) || cards.length !== 4) return { err: 'ต้องมีการ์ด 4 ใบ' };
    const ids = DEFAULTS.games[game].cards.map((c) => c.id);
    for (const c of cards) {
      if (!ids.includes(c.id) || !c.fit || CRIT.some((k) => ![0, 1, 2].includes(c.fit[k]))) return { err: 'ค่า fit ต้องเป็น 0, 1 หรือ 2 ครบ 6 เกณฑ์' };
      if (game === 'moscow' && !['M', 'S', 'C', 'W'].includes(c.key)) return { err: 'เฉลย MoSCoW ต้องเป็น M, S, C หรือ W' };
      if (game === 'evc' && !(Array.isArray(c.key) && c.key.length === 2 && c.key.every((x) => [0, 1, 2].includes(x)))) return { err: 'เฉลย EVC ต้องเป็น [คุณค่า, ภาระ] 0-2' };
      if (game === 'kano' && !(Array.isArray(c.interview) && c.interview.length === 2 && c.interview.every((x) => KANO_ANS.includes(x)))) return { err: 'คำตอบสัมภาษณ์ Kano ไม่ถูกต้อง' };
    }
    if (game === 'wsjf' && new Set(cards.map((c) => c.key)).size !== 4) return { err: 'เฉลย WSJF ต้องเป็นลำดับ 0-3 ไม่ซ้ำ' };
    const prev = clone(this.s.config.games[game] || null);
    this.s.config.games[game] = cards.map((c) => ({ id: c.id, fit: c.fit, key: c.key, interview: c.interview }));
    applyConfig(this.s.config);
    const errs = validateRound(game);
    if (errs.length) { if (prev) this.s.config.games[game] = prev; else delete this.s.config.games[game]; applyConfig(this.s.config); return { err: 'ข้อมูลไม่ผ่าน: ' + errs.join(', ') }; }
    return { ok: true };
  };
  P.next = function () { if (this.s.step >= STEPS.length - 1) return false; this.leave(); this.s.step++; this.enter(); return true; };
  P.jump = function (phase) { const target = this.phaseIndex(phase); while (this.s.step < target) this.next(); };
  P.reset = function (seed) { const r = new Room(seed); this.s = r.s; applyConfig(this.s.config); };
  // Advance virtual time by dt ms (already scaled by speed).
  // perSlice runs every 100 ms of virtual time (bots act there, so their speed does not depend on frame rate).
  P.tick = function (dt, perSlice) {
    const st = this.step(), slice = 100;
    if (this.s.paused) return false;
    for (let done = 0; done < dt; done += slice) {
      const d = Math.min(slice, dt - done);
      this.s.t += d;
      if (perSlice) perSlice();
      const cur = this.step();
      if (cur.kind === 'open') this.settleBonus(cur.phase);
      if (cur.kind === 'shopOpen') this.settleShop();
      if (cur.kind === 'lot') { this.settleBids(); if (this.s.lot && this.s.t >= this.s.lot.endsAt + CFG.tieMs) { this.next(); continue; } }
      if (cur.kind === 'raceRun') { this.raceTick(d); if (this.s.race.done) { this.next(); continue; } }
      if (cur.dur && this.s.t >= this.s.stepAt + cur.dur * 1000) this.next();
    }
    return st !== this.step();
  };

  // ---------- bots ----------
  const NICKS = ['ปลาทู', 'มะนาว', 'ต้นข้าว', 'ฟ้าใส', 'บิว', 'แพนเค้ก', 'โอ๊ต', 'หมูกรอบ', 'จิ๊บ', 'ส้มโอ', 'เต๋า', 'ใบเตย', 'ก้อง', 'พิซซ่า', 'เมฆ', 'นัท', 'แอ๋ม', 'ปั้น', 'ข้าวปั้น', 'ทิว', 'ฝน', 'เจได', 'มิว', 'Fern', 'แบงก์', 'ภูมิ', 'กิ๊ฟ', 'ต่อ', 'ออม', 'เนย'];
  const ROLES = ['ลิงแม่ลูกอ่อน', 'พนักงานเซเว่น', 'เจ้าของฟาร์มม้า', 'นักเดิมพันมืออาชีพ', 'ผู้จัดการสนามแข่ง', 'สัตวแพทย์', 'นักธุรกิจ', 'นักศึกษา', 'คนขายตั๋ว', 'จ็อกกี้ฝึกหัด', 'แม่ค้าข้าวเหนียวหมู', 'โปรแกรมเมอร์ระบบจับเวลา', 'คุณยายเชียร์ทุกนัด', 'ช่างภาพสนาม'];
  const ANSWERS = ['ต้องมีระบบยืนยันตัวตนก่อน เพราะถ้าไม่มีแข่งไม่ได้เลย ส่วนของตกแต่งเลื่อนไปก่อนได้', 'ไฟฟ้ากับน้ำประปา ปกติไม่เคยคิดถึง แต่ดับเมื่อไรหงุดหงิดมาก', 'เลือกของที่เสี่ยงน้อยกว่าก่อน เพราะทรัพยากรมีน้อย พลาดแล้วเสียหายหนัก', 'ดูว่าอะไรรอแล้วเสียหายมากที่สุด และทำเสร็จเร็ว ทำอันนั้นก่อน', 'ไวไฟในมหาวิทยาลัย ใช้ทุกวันจนลืม พอล่มทีงานส่งไม่ได้', 'ขอเลือกเรื่องความปลอดภัยก่อน แม้ของอื่นดูน่าสนใจกว่า', 'สั้นไป'];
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
        const g = GAMES[st.phase];
        if (st.kind === 'task' && due(p, 60)) {
          const placed = {};
          for (const c of g.cards) {
            const right = st.phase === 'kano' ? kanoClass(c.interview) : c.key;
            const sharp = rand(s) < 0.65;
            if (st.phase === 'moscow') placed[c.id] = sharp ? right : ['S', 'C', 'W'][Math.floor(rand(s) * 3)];
            else if (st.phase === 'kano') placed[c.id] = sharp ? right : ['M', 'O', 'A', 'I', 'R'][Math.floor(rand(s) * 5)];
            else if (st.phase === 'evc') placed[c.id] = sharp ? right.slice() : [Math.floor(rand(s) * 3), Math.floor(rand(s) * 3)];
          }
          if (st.phase === 'wsjf') { const ord = rand(s) < 0.6 ? [0, 1, 2, 3] : shuffle(s, [0, 1, 2, 3]); g.cards.forEach((c, i) => { placed[c.id] = ord[i]; }); }
          room.submitTask(p.id, st.phase, placed);
        }
        if (st.kind === 'rank' && p.crit && due(p, 50)) {
          const w = weights(p.crit), sorted = g.cards.slice().sort((a, b) => cardFit(b, w) - cardFit(a, w)).map((c) => c.id);
          room.submitRank(p.id, st.phase, rand(s) < 0.5 ? sorted.slice(0, 3) : shuffle(s, sorted.slice()).slice(0, 3));
        }
        if (st.kind === 'open' && due(p, 40)) room.submitAnswer(p.id, st.phase, ANSWERS[Math.floor(rand(s) * ANSWERS.length)]);
      }
      if (st.kind === 'world' && p.status === 'nonracer' && !p.side && due(p, 30)) room.setSide(p.id, rand(s) < 0.55 ? 'supporter' : 'saboteur');
      if (st.kind === 'alloc' && !p.budget && due(p, 60)) {
        const g = room.group(p); if (!g) { room.setSide(p.id, 'supporter'); }
        const keys = BUDGET[room.group(p)].map((b) => b[0]), cut = [0, 0, 0].map(() => Math.floor(rand(s) * 30));
        const b = {}; keys.slice(0, 3).forEach((k, i) => { b[k] = cut[i]; }); b.reserve = 100 - cut.reduce((a, c) => a + c, 0);
        room.allocate(p.id, b);
      }
      if (st.kind === 'shopOpen' && p.budget && due(p, 12)) {
        const mine = Object.entries(ITEMS).filter(([, v]) => v.shop === room.group(p)).map(([k]) => k);
        for (const k of shuffle(s, mine).slice(0, 1 + Math.floor(rand(s) * 3))) room.buy(p.id, k);
      }
      if (st.kind === 'lot' && s.lot && room.canBid(p, s.lot) && rand(s) < 0.025) {
        const lot = s.lot, next = lot.top ? lot.top + CFG.auction.inc * (1 + Math.floor(rand(s) * 3)) : CFG.auction.start;
        if (lot.leader !== p.id && next <= room.wallet(p) * 0.8) room.bid(p.id, next);
      }
      if (st.kind === 'raceRun' && s.race && !s.race.done) {
        if (s.race.runners[p.id] && rand(s) < 0.7) room.tap(p.id);
        if (p.status === 'nonracer' && rand(s) < 0.004) {
          const ids = Object.keys(s.race.runners), lead = ids.slice().sort((a, b) => s.race.runners[b].dist - s.race.runners[a].dist)[0];
          const target = p.side === 'saboteur' && rand(s) < 0.6 ? lead : ids[Math.floor(rand(s) * ids.length)];
          const own = Object.keys(p.items).find((k) => ITEMS[k].use === 'target' && (p.items[k] - (p.used[k] || 0)) > 0);
          if (own) room.useItem(p.id, own, target); else if (!p.freeUsed) room.useItem(p.id, 'free', target);
          else if (p.ultimate && !p.ultUsed) room.useItem(p.id, 'ult', target, p.side === 'saboteur' ? 'sabotage' : 'support');
        }
        if (p.status === 'racer' && p.ultimate && !p.ultUsed && rand(s) < 0.01) room.useItem(p.id, 'ult');
        if (p.shuffle && !p.shuffleUsed && rand(s) < 0.003) room.useItem(p.id, 'shuffle');
      }
    }
  };

  // ---------- self-test ----------
  function selfTest() {
    const out = [], ok = (name, cond, detail) => out.push({ name, pass: !!cond, detail: detail || '' });
    for (const g of GAME_IDS) ok('ข้อมูลเกม ' + g + ' ผ่านการตรวจ', validateRound(g).length === 0, validateRound(g).join(', '));
    const picks = ['bv', 'un', 'tu'], w = weights(picks), cards = GAMES.evc.cards;
    const best = cards.slice().sort((a, b) => cardFit(b, w) - cardFit(a, w)).map((c) => c.id);
    ok('ลำดับดีที่สุดได้ 8', criteriaScore(best.slice(0, 3), cards, picks).score === 8);
    ok('ลำดับแย่ที่สุดได้ 0', criteriaScore(best.slice().reverse().slice(0, 3), cards, picks).score === 0);
    const tie = [{ id: 'a', fit: { bv: 2, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 } }, { id: 'b', fit: { bv: 2, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 } }, { id: 'c', fit: { bv: 1, un: 0, ce: 0, tr: 0, dp: 0, tu: 0 } }, { id: 'd', fit: { bv: 0, un: 1, ce: 0, tr: 0, dp: 0, tu: 0 } }];
    ok('การ์ดเสมอสลับกันไม่เสียคะแนน', criteriaScore(['a', 'b', 'c'], tie, picks).score === criteriaScore(['b', 'a', 'c'], tie, picks).score);
    const other = ['ce', 'tr', 'dp'];
    ok('เกณฑ์ต่างกัน คะแนนต่างกัน', criteriaScore(best.slice(0, 3), cards, picks).score !== criteriaScore(best.slice(0, 3), cards, other).score);
    ok('เกณฑ์ซ้ำถูกปฏิเสธ', (() => { try { weights(['bv', 'bv', 'un']); return false; } catch (e) { return true; } })());
    ok('Kano ใช้ตารางมาตรฐาน', GAMES.kano.cards.map((c) => kanoClass(c.interview)).join('') === 'AMOI');
    ok('เทคนิคเต็ม 2', techniqueScore('moscow', { m1: 'M', m2: 'M', m3: 'S', m4: 'C' }) === 2);
    ok('ประตู Must เกิน 2 ถูกปฏิเสธ', validatePlacement('moscow', { m1: 'M', m2: 'M', m3: 'M', m4: 'C' }) !== null);
    ok('งบต้องรวม 100', validateBudget('racer', { speed: 30, stamina: 30, defense: 30, reserve: 5 }) !== null && validateBudget('racer', { speed: 30, stamina: 30, defense: 30, reserve: 10 }) === null);
    ok('ฝ่ายเชียร์ใช้หมวด Sabotage ไม่ได้', validateBudget('supporter', { sabotage: 10, cheer: 0, protection: 0, support: 0, reserve: 90 }) !== null);
    ok('ธีมกลางคิดจากน้ำหนักรวม', globalTheme([{ crit: ['tu', 'bv', 'un'] }, { crit: ['bv', 'tu', 'ce'] }, { crit: ['tu', 'ce', 'dp'] }]).top === 'tu');
    return out;
  }

  const API = { CRIT, CRIT_TH, CRIT_EN, CRIT_DESC, KANO_ANS_TH, kanoClass, GAMES, GAME_IDS, THEMES, CONSTRAINT, EVENT, BUDGET, ITEMS, FREE_SKILL, ULTS, CFG, STEPS, PHASES,
    applyConfig, criteriaScore, techniqueChecks, themeFor, globalTheme, charLen, Room, Bots, selfTest };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.PD = API;
})(typeof self !== 'undefined' ? self : this);
