const PROFILE_KEY = 'tizenprehrajto.profile';

function readProfile() {
  try { return localStorage.getItem(PROFILE_KEY) === 'adult'; }
  catch (e) { return false; }
}

export let adultMode = false;

export function toggleProfile() {
  adultMode = !adultMode;
  try { localStorage.setItem(PROFILE_KEY, adultMode ? 'adult' : 'kids'); }
  catch (e) { /* Bez úložiště platí volba do opuštění stránky. */ }
}

export function refreshProfile() {
  const previous = adultMode;
  adultMode = readProfile();
  return previous !== adultMode;
}
