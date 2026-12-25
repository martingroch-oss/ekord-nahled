# EKORD · 4 návrhy podle zadání autora

Společný zdroj `content.json`: 21 domů vybraných z prosincových podkladů (otázky,
filozofie, tři nezaměnitelné role). Čtyři různá rozvržení a vizuální styly.
`build.py` generuje plnohodnotné stránky v `navrh/varianty/`. Data a texty
jsou oddělené od prezentačních motivů, předpoklad pro napojení redakce po volbě
varianty. Interaktivní katalog, galerie a konstrukční detaily fungují staticky.
Publikovaný náhled je pouze pro čtení; nepoužívá produkční redakční worker.

Zdrojové fotografie, pohledy, půdorysy a technické detaily v `web3/` již byly
připraveny z podkladů autora. Dvanáct AI-upravených ilustračních vizualizací
v `enhanced/` vychází z odpovídajících původních obrázků; originály zůstávají
dostupné z detailu domu. Nejde o technický model, ověření konstrukce nebo
fotografii realizované stavby. Vizuální porovnání proveď před finálním schválením.
Ostatní podklady nebyly retušovány.

Build: `python3 site/variants/build.py` z kořene repozitáře.
Náhledy mají noindex; produkční úvod ani produkční data se nemění.
