#!/usr/bin/env python3
"""Generate PRIORITY DERBY card art (flat, soft outline, one or two objects per image).

Run: python3 tools/gen_art.py   -> writes public/art/*.svg
Style contract: viewBox 160x120 (4:3), transparent background, ink #3a2a35 outline 2.6px (same ink as the
anime character art), soft white glow behind the object, one soft ground shadow, no text or numbers inside.
m1, k2, w1, w2, speed_boost, guardian_charm and banana_peel are drawn by tools/gen_anime.py instead.
"""
import os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
K = '#3a2a35'
C = dict(red='#e5484d', orange='#f47a20', yellow='#ffd34d', gold='#f5b301', green='#2fb36d', teal='#0f7588',
         cyan='#5fd0e4', blue='#3b7be8', purple='#7c5ce0', pink='#de0468', rose='#fc5e8e', brown='#9a5b2e',
         skin='#ffd9b8', white='#ffffff', grey='#c9d6da', dark='#4a3a6b', lilac='#b9a7f5', mint='#c9ead0', sand='#f2d3a6')
GLOW = '<defs><radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="80" cy="58" r="56" fill="url(#glow)"/>'
SHADOW = '<ellipse cx="80" cy="110" rx="46" ry="6" fill="#111d20" opacity=".12"/>'
HI = 'fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"'


def svg(body, shadow=True):
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">' + GLOW + (SHADOW if shadow else '') +
            '<g stroke="' + K + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">' + body + '</g></svg>')


def star(cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append('%.1f,%.1f' % (cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return '<polygon points="' + ' '.join(pts) + '" fill="' + fill + '"/>'


def person(expr, hair, shirt):
    """Half-body chibi, centred at x=66 so an object fits on the right."""
    s = ('<path d="M30 122 Q30 94 66 94 Q102 94 102 122 Z" fill="' + shirt + '"/>'
         '<circle cx="66" cy="60" r="30" fill="' + C['skin'] + '"/>'
         '<path d="M36 62 Q32 26 66 24 Q100 26 96 62 Q92 46 80 42 Q72 52 52 46 Q42 50 36 62 Z" fill="' + hair + '"/>')
    if expr == 'happy':
        s += ('<path d="M52 64 q5 -6 10 0 M70 64 q5 -6 10 0" fill="none"/>'
              '<path d="M58 74 q8 11 16 0 Z" fill="' + C['red'] + '"/>'
              '<circle cx="48" cy="72" r="4" fill="' + C['rose'] + '" stroke="none" opacity=".6"/>'
              '<circle cx="84" cy="72" r="4" fill="' + C['rose'] + '" stroke="none" opacity=".6"/>')
    elif expr == 'upset':
        s += ('<circle cx="57" cy="64" r="3" fill="' + K + '"/><circle cx="75" cy="64" r="3" fill="' + K + '"/>'
              '<path d="M50 54 l11 4 M82 54 l-11 4" fill="none"/><path d="M58 80 q8 -7 16 0" fill="none"/>')
    elif expr == 'wow':
        s += star(57, 63, 6, C['gold']) + star(75, 63, 6, C['gold']) + '<ellipse cx="66" cy="78" rx="5" ry="6" fill="' + C['red'] + '"/>'
    else:  # neutral
        s += '<path d="M52 64 h9 M71 64 h9 M61 78 h10" fill="none"/>'
    return s


A = {}
# ---------------- MoSCoW ----------------
A['m1'] = svg('<g transform="rotate(-6 80 62)"><rect x="70" y="18" width="20" height="14" rx="4" fill="' + C['yellow'] + '"/>'
              '<rect x="30" y="30" width="100" height="66" rx="10" fill="' + C['blue'] + '"/>'
              '<rect x="40" y="42" width="32" height="40" rx="5" fill="#fff"/><circle cx="56" cy="56" r="8" fill="' + C['skin'] + '"/>'
              '<path d="M43 82 Q56 64 69 82 Z" fill="' + C['teal'] + '"/>'
              '<path d="M82 50 h36 M82 62 h28 M82 74 h32" stroke="#fff" stroke-width="6"/></g>')
A['m2'] = svg('<rect x="44" y="18" width="72" height="90" rx="9" fill="' + C['brown'] + '"/><rect x="53" y="30" width="54" height="70" rx="4" fill="#fff"/>'
              '<rect x="66" y="12" width="28" height="15" rx="4" fill="' + C['grey'] + '"/>'
              + ''.join('<path d="M60 %d l4 4 l8 -8" fill="none" stroke="%s" stroke-width="4"/><path d="M80 %d h20" stroke="%s" stroke-width="5"/>' % (y, C['green'], y + 1, C['grey']) for y in (46, 64, 82)))
A['m3'] = svg('<path d="M56 30 q-18 0 -16 14 q2 13 18 13" fill="none" stroke-width="5"/><path d="M104 30 q18 0 16 14 q-2 13 -18 13" fill="none" stroke-width="5"/>'
              '<path d="M54 20 h52 v20 q0 30 -26 32 q-26 -2 -26 -32 Z" fill="' + C['gold'] + '"/>'
              '<rect x="73" y="72" width="14" height="14" fill="' + C['gold'] + '"/><rect x="56" y="86" width="48" height="16" rx="4" fill="' + C['brown'] + '"/>'
              + star(80, 42, 9, '#fff') + '<path d="M63 28 v14" ' + HI + '/>')
A['m4'] = svg('<path d="M80 26 v-6 q0 -8 8 -8 q7 0 7 7" fill="none"/><path d="M80 26 L40 44 h80 Z" fill="none"/>'
              '<path d="M58 40 L40 50 L32 72 L47 78 L52 66 L52 106 L108 106 L108 66 L113 78 L128 72 L120 50 L102 40 Q80 54 58 40 Z" fill="' + C['pink'] + '"/>'
              '<path d="M80 62 l12 14 l-12 14 l-12 -14 Z" fill="' + C['yellow'] + '"/><path d="M68 42 L80 54 L92 42" fill="none"/>')
# ---------------- Kano ----------------
A['k1'] = svg(person('happy', C['brown'], C['teal']) +
              '<path d="M118 46 q0 -18 16 -18 q16 0 16 18 v14 l6 8 h-44 l6 -8 Z" fill="' + C['yellow'] + '"/><circle cx="134" cy="74" r="5" fill="' + C['gold'] + '"/>'
              '<path d="M110 30 l-6 -6 M158 30 l-4 -6 M108 52 h-6" fill="none"/>', shadow=False)
A['k2'] = svg(person('upset', '#2b2b3a', C['pink']) +
              '<g transform="rotate(-10 134 60)"><rect x="112" y="44" width="42" height="28" rx="5" fill="' + C['purple'] + '"/><rect x="112" y="51" width="42" height="6" fill="' + K + '"/><rect x="118" y="62" width="12" height="5" rx="1" fill="' + C['yellow'] + '" stroke="none"/></g>'
              '<circle cx="146" cy="84" r="10" fill="' + C['red'] + '"/><path d="M141 79 l10 10 M151 79 l-10 10" stroke="#fff" stroke-width="3.5"/>', shadow=False)
A['k3'] = svg(person('wow', C['gold'], C['blue']) +
              '<rect x="120" y="40" width="14" height="9" rx="2" fill="' + C['grey'] + '"/><rect x="110" y="46" width="44" height="32" rx="6" fill="' + C['blue'] + '"/>'
              '<circle cx="132" cy="62" r="11" fill="#fff"/><circle cx="132" cy="62" r="5" fill="' + K + '"/>'
              + star(150, 30, 6, C['yellow']) + star(108, 34, 4, C['yellow']), shadow=False)
A['k4'] = svg(person('neutral', C['purple'], C['green']) +
              '<ellipse cx="122" cy="80" rx="8" ry="6" fill="' + C['green'] + '"/><path d="M129 79 V44 l20 -6 v34" fill="none"/>'
              '<ellipse cx="142" cy="74" rx="8" ry="6" fill="' + C['green'] + '"/><path d="M129 50 l20 -6" fill="none" stroke-width="5"/>', shadow=False)
# ---------------- EVC ----------------
A['e1'] = svg('<path d="M68 18 h24 v28 l24 44 q5 14 -9 14 h-54 q-14 0 -9 -14 l24 -44 Z" fill="#fff"/>'
              '<path d="M57 74 h46 l9 16 q3 8 -6 8 h-52 q-9 0 -6 -8 Z" fill="' + C['green'] + '" stroke="none"/>'
              '<path d="M68 18 h24 v28 l24 44 q5 14 -9 14 h-54 q-14 0 -9 -14 l24 -44 Z" fill="none"/>'
              '<path d="M72 78 v8 q0 8 8 8 q8 0 8 -8 v-8" fill="none" stroke="#fff" stroke-width="5"/><path d="M64 12 h32" stroke-width="4"/>'
              '<path d="M76 30 v12" ' + HI.replace('#fff', C['cyan']) + '/>')
A['e2'] = svg('<path d="M54 88 h52 l10 18 h-72 Z" fill="' + C['brown'] + '"/><circle cx="80" cy="54" r="36" fill="' + C['lilac'] + '"/>'
              '<path d="M62 56 q8 -14 20 -6 q12 8 20 -6" fill="none" stroke="' + C['purple'] + '" stroke-width="4"/><path d="M60 38 q6 -10 16 -12" ' + HI + '/>'
              + star(96, 66, 6, '#fff'))
A['e3'] = svg('<path d="M28 30 L58 22 L100 30 L132 22 V94 L100 102 L58 94 L28 102 Z" fill="' + C['mint'] + '"/><path d="M58 22 V94 M100 30 V102" fill="none"/>'
              '<path d="M34 80 Q60 60 80 72 T126 50" fill="none" stroke="#fff" stroke-width="7"/>'
              '<path d="M98 66 q-16 -18 -16 -28 a16 16 0 0 1 32 0 q0 10 -16 28 Z" fill="' + C['red'] + '"/><circle cx="98" cy="38" r="6" fill="#fff"/>')
A['e4'] = svg('<rect x="24" y="30" width="112" height="66" rx="10" fill="' + C['yellow'] + '"/>'
              + ''.join('<circle cx="%d" cy="%d" r="9" fill="%s"/>' % (44 + 24 * i, 52 + 24 * j, C['pink'] if (i + 4 * j) < 5 else '#fff') for j in range(2) for i in range(4))
              + ''.join(star(44 + 24 * i, 52 + 24 * j, 5, '#fff') for j in range(2) for i in range(4) if (i + 4 * j) < 5))
# ---------------- WSJF ----------------
A['w1'] = svg('<rect x="68" y="12" width="16" height="12" rx="3" fill="' + C['grey'] + '"/><path d="M104 28 l8 -8" fill="none" stroke-width="5"/>'
              '<circle cx="76" cy="64" r="38" fill="#fff"/><circle cx="76" cy="64" r="30" fill="none" stroke="' + C['grey'] + '" stroke-width="4"/>'
              '<path d="M76 64 V40 M76 64 l14 8" stroke="' + C['red'] + '" stroke-width="5"/><circle cx="76" cy="64" r="4" fill="' + K + '"/>'
              '<path d="M104 104 l24 -24 a10 10 0 1 1 10 -10 l-24 24 a10 10 0 1 1 -10 10 Z" fill="' + C['grey'] + '"/>')
A['w2'] = svg('<path d="M80 16 L106 96 H54 Z" fill="' + C['orange'] + '"/><path d="M71 44 h18 M64 66 h32" stroke="#fff" stroke-width="8"/>'
              '<path d="M80 16 L106 96 H54 Z" fill="none"/><rect x="40" y="94" width="80" height="12" rx="4" fill="' + C['orange'] + '"/>')
A['w3'] = svg('<rect x="54" y="12" width="52" height="96" rx="10" fill="' + K + '"/><rect x="60" y="24" width="40" height="72" rx="3" fill="#fff" stroke="none"/>'
              '<rect x="64" y="62" width="10" height="28" fill="' + C['cyan'] + '"/><rect x="75" y="46" width="10" height="44" fill="' + C['gold'] + '"/><rect x="86" y="70" width="10" height="20" fill="' + C['rose'] + '"/>'
              + star(80, 34, 6, C['gold']))
A['w4'] = svg('<path d="M40 70 q-6 -40 40 -46 q44 -4 46 30 q0 16 -16 14 q-12 -2 -12 10 q2 18 -16 18 q-36 0 -42 -26 Z" fill="' + C['sand'] + '"/>'
              '<circle cx="62" cy="46" r="7" fill="' + C['red'] + '"/><circle cx="84" cy="38" r="7" fill="' + C['blue'] + '"/><circle cx="106" cy="46" r="7" fill="' + C['green'] + '"/><circle cx="56" cy="68" r="7" fill="' + C['yellow'] + '"/>'
              '<path d="M120 96 L90 64" stroke-width="8"/><path d="M92 66 L84 58 q-6 -4 -10 2 q4 6 10 4" fill="' + C['pink'] + '"/>')
# ---------------- Shop items ----------------
SHOE = 'M50 28 v36 q0 32 30 32 q30 0 30 -32 v-36 h-15 v36 q0 17 -15 17 q-15 0 -15 -17 v-36 Z'
A['speed_boost'] = svg('<path d="' + SHOE + '" fill="' + C['grey'] + '"/>' + ''.join('<circle cx="%d" cy="%d" r="2.5" fill="%s" stroke="none"/>' % (x, y, K) for x, y in ((57, 40), (57, 58), (103, 40), (103, 58)))
                       + '<path d="M84 14 L70 52 H80 L74 88 L96 44 H86 L94 14 Z" fill="' + C['yellow'] + '"/>')
A['stamina_boost'] = svg('<rect x="68" y="12" width="24" height="12" rx="3" fill="' + C['teal'] + '"/><path d="M70 24 h20 v8 q14 6 14 22 v40 q0 10 -10 10 h-28 q-10 0 -10 -10 v-40 q0 -16 14 -22 Z" fill="' + C['green'] + '"/>'
                         '<rect x="62" y="56" width="36" height="28" rx="4" fill="#fff"/><path d="M80 78 q-12 -8 -10 -14 q3 -6 10 -1 q7 -5 10 1 q2 6 -10 14 Z" fill="' + C['red'] + '"/><path d="M68 38 v10" ' + HI + '/>')
A['horse_shield'] = svg('<path d="M80 12 L120 24 Q120 80 80 104 Q40 80 40 24 Z" fill="' + C['blue'] + '"/>'
                        '<path d="M68 40 v16 q0 16 12 16 q12 0 12 -16 v-16" fill="none" stroke="#fff" stroke-width="7"/>')
A['cheer_boost'] = svg('<path d="M46 16 V106" stroke-width="5"/><path d="M48 20 Q80 8 116 22 Q104 36 118 52 Q82 40 48 56 Z" fill="' + C['pink'] + '"/>'
                       + star(80, 36, 9, C['yellow']) + '<circle cx="46" cy="14" r="5" fill="' + C['gold'] + '"/>')
A['guardian_charm'] = svg('<path d="M72 20 q8 -12 16 0" fill="none" stroke="' + C['red'] + '" stroke-width="4"/><path d="M58 28 h44 v60 l-22 16 l-22 -16 Z" fill="' + C['green'] + '"/>'
                          '<rect x="66" y="26" width="28" height="8" rx="3" fill="' + C['gold'] + '"/><circle cx="80" cy="62" r="13" fill="#fff"/>'
                          + ''.join('<circle cx="%.1f" cy="%.1f" r="5" fill="%s" stroke="none"/>' % (80 + 7 * __import__('math').cos(a), 62 + 7 * __import__('math').sin(a), C['rose']) for a in [i * 1.2566 for i in range(5)])
                          + '<circle cx="80" cy="62" r="3" fill="' + C['gold'] + '" stroke="none"/>')
A['recovery_signal'] = svg('<path d="M80 100 q-40 -26 -36 -50 q4 -20 22 -18 q10 2 14 12 q4 -10 14 -12 q18 -2 22 18 q4 24 -36 50 Z" fill="' + C['cyan'] + '"/>'
                           '<path d="M80 50 v28 M66 64 h28" stroke="#fff" stroke-width="8"/>'
                           '<path d="M128 30 q10 12 0 26 M138 22 q16 20 0 42 M32 30 q-10 12 0 26 M22 22 q-16 20 0 42" fill="none" stroke="' + C['teal'] + '"/>')
A['banana_peel'] = svg('<rect x="75" y="16" width="10" height="18" rx="3" fill="' + C['brown'] + '"/>'
                       '<path d="M80 32 Q46 42 34 90 Q58 74 72 56 Z" fill="' + C['yellow'] + '"/><path d="M80 32 Q114 42 126 90 Q102 74 88 56 Z" fill="' + C['yellow'] + '"/>'
                       '<path d="M80 32 Q64 70 80 106 Q96 70 80 32 Z" fill="' + C['yellow'] + '"/><path d="M76 50 Q70 70 78 90" ' + HI + '/>')
def web():
    import math
    pts = lambda r: ' '.join('%.1f,%.1f' % (80 + r * math.cos(a), 60 + r * math.sin(a)) for a in [k * math.pi / 4 + math.pi / 8 for k in range(8)])
    out = '<polygon points="' + pts(46) + '" fill="' + C['dark'] + '"/>'
    out += ''.join('<polygon points="' + pts(r) + '" fill="none" stroke="' + C['lilac'] + '" stroke-width="3"/>' for r in (34, 22, 10))
    out += ''.join(('<path d="M80 60 L%.1f %.1f" stroke="' + C['lilac'] + '" stroke-width="3"/>') % (80 + 46 * math.cos(a), 60 + 46 * math.sin(a)) for a in [k * math.pi / 4 + math.pi / 8 for k in range(8)])
    return out + '<polygon points="' + pts(46) + '" fill="none"/>'
A['dark_snare'] = svg(web())
A['disrupt_signal'] = svg('<path d="M80 50 L62 106 M80 50 L98 106 M68 86 h24" fill="none" stroke-width="4"/><circle cx="80" cy="44" r="9" fill="' + C['purple'] + '"/>'
                          '<path d="M108 30 l8 8 l-6 6 l10 8 M52 30 l-8 8 l6 6 l-10 8" fill="none" stroke="' + C['red'] + '" stroke-width="4"/>'
                          '<path d="M124 18 l10 10 l-8 8 l12 10 M36 18 l-10 10 l8 8 l-12 10" fill="none" stroke="' + C['red'] + '" stroke-width="4"/>')
# ---------------- Ultimates ----------------
A['nitro'] = svg('<path d="M46 66 q-10 -30 10 -52 q2 18 14 20 q-4 -18 10 -30 q2 20 16 22 q0 -12 10 -18 q18 26 4 58 Z" fill="' + C['orange'] + '"/>'
                 '<path d="M60 64 q-4 -18 8 -28 q4 12 12 12 q0 -10 8 -16 q12 16 4 32 Z" fill="' + C['yellow'] + '" stroke="none"/>'
                 '<path d="' + SHOE.replace('M50 28', 'M50 34') + '" fill="' + C['gold'] + '"/>'
                 + ''.join('<circle cx="%d" cy="%d" r="2.5" fill="#fff" stroke="none"/>' % (x, y) for x, y in ((57, 46), (57, 64), (103, 46), (103, 64)))
                 + star(130, 30, 7, C['yellow']) + star(28, 44, 5, C['yellow']))
A['fortress'] = svg('<path d="M80 18 L118 32 L112 78 L80 104 L48 78 L42 32 Z" fill="' + C['cyan'] + '"/>'
                    '<path d="M80 18 L80 104 M42 32 L80 56 L118 32 M48 78 L80 56 L112 78" fill="none" stroke="#fff" stroke-width="2.5"/>'
                    '<path d="M80 18 L118 32 L112 78 L80 104 L48 78 L42 32 Z" fill="none"/>'
                    '<path d="M64 14 l6 -10 l10 8 l10 -8 l6 10 Z" fill="' + C['gold'] + '"/>' + star(128, 22, 5, C['yellow']) + star(34, 90, 4, C['yellow']))
A['grandstand'] = svg('<path d="M40 54 L100 26 V98 L40 70 Z" fill="' + C['gold'] + '"/><rect x="26" y="52" width="16" height="20" rx="4" fill="' + C['brown'] + '"/>'
                      '<ellipse cx="100" cy="62" rx="8" ry="36" fill="#fff"/><path d="M54 74 l-4 22 h12 l2 -18" fill="' + C['brown'] + '"/>'
                      '<path d="M116 40 q12 22 0 44 M128 30 q20 32 0 64" fill="none" stroke="' + C['pink'] + '" stroke-width="5"/>'
                      '<path d="M140 22 q26 40 0 80" fill="none" stroke="' + C['purple'] + '" stroke-width="5"/>')
A['shuffle'] = svg('<path d="M30 40 q20 -28 54 -22" fill="none" stroke="' + C['teal'] + '" stroke-width="7"/><path d="M78 10 l12 9 l-12 9" fill="none" stroke="' + C['teal'] + '" stroke-width="5"/>'
                   '<path d="M130 80 q-20 28 -54 22" fill="none" stroke="' + C['pink'] + '" stroke-width="7"/><path d="M82 110 l-12 -9 l12 -9" fill="none" stroke="' + C['pink'] + '" stroke-width="5"/>'
                   '<g transform="rotate(-12 80 62)"><rect x="54" y="36" width="52" height="52" rx="11" fill="' + C['purple'] + '"/>'
                   + ''.join('<circle cx="%d" cy="%d" r="5" fill="#fff" stroke="none"/>' % (x, y) for x, y in ((68, 50), (92, 50), (80, 62), (68, 74), (92, 74))) + '</g>'
                   + star(134, 30, 6, C['yellow']) + star(26, 92, 5, C['yellow']))
# ---------------- Phase 1 rework: new racer items and Ultimates (same ink, stroke and glow) ----------------
CHEV = lambda x, c: '<path d="M%d 34 L%d 60 L%d 86 L%d 86 L%d 60 L%d 34 Z" fill="%s"/>' % (x, x + 26, x, x + 14, x + 40, x + 14, c)
A['acceleration'] = svg(CHEV(30, C['yellow']) + CHEV(58, C['orange']) + CHEV(86, C['red']) + star(132, 28, 6, C['yellow']))
A['skill_recovery'] = svg('<path d="M112 60 a32 32 0 1 1 -10 -23" fill="none" stroke="' + C['teal'] + '" stroke-width="9"/>'
                          '<path d="M96 22 l12 16 l-18 4 Z" fill="' + C['teal'] + '"/><circle cx="80" cy="60" r="18" fill="' + C['cyan'] + '"/>'
                          '<path d="M80 50 v20 M70 60 h20" stroke="#fff" stroke-width="6"/>')
A['accel_core'] = svg('<ellipse cx="80" cy="60" rx="58" ry="20" fill="none" stroke="' + C['purple'] + '" stroke-width="4" transform="rotate(-18 80 60)"/>'
                      '<circle cx="80" cy="60" r="26" fill="' + C['gold'] + '"/><circle cx="80" cy="60" r="14" fill="' + C['yellow'] + '"/>'
                      '<path d="M72 50 l10 10 l-10 10 M82 50 l10 10 l-10 10" fill="none" stroke="' + K + '" stroke-width="4"/>'
                      '<ellipse cx="80" cy="60" rx="58" ry="20" fill="none" stroke="' + C['lilac'] + '" stroke-width="4" transform="rotate(22 80 60)"/>' + star(132, 24, 6, C['yellow']))
A['stamina_over'] = svg('<rect x="68" y="12" width="24" height="12" rx="3" fill="' + C['brown'] + '"/><path d="M70 24 h20 v8 q14 6 14 22 v40 q0 10 -10 10 h-28 q-10 0 -10 -10 v-40 q0 -16 14 -22 Z" fill="' + C['gold'] + '"/>'
                        + star(80, 68, 16, '#fff') + '<path d="M68 38 v10" ' + HI + '/>' + star(124, 30, 6, C['yellow']) + star(36, 86, 5, C['yellow']))
A['second_wind'] = svg('<path d="M24 44 h70 q16 0 16 -14 q0 -12 -12 -12 q-10 0 -12 9" fill="none" stroke="' + C['teal'] + '" stroke-width="7"/>'
                       '<path d="M24 66 h96 q16 0 16 14 q0 12 -12 12 q-10 0 -12 -9" fill="none" stroke="' + C['cyan'] + '" stroke-width="7"/>'
                       '<path d="M40 88 q-8 -8 -2 -14 q6 -4 10 2 q4 -6 10 -2 q6 6 -18 14 Z" fill="' + C['rose'] + '"/>')
A['guardian_sig'] = svg('<path d="M80 22 L110 32 Q110 78 80 98 Q50 78 50 32 Z" fill="' + C['green'] + '"/>'
                        '<path d="M66 58 l10 10 l18 -20" fill="none" stroke="#fff" stroke-width="7"/>'
                        '<path d="M122 36 q12 24 0 48 M132 26 q20 34 0 68 M38 36 q-12 24 0 48 M28 26 q-20 34 0 68" fill="none" stroke="' + C['teal'] + '" stroke-width="4"/>')
# fallback for host-made cards: clearly a generic card symbol, not a fake picture
A['default'] = svg('<rect x="48" y="16" width="64" height="88" rx="8" fill="#fff"/><path d="M60 36 h40 M60 50 h40 M60 64 h28" stroke="' + C['grey'] + '" stroke-width="5"/>'
                   + star(98, 86, 9, C['gold']))

ANIME_OWNED = {'m1', 'k2', 'w1', 'w2', 'speed_boost', 'guardian_charm', 'banana_peel'}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    import xml.dom.minidom
    for k, v in A.items():
        if k in ANIME_OWNED:
            continue
        xml.dom.minidom.parseString(v)  # fail loudly on malformed SVG
        open(os.path.join(OUT, k + '.svg'), 'w').write(v)
    print('wrote', len(A), 'images to', os.path.normpath(OUT))
