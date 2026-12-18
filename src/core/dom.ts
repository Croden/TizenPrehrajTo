// ------------------------------------------------------------------
// Typ stránky
// ------------------------------------------------------------------
export function pageType() {
  const p = location.pathname;
  if (p === '/' || p === '') return 'home';
  if (p.indexOf('/oblibena-videa') === 0) return 'favorites';
  try {
    // "právě sledovaná" sdílí režim s oblíbenými (cesta se ukládá při
    // nalezení odkazu v menu, viz watchedPath)
    const wp = sessionStorage.getItem('pt-watched-path');
    if (wp && p.indexOf(wp) === 0) return 'favorites';
  } catch (e) { /* bez sessionStorage */ }
  if (p.indexOf('/hledej/') === 0) return 'search';
  if (document.getElementById('video-wrap')) return 'video';
  return 'other';
}

export function whenDomReady(fn: () => void) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn);
  } else {
    fn();
  }
}

export function isVisible(el: Element, rect?: DOMRect) {
  if (!el) return false;
  const r = rect || el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  const cs = getComputedStyle(el);
  return cs.visibility !== 'hidden' && cs.display !== 'none';
}

export function activeVideo() {
  return document.getElementById('content_video_html5_api') as HTMLVideoElement || document.querySelector('video');
}

export function openDialog() {
  const dialogs = document.querySelectorAll('.dialog.reveal:not(.hidden), .reveal.dialog:not(.hidden)');
  for (let i = 0; i < dialogs.length; i++) {
    if (isVisible(dialogs[i])) return dialogs[i];
  }
  return null;
}

// ------------------------------------------------------------------
// Autofocus podle stránky
// ------------------------------------------------------------------
export function firstVideoLink() {
  const links = document.querySelectorAll('main a.pt-hist-card, main a.video--link');
  for (let i = 0; i < links.length; i++) {
    if (isVisible(links[i])) return links[i];
  }
  return null;
}
