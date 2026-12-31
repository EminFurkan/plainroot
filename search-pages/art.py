"""The pictures for the general knowledge quiz, drawn as flat SVG. Each shows the question first; the parts in
class "r" appear with the answer and explain it."""

INK, CREAM, LIME, CORAL, SKY, SUN, PINK, WHITE = "#0B120E", "#F1EEE4", "#C8F169", "#FF7A59", "#8CC8FF", "#FFD166", "#FFB3C7", "#FFFFFF"

def bg(c): return f'<rect width="320" height="180" fill="{c}"/>'
def r(*p): return '<g class="r">' + "".join(p) + "</g>"
def t(x, y, s, size=15, fill=CREAM, anchor="middle", w=700): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">{s}</text>'
def tag(x, y, s, fill=LIME, ink=INK, size=14, pad=9):
    w = len(s) * size * .56 + pad * 2
    return f'<rect x="{x - w / 2:.1f}" y="{y - size * .95:.1f}" width="{w:.1f}" height="{size * 1.75:.1f}" rx="{size * .87:.1f}" fill="{fill}"/>' + t(x, round(y + size * .28, 1), s, size, ink)
def line(d, c, w, extra=""): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {extra}/>'
def heart(x, y, k=1, c=CREAM): return f'<path transform="translate({x} {y}) scale({k})" d="M0 5C-3-3-14-2-14 7c0 8 9 12 14 18C5 19 14 15 14 7 14-2 3-3 0 5z" fill="{c}"/>'
def stars(pts, c="rgba(255,255,255,.55)"): return "".join(f'<circle cx="{x}" cy="{y}" r="{q}" fill="{c}"/>' for x, y, q in pts)
NIGHT = [(24, 22, 1.4), (70, 40, 1), (112, 18, 1.6), (150, 160, 1.2), (206, 26, 1.1), (244, 14, 1.6), (296, 44, 1.2), (300, 150, 1.5), (40, 150, 1), (182, 8, 1), (270, 100, 1)]

def octopus():
    arms = ["M124 100C100 106 84 88 54 104", "M128 112C108 134 82 122 60 146", "M138 122C126 150 98 148 86 172", "M150 126C148 154 130 158 126 180"]
    mirror = "".join(line(a, "#E85F41", 15) for a in arms)
    return (bg("#0E3B43") + stars([(40, 40, 4), (52, 26, 2.5), (270, 30, 5), (284, 48, 3), (30, 66, 2)], "rgba(255,255,255,.16)") + f"<g>{mirror}</g>" + f'<g transform="matrix(-1 0 0 1 320 0)">{mirror}</g>'
            + f'<path d="M160 12c38 0 54 28 52 60-2 28-18 60-52 60s-50-32-52-60c-2-32 14-60 52-60z" fill="{CORAL}"/>'
            + f'<circle cx="141" cy="92" r="12" fill="{WHITE}"/><circle cx="179" cy="92" r="12" fill="{WHITE}"/><circle cx="143" cy="94" r="5.5" fill="{INK}"/><circle cx="177" cy="94" r="5.5" fill="{INK}"/>' + line("M150 113q10 8 20 0", INK, 3.2)
            + r(heart(134, 44, .82), heart(160, 28, .82), heart(186, 44, .82)))

def sunlight():
    return (bg("#0B1B3A") + stars(NIGHT) + f'<circle cx="8" cy="90" r="82" fill="{SUN}" opacity=".22"/><circle cx="8" cy="90" r="64" fill="{SUN}"/>'
            + f'<circle cx="280" cy="90" r="19" fill="#4AA3FF"/><path d="M268 80c8-6 14-3 13 3s-9 6-7 12-8 2-9-3 0-9 3-12zM286 92c6-3 11 0 12 4-2 7-7 11-12 11-3-4-4-12 0-15z" fill="#8FE388"/>'
            + line("M86 90H250", "rgba(255,255,255,.35)", 2.5, 'stroke-dasharray="1 9"')
            + r(line("M86 90H244", SUN, 4), line("M234 81l12 9-12 9", SUN, 4), tag(166, 62, "8 minutes", SUN), t(166, 122, "93 million miles", 13, "rgba(255,255,255,.8)", w=500)))

def berry():
    seeds = "".join(f'<ellipse cx="{x}" cy="{y}" rx="1.8" ry="2.8" fill="{SUN}"/>' for x, y in ((150, 92), (164, 90), (143, 106), (157, 106), (171, 104), (151, 120), (164, 119), (157, 132)))
    drupes = "".join(f'<circle cx="{x}" cy="{y}" r="9.5" fill="{c}"/><circle cx="{x-3}" cy="{y-3}" r="2.4" fill="rgba(255,255,255,.5)"/>' for x, y, c in ((248, 92, "#D7376B"), (264, 90, "#C22A5C"), (240, 106, "#C22A5C"), (256, 106, "#E24C7E"), (272, 104, "#D7376B"), (247, 120, "#E24C7E"), (263, 120, "#C22A5C"), (255, 133, "#D7376B")))
    return (bg("#2B6A4A") + '<ellipse cx="160" cy="152" rx="140" ry="12" fill="rgba(0,0,0,.18)"/>'
            + f'<path d="M36 74c-3 40 22 72 72 68 4-1 5-6 1-8-30-6-50-28-56-64-2-7-16-6-17 4z" fill="{SUN}"/><path d="M36 74c8 34 32 58 70 64l2 4c-50 4-75-28-72-68z" fill="#E9B33A"/><path d="M37 72l1-14 12-2 3 15z" fill="#6B4A1E"/>'
            + '<path d="M132 92c4-12 48-14 52 0 4 18-16 50-27 50s-29-32-25-50z" fill="#F04438"/>' + seeds + '<path d="M136 84l12 2-2-10 11 7 10-8 0 11 13-3-11 11-12 3-12-4z" fill="#5BB85B"/>'
            + drupes + '<path d="M240 82l9 1 2-9 6 8 9-6-2 10z" fill="#5BB85B"/>'
            + r(tag(82, 48, "Berry"), line("M148 50l18 18M166 50l-18 18", CREAM, 5), line("M247 50l18 18M265 50l-18 18", CREAM, 5)))

def unicorn():
    return (bg("#1D5FAE") + '<path d="M0 0l320 180M320 0L0 180" stroke="#fff" stroke-width="30" opacity=".95"/>'
            + f'<path d="M104 22h112v72c0 38-32 56-56 68-24-12-56-30-56-68z" fill="{INK}"/><path d="M112 30h96v64c0 32-26 48-48 59-22-11-48-27-48-59z" fill="{SUN}"/>'
            + f'<g class="q">{t(160, 110, "?", 64, INK)}</g>'
            + r('<path d="M127 122c-2-22 4-38 15-44l2-16 12 10c22 2 34 20 42 42 3 9-6 17-15 13-8-4-15-5-21-2-1 6 0 11 3 16l-5 7C146 143 134 134 127 122z" fill="#fff"/>',
                f'<path d="M150 70L166 26l4 47z" fill="{CORAL}"/>', line("M155 58l12 3M158 48l9 3", CREAM, 2.4),
                line("M139 77c-13 6-17 16-12 26-6 6-5 13 1 18", "#7C5CFF", 9), f'<circle cx="167" cy="92" r="3.6" fill="{INK}"/><circle cx="190" cy="116" r="2" fill="{INK}"/>'))

def letters():
    out = bg("#E9573D")
    for i, (c, s) in enumerate((("J", "New Jersey"), ("Q", ""), ("X", "Texas"), ("Z", "Arizona"))):
        x = 22 + i * 71
        out += f'<rect x="{x}" y="49" width="63" height="68" rx="12" fill="rgba(0,0,0,.25)"/><rect x="{x}" y="42" width="63" height="68" rx="12" fill="{CREAM}"/>' + t(x + 31.5, 91, c, 42, INK, w=800)
        out += r(f'<rect x="{x}" y="42" width="63" height="68" rx="12" fill="{LIME}"/>', t(x + 31.5, 91, c, 42, INK, w=800), t(x + 31.5, 140, "no state", 13)) if c == "Q" else r(t(x + 31.5, 140, s, 13 if len(s) < 10 else 12, w=600))
    return out

def war():
    sword = f'<path d="M-4-70L0-80 4-70V34H-4z" fill="{CREAM}"/><rect x="-17" y="34" width="34" height="7" rx="3" fill="{SUN}"/><rect x="-4" y="41" width="8" height="22" rx="3" fill="#7A4B2A"/><circle cy="67" r="6" fill="{SUN}"/>'
    return (bg("#3A2C66") + f'<g class="up"><g transform="translate(160 88) rotate(38)">{sword}</g><g transform="translate(160 88) rotate(-38)">{sword}</g></g>'
            + f'<g class="q">{tag(160, 150, "100 years?", CREAM)}</g>'
            + r(f'<rect y="104" width="320" height="76" fill="#2A1F4D"/>', line("M40 136H280", LIME, 8), f'<circle cx="40" cy="136" r="8" fill="{LIME}"/><circle cx="280" cy="136" r="8" fill="{LIME}"/>', t(40, 164, "1337", 14), t(280, 164, "1453", 14), tag(160, 136, "116 years", CREAM)))

def bear():
    def face(fur, ear, edge=""):
        return (f'<circle cx="112" cy="56" r="20" fill="{fur}"/><circle cx="208" cy="56" r="20" fill="{fur}"/><circle cx="112" cy="56" r="10" fill="{ear}"/><circle cx="208" cy="56" r="10" fill="{ear}"/><path d="M160 34c44 0 66 30 66 66 0 44-30 66-66 66s-66-22-66-66c0-36 22-66 66-66z" fill="{fur}"/>')
    look = lambda c: f'<circle cx="134" cy="92" r="6" fill="{c}"/><circle cx="186" cy="92" r="6" fill="{c}"/>'
    snout = f'<ellipse cx="160" cy="124" rx="28" ry="22" fill="#E7EDF2"/><path d="M148 112h24c4 0 5 5 2 8l-10 9c-2 2-6 2-8 0l-10-9c-3-3-2-8 2-8z" fill="{INK}"/>' + line("M160 130v8m0 0c-5 5-11 4-13 1m13-1c5 5 11 4 13 1", INK, 3)
    return (bg("#5BA9E0") + stars([(30, 30, 4), (64, 120, 5), (280, 40, 5), (262, 130, 4), (44, 80, 3), (296, 96, 3)], "rgba(255,255,255,.7)") + face("#FFFFFF", "#D5DEE6") + look(INK) + snout
            + r(f'<circle cx="208" cy="56" r="20" fill="#20262B"/><circle cx="208" cy="56" r="10" fill="#39424A"/><path d="M160 34c44 0 66 30 66 66 0 44-30 66-66 66z" fill="#20262B"/><circle cx="186" cy="92" r="6" fill="{CREAM}"/><path d="M160 102a28 22 0 0 1 0 44z" fill="#39424A"/><path d="M160 112h12c4 0 5 5 2 8l-10 9-4 1z" fill="#000"/>', line("M160 26v148", CREAM, 2, 'stroke-dasharray="5 6"'), tag(58, 158, "fur", CREAM), tag(262, 158, "skin")))

def cards():
    def card(x, y, a, art): return f'<g transform="translate({x} {y}) rotate({a})"><rect x="-26" y="-40" width="52" height="80" rx="6" fill="{INK}"/><rect x="-22" y="-36" width="44" height="72" rx="3" fill="{CREAM}"/>{art}</g>'
    moon = f'<path d="M-22 8c10-12 34-12 44 0v28h-44z" fill="{INK}"/><circle cy="-10" r="13" fill="#D7372B"/>'
    flower = "".join(f'<circle cx="{x}" cy="{y}" r="7" fill="#F48FB1"/>' for x, y in ((0, -18), (10, -10), (6, 1), (-6, 1), (-10, -10))) + f'<circle cy="-9" r="5" fill="{SUN}"/>' + line("M0 6v26M0 20c6-6 12-5 14-2", "#2B6A4A", 3)
    pine = '<path d="M0-28l16 20H8l12 16H-20L-8-8h-8z" fill="#2B6A4A"/><path d="M-3 8h6v22h-6z" fill="#7A4B2A"/>'
    return (bg("#A8261C") + '<g class="left">' + card(104, 98, -16, pine) + card(160, 88, 0, moon) + card(216, 98, 16, flower) + "</g>"
            + r(f'<rect width="320" height="180" fill="#A8261C"/>', '<g transform="translate(-52 4) scale(.92)">' + card(104, 98, -16, pine) + card(160, 88, 0, moon) + "</g>", line("M150 96h26M168 88l9 8-9 8", CREAM, 4),
                f'<rect x="194" y="66" width="104" height="60" rx="28" fill="{INK}"/><path d="M216 88h8v-8h9v8h8v9h-8v8h-9v-8h-8z" fill="{CREAM}"/><circle cx="264" cy="100" r="7" fill="{SUN}"/><circle cx="280" cy="88" r="7" fill="{CORAL}"/>', tag(76, 24, "1889", SUN), tag(246, 24, "1977", SUN)))

def maine():
    X, Y = lambda lo: round((lo + 90) * 3.35, 1), lambda la: round((50 - la) * 4.15, 1)
    us = [(25.1, -80.6), (25.8, -80.1), (28.4, -80.6), (30.3, -81.4), (32, -80.9), (32.8, -79.9), (33.8, -78), (35.2, -75.5), (36.9, -76), (38.9, -74.9), (40.5, -74), (41.1, -71.9), (41.7, -69.9), (42.4, -70.9), (43.6, -70.2), (44.8, -66.95)]
    ca = [(45.2, -66), (45.4, -64.4), (44.4, -65.8), (43.5, -65.6), (44.6, -63.5), (45.3, -61), (46, -59.8), (47, -60.4), (46.2, -63), (47.8, -65), (49.2, -64.6), (50.5, -66)]
    gulf = [(29, -82.8), (30, -84), (30.3, -88), (29.5, -90)]
    af = [(35.8, -5.9), (33.6, -7.6), (32.5, -9.3), (30.4, -9.6), (27.1, -13.4), (23.7, -15.9), (20.9, -17), (16, -16.5), (14.7, -17.5), (12, -16.8), (9.5, -13.7), (6.6, -11.4)]
    p = lambda a: " L".join(f"{X(lo)} {Y(la)}" for la, lo in a)
    m, a, f = (X(-66.95), Y(44.8)), (X(-9.3), Y(32.5)), (X(-80.1), Y(26.5))
    return (bg("#1B4965") + f'<path d="M{p(us)} L{p(ca)} L-10 -10 L-10 {Y(29.5)} L{p(gulf[::-1])} L{p([(26.5, -81.8)])}Z" fill="#7FB77E"/><path d="M{p(af)} L330 180 L330 {Y(35.2)} L{X(-2)} {Y(35.1)}Z" fill="#E3B04B"/>'
            + t(300, 118, "Africa", 13, INK, "end") + t(12, 36, "United", 12, INK, "start") + t(12, 51, "States", 12, INK, "start")
            + r(line(f"M{f[0]} {f[1]}L{X(-16.6)} {Y(21.5)}", "rgba(255,255,255,.55)", 2.4, 'stroke-dasharray="3 7"'), line(f"M{m[0]} {m[1]}L{a[0]} {a[1]}", LIME, 4), f'<circle cx="{m[0]}" cy="{m[1]}" r="6.5" fill="{LIME}"/><circle cx="{a[0]}" cy="{a[1]}" r="5" fill="{LIME}"/><circle cx="{f[0]}" cy="{f[1]}" r="4" fill="{CREAM}"/>', tag(176, 30, "3,150 miles"), t(m[0] - 9, m[1] - 9, "Maine", 13, INK, "end"), t(f[0] + 9, f[1] + 16, "Florida", 12, CREAM, "start", 500)))

def flamingos():
    def bird(x, y, k, c, flip=1):
        return (f'<g transform="translate({x} {y}) scale({k * flip} {k})">' + line("M6 44V104M-6 44V74l-10 8 10 8", "#D9486E", 3.6) + f'<path d="M-30 22C-30 0 6-6 26 14c10 10 20 14 30 12-14 16-34 22-54 20-18-1-32-8-32-24z" fill="{c}"/>'
                + line("M-26 18C-44 4-40-22-22-30c12-6 16-20 4-26-9-4-18 0-20 8", c, 9) + f'<path d="M-42-50c-8 2-12 10-9 18l8-8z" fill="{INK}"/><circle cx="-29" cy="-55" r="1.8" fill="{INK}"/></g>')
    return (bg("#FFD6C9") + f'<circle cx="250" cy="52" r="30" fill="{WHITE}" opacity=".7"/><rect y="146" width="320" height="34" fill="#F7A8B8"/>' + bird(96, 66, .82, "#FF8FAB") + bird(232, 74, .74, "#F7799A", -1) + bird(164, 70, .93, "#FF6B8E")
            + r(tag(160, 160, "a flamboyance", INK, PINK, 17)))

def venus():
    return (bg("#241338") + stars(NIGHT) + f'<circle cx="0" cy="66" r="46" fill="{SUN}"/><ellipse cx="0" cy="66" rx="160" ry="62" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2" stroke-dasharray="3 6"/>'
            + '<g transform="translate(160 66)"><circle r="36" fill="#E8A94B"/><path d="M-34-12c16-8 40 6 68-4M-36 4c22-6 44 10 70 0M-30 20c20-6 36 6 58 0" stroke="#F8D79A" stroke-width="6" fill="none" stroke-linecap="round"/></g>' + line("M206 44c12 14 12 30 0 44M206 88l1-12m-1 12l12-2", CREAM, 3.4)
            + r('<rect y="118" width="320" height="62" fill="#160A26"/>', f'<rect x="96" y="127" width="194" height="16" rx="8" fill="{LIME}"/><rect x="96" y="151" width="180" height="16" rx="8" fill="{SUN}"/>', t(86, 140, "One spin", 13, CREAM, "end"), t(86, 164, "One year", 13, CREAM, "end"), t(280, 140, "243 days", 12, INK, "end"), t(266, 164, "225 days", 12, INK, "end")))

def pyramids():
    def pyr(x, w, h, c, d): return f'<path d="M{x} 128l{w / 2}-{h} {w / 2} {h}z" fill="{c}"/><path d="M{x + w / 2} {128 - h}l{w / 2} {h}h-{w * .32:.0f}z" fill="{d}"/>'
    return (bg("#F6B756") + f'<circle cx="262" cy="40" r="20" fill="{CREAM}"/>' + "".join(pyr(*q) for q in ((26, 40, 62, "#C9743A", "#A9592A"), (62, 46, 78, "#D98646", "#B5642F"), (104, 38, 56, "#C9743A", "#A9592A"), (138, 48, 84, "#D98646", "#B5642F"), (182, 36, 52, "#C9743A", "#A9592A"), (212, 44, 70, "#D98646", "#B5642F"), (250, 38, 54, "#C9743A", "#A9592A"))) + '<path d="M0 126c60-8 100 6 170 0s110-4 150 0v54H0z" fill="#E59A4C"/>'
            + r('<rect y="126" width="320" height="54" fill="#5B2E14"/>', f'<rect x="78" y="134" width="200" height="15" rx="7.5" fill="{LIME}"/><rect x="78" y="156" width="126" height="15" rx="7.5" fill="{CREAM}"/>', t(70, 146, "Sudan", 13, CREAM, "end"), t(70, 168, "Egypt", 13, CREAM, "end"), t(270, 146, "over 200", 12, INK, "end"), t(196, 168, "up to 138", 12, INK, "end")))

def koala():
    ridges = "".join(line(f"M{-8 - i * 8} {34 + i * 3}C{-14 - i * 8} {-6 - i * 5} {-6 - i * 4} {-22 - i * 8} 0 {-22 - i * 8}S{14 + i * 8} {-6 - i * 5} {8 + i * 8} {34 + i * 3}", INK, 3.6) for i in range(5)) + line("M0-10v44", INK, 3.6)
    face = '<circle cx="-38" cy="-26" r="24" fill="#8E9AA3"/><circle cx="38" cy="-26" r="24" fill="#8E9AA3"/><circle cx="-38" cy="-26" r="13" fill="#F3C5CF"/><circle cx="38" cy="-26" r="13" fill="#F3C5CF"/><ellipse rx="42" ry="40" cy="4" fill="#A9B4BC"/>' + f'<ellipse rx="11" ry="17" cy="8" fill="{INK}"/><circle cx="-20" cy="-6" r="5" fill="{INK}"/><circle cx="20" cy="-6" r="5" fill="{INK}"/>' + line("M-9 31q9 6 18 0", INK, 3)
    return (bg("#BFD7C3") + f'<g class="mid"><g transform="translate(160 92)"><ellipse rx="52" ry="68" fill="{CREAM}"/>{ridges}</g></g>'
            + r(bg("#BFD7C3"), f'<g transform="translate(92 92) scale(.86)"><ellipse rx="52" ry="68" fill="{CREAM}"/>{ridges}</g>', f'<g transform="translate(226 88)">{face}</g>', tag(92, 168, "yours, or…", CREAM, INK, 13), tag(226, 158, "a koala’s?", INK, LIME, 13)))

def eiffel():
    tower = '<path d="M157 14h6l3 48c3 26 14 56 34 86h-24c-3-12-9-20-16-20s-13 8-16 20h-24c20-30 31-60 34-86z"/><rect x="148" y="60" width="24" height="5"/><rect x="138" y="96" width="44" height="6"/>'
    burst = lambda x, y, c: line("".join(f"M{x + 8 * a:.0f} {y + 8 * b:.0f}L{x + 20 * a:.0f} {y + 20 * b:.0f}" for a, b in ((1, 0), (.7, .7), (0, 1), (-.7, .7), (-1, 0), (-.7, -.7), (0, -1), (.7, -.7))), c, 3.6)
    return (bg("#F4A259") + f'<path d="M0 134c70-12 120 6 180 0s100-8 140 0v46H0z" fill="#5B8E7D"/><g fill="{INK}">{tower}</g>'
            + r(burst(66, 50, CREAM), burst(254, 44, "#E9573D"), burst(98, 22, "#E9573D"), burst(228, 92, CREAM), tag(160, 162, "World’s Fair, 1889", LIME)))

def cleopatra():
    pyr = lambda x, y, k=1: f'<path transform="translate({x} {y}) scale({k})" d="M-26 20L0-24l26 44z" fill="#E0A145"/><path transform="translate({x} {y}) scale({k})" d="M0-24l26 44H9z" fill="#B97D2B"/>'
    moon = lambda x, y, k=1: f'<g transform="translate({x} {y}) scale({k})"><circle r="23" fill="#DDE3E8"/><circle cx="-7" cy="-6" r="5" fill="#B9C3CB"/><circle cx="8" cy="4" r="6.5" fill="#B9C3CB"/><circle cx="-5" cy="11" r="3.4" fill="#B9C3CB"/></g>'
    queen = lambda x, y: f'<g transform="translate({x} {y})"><path d="M-22 26c-4-34 2-54 22-54s26 20 22 54l-11 2-2-32h-18l-2 32z" fill="{INK}"/><ellipse rx="12" ry="15" cy="-4" fill="#C98B5E"/><path d="M-14-18h28v6h-28z" fill="{SUN}"/><path d="M-3-18c0-8 6-8 6-14" stroke="{SUN}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-7-6h5M2-6h5" stroke="{INK}" stroke-width="2.6"/></g>'
    return (bg("#274690") + f'<g class="q">{pyr(66, 92, 1.3)}{queen(160, 92)}{moon(254, 90, 1.25)}</g>'
            + r(line("M34 112H176", CREAM, 5), line("M176 112H290", LIME, 5), pyr(34, 74), queen(176, 74), moon(290, 74), "".join(f'<circle cx="{x}" cy="112" r="7" fill="{CREAM}"/>' for x in (34, 176, 290)), t(105, 138, "about 2,500 years", 13, w=600), t(233, 138, "about 2,000", 13, LIME)))

def saturn():
    planet = f'<path d="M-66 10C-40 30 40 14 66-14" fill="none"/><circle r="38" fill="#F2C879"/><path d="M-37-9c24 6 48 4 74-4M-38 5c26 6 50 4 76-4M-33 19c22 4 44 2 66-4" stroke="#D9A24E" stroke-width="5.5" fill="none"/>'
    ring = lambda d: f'<path d="{d}" fill="none" stroke="{CREAM}" stroke-width="8" stroke-linecap="round"/>'
    sat = f'<g transform="rotate(-14)">{ring("M-38-6C-66-2-74 8-60 13c26 8 94 4 120-12 14-9 2-15-22-13")}{planet}{ring("M-60 13c26 8 94 4 120-12")}</g>'
    return (bg("#16213E") + stars(NIGHT) + f'<g class="float" transform="translate(160 76)">{sat}</g>'
            + r('<path d="M52 96c18-7 30 7 48 0s30 7 48 0 30 7 48 0 30 7 48 0 16 2 24 0v40H52z" fill="#4AA3FF" opacity=".88"/>', f'<path d="M36 96h248v10h-8c0 34-16 54-46 54H90c-30 0-46-20-46-54h-8z" fill="{CREAM}"/>', f'<path d="M84 160l-8 14M236 160l8 14" stroke="{CREAM}" stroke-width="8" stroke-linecap="round"/>', stars([(70, 84, 7), (84, 76, 5), (254, 82, 8), (238, 74, 5), (266, 70, 4)], "rgba(255,255,255,.9)"), t(160, 138, "lighter than water", 15, INK)))

def swabs():
    s = lambda x, y, a: f'<g transform="translate({x} {y}) rotate({a})"><rect x="-70" y="-3" width="140" height="6" fill="#8CC8FF"/><rect x="-86" y="-9" width="30" height="18" rx="9" fill="#fff"/><rect x="56" y="-9" width="30" height="18" rx="9" fill="#fff"/></g>'
    return (bg("#2453A6") + s(160, 46, -7) + s(160, 90, 6) + s(160, 134, -5) + r('<rect width="320" height="180" fill="#2453A6" opacity=".82"/>', f'<circle cx="82" cy="90" r="42" fill="{LIME}"/>', t(82, 112, "Q", 62, INK, w=800), t(134, 106, "uality", 48, CREAM, "start", 800)))

def oldest():
    rows = (("Oxford", 1096, LIME), ("Ottoman Empire", 1299, CREAM), ("Aztec capital", 1325, CREAM), ("Machu Picchu", 1450, CREAM))
    X = lambda y: 118 + (y - 1050) * .38
    books = "".join(f'<rect x="{x}" y="{y}" width="{w}" height="22" rx="4" fill="{c}"/><rect x="{x + 12}" y="{y}" width="6" height="22" fill="rgba(255,255,255,.45)"/>' for x, y, w, c in ((92, 116, 136, "#E9573D"), (102, 92, 118, "#2B6A4A"), (96, 68, 126, "#7C5CFF")))
    return (bg("#F1D9A7") + f'<g class="q"><rect y="138" width="320" height="42" fill="#B97D4B"/>{books}<path d="M160 30l54 18-54 18-54-18z" fill="{INK}"/><path d="M130 56v12c14 10 46 10 60 0V56l-30 10z" fill="#26332B"/>{line("M208 50v22", SUN, 3.4)}<circle cx="208" cy="76" r="5" fill="{SUN}"/></g>'
            + r(bg("#1C3A2E"), "".join(f'<rect x="{X(y):.0f}" y="{16 + i * 39}" width="{320 - X(y):.0f}" height="26" fill="{c}" opacity="{1 if i == 0 else .82}"/>' + t(108, 34 + i * 39, n, 13, CREAM, "end", 600) + t(X(y) + 9, 34 + i * 39, str(y), 13, INK, "start") for i, (n, y, c) in enumerate(rows))))

def mauna():
    k = 11.2; sea = 116; ev, mk, deep = 8.849 * k, 4.207 * k, 6.0 * k
    return (bg("#F3C7A6") + f'<path d="M20 {sea}L58 {sea - ev * .55:.0f} 74 {sea - ev * .5:.0f} 96 {sea - ev:.0f} 118 {sea - ev * .52:.0f} 134 {sea - ev * .58:.0f} 168 {sea}z" fill="#5C6B73"/><path d="M96 {sea - ev:.0f}l-12 27 8-4 5 6 6-7 7 3z" fill="#fff"/>'
            + f'<rect y="{sea}" width="320" height="64" fill="#1F6E8C"/>'
            + r(f'<path d="M152 {sea + deep:.0f}C190 {sea + deep * .5:.0f} 206 {sea + 6} 216 {sea}h48c10 6 26 {deep * .5:.0f} 56 {deep:.0f}z" fill="#0E3B4A"/>')
            + f'<path d="M214 {sea}C226 {sea - mk * .7:.0f} 232 {sea - mk:.0f} 240 {sea - mk:.0f}S254 {sea - mk * .7:.0f} 266 {sea}z" fill="#7A3E2A"/><path d="M232 {sea - mk + 4:.0f}c4-5 12-5 16 0l-4 4-4-3-4 3z" fill="#fff"/>' + line(f"M0 {sea}H320", "rgba(255,255,255,.7)", 2)
            + t(96, 134, "Mount Everest", 12, CREAM) + t(240, 134, "Mauna Kea", 12, CREAM)
            + r(line(f"M304 {sea - mk:.0f}V{sea + deep - 2:.0f}M298 {sea - mk:.0f}h12M298 {sea + deep - 2:.0f}h12", LIME, 3), tag(238, 38, "33,500 ft in all", LIME, INK, 13), line(f"M12 {sea - ev:.0f}V{sea}M6 {sea - ev:.0f}h12M6 {sea}h12", CREAM, 3), t(24, 30, "29,032 ft", 12, INK, "start")))

def keyboard():
    out = bg("#39424A")
    for j, (row, dx) in enumerate((("QWERTYUIOP", 14), ("ASDFGHJKL", 28), ("ZXCVBNM", 56))):
        for i, c in enumerate(row):
            x, y = dx + i * 29.4, 30 + j * 42; on = j == 1 and c in "ALSK"
            out += f'<rect x="{x:.1f}" y="{y + 3}" width="25" height="34" rx="5" fill="rgba(0,0,0,.35)"/><rect x="{x:.1f}" y="{y}" width="25" height="34" rx="5" fill="{CREAM}"/>' + t(round(x + 12.5, 1), y + 22, c, 15, INK, w=600)
            if on: out += r(f'<rect x="{x:.1f}" y="{y}" width="25" height="34" rx="5" fill="{LIME}"/>', t(round(x + 12.5, 1), y + 22, c, 15, INK, w=800))
    return out + r(tag(160, 164, "A L A S K A", LIME, INK, 13))

ART = {f.__name__: f for f in (octopus, sunlight, berry, unicorn, letters, war, bear, cards, maine, flamingos, venus, pyramids, koala, eiffel, cleopatra, saturn, swabs, oldest, mauna, keyboard)}

def svg(name, label, cls="art"):
    import html
    return f'<svg class="{cls}" viewBox="0 0 320 180" role="img" aria-label="{html.escape(label)}">{ART[name]()}</svg>'
