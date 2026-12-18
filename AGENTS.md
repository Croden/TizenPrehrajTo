# TizenPrehrajTo

Komunikuj vždy česky. Projekt je TizenBrew modul pro prehrajto.cz se společným kódem pro Samsung, LG webOS a Android TV. Uživatel ovládá TV šipkami, Enterem, Zpět a dostupnými mediálními klávesami. Na zařízení testuje uživatel.

## Kde začít

- [Vývoj a testy](docs/README.md) obsahují příkazy, náhledy, práci s testovacími daty a měření výkonu.
- [Architektura](docs/architektura.md) mapuje soubory na funkce a testy. [Chování funkcí](docs/chovani.md) zachycuje požadavky na fokus, řady, hledání, titulky, oblíbená a omezení webu.
- [Platformy](docs/platformy.md) popisují zavaděče, klávesy, SDK, emulátor a ověření instalací.
- [Historie verzí](CHANGELOG.md) obsahuje data a odkazy na zdrojové commity. Změny před vydáním zapisuj do části Nevydáno.

## Zásady změn

- Před úpravou chování přidej nebo uprav regresní test. Čistou logiku drž v `src/domain`, síť a fronty v `src/services`, společnou navigaci a životní cyklus v `src/core`, vlastní UI v `src/features`. Vstupem je `src/main.ts`.
- Používej TypeScript ve striktním režimu. Rollup a TypeScript v `build.js` generují jediný skript `dist/userScript.js` v ES5. Výstup neupravuj ručně. Nezaváděj framework ani běhovou závislost bez doloženého přínosu pro TV.
- CSS je rozdělené v `src/styles/`. Pořadí souborů určuje `build.js`. `src/userStyles.css` a `customJs()` v `src/customJs.ts` jsou prostor uživatele. Udržuj pouze infrastrukturu, nenavrhuj vlastní selektory ani obsah.
- U doporučení používej pro data `row.movies`, pro vykreslené prvky `row.views`. Kotvy se opakovaně používají. Výsledky dostupnosti směruj přes `forEachAvailCard` podle filmu. Do asynchronního callbacku nepřenášej starou kotvu bez kontroly jejího obsahu.
- Při úpravách stránky reaguj na změny DOM a slučuj práci do jednoho snímku. U `tidyFavoritesLayout` zachovej výjimky pro obsah modu včetně `#pt-reco`. Dávej pozor na opožděné vykreslení hlavičky, výpisů i srdíček původního webu.
- Dotazy modu na výpisy prehrajto.cz veď přes `scrapeAcquire`. Odpověď 429 nebo chybějící kontejner výsledků se nikdy nesmí uložit jako nedostupný film. Zachovej existující klíče a význam uložených dat, případné migrace otestuj.
- Kořenové README je krátká příručka pro uživatele s instalací tří platforem a ovládáním. Vývoj, sestavení a vydávání popisuj v `docs/`.

## Kompatibilita TV

- Cílem je staré Chromium přibližně verze 47 a plocha 1920 × 1080 i na 4K panelu. Distribuovaný skript i zavaděč musí projít parserem ES5. Novější syntaxi používej pouze ve zdrojích, které build převádí. `fetch` a `crypto.subtle` jsou dostupné.
- Nepoužívej flex `gap`, `aspect-ratio`, CSS proměnné, `:focus-within`, `:is()`, `:where()` ani `:has()`. Styluj `:hover` i `:focus`. Animuj transformace a průhlednost na HTML prvcích, nikoli uvnitř SVG.
- Na TV nelze spoléhat na `focus({preventScroll})` a volby `scrollIntoView`. Používej pomocné funkce z `core/navigation.ts` a `core/scroll.ts`, svisle posouvej okno ručně, vodorovně přes `strip.scrollLeft`. Na webOS je posun doporučení okamžitý.
- Při obsluze kláves používej `keyOf(e)`. Tizen má Zpět 10009 a Channel 427/428. Media klávesy se registrují přes `tizen.tvinputdevice` a `keys` v `package.json`. LG používá 461 a 33/34, Android překládá klávesy v aktivitě včetně Menu na 428. Nepředpokládej přítomnost barevných tlačítek.

## Tajné údaje

- Skutečný `TMDB_API_KEY` patří do ignorovaného `.env`. Nikdy nevypisuj klíč, úplnou URL s klíčem ani obsah souboru do chatu, logů, testovacích výstupů či commitů.
- `src/tmdbKey.enc` nikdy neupravuj ani nepřešifrovávej. `encrypt-key.js` spouští pouze uživatel se svým heslem. Na TV se klíč odemkne přes `#pt-reco-gate` a uloží do `tizenprehrajto.tmdbKey`. Testovací heslo `test` funguje pouze s dočasným blobem z `tests/helper.js`.
- `android/release.jks` a `android/keystore.properties` nikdy nevypisuj ani necommituj. Zachovej podpisový klíč pro návaznost aktualizací.

## Kontroly a vydávání

1. Běžné úpravy ověř přes `npm run check`, `npm test` a vybrané scénáře, například `npm run test:ui -- test_restore`. Offline pracuj přes `npm run dev:offline`, se skutečným webem přes `npm run dev`.
2. Před vydáním ověř `npm run test:all` a `npm run test:packages`. Živá kontrola vyžaduje TMDB. Kontrola balíčků sestavuje ladicí APK a IPK odděleně od instalačních souborů v kořeni.
3. Po dokončené a otestované změně postupuj podle [vydávání](docs/vydani.md), pokud uživatel neurčil jinak. Při výslovném odkladu necommituj, neměň verzi, nevytvářej tag ani nic nepublikuj. Při vydání patří do commitu také `dist/userScript.js`, `prehrajto-lg.ipk` a `prehrajto-android.apk`. Ověř skutečný obsah obou souborů na CDN.
