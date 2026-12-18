const { test: base, expect } = require('@playwright/test');
const { catalog, poster } = require('./catalog');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');

// Scénáře někdy zakládají několik izolovaných relací v jednom testu.
const test = base.extend({
  closeContexts: [async ({ browser }, use) => {
    await use();
    await Promise.all(browser.contexts().map(ctx => ctx.close()));
  }, { auto: true }],
});

function loadMod() {
  let mod = fs.readFileSync(path.join(ROOT, 'dist/userScript.js'), 'utf8');
  const apiKey = 'test-fixture';
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.pbkdf2Sync('test', salt, 120000, 32, 'sha256');
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(apiKey, 'utf8'), c.final()]);
  const blob = Buffer.concat([salt, iv, ct, c.getAuthTag()]).toString('base64');
  if (!/TMDB_ENC = "[^"]*"/.test(mod)) throw Error('V testovaném buildu chybí TMDB_ENC');
  return mod.replace(/TMDB_ENC = "[^"]*"/, 'TMDB_ENC = ' + JSON.stringify(blob));
}

const ok = (name, cond, extra) => expect.soft(Boolean(cond), name + (extra ? ' – ' + extra : '')).toBe(true);

async function context(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, serviceWorkers: 'block' });
  await ctx.addInitScript(() => {
    let seed = 12;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'api.themoviedb.org') {
      return route.fulfill({ json: catalog(url), headers: { 'access-control-allow-origin': '*' } });
    }
    if (route.request().resourceType() === 'image') {
      return route.fulfill({ contentType: 'image/svg+xml', body: poster(url.pathname) });
    }
    return route.abort();
  });
  return ctx;
}

async function pauseTimers(page) {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now + 1000);
}

const ready = page => page.waitForSelector('body.pt-ready', { state: 'attached' });
const rowsReady = page => page.waitForFunction(() => {
  const group = document.querySelector('.pt-reco-group:not(.pt-reco-group--hidden)');
  return group && group.querySelectorAll('.pt-reco-strip .pt-reco-card:first-child').length === 8;
});

module.exports = { test, expect, loadMod, ok, context, ROOT, ready, rowsReady, pauseTimers };
