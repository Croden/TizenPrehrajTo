# Historie změn

## Nevydáno

## Vydané verze

### [v1.27.1](https://github.com/Croden/TizenPrehrajTo/compare/v1.27.0...v1.27.1) · 2026-12-19

- Při výběru dílu se v pravém horním rohu náhledu zobrazí hvězdička s hodnocením dané epizody z TMDB.

### [v1.27.0](https://github.com/Croden/TizenPrehrajTo/compare/v1.26.2...v1.27.0) · 2026-12-19

- Záložka Doporučení se jmenuje Filmy. Vedle ní jsou Seriály s vlastní nabídkou posterů a vyhledáváním podle názvu.
- Ve dvou skupinách po osmi sekcích najdete mimo jiné známé komedie, české seriály, klasiku a minisérie na víkend. V dětském režimu se z doporučení vynechává žánr Krimi.
- Díl vyberete v mřížce s náhledy, popisy a stavem sledování. Po návratu se vybere rozkoukaný nebo další díl, i když už patří do nové řady.
- Hledání dílu zkouší český i původní název seriálu a zápisy jako `S01E01` a `1x1`.

### [v1.26.2](https://github.com/Croden/TizenPrehrajTo/compare/v1.26.1...v1.26.2) · 2026-12-19

- Při otevření výsledků hledání se vybere doporučená dlaždice i při pomalém načítání údajů o filmu.
- Po automatickém přechodu na anglický název se doporučení doplní i v případě, že web zobrazí výsledky později. Pokud už píšete nebo se pohybujete šipkami, výběr se nezmění.

### [v1.26.1](https://github.com/Croden/TizenPrehrajTo/compare/v1.26.0...v1.26.1) · 2026-12-18

- Na starších televizích LG s webOS se video zobrazí přes celou obrazovku. Obraz už není posunutý doprava a dolů mimo displej.

### [v1.26.0](https://github.com/Croden/TizenPrehrajTo/compare/v1.25.0...v1.26.0) · 2026-12-18

- Z posteru se v dětském režimu hledá nejdřív český název, v dospělém anglický. Pokud se film nenajde, aplikace zkusí druhý název a zapamatuje si, pod kterým byl dostupný.
- Kvalita se při fokusu ukazuje přímo v pravém horním rohu posteru před hodnocením. Oba štítky mají stejný styl.
- Ve vánoční scéně je větší sněhulák a pod ozdobeným stromem dva malé dárky podle Ballness.

### [v1.25.0](https://github.com/Croden/TizenPrehrajTo/compare/v1.24.0...v1.25.0) · 2026-12-18

- Tlačítko s lupou vlevo od hledání přepne český a anglický název filmu. Zpět vrací na původní poster i po několika přepnutích.
- Místo spodního pruhu ukazuje vybraný poster krátký štítek kvality vedle hodnocení.
- Řada Pro vás pod novinkami kombinuje tipy podle posledních přehrávaných a oblíbených filmů. Na konci první stránky je v dětském režimu Náhodný tip, v dospělém Horory.
- Ve vánoční scéně je menší sněhulák a zasněžené stromy s hvězdou podle Ballness.

### [v1.24.0](https://github.com/Croden/TizenPrehrajTo/compare/v1.23.0...v1.24.0) · 2026-12-18

- Vyhledávání a doporučení rozlišují rok, pokračování, jiné názvy filmu, stopáž, jazyk zvuku a titulků. Při výběru verze zohledňují kvalitu i opakované problémy s přehráváním na dané TV.
- Štítky odpovídají režimu. Na vybraném posteru jsou údaje o verzi a ve výsledcích přibyly technické informace. Otevření hledání zároveň aktualizuje dostupnost.
- Přehrávač vybere zvuk a titulky podle režimu a pamatuje si ruční volbu. Každý režim má vlastní historii, pozici a zbývající čas. Šipka nahoru spouští video od začátku.

### [v1.23.0](https://github.com/Croden/TizenPrehrajTo/compare/v1.22.0...v1.23.0) · 2026-12-18

- Přepínač vedle vyhledávání si pamatuje dětský nebo dospělý režim. Dospělí mají více filmových žánrů a při hledání přednostně verze s titulky.
- Ve vánoční řadě jezdí na saních míček z Ballness a vytáhne je zpátky do kopce. U dárků stojí sněhulák s plzeňským kulichem a mezi stromky se prochází mrkající tučňák.
- Mod je rozdělený do modulů TypeScriptu a samostatných stylů. Pro TV se stále sestavuje jediný ES5 skript.
- Při procházení doporučení se znovu používají karty a obrázky se načítají podle viditelnosti. Návrat z hledání načte nejprve uloženou skupinu.
- Úpravy rozložení reagují na změny stránky. Navigace znovu používá naměřené pozice prvků a dostupnost se zapisuje po dávkách.
- Přibyly lokální testovací katalog, sledování změn v náhledu, jednotkové a paralelní prohlížečové testy, měření výkonu a kontrola obsahu instalačních balíčků.

### Předchozí verze

Přehled vychází z tagů a commitů v Gitu. Datum odpovídá datu autora příslušného commitu. Odkaz na verzi otevře změny v repozitáři.

| Verze | Datum | Změny |
| --- | --- | --- |
| [v1.22.0](https://github.com/Croden/TizenPrehrajTo/commit/1f93b24181d5ce8cd03c29b689fa68afc1d9e163) | 2026-12-18 | Oblíbená verze má při hledání přednost. Srdíčko funguje také v první dlaždici. |
| [v1.21.0](https://github.com/Croden/TizenPrehrajTo/commit/0de7415b64cb224fd99235047fd20d050ca0b258) | 2026-11-30 | Přibyla aplikace pro Android TV a Google TV s ovládáním titulků přes Menu. |
| [v1.20.1](https://github.com/Croden/TizenPrehrajTo/commit/5d57f6974be21441907f40667cea660d5e523544) | 2026-11-25 | LG přeskakuje mezi postery bez animace. Mod vynucuje tmavý motiv. |
| [v1.20.0](https://github.com/Croden/TizenPrehrajTo/commit/0ae004c6686cdf3baca67905e4d976c03873bf94) | 2026-11-23 | Vánoční pás dostal červené pozadí, kopce a sáňkaře. Novinky jsou v sezóně šedé. Změnilo se zvýraznění videa. |
| [v1.19.0](https://github.com/Croden/TizenPrehrajTo/commit/c29fd1042a9893b684598afc5bae794bd4df2f1c) | 2026-11-22 | Od 15. listopadu do 31. prosince nahrazuje rodinné filmy vánoční řada se sněhem. |
| [v1.18.0](https://github.com/Croden/TizenPrehrajTo/commit/392a913e5b6f1320610f8335091ebe2448220921) | 2026-11-20 | Přibyla aplikace pro LG webOS. |
| [v1.17.0](https://github.com/Croden/TizenPrehrajTo/commit/f5da67a899084e4723528cd8a10a820b1966a600) | 2026-11-20 | Oblíbená a sledovaná videa dostala pozadí podle výběru a střídání náhledů. Přibylo pevné zatmavení pravého okraje a menší titulky. |
| [v1.16.0](https://github.com/Croden/TizenPrehrajTo/commit/80853478659ad7df2a102fb3bff49f3b5fbb5cf1) | 2026-11-19 | Vlastní vykreslování titulků, virtualizace řad a podrobnosti o filmu ve výsledcích hledání. |
| [v1.15.1](https://github.com/Croden/TizenPrehrajTo/commit/21d2345e92ee546c83b4215778a6a04dddbd1e8d) | 2026-11-09 | Opakovaná kontrola nedostupných filmů a dabingu až po dni. Vývojová proxy se přesunula na port 3003. |
| [v1.15.0](https://github.com/Croden/TizenPrehrajTo/commit/e5645fe0d38f674a9199f1e1e31722b51a91f491) | 2026-11-09 | Puntík signalizuje stav dostupnosti. Uložené výsledky se na pozadí neobnovují. Karty hledání mají jednotnou šířku. |
| [v1.14.2](https://github.com/Croden/TizenPrehrajTo/commit/1687c657cb63b6699511ea21aa529c766df4623f) | 2026-11-08 | Rozpoznávání spojených značek jazyka a titulků v názvech videí. |
| [v1.14.1](https://github.com/Croden/TizenPrehrajTo/commit/bbd41c87193761e04a126ac408092958bb320a42) | 2026-11-08 | Pozice v doporučeních se obnoví jen po Zpět. Prázdné hledání se ověřuje dvakrát, při omezení webu se zobrazí hláška. |
| [v1.14.0](https://github.com/Croden/TizenPrehrajTo/commit/f98dc095f2a14c34a381116fa5b14e54daf18a61) | 2026-11-08 | Start do doporučení, štítky dostupnosti a dabingu, řízení počtu dotazů a historie. |
| [v1.13.2](https://github.com/Croden/TizenPrehrajTo/commit/377da467b12e5184cc082dba0427fbc55e7ae271) | 2026-11-06 | Návrat k vybranému posteru po hledání a červený název při fokusu. |
| [v1.13.1](https://github.com/Croden/TizenPrehrajTo/commit/c21af585bfa8a3c13e95b0a994453e2e623e3326) | 2026-11-05 | Oprava ručního posunu okna na TV a skrytí prázdné části hlavičky. |
| [v1.13.0](https://github.com/Croden/TizenPrehrajTo/commit/e94b624793d0bf63ced654b57fa0ce66bda378a3) | 2026-11-05 | První řady doporučení z TMDB s náhodným výběrem a šifrovaným klíčem. |
| [v1.12.1](https://github.com/Croden/TizenPrehrajTo/commit/4813a387db779e8b8632338b4ee5e543a23346d5) | 2026-11-05 | Zvýraznění aktuální stránky a sjednocení hlavičky. Přibyl lokální náhled přes proxy. |
| [v1.12.0](https://github.com/Croden/TizenPrehrajTo/commit/8c9fed58fd9ecd672df10b08b21bee0019bb1067) | 2026-11-02 | Ovládání stránkování hledání, sjednocení tlačítek a oprava titulků. |
| [v1.11.1](https://github.com/Croden/TizenPrehrajTo/commit/79e0b37895f9f312c9af80f6d9fef7e78d57db39) | 2026-10-08 | Oprava opakovaného přepínání oblíbených a skrývání dialogu seznamů. |
| [v1.11.0](https://github.com/Croden/TizenPrehrajTo/commit/6be94444c8fccdd62d55c980aada9358af2fbc0d) | 2026-10-07 | Přepínání oblíbených jedním stiskem a návrat na první návrh hledání. |
| [v1.10.0](https://github.com/Croden/TizenPrehrajTo/commit/d7bfe82aa589e94125239b0619624373aa2019aa) | 2026-10-06 | Samostatný našeptávač pro TV, žluté tlačítko filtrů a pět karet na řádku. |
| [v1.9.0](https://github.com/Croden/TizenPrehrajTo/commit/3632b5fbb300ed5fe30ec93c8bde04c24bb3e471) | 2026-10-06 | Zvýraznění časového filtru, výběr návrhů šipkami a trvale viditelné přepínače stránek. |
| [v1.8.1](https://github.com/Croden/TizenPrehrajTo/commit/4b31fd27270e911e50289dc200f559fe311d6488) | 2026-10-03 | Přesun srdíčka mezi štítky a časových filtrů vedle přepínače. |
| [v1.8.0](https://github.com/Croden/TizenPrehrajTo/commit/68756f43e8cbfcf038b39c155640d8f7913e0c36) | 2026-10-03 | Ovládací lišta při pauze a posunu, stránkování sledovaných videí a navigace k srdíčkům. |
| [v1.7.0](https://github.com/Croden/TizenPrehrajTo/commit/639fd7b10327b94dfff70a7bda0e396c2b8c35f8) | 2026-10-03 | Přepínání oblíbených a sledovaných videí, skrytí ovládacích prvků přehrávače. |
| [v1.6.0](https://github.com/Croden/TizenPrehrajTo/commit/59bdf834c7b9cce8ca885c4c12628a91ef703d95) | 2026-10-03 | Přepínání zvukových stop a titulků tlačítky Channel s hlášením na obrazovce. |
| [v1.5.1](https://github.com/Croden/TizenPrehrajTo/commit/6b6a0c8d0da3ed50e8f351541a6f3544b3cc2ddc) | 2026-10-03 | Skrytí ikony HD na kartách videí. |
| [v1.5.0](https://github.com/Croden/TizenPrehrajTo/commit/f09de0547155d8a7f75bf5a271deb27eeb8fa9d2) | 2026-10-03 | Mřížka přes celou šířku a informace o videu pod náhledem. |
| [v1.4.0](https://github.com/Croden/TizenPrehrajTo/commit/1ff10d718d549c58d8feeb912722f8a50241e6ca) | 2026-10-03 | Vycentrovaná mřížka oblíbených se šesti kartami v řadě a omezení probliknutí webu. |
| [v1.3.0](https://github.com/Croden/TizenPrehrajTo/commit/0e25eca58de6b6947f7751b4e689860fd29a4c54) | 2026-10-03 | Úklid bočního panelu a tlačítka pro prodloužení. Zpět nejdřív opustí vyhledávací pole. |
| [v1.2.0](https://github.com/Croden/TizenPrehrajTo/commit/b2576635e270fede7fc1f37cb5053a7a608c08ed) | 2026-10-03 | Navigace po řádcích, širší rozložení a start na oblíbených. |
| [v1.1.0](https://github.com/Croden/TizenPrehrajTo/commit/c300743e7c33af6c32333822f42ce773ecc33bf4) | 2026-10-03 | Ovládání dálkovým ovladačem, rozložení pro TV a automatické přehrávání přes celou obrazovku. |
| [v1.0.0](https://github.com/Croden/TizenPrehrajTo/commit/620bfd0dc46aa82783a1c9509178b4a198ea118a) | 2026-10-03 | První modul TizenBrew pro prehrajto.cz. |
