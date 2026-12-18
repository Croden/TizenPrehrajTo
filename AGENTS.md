# TizenPrehrajTo — instrukce pro Claude

## Co to je

TizenBrew modul (`packageType: "mods"`) wrappující https://prehrajto.cz/ pro Samsung Neo QLED QE100QN80F (Tizen) s nainstalovaným TizenBrew + TizenBrewInstaller. Mod = injektovaný JS/CSS do webu na TV. Alternativně **LG webOS** aplikace `prehrajto-lg.ipk` (viz níže) se stejným modem. Třetí varianta je **Android TV** aplikace `prehrajto-android.apk` (viz níže). Uživatel má smart ovladač (šipky, Enter, Back, media klávesy) — barevná tlačítka nejsou potřeba.

**Komunikace vždy česky.**

## Tvrdá omezení cílové platformy (staré Tizen Chromium ~47)

- **Jen ES5** v `src/userScript.js` — žádné async/await, arrow functions, template literals, let/const, spread.
- CSS: **žádný** `gap` u flexu, `aspect-ratio`, CSS proměnné, `:focus-within`, `:is()/:where()/:has()`.
- `el.focus({preventScroll})` a `scrollIntoView(options)` jsou **nespolehlivé** — vertikální scroll okna dělat ručně (`window.scrollBy/scrollTo`, viz `scrollWindowToCard`), horizontální přes `strip.scrollLeft`.
- `fetch` a WebCrypto (`crypto.subtle`) fungují.
- TV renderuje 1920×1080 i na 4K panelu.
- TV klávesy: BACK = keyCode **10009**, ChannelUp/Down 427/428, media klávesy registrované přes `tizen.tvinputdevice` (seznam v `package.json` → `keys`).
- Na PC existuje `:hover`, na TV jen `:focus` — interaktivní stavy vždy stylovat pro **obojí**.

## Struktura

- `src/userScript.js` — celý mod (ES5). Hlavní bloky: media klávesy, fokusová navigace šipkami, přepínače stránek (`.pt-switch-row`), úpravy layoutu oblíbených (`tidyFavoritesLayout` — pozor, schovává v `<main>` vše bez videí; výjimky má v podmínce, `#pt-reco` mezi nimi), stránka Doporučení, `onKeyDown`.
- `src/appStyles.css` — styly modu (tmavý motiv, pozadí `#1a1a1a`).
- `src/userStyles.css` + `customJs()` — **prostor uživatele, píše si ho sám**. Nenavrhovat mu konkrétní selektory/úpravy, dodávat jen infrastrukturu.
- `build.js` → `dist/userScript.js` (commituje se!), `npm run build`.
- `start.js` (`npm start`) — lokální dev proxy na **:3003**: přepisuje prehrajto.cz, stripuje CSP/X-Frame-Options, injektuje build; `/__tv` = iframe 1920×1080 škálovaný do okna. Klávesy v náhledu: Esc=Back, PgUp/PgDn=Channel, F1–F4 media. Restart: `fuser -k 3003/tcp; nohup node start.js > /tmp/proxy.log 2>&1 &`.
- `encrypt-key.js` — vyrábí `src/tmdbKey.enc` z `.env` (spouští jen uživatel svým heslem).
- `tests/` — Playwright testy (viz níže).
- `android/` + `build-android.js` (`npm run build:android`) → `prehrajto-android.apk` v kořeni (**commituje se**, odkaz z README). Viz sekce Android TV. `npm run build:all` = build + LG + Android.
- `webos/` + `build-webos.js` (`npm run build:webos`) → `prehrajto-lg.ipk` v kořeni (**commituje se**, odkaz z README). Viz sekce LG webOS.

## LG webOS (od v1.18.0)

- Princip (jako webosbrew/youtube-webos): `webos/index.html` jen přesměruje na `https://prehrajto.cz/oblibena-videa/`, webOS do každé stránky aplikace sám vloží `webOSUserScripts/userScript.js` = `webos/loader.js` s přibaleným `dist/userScript.js`.
- Zavaděč spustí novější z: přibalená verze / verze z CDN v localStorage `tizenprehrajto.webosMod` ({v, code}); jednou za spuštění (sessionStorage) na pozadí zkontroluje `package.json` na jsDelivr a novější `dist/userScript.js` uloží (po kontrole syntaxe) → projeví se při **dalším** spuštění. Release přes CDN tedy aktualizuje i LG; `.ipk` se přebuildí při každém release (čerstvá přibalená verze).
- `webos/appinfo.json`: id `com.croden.prehrajto`, `disableBackHistoryAPI: true` (Zpět řeší mod), verze se doplní z package.json. Balí oficiální `ares-package` (`@webos-tools/cli`, devDependency) s `-n` (bez minifikace). Ikony: `node webos/make-icons.js`.
- Klávesy LG: Zpět 461, Channel ▲/▼ 33/34 (na PC PageUp/PageDown → mapuje se **jen** na webOS, `IS_WEBOS` = `window.PalmSystem` / UA „Web0S"), media stejné jako Tizen. V `onKeyDown` vždy `keyOf(e)`, ne `e.keyCode`. Ukončení na webOS `window.close()`.
- LG je pomalejší: v doporučeních se posun mezi postery **neanimuje** (`RECO_INSTANT = IS_WEBOS` – řada i okno rovnou skočí); Samsung a prohlížeč animují dál.
- Na LG TV testuje uživatel; v Playwrightu se webOS simuluje `window.PalmSystem = {}` (`test_webos`).

## Android TV (od v1.21.0)

- `android/` = malý Gradle projekt (Java, jedna aktivita `MainActivity` s WebView přes celou obrazovku, `androidx.webkit`). Cíl mj. projektor **XGIMI Halo** uživatele (ovladač bez media/Channel kláves).
- Mod se vkládá při startu dokumentu (`WebViewCompat.addDocumentStartJavaScript`, jen origin prehrajto.cz; starý WebView → záloha v `onPageStarted/Finished`). V `assets/loader.js` je **stejný zavaděč jako na LG** (`webos/loader.js` + přibalený `dist/userScript.js`, generuje `build-android.js`, gitignored) → release přes CDN aktualizuje i Android.
- **Šířka stránky:** Android TV má při 1080p hustotu 2× → `device-width` 960 px. Aplikace proto při startu dokumentu přepisuje `meta viewport` na `width=1920` (`VIEWPORT_JS` v Javě) + `useWideViewPort`/`loadWithOverviewMode` → stránka 1920×1080 v měřítku 0,5. Přepis `Configuration.densityDpi` WebView ignoruje (vyzkoušeno).
- **Klávesy překládá aktivita** (`dispatchKeyEvent` → syntetický `keydown` s kódy Tizenu): Zpět 10009, média, Channel ▲/▼ 427/428, **Menu = 428 (titulky)**. Šipky a OK předává WebView sám (37–40, 13). Na stránce bez modu (chyba, cizí web) řeší Zpět aplikace (`goBack`/`finish`).
- Mod: `IS_ANDROID` = existuje most `window.PtAndroid` (jediná metoda `exit()`), `exitApp()` ho volá. Vyskakovací okna se zahazují (`onCreateWindow` → false), z UA se odstraňuje „Mobile".
- **Build:** potřebuje Android SDK (`ANDROID_HOME`, výchozí `~/Android/Sdk`; platforma 34, build-tools 34) a **podpisový klíč** `android/release.jks` + `android/keystore.properties` (gitignored, **nikdy nevypisovat ani necommitovat**; bez stejného klíče nejde nainstalovat aktualizace přes starou verzi). Místní JDK nemá `jlink` → projekt cílí na Javu 8 (nezvyšovat). `versionCode` = major·10000 + minor·100 + patch.
- **Emulátor:** AVD `pt_tv` (Android TV 14, 1080p): `~/Android/Sdk/emulator/emulator -avd pt_tv -no-window -no-audio -gpu swiftshader_indirect`, ladicí build `cd android && ./gradlew assembleDebug` (jen ten má zapnuté ladění WebView → `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>` a CDP), klávesy `adb shell input keyevent KEYCODE_…`, obrazovka `adb exec-out screencap -p`. Ladicí a release build mají jiný podpis – před instalací druhého odinstalovat.
- Ikony: `node android/make-icons.js` (ikona + banner 320×180 pro domovskou obrazovku TV).

## Tmavý motiv webu

Web bere motiv z cookie `theme` (server → `<html data-theme>`), bez ní skript webu rozhoduje podle `prefers-color-scheme` – na TV vycházel světlý. Mod proto při startu nastaví cookie `theme=dark` a atribut `data-theme="dark"` (`forceDarkTheme`, znovu po DOMContentLoaded). Dev proxy cookie doplňuje taky, takže v náhledu se chyba neprojeví.

## TMDB klíč — bezpečnost

- Skutečný klíč je jen v `.env` (gitignored). **Nikdy ho nevypisovat** — do chatu, logů, testovacích výstupů, commitů.
- V repu je jen šifrovaný blob `src/tmdbKey.enc` (PBKDF2-SHA256 120000 iterací → AES-256-GCM; blob = salt16+iv12+ct+tag16, base64). Heslo zná jen uživatel, **blob v repu nikdy neměnit ani nepřešifrovávat**.
- Na TV se klíč odemkne heslem (brána `#pt-reco-gate`) → localStorage `tizenprehrajto.tmdbKey`.
- Testy si vyrábí **vlastní blob v paměti** s heslem `test` (viz `tests/helper.js`) — committed blob a skutečné heslo se netestují.

## Stránka Doporučení (od v1.13.0)

Netflix-style řady filmových posterů z TMDB API (v3, `api_key` v query, `language=cs-CZ`). Konfigurace řad v `RECO_ROWS` (16 řad; `shuffle: N` = náhodná startovní stránka 0..N-1, `boxed` = červený box, `wide` = postery na šířku). Skupiny po `RECO_GROUP_SIZE = 8` (`.pt-reco-group`) v rytmu 2 běžné · červená · 2 běžné · na šířku · 2 běžné; další skupina se líně donačítá při přechodu dolů z poslední řady. Infinite loading doprava. Fokusovaná karta: žlutý outline, pozadí `#1a1a1a`, **červený nadpis `#be1e1e`**, rating badge, velký backdrop za obsahem (crossfade vrstvy + token proti rychlému přepínání, opacity 0.3). Enter na kartě → uloží pozici do localStorage `tizenprehrajto.recoPos` (skupina/řada/karta + `base` všech řad, TTL 6 h) a hledá titul na `/hledej/<title>`. Po návratu **tlačítkem Zpět** (navigace `back_forward`, `isBackNavigation`) se doporučení **samo otevře na uložené kartě** (`restoreRecoFocus` donačte stránky řady); pozice se tím **spotřebuje** (jinak by každé další načtení oblíbených/sledovaných vracelo do doporučení) a bez Zpět se maže. Manuální klik na přepínač „Doporučení" = vždy od začátku + smazání pozice; BACK/return pozici také maže.

Tematické (sezónní) řady: `RECO_SEASONAL` – v období `from`..`to` ([měsíc, den], včetně) nahradí řadu `RECO_ROWS[replace]` (`activeRecoRows()`), mimo období je tam původní; `restyle` po dobu sezóny změní box jiné řady. Zatím Vánoce 15. 11. – 31. 12. místo „Rodinné" (TMDB klíčové slovo 207317), „Nově ke zhlédnutí" je v sezóně šedé (`boxed: 'gray'`, `.pt-reco-row--gray`, jinak červené). `theme: 'xmas'` = pás `.pt-reco-row--theme.pt-reco-row--xmas` (**nemá** třídu `--boxed`): červený `rgba(190,30,30,.5)`, **přes celou šířku až k levému kraji stránky, bez zaoblení**, dole 100 px místa na scénu. Pozadí nese `.pt-reco-bleed`, který `setupThemeRow` natáhne doleva o změřenou vzdálenost řady od kraje (jde až když má řada rozměry – volá se při stavbě, po načtení karet a v `showRecoGroup`); nadpis a strip mají `z-index: 1` nad ním. Scéna `RECO_SCENES[theme]` → `buildXmasScene` (`.pt-reco-decor`, výška `XMAS_H` = 104): kopce jako SVG z funkce terénu `xmasGround(x)`, na nich HTML „sprity" s inline SVG – všechny ve stylu „nálepky" (tmavá linka + bílý obrys: `inkLines`/`inkShape`/`inkUnderlay`): zelené stromečky bez obličeje (všechny se pohupují, hvězdu a ozdoby má **jen jeden**), sněhulák (stojí, nehýbe se), dárky a sáňkař – 18s smyčka: sjede (0–14 %), čeká (do 26 %), zvedne se a táhne saně zpět (29–84 %), sedne si. Pozice/náklon = `@keyframes pt-xmas-pos/-tilt` generované z terénu (`xmasSledCss`), střídání póz jízda/chůze je ve stejných procentech v `appStyles.css`. **Animovat jen transform/opacity na HTML prvcích, ne uvnitř SVG** (staré Chromium). `snow: true` = sníh podle pure-snow.js (`buildRecoSnow`: `RECO_SNOW_COUNT` vloček, každá vlastní `@keyframes`), v pásu běží **trvale** (uživatel nechtěl mizení při odchodu z řady). Generované CSS scény i sněhu je ve `<style id="pt-theme-css">`. Datum jde podstrčit `window.__PT_NOW__` (timestamp) – testy, náhled.

Virtualizace řad: v DOM je jen okno karet kolem fokusu (`RECO_VIRT_SIDE` na stranu, posun až u kraje okna `RECO_VIRT_SLACK`), vlevo je nahrazuje `.pt-reco-spacer` stejné šířky. Všechny karty řady jsou v `state.cards` (`card.__ptIdx`, `card.__ptState`, `strip.__ptState`) – na karty iterovat přes `allRecoCards()`, **ne** `querySelectorAll('.pt-reco-card')` (odpojené by chyběly).

Fade na pravém okraji = jeden fixní `#pt-reco-fade` (top/bottom 0, 160 px, z-index 100, vytváří `openReco`) přes všechno – **ne** `:after` po řadách (v mezerách mezi řadami zůstávaly „díry").

Na oblíbených i „právě sledovaných" (`initWatchedBackdrop`, `body.pt-watched-bg`) fokus na videu/historii (250 ms) → `videoTitleQuery` (název před rokem, před dílem seriálu `SERIES_CUT` a před prvním „šumem" cz/dabing/1080p…) → `/search/multi` (filmy i seriály) postupně s kandidáty `videoQueryCandidates` (celý název, pak bez 1–2 posledních slov; na 1 slovo jen při ubrání čísla) → `pickTitleMatch` (přesná shoda názvu, přednost rok, pak hlasy) → stejný backdrop jako v doporučeních, nenalezeno = backdrop pryč. Cache v localStorage `tizenprehrajto.tmdbVideo2` (i „nenalezeno", max. 400; při změně algoritmu zvednout verzi klíče).

Střídání náhledů videa na fokus (`initThumbRotation`, hledání + oblíbená/sledované): web to dělá jen na hover (`.video-item-thumb`, 500 ms, snímky 2+ mají `data-src`); mod na fokus dosadí `src` a střídá `display`, při blur zpět na 1. snímek; když je nad kartou myš, nechá to webu.

## Hledání – dlaždice filmu (od v1.16.0)

Na `/hledej/…` mezi vyhledáváním a výsledky `#pt-movie` z TMDB (`/movie/{id}?append_to_response=credits`): poster, název, ★, rok, délka, žánry, tagline, popis, režie, herci + backdrop (`body.pt-movie-bg`, stejný `#pt-reco-backdrop`). Z posteru doporučení jde TMDB id v kontextu hledání; ručně se dotaz očistí (`cleanMovieQuery`: rok, cz/dabing/kvalita…) a bere se jen film s **přesně stejným** názvem (jinak nic). Čeká na to `layoutSettled` (max. limit odhalení stránky). S dlaždicí (`body.pt-movie-info`) se schová nadpis s dotazem, ať je 1. řada výsledků na obrazovce; rodič je flex řádek → dlaždice má `width: calc(100% - 32px)` (lícuje s náhledy), poster je absolutní `div` s pozadím přesahující box.

## Hledání – nejlepší verze (`.pt-best`) a oblíbené (od v1.22.0)

Při hledání z posteru (kontext `pt-search-ctx`, ruční hledání beze změny) `injectBestPick` naklonuje nejlepší verzi jako první kartu. **Verze v oblíbených má přednost** (ruční korekce výběru): skóre +10000, stačí `isFavoriteVersion` (ten film, i bez roku v názvu, jen ne jiný rok; dislike/CAM nevadí), třída `pt-best--fav`. Oblíbené se poznají podle odkazu: localStorage `tizenprehrajto.favHrefs` (normalizované `normHref`) plní `loadFavorites` spolu s `favTitles` a hned i přepnutí srdíčka na TV (`autoResolveFavDialog` → `onDone(liked)` → `noteFavoriteToggle`; bez dialogu = lajk, zaškrtnutý checkbox v dialogu = odlajk). Kopie má **zrcadlo srdíčka** (`syncBestHeart`, z intervalu): kopie `.video-favorite` originálu (`clone.__ptOrig`) bez id s třídou `.pt-fav-mirror`, obnoví se při změně markupu originálu (fokus zůstane); klik (capture + `preventDefault`) se přepošle srdíčku originálu. Srdíčka, která web dokreslí i do kopie, se mažou.

## Titulky (od v1.16.0)

Stopy webu se na TV nevykreslí (UA Tizenu nemá „Chrome" → video.js použije nativní `<track>`, VTT je cross-origin bez `crossorigin` na `<video>`). Mod proto titulky stahuje sám (`window.sources.tracks` / JW `tracks` / `<track>`), parsuje VTT/SRT (UTF-8, fallback windows-1250) a kreslí do `#pt-subs` podle `currentTime`; stopy webu drží vypnuté. Značky jen i/b/u přes DOM (žádné innerHTML z titulků). ChannelDown cyklí stopy → vypnuto. Styl: 36 px, bílé s tmavým obrysem (víc text-shadow), jemné podložení.

## Scrapování prehrajto (badge, oblíbená)

- Web vrací **429 při ~10 dotazech/min**; anonymně navíc občas stránku úplně bez kontejneru výsledků (`snippet-videoListing-videoListingWrapper`) – obojí = omezení, **nikdy neukládat jako „nedostupné"**.
- Naměřeno 11/2026: **přihlášený ~29 dotazů / klouzavých 60 s**, nepřihlášený ~5; 429 se do limitu nepočítají. Všechny dotazy modu jdou přes limiter (`scrapeAcquire`): přihlášený 20/min (2 souběžně), nepřihlášený 5/min (1); třídy `user` (fokus, celý limit) / `bg` (pozadí, limit − 4 resp. 2) / `idle` (další stránky oblíbených, jen při prázdné frontě). Po 429 se dotaz z okna vyřadí, pauza 10 s (zdvojuje se, max. 60 s). Debug: `localStorage["tizenprehrajto.debug"]="1"`. Měřicí skript: dávka po 1,5 s do prvního 429 v konzoli na prehrajto.cz.
- Výsledky dostupnosti v localStorage `tizenprehrajto.avail5` (klíč `rok|název`) natrvalo, **na pozadí se nic neobnovuje** (429). Na pozadí se dohledávají jen chybějící letošní; starší jen po fokusu ≥ 300 ms. Fokus znovu ověří jen „Nedostupné“/„Bez dabingu“ starší než den — dostupný s dabingem nikdy. Puntík vlevo dole na posteru: šedý = nezjištěno, žlutý = právě se hledá.

## Testování

- **Na TV testovat nejde** — testuje uživatel a dává feedback. Před vydáním vždy ověřit Playwright testy + případně náhledem přes proxy.
- Testy (spouštět **z kořene repa**, potřebují `.env` a build v `dist/`): `test_reco` (25 – vč. virtualizace řady a fade vpravo), `test_restore` (20, bez bfcache – Zpět = `page.goBack()`), `test_scroll` (10 – vč. skoku bez animace na LG), `test_ui` (35 – načítání, hlavička, skeleton, řada na šířku, badge dostupnosti, srdíčko, plynulý scroll, Filtry), `test_launch` (12 – start do doporučení, fokus na 1. položku, redirect `/`), `test_badges` (49 – puntík stavu, obnova při fokusu, šířka karet ve hledání s 1 výsledkem, dabing vylučovací metodou, prázdné hledání se ověřuje 2×, hláška při omezeném hledání, starší filmy po fokusu, Doporučené, nejlepší verze v hledání, historie, typografie karet, pozadí dlaždice při fokusu), `test_scrape` (9 – limiter, 429, limit podle přihlášení), `test_movie` (25 – dlaždice filmu v hledání, backdrop na oblíbených/sledovaných vč. seriálů a „zašuměných" názvů, střídání náhledů; `SHOT=<adresář>` uloží screenshoty), `test_subs` (13 – vlastní titulky), `test_season` (23 – vánoční pás podle data, červený přes celou šířku, scéna pod postery, animace sáňkaře, šedé novinky, trvalý sníh; `SHOT=<adresář>`), `test_webos` (15 – zavaděč LG, klávesy LG, tmavý motiv; potřebuje `npm run build:webos`), `test_android` (8 – zavaděč v APK, ukončení přes `PtAndroid`, přepis viewportu; potřebuje `npm run build:android`), `test_bestfav` (16 – srdíčko v kopii nejlepší verze, lajk/odlajk přes zrcadlo, přednost verze z oblíbených; mock srdíček webu). Používají `executablePath: '/usr/bin/google-chrome'` a mock HTML stránek prehrajto (route intercept). Limiter dotazů se v testech zrychluje přes `window.__PT_SCRAPE__` (init script před modem).
- `test_scroll` simuluje TV vypnutím `scrollIntoView` — tak se chytají chyby staré platformy.
- Výstup testů: řádky `OK`/`FAIL` — po změně chování modu testy aktualizovat.

## Release — po každé dokončené a otestované změně rovnou vydat

Uživatel chce změny **rovnou vydávat** (testuje je pak na TV). Přesný postup:

1. Bump `version` v `package.json`.
2. `npm run build:all` (= build + `prehrajto-lg.ipk` + `prehrajto-android.apk`; dist/, .ipk i .apk se commitují).
3. `git add` + commit (zpráva `vX.Y.Z: ...`).
4. **Lightweight tag** `vX.Y.Z` na release commit (uživatel výslovně chce kompletní tagy).
5. `git push origin main vX.Y.Z`.
6. `npm run purge` (jsDelivr).
7. **OVĚŘIT CDN OBSAHEM** — purge hned po pushi může nacachovat starý obsah ("finished" ≠ čerstvé; stalo se u v1.13.1, TV se neaktualizovala):
   ```
   curl -s https://cdn.jsdelivr.net/gh/Croden/TizenPrehrajTo@main/package.json | grep version
   curl -s https://cdn.jsdelivr.net/gh/Croden/TizenPrehrajTo@main/dist/userScript.js | grep -c <novyIdentifikator>
   ```
   Když je verze stará, purge po pár sekundách **opakovat**, dokud CDN neservíruje novou.

## README

README psát pro uživatele repa, **stručně**: instalace Samsung (TizenBrew) + LG (.ipk přes webOS Dev Manager) + Android TV (.apk), krátké ovládání — **bez** výčtu funkcí a bez build/release sekcí.
