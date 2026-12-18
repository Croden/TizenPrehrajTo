// ----- historie sledování -----
// Na stránce videa se při prvním přehrání uloží odkaz, název a náhled;
// na oblíbených se nad videi ukáže řádek posledních (max. 20) videí.
const HISTORY_KEY = 'tizenprehrajto.history';
const HISTORY_MAX = 20;
const HISTORY_SHOW = 20; // všechno uložené – řádek se posouvá vodorovně

function readHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || 'null') || []; } catch (e) { return []; }
}

export function recordHistory() {
  const h1 = document.querySelector('h1.title');
  const span = h1 && h1.querySelector('span');
  const title = ((span || h1 || {}).textContent || document.title || '').replace(/\s+/g, ' ').trim();
  const og = document.querySelector('meta[property="og:image"]');
  const entry = {
    href: location.pathname,
    title: title,
    thumb: og ? og.getAttribute('content') : '',
    t: Date.now(),
  };
  const list = readHistory();
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].href === entry.href) list.splice(i, 1);
  }
  list.unshift(entry);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX))); } catch (e) {}
}

export function renderHistory() {
  if (location.pathname.indexOf('/oblibena-videa') !== 0 || document.getElementById('pt-history')) return;
  const list = readHistory().slice(0, HISTORY_SHOW);
  const grid = document.querySelector('.pt-fav-grid');
  if (!list.length || !grid || !grid.parentElement) return;
  const box = document.createElement('div');
  box.id = 'pt-history';
  const h = document.createElement('h2');
  h.className = 'pt-history-title';
  h.textContent = 'Naposledy přehrávané';
  const row = document.createElement('div');
  row.className = 'pt-history-row';
  for (let i = 0; i < list.length; i++) {
    const a = document.createElement('a');
    a.className = 'pt-hist-card';
    a.href = list[i].href;
    const pic = document.createElement('span');
    pic.className = 'pt-hist-thumb';
    if (list[i].thumb) {
      const img = document.createElement('img');
      // nenačtený náhled (smazané video) → jen šedá plocha, ne rozbitá ikona
      img.onerror = function () { if (this.parentNode) this.parentNode.removeChild(this); };
      img.src = list[i].thumb;
      img.alt = '';
      pic.appendChild(img);
    }
    const t = document.createElement('span');
    t.className = 'pt-hist-title';
    t.textContent = list[i].title;
    a.appendChild(pic);
    a.appendChild(t);
    row.appendChild(a);
  }
  box.appendChild(h);
  box.appendChild(row);
  grid.parentElement.insertBefore(box, grid);
}
