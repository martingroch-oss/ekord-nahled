# EKORD C2 — aktivní web a redakce

Veřejný náhled: `navrh/varianty/c/`; administrace: `admin/`. Starý 63domový katalog a redakce jsou v Git tagu `archive/legacy-katalog-20261225`. Staré hlavní a katalogové adresy přesměrovávají na C2. Historická pracovní návrhová A/B/D zůstávají ke srovnání, nikoli jako aktivní katalog. Produkční ekord.cz není součástí tohoto nasazení.

Jediný aktivní zdroj redakce: `content/ekord-c2.json`. Původní obrazové podklady v web3 a v enhanced zůstávají nezměněné a nově nahrané soubory mají názvy c2-*. Všechny půdorysy (včetně dvou nebo žádného PDF) jsou seznamem dat. Koncept je uložen v IndexedDB v prohlížeči, žádné koncepty se neposílají do veřejného repozitáře. Až po explicitní publikaci existující Worker commitne data a nové podklady atomicky, s kontrolou výchozího SHA. Odstranění odkazu nemaže soubor. Při publikaci Actions spouští `node site/c2/build.mjs`, ověří data a existenci zdrojů, vyrobí všechny stránky a revizi. Browser preview i build používají stejný modul `admin/c2-render.mjs` a šablony. Staré přihlašovací údaje a Worker zůstaly beze změny. Pro nový editor neukládat přihlašovací údaje do repozitáře.

Test před releasem: `node site/c2/build.mjs`; samostatná izolovaná kopie s mock API a prohlížečem vyzkoušela nové záznamy, obrázky, více plánů, delší nadpis, skrytí hero domu a atomický publish. Testovací záznamy se nesmějí dostat do main.
