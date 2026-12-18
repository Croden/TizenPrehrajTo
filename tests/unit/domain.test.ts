import { it, expect, describe } from 'vitest';
import { cleanMovieQuery, videoTitleQuery, videoQueryCandidates, pickTitleMatch } from '../../src/domain/titleParser';
import { evaluateVersions, scoreVersion, isFavoriteVersion } from '../../src/domain/versionScoring';
import { parseSubtitles } from '../../src/domain/subtitleParser';
import { parseSearchResults } from '../../src/services/prehrajto';
import { activeRecoRows } from '../../src/features/recommendations/rows';

describe('Hledání a párování', () => {
  it.each([
    ['Sám doma 1 (1990) - CZ Dabing. Top2026', 'sam doma 1', '1990'],
    ['Přátelé S01E05 CZ dabing', 'pratele', null],
    ['Přátelé 1x05 HD', 'pratele', null],
    ['#Avengers_Endgame_Encore_(2026)_CZ_DABING', 'avengers endgame encore', '2026'],
  ])('%s', (input, title, year) => expect(videoTitleQuery(input)).toEqual({ title, year }));

  it('nesmaže číselný název', () => expect(cleanMovieQuery('1917').title).toBe('1917'));
  it('odstraní rok a kvalitu', () => expect(cleanMovieQuery('Shrek 2 (2004) CZ 1080p')).toEqual({ title: 'shrek 2', year: '2004' }));
  it('zkracuje postupně a na jediné slovo jen bez čísla', () => {
    expect(videoQueryCandidates('sam doma 1')).toEqual(['sam doma 1', 'sam doma']);
    expect(videoQueryCandidates('shrek 2')).toEqual(['shrek 2', 'shrek']);
  });
  it('upřednostní přesný rok, vynechá osoby a výsledky bez obrázků', () => {
    const candidate = { title: 'Film', id: 1, poster_path: '/a', release_date: '2021', vote_count: 1 };
    const list = [candidate, { ...candidate, id: 2, vote_count: 500, release_date: '1997' },
      { ...candidate, id: 3, media_type: 'person', vote_count: 999 }, { ...candidate, poster_path: '', vote_count: 999 }];
    expect(pickTitleMatch(list, 'film', '2021')?.id).toBe(1);
    expect(pickTitleMatch(list, 'film')?.id).toBe(2);
    expect(pickTitleMatch(list, 'jiný')).toBeNull();
  });
});

const video = (title: string, duration = 5400, rating = 1) => ({ title, duration, rating, href: '/a' });
const film = { title: 'Kino', orig: '', year: '2019', vote: 8, id: 3 };
describe('Verze filmu', () => {
  it.each(['CZ', 'CZ dabing', '1080p', 'česky', 'CZdub'])('možný dabing %s', suffix =>
    expect(evaluateVersions([video('Kino 2019 ' + suffix)], film)).toEqual({ n: 1, d: 1 }));
  it.each(['cztit.mp4', 'CZ titulky', 'EN', 'SK dabing', 'CZTitulky'])('bez dabingu %s', suffix =>
    expect(evaluateVersions([video('Kino 2019 ' + suffix)], film)).toEqual({ n: 1, d: 0 }));
  it('odmítne trailer, dislike a jiný rok', () => {
    expect(evaluateVersions([video('Kino 2019', 240), video('Kino 2019', 4000, -1), video('Kino 2010')], film).n).toBe(0);
  });
  it('respektuje oblíbené a rok', () => {
    expect(isFavoriteVersion(video('Kino CAM'), film)).toBe(true);
    expect(isFavoriteVersion(video('Kino 2022'), film)).toBe(false);
  });
  it('preferuje dabing a penalizuje CAM', () => {
    expect(scoreVersion(video('CZ dabing 720p'))).toBeGreaterThan(scoreVersion(video('4K EN')));
    expect(scoreVersion(video('CZ dabing CAM'))).toBeLessThan(scoreVersion(video('EN')));
  });
  it('načte metadata z HTML a dekóduje entity', () => {
    const html = '<a class="video--link" href="/a"><div class="video__tag--time">01:30:00</div><h3 class="video__title">A &amp; B</h3></a>';
    expect(parseSearchResults(html)[0]).toMatchObject({ title: 'A & B', href: '/a', duration: 5400 });
  });
});

it('VTT a SRT se seřadí, neplatný blok se přeskočí', () => {
  const cues = parseSubtitles('WEBVTT\r\n\r\n00:03.5 --> 00:04.25\r\nB\r\n\r\n1\n00:00:01,001 --> 00:00:02,000\n<i>A</i>\n\nX --> Y\nZ');
  expect(cues).toEqual([{ s: 1.001, e: 2, text: '<i>A</i>' }, { s: 3.5, e: 4.25, text: 'B' }]);
});

it.each([[11,14,false],[11,15,true],[12,31,true],[1,1,false]] as const)('sezóna %i/%i', (month, day, on) => {
  const rows = activeRecoRows(new Date(2026, month - 1, day));
  expect(rows).toHaveLength(16);
  expect(rows[0].title).toBe(on ? 'Vánoční' : 'Rodinné');
  expect(rows[2].boxed).toBe(on ? 'gray' : true);
});

it.each(['CZ tit', 'cztitulky', 'české titulky', 's českými titulky', 'CZ subs', 'titulky CZ', 'titulky'])(
  'dospělí upřednostní %s i před dobře hodnoceným dabingem ve 4K', suffix => {
    const sub = video('Kino 2019 ' + suffix);
    const dub = video('Kino 2019 CZ dabing 4K', 5400, 50);
    expect(scoreVersion(sub, true)).toBeGreaterThan(scoreVersion(dub, true));
    expect(scoreVersion(sub)).toBeLessThan(scoreVersion(dub));
  });

it('při výběru titulků se vyhne CAM a anglickým titulkům', () => {
  const dub = scoreVersion(video('Kino CZ dabing'), true);
  expect(scoreVersion(video('Kino CAM CZ tit'), true)).toBeLessThan(dub);
  expect(scoreVersion(video('Kino EN subs 4K'), true)).toBeLessThan(dub);
});

it.each([5, 12])('dospělí mají dvě skupiny bez rodinných řad v měsíci %i', month => {
  const date = new Date(2026, month - 1, 21);
  const rows = activeRecoRows(date, true);
  expect(rows).toHaveLength(16);
  expect(rows.filter(row => row.wide).map(row => row.title)).toEqual(['Populární', 'Vysoce hodnocené']);
  expect(rows.some(row => /rodin|animovan|pohádky/i.test(row.title))).toBe(false);
  expect(rows.find(row => row.title === 'Horory')?.params).toContain('&with_genres=27&');
  expect(rows.find(row => row.title === 'Sci-Fi')?.params).toContain('&with_genres=878&');
  expect(rows[0].theme === 'xmas').toBe(month === 12);
  expect(activeRecoRows(date)[1].title).toBe('Animované');
});
