import { adultMode } from '../core/profile';
import { persistentMap } from '../core/storage';
import type { Movie, Availability, Video } from '../domain/types';
import { summarizeVersions } from '../domain/versionScoring';
import { availKey } from '../features/recommendations/state';
import { flushTitles, knownEnglish } from './movieTitles';
import { compatibilityPenalty } from './playbackFeedback';

// Pod stejným ID jsou nejvýše dvě kontroly. Starší klíč rok|název zůstává čitelný.
interface Entry extends Availability {
  other?: Availability;
}

const cache = persistentMap<Entry>('tizenprehrajto.avail5', 4000);
const AVAIL_REFRESH = 24 * 60 * 60 * 1000;
export const reloadChecks = cache.reload;
export function flushAvailability() {
  cache.flush();
  flushTitles();
}

function cached(m: Movie) {
  return cache.get(availKey(m)) || cache.get(m.year + '|' + m.title);
}

// Starší verze ověřovaly pouze český název.
export function checkFor(m: Movie, query: string) {
  const entry = cached(m);
  if (!entry || (entry.query || m.title) === query) return entry;
  return entry.other?.query === query ? entry.other : undefined;
}

export function fresh(entry: Availability) {
  const preferred = adultMode ? entry.sub : entry.cz == null ? entry.d : entry.cz;
  return Date.now() - entry.t < (preferred && !entry.low ? 60 : 1) * AVAIL_REFRESH;
}

export function availCacheGet(m: Movie) {
  const entry = cached(m);
  if (!entry) return;
  const en = knownEnglish(m);
  const primary = checkFor(m, adultMode && en || m.title);
  if (primary?.n) return primary;
  if (entry.n) return entry;
  if (entry.other?.n) return entry.other;
  // Staré „nedostupné“ pod jedním názvem nestačí, pokud může existovat druhý.
  if (en === '' || (en && checkFor(m, en) && checkFor(m, m.title))) return entry;
}

export function searchTarget(m: Movie, english?: string) {
  if (!english) return m.title;
  const query = adultMode ? english : m.title;
  const other = adultMode ? m.title : english;
  const first = checkFor(m, query);
  const second = checkFor(m, other);
  return first && !first.n && fresh(first) && second?.n ? other : query;
}

export function summarize(m: Movie, items: Video[], query: string): Availability {
  const prior = cached(m);
  const runtime = m.runtime || prior?.runtime;
  const aliases = (m.aliases || prior?.aliases || []).slice();
  if (query !== m.title && query !== m.orig && aliases.indexOf(query) === -1) aliases.push(query);
  const movie = Object.assign({}, m, { runtime, aliases });
  return Object.assign(summarizeVersions(items, movie, compatibilityPenalty), { query, runtime, aliases, t: Date.now() });
}

// U jednoho ID držíme oba ověřené dotazy. Při dalším zápisu se nikdy
// nekopíruje celý řetěz předchozích výsledků.
export function storeCheck(m: Movie, result: Entry, missed?: string) {
  const old = cached(m);
  if (missed && missed !== result.query) {
    result.other = { query: missed, n: 0, d: 0, t: Date.now() };
  } else if (old) {
    const other = (old.query || m.title) === result.query ? old.other : old;
    if (other) result.other = Object.assign({}, other, { query: other.query || m.title, other: undefined });
  }
  cache.set(availKey(m), result);
}

export function updateFromSearch(m: Movie, items: Video[], query: string, missed?: string) {
  if (m.id && m.year && items.length && !location.search && document.getElementById('snippet-videoListing-videoListingWrapper')) {
    const result = summarize(m, items, query);
    if (result.n) storeCheck(m, result, missed);
  }
}

export function invalidateDeletedVideo() {
  const notice = document.querySelector('main h1, main .alert, main .callout');
  if (!notice || !/video (?:bylo |je )?(?:smazáno|odstraněno|neexistuje)|video nebylo nalezeno/i.test(notice.textContent || '')) return;
  const path = location.pathname.replace(/\/+$/, '');
  cache.removeWhere(entry => [entry.kids, entry.adult, entry.other?.kids, entry.other?.adult].some(choice => !!choice?.href && choice.href.replace(/\/+$/, '') === path));
  cache.flush();
}
