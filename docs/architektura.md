# Architektura

Aplikace rozšiřuje existující web prehrajto.cz. Hostitelská stránka dodává přihlášení, vyhledávací pole, výsledky, srdíčka a přehrávač. Mod nad jejich DOM staví rozhraní ovladatelné televizním ovladačem. Vue se týká vyhledávací komponenty hostitelské stránky. Samotný mod pracuje s DOM přes TypeScript a obejde se bez běhové závislosti na Vue či Svelte. Přepis do Svelte by ponechal načítání obrázků, zpracování výsledků webu i omezení prohlížeče na straně aplikace.

## Co upravovat

| Oblast | Vstupní místo | Související testy |
| --- | --- | --- |
| Spuštění a odhalení stránky | [main.ts](../src/main.ts), [lifecycle.ts](../src/core/lifecycle.ts) | dev, launch, restore |
| Klávesy, fokus, scroll | [core](../src/core/) | remote, scroll, webos, android |
| Režim doporučení a jazyka | [profile.ts](../src/core/profile.ts), [profileSwitch.ts](../src/features/profileSwitch.ts) | profile, unit/domain, unit/detection |
| Změny DOM hostitele | [observeLayout.ts](../src/features/observeLayout.ts), [layout.ts](../src/features/layout.ts) | ui, recycling, bestfav |
| Řady, sezóny, karty, návrat z hledání | [recommendations](../src/features/recommendations/) | reco, restore, recycling, season, performance |
| Seriály, řady, epizody a pokračování | [katalog](../src/services/seriesCatalog.ts), [detail a hledání](../src/features/series/), [párování](../src/domain/series.ts), [historie](../src/services/seriesHistory.ts) | series, unit/series, dev |
| Řada Pro vás | [výběr filmů](../src/domain/personal.ts), [dotazy TMDB](../src/services/personal.ts), [historie](../src/features/favorites/history.ts) | personal, unit/personal |
| Výběr titulu, verze a parsování titulků | [domain](../src/domain/) | unit/domain, unit/detection |
| Hledání a práce s oblíbenými | [search](../src/features/search/), [favorites](../src/features/favorites/) | movie, bestfav, badges, personal |
| Názvy a dostupnost filmu | [movieTitles.ts](../src/services/movieTitles.ts), [availability.ts](../src/services/availability.ts), [availabilityCache.ts](../src/services/availabilityCache.ts) | bilingual, detection, badges, scrape |
| Síť, fronty, cache | [services](../src/services/), [storage.ts](../src/core/storage.ts) | scrape, badges, unit/storage |
| Přehrávač, zvuk a titulky | [player](../src/features/player/) | remote, subs, detection, webos |
| Styly obrazovek | [styles](../src/styles/) | ui, movie, season |

## Od sestavení k prvnímu fokusu

[build.js](../build.js) přeloží jednotlivé TypeScript moduly do syntaxe ES5 a Rollup je propojí do jediné okamžitě volané funkce. Do ní vloží styly v explicitním pořadí a obsah `src/tmdbKey.enc`. Při přidání nového CSS souboru doplň seznam `styles` v buildu. Prázdné uživatelské soubory `src/userStyles.css` a `src/customJs.ts` jsou vyhrazeny uživateli.

[Kontroly kompatibility](../scripts/compatibility.js) parsují celý výstup v režimu ES5 a hlídají vybrané nepodporované CSS konstrukce. ESLint omezuje novější API. Při použití nové webové funkce vždy zvaž dostupnost na TV. Překlad syntaxe neinstaluje chybějící webová API. Typovou kontrolu provádí samostatný příkaz `npm run check`.

1. Vstupní ochrana vynechá iframe a opakované spuštění. Mod hned nastaví tmavý motiv, skryje původní stránku během načítání a vloží CSS.
2. Po vytvoření DOM vybere režim podle URL a struktury stránky. Zaregistruje navigaci, přehrávač nebo chování seznamů. Při návratu z hledání má uložená pozice přednost před běžným startem.
3. Před odhalením proběhne kontrola rozložení. Čekání má horní mez 1,5 s, u doporučení 3 s. Pozdější změny hlavičky, výpisu a srdíček sleduje `MutationObserver`. Související úpravy se provedou jednou v následujícím snímku. Během vlastních úprav je pozorovatel odpojen.
4. Navigace v mřížce přečte obdélníky kandidátů jednou na stisk. Řazení i výběr cíle využijí stejná data. Další stisk zohlední změny rozložení webu.

## Doporučení

Konfiguraci tvoří [rows.ts](../src/features/recommendations/rows.ts). Každá skupina má osm řad. Při návratu se nejprve načte jen uložená skupina. Další stránky potřebné pro návrat k posteru se načítají po dokončení předchozího požadavku. Ruční otevření i zavření zruší čekající obnovu fokusu.

- `row.movies` uchovává údaje o filmech. `row.views` mapuje indexy v aktuálním okně na skutečné kotvy. Okno má nejvýše 16 sousedů na každou stranu. Při přiblížení k okraji se posune a uvolněné prvky dostanou nový obsah. Šířku vynechaných karet vlevo nahradí `.pt-reco-spacer`.
- [virtualization.ts](../src/features/recommendations/virtualization.ts) řídí okno a obrázky. [card.ts](../src/features/recommendations/card.ts) obnovuje odkaz, texty, obrázek, srdíčko i štítky. Události jsou registrované na pásu řady.
- Síťová odpověď se vztahuje k filmu. Pro aktualizaci dostupnosti používej `forEachAvailCard` podle `availKey(movie)` z [modulu stavu](../src/features/recommendations/state.ts). Uložená reference na původní kotvu může mezitím ukazovat na jiný film. `allRecoCards()` vrací jen aktuálně připojené kotvy.
- Obrázky se načítají pro viditelné a blízké řady s rezervou 500 px. Kolem fokusu se připraví až deset sousedů na každou stranu, u širokých pět. Pozadí čeká 150 ms a kontrola dostupnosti 300 ms.
- Úložiště dostupnosti slučuje zápisy po dobu 100 ms. Při skrytí nebo opuštění stránky se zbývající změny zapíší hned. Výsledky lze během čekání číst z paměti.

Podrobnosti o jednotlivých funkcích a pravidlech ukládání jsou v [popisu chování](chovani.md). [Průvodce vývojem](README.md) obsahuje postupy měření a testování.
