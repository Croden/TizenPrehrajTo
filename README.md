# TizenPrehrajTo

[prehrajto.cz](https://prehrajto.cz/) upravené pro televizi: ovládání dálkovým ovladačem, nabídka filmů a seriálů a přehrávání přes celou obrazovku. Funguje na **Samsung TV (Tizen)** přes TizenBrew, na **LG TV (webOS)** a na **Android TV / Google TV** (televize, boxy, projektory) jako samostatná aplikace.

## Samsung TV (Tizen)

1. Měj na televizi nainstalovaný [TizenBrew](https://github.com/reisxd/TizenBrew).
2. V TizenBrew otevři správu modulů a přidej modul (včetně `@main` – modul se pak sám aktualizuje):

   ```
   Croden/TizenPrehrajTo@main
   ```

3. Spusť modul – otevře se prehrajto.cz připravené pro TV.

Po vydání nové verze stačí TizenBrew zavřít a znovu otevřít.

## LG TV (webOS)

1. Stáhni aplikaci: **[prehrajto-lg.ipk](https://github.com/Croden/TizenPrehrajTo/raw/main/prehrajto-lg.ipk)**
2. Nainstaluj ji do televize přes [webOS Dev Manager](https://github.com/webosbrew/dev-manager-desktop) (program pro PC):
   - **Běžná TV (bez rootu):** na [webostv.developer.lge.com](https://webostv.developer.lge.com/) si zdarma založ účet, na TV z LG Content Store nainstaluj aplikaci **Developer Mode**, přihlas se, zapni *Dev Mode Status* a TV restartuj. Pak v Developer Mode zapni *Key Server*, ve webOS Dev Manageru přidej TV (IP adresa a passphrase z aplikace Developer Mode) a nainstaluj staženou `.ipk`.
     Developer Mode platí jen omezenou dobu – v aplikaci Developer Mode ho jde prodloužit; když vyprší, televize nainstalované aplikace odebere.
   - **TV s rootem ([Homebrew Channel](https://github.com/webosbrew/webos-homebrew-channel)):** ve webOS Dev Manageru přidej TV a nainstaluj `.ipk` – bez omezení platnosti.
3. Spusť aplikaci **PrehrajTo** ze seznamu aplikací.

Nové verze si aplikace stahuje sama na pozadí a použije je při dalším spuštění, `.ipk` není potřeba kvůli každé změně přeinstalovávat.

## Android TV / Google TV

Televize, boxy a projektory s Android TV 7 a novějším (např. XGIMI Halo).

1. Stáhni aplikaci: **[prehrajto-android.apk](https://github.com/Croden/TizenPrehrajTo/raw/main/prehrajto-android.apk)**
2. Dostaň ji do zařízení jedním ze způsobů:
   - **USB flashka:** nahraj na ni `.apk`, zapoj ji do zařízení a soubor otevři ve správci souborů.
   - **Aplikace Downloader** (z Google Play): zadej do ní adresu odkazu výše.
   - **adb:** v nastavení zapni vývojářské možnosti a ladění, pak z PC `adb connect <IP zařízení>` a `adb install prehrajto-android.apk`.
3. Při instalaci systém požádá o povolení instalace z neznámých zdrojů pro aplikaci, ze které instaluješ (správce souborů / Downloader) – povol ho.
4. Spusť aplikaci **PrehrajTo** ze seznamu aplikací.

Nové verze si aplikace stahuje sama na pozadí a použije je při dalším spuštění, `.apk` není potřeba kvůli každé změně přeinstalovávat.

## Ovládání

- **Šipky** a **OK** – pohyb a výběr, **Zpět** – předchozí stránka (na oblíbených ukončí aplikaci)
- V záložce **Seriály** vyber poster nebo vyhledej seriál podle názvu. Mezi díly se posouváš **doleva a doprava** po jednom, **nahoru a dolů** po pěti. Šipkou **nahoru** z prvního řádku se dostaneš k výběru řady. **OK** na dílu vyhledá video. Při dalším otevření se vybere rozkoukaný nebo následující díl.
- **Doleva** z vyhledávacího pole přejde na **EN** nebo **CZ**, pokud má film odlišné názvy. **OK** vyhledá stejný film ve druhém jazyce.
- **Doprava** na konci vyhledávacího pole přejde na přepínač dětského a dospělého režimu. **OK** změní režim, **doleva** se vrátíš do pole.
- **Při přehrávání:** OK = pauza/přehrát, šipky doleva/doprava = převíjení, fungují i tlačítka Play/Pause, Stop a převíjení
- **Šipka nahoru** při přehrávání pustí video od začátku. Rozkoukané video jinak pokračuje pět sekund před uloženou pozicí.
- **Channel ▲** – zvuková stopa, **Channel ▼** – titulky (na Android TV přepíná titulky i tlačítko **Menu** – pro ovladače bez Channel)

Při prvním otevření záložky **Filmy** nebo **Seriály** je potřeba zadat heslo k API klíči TMDB.
