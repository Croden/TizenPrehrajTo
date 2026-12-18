import type { Availability, Video, Movie } from './types';
import { isSeriesEpisode, normTitle, titleKey, videoTitleQuery } from './titleParser';
import { describeVideo, type VideoInfo } from './videoInfo';

export function currentYear() { return String(new Date().getFullYear()); }

export function isUsableVersion(item: Video, runtime?: number) {
  const minimum = runtime ? Math.min(40 * 60, runtime * 60 * .65) : 40 * 60;
  if (item.duration != null && item.duration < minimum) return false;
  return !(item.rating < 0);
}

// Shoda názvu je nutná i při shodě roku. Překlad a originál mohou
// být v názvu souboru vedle sebe. Číslo pokračování se nikdy neodřezává.
export function matchTitle(name: string, m: Movie, favorite = false) {
  const n = normTitle(name);
  if (isSeriesEpisode(name) || / (trailer|upoutavka|teaser|bonus|bonusy|making of|film o filmu|dokument o filmu) /.test(n)) return 0;
  const parsed = videoTitleQuery(name);
  const title = titleKey(parsed.title);
  const names = [m.title, m.orig].concat(m.aliases || []).filter(Boolean).map(titleKey).filter(Boolean);
  if (!title || !names.some(a => title === a || title === a + ' 1' || names.some(b => title === a + ' ' + b))) return 0;
  if (!m.year || parsed.year === m.year) return 3;
  if (!parsed.year) return favorite || m.year !== currentYear() ? 1 : 0;
  return !favorite && m.year !== currentYear() && Math.abs(+parsed.year - +m.year) === 1 ? 2 : 0;
}

export function isMovieVersion(item: Video, m: Movie) {
  if (m.runtime && item.duration != null) {
    // TMDB udává minuty, web sekundy. Rezerva pro kratší střih i delší edici.
    const ratio = item.duration / (m.runtime * 60);
    if (ratio < .65 || ratio > 1.45) return false;
  }
  return !!matchTitle(item.title, m);
}

export function isFavoriteVersion(item: Video, m: Movie) {
  return !!matchTitle(item.title, m, true);
}

export function scoreVersion(item: Video, preferSubtitles = false, info = describeVideo(item)) {
  let score = info.cz ? 100 : info.sk ? 40 : 0;
  if (preferSubtitles) {
    if (info.czSub) score = 300;
    else if (info.skSub) score = 180;
    else if (info.tit && !info.foreignSub) score = 200;
    if (info.subtitles === 'soft') score += 4;
  }
  if (info.dubbing === 'AI' || info.dubbing === 'amatérský') score -= 12;
  if (info.resolution === '4K') score += 25;
  else if (info.resolution === '1080p') score += 20;
  else if (info.resolution === '720p') score += 10;
  if (info.source === 'BluRay' || info.source === 'WEB-DL') score += 5;
  else if (info.source === 'WEBRip' || info.source === 'HDTV') score += 2;
  if (info.mbps) score += Math.min(4, Math.floor(info.mbps / 3));
  if (info.stereo3d) score -= 90;
  if (info.source === 'CAM') score -= 500;
  return score + Math.min(Math.max(item.rating || 0, 0), 50);
}

export function summarizeVersions(items: Video[], m: Movie, penalty?: (info: VideoInfo) => number) {
  const summary: Omit<Availability, 't'> = { n: 0, d: 0, low: true, skOnly: true, foreign: true };
  let cz = 0, sub = 0;
  const top = [-Infinity, -Infinity];
  for (const item of items) {
    if (!isUsableVersion(item, m.runtime) || !isMovieVersion(item, m)) continue;
    const info = describeVideo(item);
    summary.n++;
    if (info.cz || info.unknown) summary.d++;
    if (info.cz) cz++;
    if (info.czSub) sub++;
    if (info.unknown || (info.tit && !info.czSub && !info.foreignSub && !info.skSub)) summary.unknown = true;
    if (!info.sk || info.cz || info.czSub || info.en) summary.skOnly = false;
    if (!info.foreign && !info.foreignSub) summary.foreign = false;
    if (info.source !== 'CAM') summary.low = false;
    const cost = penalty ? penalty(info) : 0;
    const href = item.href.replace(/^https?:\/\/prehrajto\.cz/i, '').split(/[?#]/)[0];
    for (let mode = 0; mode < 2; mode++) {
      const score = scoreVersion(item, !!mode, info) - cost;
      if (score <= top[mode]) continue;
      top[mode] = score;
      const detail = info.source === 'CAM' ? 'KINO' : info.resolution;
      summary[mode ? 'adult' : 'kids'] = { href: /^\/[^/]/.test(href) ? href.slice(0, 250) : '', detail };
    }
  }
  summary.cz = cz;
  summary.sub = sub;
  if (summary.adult?.href === summary.kids?.href && summary.adult?.detail === summary.kids?.detail) delete summary.adult;
  return summary;
}

export function warningFor(s: Omit<Availability, 't'>, adult: boolean) {
  if (!s.n) return 'Nedostupné';
  if (s.low) return 'Špatná kvalita';
  if (s.unknown) return '';
  if (s.skOnly) return 'Jen slovensky';
  if (!s.d && !s.sub && s.foreign) return 'Bez češtiny';
  if (adult && s.sub) return '';
  if (adult && s.cz && !s.sub) return 'Jen dabing';
  return s.d ? '' : 'Bez dabingu';
}

export function evaluateVersions(items: Video[], m: Movie) {
  const { n, d } = summarizeVersions(items, m);
  return { n, d };
}

// V dřívějších záznamech za rozlišením následují jazyky a titulky.
export function posterQuality(detail?: string, low?: boolean) {
  if (low) return 'KINO';
  switch ((detail || '').split(' · ')[0]) {
    case 'KINO': return 'KINO';
    case '4K': return '4K';
    case '1080p': return 'FHD';
    case '720p': return 'HD';
    case '480p': return 'SD';
    default: return '';
  }
}
