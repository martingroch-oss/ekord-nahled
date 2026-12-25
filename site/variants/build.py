#!/usr/bin/env python3
"""Build four independent EKORD review sites using one editable data source.
Assets of the Dec 8 author-selected scope are in original repo web3/; generated visual upgrades labelled."""
from pathlib import Path
import json,re,html,shutil,os,sys
ROOT=Path(os.environ.get('EKORD_ROOT',Path(__file__).resolve().parents[2]))
SRC=ROOT/'web3'
BASE=Path(__file__).resolve().parent
OUT=Path(os.environ.get('EKORD_OUTPUT',ROOT/'navrh'/'varianty'))
REV="20261225b"
C_HERO_REV="20261225c2"
DATA=json.loads((BASE/'content.json').read_text())
HOUSES=DATA['houses']
VARIANTS=DATA['variants']
E=html.escape
ASSET='../../../web3/'
# Site root variant is /navrh/varianty/<option>/ ; detail pages one directory deeper.
def asset(p,deep=False):return ('../' if deep else '')+ASSET+p
def enhanced(slug,deep=False):
    for ext in ('.jpg','.png','.webp'):
        if (BASE/'enhanced'/(slug+ext)).exists():return ('../../' if deep else '../')+'enhanced/'+slug+ext
    return None
def image_path(slug,deep=False):
    return enhanced(slug,deep) or asset('img/domy/'+slug+'.jpg',deep)
def caption(slug):
    return 'Ilustrační vizualizace upravená pomocí AI · EKORD '+next(h['name'] for h in HOUSES if h['slug']==slug) if enhanced(slug) else 'EKORD '+next(h['name'] for h in HOUSES if h['slug']==slug)+' · původní obrazový podklad'
def button(text,href,kind=''):
    return f'<a class="btn {kind}" href="{E(href)}">{E(text)} <span aria-hidden="true">→</span></a>'
def nav(deep=False,current=''):
    pre='../' if deep else ''
    links=[('Úvod','index.html'),('Domy','index.html#domy'),('Architektura','o-domech.html'),('Konstrukční systém','konstrukce.html'),('Realizace','galerie.html'),('Informace','informace.html'),('Spolupráce','chcete-ekord.html')]
    return '<header class="top"><div class="wrap"><a class="logo" href="'+pre+'index.html" aria-label="EKORD – úvod"><img src="'+('..' if not deep else '../..')+'/../../img/logo.png" alt="EKORD"></a><button type="button" class="menu" aria-expanded="false" aria-controls="site-nav">Menu</button><nav class="nav" id="site-nav">'+''.join(f'<a href="{pre}{x}"'+(' aria-current="page"' if x==current or (deep and x=='index.html#domy') else '')+f'>{E(n)}</a>' for n,x in links)+f'<a class="nav-contact" href="{pre}index.html#kontakt">Kontakt</a></nav></div></header>'
def footer(deep=False):
    pre='../' if deep else ''
    return f'''<footer class="kontakt" id="kontakt"><div class="wrap">
    <div><b>Ing. Marian Groch – EKORD</b>Autor architektonického řešení EKORD a konstrukčního systému EKORD</div>
    <div><b>Kontakt</b>Klokočná 126<br>251 64 Klokočná<br><a href="tel:+420777647624">+420 777 647 624</a><br><a href="mailto:ekord@ekord.cz">ekord@ekord.cz</a></div>
    <div><b>Projekt a realizace</b><a href="{pre}chcete-ekord.html">Jak spolupracujeme</a><br><a href="https://www.bungalovy.com/">Bungalovy.com – realizační partner ↗</a></div>
    <small>EKORD · EKOlogické a EKOnomické Rodinné Domy · Návrh k internímu posouzení. <a href="{pre}../index.html">Porovnat čtyři varianty</a> · <a href="{pre}redakce.html">Redakce</a></small></div></footer>'''
def head(title,v,deep=False,home=False):
    pre='../' if deep else ''
    hero_style=f'<link rel="stylesheet" href="{pre}hero-c2.css?rev={C_HERO_REV}">' if v=='c' and home else ''
    return f'<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="description" content="Přízemní zděné rodinné domy EKORD navržené Ing. Marianem Grochem pro každý pozemek na míru."><title>{E(title)} | EKORD</title><link rel="stylesheet" href="{pre}web3.css?rev={REV}"><link rel="stylesheet" href="{pre}shared.css?rev={REV}"><link rel="stylesheet" href="{pre}theme.css?rev={REV}"><link rel="stylesheet" href="{pre}corrections.css?rev={REV}">{hero_style}</head><body class="variant-{v}'+(' home' if home else '')+'">'
def page(title,v,main,deep=False,current='',home=False):
    d='../' if deep else ''
    return head(title,v,deep,home)+nav(deep,current)+'<main>'+main+'</main>'+footer(deep)+DIALOG+f'<script src="{d}site.js?rev={REV}" defer></script></body></html>'
DIALOG='<dialog class="lb" aria-label="Zvětšený obrázek"><div class="bar"><b></b><div><button type="button" data-d="-1" aria-label="Předchozí">←</button><button type="button" data-d="1" aria-label="Další">→</button><button type="button" data-x aria-label="Zavřít">✕</button></div></div><img alt=""></dialog>'
def section_head(k,title,lead=''):
    return f'<div class="section-head"><div><p class="eyebrow">{E(k)}</p><h2>{E(title)}</h2></div>'+ (f'<p class="lead">{E(lead)}</p>' if lead else '')+'</div>'
def home(v):
    cfg=VARIANTS[v];hslug=cfg['hero']; hero_h=next(h for h in HOUSES if h['slug']==hslug)
    hero_list=[hslug]+[x for x in cfg['hero_more'] if x!=hslug]
    hdata=json.dumps([{'src':image_path(k),'caption':caption(k),'href':'dum/'+k+'.html'} for k in hero_list],ensure_ascii=False).replace('<','\\u003c')
    hero_head=f'<p class="eyebrow">EKORD · Ing. Marian Groch · Autorská architektura a konstrukce</p><h1>{E(cfg["headline"])}</h1>'
    hero_right=f'<p class="lead">{E(DATA["intro"])}</p><div class="hero-actions">{button("Prohlédnout domy","#domy")}{button("Nezávazná konzultace","chcete-ekord.html","ghost")}</div>'
    # C2: leading image is full-frame with an editorial heading and intro over it.
    hero_copy=f'<div class="hero-head">{hero_head}</div><div class="hero-right">{hero_right}</div>' if v=='c' else hero_head+'\n    '+hero_right
    # Blurred edge fill sits behind the full, sharp image; it handles mismatched viewport ratios.
    c_bleed='<div class="hero-bleed" aria-hidden="true"></div>' if v=='c' else ''
    c_script='''<script>(()=>{const img=document.getElementById('hero-image'),bleed=document.querySelector('.hero-bleed');if(!img||!bleed)return;const sync=()=>bleed.style.setProperty('--hero-bleed','url('+JSON.stringify(img.src)+')');sync();new MutationObserver(sync).observe(img,{attributes:true,attributeFilter:['src']});})();</script>''' if v=='c' else ''
    hero=f'''<section class="home-hero wrap{' hero-c2' if v=='c' else ''}" id="uvod" aria-label="Úvod">
    <div class="hero-copy">{hero_copy}</div>
    <figure class="hero-visual">{c_bleed}<a id="hero-href" href="dum/{hslug}.html"><img id="hero-image" src="{E(image_path(hslug))}" alt="{E(caption(hslug))}" fetchpriority="high"></a><figcaption><span id="hero-caption">{E(caption(hslug))}</span><span class="hero-controls"><button type="button" id="prev-hero" aria-label="Předchozí dům">←</button><button type="button" id="next-hero" aria-label="Další dům">→</button></span></figcaption></figure>
    <script type="application/json" id="hero-data">{hdata}</script>{c_script}</section>'''
    proof='<section class="proof wrap" aria-label="Zkušenosti">'+''.join(f'<div class="proof-item"><b>{E(x[0])}</b><span>{E(x[1])}</span></div>' for x in DATA['proof'])+'</section>'
    features='<section class="home-section wrap" id="princip">'+section_head('Architektura','Architektonické řešení EKORD','Přízemní, zděné domy s výhledem z obytných pokojů do zeleně zahrady.')+'<div class="home-features">'+''.join(f'<article class="feature"><span class="feature-num">{i+1:02d}</span><h3>{E(x[0])}</h3><p>{E(x[1])}</p></article>' for i,x in enumerate(DATA['features']))+'</div><div class="section-actions">'+button('Více o architektonickém řešení','o-domech.html','ghost')+'</div></section>'
    story=f'''<section class="home-section wrap home-story" id="autor"><figure class="story-image"><img src="{asset('img/ilu/vyhled.jpg')}" alt="Výhled z domu EKORD do zeleně zahrady" loading="lazy"><figcaption>Výhled z domu je součástí návrhu.</figcaption></figure>
    <div class="story-copy"><p class="eyebrow">Pohled autora</p><h2>„Důležitější než výhled na dům je výhled z domu.“</h2><p>{E(DATA['author_text'])}</p><p><strong>Ing. Marian Groch</strong><br>Stavební inženýr, autor architektonického řešení EKORD a konstrukčního systému EKORD</p>{button("O architektuře a autorovi","o-domech.html","ghost")}</div></section>'''
    cards=[]
    for h in HOUSES:
        slug=h['slug']; n=h['name']; footprint=h['footprint']; group='small' if footprint<150 else 'medium' if footprint<200 else 'large'
        cap='Vizualizace upravená pomocí AI' if enhanced(slug) else 'Původní podklad'
        cards.append(f'<li data-group="{group}" data-name="{E(n.lower())}" data-area="{footprint}"><a href="dum/{slug}.html"><div class="card-image"><img src="{E(image_path(slug))}" alt="EKORD {E(n)}" loading="lazy"></div><div class="card-body"><div><b>EKORD {E(n)}</b><span class="card-area">{footprint} m² · zastavěná plocha dle označení</span><small>{cap}</small></div><span class="card-arrow" aria-hidden="true">↗</span></div></a></li>')
    technical=f'''<section class="home-section wrap home-story" id="konstrukcni-system"><figure class="story-image"><img src="{asset('img/konstrukce/v00.png')}" alt="Typický řez konstrukčního systému EKORD" loading="lazy"><figcaption>Směrný příklad svislých konstrukčních detailů.</figcaption></figure><div class="story-copy"><p class="eyebrow">Technické řešení</p><h2>Konstrukční systém EKORD</h2><p>Skladby, konstrukční návaznosti a vodorovné i svislé detaily zděných domů. Jde o technické řešení, které projektant přizpůsobí konkrétní stavbě a použitým výrobkům.</p>{button("Prohlédnout konstrukční detaily","konstrukce.html","ghost")}</div></section>'''
    catalogue=f''' <section class="home-section wrap" id="domy">{section_head('Inspirace, ne katalog typových projektů','Vybrané domy EKORD','Několik příkladů z tisíců individuálních řešení a šesti stovek realizací. Výběr 21 domů s pohledy a dostupnými půdorysy.')}
    <div class="catalog-controls"><label>Velikost domu<select id="cat-size"><option value="">Všechny</option><option value="small">Do 149 m²</option><option value="medium">150–199 m²</option><option value="large">Od 200 m²</option></select></label><label>Najít dům<input id="cat-search" type="search" placeholder="Označení nebo plocha"></label><p id="cat-count" aria-live="polite">21 domů</p></div><p class="catalog-hint">První číslo označení EKORD uvádí zastavěnou plochu, nikoli užitnou plochu domu.</p><ul class="catalog-grid" id="strip">{''.join(cards)}</ul><p id="cat-empty" hidden>Žádný dům neodpovídá výběru.</p></section>'''
    path='<section id="spoluprace" class="home-section wrap">'+section_head('Spolupráce','Tři kroky k vašemu domu','Autor návrhu, projektant a dodavatel mají každý jasnou roli.')+'<div class="path-grid">'+''.join(f'<article class="step"><span class="step-num">{i+1:02d}</span><p class="eyebrow">{E(s["role"])}</p><h3>{E(s["title"])}</h3><p>{E(s["body"])}</p></article>' for i,s in enumerate(DATA['steps']))+'</div><div class="section-actions">'+button('Podrobnosti spolupráce','chcete-ekord.html')+'</div></section>'
    gal='<section class="home-section wrap" id="realizace">'+section_head('Realizace a výhledy','Domy, které patří do zahrady','Fotografie a podklady z archivu EKORD.')+'<div class="home-gallery">'+''.join(f'<figure><img src="{asset(p)}" alt="{E(c)}" loading="lazy"><figcaption>{E(c)}</figcaption></figure>' for p,c in DATA['realization'])+'</div><div class="section-actions">'+button('Galerie a stavba krok za krokem','galerie.html','ghost')+'</div></section>'
    faq='<section class="home-section wrap" id="informace">'+section_head('Časté dotazy','Co vás může zajímat')+'<div class="faq-list">'+''.join(f'<details><summary>{E(q)}</summary><p>{E(a)}</p></details>' for q,a in DATA['faq'])+'</div><div class="section-actions">'+button('Další informace','informace.html','ghost')+'</div></section>'
    cta='<section class="cta-band wrap"><div><p class="eyebrow">Máte pozemek?</p><h2>Začněme výhledem z vašeho domu.</h2><p>První nezávazná konzultace s autorem je bezplatná.</p></div><div>'+button('Napsat Ing. Grochovi','mailto:ekord@ekord.cz?subject=Nez%C3%A1vazn%C3%A1%20konzultace')+'<p><a href="tel:+420777647624">+420 777 647 624</a></p></div></section>'
    sections={'hero':hero,'proof':proof,'features':features+technical,'story':story,'catalog':catalogue,'path':path,'gallery':gal,'faq':faq,'cta':cta}
    return page('Rodinné domy na míru',v,''.join(sections[k] for k in cfg['order']),current='index.html',home=True)
def tabs(v,title,lead,data,current):
    buttons=[];panes=[]
    for i,x in enumerate(data):
        id=x['id'];selected='true' if i==0 else 'false'
        buttons.append(f'<li><button type="button" role="tab" aria-controls="{E(id)}" aria-selected="{selected}">{E(x["title"])}</button></li>')
        paragraphs=''.join(f'<p>{E(t)}</p>' for t in x['paragraphs'])
        links=' '.join(button(n,h,'ghost') for n,h in x.get('links',[]))
        panes.append(f'<section class="pane" id="{E(id)}"'+(' hidden' if i else '')+f'><figure><img src="{asset(x["image"])}" alt="{E(x["image_alt"])}" loading="lazy"></figure><div class="txt"><h2>{E(x["title"])}</h2>{paragraphs}<div class="section-actions">{links}</div></div></section>')
    main=f'<div class="wrap page-head"><p class="eyebrow">EKORD · {E(title)}</p><h1>{E(title)}</h1><p class="lead">{E(lead)}</p></div><div class="wrap split"><ul class="list" role="tablist">{"".join(buttons)}</ul><div>{"".join(panes)}</div></div>'
    return page(title,v,main,current=current)
def shift_assets(s,deep=False):
    # Existing father-brief archive assets already deployed under web3; rewrite only assets, not preview navigation.
    return re.sub(r'((?:src|href|data-src)=")((?:\.\./)?(?:img|pdf)/[^"]+)',lambda m:m[1]+asset(m[2].removeprefix('../'),deep),s)
def original_main(name):
    t=(SRC/name).read_text()
    return re.search(r'<main>(.*?)</main>',t,re.S).group(1)
def construction(v):
    s=shift_assets(original_main('konstrukce.html'))
    s=re.sub(r'(Dv06(?:a|b|c)?\.png)(?=")',r'\1?rev='+REV,s)
    s=s.replace('<h1>Konstrukce</h1>','<h1>Konstrukční systém EKORD</h1>')
    return page('Konstrukční systém EKORD',v,s,current='konstrukce.html')
def gallery(v):
    s=shift_assets(original_main('galerie.html'))
    # neutral caption for all archive pictures. New enhancements explicitly labelled; original views retained in details.
    for h in HOUSES:
        slug=h['slug']
        if enhanced(slug):
            for original in (asset('img/domy/'+slug+'.jpg'),asset('img/domy/male/'+slug+'.jpg')):
                s=s.replace(original,enhanced(slug))
            s=re.sub(r'(data-cap="Dům '+re.escape(h['name'])+r') · [0-9]+ m²"',r'\1 · vylepšená ilustrační vizualizace"',s)
    s=s.replace('<h1>Galerie</h1>','<p class="eyebrow">Realizace a obrazové podklady</p><h1>Galerie</h1><p class="lead">Ukázky návrhů, realizací, interiérů a průběhu stavby z archivu autora. Vylepšené vizualizace jsou označené.</p>')
    return page('Galerie',v,s,current='galerie.html')
def detail(v,h):
    slug=h['slug']
    s=shift_assets(original_main('dum/'+slug+'.html'),True)
    # Father-selected names and source-provided plans; avoid conflating footprint and usable area.
    text=E(h['description']) if h['description'] else 'Ukázka individuálního řešení EKORD.'
    s=re.sub(r'<p class="lead">.*?</p>',f'<p class="lead">{text}</p><p class="footprint">{h["footprint"]} m² · zastavěná plocha dle označení domu</p>',s,count=1,flags=re.S)
    s=s.replace('../index.html#strip','../index.html#domy')
    # Replace hero only if a reviewed enhanced source exists; keep the exact original view directly beneath.
    if enhanced(slug,True):
        orig=asset('img/domy/'+slug+'.jpg',True)
        hv=enhanced(slug,True)
        s=re.sub(r'(<figure class="main">).*?(</figure>)',f'\\1<img src="{hv}" alt="Ilustrační vizualizace upravená pomocí AI EKORD {E(h["name"])}" fetchpriority="high"><figcaption>Ilustrační vizualizace upravená pomocí AI z původního podkladu; není to fotografie realizace. <a href="{orig}" target="_blank" rel="noopener">Otevřít původní obrázek ↗</a>.</figcaption>\\2',s,count=1,flags=re.S)
    else:
        s=re.sub(r'(<figure class="main">.*?)(</figure>)',r'\1<figcaption>Původní obrazový podklad EKORD.</figcaption>\2',s,count=1,flags=re.S)
    # When alternate renderings are enhanced, keep original in the accompanying caption.
    for i in range(1,8):
        k=slug+'_'+str(i); improved=enhanced(k,True)
        if not improved: continue
        orig=asset('img/domy/'+k+'.jpg',True)
        for block in re.findall(r'<figure><button.*?</button></figure>',s,re.S):
            if orig not in block: continue
            new=block.replace(orig,improved).replace('další pohled','ilustrační vizualizace upravená pomocí AI')
            new=new.replace('</button></figure>', '</button><figcaption>Ilustrační vizualizace upravená pomocí AI · <a href="'+orig+'" target="_blank" rel="noopener">Původní obrázek ↗</a></figcaption></figure>')
            s=s.replace(block,new)
    if 'class="plan"' not in s:
        s=s.replace('<nav class="pager">','<section class="plan"><h2>Půdorys</h2><p>Půdorys není v podkladech k tomuto domu dostupný. Individuální řešení lze projednat s autorem.</p></section><nav class="pager">')
    s=s.replace('<nav class="pager">','<section class="detail-cta"><h2>Dům na míru vašemu pozemku</h2><p>Každý návrh se přizpůsobuje potřebám investora a konkrétní parcele.</p>'+button('Nezávazná konzultace','../chcete-ekord.html')+'</section><nav class="pager">')
    return page('Dům '+h['name'],v,s,deep=True)
def redakce(v):
    return page('Redakce – náhled',v,'<div class="wrap page-head"><h1>Redakce webu</h1><p class="lead">Čtyři návrhové varianty mají jeden společný obsah a obrazové podklady. Tato veřejná testovací verze je pouze pro čtení; redakční úpravy produkčního webu se zde neprovádějí. Po výběru varianty se připojí redakční systém na bezpečně oddělený obsah.</p><p>Upravitelné jsou texty, pořadí sekcí, domy, popisy a obrazové soubory v jednom společném zdroji.</p>'+button('Zpět na úvod','index.html')+'</div>')
def build():
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'enhanced').mkdir(exist_ok=True)
    if (BASE/'enhanced').exists():
        for p in (BASE/'enhanced').iterdir():
            if p.suffix.lower() in ('.jpg','.png','.webp'):shutil.copy2(p,OUT/'enhanced'/p.name)
    for v in VARIANTS:
        dest=OUT/v;dest.mkdir(exist_ok=True);(dest/'dum').mkdir(exist_ok=True)
        for file in ('shared.css','site.js','corrections.css'):
            shutil.copy2(BASE/file,dest/file)
        shutil.copy2(SRC/'web3.css',dest/'web3.css')
        shutil.copy2(BASE/'themes'/(v+'.css'),dest/'theme.css')
        if v=='c':shutil.copy2(BASE/'themes'/'c-hero.css',dest/'hero-c2.css')
        files={'index.html':home(v),'o-domech.html':tabs(v,'Architektonické řešení EKORD',DATA['about_lead'],DATA['about'],'o-domech.html'),
               'chcete-ekord.html':tabs(v,'Chcete EKORD?',DATA['process_lead'],DATA['process'],'chcete-ekord.html'),
               'informace.html':tabs(v,'Informace',DATA['info_lead'],DATA['info'],'informace.html'),
               'galerie.html':gallery(v),'konstrukce.html':construction(v),'redakce.html':redakce(v)}
        files.update({'dum/'+h['slug']+'.html':detail(v,h) for h in HOUSES})
        for name,value in files.items():
            if re.search(r'č[kK]ait|ckait|0010822|dotac[íei]|dotační|zelená úsporám|\bNZÚ\b',value,re.I):
                raise ValueError(f'Nepovolená historická informace v návrhu {v}/{name}')
            (dest/name).write_text(value)
        print(v,len(files),'pages')
    card=''.join(f'<a href="{v}/?rev={C_HERO_REV if v=="c" else REV}"><img src="{E(("enhanced/"+c["hero"]+Path(enhanced(c["hero"])).suffix) if enhanced(c["hero"]) else ("../../web3/img/domy/"+c["hero"]+".jpg"))}" alt=""><div><span>Varianta {v.upper()}</span><h2>{E(c["label"])}</h2><p>{E(c["description"])}</p><b>Otevřít celý web →</b></div></a>' for v,c in VARIANTS.items())
    selector=f'''<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>EKORD – čtyři varianty</title><style>*{{box-sizing:border-box}}body{{margin:0;background:#f4f3ef;color:#242b28;font:16px/1.5 system-ui,sans-serif}}main{{max-width:1300px;margin:auto;padding:clamp(20px,5vw,70px)}}h1{{font-size:clamp(36px,6vw,72px);line-height:1.04;margin:12px 0 20px;letter-spacing:-.05em}}p{{max-width:75ch}}img{{display:block;width:100%;height:auto}}.logo{{width:190px;height:auto}}.options{{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin-top:35px}}.options a{{background:white;border:1px solid #dcded7;text-decoration:none;color:inherit;border-radius:8px;overflow:hidden}}.options img{{aspect-ratio:16/9;object-fit:contain;object-position:center;background:#e6e8df}}.options a div{{padding:22px}}.options span{{color:#566a52;font-size:12px;letter-spacing:.13em;text-transform:uppercase}}h2{{margin:6px 0;font-size:27px;line-height:1.15}}b{{display:block;margin-top:18px}}a:focus-visible{{outline:3px solid #43644e}}@media(max-width:700px){{.options{{grid-template-columns:1fr}}}}</style></head><body><main><img class="logo" src="../../img/logo.png" alt="EKORD"><h1>Čtyři pohledy na EKORD.</h1><p>Čtyři celé weby se stejným rozsahem podle zadání autora: 21 vybraných domů, půdorysy, konstrukční detaily, informace, galerie a cesta k domu. Vyberte si vizuální směr.</p><div class="options">{card}</div></main></body></html>'''
    (OUT/'index.html').write_text(selector)
    (OUT/'revision.json').write_text(json.dumps({'revision':REV,'houses':len(HOUSES),'variants':list(VARIANTS),'enhanced':[p.stem for p in sorted((BASE/'enhanced').glob('*')) if p.suffix.lower() in ('.jpg','.png','.webp')]},ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':build()
