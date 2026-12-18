import { it, expect } from 'vitest';
import { cleanMovieQuery, isSeriesEpisode, videoTitleQuery } from '../../src/domain/titleParser';
import { posterQuality, isMovieVersion, isFavoriteVersion, scoreVersion, summarizeVersions, warningFor } from '../../src/domain/versionScoring';
import { describeVideo } from '../../src/domain/videoInfo';
import { parseSearchResults } from '../../src/services/prehrajto';

const movie = { title: 'Ostrov', orig: 'Island', id: 20, year: '2019', vote: 8, runtime: 160, aliases: ['Na ostrově'] };
const v = (s: string, duration = 9600) => ({ title: s, duration, href: '/test', rating: 1 });
it.each([
  ['Blade Runner 2049 (2017) 1080p', 'blade runner 2049', '2017'],
  ['Blade Runner 2049', 'blade runner 2049', null],
  ['1917 (2019) CZ dabing', '1917', '2019'],
  ['Český sen', 'cesky sen', null],
  ['2001: Vesmírná odysea (1968)', '2001 vesmirna odysea', '1968'],
  ['Star Wars: Epizoda IV – Nová naděje (1977)', 'star wars epizoda iv nova nadeje', '1977'],
])('rok a název %s', (input, title, year) => {
  expect(cleanMovieQuery(input!)).toEqual({title, year});
  expect(videoTitleQuery(input!)).toEqual({title, year});
  expect(isSeriesEpisode(input!)).toBe(false);
});
it.each(['Návrat na Ostrov 2019', 'Ostrov 2 CZ', 'Ostrov II 2019', 'Ostrov S01E05 2019',
  'Ostrov 2019 trailer', 'Ostrov 2019 bonus', 'Ostrov 2019 film o filmu', 'Ostrov 2023', 'Ostrov 2019 making of'])(
  'vyřadí jiný titul a bonusy %s', title => {
    expect(isMovieVersion(v(title), movie)).toBe(false);
    expect(isFavoriteVersion(v(title), movie)).toBe(false);
    expect(summarizeVersions([v(title)], movie).n).toBe(0);
  });
it.each(['Island 2019', 'Island (Ostrov) (2019)', 'Na ostrově 2019', 'Ostrov 2018 1080p', 'Ostrov CZ'])(
  'verze %s', name => expect(isMovieVersion(v(name), movie)).toBe(true));
it('pokračování a délka dle detailu', () => {
  expect(isMovieVersion(v('Ostrov II CZ 2019'), {...movie, title:'Ostrov 2'})).toBe(true);
  expect(isMovieVersion(v('Ostrov 2019', 3300), movie)).toBe(false);
  expect(isMovieVersion(v('Ostrov 2019', 1800), {...movie, runtime: 31})).toBe(true);
});
it.each(['SK dabing CZ titulky','EN dabing','bez dabingu','CZ titulky','SKdab CZtit'])(
  'žádný český dabing %s', name => {
    expect(scoreVersion(v(name))).toBeLessThan(scoreVersion(v('CZ dabing')));
    expect(summarizeVersions([v('Ostrov 2019 ' + name)], movie).d).toBe(0);
  });
it('více jazyků, typ titulků a dabingu', () => {
  expect(describeVideo(v('Ostrov CZ SK dabing EN CZ tit natvrdo'))).toMatchObject({ cz:true, sk:true, czSub:true, subtitles:'hard' });
  expect(describeVideo(v('Ostrov EN CZ titulky vypínatelné'))).toMatchObject({cz:false, en:true, czSub:true, subtitles:'soft'});
  expect(describeVideo(v('CZ AI dabing'))).toMatchObject({dubbing:'AI'});
  expect(describeVideo(v('CZ amatérský dabing'))).toMatchObject({dubbing:'amatérský'});
  expect(describeVideo(v('Ostrov CZ dabing EN titulky'))).toMatchObject({cz:true, czSub:false});
});
it('kvalita a datový tok z velikosti souboru', () => {
  const item = parseSearchResults('<a href="/abc" class="video--link" title="Kino 4K BluRay x265 DV Atmos Extended"><div class="video__tag--time">02:00:00</div><div class="video__tag--size">9,0 GB</div></a>')[0];
  expect(describeVideo(item)).toMatchObject({resolution:'4K',source:'BluRay',codec:'HEVC',hdr:'Dolby Vision',sound:'Atmos',edition:'Extended',mbps:10});
});
it.each([
  ['CZ dabing','', 'Jen dabing'],['CZ titulky','Bez dabingu',''],['SK dabing','Jen slovensky','Jen slovensky'],
  ['EN','Bez češtiny','Bez češtiny'],['1080p','',''],['CZ CAM','Špatná kvalita','Špatná kvalita'],
  ['CZ dabing CZ titulky','',''],['SK dabing CZ titulky','Bez dabingu',''],
])('štítky podle profilu %s', (name, kids, adult) => {
  const summary = summarizeVersions([v('Ostrov 2019 '+name)], movie);
  expect(warningFor(summary, false)).toBe(kids);
  expect(warningFor(summary, true)).toBe(adult);
});

import { selectTracks } from '../../src/domain/tracks';
it('originál z TMDB má přednost před angličtinou, při chybějících titulcích dabing', () => {
  const sound = [{language:'en'}, {language:'cs'}, {language:'fr'}];
  expect(selectTracks(sound, [{language:'slk'}, {language:'cze'}], true, {}, 'fr')).toEqual({sound:2,text:1});
  expect(selectTracks(sound, [], true, {}, 'fr')).toEqual({sound:1,text:-1});
  expect(selectTracks(sound, [{language:'cs',label:'Forced'}], false, {})).toEqual({sound:1,text:0});
  expect(selectTracks([{language:'en'},{language:'sk'}], [{language:'cs'}], false, {})).toEqual({sound:1,text:-1});
});

// Veřejné názvy z 13 dotazů na prehrajto.cz, 18. 12. 2026.
// Očekávání se týká výslovného popisu souboru, skutečné stopy neznáme.
import titles from './video-titles.json';
it.each(titles as [string, Record<string, unknown>][])('katalog %s', (title, expected) => {
  const info = describeVideo(v(title));
  expect({ ...info, year: videoTitleQuery(title).year, episode: isSeriesEpisode(title) }).toMatchObject(expected);
});

it('jazykové značky oddělí od názvu, doplňků a záporů', () => {
  expect(describeVideo(v('Český sen (2004) 1080p')).unknown).toBe(true);
  expect(describeVideo(v('Kino CZEN CZ titulky'))).toMatchObject({ cz:true, en:true, czSub:true });
  expect(describeVideo(v('Kino SK dabing, CZ titulky'))).toMatchObject({sk:true,cz:false,czSub:true});
  expect(describeVideo(v('Kino ENG bez CZ dabingu'))).toMatchObject({cz:false, en:true});
  expect(describeVideo(v('Kino EN bez CZ titulků'))).toMatchObject({cz:false, czSub:false});
  expect(describeVideo(v('Kino CZ + EN, titulky CZ'))).toMatchObject({cz:true, czSub:true});
  expect(describeVideo(v('Kino CZ dabing, titulky SK'))).toMatchObject({cz:true, czSub:false, skSub:true});
});
it('výslovné číslo prvního dílu, další díl s římskou číslicí a rokem', () => {
  expect(isMovieVersion(v('Ostrov 1 2019 CZ'), movie)).toBe(true);
  expect(isMovieVersion(v('Ostrov II Návrat (2019)'), {...movie, title:'Ostrov 2 Návrat'})).toBe(true);
});
it('načte skutečnou délku a velikost i za dlouhým náhledem v poslední kartě', () => {
  const html = '<a class="video--link" href="/v" title="Kino"><div>' + ' '.repeat(6500) +
    '</div><div class="video__tag--time">01:32:23</div><div class="video__tag--size">7.21 GB</div></a>';
  expect(parseSearchResults(html)[0]).toMatchObject({duration:5543, bytes:7210000000});
});
it('speciální stereoskopická verze se označí a běžný záznam má přednost', () => {
  const side = v('Kino 1080p CZ EN H-SBS.mkv');
  expect(describeVideo(side).stereo3d).toBe(true);
  expect(scoreVersion(side)).toBeLessThan(scoreVersion(v('Kino 720p CZ')));
});
it.each(['CZ titulky SK dabing','CZtit ENG dab','SK dab CZ titulky'])('nezaměňuje zvuk a titulky %s', tags => {
  expect(describeVideo(v(tags))).toMatchObject({ cz:false, czSub:true });
});
it('když známe označení originálu a přepínatelných titulků, vybere se originál', () => {
  expect(describeVideo(v('Kino Original EN CZ tit vypínatelné'))).toMatchObject({original:true, czSub:true, subtitles:'soft'});
});

it.each([['1080p · CZ · SK TIT','FHD'],['720p','HD'],['4K','4K'],['KINO','KINO'],['CZ TIT',''],['','']])(
  'z údajů %s nechá na posteru jen rozlišení', (detail, label) => expect(posterQuality(detail)).toBe(label)
);
it('kino má přednost před údajným rozlišením', () => {
  const versions = summarizeVersions([v('Ostrov 2019 1080p CAM CZ')], movie);
  expect(versions.kids?.detail).toBe('KINO');
  expect(posterQuality('1080p · CZ', true)).toBe('KINO');
});
