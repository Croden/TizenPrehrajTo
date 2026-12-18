const { test, expect, context, loadMod, ready, pauseTimers } = require('./helper');

const MOD = loadMod();
const press = (page, keyCode) => page.evaluate(keyCode => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode });
  document.activeElement.dispatchEvent(event);
}, keyCode);

test('našeptávač přebírá fokus, vrací ho a otevře vybraný návrh', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(MOD);
  await page.route('https://prehrajto.cz/hledej/**', route => route.fulfill({
    contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><div class="header">
      <input class="video-search-phrase" value="Příběh">
      <ul class="suggest"><li><a href="/hledej/film">První</a></li><li><a href="/hledej/serial">Druhý</a></li></ul>
      </div><main><div id="snippet-videoListing-videoListingWrapper"></div></main>`,
  }));
  await page.goto('https://prehrajto.cz/hledej/test');
  await ready(page);
  const input = page.locator('.video-search-phrase');
  const current = page.locator('.pt-suggest-item:focus');
  await input.focus();
  await press(page, 10009);
  await expect(current).toHaveText('První');
  await expect(page.locator('.pt-suggest-item')).toHaveCount(2);
  await press(page, 10009);
  await expect(input).toBeFocused();
  await expect(page.locator('#pt-suggest')).toHaveCount(0);
  // Web nabídku při blur odstranil, pro stejný dotaz lze použít uloženou kopii.
  await page.locator('.suggest').evaluate(el => el.remove());
  await page.keyboard.press('ArrowDown');
  await expect(current).toHaveText('První');
  await page.keyboard.press('ArrowUp');
  await expect(input).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(current).toHaveText('Druhý');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('https://prehrajto.cz/hledej/serial');
});

test('přehrávač obslouží mediální klávesy, posun a dvě zvukové stopy', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await pauseTimers(page);
  await page.addInitScript(() => {
    window.registered = [];
    window.tizen = { tvinputdevice: { registerKey: key => window.registered.push(key) } };
    window.tracksForTest = [{ label: 'CZ', enabled: true }, { label: 'EN', enabled: false }];
    window.videojs = { getPlayer: () => ({ audioTracks: () => window.tracksForTest }) };
  });
  await page.addInitScript(MOD);
  await page.route('https://prehrajto.cz/film/123', route => route.fulfill({
    contentType: 'text/html', body: `<!doctype html><div id="video-wrap"><div id="content_video" class="hidden">
      <video id="content_video_html5_api"></video></div></div><script>
      const video = document.querySelector('video');
      Object.defineProperties(video, {
        duration: { value: 25 }, paused: { value: true, writable: true }, currentTime: { value: 0, writable: true }
      });
      video.play = function () { this.paused = false; this.dispatchEvent(new Event('play')); return Promise.resolve(); };
      video.pause = function () { this.paused = true; this.dispatchEvent(new Event('pause')); };
      </script>`,
  }));
  await page.goto('https://prehrajto.cz/film/123');
  await page.clock.runFor(350);
  expect(await page.evaluate(() => window.registered)).toEqual(require('../package.json').keys);
  const video = page.locator('video');
  await expect(video).toHaveJSProperty('paused', false);
  await page.keyboard.press('Enter');
  await expect(video).toHaveJSProperty('paused', true);
  await expect(page.locator('body')).toHaveClass(/pt-paused/);
  await press(page, 10252);
  await expect(video).toHaveJSProperty('paused', false);
  await press(page, 19);
  await expect(video).toHaveJSProperty('paused', true);
  await press(page, 415);
  await expect(video).toHaveJSProperty('paused', false);
  await press(page, 412);
  await expect(video).toHaveJSProperty('currentTime', 0);
  await page.keyboard.press('ArrowRight');
  await expect(video).toHaveJSProperty('currentTime', 10);
  await press(page, 417);
  await press(page, 417);
  await expect(video).toHaveJSProperty('currentTime', 24);
  await page.keyboard.press('ArrowLeft');
  await expect(video).toHaveJSProperty('currentTime', 14);
  await expect(page.locator('body')).toHaveClass(/pt-seeking/);
  for (const [label, enabled] of [['EN', [false, true]], ['CZ', [true, false]]]) {
    await press(page, 427);
    await expect(page.locator('#pt-osd')).toHaveText('Zvuk: ' + label);
    expect(await page.evaluate(() => window.tracksForTest.map(t => t.enabled))).toEqual(enabled);
  }
  await page.clock.runFor(2100);
  await expect(page.locator('#pt-osd')).not.toHaveClass(/pt-osd--visible/);
  await expect(page.locator('body')).not.toHaveClass(/pt-seeking/);
  await press(page, 413);
  await expect(video).toHaveJSProperty('paused', true);
  await expect(video).toHaveJSProperty('currentTime', 0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.history')))).toHaveLength(1);
});
