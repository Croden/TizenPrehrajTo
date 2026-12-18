# Chování aplikace

[Architektura](architektura.md) ukazuje, kde měnit jednotlivé funkce. Tento přehled popisuje, co zachovat při úpravách a co ověřit na TV.

## Start a ovládání

Při spuštění na oblíbených se otevřou Doporučení. `pt-launched` v sessionStorage rozliší další otevření v téže relaci. Přesměrování z hlavní stránky na oblíbená má 15sekundovou pojistku pro nepřihlášeného uživatele.

Šipka dolů u vyhledávacího pole přesune fokus do vlastní kopie našeptávače. Zpět z pole vybere první návrh, pokud existuje. Zpět ze seznamu vrátí fokus do pole. U videa jde šipka dolů nejprve na srdíčko, pokud existuje. Při úpravách `tidyFavoritesLayout` vždy prověř, že se v hlavní části stránky neztratí vlastní prvky modu včetně `#pt-reco` a historie.

## Dětský režim a režim pro dospělé od 1.23.0

Z konce vyhledávacího pole vede šipka doprava na přepínač. OK mění režim, doleva nebo Zpět vrací fokus do pole. Svislá navigace přepínač přeskakuje. Volba se ukládá do `tizenprehrajto.profile` v localStorage jako `kids` nebo `adult`. Bez uložené volby se použije dětský režim s původními řadami.

Režim pro dospělé nabízí mimo jiné sci-fi, horory, krimi, thrillery a dramata. Oba režimy mají dvě skupiny po osmi řadách a sezónní vánoční scénu. Změna hned obnoví nabídku nebo výběr nejlepší verze. Když se režim změnil během hledání, návrat do doporučení otevře první řadu. Režimy upravují doporučení a jazykovou preferenci. Dětský režim nezamyká obsah webu ani nefiltruje věkovou přístupnost.

## Doporučení od 1.13.0

[Konfigurace řad](../src/features/recommendations/rows.ts) definuje 16 řad ve dvou skupinách po osmi. V každé skupině jsou dvě běžné řady, zvýrazněná řada, dvě běžné, široká a další dvě běžné. Volba `shuffle` určuje počet možných počátečních stránek. Šipka dolů z poslední řady otevře další skupinu. Doprava se průběžně doplňují stránky TMDB. Podrobnosti o recyklaci karet a obrázcích popisuje [virtualizace](architektura.md#doporučení).

- Výběr označuje žlutý obrys, pozadí `#1a1a1a`, červený název `#be1e1e` a hodnocení. Velké pozadí se po 150 ms fokusu prolne přes předchozí s průhledností 0,3. Identifikátor požadavku brání přepsání novějšího pozadí opožděnou odpovědí.
- Pravý okraj ztmavuje jediný pevný prvek `#pt-reco-fade` široký 160 px přes celou výšku. Samostatné přechody po řadách by ponechaly mezery.
- Enter uloží skupinu, řadu, index filmu a náhodné začátky všech řad do `tizenprehrajto.recoPos` na šest hodin. Do `pt-search-ctx` v sessionStorage uloží film pro hledání na 30 minut. Otevře adresu `/hledej/<title>`.
- Zpět z hledání obnoví pozici při navigaci `back_forward` a ihned ji spotřebuje. Běžné načtení ji smaže. Ruční otevření přes přepínač vždy vrátí první kartu. Zpět z doporučení přejde na původní stránku.

### Vánoce od 1.19.0

Od 15. listopadu do 31. prosince včetně nahradí `RECO_SEASONAL` první řadu Rodinné za Vánoční s klíčovým slovem TMDB 207317. `restyle` dočasně přebarví řadu Nově ke zhlédnutí na šedou. Datum v testu nastavuje `window.__PT_NOW__` v milisekundách.

Od verze 1.20.0 má pás červené pozadí přes celou šířku bez zaoblení. `setupThemeRow` změří vzdálenost od levého okraje až po zobrazení řady a nastaví `.pt-reco-bleed`. Pod postery je zhruba 100 px pro [scénu](../src/features/recommendations/christmas.ts) s výškou 104 px. Kopce a dráhy všech pohybujících se postav vycházejí ze stejné funkce terénu. Stromky se pohupují, pouze jeden má hvězdu a ozdoby. Sněhulák s plzeňským kulichem stojí u dárků.

[Postavy z Ballness](../src/features/recommendations/winterArt.ts) jsou samostatné vektorové kresby. V 18sekundové smyčce míček sjede na saních do 14 %, ve 22–26 % seskočí, mezi 28 a 83 % se odkutálí zpět do kopce se saněmi na provázku a do 87 % na ně znovu naskočí. Úhel natočení odlesku a stínu určuje délka dráhy dělená poloměrem. Oči zůstávají vzpřímené a sledují směr pohybu. Míček mrkne každých 3,7 s. Tučňák mezi stromky přešlapuje s malými poskoky, po 6,3 s se otočí a každých 4,1 s na 120 ms mrkne.

Animují se pouze transformace a průhlednost na HTML obalech. Sníh v pásu zůstává i po přesunu fokusu jinam. Generované styly se ukládají do `#pt-theme-css`.

## Hledání a oblíbené

### Filmová dlaždice a náhledy

Od 1.16.0 se mezi hledáním a výpisem může zobrazit `#pt-movie` s plakátem, hodnocením, délkou, žánry, popisem, režií, obsazením a pozadím. Výběr z doporučení předává ID filmu pro dotaz na detail včetně údajů o tvůrcích a hercích. Při ručním hledání musí po očištění dotazu souhlasit český nebo původní název. `layoutSettled` čeká na detail jen do limitu odhalení stránky. Šířka `calc(100% - 32px)` zarovnává dlaždici s náhledy.

Od 1.17.0 se po 250 ms na videu v oblíbených, sledovaných nebo historii hledá přes `/search/multi` vhodné pozadí. [Zpracování názvů](../src/domain/titleParser.ts) odstraňuje rok, označení dílu a údaje jako jazyk či rozlišení. Potom zkouší dotaz zkrátit nejvýše o dvě slova. Jediné slovo smí zůstat jen po odebrání čísla. Při přesné shodě rozhodne rok a počet hlasů. Nenalezený film pozadí skryje. Cache `tizenprehrajto.tmdbVideo2` drží i neúspěšné výsledky, nejvýše 400 položek. Při změně algoritmu zvyš verzi klíče.

U videí se na fokus po 500 ms střídají náhledy načtené z `data-src`. Po opuštění se vrátí první snímek. Pokud je nad kartou myš, ovládání zůstává webu.

### Nejlepší verze a srdíčko od 1.22.0

Při hledání z posteru [výběr nejlepší verze](../src/features/search/best.ts) naklonuje vítěznou kartu na začátek. V dětském režimu má přednost český dabing a ruční hledání pořadí výsledků webu zachová. V režimu pro dospělé mají přednost české titulky podle názvu videa, poté titulky bez bližšího označení a následně dabing. Výběr se uplatní i při ručním hledání se shodou názvu a případného roku. Při stejné jazykové preferenci rozhoduje rozlišení a hodnocení. Záznamům z kina ubírá body.

Oblíbená verze dostává 10 000 bodů navíc. U stejného filmu může chybět rok, jiný rok je vyloučený. Ruční volba má přednost i přes záporné hodnocení nebo nahrávku z kina. Rozhodují normalizované odkazy uložené v `tizenprehrajto.favHrefs`. Seznam i `favTitles` se při otevření obnovují nejvýše jednou za šest hodin. První stránku lze převzít z DOM, další se načítají ve volných chvílích.

Zrcadlo `.pt-fav-mirror` nemá duplicitní identifikátory a přeposílá kliknutí originálu. Po změně originálu se aktualizuje i kopie a zachová fokus. Zaškrtnutý checkbox v dialogu znamená odebrání z oblíbených. Přidání bez dialogu i změna přes dialog ihned upraví místní seznam.

## Dostupnost a limity webu

V listopadu 2026 web umožnil přibližně 29 dotazů za klouzavých 60 sekund přihlášenému a 5 anonymnímu uživateli. [Limiter](../src/services/rateLimiter.ts) ponechává rezervu pro práci s webem a ovladačem.

| Režim | Dotazy za minutu | Z toho maximálně na pozadí | Souběžně |
| --- | ---: | ---: | ---: |
| Přihlášený | 20 | 16 | 2 |
| Anonymní | 5 | 3 | 1 |

Fokus má přednost a může použít celý limit. Další stránky oblíbených čekají na prázdnou frontu pozadí. Po 429 se pokus z okna odečte a následuje pauza od 10 sekund s postupným zdvojnásobením do 60 sekund. Chybějící kontejner výpisu znamená omezení webu. Prázdný výpis s kontejnerem se před uložením ověří ještě jednou. Při ručním hledání se omezení projeví zprávou s odpočtem. Testy zkracují čas přes `window.__PT_SCRAPE__`, diagnostiku fronty zapne hodnota `1` v `tizenprehrajto.debug`.

Dostupnost se ukládá do `tizenprehrajto.avail5` pod klíčem `rok|název` s limitem 4 000 položek. Na pozadí se hledají pouze dosud neověřené letošní filmy. Po 300 ms fokusu se zjišťují i starší tituly a znovu kontrolují nedostupné filmy nebo filmy bez dabingu po uplynutí dne. Výsledek s dabingem se automaticky neobnovuje. Šedý puntík značí neznámý stav a žlutý probíhající dotaz. Po dokončení puntík zmizí.

## Přehrávání a titulky

První událost `play` uloží video do historie, která drží posledních 20 položek. Pauza a posun o deset sekund zobrazí ovládací lištu. Channel nahoru cyklí zvukové stopy, Channel dolů titulky včetně vypnutí.

Od 1.16.0 mod stahuje titulky sám, protože některé TV nepřehrají nativní VTT z jiné domény. Zdroje hledá ve `window.sources.tracks`, `window.tracks` a prvcích `track`. VTT a SRT čte jako UTF-8 se zálohou Windows-1250. Podle `currentTime` kreslí text do `#pt-subs` a vypíná souběžné stopy webu. Zachovej velikost 36 px, bílou barvu, tmavý obrys a jemné podložení. Text vytvářej přes DOM pouze se značkami `i`, `b` a `u`. Obsah souboru titulků nikdy nevkládej přes `innerHTML`.

[Průvodce vývojem](README.md) · [Platformy](platformy.md) · [Historie verzí](../CHANGELOG.md)
