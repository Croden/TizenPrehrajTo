# Vývoj TizenPrehrajTo

[Architektura](architektura.md) · [Chování funkcí](chovani.md) · [TV platformy](platformy.md) · [Vydávání](vydani.md) · [Historie verzí](../CHANGELOG.md)

## První spuštění

Z kořene repozitáře spusť `npm ci` a `npm run dev:offline`. Doporučené prostředí je Node.js 22.13+ a Chrome. Testy hledají Chrome v `/usr/bin/google-chrome`. Cestu lze změnit proměnnou `CHROME`.

V [náhledu TV](http://127.0.0.1:3004/__tv) procházej postery šipkami, potvrzuj Enterem a vracej se Esc. PageUp a PageDown zastupují přepínání zvuku a titulků. F1 až F4 ovládají přehrávání, zastavení a posun. Rám má výchozí rozlišení 1920 × 1080. Rozměry lze změnit pomocí `/__tv?w=1920&h=1080`.

| Režim | Adresa | Zdroj dat |
| --- | --- | --- |
| `npm run dev:offline` | [Port 3004](http://127.0.0.1:3004/__tv) | Lokální HTML, katalog a ilustrační obrázky, bez přehrávání videí |
| `npm run dev` | [Port 3003](http://127.0.0.1:3003/__tv) | Proxy prehrajto.cz, skutečné TMDB a obrázky |
| `npm start` | [Port 3003](http://127.0.0.1:3003/__tv) | Jednorázové sestavení a proxy s běžnou heslovou bránou |

Oba režimy `dev` sledují změny TypeScriptu i CSS. Po úspěšném sestavení se stránka automaticky načte znovu. Při chybě zůstane poslední funkční verze. Port lze změnit proměnnou `PORT`. Pro rychlou kontrolu jednotlivých obrazovek otevři přímo [oblíbená](http://127.0.0.1:3004/oblibena-videa/?favorites), [sledovaná](http://127.0.0.1:3004/profil/prave-sledovana-videa) nebo [hledání](http://127.0.0.1:3004/hledej/Shrek%202).

Přihlášení na prehrajto.cz a přístup k TMDB jsou samostatné. Živý vývojový server načte `TMDB_API_KEY` z lokálního `.env` a přidá ho až při volání TMDB z Node. Prohlížeč komunikuje s lokálním `/__tmdb/`. Bez souboru nebo klíče se použije běžná brána. Proxy poslouchá na loopbacku, upravuje hlavičky pro iframe a cookies a patří jen na vývojový počítač. Produkční sestavení nikdy nečte `.env`.

## Testovací smyčka

| Příkaz | Co prověří |
| --- | --- |
| `npm test` | Vitest, čisté funkce, úložiště, limity dotazů, kontrola syntaxe a stylů |
| `npm run check` | TypeScript ve striktním režimu a ESLint nad `src` |
| `npm run build` | Sestavení jediného ES5 skriptu včetně CSS a šifrovaného řetězce |
| `npm run test:ui -- test_restore test_recycling` | Výběr scénářů Playwrightu po novém sestavení |
| `npm run test:ui` | Všechny scénáře UI na čtyřech pracovních procesech bez externí sítě |
| `npm run test:perf` | Dlouhé procházení a navigace ve velké mřížce |
| `npm run test:live` | První poster, název, skutečný obrázek a fokus přes TMDB s klíčem z `.env`. HTML prehrajto.cz je lokální |
| `npm run test:all` | Kontrola zdrojů, jednotkové testy, UI, výkon a živé TMDB |
| `npm run test:packages` | Sestavení a kontrola obsahu IPK a ladicího APK. Vyžaduje [nástroje pro platformy](platformy.md) |

Při změně řazení filmů spusť nejprve `npm test -- domain detection` a potom `npm run test:ui -- test_badges test_bestfav test_detection`. Při ladění celé sady použij třeba `npm run test:ui -- --workers=1 --headed`. Výstup Playwrightu při neúspěchu je v `.test-results/` nebo `.test-results-perf/`. Snímky pro filmovou dlaždici a vánoční scénu uloží `SHOT=/tmp/pt-shots npm run test:ui -- test_movie test_season` do připraveného adresáře.

[Katalog detekcí](../tests/unit/video-titles.json) obsahuje 322 odlišných veřejných názvů z výsledků prehrajto.cz z 18. 12. 2026. U každého jsou očekávané značky dostupné přímo v názvu. Jde o regresní kontrolu čtení popisů. Skutečné stopy, přepínání režimů a pokračování ověřují samostatné simulace v [test_detection.js](../tests/test_detection.js). Katalog neobsahuje odkazy na soubory a nepřibaluje se k aplikaci.

### Přidání regresního testu

1. Reprodukuj problém na nejmenší možné sadě dat. Pro čistou funkci přidej příklad do `tests/unit/`. Pro prohlížeč založ scénář v `tests/test_*.js` a použij `test`, `context(browser)` a `loadMod()` z [helper.js](../tests/helper.js).
2. Vlož data webu přes `page.route`, pro TMDB použij [lokální katalog](../tests/catalog.js). Základní trasy blokují ostatní síť. Heslo testovací brány je `test`, šifrovaná data vznikají jen v paměti.
3. Čekej na cílový stav, třeba `rowsReady(page)`, konkrétní fokus nebo obrázek. Časovače řiď přes `page.clock` nebo falešné hodiny Vitestu. Skutečné čekání ponech tam, kde se měří čas, animace nebo nepřítomnost změny.
4. Ověř viditelné chování a u složitějšího scénáře také návrat Zpět. Selhání kontrol musí skončit nenulovým kódem. Opakovatelnost ověří `--repeat-each=3`.

### Jak číst měření výkonu

[Scénář](../tests/performance.js) zpomalí CPU Chromu čtyřikrát, vypne nativní líné načítání obrázků a simuluje 500 kroků vpravo. Sleduje první fokus, požadavky na obrázky, odezvu do dalšího `requestAnimationFrame`, počet uzlů a posluchačů i JS paměť po úklidu. Klidový test sleduje vybrané dotazy nad stránkou po dobu 1,2 s. Druhý scénář měří čtení geometrie při pohybu v mřížce se 100 videi.

Při lokálním běhu na vývojovém PC bylo po 500 krocích načteno 520 filmů a v řadě zůstalo 33 DOM karet. Počet posluchačů zůstal 91. Na začátku se vyžádalo 33 posterů. V mřížce proběhlo 103 měření pro pohyb doprava a 102 pro pohyb dolů. Počty a časy porovnávej na stejném PC a se stejnou verzí prohlížeče. Interval do dalšího snímku nezahrnuje dokončení vykreslení na panelu. Rychlost dekódování obrázků, ovladač a paměť TV ověř na zařízení.
