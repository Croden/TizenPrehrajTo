type Kind = 'user' | 'bg' | 'idle';
type Request = (done: (status: number) => void) => void;
let backgroundPending = () => false;

export function setBackgroundCheck(check: () => boolean) {
  backgroundPending = check;
}

// ----- limiter dotazů na prehrajto -----
// Naměřeno (11/2026): přihlášenému web povolí ~29 dotazů za klouzavých
// 60 s, nepřihlášenému jen ~5; další dostanou 429 (stránka bez
// výsledků) a do limitu se nepočítají. Mod na TV je vždy přihlášený
// (oblíbená jinak nejdou) – limit 20/min nechává rezervu pro web.
// Všechny dotazy modu proto jdou přes jeden limiter:
//   max. scrapePerMin() úspěšných za SCRAPE_WINDOW (přihlášený 20,
//     2 najednou; nepřihlášený 5, 1 najednou)
//   třídy: 'user' (fokusovaná karta) smí celý limit, 'bg' (fronta na
//     pozadí) jen limit − scrapeReserve() (4, resp. 2), 'idle' (další stránky
//     oblíbených) jen když je pozadí prázdné – na to, na co se uživatel
//     dívá, tak slot zbyde vždy
//   429: odmítnutý dotaz se z okna vyřadí, pauza od SCRAPE_MIN_PAUSE
//     (zdvojuje se při dalších 429 za sebou, max. 60 s)
// window.__PT_SCRAPE__ = {perMin, reserve, pause, concurrency, window}
// jen pro testy; localStorage 'tizenprehrajto.debug' = '1' → log do konzole.
const SCRAPE_CFG = window.__PT_SCRAPE__ || {};
const SCRAPE_LIMIT_USER = 20; // přihlášený (naměřeno ~29)
const SCRAPE_LIMIT_ANON = 5; // nepřihlášený (naměřeno ~5)
let scrapeLoggedIn: boolean | null = null;

// přihlášený = otevřená oblíbená (jinak web přesměruje) nebo v hlavičce
// chybí odkaz na přihlášení; zjišťuje se až s hotovým DOM
function isLoggedIn() {
  if (scrapeLoggedIn !== null) return scrapeLoggedIn;
  if (!document.body) return false;
  scrapeLoggedIn = location.pathname.indexOf('/oblibena-videa') === 0 ||
    !document.querySelector('a[href="#login"]');
  return scrapeLoggedIn;
}

function scrapePerMin() {
  return SCRAPE_CFG.perMin || (isLoggedIn() ? SCRAPE_LIMIT_USER : SCRAPE_LIMIT_ANON);
}

function scrapeReserve() {
  if (typeof SCRAPE_CFG.reserve === 'number') return SCRAPE_CFG.reserve;
  return scrapePerMin() >= 10 ? 4 : 2;
}

function scrapeConcurrency() {
  return SCRAPE_CFG.concurrency || (isLoggedIn() ? 2 : 1);
}
const SCRAPE_WINDOW = SCRAPE_CFG.window || 60 * 1000;
const SCRAPE_MIN_PAUSE = SCRAPE_CFG.pause || 10 * 1000;
const SCRAPE_MAX_PAUSE = 60 * 1000;
const scrapeTimes: number[] = []; // starty dotazů, které se počítají do okna
let scrapeActive = 0;
const scrapeWaiters: Record<Kind, Request[]> = { user: [], bg: [], idle: [] };
let scrapeBlockedUntil = 0;
let scrapeStreak = 0; // 429 za sebou
let scrapeTimer: number = 0;
let scrapeDebug = false;
try { scrapeDebug = localStorage.getItem('tizenprehrajto.debug') === '1'; } catch (e) {}

export function scrapeLog(...values: unknown[]) {
  if (!scrapeDebug || !window.console) return;
  const args = ['[pt-scrape]'];
  for (let i = 0; i < values.length; i++) args.push(String(values[i]));
  args.push('| okno=' + scrapeTimes.length + ' čeká user/bg/idle=' + scrapeWaiters.user.length + '/' +
    scrapeWaiters.bg.length + '/' + scrapeWaiters.idle.length);
  console.log.apply(console, args);
}

function scrapeTrim() {
  const now = Date.now();
  while (scrapeTimes.length && now - scrapeTimes[0] >= SCRAPE_WINDOW) scrapeTimes.shift();
}

// 429 na dotaz spuštěný v čase startedAt
function scrapeBlock(startedAt: number) {
  const i = scrapeTimes.indexOf(startedAt);
  if (i !== -1) scrapeTimes.splice(i, 1); // web ho nepočítá
  scrapeStreak++;
  const pause = Math.min(SCRAPE_MAX_PAUSE, SCRAPE_MIN_PAUSE * Math.pow(2, scrapeStreak - 1));
  scrapeBlockedUntil = Date.now() + pause;
  scrapeLog('429 → pauza', pause + ' ms');
}

// za kolik ms smí třída kind spustit dotaz (0 = hned)
function scrapeWaitFor(kind: Kind) {
  scrapeTrim();
  const now = Date.now();
  let wait = Math.max(0, scrapeBlockedUntil - now);
  const perMin = scrapePerMin();
  const limit = kind === 'user' ? perMin : Math.max(1, perMin - scrapeReserve());
  if (scrapeTimes.length >= limit) {
    wait = Math.max(wait, scrapeTimes[scrapeTimes.length - limit] + SCRAPE_WINDOW - now);
  }
  return wait;
}

// cb(done) se zavolá, až je slot; done(status) po dokončení dotazu
// (status 429 = odmítnuto limitem webu)
export function scrapeAcquire(cb: Request, kind: Kind = 'bg') {
  scrapeWaiters[kind || 'bg'].push(cb);
  scrapeDrain();
}

function scrapeDrain() {
  clearTimeout(scrapeTimer);
  let minWait = Infinity;
  const kinds: Kind[] = ['user', 'bg', 'idle'];
  while (scrapeActive < scrapeConcurrency()) {
    let kind: Kind | null = null;
    for (let k = 0; k < kinds.length; k++) {
      const list = scrapeWaiters[kinds[k]];
      if (!list.length) continue;
      // nečinnostní dotazy jen když pozadí nic nechce
      if (kinds[k] === 'idle' && (scrapeWaiters.bg.length || backgroundPending())) continue;
      const w = scrapeWaitFor(kinds[k] === 'user' ? 'user' : 'bg');
      if (w === 0) { kind = kinds[k]; break; }
      if (w < minWait) minWait = w;
    }
    if (!kind) break;
    const cb = scrapeWaiters[kind].shift()!;
    scrapeActive++;
    const started = Date.now();
    scrapeTimes.push(started);
    scrapeLog('dotaz', kind);
    (function (started) {
      let finished = false;
      cb(function (status) {
        if (finished) return;
        finished = true;
        scrapeActive--;
        if (status === 429) scrapeBlock(started);
        else if (status) scrapeStreak = 0;
        scrapeDrain();
      });
    })(started);
  }
  if (minWait < Infinity) scrapeTimer = setTimeout(scrapeDrain, minWait + 50);
}
