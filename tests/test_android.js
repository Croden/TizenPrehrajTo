// Android TV build: zavaděč v assets aplikace, ukončení přes most
// PtAndroid, přepis viewportu na 1920 px. Klávesy překládá na kódy Tizenu
// už aplikace (android/…/MainActivity.java) – tady se posílají rovnou ty.
// Spouštět z kořene repa po `npm run build:android`: node tests/test_android.js
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { ok, CHROME, ROOT } = require('./helper');

const LOADER = fs.readFileSync(path.join(ROOT, 'android/app/src/main/assets/loader.js'), 'utf8');
const JAVA = fs.readFileSync(path.join(ROOT, 'android/app/src/main/java/cz/croden/prehrajto/MainActivity.java'), 'utf8');
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;

// skript z Javy: složit řetězcové literály konstanty VIEWPORT_JS
const viewportDecl = JAVA.slice(JAVA.indexOf('VIEWPORT_JS ='), JAVA.indexOf(';\n', JAVA.indexOf('"})();"')));
const VIEWPORT_JS = (viewportDecl.match(/"(?:[^"\\]|\\.)*"/g) || []).map((s) => JSON.parse(s)).join('');

const favHtml = `<!doctype html><html><head><title>x</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<div class="content"><div class="header"><input class="video-search-phrase" type="search"></div>
<main><div class="grid-x"><div class="cell video-wrapper"><div class="video__picture--container">
<a class="video video--small video--link" href="/v1" title="Video 1"><h3 class="video__title">Video 1</h3></a></div></div></div></main>
</div></body></html>`;
const bareHtml = '<!doctype html><html><head><title>bez viewportu</title></head><body><p>x</p></body></html>';

const press = (page, code) => page.evaluate((c) => {
  const ev = new KeyboardEvent('keydown', { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'keyCode', { get: () => c });
  (document.activeElement || document.body).dispatchEvent(ev);
}, code);

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript(() => {
    window.PtAndroid = { exit: function () { window.__ptExit = (window.__ptExit || 0) + 1; } };
    window.close = function () { window.__closed = true; };
  });
  await ctx.addInitScript(VIEWPORT_JS);
  await ctx.addInitScript(LOADER);
  await ctx.route('https://prehrajto.cz/oblibena-videa/', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: favHtml }));
  await ctx.route('https://prehrajto.cz/bez-viewportu', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: bareHtml }));
  await ctx.route('https://cdn.jsdelivr.net/**', (r) => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify({ version: VERSION }) }));

  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('https://prehrajto.cz/oblibena-videa/');
  await page.waitForTimeout(1200);

  ok('zavaděč v APK má přibalenou aktuální verzi', LOADER.indexOf('BUNDLED_VERSION = ' + JSON.stringify(VERSION)) !== -1);
  ok('skript viewportu jde z Javy složit a je platný JS', VIEWPORT_JS.length > 100 && (() => { try { new Function(VIEWPORT_JS); return true; } catch (e) { return false; } })());
  ok('zavaděč spustí přibalený mod', await page.evaluate(() => document.body.classList.contains('pt-favorites') && !!window.__TIZENPREHRAJTO__));
  ok('viewport webu přepsán na 1920 px', await page.evaluate(() => {
    const m = document.querySelectorAll('meta[name=viewport]');
    return m.length === 1 && m[0].getAttribute('content') === 'width=1920';
  }));

  await press(page, 10009); // Zpět v poli hesla = jen zavřít klávesnici
  await press(page, 10009); // Zpět v doporučení = na oblíbená
  await page.waitForTimeout(300);
  ok('Zpět zavře doporučení, aplikace běží dál', await page.evaluate(() => !document.body.classList.contains('pt-reco') && !window.__ptExit));
  await press(page, 10009);
  ok('Zpět na oblíbených ukončí aplikaci přes PtAndroid.exit()', await page.evaluate(() => window.__ptExit === 1 && !window.__closed));

  await page.goto('https://prehrajto.cz/bez-viewportu');
  await page.waitForTimeout(500);
  ok('stránka bez meta viewport ho dostane', await page.evaluate(() => {
    const m = document.querySelectorAll('meta[name=viewport]');
    return m.length === 1 && m[0].getAttribute('content') === 'width=1920';
  }));
  ok('bez chyb JS', errors.length === 0, errors.join(' | '));

  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
