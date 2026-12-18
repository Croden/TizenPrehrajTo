import { RECO_SCENES } from './christmas';

// ----- padající sníh v tematickém pásu -----
// Podle hyperstown/pure-snow.js (MIT): každá vločka je div s vlastní
// @keyframes animací (jen transform → běží na compositoru). Upraveno
// pro TV: ES5, rozměry v px podle pásu (ne celé stránky), bez
// drop-shadow filtru, méně vloček. Sněží jen v tom jednom pásu, proto
// běží trvale (ve skryté skupině/mimo doporučení je řada display:none
// a animace stojí); při vzniku se rozsvítí přes opacity.
const RECO_SNOW_COUNT = 40;

function buildRecoSnow(el: Element, w: number, h: number) {
  let rule = '';
  for (let i = 1; i <= RECO_SNOW_COUNT; i++) {
    const x = Math.round(Math.random() * w);
    const drift = Math.random() * 120; // vločka cestou uhne a kousek se vrátí
    const yoyo = 0.3 + Math.random() * 0.5;
    const scale = (0.3 + Math.random() * 0.7).toFixed(2);
    const dur = (6 + Math.random() * 8).toFixed(1);
    const delay = (Math.random() * 14).toFixed(1);
    rule += '.pt-snow i:nth-child(' + i + '){opacity:' + (0.3 + Math.random() * 0.6).toFixed(2) +
      ';transform:translate(' + x + 'px,-12px) scale(' + scale + ');' +
      'animation:pt-snow-' + i + ' ' + dur + 's -' + delay + 's linear infinite}' +
      '@keyframes pt-snow-' + i + '{' + (yoyo * 100).toFixed(0) + '%{transform:translate(' +
      Math.round(x + drift) + 'px,' + Math.round(yoyo * h) + 'px) scale(' + scale + ')}' +
      'to{transform:translate(' + Math.round(x + drift / 2) + 'px,' + (h + 12) + 'px) scale(' + scale + ')}}';
    el.appendChild(document.createElement('i'));
  }
  return rule;
}

// Tematický pás: pozadí, scéna i sníh sahají od levého kraje stránky
// (řada sama začíná až u obsahu) – vrstvy se proto natáhnou doleva
// o změřenou vzdálenost řady od kraje. Jde až když má řada rozměry
// (viditelná skupina); do té doby se zkouší znovu.
export function setupThemeRow(rowEl: HTMLElement | null, cfg: import('../../domain/types').RowConfig) {
  if (!rowEl || !cfg.theme || rowEl.__ptTheme) return;
  const rect = rowEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  rowEl.__ptTheme = true;
  const left = Math.max(0, Math.round(rect.left + (window.pageXOffset || 0)));
  const w = Math.round(rect.width) + left;
  let css = '';
  const bleed = document.createElement('div');
  bleed.className = 'pt-reco-bleed';
  bleed.style.left = -left + 'px';
  if (RECO_SCENES[cfg.theme]) {
    const decor = document.createElement('div');
    decor.className = 'pt-reco-decor';
    css += RECO_SCENES[cfg.theme](decor, w);
    bleed.appendChild(decor);
  }
  rowEl.insertBefore(bleed, rowEl.firstChild);
  let snow = null;
  if (cfg.snow) {
    snow = document.createElement('div');
    snow.className = 'pt-snow';
    snow.style.left = -left + 'px';
    css += buildRecoSnow(snow, w, Math.round(rect.height));
    rowEl.appendChild(snow);
  }
  if (css) {
    const style = document.createElement('style');
    style.id = 'pt-theme-css';
    style.textContent = css;
    document.head.appendChild(style);
  }
  if (snow) {
    void snow.offsetWidth; // přepočet stylu, ať se opacity opravdu animuje z 0
    snow.className = 'pt-snow pt-snow--on';
  }
}
