#!/usr/bin/env python3
"""Generate PRIORITY DERBY card art (flat, soft outline, one or two objects per image).

Run: python3 tools/gen_art.py   -> writes public/art.json (served as /art/<name>.svg)
Style contract: viewBox 160x120 (4:3), transparent background, ink #3a2a35 outline 2.6px (same ink as the
anime character art), soft white glow behind the object, one soft ground shadow, no text or numbers inside.
m1, k2, w1, w2, speed_boost, guardian_charm and banana_peel are drawn by tools/gen_anime.py instead.
"""
import json, os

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
# ---------------- Scenario-bank card art (ic_<icon>): one illustrated picture per card kind, same ink and glow ----------------
W = '#fff'
def f(c): return C[c] if c in C else c
IC = {
 'doc': '<path d="M50 14 h44 l20 20 v72 h-64 Z" fill="#fff"/><path d="M94 14 v20 h20" fill="' + C['grey'] + '"/><path d="M60 50 h42 M60 64 h42 M60 78 h28" stroke="' + C['grey'] + '" stroke-width="5"/>'
        '<g transform="rotate(35 112 84)"><rect x="106" y="56" width="12" height="44" rx="3" fill="' + C['pink'] + '"/><path d="M106 100 l6 12 l6 -12 Z" fill="' + C['sand'] + '"/></g>',
 'star': star(80, 60, 40, C['gold']) + star(80, 60, 20, C['yellow']) + star(130, 26, 7, C['yellow']) + star(30, 86, 6, C['yellow']) + '<path d="M66 44 l6 -8" ' + HI + '/>',
 'camera': '<rect x="66" y="26" width="26" height="12" rx="3" fill="' + C['grey'] + '"/><rect x="34" y="34" width="92" height="62" rx="10" fill="' + C['blue'] + '"/>'
        '<circle cx="80" cy="65" r="22" fill="#fff"/><circle cx="80" cy="65" r="12" fill="' + K + '"/><circle cx="76" cy="61" r="4" fill="#fff" stroke="none"/><rect x="108" y="42" width="10" height="7" rx="2" fill="' + C['yellow'] + '"/>',
 'truck': '<rect x="22" y="38" width="72" height="50" rx="5" fill="' + C['orange'] + '"/><path d="M94 52 h24 l18 20 v16 h-42 Z" fill="' + C['yellow'] + '"/><path d="M100 58 h16 l10 12 h-26 Z" fill="' + C['cyan'] + '"/>'
        '<circle cx="46" cy="92" r="11" fill="' + K + '"/><circle cx="46" cy="92" r="4" fill="#fff"/><circle cx="114" cy="92" r="11" fill="' + K + '"/><circle cx="114" cy="92" r="4" fill="#fff"/><path d="M34 54 h46" ' + HI + '/>',
 'phone': '<rect x="56" y="12" width="48" height="96" rx="10" fill="' + K + '"/><rect x="62" y="22" width="36" height="72" rx="3" fill="#fff" stroke="none"/>'
        + ''.join('<rect x="%d" y="%d" width="13" height="13" rx="3" fill="%s"/>' % (66 + 16 * (k % 2), 28 + 16 * (k // 2), [C['pink'], C['cyan'], C['gold'], C['green'], C['purple'], C['orange']][k]) for k in range(6)) + '<circle cx="80" cy="101" r="3" fill="#fff" stroke="none"/>',
 'light': '<path d="M80 16 q30 0 30 30 q0 16 -14 28 v12 h-32 v-12 q-14 -12 -14 -28 q0 -30 30 -30 Z" fill="' + C['yellow'] + '"/><rect x="64" y="86" width="32" height="16" rx="4" fill="' + C['grey'] + '"/>'
        '<path d="M72 106 h16" stroke-width="5"/><path d="M70 40 q0 -10 10 -12" ' + HI + '/><path d="M36 40 l-12 -6 M124 40 l12 -6 M40 66 h-14 M120 66 h14 M80 6 v-2" fill="none" stroke="' + C['gold'] + '" stroke-width="4"/>',
 'gear': ''.join('<rect x="73" y="16" width="14" height="18" rx="3" fill="' + C['grey'] + '" transform="rotate(%d 80 60)"/>' % a for a in range(0, 360, 45)) + '<circle cx="80" cy="60" r="30" fill="' + C['grey'] + '"/><circle cx="80" cy="60" r="12" fill="#fff"/>'
        + ''.join('<rect x="119" y="72" width="8" height="10" rx="2" fill="' + C['teal'] + '" transform="rotate(%d 123 92)"/>' % a for a in range(0, 360, 60)) + '<circle cx="123" cy="92" r="14" fill="' + C['teal'] + '"/><circle cx="123" cy="92" r="5" fill="#fff"/>',
 'users': person('happy', C['brown'], C['teal']).replace('cx="66"', 'cx="56"') + '<g transform="translate(46 6)">' + person('happy', C['gold'], C['pink']) + '</g>',
 'music': '<ellipse cx="52" cy="88" rx="13" ry="10" fill="' + C['green'] + '"/><path d="M64 86 V30 l50 -12 v58" fill="none" stroke-width="5"/><ellipse cx="102" cy="78" rx="13" ry="10" fill="' + C['green'] + '"/>'
        '<path d="M64 42 l50 -12" fill="none" stroke-width="9"/>' + star(132, 30, 6, C['yellow']) + star(30, 40, 5, C['pink']),
 'megaphone': '<path d="M40 52 L100 24 V98 L40 70 Z" fill="' + C['pink'] + '"/><rect x="26" y="50" width="16" height="22" rx="4" fill="' + C['purple'] + '"/><ellipse cx="100" cy="61" rx="8" ry="37" fill="#fff"/>'
        '<path d="M54 72 l-4 24 h12 l2 -20" fill="' + C['purple'] + '"/><path d="M118 44 q10 17 0 34 M130 34 q18 27 0 54" fill="none" stroke="' + C['orange'] + '" stroke-width="5"/>',
 'cup': '<ellipse cx="78" cy="102" rx="44" ry="8" fill="' + C['grey'] + '"/><path d="M44 46 h68 v26 q0 26 -34 26 q-34 0 -34 -26 Z" fill="#fff"/><path d="M112 54 q20 0 18 14 q-2 12 -20 10" fill="none" stroke-width="6"/>'
        '<ellipse cx="78" cy="46" rx="34" ry="7" fill="' + C['brown'] + '"/><path d="M70 46 q4 -4 8 0 q4 4 8 0" fill="none" stroke="#fff" stroke-width="2"/>'
        '<path d="M62 32 q-6 -8 0 -16 M78 30 q-6 -8 0 -18 M94 32 q-6 -8 0 -16" fill="none" stroke="' + C['grey'] + '" stroke-width="4"/>',
 'map': '<path d="M28 30 L58 22 L100 30 L132 22 V94 L100 102 L58 94 L28 102 Z" fill="' + C['mint'] + '"/><path d="M58 22 V94 M100 30 V102" fill="none"/>'
        '<path d="M34 80 Q60 60 80 72 T126 50" fill="none" stroke="#fff" stroke-width="7"/><path d="M98 66 q-16 -18 -16 -28 a16 16 0 0 1 32 0 q0 10 -16 28 Z" fill="' + C['red'] + '"/><circle cx="98" cy="38" r="6" fill="#fff"/>',
 'lock': '<path d="M58 52 v-14 q0 -22 22 -22 q22 0 22 22 v14" fill="none" stroke="' + C['grey'] + '" stroke-width="10"/><path d="M58 52 v-14 q0 -22 22 -22 q22 0 22 22 v14" fill="none" stroke="' + K + '" stroke-width="2.6"/>'
        '<rect x="44" y="50" width="72" height="56" rx="10" fill="' + C['gold'] + '"/><circle cx="80" cy="72" r="8" fill="' + K + '"/><path d="M80 76 v14" stroke-width="6"/><path d="M54 60 v18" ' + HI + '/>',
 'home': '<path d="M30 60 L80 20 L130 60" fill="' + C['red'] + '"/><rect x="40" y="58" width="80" height="48" fill="#fff"/><path d="M30 60 L80 20 L130 60 Z" fill="' + C['red'] + '"/>'
        '<rect x="70" y="76" width="20" height="30" fill="' + C['brown'] + '"/><rect x="48" y="68" width="16" height="16" fill="' + C['cyan'] + '"/><rect x="96" y="68" width="16" height="16" fill="' + C['cyan'] + '"/>',
 'db': ''.join('<ellipse cx="80" cy="%d" rx="40" ry="11" fill="%s"/><path d="M40 %d v20 q0 11 40 11 q40 0 40 -11 v-20" fill="%s"/><ellipse cx="80" cy="%d" rx="40" ry="11" fill="%s"/>' % (y + 20, C['teal'], y, C['teal'], y, C['cyan']) for y in (76, 52, 28))
        + '<circle cx="54" cy="94" r="3" fill="#fff" stroke="none"/><circle cx="54" cy="70" r="3" fill="#fff" stroke="none"/><circle cx="54" cy="46" r="3" fill="#fff" stroke="none"/>',
 'card': '<g transform="rotate(-8 80 60)"><rect x="28" y="30" width="104" height="66" rx="10" fill="' + C['purple'] + '"/><rect x="28" y="44" width="104" height="12" fill="' + K + '"/>'
        '<rect x="40" y="64" width="20" height="16" rx="3" fill="' + C['gold'] + '"/><path d="M70 74 h44 M70 84 h28" stroke="#fff" stroke-width="5"/></g>' + star(136, 24, 6, C['yellow']),
 'box': '<path d="M30 44 L80 26 L130 44 V92 L80 110 L30 92 Z" fill="' + C['sand'] + '"/><path d="M30 44 L80 62 L130 44 M80 62 V110" fill="none"/><path d="M55 35 L105 53 V68" fill="none" stroke="' + C['brown'] + '" stroke-width="6"/>'
        '<path d="M55 35 L105 53" fill="none"/>',
 'bolt': '<path d="M88 10 L46 68 H76 L66 110 L116 46 H86 L100 10 Z" fill="' + C['yellow'] + '"/><path d="M84 22 L66 48" ' + HI + '/>' + star(36, 30, 6, C['gold']) + star(126, 90, 6, C['gold']),
 'plug': '<path d="M80 86 q0 26 30 26 h30" fill="none" stroke="' + K + '" stroke-width="5"/><rect x="58" y="14" width="8" height="24" rx="3" fill="' + C['grey'] + '"/><rect x="94" y="14" width="8" height="24" rx="3" fill="' + C['grey'] + '"/>'
        '<path d="M46 36 h68 v18 q0 32 -34 32 q-34 0 -34 -32 Z" fill="' + C['orange'] + '"/><path d="M60 46 v12" ' + HI + '/>',
 'chat': '<path d="M24 24 h76 q10 0 10 10 v34 q0 10 -10 10 h-46 l-16 14 v-14 h-14 q-10 0 -10 -10 v-34 q0 -10 10 -10 Z" fill="' + C['cyan'] + '"/>'
        '<path d="M72 58 h56 q8 0 8 8 v24 q0 8 -8 8 h-8 v12 l-14 -12 h-34 q-8 0 -8 -8 v-24 q0 -8 8 -8 Z" fill="' + C['rose'] + '"/>' + ''.join('<circle cx="%d" cy="78" r="4" fill="#fff" stroke="none"/>' % x for x in (88, 102, 116)),
 'calendar': '<rect x="30" y="22" width="100" height="84" rx="10" fill="#fff"/><path d="M30 32 q0 -10 10 -10 h80 q10 0 10 10 v14 h-100 Z" fill="' + C['red'] + '"/><path d="M54 14 v16 M106 14 v16" stroke-width="5"/>'
        + ''.join('<rect x="%d" y="%d" width="14" height="12" rx="2" fill="%s" stroke="none"/>' % (42 + 22 * (k % 4), 56 + 20 * (k // 4), C['grey']) for k in range(8)) + '<path d="M88 74 l8 8 l18 -18" fill="none" stroke="' + C['green'] + '" stroke-width="6"/>',
 'bell': '<path d="M80 18 q-30 0 -30 36 v20 l-10 14 h80 l-10 -14 v-20 q0 -36 -30 -36 Z" fill="' + C['gold'] + '"/><circle cx="80" cy="96" r="9" fill="' + C['brown'] + '"/><circle cx="80" cy="16" r="5" fill="' + C['gold'] + '"/>'
        '<path d="M62 40 q4 -10 12 -12" ' + HI + '/><path d="M28 40 q-8 14 0 28 M132 40 q8 14 0 28" fill="none" stroke="' + C['pink'] + '" stroke-width="4"/>',
 'wrench': '<path d="M50 104 l42 -42 a20 20 0 0 1 22 -30 l-12 12 l4 10 l10 4 l12 -12 a20 20 0 0 1 -30 22 l-42 42 a8 8 0 0 1 -6 -6 Z" fill="' + C['grey'] + '"/>'
        '<circle cx="46" cy="44" r="16" fill="' + C['gold'] + '"/><circle cx="46" cy="44" r="6" fill="#fff"/>',
 'wifi': '<rect x="40" y="76" width="80" height="26" rx="8" fill="' + C['purple'] + '"/><circle cx="56" cy="89" r="4" fill="' + C['green'] + '" stroke="none"/><circle cx="70" cy="89" r="4" fill="' + C['green'] + '" stroke="none"/>'
        '<path d="M100 76 v-16" stroke-width="5"/><path d="M50 46 q30 -30 60 0 M60 56 q20 -18 40 0 M70 66 q10 -8 20 0" fill="none" stroke="' + C['teal'] + '" stroke-width="6"/>',
 'ticket': '<g transform="rotate(-10 80 60)"><path d="M24 36 h112 v16 a8 8 0 0 0 0 16 v16 h-112 v-16 a8 8 0 0 0 0 -16 Z" fill="' + C['pink'] + '"/><path d="M104 36 v48" stroke="#fff" stroke-width="3" stroke-dasharray="4 5"/>'
        + star(64, 60, 12, C['yellow']) + '</g>',
 'shield': '<path d="M80 12 L120 24 Q120 80 80 104 Q40 80 40 24 Z" fill="' + C['blue'] + '"/><path d="M62 58 l12 12 l24 -26" fill="none" stroke="#fff" stroke-width="8"/><path d="M52 32 v24" ' + HI + '/>',
 'leaf': '<path d="M80 16 q30 40 30 60 a30 30 0 0 1 -60 0 q0 -20 30 -60 Z" fill="' + C['cyan'] + '"/><path d="M66 72 q0 14 12 18" ' + HI + '/>'
        '<path d="M112 98 q-2 -26 24 -34 q4 26 -24 34 Z" fill="' + C['green'] + '"/><path d="M112 98 l14 -20" fill="none"/>',
 'heart': '<path d="M80 102 q-46 -28 -42 -56 q4 -22 24 -20 q12 2 18 14 q6 -12 18 -14 q20 -2 24 20 q4 28 -42 56 Z" fill="' + C['rose'] + '"/><path d="M56 40 q4 -8 12 -8" ' + HI + '/>' + star(128, 28, 7, C['yellow']) + star(30, 84, 5, C['yellow']),
 'clock': '<circle cx="52" cy="26" r="12" fill="' + C['red'] + '"/><circle cx="108" cy="26" r="12" fill="' + C['red'] + '"/><circle cx="80" cy="64" r="40" fill="#fff"/><circle cx="80" cy="64" r="40" fill="none" stroke="' + C['red'] + '" stroke-width="6"/>'
        '<path d="M80 64 V40 M80 64 l16 10" stroke-width="5"/><circle cx="80" cy="64" r="4" fill="' + K + '"/><path d="M56 104 l-8 8 M104 104 l8 8" stroke-width="5"/>',
 'chart': '<rect x="30" y="18" width="100" height="86" rx="8" fill="#fff"/><rect x="44" y="70" width="16" height="24" fill="' + C['cyan'] + '"/><rect x="68" y="54" width="16" height="40" fill="' + C['gold'] + '"/><rect x="92" y="38" width="16" height="56" fill="' + C['pink'] + '"/>'
        '<path d="M40 60 L64 44 L84 50 L118 26" fill="none" stroke="' + C['green'] + '" stroke-width="5"/><path d="M106 24 h12 v12" fill="none" stroke="' + C['green'] + '" stroke-width="5"/>',
 'cart': '<path d="M18 26 h18 l14 56 h66 l12 -40 h-84" fill="none" stroke-width="6"/><path d="M42 42 h86 l-12 40 h-66 Z" fill="' + C['cyan'] + '"/>'
        '<rect x="56" y="22" width="18" height="22" rx="3" fill="' + C['orange'] + '"/><rect x="78" y="28" width="22" height="16" rx="3" fill="' + C['green'] + '"/><circle cx="58" cy="98" r="9" fill="' + K + '"/><circle cx="106" cy="98" r="9" fill="' + K + '"/>',
}
for k, v in IC.items():
    A['ic_' + k] = svg(v, shadow=k not in ('users',))
# fallback for host-made cards: clearly a generic card symbol, not a fake picture
A['default'] = svg('<rect x="48" y="16" width="64" height="88" rx="8" fill="#fff"/><path d="M60 36 h40 M60 50 h40 M60 64 h28" stroke="' + C['grey'] + '" stroke-width="5"/>'
                   + star(98, 86, 9, C['gold']))


def save_art(items):  # merge into public/art.json (one file instead of one SVG per image)
    path = os.path.normpath(os.path.join(OUT, '..', 'art.json'))
    b = json.load(open(path)) if os.path.exists(path) else {}
    b.update(items)
    json.dump(b, open(path, 'w'), ensure_ascii=False, sort_keys=True, indent=0)


ANIME_OWNED = {'m1', 'k2', 'w1', 'w2', 'speed_boost', 'guardian_charm', 'banana_peel'}

if __name__ == '__main__':
    import xml.dom.minidom
    out = {}
    for k, v in A.items():
        if k in ANIME_OWNED:
            continue
        xml.dom.minidom.parseString(v)  # fail loudly on malformed SVG
        out[k] = v
    save_art(out)
    print('wrote', len(out), 'images to public/art.json')
