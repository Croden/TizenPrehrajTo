export const CUSTOM_CSS = __STYLES__;

// ------------------------------------------------------------------
// Načítání / přechody stránek: dokud se layout neusadí, je vidět jen
// tmavé pozadí (html.pt-loading), pak se stránka plynule prolne.
// Při odchodu ze stránky se obsah naopak hned schová do pozadí.
// ------------------------------------------------------------------
export function markLoading() {
  const de = document.documentElement;
  if (de && de.classList) de.classList.add('pt-loading');
  return !!de;
}

// ------------------------------------------------------------------
// Tmavý motiv webu: web ho bere z cookie `theme`, bez ní podle
// prefers-color-scheme – na TV (hlavně LG) tak vycházel světlý a
// přepnout nejde. Cookie proto nastavuje mod (pro server i skript webu
// při dalším načtení) a atribut data-theme přepíše rovnou.
// ------------------------------------------------------------------
export function forceDarkTheme() {
  try {
    if (!/(^|;\s*)theme=dark(;|$)/.test(document.cookie || '')) {
      document.cookie = 'theme=dark; path=/; max-age=31536000';
    }
  } catch (e) { /* cookies nedostupné – zůstane aspoň atribut */ }
  const de = document.documentElement;
  if (de && de.getAttribute('data-theme') !== 'dark') de.setAttribute('data-theme', 'dark');
}

// ------------------------------------------------------------------
// Pomůcky
// ------------------------------------------------------------------
export function injectCss() {
  if (!CUSTOM_CSS || document.getElementById('tizenprehrajto-styles')) return;
  // skript může běžet ještě před parsováním dokumentu
  const parent = document.head || document.documentElement;
  if (!parent) return;
  const style = document.createElement('style');
  style.id = 'tizenprehrajto-styles';
  style.textContent = CUSTOM_CSS;
  parent.appendChild(style);
}
