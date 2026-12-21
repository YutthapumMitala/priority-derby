# Anime art for PRIORITY DERBY: original horse-girl characters drawn as layered SVG.
# The character and race sprite are written as templates with colour tokens ($H0$ hair, $E1$ eye, $RB$ ribbon...)
# and two slots (<!--PAT--> uniform motif, <!--ACC--> head accessory); public/chara.js fills them from each
# player's avatar, so every look is drawn in the browser without extra files.
# Also writes the academy background and the 7 card/item pictures that replace their flat versions.
# Run: python3 tools/gen_anime.py   -> public/chara-art.js, public/art.json (bg-academy, m1, k2, w1, w2, ...)
# shortcut: hand-drawn vector art, not painted illustration; swap for painted art later, names stay.
import json, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')
LINE = '#3a2a35'

SKIN, SKIN_SH, SKIN_HI = '#fde7dc', '#f1c0ae', '#fff6f1'
NAVY, NAVY_SH, NAVY_HI = '#1f3a8a', '#152866', '#3456b0'
GOLD, GOLD_SH = '#f2bf3a', '#b8860b'
WHITE, WHITE_SH = '#ffffff', '#dfe4f0'
TIGHTS, TIGHTS_HI = '#26243a', '#4e4b6e'


def mirror(s):
    return '<g transform="translate(400 0) scale(-1 1)">' + s + '</g>'


def both(s):
    return s + mirror(s)


def p(d, fill='none', stroke=LINE, w=2.2, extra=''):
    return '<path d="%s" fill="%s" stroke="%s" stroke-width="%s" stroke-linejoin="round" stroke-linecap="round"%s/>' % (d, fill, stroke, w, extra)


def shade(d, fill, clip, op=1):
    return '<path d="%s" fill="%s" clip-path="url(#%s)" opacity="%s"/>' % (d, fill, clip, op)


def defs(L, k):
    h, e = L['hair'], L['eye']
    return ('<defs>'
            '<linearGradient id="hg%s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset=".55" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (k, h[2], h[0], h[1]) +
            '<linearGradient id="eg%s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset=".55" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (k, e[0], e[1], e[2]) +
            '<linearGradient id="sk%s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (k, SKIN_HI, SKIN) +
            '<linearGradient id="nv%s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="%s"/><stop offset=".6" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (k, '$J2$', '$J0$', '$J1$') +
            '<clipPath id="face%s"><path d="%s"/></clipPath>' % (k, FACE) +
            '<clipPath id="eye%s"><path d="%s"/></clipPath>' % (k, EYE) +
            '<clipPath id="torso%s"><path d="%s"/></clipPath>' % (k, TORSO) +
            '<clipPath id="skirt%s"><path d="%s"/></clipPath>' % (k, SKIRT) +
            '</defs>')


EYE = 'M140 186 Q164 168 192 179 L192 206 Q186 218 168 222 Q150 220 144 206 Z'
FACE = 'M128 148 C126 200 150 236 200 258 C250 236 274 200 272 148 C268 96 236 78 200 78 C164 78 132 96 128 148 Z'
TORSO = 'M150 290 Q122 296 114 320 L118 472 Q160 488 200 488 Q240 488 282 472 L286 320 Q278 296 250 290 L216 284 L200 300 L184 284 Z'
SKIRT = 'M128 470 L272 470 L298 602 Q200 622 102 602 Z'


def back_hair(L, k):
    g = 'url(#hg%s)' % k
    if L['style'] == 'long':
        return p('M122 118 C90 220 84 400 102 546 Q128 524 150 550 Q166 514 200 524 Q234 514 250 550 Q272 524 298 546 C316 400 310 220 278 118 Z', g)
    if L['style'] == 'twin':  # two long side tails tied with ribbons
        t = p('M134 112 C96 150 80 300 98 440 Q114 410 132 428 C122 330 130 210 152 130 Z', g) + p('M120 170 C108 250 106 330 112 400', 'none', L['hair'][1], 2)
        return (both(t) + p('M124 120 C108 180 112 236 132 262 L268 262 C288 236 292 180 276 120 Z', g) +
                both('<circle cx="138" cy="118" r="9" fill="%s" stroke="%s" stroke-width="2"/>' % (L['ribbon'], LINE)))
    if L['style'] == 'bob':
        return p('M122 118 C102 180 104 246 126 276 Q160 266 200 274 Q240 266 274 276 C296 246 298 180 278 118 Z', g)
    # ponytail: short nape + a long tail swinging to the viewer's right
    return (p('M260 84 C336 100 352 236 318 360 C306 300 300 230 276 170 Z', g) +
            p('M290 150 C304 210 308 280 312 330', 'none', L['hair'][1], 2) +
            p('M124 120 C108 180 112 236 132 262 L268 262 C288 236 292 180 276 120 Z', g) +
            '<circle cx="268" cy="92" r="10" fill="%s" stroke="%s" stroke-width="2"/>' % (L['ribbon'], LINE))


def ears(L, k):
    e = p('M150 104 C128 86 116 58 124 30 C146 44 170 66 180 90 Z', 'url(#hg%s)' % k)
    e += p('M150 94 C136 80 130 62 132 44 C148 56 162 70 170 86 Z', L['inner'], 'none')
    e += p('M140 68 C148 76 156 82 164 88', 'none', L['hair'][1], 1.6)
    return both(e)


def tail(L, k):
    return (p('M246 468 C326 466 352 566 322 672 C314 700 300 712 306 736 C268 692 304 604 262 522 Z', 'url(#hg%s)' % k) +
            p('M276 500 C316 540 326 610 312 680', 'none', L['hair'][2], 2.4, ' opacity=".8"') +
            p('M262 512 C300 560 304 620 296 690', 'none', L['hair'][1], 1.6))


def face(L, k):
    s = p(FACE, 'url(#sk%s)' % k)
    s += shade('M110 132 Q200 176 290 132 L290 70 L110 70 Z', SKIN_SH, 'face' + k)  # bangs cast shadow
    s += shade('M118 160 Q130 230 200 262 L110 262 Z', SKIN_SH, 'face' + k, .55)     # cheek on the shadow side
    ck = 'url(#eye%s)' % k
    eye = (p(EYE, WHITE, 'none') +
           '<g clip-path="%s">' % ck +
           '<ellipse cx="168" cy="199" rx="16" ry="22" fill="url(#eg%s)"/>' % k +
           p('M152 186 Q168 174 184 186 L184 194 Q168 186 152 194 Z', L['eye'][0], 'none', 0, ' opacity=".55"') +
           '<ellipse cx="168" cy="201" rx="7" ry="10.5" fill="%s"/>' % L['eye'][0] +
           '<ellipse cx="168" cy="199" rx="16" ry="22" fill="none" stroke="%s" stroke-width="1.5"/>' % L['eye'][0] +
           p('M150 212 Q168 224 186 212', 'none', '#fff', 2, ' opacity=".5"') +
           '<circle cx="160" cy="190" r="6" fill="#fff"/><circle cx="176" cy="210" r="2.6" fill="#fff"/></g>' +
           p('M138 190 Q166 168 196 180 L195 184 Q166 175 141 193 Z', LINE, LINE, 1) +
           p('M137 188 L128 182', 'none', LINE, 2.4) +
           p('M176 219 Q186 218 191 211', 'none', '#8a5560', 1.5) +
           p('M146 150 Q164 142 185 148', 'none', L['hair'][1], 2.2))
    s += both(eye)
    s += both('<ellipse cx="154" cy="224" rx="13" ry="5" fill="#f79aa6" opacity=".45"/>' + p('M146 222 l4 4 M152 221 l4 4', 'none', '#e47a8a', 1.2))
    s += p('M198 222 L201 227', 'none', '#c98c7c', 1.6)
    s += p('M190 239 Q200 249 210 239 Q200 243 190 239 Z', '#c4506a', LINE, 1.4)
    return s


def front_hair(L, k):
    g = 'url(#hg%s)' % k
    side = p('M134 118 C116 170 114 236 122 310 C130 286 138 252 142 228 C144 188 142 150 140 124 Z', g)
    s = both(side)
    tips = [(138, 152), (148, 178), (160, 142), (172, 174), (184, 134), (198, 170), (212, 134), (227, 172), (239, 140), (254, 176), (262, 150)]
    d = 'M122 174 C114 100 152 50 200 50 C248 50 286 100 278 174'
    pts = list(reversed(tips))
    x0, y0 = 278, 174
    for x, y in pts:
        d += ' Q%d %d %d %d' % ((x0 + x) / 2 + (4 if y > y0 else -4), (y0 + y) / 2 + (6 if y > y0 else -6), x, y)
        x0, y0 = x, y
    d += ' Q128 164 122 174 Z'
    s += p(d, g)
    s += p('M150 96 Q200 76 250 96 Q248 105 240 103 Q200 90 160 105 Q152 105 150 96 Z', L['hair'][2], 'none', 0, ' opacity=".75"')
    s += p('M176 62 C170 90 172 112 178 126 M226 64 C232 92 230 112 222 128 M150 84 C142 104 140 124 146 146', 'none', L['hair'][1], 1.6)
    if L['blaze']:
        s += p('M193 52 L184 128 L198 160 L212 130 L207 52 Z', '#ffffff', LINE, 1.8)
    # academy hair ribbon on the viewer's right
    s += (p('M262 84 L246 66 L244 98 Z', L['ribbon']) + p('M262 84 L282 70 L284 102 Z', L['ribbon']) +
          '<circle cx="263" cy="85" r="5.5" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE))
    return s


NECK_SKIN = p('M184 232 L184 292 Q200 302 216 292 L216 232 Z', SKIN) + p('M184 236 Q200 262 216 236 L216 268 Q200 276 184 268 Z', SKIN_SH, 'none')
HANDS = both(p('M111 516 Q108 540 121 552 Q136 556 140 538 L140 516 Z', SKIN))
# Modular outfit (Part H). Every piece is drawn on the same body outline (TORSO, waist y=470, legs x 146-199 mirrored),
# so pieces line up at the same anchor whatever is combined. Colour tokens: $J0-2$ jacket, $S0$/$S1$ inner shirt,
# $K0$/$K1$ lower, $RB$ ribbon/tie, $AC$ accessory, $T0$/$T1$ stockings, $SH$ shoes.
def jacket_body():
    return p(TORSO, 'url(#nvc)') + shade('M238 284 L300 284 L300 500 L234 500 Q258 400 238 284 Z', '$J1$', 'torsoc', .55)
SHIRT_V = p('M182 286 L200 382 L218 286 Q200 298 182 286 Z', '$S0$') + both(p('M184 284 L175 302 L197 300 Z', '$S0$', LINE, 1.6))
LAPEL = p('M182 286 L160 300 L176 350 L200 382 Z', '$J1$') + mirror(p('M182 286 L160 300 L176 350 L200 382 Z', '$J1$'))
BUTTONS = lambda c: both('<circle cx="184" cy="408" r="5" fill="%s" stroke="%s" stroke-width="1.6"/><circle cx="184" cy="442" r="5" fill="%s" stroke="%s" stroke-width="1.6"/>' % (c, LINE, c, LINE))
HEM = p('M118 472 Q160 488 200 488 Q240 488 282 472', 'none', GOLD, 3.5)
UPPER = [
    # 0 Classic Academy Blazer
    jacket_body() + SHIRT_V + LAPEL + both(p('M182 286 L200 382', 'none', GOLD, 3)) + p('M200 382 L200 488', 'none', LINE, 1.8) + HEM + BUTTONS(GOLD) +
    both(p('M122 306 Q140 292 162 296 L160 308 Q140 306 128 318 Z', GOLD, LINE, 1.6)) +
    p('M230 336 L252 336 L252 352 Q241 364 230 352 Z', GOLD, LINE, 1.6) + p('M236 352 L236 344 Q241 338 246 344 L246 352', 'none', '$J0$', 2),
    # 1 Royal Racing Jacket: high collar, gold frogging, epaulettes
    jacket_body() + p('M182 284 L182 304 Q200 314 218 304 L218 284 Q200 294 182 284 Z', '$J1$') + p('M200 300 L200 488', 'none', GOLD, 3) +
    ''.join(both(p('M168 %d L198 %d' % (y, y), 'none', GOLD, 4) + '<circle cx="168" cy="%d" r="3.5" fill="%s" stroke="%s" stroke-width="1.2"/>' % (y, GOLD, LINE)) for y in (340, 370, 400, 430)) +
    both(p('M118 304 Q142 288 166 294 L166 312 Q142 308 124 322 Z', GOLD, LINE, 1.6) + p('M124 322 l-3 10 M132 316 l-2 10 M140 312 l-1 10 M148 310 l0 10', 'none', GOLD, 2)) + HEM,
    # 2 Varsity Jacket: contrast placket, ribbed hem, letter patch
    jacket_body() + SHIRT_V + p('M184 290 L200 300 L216 290 L216 488 L184 488 Z', '$S1$') + BUTTONS('#ffffff') +
    p('M118 462 Q160 478 200 478 Q240 478 282 462 L282 476 Q240 492 200 492 Q160 492 118 476 Z', '$S1$') +
    p('M232 340 h26 v30 h-26 Z', '$S0$', LINE, 1.6) + '<text x="245" y="364" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="22" fill="$J0$">P</text>',
    # 3 Sporty Zip-up: stand collar, zipper, side stripes
    jacket_body() + p('M180 282 L180 300 Q200 310 220 300 L220 282 Q200 294 180 282 Z', '$J0$') + p('M200 300 L200 488', 'none', '#d9dde6', 4) + p('M200 300 L200 488', 'none', LINE, 1.2) +
    '<rect x="196" y="300" width="8" height="12" rx="2" fill="#d9dde6" stroke="%s" stroke-width="1.4"/>' % LINE + both(p('M126 330 L130 470', 'none', '$S0$', 6)),
    # 4 Formal Vest over a long-sleeved shirt
    p(TORSO, '$S0$') + p('M150 296 L184 290 L200 340 L216 290 L250 296 L278 470 Q240 486 200 486 Q160 486 122 470 Z', 'url(#nvc)') +
    BUTTONS(GOLD) + p('M200 340 L200 486', 'none', LINE, 1.8) + p('M150 410 h28 M222 410 h28', 'none', '$J1$', 3),
    # 5 Casual Hoodie: hood behind the neck, kangaroo pocket, drawstrings
    p('M150 286 Q200 252 250 286 Q236 300 200 304 Q164 300 150 286 Z', '$J1$') + jacket_body() + p('M150 420 Q200 410 250 420 L256 470 L144 470 Z', '$J1$') +
    p('M188 300 L184 350 M212 300 L216 350', 'none', '#ffffff', 3) + '<circle cx="184" cy="352" r="3" fill="#fff" stroke="%s"/><circle cx="216" cy="352" r="3" fill="#fff" stroke="%s"/>' % (LINE, LINE)]
SLEEVE_PATH = 'M118 318 Q98 332 97 384 L100 472 Q103 500 110 512 L138 512 Q134 470 136 430 L134 344 Z'
def sleeve(fill, cuff, cuff_line=GOLD):
    return both(p(SLEEVE_PATH, fill) + p('M124 340 Q112 400 116 500', 'none', '#ffffff', 2.5, ' opacity=".35"') +
                p('M109 498 L139 498 L140 516 L109 516 Z', cuff) + p('M109 498 L139 498', 'none', cuff_line, 3))
SLEEVES = [sleeve('url(#nvc)', '$S0$'), sleeve('url(#nvc)', GOLD, LINE), sleeve('$S1$', '$J0$', '$J1$'), sleeve('url(#nvc)', '$J1$', '$S0$'), sleeve('$S0$', '$S0$', '$S1$'), sleeve('url(#nvc)', '$J1$', '$J1$')]
LEG_L = 'M120 470 L200 470 L199 604 C199 700 194 760 190 800 C192 842 188 882 186 912 L150 912 C146 860 146 806 148 772 C144 724 140 660 140 604 Z'
LOWER = [
    # 0 Pleated Skirt
    p(SKIRT, '$K0$') + ''.join(p('M%d 474 L%d 606' % (a, b), 'none', '$K1$', 2) for a, b in ((152, 136), (176, 168), (200, 200), (224, 232), (248, 264))) + p('M106 592 Q200 612 294 592', 'none', GOLD, 4),
    # 1 Short Racing Skirt with a side slit and gold band
    p('M128 470 L272 470 L290 556 Q200 572 110 556 Z', '$K0$') + p('M110 546 Q200 562 290 546', 'none', GOLD, 4) + p('M262 470 L276 556', 'none', '$K1$', 3),
    # 2 Sport Shorts
    both(p('M124 470 L200 470 L200 528 L194 574 L120 566 Z', '$K0$') + p('M120 552 L196 560', 'none', '#ffffff', 4)),
    # 3 Long Pants
    both(p(LEG_L, '$K0$') + p('M170 620 L168 900', 'none', '$K1$', 2)),
    # 4 Racing Trousers with a gold side stripe
    both(p(LEG_L, '$K0$') + p('M146 610 L150 904', 'none', GOLD, 5) + p('M150 896 L188 896 L186 912 L150 912 Z', '$K1$'))]
NECK = [p('M200 300 L176 288 L178 316 Z', '$RB$') + p('M200 300 L224 288 L222 316 Z', '$RB$') + p('M196 304 L186 340 L198 334 Z M204 304 L214 340 L202 334 Z', '$RB$') +
        '<rect x="194" y="294" width="12" height="13" rx="3" fill="$RB$" stroke="%s" stroke-width="1.8"/>' % LINE,
        p('M192 292 L208 292 L204 306 L196 306 Z', '$RB$') + p('M196 306 L204 306 L210 380 L200 394 L190 380 Z', '$RB$') + p('M193 330 L207 322', 'none', '$S0$', 2.4),
        '']
GLOVES = ['', both(p('M110 514 Q106 540 120 554 Q138 558 142 538 L141 512 Z', '$AC$') + p('M114 520 h24', 'none', LINE, 1.4))]


def legs(L, k):
    leg = p('M154 600 C148 660 146 724 151 772 C148 806 146 840 152 882 L157 922 L183 922 C186 882 191 842 188 800 C194 760 199 700 199 604 Z', '$T0$')
    leg += p('M158 770 Q170 778 184 770', 'none', '$T1$', 1.6)
    leg += p('M170 640 Q166 760 171 900', 'none', '$T1$', 4, ' opacity=".7"')
    leg += p('M151 916 L187 916 L191 948 Q168 960 139 955 Q135 942 151 930 Z', '$SH$')
    leg += p('M140 952 Q168 963 192 949 L192 957 Q168 970 137 962 Z', '#9aa3b8')
    leg += p('M156 928 L186 926', 'none', GOLD, 3) + p('M154 938 L188 936', 'none', NAVY, 3)
    return both(leg)


TOK = dict(hair=('$H0$', '$H1$', '$H2$'), eye=('$E0$', '$E1$', '$E2$'), inner='$IN$', ribbon='$RB$', blaze=False)


def template(style):
    L, k = dict(TOK, style=style), 'c'
    body = (defs(L, k) + '<g id="tail">' + tail(L, k) + '</g><g id="hair-back">' + back_hair(L, k) + '</g>' +
            '<g id="legs">' + legs(L, k) + '</g><g id="lower"><!--LOW--></g><g id="upper">' + NECK_SKIN + '<!--UP--><!--PAT--><!--NECK--></g><g id="arms"><!--SLV-->' + HANDS + '<!--GLV--></g>' +
            '<g id="ears">' + ears(L, k) + '</g><g id="face">' + face(L, k) + '</g><g id="hair-front">' + front_hair(L, k) + '</g><!--ACC-->')
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="$VB$">%s</svg>' % body


def star_path(cx, cy, r, fill):
    import math
    pts = ' '.join('%.1f %.1f' % (cx + (r if i % 2 == 0 else r * .45) * math.sin(i * math.pi / 5), cy - (r if i % 2 == 0 else r * .45) * math.cos(i * math.pi / 5)) for i in range(10))
    return p('M' + pts + ' Z', fill, LINE, 1.8)


# head accessories, same order as the engine's avatar.acc (0..6)
ACC = ['',
       p('M142 66 L112 44 L114 86 Z', '$AC$') + p('M142 66 L172 44 L170 86 Z', '$AC$') + '<circle cx="142" cy="66" r="7" fill="%s" stroke="%s" stroke-width="1.8"/>' % (GOLD, LINE),
       star_path(146, 120, 12, GOLD),
       p('M172 62 C172 34 228 34 228 62 Z', '$AC$') + p('M200 62 L242 62 Q246 70 236 72 L200 70 Z', '$AC$') + p('M180 50 Q200 42 220 50', 'none', '#ffffff', 3, ' opacity=".6"'),
       p('M128 100 Q200 78 272 100', 'none', LINE, 7) + p('M128 100 Q200 78 272 100', 'none', '$AC$', 4) +
       '<ellipse cx="176" cy="90" rx="17" ry="11" fill="#9fe0ff" stroke="%s" stroke-width="2.4"/><ellipse cx="224" cy="90" rx="17" ry="11" fill="#9fe0ff" stroke="%s" stroke-width="2.4"/>' % (LINE, LINE) +
       p('M166 86 L174 82 M214 86 L222 82', 'none', '#ffffff', 2.5),
       ''.join('<circle cx="%d" cy="%d" r="7.5" fill="#ffb3cf" stroke="%s" stroke-width="1.6"/>' % (140 + dx, 104 + dy, LINE) for dx, dy in ((0, -9), (9, -3), (6, 8), (-6, 8), (-9, -3))) +
       '<circle cx="140" cy="104" r="4.5" fill="%s" stroke="%s" stroke-width="1.4"/>' % (GOLD, LINE),
       p('M176 62 L184 42 L192 56 L200 34 L208 56 L216 42 L224 62 Q200 56 176 62 Z', GOLD, LINE, 2) + '<circle cx="200" cy="54" r="4.5" fill="$AC$" stroke="%s" stroke-width="1.4"/>' % LINE]
# uniform motif, same order as avatar.pattern (0..3): racing accessories: none, sash, armband, star badge
PAT = ['',
       p('M226 300 L244 306 L162 478 L144 472 Z', '$AC$', LINE, 1.8),
       both(p('M99 404 L135 398 L136 416 L100 422 Z', '$AC$', LINE, 1.6)),
       star_path(160, 352, 13, '$AC$')]


# ---------- background: academy on race day ----------
def blob(cx, cy, rs, fill, sh):
    out = ''.join('<circle cx="%d" cy="%d" r="%d" fill="%s"/>' % (cx + dx, cy + dy, r, fill) for dx, dy, r in rs)
    return out + ''.join('<circle cx="%d" cy="%d" r="%d" fill="%s" opacity=".55"/>' % (cx + dx + 6, cy + dy + 10, int(r * .7), sh) for dx, dy, r in rs[:2])


def academy():
    d = ('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fc1ee"/><stop offset=".7" stop-color="#d6f1ff"/><stop offset="1" stop-color="#f4fbff"/></linearGradient>'
         '<radialGradient id="sun" cx=".82" cy=".14" r=".35"><stop offset="0" stop-color="#fffbe6" stop-opacity=".95"/><stop offset="1" stop-color="#fffbe6" stop-opacity="0"/></radialGradient>'
         '<linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#efe1c2"/></linearGradient>'
         '<linearGradient id="turf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cc77f"/><stop offset="1" stop-color="#3e9a5a"/></linearGradient></defs>')
    s = d + '<rect width="1600" height="900" fill="url(#sky)"/><rect width="1600" height="900" fill="url(#sun)"/>'
    for cx, cy, k in ((220, 140, 1), (620, 90, .8), (1180, 200, .9), (1460, 110, .7)):
        s += '<g transform="translate(%d %d) scale(%s)">' % (cx, cy, k) + blob(0, 0, [(-60, 10, 40), (0, -10, 55), (60, 12, 38), (110, 20, 28)], '#ffffff', '#cfe8f7') + '</g>'
    s += p('M0 560 Q240 470 480 520 T960 500 T1600 520 L1600 900 L0 900 Z', '#a7d9b6', 'none')
    s += p('M0 600 Q300 540 620 590 T1300 570 T1600 590 L1600 900 L0 900 Z', '#86c79b', 'none')
    # wings
    for x0 in (300, 1080):
        s += p('M%d 420 L%d 420 L%d 610 L%d 610 Z' % (x0, x0 + 220, x0 + 220, x0), 'url(#wall)', LINE, 3)
        s += p('M%d 420 L%d 380 L%d 380 L%d 420 Z' % (x0 - 14, x0 + 20, x0 + 200, x0 + 234), '#24407a', LINE, 3) + p('M%d 420 L%d 420' % (x0 - 14, x0 + 234), 'none', GOLD, 4)
        for i in range(4):
            for j in range(2):
                s += window(x0 + 24 + i * 50, 446 + j * 76, 30, 52)
    # main hall + tower
    s += p('M520 360 L1080 360 L1080 620 L520 620 Z', 'url(#wall)', LINE, 3)
    s += p('M500 360 L560 300 L1040 300 L1100 360 Z', '#24407a', LINE, 3) + p('M500 360 L1100 360', 'none', GOLD, 5)
    for i in range(6):
        if i in (2, 3):
            continue
        for j in range(2):
            s += window(548 + i * 86, 390 + j * 96, 40, 66)
    s += p('M740 130 L860 130 L860 360 L740 360 Z', 'url(#wall)', LINE, 3)
    s += p('M724 130 L800 40 L876 130 Z', '#24407a', LINE, 3) + p('M724 130 L876 130', 'none', GOLD, 5)
    s += p('M800 40 L800 8', 'none', LINE, 3) + p('M800 10 L838 20 L800 30 Z', '#de0468', LINE, 2)
    s += '<circle cx="800" cy="220" r="40" fill="#fff" stroke="%s" stroke-width="4"/><circle cx="800" cy="220" r="34" fill="none" stroke="%s" stroke-width="3"/>' % (LINE, GOLD)
    s += ''.join(p('M%d %d L%d %d' % (800 + 28 * c, 220 + 28 * r, 800 + 32 * c, 220 + 32 * r), 'none', LINE, 3) for c, r in ((0, -1), (1, 0), (0, 1), (-1, 0)))
    s += p('M800 220 L800 196 M800 220 L818 228', 'none', LINE, 4)
    s += p('M748 620 L748 520 Q800 470 852 520 L852 620 Z', '#1f3a8a', LINE, 3) + p('M800 492 L800 620', 'none', GOLD, 3)
    s += p('M736 520 Q800 456 864 520', 'none', GOLD, 5)
    for x, c in ((330, '#0f7588'), (500, '#f2bf3a'), (1100, '#de0468'), (1270, '#6a3fe0')):
        s += p('M%d 380 L%d 300' % (x, x), 'none', LINE, 3) + p('M%d 302 L%d 316 L%d 330 Z' % (x, x + 44, x), c, LINE, 2)
    # trees
    for cx in (120, 250, 1360, 1500):
        s += p('M%d 640 L%d 560' % (cx, cx), 'none', '#6b4a2b', 12)
        s += blob(cx, 520, [(-40, 10, 52), (30, -10, 60), (0, -50, 48), (50, 30, 40)], '#4caf6e', '#2f8a52')
        s += '<circle cx="%d" cy="470" r="18" fill="#8ad8a0" opacity=".8"/>' % (cx - 10)
    # rail + track
    s += '<rect y="640" width="1600" height="260" fill="url(#turf)"/>'
    s += p('M0 700 L1600 700 L1600 810 L0 810 Z', '#e4c28e', 'none') + p('M0 736 L1600 736 M0 772 L1600 772', 'none', '#f2dcb4', 3)
    s += p('M0 652 L1600 652 M0 674 L1600 674', 'none', '#ffffff', 7) + ''.join(p('M%d 640 L%d 690' % (x, x), 'none', '#ffffff', 8) for x in range(20, 1600, 120))
    for x, y in ((420, 240), (980, 160), (1240, 300), (180, 330), (660, 280)):
        s += p('M%d %d q8 -10 16 0 q-8 10 -16 0 Z' % (x, y), '#ffc1d6', '#e68aa9', 1.5)
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">%s</svg>' % s


def window(x, y, w, h):
    return (p('M%d %d L%d %d Q%d %d %d %d Z' % (x, y + h, x, y + w / 2, x + w / 2, y - w / 4, x + w, y + w / 2) + ' L%d %d Z' % (x + w, y + h), '#bfe3f5', LINE, 2.5) +
            p('M%d %d L%d %d' % (x + 7, y + h - 8, x + w - 8, y + 10), 'none', '#ffffff', 3, ' opacity=".8"'))


# ---------- cards and items: one object, glow, sparkles, soft ground shadow (160 x 120 like the rest of /art) ----------
def spark(x, y, r, c='#fff7c2'):
    return p('M%s %s Q%s %s %s %s Q%s %s %s %s Q%s %s %s %s Q%s %s %s %s Z' % (
        x, y - r, x + r * .15, y - r * .15, x + r, y, x + r * .15, y + r * .15, x, y + r, x - r * .15, y + r * .15, x - r, y, x - r * .15, y - r * .15, x, y - r), c, '#e0a800', 1.2)


def item(body, glow='#ffffff'):
    d = ('<defs><radialGradient id="glow"><stop offset="0" stop-color="%s" stop-opacity=".9"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>'
         '<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe38a"/><stop offset=".5" stop-color="#f2bf3a"/><stop offset="1" stop-color="#c7901a"/></linearGradient>'
         '<linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3456b0"/><stop offset="1" stop-color="#152866"/></linearGradient>'
         '<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d5dde8"/><stop offset="1" stop-color="#9aa8bb"/></linearGradient></defs>') % (glow, glow)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" width="160" height="120">' + d +
            '<circle cx="80" cy="58" r="56" fill="url(#glow)"/><ellipse cx="80" cy="108" rx="40" ry="6" fill="#111d20" opacity=".14"/>' + body + '</svg>')


CARDS = {
    'm1': ('id card', item(
        '<g transform="rotate(-8 80 62)">' + p('M66 16 L94 16 L90 30 L70 30 Z', '#de0468') +
        '<rect x="36" y="26" width="88" height="66" rx="9" fill="#eaf3ff" stroke="%s" stroke-width="2.5"/>' % LINE +
        p('M36 35 Q36 26 45 26 L115 26 Q124 26 124 35 L124 42 L36 42 Z', 'url(#navy)') + p('M36 42 L124 42', 'none', GOLD, 3) +
        '<rect x="44" y="50" width="30" height="34" rx="5" fill="#ffffff" stroke="%s" stroke-width="2"/>' % LINE +
        '<circle cx="59" cy="70" r="9" fill="#fde7dc" stroke="%s" stroke-width="1.8"/>' % LINE + p('M50 68 Q59 55 68 68 Q59 63 50 68 Z', '#b4552e') +
        p('M51 62 L49 52 L56 59 M67 62 L69 52 L62 59', '#b4552e') + p('M50 84 Q59 76 68 84', '#1f3a8a') +
        p('M82 56 L114 56 M82 66 L108 66 M82 76 L112 76', 'none', '#9fb2cf', 4) +
        '<circle cx="113" cy="34" r="4" fill="url(#gold)" stroke="%s" stroke-width="1.5"/>' % LINE + '</g>' +
        spark(132, 22, 9) + spark(24, 80, 6), '#dbe9ff')),
    'k2': ('wallet', item(
        '<rect x="58" y="22" width="46" height="34" rx="4" fill="#ffffff" stroke="%s" stroke-width="2" transform="rotate(10 80 40)"/>' % LINE +
        '<rect x="62" y="28" width="38" height="8" fill="#0f7588" transform="rotate(10 80 40)"/>' +
        p('M34 44 Q34 36 44 36 L116 36 Q126 36 126 46 L126 88 Q126 96 116 96 L44 96 Q34 96 34 88 Z', '#c0392b') +
        p('M40 44 L120 44', 'none', '#e86a5c', 4, ' opacity=".8"') +
        p('M96 54 L130 54 Q134 54 134 58 L134 74 Q134 78 130 78 L96 78 Q92 66 96 54 Z', '#a52a1e') +
        '<circle cx="114" cy="66" r="6" fill="url(#gold)" stroke="%s" stroke-width="1.8"/>' % LINE +
        '<circle cx="48" cy="98" r="12" fill="url(#gold)" stroke="%s" stroke-width="2"/>' % LINE + p('M44 98 L52 98 M48 93 L48 103', 'none', GOLD_SH, 2) +
        spark(132, 26, 8) + spark(26, 40, 6), '#ffe1da')),
    'w1': ('stopwatch', item(
        p('M72 14 L88 14 L86 24 L74 24 Z', 'url(#gold)') + p('M104 26 L114 18 L120 26 L110 34 Z', 'url(#silver)') +
        '<circle cx="80" cy="64" r="40" fill="url(#silver)" stroke="%s" stroke-width="2.5"/>' % LINE +
        '<circle cx="80" cy="64" r="31" fill="#ffffff" stroke="%s" stroke-width="2"/>' % LINE +
        p('M80 64 L80 33 A31 31 0 0 1 107 48 Z', '#ffd0dc', 'none') +
        ''.join(p('M%.1f %.1f L%.1f %.1f' % (80 + 26 * c, 64 + 26 * s_, 80 + 30 * c, 64 + 30 * s_), 'none', LINE, 2)
                for c, s_ in ((0, -1), (.5, -.866), (.866, -.5), (1, 0), (.866, .5), (.5, .866), (0, 1), (-.5, .866), (-.866, .5), (-1, 0), (-.866, -.5), (-.5, -.866))) +
        p('M80 64 L80 40', 'none', '#de0468', 3.5) + p('M80 64 L98 74', 'none', LINE, 3.5) + '<circle cx="80" cy="64" r="4" fill="%s"/>' % LINE +
        p('M52 40 Q60 30 72 28', 'none', '#ffffff', 4, ' opacity=".9"') + spark(130, 70, 8) + spark(28, 30, 6), '#e6f7fb')),
    'w2': ('shield', item(
        p('M80 12 L124 26 Q124 74 80 104 Q36 74 36 26 Z', 'url(#gold)') +
        p('M80 22 L114 33 Q113 70 80 93 Q47 70 46 33 Z', 'url(#navy)') +
        p('M80 30 L106 39 Q105 66 80 84 Q55 66 54 39 Z', '#ffffff', LINE, 1.8) +
        p('M68 74 L68 54 Q80 38 92 54 L92 74', 'none', 'url(#gold)', 7) + p('M68 74 L68 54 Q80 38 92 54 L92 74', 'none', LINE, 1.5) +
        p('M50 34 Q52 60 64 76', 'none', '#ffffff', 4, ' opacity=".5"') + spark(132, 24, 9) + spark(30, 88, 6), '#dbe9ff')),
}
ITEMS = {
    'speed_boost': ('horseshoe and lightning', item(
        p('M30 46 L50 46 M24 60 L48 60 M32 74 L52 74', 'none', '#f2bf3a', 4, ' opacity=".7"') +
        p('M60 98 L60 50 Q60 18 88 18 Q116 18 116 50 L116 98 L100 98 L100 52 Q100 34 88 34 Q76 34 76 52 L76 98 Z', 'url(#gold)') +
        ''.join('<circle cx="%d" cy="%d" r="3" fill="#ffffff" stroke="%s" stroke-width="1.2"/>' % (x, y, LINE) for x, y in ((68, 80), (68, 60), (108, 80), (108, 60))) +
        p('M92 40 L78 70 L90 70 L80 102 L108 62 L94 62 L104 40 Z', '#fff36b', LINE, 2.2) + spark(132, 26, 9), '#fff4cf')),
    'guardian_charm': ('protection charm', item(
        p('M70 20 Q80 6 90 20 Q80 30 70 20 Z', 'url(#gold)') + p('M76 24 L72 40 M84 24 L88 40', 'none', GOLD, 3) +
        p('M52 40 Q52 32 60 32 L100 32 Q108 32 108 40 L108 98 Q80 110 52 98 Z', '#0f9c8a') +
        p('M52 40 Q52 32 60 32 L100 32 Q108 32 108 40', 'none', '#7fe0d0', 4, ' opacity=".7"') +
        p('M62 44 L98 44', 'none', GOLD, 3) + p('M70 82 L70 64 Q80 52 90 64 L90 82', 'none', 'url(#gold)', 6) +
        spark(80, 92, 6, '#ffffff') + spark(128, 30, 8) + spark(30, 70, 6), '#d9fbf3')),
    'banana_peel': ('banana peel', item(
        p('M80 96 Q60 70 34 74 Q54 62 76 74 Q70 46 50 30 Q78 40 84 70 Q96 40 122 36 Q100 54 92 76 Q112 72 130 86 Q104 82 88 96 Z', '#ffd84a') +
        p('M78 92 Q74 72 60 64 M88 90 Q96 66 112 52', 'none', '#e0a800', 2) +
        ''.join('<ellipse cx="%d" cy="%d" rx="3" ry="2" fill="#8a5a1a"/>' % (x, y) for x, y in ((56, 40), (112, 46), (44, 76), (118, 82))) +
        p('M70 100 Q80 104 90 100', 'none', '#6b4a2b', 4) +
        p('M24 102 q8 -8 16 0 t16 0 M110 104 q8 -8 16 0 t16 0', 'none', '#7fb2ff', 2.5) + spark(132, 22, 8), '#fff4cf')),
}


# ---------- side-view race sprite (faces right). run is animated in the file; stumble and win are poses ----------
def sprite(L, num, pose):
    h = L['hair']
    hip, sh = (110, 150), (126, 96)
    def leg(cls, a, k, dark):
        f = '$T0$' if not dark else '$T1$'
        rot = '' if pose == 'run' else ' transform="rotate(%d)"' % a  # CSS transform-origin supplies the hip
        krot = '' if pose == 'run' else ' transform="rotate(%d)"' % k
        return ('<g class="%s"%s>' % (cls, rot) + p('M101 148 L123 148 L120 198 L104 198 Z', f) +
                '<g class="%sk"%s>' % (cls, krot) + p('M105 194 L119 194 L117 236 L105 236 Z', f) +
                p('M100 232 L126 232 Q134 240 128 248 L100 248 Z', WHITE if not dark else '#c9d1e0') + p('M104 240 L128 240', 'none', GOLD, 2.5) + '</g></g>')
    def arm(cls, a, e, dark):
        f = '$J0$' if not dark else '$J1$'
        rot = '' if pose == 'run' else ' transform="rotate(%d)"' % a
        erot = '' if pose == 'run' else ' transform="rotate(%d)"' % e
        return ('<g class="%s"%s>' % (cls, rot) + p('M118 92 L134 92 L132 130 L120 130 Z', f) +
                '<g class="%sk"%s>' % (cls, erot) + p('M120 126 L132 126 L131 154 L121 154 Z', f) + p('M120 152 L132 152 L132 160 L120 160 Z', WHITE) +
                '<circle cx="126" cy="166" r="7" fill="%s" stroke="%s" stroke-width="2"/></g></g>' % (SKIN, LINE))
    stance = {'run': (0, 0, 0, 0, 0, 0, 0, 0),
              # still frames of the run cycle for the projector canvas (canvas cannot play SVG animation)
              'r0': (-38, 10, 34, 15, 40, -20, -45, -20), 'r1': (-2, 70, -2, 0, -2, -20, -2, -20),
              'r2': (34, 15, -38, 10, -45, -20, 40, -20), 'r3': (-2, 0, -2, 70, -2, -20, -2, -20), 'stumble': (-50, 60, 40, 30, -100, -20, -70, 30), 'win': (6, 0, -6, 0, -95, -50, -200, 0)}
    KEYS = [stance[k] for k in ('r0', 'r1', 'r2', 'r3')]
    for i in range(8):  # odd frames sit halfway between two key stances
        a_, b_ = KEYS[i // 2], KEYS[(i // 2 + 1) % 4]
        stance['f%d' % i] = a_ if i % 2 == 0 else tuple(round((x + y) / 2) for x, y in zip(a_, b_))
    stance = stance[pose]
    la, lk, lb, lbk, aa, ae, ab, abe = stance
    import math
    ph = int(pose[1]) * math.pi / 4 if pose[0] == 'f' else 0  # phase of the 8-frame run cycle
    sway = lambda amp, off=0: round(amp * math.sin(ph + off), 1) if pose[0] == 'f' else 0
    body_rot = {'stumble': 22, 'win': -3}.get(pose, 8)
    head = ('<g transform="rotate(%s 120 48)">' % sway(9) + p('M120 60 C104 44 96 62 66 58 C88 52 92 36 118 34 Z', 'url(#hg)') + '</g>' +  # ponytail streaming back
            '<circle cx="148" cy="58" r="25" fill="%s" stroke="%s" stroke-width="2.2"/>' % (SKIN, LINE) +
            p('M122 72 C114 40 132 26 152 28 C170 28 178 40 176 52 L166 46 L162 58 L154 44 L146 56 L138 42 L132 60 Z', 'url(#hg)') +
            '<g transform="rotate(%s 136 32)">' % sway(7, 1.2) + p('M130 34 C122 18 120 4 126 -6 C136 6 144 20 146 30 Z', 'url(#hg)') + p('M132 28 C128 18 127 8 129 2 C136 12 140 20 141 26 Z', L['inner'], 'none') + '</g>')
    if pose == 'stumble':
        head += p('M156 56 L166 62 M166 56 L156 62', 'none', LINE, 2.6) + p('M158 78 Q164 74 170 78', 'none', LINE, 2)
        head += ''.join(spark(x, y, 6, '#ffe38a') for x, y in ((128, 12), (160, 6), (178, 22)))
    else:
        head += ('<ellipse cx="162" cy="60" rx="5.5" ry="8" fill="url(#eg)" stroke="%s" stroke-width="1.4"/>' % LINE +
                 '<circle cx="160" cy="57" r="2" fill="#fff"/>' + p('M154 50 Q162 46 170 52', 'none', LINE, 2.4))
        head += p('M162 74 Q168 80 172 73', '#c4506a' if pose == 'win' else 'none', LINE, 1.8)
    if L['blaze']:
        head += p('M150 28 L148 46 L156 52 L158 30 Z', '#fff', LINE, 1.4)
    torso = (p('M112 90 Q130 82 142 92 L140 150 Q122 160 100 152 L104 100 Z', '$J0$') +
             p('M112 90 Q130 82 142 92', 'none', GOLD, 3) + p('M100 146 Q122 156 140 146', 'none', GOLD, 3) +
             '<rect x="114" y="104" width="24" height="24" rx="4" fill="#fff" stroke="%s" stroke-width="2"/>' % LINE +
             '<text x="126" y="122" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="17" fill="%s">%s</text>' % (L['ribbon'], num) +
             p('M98 150 L142 150 L144 170 L98 172 Z', '$K0$'))
    tail = '<g transform="rotate(%s 100 160)">' % sway(12, 0.6) + p('M100 156 C72 150 52 168 30 162 C50 176 74 178 102 168 Z', 'url(#hg)') + '</g>'
    css = ('<style>.legA,.legB,.armA,.armB,.legAk,.legBk,.body{transform-box:view-box}'
           '.legA,.legB{transform-origin:110px 150px}.legAk,.legBk{transform-origin:112px 196px}.armA,.armB{transform-origin:126px 96px}.armAk,.armBk{transform-origin:126px 128px}'
           '.run .legA{animation:sw .5s linear infinite}.run .legB{animation:sw .5s linear infinite;animation-delay:-.25s}'
           '.run .legAk{animation:kn .5s linear infinite}.run .legBk{animation:kn .5s linear infinite;animation-delay:-.25s}'
           '.run .armA{animation:sw2 .5s linear infinite}.run .armB{animation:sw2 .5s linear infinite;animation-delay:-.25s}'
           '.run .body{animation:bob .25s cubic-bezier(.37,0,.63,1) infinite alternate}'  # sine bob: a running loop, not UI motion
           '@keyframes sw{0%,100%{transform:rotate(-38deg)}50%{transform:rotate(34deg)}}'
           '@keyframes kn{0%,100%{transform:rotate(10deg)}25%{transform:rotate(70deg)}50%{transform:rotate(15deg)}75%{transform:rotate(0deg)}}'
           '@keyframes sw2{0%,100%{transform:rotate(40deg)}50%{transform:rotate(-45deg)}}'
           '@keyframes bob{from{transform:translateY(0)}to{transform:translateY(-6px)}}'
           '@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>')
    d = ('<defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>'
         '<linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>') % (h[2], h[1], L['eye'][0], L['eye'][2])
    lean = ' transform="translate(0 %s) rotate(%d 110 200)"' % (-abs(sway(5)), body_rot)  # body rises twice per cycle, feet stay on the shadow
    inner = ('<g%s><g class="body">' % lean + tail + leg('legB', lb, lbk, True) + arm('armB', ab, abe, True) + torso + leg('legA', la, lk, False) +
             (arm('armA', aa, ae, False) + head if pose == 'win' else head + arm('armA', aa, ae, False)) + '</g></g>')  # win: raised fist sits behind the head
    extra = ''
    if pose == 'win':
        extra = spark(40, 40, 10) + spark(210, 60, 8) + spark(190, 16, 6)
    if pose in ('run', 'r0', 'r2', 'f0', 'f4'):
        extra = p('M20 120 L60 120 M10 140 L48 140 M24 160 L58 160', 'none', '#ffffff', 4, ' opacity=".8"')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -12 240 272" width="240" height="272" class="%s">' % pose + (css if pose == 'run' else '') + d +
            '<ellipse cx="116" cy="252" rx="46" ry="7" fill="#111d20" opacity=".18"/>' + extra + inner + '</svg>')


def write(name, svg):
    save_art({name[:-4]: svg})

def save_art(items):  # merge into public/art.json (one file instead of one SVG per image)
    path = os.path.normpath(os.path.join(OUT, '..', 'art.json'))
    b = json.load(open(path)) if os.path.exists(path) else {}
    b.update(items)
    json.dump(b, open(path, 'w'), ensure_ascii=False, sort_keys=True, indent=0)



if __name__ == '__main__':
    import json, xml.dom.minidom
    art = {'body': {st: template(st) for st in ('long', 'bob', 'pony', 'twin')}, 'acc': ACC, 'pat': PAT, 'up': UPPER, 'slv': SLEEVES, 'low': LOWER, 'neck': NECK, 'glv': GLOVES,
           'sprite': {ps: sprite(dict(TOK, style='pony'), '$NUM$', ps) for ps in ('run', 'r0', 'r1', 'r2', 'r3', 'stumble', 'win') + tuple('f%d' % i for i in range(8))}}
    for st, t in art['body'].items():  # every combination must still be valid SVG
        for a in ACC:
            for pt in PAT:
                xml.dom.minidom.parseString(t.replace('<!--ACC-->', a).replace('<!--PAT-->', pt).replace('<!--UP-->', UPPER[0]).replace('<!--LOW-->', LOWER[0]))
        for i, u in enumerate(UPPER):
            for lo in LOWER:
                xml.dom.minidom.parseString(t.replace('<!--UP-->', u).replace('<!--SLV-->', SLEEVES[i]).replace('<!--LOW-->', lo).replace('<!--NECK-->', NECK[1]).replace('<!--GLV-->', GLOVES[1]))
    with open(os.path.normpath(os.path.join(OUT, '..', 'chara-art.js')), 'w') as f:
        f.write('// Generated by tools/gen_anime.py. Do not edit by hand.\nwindow.PDCHAR_ART = ' + json.dumps(art, ensure_ascii=False, separators=(',', ':')) + ';\n')
    write('bg-academy.svg', academy())
    for k, (_, svg) in list(CARDS.items()) + list(ITEMS.items()):
        xml.dom.minidom.parseString(svg)
        write(k + '.svg', svg)
    print('ok')
