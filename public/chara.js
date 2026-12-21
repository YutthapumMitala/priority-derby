// 2D anime horse-girl renderer. Fills the templates from chara-art.js (tools/gen_anime.py) with one player's
// avatar ({hair, style, silk, pattern, acc}, same fields the engine stores) and returns cached image URLs.
(function (root) {
  'use strict';
  const A = root.PDCHAR_ART;
  const HAIR = ['#2b1b14', '#8a4b2a', '#e0b04a', '#d94f70', '#3b6fd8', '#efe7da'];
  const STYLE = ['long', 'bob', 'pony', 'twin'], STYLE_TH = ['ผมยาว', 'บ็อบ', 'หางม้า', 'แกละ'];
  const PATTERN_TH = ['ไม่มี', 'สายสะพาย', 'ปลอกแขน', 'เข็มดาว'];
  const ACC_TH = ['ไม่มี', 'โบว์ใหญ่', 'กิ๊บดาว', 'หมวกแข่ง', 'แว่นกันลม', 'ดอกไม้', 'มงกุฎ'];
  // personal colour: ribbon, sash, number and (EYE) the eyes. White silk takes its trim colour for the ribbon.
  const SILK = ['#D7262E', '#ffffff', '#1D4FB8', '#FFD400', '#0B7F38', '#111111', '#F47A20', '#F7A1C4', '#2BB5B8', '#6B2D8F'];
  const TRIM = ['#ffffff', '#D7262E', '#ffffff', '#111d20', '#ffffff', '#FFD400', '#111d20', '#6a3fe0', '#111d20', '#ffffff'];
  const EYE = ['#c0392b', '#4f7aa8', '#1f66d6', '#c9781c', '#0a8048', '#4a4466', '#d9661f', '#c2508a', '#0f8a8c', '#6a3fe0'];
  // Outfit (Part H): one palette for every garment colour; shoes have their own three.
  const OUTFIT = ['#1f3a8a', '#c62f3a', '#f4f6fb', '#262433', '#1f7a4d', '#e86a9a', '#3f8fd8', '#6b3fb0', '#e0a82e', '#8a94a6'];
  const SHOES = ['#ffffff', '#262433', '#8a4b2a'];
  const UP_TH = ['Academy Blazer', 'Royal Racing Jacket', 'Varsity Jacket', 'Sporty Zip-up', 'Formal Vest', 'Casual Hoodie'];
  const LOW_TH = ['Pleated Skirt', 'Short Racing Skirt', 'Sport Shorts', 'Long Pants', 'Racing Trousers'];
  const NECK_TH = ['ริบบิ้น', 'เนกไท', 'ไม่มี'], GLOVE_TH = ['ไม่ใส่', 'ใส่ถุงมือ'], SHOE_TH = ['ขาว', 'ดำ', 'น้ำตาล'];
  // Default outfit: the original academy uniform, so an avatar saved before Part H still draws complete.
  const DEF = { up: 0, low: 0, neck: 0, glv: 0, shoe: 0, jc: 0, sc: 2, lc: 0, tc: 3 };
  // close-ups for the outfit picker thumbnails (one per garment area)
  const VB = { portrait: '90 40 220 220', main: '40 0 320 560', full: '40 0 320 980', head: '100 20 200 200', neck: '130 220 140 140', torso: '90 260 220 260', hands: '80 440 240 160', legs: '90 450 220 300', feet: '120 860 160 110' };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * f).toString(16).padStart(2, '0')).join('');
  const pick = (arr, v) => arr[(v | 0) % arr.length];

  function colors(av) {
    const hair = pick(HAIR, av.hair), eye = pick(EYE, av.silk), silk = pick(SILK, av.silk), o = Object.assign({}, DEF, av);
    const personal = silk === '#ffffff' ? pick(TRIM, av.silk) : silk, J = pick(OUTFIT, o.jc), S = pick(OUTFIT, o.sc), K = pick(OUTFIT, o.lc), T = pick(OUTFIT, o.tc);
    return { H0: hair, H1: mix(hair, '#1a1030', 0.38), H2: mix(hair, '#ffffff', 0.38), E0: mix(eye, '#1a1030', 0.6), E1: eye, E2: mix(eye, '#ffffff', 0.6),
      IN: mix(hair, '#f3b7a0', 0.6), RB: av.rc == null ? personal : pick(OUTFIT, av.rc), AC: av.ac == null ? personal : pick(OUTFIT, av.ac),
      J0: J, J1: mix(J, '#0b0820', 0.35), J2: mix(J, '#ffffff', 0.25), S0: S, S1: mix(S, '#0b0820', 0.15), K0: K, K1: mix(K, '#0b0820', 0.35),
      T0: T, T1: mix(T, '#ffffff', 0.22), SH: pick(SHOES, o.shoe) };
  }
  const fill = (t, c) => t.replace(/\$(\w+)\$/g, (m, k) => (k in c ? c[k] : m));
  const toUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  const cache = new Map();
  function remember(key, make) {
    let v = cache.get(key);
    if (!v) { v = make(); cache.set(key, v); if (cache.size > 800) cache.delete(cache.keys().next().value); }
    return v;
  }
  // view: portrait (square head and shoulders), main (half body), full (head to shoes)
  function url(av, view) {
    av = av || {};
    return remember('c' + JSON.stringify(av) + view, () => {
      const o = Object.assign({}, DEF, av), up = (o.up | 0) % A.up.length;
      const t = A.body[pick(STYLE, av.style)].replace('<!--PAT-->', pick(A.pat, av.pattern)).replace('<!--ACC-->', pick(A.acc, av.acc)).replace('<!--UP-->', A.up[up]).replace('<!--SLV-->', A.slv[up])
        .replace('<!--LOW-->', pick(A.low, o.low)).replace('<!--NECK-->', pick(A.neck, o.neck)).replace('<!--GLV-->', pick(A.glv, o.glv)).replace('$VB$', VB[view] || VB.main);
      return toUrl(fill(t, colors(av)));
    });
  }
  // pose: run (animated, for an image tag), r0..r3 (still run frames for canvas), stumble, win
  function spriteUrl(av, num, pose) {
    av = av || {};
    return remember('s' + JSON.stringify(av) + num + pose, () => toUrl(fill(A.sprite[pose], Object.assign(colors(av), { NUM: num == null ? '' : String(num) }))));
  }
  function sprite(av, num, pose) { // Image for canvas drawImage; check .complete before drawing
    return remember('i' + JSON.stringify(av || {}) + num + pose, () => { const im = new Image(); im.alt = ''; im.src = spriteUrl(av, num, pose); return im; });
  }
  root.PDCHAR = { url, spriteUrl, sprite, HAIR, SILK, STYLE_TH, PATTERN_TH, ACC_TH, OUTFIT, SHOES, UP_TH, LOW_TH, NECK_TH, GLOVE_TH, SHOE_TH, DEF };
})(window);
