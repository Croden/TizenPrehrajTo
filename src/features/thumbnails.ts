// ----- střídání náhledů videa při fokusu -----
// Web při hoveru (myš) střídá snímky videa po 500 ms; na TV hover
// není – stejné chování na fokus. Snímky 2+ mají jen data-src (líné
// načtení). Když je nad kartou zároveň myš (PC), střídá web sám.
const THUMB_MS = 500;
let thumbTimer: number = 0;
let thumbLink: Element | null = null;

function thumbImages(link: Element) {
  return link.querySelectorAll<HTMLImageElement>('img.thumb');
}

function showThumb(imgs: NodeListOf<HTMLImageElement>, idx: number) {
  for (let i = 0; i < imgs.length; i++) imgs[i].style.display = i === idx ? '' : 'none';
}

function stopThumbs() {
  clearInterval(thumbTimer);
  thumbTimer = 0;
  if (thumbLink) {
    const imgs = thumbImages(thumbLink);
    if (imgs.length > 1) showThumb(imgs, 0);
  }
  thumbLink = null;
}

function startThumbs(link: Element) {
  stopThumbs();
  const imgs = thumbImages(link);
  if (imgs.length < 2) return;
  for (let i = 0; i < imgs.length; i++) {
    const ds = imgs[i].getAttribute('data-src');
    if (ds && imgs[i].getAttribute('src') !== ds) imgs[i].setAttribute('src', ds);
  }
  thumbLink = link;
  let idx = 0;
  thumbTimer = setInterval(function () {
    let hovered = false;
    try { hovered = link.matches(':hover'); } catch (e) {}
    if (hovered) return;
    idx = (idx + 1) % imgs.length;
    showThumb(imgs, idx);
  }, THUMB_MS);
}

export function initThumbRotation() {
  document.addEventListener('focus', function (ev) {
    const a = ev.target as HTMLElement;
    if (a && a.classList && a.classList.contains('video--link')) startThumbs(a);
  }, true);
  document.addEventListener('blur', function (ev) {
    if (ev.target === thumbLink) stopThumbs();
  }, true);
}
