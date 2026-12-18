// Nejlepší verze v hledání z posteru: srdíčko v kopii (zrcadlo srdíčka
// originálu, klik se přeposílá) a přednost verze z oblíbených.
// Spouštět z kořene repa: node tests/test_bestfav.js
const { chromium } = require('playwright');
const { loadMod, ok, CHROME } = require('./helper');
const MOD = loadMod();

// výsledek hledání se strukturou webu (jako v test_badges.js)
const result = (href, title, dur, cls, val) => `<div class="video-wrapper"><div class="video__picture--container">
<a class="video video--small video--link" href="${href}" title="${title}"><div class="video__header">
<div class="video__tag video__tag--time">${dur}</div><div class="video__tag--others"><div class="video__tag--likes">
${cls ? `<div class="video__tag--${cls}"><img src="/public/icons/${cls}.svg" width="16" height="16"> ${val}</div>` : ''}
</div><div class="video__tag video__tag--size">2 GB</div></div></div>
<div class="video__content"><h3 class="video__title margin-bottom-0">${title}</h3></div></a></div></div>`;

// Srdíčka jako na webu: dokreslí je skript stránky později, posluchač je
// přímo na tlačítku. Video mimo oblíbené se lajkne rovnou, u oblíbeného
// se otevře dialog se seznamy (odškrtnutí = odlajk).
const webScript = (favs) => `<script>
window.__favClicks = [];
var webFavs = ${JSON.stringify(favs)};
function renderHeart(fav, href) {
  var on = webFavs.indexOf(href) !== -1;
  fav.innerHTML = '<button type="button" class="fav-btn' + (on ? ' is-active' : '') + '">&#9829;</button>';
  fav.firstChild.addEventListener('click', function (e) {
    e.preventDefault();
    window.__favClicks.push(href);
    if (webFavs.indexOf(href) === -1) {
      webFavs.push(href);
      renderHeart(fav, href);
      return;
    }
    var dlg = document.createElement('div');
    dlg.className = 'reveal';
    dlg.innerHTML = '<label><input type="checkbox" checked> Oblíbené</label><button class="close-button">x</button>';
    document.body.appendChild(dlg);
    dlg.querySelector('input').addEventListener('change', function () {
      webFavs.splice(webFavs.indexOf(href), 1);
      renderHeart(fav, href);
    });
    dlg.querySelector('.close-button').addEventListener('click', function () { dlg.parentNode.removeChild(dlg); });
  });
}
setTimeout(function () {
  var links = document.querySelectorAll('a.video--link');
  for (var i = 0; i < links.length; i++) {
    var fav = document.createElement('div');
    fav.className = 'video-favorite';
    fav.id = 'fav-' + i;
    links[i].querySelector('.video__content').appendChild(fav);
    renderHeart(fav, links[i].getAttribute('href'));
  }
}, 300);
</script>`;

const searchPage = (items, favs) => `<!doctype html><html><head><title>hledej</title></head><body>
<div class="header"><input class="video-search-phrase" type="search"></div>
<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">${items.join('')}</div></div></main>
${webScript(favs)}</body></html>`;

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript(() => { window.__PT_SCRAPE__ = { perMin: 1000, concurrency: 2, pause: 1500 }; });
  await ctx.addInitScript(MOD);
  const page = await ctx.newPage();
  let webFavs = []; // co web vykreslí jako oblíbené
  await page.route('https://prehrajto.cz/hledej/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: searchPage([
    result('/a', 'Testfilm 2019 CZ tit 1080p', '01:30:00', 'like', '30'),
    result('/b', 'Testfilm 2019 CZ dabing 720p', '01:30:00', 'like', '2'),
    result('/c', 'Testfilm 2019 CZ dabing 1080p', '01:30:00', 'dislike', '-1'),
    result('/d', 'Testfilm (2019) CZ dabing 1080p', '01:30:00', 'like', '5'),
    result('/e', 'Testfilm 2 2022 CZ dabing 4K', '01:35:00', 'like', '50'),
    result('/g', 'Testfilm CZ dabing', '01:30:00', 'like', '1'),
  ], webFavs) }));
  await page.route('https://prehrajto.cz/d', (r) => r.fulfill({ contentType: 'text/html', body: '<html><body>video</body></html>' }));

  // otevře hledání z posteru (kontext filmu) s daným seznamem oblíbených v cache modu
  const openSearch = async (favHrefs) => {
    await page.goto('https://prehrajto.cz/hledej/Testfilm');
    await page.evaluate((h) => {
      sessionStorage.setItem('pt-search-ctx', JSON.stringify({ title: 'Testfilm', orig: '', year: '2019', t: Date.now() }));
      if (h) localStorage.setItem('tizenprehrajto.favHrefs', JSON.stringify(h));
      else localStorage.removeItem('tizenprehrajto.favHrefs');
      localStorage.removeItem('tizenprehrajto.favTitles');
    }, favHrefs);
    await page.goto('https://prehrajto.cz/hledej/Testfilm');
    await page.waitForTimeout(1500);
  };
  const bestInfo = () => page.evaluate(() => {
    const w = document.querySelector('.video-listing > .video-wrapper');
    const a = w.querySelector('a.video--link');
    const m = w.querySelector('.pt-fav-mirror');
    return {
      best: w.classList.contains('pt-best'), fav: w.classList.contains('pt-best--fav'), href: a.getAttribute('href'),
      mirror: !!m, inHeader: !!(m && m.parentNode.classList.contains('video__header')),
      ids: w.querySelectorAll('[id]').length, active: !!(m && m.querySelector('.fav-btn.is-active')),
      hearts: document.querySelectorAll('.video-favorite').length,
    };
  });

  // 1. bez oblíbených: nejlepší verze podle výpočtu, srdíčko zrcadlí originál
  await openSearch(null);
  let b = await bestInfo();
  ok('bez oblíbených nejlepší verze /d', b.best && !b.fav && b.href === '/d', JSON.stringify(b));
  ok('kopie má srdíčko pod náhledem (bez id), originál ho má dál', b.mirror && b.inHeader && b.ids === 0 && b.hearts === 7 && !b.active, JSON.stringify(b));

  // 2. šipka dolů z nejlepší verze → srdíčko kopie, OK → lajk originálu
  const focus1 = await page.evaluate(() => {
    const el = document.activeElement;
    return el && el.closest('.pt-best') ? el.className : null;
  });
  ok('fokus na nejlepší verzi', /video--link/.test(focus1 || ''), focus1);
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  const onHeart = await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('.pt-fav-mirror')));
  ok('šipkou dolů na srdíčko kopie', onHeart);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  let st = await page.evaluate(() => ({
    clicks: window.__favClicks.slice(), url: location.pathname,
    orig: !!document.querySelector('.video-wrapper:not(.pt-best) a[href="/d"] .fav-btn.is-active'),
    mirror: !!document.querySelector('.pt-best .pt-fav-mirror .fav-btn.is-active'),
    focus: !!(document.activeElement && document.activeElement.closest('.pt-fav-mirror')),
  }));
  ok('OK na srdíčku kopie lajkne originál, video se neotevře', st.clicks.join() === '/d' && st.url === '/hledej/Testfilm' && st.orig, JSON.stringify(st));
  ok('srdíčko kopie převezme nový stav, fokus zůstane na něm', st.mirror && st.focus, JSON.stringify(st));
  await page.waitForTimeout(2200); // bez dialogu = lajk proběhl rovnou (po 2 s)
  let hrefs = await page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.favHrefs') || 'null'));
  let titles = await page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.favTitles') || 'null'));
  ok('lajk se hned zapíše do oblíbených modu (odkaz i název)', hrefs && hrefs.indexOf('/d') !== -1 &&
    titles && titles.indexOf(' testfilm 2019 cz dabing 1080p ') !== -1, JSON.stringify({ hrefs, titles }));

  // 3. verze v oblíbených má přednost
  await openSearch(['/b']);
  b = await bestInfo();
  ok('oblíbená verze (720p) jako první místo výpočtu', b.best && b.fav && b.href === '/b', JSON.stringify(b));
  await openSearch(['/c']);
  b = await bestInfo();
  ok('oblíbená verze vyhraje i s dislike', b.best && b.fav && b.href === '/c', JSON.stringify(b));
  await openSearch(['/g']);
  b = await bestInfo();
  ok('oblíbená verze bez roku v názvu se bere', b.best && b.fav && b.href === '/g', JSON.stringify(b));
  await openSearch(['/e']);
  b = await bestInfo();
  ok('oblíbený jiný film (jiný rok) se nebere – zůstává /d', b.best && !b.fav && b.href === '/d', JSON.stringify(b));
  await openSearch(['https://prehrajto.cz/b/', '/x']);
  b = await bestInfo();
  ok('odkaz v oblíbených s doménou a lomítkem se shoduje', b.best && b.fav && b.href === '/b', JSON.stringify(b));

  // 4. odlajk oblíbené verze přes dialog se seznamy
  webFavs = ['/b'];
  await openSearch(['/b']);
  b = await bestInfo();
  ok('srdíčko kopie ukazuje oblíbené', b.href === '/b' && b.active, JSON.stringify(b));
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(200);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  st = await page.evaluate(() => ({
    clicks: window.__favClicks.slice(),
    orig: !!document.querySelector('.video-wrapper:not(.pt-best) a[href="/b"] .fav-btn.is-active'),
    mirror: !!document.querySelector('.pt-best .pt-fav-mirror .fav-btn.is-active'),
    dialog: !!document.querySelector('.reveal'),
    hrefs: JSON.parse(localStorage.getItem('tizenprehrajto.favHrefs') || 'null'),
  }));
  ok('odlajk přes dialog: originál i kopie bez srdíčka, dialog zavřený', st.clicks.join() === '/b' && !st.orig && !st.mirror && !st.dialog, JSON.stringify(st));
  ok('odlajk se zapíše do oblíbených modu', st.hrefs && st.hrefs.indexOf('/b') === -1, JSON.stringify(st.hrefs));

  // 5. klik myší na srdíčko kopie (PC) – taky jen přepne oblíbené
  webFavs = [];
  await openSearch(null);
  await page.click('.pt-best .pt-fav-mirror .fav-btn');
  await page.waitForTimeout(700);
  st = await page.evaluate(() => ({ clicks: window.__favClicks.slice(), url: location.pathname,
    mirror: !!document.querySelector('.pt-best .pt-fav-mirror .fav-btn.is-active') }));
  ok('klik myší na srdíčko kopie: lajk originálu, bez otevření videa', st.clicks.join() === '/d' && st.url === '/hledej/Testfilm' && st.mirror, JSON.stringify(st));

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
