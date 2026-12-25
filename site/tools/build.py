"""Sestaví index.html: vloží SVG výkresy do src.html, texty z redakčního systému (content/uvod.json) a stránky katalogu.

Běží doma (docs/web/proto) i na GitHubu v repozitáři webu (CAT_H = kořen webu, CAT_JSON = content/domy.json)."""
import os, re, html as _html
T = os.path.dirname(os.path.abspath(__file__))
H = os.environ.get("CAT_H") or os.path.dirname(T)
import sys
SRC, OUT = (sys.argv[1:3] + ["src.html", "index.html"][len(sys.argv[1:3]):])
s = open(os.path.join(H, SRC)).read()


def nbsp(t):
    """česká typografie: jednopísmenné předložky a spojky nezůstanou na konci řádku"""
    return re.sub(r"(^|\s)([ksvzouaiKSVZOUAI])\s+", lambda m: m.group(1) + m.group(2) + "&nbsp;", t)


def cms_texts(s, texts):
    """upravitelné texty úvodní stránky: v každé <section> nadpisy a odstavce, které obsahují jen text (bez značek).
    Klíč = id sekce (nebo její aria-label) + značka + pořadí. Vrátí stránku s texty z redakce a seznam polí pro redakci."""
    fields = []
    def sec(m):
        a = m.group(1)
        sid = (re.search(r'\bid="([^"]+)"', a) or re.search(r'aria-label="([^"]+)"', a)).group(1)
        label = (re.search(r'aria-label="([^"]+)"', a) or [None, sid])[1]
        cnt = {}
        def el(e):
            tag, attrs, inner = e.group(1), e.group(2) or "", e.group(3)
            if tag.startswith("h") and "<" in inner and re.fullmatch(r"(?:<span><span>.*?</span></span>\s*)+", inner.strip(), re.S):
                # nadpis po řádcích (úvodní h1): každý řádek <span><span>…</span></span>, kurzíva <em> zůstane u řádku
                lines = re.findall(r"<span><span>(.*?)</span></span>", inner, re.S)
                if any(re.search(r"<(?!/?em>)", l) for l in lines):
                    return e.group(0)
                cnt[tag] = cnt.get(tag, 0) + 1
                key = "%s.%s%d" % (sid, tag, cnt[tag])
                plain = [re.sub(r"\s+", " ", _html.unescape(re.sub(r"</?em>", "", l)).replace("\xa0", " ")).strip() for l in lines]
                fields.append(dict(key=key, section=label, tag=tag, default="\n".join(plain), lines=True))
                v = texts.get(key)
                if v is None or not str(v).strip():
                    return e.group(0)
                new = [x.strip() for x in str(v).strip().split("\n") if x.strip()][:6]
                em = lambda i: i < len(lines) and "<em>" in lines[i]
                body = "".join("<span><span>%s</span></span>" % (("<em>%s</em>" if em(i) else "%s") % nbsp(_html.escape(x, quote=False)))
                               for i, x in enumerate(new))
                return "<%s%s>%s</%s>" % (tag, attrs, body, tag)
            if "<" in inner or "{{" in inner or not inner.strip():
                return e.group(0)
            cnt[tag] = cnt.get(tag, 0) + 1
            key = "%s.%s%d" % (sid, tag, cnt[tag])
            default = re.sub(r"\s+", " ", _html.unescape(inner).replace("\xa0", " ")).strip()
            fields.append(dict(key=key, section=label, tag=tag, default=default))
            v = texts.get(key)
            if v is None or not str(v).strip():
                return e.group(0)
            return "<%s%s>%s</%s>" % (tag, attrs, nbsp(_html.escape(str(v).strip(), quote=False)), tag)
        body = re.sub(r"<(h[1-3]|p)(\s[^>]*)?>(.*?)</\1>", el, m.group(2), flags=re.S)
        return "<section%s>%s</section>" % (a, body)
    s = re.sub(r"<section(\s[^>]*)>(.*?)</section>", sec, s, flags=re.S)
    return s, fields


import json as _j
_load = lambda f: _j.load(open(os.path.join(H, f))) if os.path.exists(os.path.join(H, f)) else None
TEXTS = _load("content/uvod.json") or {}
MENU = _load("content/menu.json") or {}
sys.path.insert(0, T)
import catalog as _cat
if not _cat.SHOW_3D:   # 3D prohlídka vypnutá: sekce i položka lišty se na web nedostanou (v src.html zůstávají)
    s = re.sub(r'\n<section class="tour" id="prohlidka".*?</section>\n', "\n", s, flags=re.S)
    s = re.sub(r'\s*<a href="#prohlidka">[^<]*</a>', "", s)
s, _fields = cms_texts(s, TEXTS)

# horní lišta úvodní stránky: výchozí položky ze src.html, z redakce content/menu.json {"uvod": [...], "podstranky": [...]}
_nav = re.search(r'(<nav class="nav" id="nav">)(.*?)(</nav>)', s, re.S)
MENU_HOME = [dict(text=_html.unescape(re.sub(r"<[^>]+>", "", t)).strip(), href=h, **({"button": True} if 'class="btn"' in a else {}))
             for a, h, t in re.findall(r'<a([^>]*?)href="([^"]+)"[^>]*>(.*?)</a>', _nav.group(2), re.S)]
_cat.TXT, _cat.MENU = TEXTS, MENU
if MENU.get("uvod"):
    s = s[:_nav.start(2)] + "\n      " + _cat.menu_html(MENU["uvod"], None, "index") + "\n    " + s[_nav.end(2):]
ANCHORS = [dict(href="#" + i, label=l) for i, l in re.findall(r'<section[^>]*\bid="([^"]+)"[^>]*aria-label="([^"]+)"', s)]
strip = lambda t: re.sub(r"<\?xml[^>]*>", "", t)
s = s.replace("{{ROOF}}", strip(open(os.path.join(H, "img/182j47_strecha.svg")).read()))
s = s.replace("{{SIT}}", strip(open(os.path.join(H, "img/182j47_situace.svg")).read()))
s = s.replace("{{PLAN}}", strip(open(os.path.join(H, "img/182j47_pudorys.svg")).read()))
# F126: rejstřík odkazuje na stránky domů v katalogu (tools/catalog.py, domy.json); výběr typických domů + odkaz na všechny řady
CAT = _j.load(open(_cat.CAT))
_cat.pages(CAT)                                             # skryté domy vynechá a smaže jejich stránku
if os.path.isdir(os.path.join(H, "content")) and SRC.endswith("src.html"):   # co může redakce měnit
    _j.dump(_fields + _cat.TX_FIELDS, open(os.path.join(H, "content/uvod_pole.json"), "w"), ensure_ascii=False, indent=1)
    _j.dump(dict(uvod=MENU_HOME, podstranky=_cat.MENU_SUB, odkazy=ANCHORS + [dict(href="domy.html", label="Všechny domy"),
                 dict(href="index.html", label="Úvodní stránka")]),
            open(os.path.join(H, "content/menu_pole.json"), "w"), ensure_ascii=False, indent=1)
CAT = sorted([h for h in CAT if not h.get("hidden")], key=lambda h: (h["m2"], h["slug"]))
# úvod: střídají se pohledy na domy od zahrady (render, 182j47 vizualizace), od nejmenšího po největší
slides = []
for h in CAT:
    img = "img/terasa_zlata.jpg" if h["slug"] == "182j47" else "img/domy/render/%s_terasa_zlata.jpg" % h["slug"]
    if os.path.exists(os.path.join(H, img)):
        slides.append((h, img))
esc = _cat.esc
cap_of = lambda h: "Dům %s · %d m²" % (esc(h["title"]), h["m2"])
s = s.replace("{{HERO_SLIDES}}", "\n".join(
    '    <figure data-href="dum/%s.html" data-cap="%s"%s><img %s="%s" alt="Dům %s od zahrady, vizualizace"%s></figure>'
    % (h["slug"], cap_of(h), ' class="on"' if k == 0 else "", "src" if k == 0 else "data-src", img, esc(h["title"]),
       ' fetchpriority="high"' if k == 0 else "") for k, (h, img) in enumerate(slides)))
s = s.replace("{{HERO_CAP}}", '<a href="dum/%s.html">%s</a>' % (slides[0][0]["slug"], cap_of(slides[0][0])) if slides else "")
# Katalog přímo na úvodní stránce. Jeden záznam na dům, řady jsou filtrovací štítky.
sname = {r[0]: r[2] for r in _cat.SERIES}
s = s.replace("{{SERIES_OPTIONS}}", "".join('<option value="%s">%s</option>' % (esc(r[0]), _cat.tx("rada.%s.name" % r[0], esc(r[2]), "Řady domů", "h3")) for r in _cat.SERIES))
def _house(h):
    original = _cat.original_of(h)
    photos, plans = original["photos"], original["plans"]
    f, kind = (photos[0], "foto") if photos else (plans[0], "plan") if plans else (None, None)
    label = "Dům " + h["title"]
    im = '<img src="%s" alt="%s"%s loading="lazy">' % (esc(f), esc(label), ' class="plan"' if kind == "plan" else "") if f else '<span class="no-photo">Původní výkres v PDF</span>'
    series = " · ".join(sname[k] for k in h["series"])
    return ('<li data-series="%s" data-search="%s"><a href="dum/%s.html"><div class="im">%s</div><div class="card-title"><b>EKORD %s</b><span class="card-arrow" aria-hidden="true">↗</span></div><span>%d m² · Detail domu</span><span class="card-series">%s</span></a></li>'
            % (esc(" ".join(h["series"])), esc(h["title"]+" "+str(h["m2"])+" "+series), esc(h["slug"]), im, esc(h["title"]), h["m2"], esc(series)))
s = s.replace("{{HOUSES}}", "\n".join(_house(h) for h in CAT))
# F120: video v úvodu a průlet, jakmile jsou vyrenderované; jinak obrázek a krátký průlet
ex = lambda f: os.path.exists(os.path.join(H, f))
s = s.replace("{{HERO_VIDEO}}", '<video muted loop playsinline autoplay preload="auto" poster="img/terasa_zlata.jpg" src="3d/hero.mp4" aria-hidden="true"></video>' if ex("3d/hero.mp4") else "")
tour = ex("3d/182j47_okruh.mp4")
s = s.replace("{{FLY_SRC}}", "3d/182j47_okruh.mp4" if tour else "3d/182j47_terasa_zlata_prulet.mp4")
s = s.replace("{{FLY_POSTER}}", "img/okruh_poster.jpg" if tour else "img/prulet_poster.jpg")
s = s.replace("{{FLY_HELP}}", "Okruh kolem domu od zahrady ke vstupu, renderovaný ze stejného modelu." if tour else "Průlet nad terasou, renderovaný ze stejného modelu.")
# řez se sluncem: rozměry z modelu domu (ekord_scene.py) a přesah střechy před okny do zahrady
import json, math
_sc = os.path.join(H, "../../../04_3d/ekord_scene.py")
_const = os.path.join(H, "site/const.json")              # na GitHubu model domu není: rozměry uložené při nasazení
if not os.path.exists(_sc) and os.path.exists(_const):
    k = json.load(open(_const)); over, soffit, head = k["over"], k["soffit"], k["head"]
else:
  sc = open(_sc).read()
  m = re.search(r"EAVE, SOFFIT, HEAD, CEIL = ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)", sc)
  wt = float(re.search(r"WALL_T, TRUSS_K = ([\d.]+)", sc).group(1))
  soffit, head = float(m.group(2)), float(m.group(3))
  try:
    from shapely.geometry import Polygon
    g = json.load(open(os.path.join(H, "../../../04_3d/geo/182j47_geo.json")))
    F, Ev = Polygon(g["footprint"]), Polygon(g["eave"])
    ds = sorted(Ev.exterior.distance(F.exterior.interpolate(t / 200, normalized=True)) for t in range(200))
    over = ds[len(ds) // 2] + wt / 2                               # typický přesah + sklo v polovině zdi
  except Exception:
    over = 0.84 + wt / 2
  if os.environ.get("SITE_CONST"):
    json.dump(dict(over=round(over, 2), soffit=soffit, head=head), open(os.environ["SITE_CONST"], "w"))
s = s.replace("{{SUN_OVER}}", "%.2f" % over).replace("{{SUN_SOFFIT}}", "%.2f" % soffit).replace("{{SUN_HEAD}}", "%.2f" % head)
open(os.path.join(H, OUT), "w").write(s)
print(OUT, len(s))
