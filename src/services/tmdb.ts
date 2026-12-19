import type { EpisodeDetail, SeriesDetail } from '../domain/series';
import type { MovieDetail, RowConfig, TmdbResult } from '../domain/types';

const TMDB_ENC = __ENCRYPTED__;
export const TMDB_LS_KEY = 'tizenprehrajto.tmdbKey';
const TMDB_PBKDF2_ITERATIONS = 120000;

export function getTmdbKey() {
  try { return localStorage.getItem(TMDB_LS_KEY); } catch (e) { return null; }
}

function b64ToBytes(b64: string) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// Rozšifrování klíče heslem – PBKDF2-SHA256 + AES-256-GCM, blob je
// salt(16) + iv(12) + ciphertext + tag. Špatné heslo = reject (GCM).
export function decryptTmdbKey(password: string) {
  if (!TMDB_ENC) return Promise.reject(new Error('missing blob'));
  const subtle = window.crypto && window.crypto.subtle;
  if (!subtle) return Promise.reject(new Error('no webcrypto'));
  const data = b64ToBytes(TMDB_ENC);
  const salt = data.slice(0, 16);
  const iv = data.slice(16, 28);
  const ct = data.slice(28);
  return subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, ['deriveKey'])
    .then(function (base) {
      return subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: TMDB_PBKDF2_ITERATIONS, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
      );
    })
    .then(function (key) { return subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct); })
    .then(function (buf) { return new TextDecoder().decode(buf); });
}

interface TmdbPage { results: TmdbResult[]; total_pages: number }

export function tmdbFetch(row: Pick<RowConfig, 'path' | 'params'>, page: number) {
  const params = row.params.replace(/@today(-(\d+))?/g, function (_m, _g, days) {
    const d = new Date(Date.now() - (days ? parseInt(days, 10) : 0) * 86400000);
    return d.toISOString().slice(0, 10);
  });
  return tmdbGet<TmdbPage>(row.path, '&include_adult=false&page=' + page + params);
}

export function searchTmdb(kind: 'movie' | 'multi', query: string, year?: string | null) {
  const params = '&include_adult=false&query=' + encodeURIComponent(query) +
    (year ? '&primary_release_year=' + year : '');
  return tmdbGet<TmdbPage>('/search/' + kind, params);
}

export function seriesDetail(id: number) {
  return tmdbGet<SeriesDetail>('/tv/' + id, '');
}

export function seasonDetail(id: number, season: number) {
  return tmdbGet<{ episodes: EpisodeDetail[] }>('/tv/' + id + '/season/' + season, '');
}

export function movieDetail(id: number) {
  return tmdbGet<MovieDetail>('/movie/' + id, '&append_to_response=credits,alternative_titles');
}

export function englishTitle(id: number) {
  return tmdbGet<TmdbResult>('/movie/' + id, '', 'en-US').then(d => d.title || '');
}

function tmdbGet<T>(path: string, params: string, language = 'cs-CZ'): Promise<T> {
  const url = 'https://api.themoviedb.org/3' + path +
    '?api_key=' + encodeURIComponent(getTmdbKey() || '') + '&language=' + language + (params || '');
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error('TMDB ' + res.status);
    return res.json();
  });
}
