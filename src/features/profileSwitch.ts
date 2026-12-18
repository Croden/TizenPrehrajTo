import { refreshHistory } from './favorites/history';
import { adultMode, toggleProfile } from '../core/profile';
import { resetRecoForProfile } from './recommendations/index';
import { injectBestPick } from './search/best';

const icon = '<svg aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">';
const child = icon +
  '<path d="M5 16a3 3 0 0 0 0 6m26-6a3 3 0 0 1 0 6"/>' +
  '<circle cx="18" cy="19" r="13"/><path d="M19 3c-1 4-5 5-2 7 2 1 4-1 2-2M14 24q4 5 8 0"/>' +
  '<path stroke-width="3.2" d="M13 18h.1M23 18h.1"/></svg>';
const adult = icon +
  '<circle cx="18" cy="12" r="7.5"/><path d="M12 20Q5 22 5 31h26q0-9-7-11"/></svg>';

function reflectMode(button: HTMLElement) {
  button.setAttribute('aria-checked', String(adultMode));
  button.title = adultMode ? 'Přepnout na dětský režim' : 'Přepnout na režim pro dospělé';
}

export function applyProfile(fromHistory = false) {
  const button = document.getElementById('pt-profile-switch');
  if (button) reflectMode(button);
  resetRecoForProfile(fromHistory);
  refreshHistory();
  if (document.body.classList.contains('pt-search')) {
    injectBestPick();
  }
}

export function mountProfileSwitch() {
  const input = document.querySelector('.header input.video-search-phrase');
  if (!input || document.getElementById('pt-profile-switch')) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'pt-profile-switch';
  button.tabIndex = -1;
  button.setAttribute('role', 'switch');
  button.setAttribute('aria-label', 'Režim pro dospělé');
  button.innerHTML = child + adult;
  reflectMode(button);
  button.addEventListener('click', () => {
    toggleProfile();
    applyProfile();
  });
  // Vue spravuje obsah našeptávače. Přepínač patří vedle jeho obalu.
  const bar = input.closest('.top-bar-right');
  if (bar) {
    bar.classList.add('pt-profile-bar');
    bar.appendChild(button);
  } else {
    input.classList.add('pt-profile-input');
    input.parentNode?.insertBefore(button, input.nextSibling);
  }
}
