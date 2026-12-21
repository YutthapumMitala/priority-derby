// Central asset library: every image the players see is a saved file in /art (made by tools/gen_art.py),
// mapped here by card, item or Ultimate id. Small icons are inline SVG so they take the text colour.
(function () {
  // id: [what the picture shows (alt text), frame tint]
  const PICS = {
    m1: ['บัตรประจำตัวผู้แข่ง', '#e3edfd'], m2: ['คลิปบอร์ดบันทึกผล', '#f6e9dc'], m3: ['ถ้วยรางวัล', '#fff4cf'], m4: ['ชุดแข่งบนไม้แขวน', '#fde3ee'],
    k1: ['ผู้ใช้ดีใจกับกระดิ่งแจ้งเตือน', '#dff3f6'], k2: ['ผู้ใช้ไม่พอใจเมื่อจ่ายเงินไม่ได้', '#fde3ee'], k3: ['ผู้ใช้ประทับใจกับกล้อง', '#e3edfd'], k4: ['ผู้ใช้รู้สึกเฉย ๆ กับเสียงเพลง', '#e1f5e9'],
    e1: ['ขวดทดลองตรวจสาร', '#e1f5e9'], e2: ['ลูกแก้วทำนาย', '#ece6fc'], e3: ['แผนที่พร้อมหมุด', '#e6f4e9'], e4: ['บัตรสะสมแต้ม', '#fff4cf'],
    w1: ['นาฬิกาจับเวลากับประแจ', '#eef2f3'], w2: ['กรวยเตือนอันตราย', '#fdebdc'], w3: ['มือถือแสดงอันดับ', '#dff3f6'], w4: ['จานสีและพู่กัน', '#f8eedf'],
    speed_boost: ['เกือกม้ากับสายฟ้า', '#fff4cf'], stamina_boost: ['ขวดพลังงาน', '#e1f5e9'], horse_shield: ['โล่', '#e3edfd'],
    cheer_boost: ['ธงเชียร์', '#fde3ee'], guardian_charm: ['เครื่องรางคุ้มครอง', '#e1f5e9'], recovery_signal: ['หัวใจฟื้นพลัง', '#dff3f6'],
    banana_peel: ['เปลือกกล้วย', '#fff4cf'], dark_snare: ['ตาข่ายกับดักสีมืด', '#ece6fc'], disrupt_signal: ['เสาสัญญาณถูกรบกวน', '#fbe3e2'],
    nitro: ['เกือกม้าทองลุกเป็นไฟ', '#fff1c7'], fortress: ['โล่คริสตัล', '#d8f3f8'], grandstand: ['โทรโข่งบัญชาอัฒจันทร์', '#fde3ee'], shuffle: ['ลูกเต๋ากับลูกศรสลับที่', '#ece6fc'],
    accel_core: ['แกนพลังเร่ง', '#fff1c7'], stamina_over: ['ขวดพลังงานทอง', '#e1f5e9'], second_wind: ['สายลมหวนพลัง', '#dff3f6'], guardian_sig: ['สัญญาณโล่คุ้มครอง', '#e1f5e9'], acceleration: ['สายฟ้าเร่งความเร็ว', '#fff4cf'], skill_recovery: ['หัวใจฟื้นพลัง', '#dff3f6'],
    start_dash: ['สายฟ้าออกตัว', '#fff4cf'], tap_power: ['ดาวพลังกด', '#fde3ee'], iron_will: ['โล่ใจเหล็ก', '#e3edfd'], final_kick: ['นาฬิกาโค้งสุดท้าย', '#fdebdc'],
    sharp_aim: ['แผนที่เล็งเป้า', '#e6f4e9'], big_power: ['โทรโข่งพลัง', '#fde3ee'], extra_free: ['ตั๋วสกิลฟรี', '#fff4cf'],
    default: ['การ์ดทั่วไป', '#eef2f3']
  };
  // New passive items reuse existing card art until they get their own drawings.
  const FILE = { start_dash: 'ic_bolt', tap_power: 'ic_star', iron_will: 'ic_shield', final_kick: 'ic_clock', sharp_aim: 'ic_map', big_power: 'ic_megaphone', extra_free: 'ic_ticket' };
  const pic = (id) => PICS[id] || PICS.default;
  const tint = (id) => pic(id)[1];
  // image tag with a fixed 4:3 size so the layout never jumps while the file loads.
  const img = (id, w, extra) => '<img src="/art/' + (FILE[id] || (PICS[id] ? id : 'default')) + '.svg" width="' + w + '" height="' + Math.round(w * 0.75) + '" alt="' + pic(id)[0] + '" draggable="false" style="display:block;flex:none' + (extra || '') + '">';
  const frame = (id, w) => '<span class="artf" style="background:' + tint(id) + '">' + img(id, w, ';width:100%;height:auto') + '</span>';

  const P = (d) => '<path d="' + d + '"/>';
  const ICON = {
    star: '<polygon points="12,3 14.6,9 21,9.4 16,13.6 17.6,20 12,16.4 6.4,20 8,13.6 3,9.4 9.4,9"/>',
    user: '<circle cx="10" cy="7" r="3.5"/>' + P('M3 20 q0 -7 7 -7 q4 0 6 2') + P('M18 21 q-4 -3 -4 -5 a2 2 0 0 1 4 -1 a2 2 0 0 1 4 1 q0 2 -4 5 Z'),
    purse: '<ellipse cx="12" cy="6" rx="7" ry="3"/>' + P('M5 6 v5 q0 3 7 3 q7 0 7 -3 v-5 M5 11 v5 q0 3 7 3 q7 0 7 -3 v-5'),
    shield: P('M12 3 L20 6 Q20 15 12 21 Q4 15 4 6 Z'),
    puzzle: P('M4 8 h4 a2.5 2.5 0 1 1 5 0 h4 v4 a2.5 2.5 0 1 1 0 5 v3 h-13 Z'),
    hourglass: P('M6 3 h12 M6 21 h12 M7 3 q0 6 5 9 q5 -3 5 -9 M7 21 q0 -6 5 -9 q5 3 5 9'),
    flag: P('M5 21 V3') + P('M5 4 h12 l-3 4 l3 4 h-12'),
    thumb: P('M7 11 v9 h-3 v-9 Z') + P('M7 11 l4 -7 q2 0 2 2 v4 h6 q2 0 1.5 2 l-1.5 6 q-0.5 2 -2.5 2 h-9.5'),
    sparkle: P('M12 3 q1 7 7 9 q-6 2 -7 9 q-1 -7 -7 -9 q6 -2 7 -9 Z'),
    moon: P('M16 3 a9 9 0 1 0 5 13 a7 7 0 0 1 -5 -13 Z'),
    warn: P('M12 3 L22 20 H2 Z') + P('M12 9 v5') + '<circle cx="12" cy="17" r=".6"/>',
    riskshield: P('M12 3 L20 6 Q20 15 12 21 Q4 15 4 6 Z') + P('M12 8 v5') + '<circle cx="12" cy="16" r=".6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/>' + P('M3 10 h18 M8 3 v4 M16 3 v4'),
    clock: '<circle cx="12" cy="12" r="9"/>' + P('M12 7 v5 l3 2'),
    box: P('M4 8 L12 4 L20 8 V17 L12 21 L4 17 Z') + P('M4 8 L12 12 L20 8 M12 12 V21')
  };
  const icon = (k, s, label) => '<svg viewBox="0 0 24 24" width="' + (s || 16) + '" height="' + (s || 16) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' +
    (label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"') + ' style="flex:none">' + (ICON[k] || '') + '</svg>';

  // Criteria icons: Lucide (ISC licence) trending-up, user-check, wallet, shield-alert, link, clock.
  const CRIT_ICON = {
    bv: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    un: P('M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2') + '<circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/>',
    ce: P('M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1') + P('M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4'),
    tr: P('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z') + P('M12 8v4') + P('M12 16h.01'),
    dp: P('M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71') + P('M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'),
    tu: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'
  };
  Object.assign(ICON, Object.fromEntries(Object.entries(CRIT_ICON).map(([k, v]) => ['c_' + k, v])));
  const crit = (k, s) => icon('c_' + k, s || 18);
  // Requirement-card icons (one stroke family, 24 grid) for the scenario bank.
  Object.assign(ICON, {
    card: '<rect x="2" y="5" width="20" height="14" rx="2"/>' + P('M2 10h20 M6 15h4'),
    cup: P('M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5Z') + P('M17 10h2a2 2 0 0 1 0 4h-2 M8 2v3 M12 2v3'),
    gear: '<circle cx="12" cy="12" r="3"/>' + P('M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M4.9 19.1 7 17 M17 7l2.1-2.1'),
    phone: '<rect x="6" y="2" width="12" height="20" rx="2"/>' + P('M11 18h2'),
    heart: P('M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z'),
    music: P('M9 18V5l11-2v13') + '<circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    light: P('M9 18h6 M10 22h4 M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2Z'),
    doc: P('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z') + P('M14 2v6h6 M8 13h8 M8 17h5'),
    wrench: P('M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4Z'),
    chat: P('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z'),
    chart: P('M3 3v18h18') + P('M7 15l4-4 3 3 5-6'),
    home: P('M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z'),
    bell: P('M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8') + P('M10 21h4'),
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/>' + P('M8 11V7a4 4 0 0 1 8 0v4'),
    wifi: P('M2 8.8a15 15 0 0 1 20 0 M5 12.5a10 10 0 0 1 14 0 M8.5 16a5 5 0 0 1 7 0') + '<circle cx="12" cy="19.5" r=".8"/>',
    map: P('M9 4 3 6v14l6-2 6 2 6-2V4l-6 2Z M9 4v14 M15 6v14'),
    users: '<circle cx="9" cy="7" r="4"/>' + P('M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2 M16 3.1a4 4 0 0 1 0 7.8 M22 21v-2a4 4 0 0 0-3-3.9'),
    bolt: P('M13 2 3 14h9l-1 8 10-12h-9Z'),
    camera: P('M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z') + '<circle cx="12" cy="13" r="4"/>',
    truck: P('M2 6h12v10H2Z M14 9h4l4 4v3h-8') + '<circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>' + P('M2 3h3l2.7 12h11L21 7H6'),
    leaf: P('M5 21c0-9 5-15 15-16-1 10-7 15-15 16Z M5 21l7-7'),
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/>' + P('M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5 M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3'),
    plug: P('M9 2v6 M15 2v6 M6 8h12v4a6 6 0 0 1-12 0Z M12 18v4'),
    ticket: P('M3 7a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-3a2 2 0 0 0 0-4Z M13 5v14'),
    megaphone: P('M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1Z M19 9a3 3 0 0 1 0 6')
  });
  // One tint per story set so the four games share one look.
  const WORLD_TINT = { bv: '#fde3ee', un: '#dff3f6', ce: '#fff4cf', tr: '#e3edfd', dp: '#ece6fc', tu: '#fdebdc' };
  // Requirement card picture: the illustrated art for the card's kind (art/ic_<icon>.svg) on the world tint. 'full' fills its box.
  const cardPic = (c, w, world) => { const full = w === 'full', px = full ? 160 : w;
    return '<span class="artf" style="display:' + (full ? 'block' : 'inline-block;width:' + w + 'px;flex:none') + ';background:' + (WORLD_TINT[world || (c.id || '').slice(0, 2)] || '#eef2f3') + '"><img src="/art/ic_' + (c.icon || 'doc') + '.svg" width="' + px + '" height="' + Math.round(px * 0.75) + '" alt="" draggable="false" style="display:block;width:100%;height:auto"></span>'; };
  // Hidden-criteria clue: one coloured symbol per strong impact, labelled with the impact (never the criterion name) until the player submits.
  const CLUE = { bv: ['star', '#b35c00'], un: ['user', '#0f7588'], ce: ['purse', '#0a8048'], tr: ['shield', '#1f66d6'], dp: ['puzzle', '#6a3fe0'], tu: ['hourglass', '#de0468'] };
  // Only the strongest impacts (fit 3, or fit 2 when nothing is 3), so a card shows 1-3 symbols.
  const strong = (card) => { const c = window.PD.CRIT, top = c.filter((k) => card.fit[k] === 3); return top.length ? top : c.filter((k) => card.fit[k] === 2).slice(0, 2); };
  const clues = (card) => '<span class="clues" aria-label="คำใบ้">' + strong(card).map((k) => '<span class="clue" style="color:' + CLUE[k][1] + '" title="' + window.PD.CLUE_TH[k] + '">' + icon(CLUE[k][0], 15, window.PD.CLUE_TH[k]) + '</span>').join('') + '</span>';
  const cluesNamed = (card) => strong(card).map((k) => '<span class="chip"><span style="color:' + CLUE[k][1] + ';display:inline-flex">' + icon(CLUE[k][0], 14) + '</span> ' + window.PD.CLUE_TH[k] + ' = ' + window.PD.CRIT_TH[k] + '</span>').join('');
  const CRIT_COLOR = Object.fromEntries(Object.entries(CLUE).map(([k, v]) => [k, v[1]]));

  const BUCKET = { M: 'flag', S: 'thumb', C: 'sparkle', W: 'moon' };
  const SIZE = { 'เล็ก': 12, 'กลาง': 15, 'ใหญ่': 18 };
  window.PDART = { PICS, img, frame, tint, icon, crit, cardPic, WORLD_TINT, CRIT_COLOR, clues, cluesNamed, BUCKET, SIZE };
})();
