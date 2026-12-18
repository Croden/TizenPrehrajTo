import { isVisible } from '../../core/dom';
import { focusEl } from '../../core/navigation';

// ------------------------------------------------------------------
// Vyhledávání
// ------------------------------------------------------------------
export function submitSearch(input: HTMLInputElement) {
  const q = (input.value || '').trim();
  if (!q) return;
  location.href = '/hledej/' + encodeURIComponent(q);
}

// ------------------------------------------------------------------
// Našeptávač vyhledávání – šipka dolů zkopíruje nabídku webu do
// vlastního fokusovatelného seznamu (#pt-suggest). Fokus musí z
// inputu odejít, jinak OK na TV jen znovu otevře klávesnici.
// ------------------------------------------------------------------

function suggestItems() {
  const boxes = document.querySelectorAll('.suggest, .suggest-wrapper');
  const raw = [];
  for (let b = 0; b < boxes.length; b++) {
    if (!isVisible(boxes[b])) continue;
    const nodes = boxes[b].querySelectorAll<HTMLElement>('a, li, [class*="suggest-item"], [class*="suggest__item"]');
    for (let i = 0; i < nodes.length; i++) {
      if (isVisible(nodes[i]) && raw.indexOf(nodes[i]) === -1) raw.push(nodes[i]);
    }
  }
  // nechat jen nejvnitřnější prvky (li > a by bylo dvakrát)
  const items = [];
  for (let j = 0; j < raw.length; j++) {
    let nested = false;
    for (let k = 0; k < raw.length; k++) {
      if (j !== k && raw[j].contains(raw[k])) { nested = true; break; }
    }
    if (!nested) items.push(raw[j]);
  }
  return items;
}

// poslední nabídka pro aktuální text – web ji po odchodu fokusu z
// inputu schová, overlay se pak staví z této kopie
interface Suggestion { href: string | null; text: string; el: HTMLElement }
let lastSuggest: { value: string; entries: Suggestion[] } | null = null;
// nativní dropdown webu schovaný po dobu otevřeného overlaye,
// aby pod ním neprosvítal
let hiddenNativeSuggest: Element[] = [];

function hideNativeSuggest(items: Element[], input: HTMLInputElement) {
  for (let i = 0; i < items.length; i++) {
    // vystoupat k nejvyššímu předku, který neobsahuje input –
    // to je kontejner dropdownu (sourozenecká větev inputu)
    let el = items[i];
    while (el.parentElement && !el.parentElement.contains(input)) {
      el = el.parentElement;
    }
    if (el && hiddenNativeSuggest.indexOf(el) === -1) {
      el.classList.add('pt-native-suggest-hidden');
      hiddenNativeSuggest.push(el);
    }
  }
}

export function closeSuggestOverlay(refocus: boolean) {
  const box = document.getElementById('pt-suggest');
  if (box && box.parentElement) box.parentElement.removeChild(box);
  for (let i = 0; i < hiddenNativeSuggest.length; i++) {
    hiddenNativeSuggest[i].classList.remove('pt-native-suggest-hidden');
  }
  hiddenNativeSuggest = [];
  if (refocus) {
    const input = document.querySelector<HTMLInputElement>('input.video-search-phrase');
    if (input) focusEl(input);
  }
}

export function openSuggestOverlay() {
  const input = document.querySelector<HTMLInputElement>('input.video-search-phrase');
  if (!input) return false;
  const live = suggestItems();
  let entries: Suggestion[] = [];
  for (let i = 0; i < live.length; i++) {
    const src = live[i];
    const link = src.tagName === 'A' ? src : (src.querySelector && src.querySelector('a'));
    entries.push({
      href: link && link.getAttribute('href'),
      text: (src.textContent || '').trim(),
      el: src,
    });
  }
  if (entries.length) {
    lastSuggest = { value: input.value, entries: entries };
  } else if (lastSuggest && lastSuggest.value === input.value) {
    // web nabídku po blur schoval – použít poslední známou kopii
    entries = lastSuggest.entries;
  }
  if (!entries.length) return false;
  closeSuggestOverlay(false);
  if (live.length) hideNativeSuggest(live, input);
  const box = document.createElement('div');
  box.id = 'pt-suggest';
  for (let j = 0; j < entries.length; j++) {
    (function (entry) {
      const a = document.createElement('a');
      a.className = 'pt-suggest-item';
      a.href = entry.href || '#';
      a.textContent = entry.text;
      if (!entry.href) {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          if (entry.el && entry.el.click) entry.el.click();
        });
      }
      box.appendChild(a);
    })(entries[j]);
  }
  const r = input.getBoundingClientRect();
  box.style.left = r.left + 'px';
  box.style.top = (r.bottom + 4) + 'px';
  box.style.width = r.width + 'px';
  document.body.appendChild(box);
  // fokus nesmí zůstat v inputu, jinak OK znovu otevře klávesnici
  input.blur();
  focusEl(box.firstChild);
  return true;
}
