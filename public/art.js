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
    default: ['การ์ดทั่วไป', '#eef2f3']
  };
  const pic = (id) => PICS[id] || PICS.default;
  const tint = (id) => pic(id)[1];
  // image tag with a fixed 4:3 size so the layout never jumps while the file loads.
  const img = (id, w, extra) => '<img src="/art/' + (PICS[id] ? id : 'default') + '.svg" width="' + w + '" height="' + Math.round(w * 0.75) + '" alt="' + pic(id)[0] + '" draggable="false" style="display:block;flex:none' + (extra || '') + '">';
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

  // Hidden-criteria clue: one symbol per criterion. Before answering only the symbol shows (no criterion name, no fit value).
  const CLUE = { bv: ['star', 'เพิ่มประโยชน์'], un: ['user', 'ผู้ใช้ต้องการ'], ce: ['purse', 'ประหยัดค่าใช้จ่าย'], tr: ['shield', 'ลดความเสี่ยง'], dp: ['puzzle', 'เชื่อมโยงงานอื่น'], tu: ['hourglass', 'ทันเวลา'] };
  const strong = (card) => window.PD.CRIT.filter((k) => card.fit[k] === 2);
  const clues = (card, size) => '<span class="clues" aria-label="คำใบ้">' + strong(card).map((k) => '<span class="clue" title="' + CLUE[k][1] + '">' + icon(CLUE[k][0], size || 15, CLUE[k][1]) + '</span>').join('') + '</span>';
  // After answering: same symbols, now with the criterion names.
  const cluesNamed = (card) => strong(card).map((k) => '<span class="chip">' + icon(CLUE[k][0], 14) + ' ' + window.PD.CRIT_TH[k] + '</span>').join('');

  const BUCKET = { M: 'flag', S: 'thumb', C: 'sparkle', W: 'moon' };
  const SIZE = { 'เล็ก': 12, 'กลาง': 15, 'ใหญ่': 18 };
  window.PDART = { PICS, img, frame, tint, icon, clues, cluesNamed, CLUE, BUCKET, SIZE };
})();
