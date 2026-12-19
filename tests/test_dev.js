const fs = require('node:fs');
const path = require('node:path');
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { test, expect } = require('@playwright/test');

test('offline náhled znovu načte styly a TypeScript bez přístupu k síti', async ({ page }, info) => {
  // Izolovaný projekt pod adresářem testu využije stejné node_modules.
  // Při úpravách ani při souběhu testů se nemění skutečné zdroje a dist.
  const root = info.outputPath('preview');
  for (const file of ['build.js', 'start.js', 'src', 'scripts', 'tests/catalog.js']) {
    fs.cpSync(path.join(__dirname, '..', file), path.join(root, file), { recursive: true });
  }
  const server = fork('start.js', ['--watch', '--offline'], {
    cwd: root, env: { ...process.env, PORT: '0' }, silent: true,
  });
  const external = [];
  try {
    const [{ port }] = await Promise.race([
      once(server, 'message'),
      once(server, 'exit').then(() => { throw Error('Náhled se nespustil'); }),
    ]);
    const base = 'http://127.0.0.1:' + port;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === base) return route.continue();
      external.push(url.hostname);
      return route.abort();
    });
    await page.goto(base + '/__tv');
    const tv = page.frameLocator('#tv');
    const focus = tv.locator('.pt-reco-card:focus img[src]');
    await expect(focus).toBeVisible();
    fs.appendFileSync(path.join(root, 'src/styles/grid.css'), '\nbody.pt-ready { border-top: 3px solid red !important; }\n');
    await expect(tv.locator('body.pt-ready')).toHaveCSS('border-top-width', '3px');
    await expect(focus).toBeVisible();
    fs.appendFileSync(path.join(root, 'src/main.ts'),
      "\nconst previewCheck: string = 'ano'; document.addEventListener('DOMContentLoaded', () => document.body.setAttribute('data-preview', previewCheck));\n");
    await expect(tv.locator('body')).toHaveAttribute('data-preview', 'ano');
    await expect(focus).toBeVisible();
    await page.goto(base + '/hledej/Shrek%202');
    await expect(page.locator('#pt-movie')).toBeVisible();
    await page.goto(base + '/oblibena-videa/?favorites');
    await expect(page.locator('.video--link:focus')).toBeVisible();
    await page.click('.pt-series-switch');
    await expect(page.locator('.pt-reco-card:focus')).toContainText('Simpsonovi');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.pt-reco-card:focus')).toContainText('South Park');
    await page.keyboard.press('Enter');
    await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
    await page.keyboard.press('Enter');
    await expect(page.locator('.pt-best a:focus')).toContainText('South Park S01E01');
    expect(external).toEqual([]);
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      const exit = once(server, 'exit');
      server.kill();
      await exit;
    }
  }
});
