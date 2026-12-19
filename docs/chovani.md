# Chování aplikace

[Architektura](architektura.md) ukazuje, kde měnit jednotlivé funkce. Tento přehled popisuje, co zachovat při úpravách a co ověřit na TV.

## Start a ovládání

Při spuštění na oblíbených se otevřou Filmy. `pt-launched` v sessionStorage rozliší další otevření v téže relaci. Přesměrování z hlavní stránky na oblíbená má 15sekundovou pojistku pro nepřihlášeného uživatele.

Šipka dolů u vyhledávacího pole přesune fokus do vlastní kopie našeptávače. Zpět z pole vybere první návrh, pokud existuje. Zpět ze seznamu vrátí fokus do pole. U videa jde šipka dolů nejprve na srdíčko, pokud existuje. Při úpravách `tidyFavoritesLayout` vždy prověř, že se v hlavní části stránky neztratí vlastní prvky modu včetně `#pt-reco` a historie.

## Dětský režim a režim pro dospělé od 1.23.0

Z konce vyhledávacího pole vede šipka doprava na přepínač. OK mění režim, doleva nebo Zpět vrací fokus do pole. Svislá navigace přepínač přeskakuje. Volba se ukládá do `tizenprehrajto.profile` v localStorage jako `kids` nebo `adult`. Bez uložené volby se použije dětský režim s původními řadami.

Režim pro dospělé nabízí mimo jiné sci-fi, horory, krimi a thrillery. Oba režimy mají dvě skupiny po osmi řadách a sezónní vánoční scénu. Změna hned obnoví nabídku nebo výběr nejlepší verze. Když se režim změnil během hledání, návrat do doporučení otevře první řadu. Režimy upravují doporučení a jazykovou preferenci. Dětský režim nezamyká obsah webu ani nefiltruje věkovou přístupnost.

## Seriály od 1.27.0

Záložka používá stejnou navigaci mezi postery jako Filmy a dvě skupiny po osmi sekcích. Jakmile uživatel přehraje díl, nabídku otevírají Naposledy sledované seriály a z první osmičky vypadnou Skryté klenoty. [Katalog](../src/services/seriesCatalog.ts) načítá sekce souběžně, ale vybírá postery v pořadí sekcí. Tituly viditelné výše ve stejné skupině odsouvá doprava. Dětský režim z doporučení vynechává žánr Krimi podle TMDB. Ruční hledání a historie tímto filtrem neprocházejí.

Horní pole po potvrzení hledá názvy v TMDB. Zpět z výsledků vrátí nabídku seriálů. OK na posteru otevře [detail](../src/features/series/detail.ts) s řadami z TMDB. Speciály (řada 0) a budoucí řady se vynechávají. Díly se načítají jen pro vybranou řadu, náhledy pro viditelné a sousední řádky. Doleva a doprava vybírá sousední díl, na krajích celé mřížky přepíná řady. Nahoru a dolů skáče o řádek po pěti dílech. Nahoru z prvního řádku vede na výběr řady, kde doleva a doprava mění řadu a OK nebo dolů vrací výběr na díly.

Teprve OK na dílu otevře vyhledávání videa. [Párování](../src/domain/series.ts) vyžaduje shodu názvu seriálu, řady a dílu. Hledání zkouší nejdřív zápis `S01E01`, pak `1x1`. V dětském režimu má přednost český název, v dospělém původní. Automatické přepínání končí při shodě, zásahu uživatele, zapnutém filtru nebo omezení webu. Zpět vrací na seznam dílů a pak na poster. Výsledky seriálů se nezapisují do dostupnosti filmů.

[Přehled sledování](../src/services/seriesHistory.ts) uchovává na zařízení až 30 naposledy přehrávaných seriálů v každém režimu (`tizenprehrajto.series` a `tizenprehrajto.series.adult`). Do historie se přidá až přehrané video. U starších videí bez ID seriálu se stav odhaduje podle názvu z běžné historie. Po dokoukání se vybere další nedokoukaná epizoda i přes hranici řad. Při návratu bez přehrání se zachová ruční výběr.

## Filmy (dříve Doporučení)

[Konfigurace řad](../src/features/recommendations/rows.ts) definuje 16 řad ve dvou skupinách po osmi. V každé skupině jsou dvě běžné řady, zvýrazněná řada, dvě běžné, široká a další dvě běžné. Volba `shuffle` určuje počet možných počátečních stránek. Šipka dolů z poslední řady otevře další skupinu. Doprava se průběžně doplňují stránky TMDB. Podrobnosti o recyklaci karet a obrázcích popisuje [virtualizace](architektura.md#doporučení).

- Výběr označuje žlutý obrys, pozadí `#1a1a1a`, červený název `#be1e1e` a hodnocení. Velké pozadí se po 150 ms fokusu prolne přes předchozí s průhledností 0,3. Identifikátor požadavku brání přepsání novějšího pozadí opožděnou odpovědí.
- Pravý okraj ztmavuje jediný pevný prvek `#pt-reco-fade` široký 160 px přes celou výšku. Samostatné přechody po řadách by ponechaly mezery.
- Enter uloží skupinu, řadu, index filmu a náhodné začátky všech řad do `tizenprehrajto.recoPos` na šest hodin. Do `pt-search-ctx` v sessionStorage uloží film pro hledání na 30 minut. Otevře adresu `/hledej/<title>`.
- Zpět z hledání obnoví pozici při navigaci `back_forward` a ihned ji spotřebuje. Běžné načtení ji smaže. Ruční otevření přes přepínač vždy vrátí první kartu. Zpět z doporučení přejde na původní stránku.

### Pro vás od 1.25.0

Čtvrtá řada v obou režimech následuje po Nově ke zhlédnutí. Osmá je v dětském režimu Náhodný tip a v dospělém Horory.

[Výběr filmů](../src/services/personal.ts) použije dva poslední různé filmy z historie aktivního režimu a jeden další z oblíbených účtu. Nové záznamy historie obsahují při známé shodě ID filmu z TMDB. Starší položky dohledává podle očištěného názvu a roku. Výsledky dohledání uchovává sedm dní v `tizenprehrajto.movieIds` do limitu 60 položek. Pro sestavení řady se nestahují další výpisy z prehrajto.cz.

Na první stránce se [střídají](../src/domain/personal.ts) podobné filmy z TMDB s populárními, dobře hodnocenými tituly. Ty doplní i další stránky a celou řadu při prázdné historii a oblíbených. Na podobné filmy čeká řada nejvýše 1,8 sekundy. Vynechá duplicity a rozpoznané filmy z posledních 20 přehrávaných videí. V dětském režimu platí stejný výběr žánrů jako pro Náhodný tip, bez hororů. Při otevření filmu z této řady se s pozicí uloží i první stránka a seznam vynechaných filmů, aby změna historie neposunula fokus při návratu.

### Vánoce od 1.19.0

Od 15. listopadu do 31. prosince včetně nahradí `RECO_SEASONAL` první řadu Rodinné za Vánoční s klíčovým slovem TMDB 207317. `restyle` dočasně přebarví řadu Nově ke zhlédnutí na šedou. Datum v testu nastavuje `window.__PT_NOW__` v milisekundách.

Od verze 1.20.0 má pás červené pozadí přes celou šířku bez zaoblení. `setupThemeRow` změří vzdálenost od levého okraje až po zobrazení řady a nastaví `.pt-reco-bleed`. Pod postery je zhruba 100 px pro [scénu](../src/features/recommendations/christmas.ts) s výškou 104 px. Kopce a dráhy všech pohybujících se postav vycházejí ze stejné funkce terénu. Stromky se pohupují, pouze jeden má hvězdu a ozdoby. Čtyřpatrové zasněžené stromy a hvězda vycházejí z Ballness. Stromy měří 60 až 88 px, sněhulák s plzeňským kulichem 72 px. U kmene ozdobeného stromku stojí dva balíčky podle Ballness vysoké 15 a 20 px.

[Postavy z Ballness](../src/features/recommendations/winterArt.ts) jsou samostatné vektorové kresby. V 18sekundové smyčce míček sjede na saních do 14 %, ve 22–26 % seskočí, mezi 28 a 83 % se odkutálí zpět do kopce se saněmi na provázku a do 87 % na ně znovu naskočí. Úhel natočení odlesku a stínu určuje délka dráhy dělená poloměrem. Oči zůstávají vzpřímené a sledují směr pohybu. Míček mrkne každých 3,7 s. Tučňák mezi stromky přešlapuje s malými poskoky, po 6,3 s se otočí a každých 4,1 s na 120 ms mrkne.

Animují se pouze transformace a průhlednost na HTML obalech. Sníh v pásu zůstává i po přesunu fokusu jinam. Generované styly se ukládají do `#pt-theme-css`.

## Hledání a oblíbené

### Filmová dlaždice a náhledy

Od 1.16.0 se mezi hledáním a výpisem může zobrazit `#pt-movie` s plakátem, hodnocením, délkou, žánry, popisem, režií, obsazením a pozadím. Výběr z doporučení předává ID filmu pro dotaz na detail včetně údajů o tvůrcích a hercích. Při ručním hledání musí po očištění dotazu souhlasit český nebo původní název. `layoutSettled` čeká na detail jen do limitu odhalení stránky. Šířka `calc(100% - 32px)` zarovnává dlaždici s náhledy.

Od 1.26.0 vyhledá OK na posteru v dětském režimu český název a v dospělém anglický. Popisky posterů zůstanou česky. Když kontrola našla film jen pod druhým názvem, otevře se rovnou ten. Při rychlém OK před dokončením kontroly může první stránka bez odpovídající verze přejít na druhý název právě jednou. Ruční dotaz, volbu EN/CZ, filtry a stránku s omezením webu ponechá beze změny.

Od 1.25.0 se vlevo u pole nabízí [přepínač EN nebo CZ](../src/features/search/language.ts), pokud se názvy liší. U anglického originálu použije původní název, jinak načte anglický detail stejného filmu. Z výsledků se šipkou nahoru vybere text v poli. Doleva přejde na jazyk, doprava na režim. Při úpravě dotazu ovládají šipky nejdřív kurzor. OK na jazyku zachová ID filmu, rok i oba názvy v kontextu hledání. Přepnutí nahradí aktuální stránku, takže po libovolném počtu přepnutí stačí jedno Zpět k návratu na poster.

Od 1.17.0 se po 250 ms na videu v oblíbených, sledovaných nebo historii hledá přes `/search/multi` vhodné pozadí. [Zpracování názvů](../src/domain/titleParser.ts) odstraňuje rok, označení dílu a údaje jako jazyk či rozlišení. Potom zkouší dotaz zkrátit nejvýše o dvě slova. Jediné slovo smí zůstat jen po odebrání čísla. Při přesné shodě rozhodne rok a počet hlasů. Nenalezený film pozadí skryje. Cache `tizenprehrajto.tmdbVideo3` drží i neúspěšné výsledky, nejvýše 400 položek. Při změně algoritmu zvyš verzi klíče.

U videí se na fokus po 500 ms střídají náhledy načtené z `data-src`. Po opuštění se vrátí první snímek. Pokud je nad kartou myš, ovládání zůstává webu.

### Rozpoznání verze od 1.24.0

Název, rok a epizody zpracovává [titleParser.ts](../src/domain/titleParser.ts). Rok v závorce má přednost. Číslo na začátku názvu může označovat samotný film. „1917 (2019)“ proto znamená film 1917 z roku 2019. [Párování](../src/domain/versionScoring.ts) vyžaduje shodu českého, původního nebo známého alternativního názvu. Při hledání má detail z TMDB ve stejné odpovědi i alternativní názvy pro Česko, Slovensko, USA a Británii. Rok sám nestačí. Starší film může mít rok posunutý o jeden rok nebo neuvedený. Nové filmy potřebují rok. Seriálové díly, trailery a bonusy se do dostupnosti filmu nezapočítají.

Pokud známe délku z TMDB, běžná verze musí trvat přibližně 65 až 145 % uvedené délky. Jinak při známé délce souboru platí minimum 40 minut. Reálné délky porovnáváme v sekundách. Při neznámé délce souboru se toto kritérium vynechá.

[Údaje o verzi](../src/domain/videoInfo.ts) jsou odhady z názvu. CZ u titulků samo o sobě neznamená český zvuk. U dabingu rozlišujeme výslovně označené oficiální, amatérské a AI verze. Technický popisek může uvádět rozlišení, zdroj, kodek, HDR, 3D, zvuk, edici a druh titulků. Přibližný celkový datový tok vychází z velikosti souboru a délky. Dvě selhání dekódování nebo nepodporovaného zdroje ve stejném formátu sníží jeho skóre na tomto zařízení na 30 dní. Klíčem je kodek, rozlišení a dynamický rozsah. Zaznamenává se nejvýše jedna chyba na otevření videa. Přehrání záznam smaže, chyby sítě se nepočítají.

### Nejlepší verze a srdíčko od 1.22.0

Při hledání z posteru [výběr nejlepší verze](../src/features/search/best.ts) naklonuje vítěznou kartu na začátek. V dětském režimu má přednost český dabing a ruční hledání pořadí výsledků webu zachová. V režimu pro dospělé mají přednost české titulky podle názvu videa, poté titulky bez bližšího označení, slovenské titulky a následně dabing. Výběr se uplatní i při ručním hledání se shodou názvu a případného roku. Při stejné jazykové preferenci rozhoduje rozlišení a hodnocení. Záznamům z kina ubírá body.

Výsledky dostanou fokus při odhalení stránky až po výběru nejlepší verze. Když web později doplní nebo vymění karty nebo dorazí detail s alternativními názvy, výběr se přepočítá i po automatické změně jazyka. Doporučená karta převezme fokus jen do první akce uživatele.

Oblíbená verze dostává 10 000 bodů navíc. U stejného filmu může chybět rok, jiný rok je vyloučený. Ruční volba má přednost i přes záporné hodnocení nebo nahrávku z kina. Rozhodují normalizované odkazy uložené v `tizenprehrajto.favHrefs`. Seznam i `favTitles` se při otevření obnovují nejvýše jednou za šest hodin. První stránku lze převzít z DOM, další se načítají ve volných chvílích.

Zrcadlo `.pt-fav-mirror` nemá duplicitní identifikátory a přeposílá kliknutí originálu. Po změně originálu se aktualizuje i kopie a zachová fokus. Zaškrtnutý checkbox v dialogu znamená odebrání z oblíbených. Přidání bez dialogu i změna přes dialog ihned upraví místní seznam.

## Dostupnost a limity webu

V listopadu 2026 web umožnil přibližně 29 dotazů za klouzavých 60 sekund přihlášenému a 5 anonymnímu uživateli. [Limiter](../src/services/rateLimiter.ts) ponechává rezervu pro práci s webem a ovladačem.

| Režim | Dotazy za minutu | Z toho maximálně na pozadí | Souběžně |
| --- | ---: | ---: | ---: |
| Přihlášený | 20 | 16 | 2 |
| Anonymní | 5 | 3 | 1 |

Fokus má přednost a může použít celý limit. Další stránky oblíbených čekají na prázdnou frontu pozadí. Po 429 se pokus z okna odečte a následuje pauza od 10 sekund s postupným zdvojnásobením do 60 sekund. Chybějící kontejner výpisu znamená omezení webu. Prázdný výpis s kontejnerem se před uložením ověří ještě jednou. Při ručním hledání se omezení projeví zprávou s odpočtem. Testy zkracují čas přes `window.__PT_SCRAPE__`, diagnostiku fronty zapne hodnota `1` v `tizenprehrajto.debug`.

[Kontrola dostupnosti](../src/services/availability.ts) používá stejné pořadí názvů jako OK. Každý dotaz na výpis prochází limiterem. Stačí první odpovídající verze bez ohledu na jazyk zvuku a titulků. Jen když se nenajde, přijde na řadu druhý název. Shodné názvy se hledají jednou. [Anglické překlady](../src/services/movieTitles.ts) neanglických originálů se získávají z TMDB až při potřebě, udržuje se nejvýše 400 záznamů po 30 dní v `tizenprehrajto.englishTitles`. Při nedostupném překladu zůstane české hledání funkční.

[Uložená dostupnost](../src/services/availabilityCache.ts) má v `tizenprehrajto.avail5` limit 4 000 položek. Klíčem je `tmdb:<id>`, staré záznamy `rok|název` lze dál číst. Každé ID pojme výsledky pro oba dotazy včetně času kontroly. Starší negativní výsledek českého hledání vyžaduje ověření odlišného anglického názvu. Nové výsledky obsahují počet použitelných verzí, údaje o jazyku, nejlepší známé odkazy pro oba režimy a dostupné údaje z detailu. Shody v běžném otevřeném hledání cache aktualizují bez nového dotazu. Při výslovné zprávě o smazání uloženého videa se jeho záznam zneplatní.

Na pozadí se vyhledávají jen dosud neověřené letošní filmy. Přepnutí režimu zruší čekající kontroly předchozí nabídky. Po 300 ms fokusu se zjišťují i starší tituly. Bez preferované verze se při fokusu kontrola opakuje po dni, s ní po 60 dnech. Šedý puntík značí neznámý stav a žlutý probíhající dotaz.

Při fokusu je přímo v pravém horním rohu posteru před hvězdičkou žlutý štítek nejlepší známé verze (4K, FHD, HD, SD nebo KINO). Neznámá kvalita se nezobrazuje. Pásky upozorňují na nedostupnost, špatnou kvalitu, slovenštinu nebo chybějící češtinu. Dětský režim upozorňuje na chybějící dabing, dospělý na pouhý dabing. Nejistý jazyk kategorické tvrzení potlačí. Štítek „Doporučené“ vyžaduje trend týdne, hodnocení alespoň 7 a preferovaný jazyk podle režimu.

## Přehrávání a titulky

Historie uchovává 20 posledních videí pro každý režim. Původní `tizenprehrajto.history` zůstává dětskému režimu, dospělý používá `tizenprehrajto.history.adult`. Pozice se ukládá při přehrávání po 15 sekundách, při pauze, dokončení, skrytí a opuštění stránky. Od 20 sekund do 95 % délky video pokračuje s pětisekundovým přesahem. Šipka nahoru ho vrátí na začátek. Dokoukané video se příště spustí od začátku.

[Volba stop](../src/domain/tracks.ts) využívá dostupné zvukové a titulkové stopy. Dětský režim vybírá češtinu, případně slovenštinu, a u těchto zvukových stop ponechá jen vynucené titulky. Dospělý preferuje originální zvuk s českými, případně slovenskými titulky. Bez vhodných titulků volí český zvuk, je-li k dispozici. Výběr Channel nahoru a dolů má přednost. Volby jsou v `tizenprehrajto.tracks` pro konkrétní režim a cestu videa, nejvýše 120 položek. Při výpadku automaticky vybraných titulků se vyzkouší další vhodná možnost.

Od 1.16.0 mod stahuje titulky sám, protože některé TV nepřehrají nativní VTT z jiné domény. Zdroje hledá ve `window.sources.tracks`, `window.tracks` a prvcích `track`. VTT a SRT čte jako UTF-8 se zálohou Windows-1250. Podle `currentTime` kreslí text do `#pt-subs` a vypíná souběžné stopy webu. Zachovej velikost 36 px, bílou barvu, tmavý obrys a jemné podložení. Text vytvářej přes DOM pouze se značkami `i`, `b` a `u`. Obsah souboru titulků nikdy nevkládej přes `innerHTML`.

[Průvodce vývojem](README.md) · [Platformy](platformy.md) · [Historie verzí](../CHANGELOG.md)
