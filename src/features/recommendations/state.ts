import type { Movie, RowConfig, PersonalSelection } from '../../domain/types';

export interface Poster extends Movie {
  series?: boolean;
  cover: string;
  backdrop: string;
}
export interface Card extends HTMLAnchorElement {
  __ptMovie: Poster;
  __ptState: Row;
  __ptIdx: number;
}
export interface Strip extends HTMLDivElement {
  __ptState: Row;
}
export interface Row {
  cfg: RowConfig;
  personal?: PersonalSelection;
  strip: Strip;
  movies: Poster[];
  views: Record<number, Card>;
  lo: number;
  hi: number;
  anchor: number;
  stride: number;
  spacer: HTMLElement | null;
  base: number;
  page: number;
  totalPages: number;
  loading: boolean;
  focusFirst: boolean;
  seen: Record<number, boolean>;
}
export const recoState: Row[] = [];
// null = Filmy, prázdný dotaz = úvodní nabídka Seriálů.
export const catalog: { seriesQuery: string | null } = { seriesQuery: null };

// Jen připojené karty. Po návratu do okna se štítky obnoví z dat filmu a cache.
const byTitle: Record<string, Card[]> = Object.create(null);
export const availKey = (m: Movie & { series?: boolean }) => m.series ? 'tv:' + m.id : m.id ? 'tmdb:' + m.id : m.year + '|' + m.title;

export function register(card: Card) {
  const key = availKey(card.__ptMovie);
  (byTitle[key] || (byTitle[key] = [])).push(card);
}

export function unregister(card: Card) {
  const key = availKey(card.__ptMovie);
  const list = byTitle[key];
  list.splice(list.indexOf(card), 1);
  if (!list.length) delete byTitle[key];
}

export function forEachAvailCard(key: string, fn: (card: Card) => void) {
  const cards = byTitle[key];
  if (cards) cards.forEach(fn);
}

export function allRecoCards() {
  const out: Card[] = [];
  for (const row of recoState) {
    for (let i = row.lo; i <= row.hi; i++) out.push(row.views[i]);
  }
  return out;
}
