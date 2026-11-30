// Vyrobí ikonu a banner aplikace pro Android TV (banner 320×180 je
// dlaždice na domovské obrazovce). Spuštění jen při změně vzhledu:
// node android/make-icons.js
const { chromium } = require('playwright');
const path = require('path');

const RES = path.join(__dirname, 'app', 'src', 'main', 'res');

const mark = `<circle cx="50" cy="50" r="34" fill="#be1e1e"/>
  <path d="M42 33 L70 50 L42 67 Z" fill="#fff"/>`;

const icon = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 100 100">
  <rect x="0" y="0" width="100" height="100" rx="22" fill="#1a1a1a"/>
  ${mark}
  <rect x="16" y="84" width="68" height="5" rx="2.5" fill="#ffb400"/>
</svg>`;

const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
  <rect width="320" height="180" fill="#1a1a1a"/>
  <g transform="translate(18 40)">${mark}</g>
  <text x="124" y="101" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700" fill="#fff">PrehrajTo</text>
  <rect x="126" y="114" width="150" height="5" rx="2.5" fill="#ffb400"/>
</svg>`;

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage();
  const shots = [
    ['mipmap-xxxhdpi/ic_launcher.png', 192, 192, icon(192)],
    ['drawable-xhdpi/banner.png', 320, 180, banner],
  ];
  for (const [file, w, h, svg] of shots) {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
    await page.screenshot({ path: path.join(RES, file), omitBackground: true });
  }
  await browser.close();
  console.log('ikony hotové');
})();
