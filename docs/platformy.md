# Televizní platformy

Stejný [mod](architektura.md) běží ve třech obalech. Logika obrazovek patří do modulu. Rozdíly v klávesách a ukončení aplikace soustřeď v [platform.ts](../src/core/platform.ts).

## Samsung Tizen

TizenBrew čte z kořenového `package.json` položky `packageType`, `main`, `websiteURL` a `keys`. Do otevřené stránky vloží `dist/userScript.js`. Na Samsungu QE100QN80F uživatel používá TizenBrewInstaller a smart ovladač. Běžné ovládání musí fungovat i bez barevných tlačítek.

Při vývoji počítej s rozlišením 1920 × 1080 a minimem přibližně Chromium 47. Jde o konzervativní cíl kompatibility pro různé TV. Skutečná verze závisí na konkrétním modelu a firmwaru. Při diagnostice si poznamenej typ TV, verzi aplikace, model ovladače a konkrétní sekvenci tlačítek.

## LG webOS od 1.18.0

[Úvodní stránka](../webos/index.html) přesměruje na oblíbená videa. WebOS automaticky vloží do každé stránky aplikace soubor `webOSUserScripts/userScript.js`. [Manifest](../webos/appinfo.json) má identifikátor `com.croden.prehrajto` a `disableBackHistoryAPI` zapnuté, aby tlačítko Zpět obsloužil mod.

- `npm run build:webos` doplní verzi z `package.json` a zavolá `ares-package -n` bez minifikace. Ikony generuje `node webos/make-icons.js`.
- `IS_WEBOS` se řídí objektem `window.PalmSystem` nebo identifikací prohlížeče. Zpět používá kód 461, Channel nahoru a dolů 33 a 34. Tato dvojice se překládá pouze na LG, aby PageUp a PageDown na PC fungovaly standardně. Ukončení provádí `window.close()`.
- `RECO_INSTANT` vypíná animaci posunu řady i okna při procházení doporučení. Na Samsungu zůstává animace zapnutá. [Test LG](../tests/test_webos.js) simuluje `window.PalmSystem`.

## Android TV a Google TV od 1.21.0

Cílovým zařízením je mimo jiné projektor XGIMI Halo. [MainActivity](../android/app/src/main/java/cz/croden/prehrajto/MainActivity.java) zobrazí web ve WebView na celou obrazovku. Využívá `WebViewCompat.addDocumentStartJavaScript` omezené na origin prehrajto.cz. Pro starý WebView má zálohu v `onPageStarted` a `onPageFinished`. Otevírání nových oken je vypnuté a z identifikace prohlížeče se odstraní „Mobile“.

Obrazovka 1080p s hustotou 2× hlásí šířku 960 px. Skript `VIEWPORT_JS` vynutí šířku 1920 px. Spolu s `useWideViewPort` a `loadWithOverviewMode` tím vznikne plocha 1920 × 1080 v měřítku 0,5. Přepis `Configuration.densityDpi` WebView ignoruje.

Aktivita převádí Zpět, média a Channel na syntetické stisky s kódy Tizenu. Menu odpovídá 428 a přepíná titulky i na ovladači bez tlačítek Channel. Šipky a OK předává WebView přímo. Pro ukončení volá mod jedinou metodu mostu `window.PtAndroid.exit()`. Bez modu obslouží Zpět aktivita přes `goBack` nebo `finish`.

### Sestavení a ladění Androidu

- `npm run build:android` očekává JDK 17+, Android SDK s platformou i nástroji verze 34 v `ANDROID_HOME` nebo `~/Android/Sdk`. Projekt zachovává cílovou Javu 8 kvůli místnímu JDK bez `jlink`. Kód verze je `major * 10000 + minor * 100 + patch`. Ikonu a banner vytváří `node android/make-icons.js`.
- Vydání potřebuje původní lokální podpisové soubory v adresáři Androidu. Nikdy je nevypisuj ani neukládej do Gitu. Ladicí APK má odlišný podpis. Přechod mezi oběma instalacemi obvykle vyžaduje odinstalaci se ztrátou místních dat.
- Virtuální zařízení `pt_tv` používá Android TV 14 a 1080p. Spouští se přes `~/Android/Sdk/emulator/emulator -avd pt_tv -no-window -no-audio -gpu swiftshader_indirect`. Po přípravě zavaděče lze v `android/` použít `./gradlew assembleDebug`.
- Pouze ladicí sestavení zpřístupňuje WebView přes `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>`. Klávesy lze posílat přes `adb shell input keyevent KEYCODE_DPAD_RIGHT` a snímek získat pomocí `adb exec-out screencap -p > screen.png`.

## Společné aktualizace LG a Androidu

[Zavaděč](../webos/loader.js) vybírá novější verzi z přibaleného modu a lokální kopie v `tizenprehrajto.webosMod`. Jednou za relaci kontroluje `package.json` na jsDelivr. Novější skript po kontrole syntaxe uloží do localStorage. Projeví se při příštím načtení zavaděče. Při chybě nebo bez sítě zůstane dostupná přibalená verze. [Sestavení zavaděče](../scripts/loader.js) je pro oba obaly společné. Android jej dostává jako generovaný soubor `assets/loader.js`.

## Tmavý motiv

Web používá cookie `theme`, případně volbu `prefers-color-scheme`. Mod zapíše `theme=dark` a vynutí atribut `data-theme` při startu i po `DOMContentLoaded`. Vývojová proxy cookie doplňuje sama, proto testuj první návštěvu bez cookie také v Playwrightu.

## Kontrola před vydáním

- `npm run test:packages` sestaví IPK a ladicí APK. Z archivů přečte zavaděče a porovná je po bajtech se [společným zavaděčem](../scripts/loader.js). Kořenové instalační soubory zůstanou beze změny. Test používá Android SDK, JDK, `ar`, GNU `tar` a `unzip`.
- Na TV ověř start, podržení šipky, přechod mezi skupinami a návrat z hledání. Vyzkoušej přepnutí srdíčka v nejlepší verzi, přehrávání, pauzu, posun, zvuk, titulky a ukončení aplikace. Na LG zkontroluj okamžité posuny, na Androidu šířku stránky a Menu.
- Při další aktualizaci LG a Androidu zkontroluj i druhé spuštění po stažení nové verze z CDN.

[Průvodce vývojem](README.md) · [Vydávání](vydani.md)
