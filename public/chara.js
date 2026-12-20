// 2D anime horse-girl renderer. Fills the templates from chara-art.js (tools/gen_anime.py) with one player's
// avatar ({hair, style, silk, pattern, acc}, same fields the engine stores) and returns cached image URLs.
(function (root) {
  'use strict';
  const A = root.PDCHAR_ART;
  const HAIR = ['#2b1b14', '#8a4b2a', '#e0b04a', '#d94f70', '#3b6fd8', '#efe7da'];
  const STYLE = ['long', 'bob', 'pony', 'twin'], STYLE_TH = ['ผมยาว', 'บ็อบ', 'หางม้า', 'แกละ'];
  const PATTERN_TH = ['เรียบ', 'สายสะพาย', 'ขลิบกระโปรง', 'เข็มดาว'];
  const ACC_TH = ['ไม่มี', 'โบว์ใหญ่', 'กิ๊บดาว', 'หมวกแข่ง', 'แว่นกันลม', 'ดอกไม้', 'มงกุฎ'];
  // personal colour: ribbon, sash, number and (EYE) the eyes. White silk takes its trim colour for the ribbon.
  const SILK = ['#D7262E', '#ffffff', '#1D4FB8', '#FFD400', '#0B7F38', '#111111', '#F47A20', '#F7A1C4', '#2BB5B8', '#6B2D8F'];
  const TRIM = ['#ffffff', '#D7262E', '#ffffff', '#111d20', '#ffffff', '#FFD400', '#111d20', '#6a3fe0', '#111d20', '#ffffff'];
  const EYE = ['#c0392b', '#4f7aa8', '#1f66d6', '#c9781c', '#0a8048', '#4a4466', '#d9661f', '#c2508a', '#0f8a8c', '#6a3fe0'];
  const VB = { portrait: '90 40 220 220', main: '40 0 320 560', full: '40 0 320 980' };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, f) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * f).toString(16).padStart(2, '0')).join('');
  const pick = (arr, v) => arr[(v | 0) % arr.length];

  function colors(av) {
    const hair = pick(HAIR, av.hair), eye = pick(EYE, av.silk), silk = pick(SILK, av.silk);
    return { H0: hair, H1: mix(hair, '#1a1030', 0.38), H2: mix(hair, '#ffffff', 0.38), E0: mix(eye, '#1a1030', 0.6), E1: eye, E2: mix(eye, '#ffffff', 0.6),
      IN: mix(hair, '#f3b7a0', 0.6), RB: silk === '#ffffff' ? pick(TRIM, av.silk) : silk };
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
      const t = A.body[pick(STYLE, av.style)].replace('<!--PAT-->', pick(A.pat, av.pattern)).replace('<!--ACC-->', pick(A.acc, av.acc)).replace('$VB$', VB[view] || VB.main);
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
  root.PDCHAR = { url, spriteUrl, sprite, HAIR, SILK, STYLE_TH, PATTERN_TH, ACC_TH };
})(window);
