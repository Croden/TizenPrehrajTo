import { expect, it } from 'vitest';
import { seriesOrder, episodeQueries, episodeNumber, progressFor, matchesEpisode, nextEpisode } from '../../src/domain/series';

const show = { id: 2190, title: 'Městečko South Park', orig: 'South Park' };
const ep = { season: 1, episode: 1 };
it.each(['South Park S01E01', 'South.Park.S1.E1.CZ', 'South Park 1x1', 'South Park 01x01',
  'Mestecko South Park - 1. série 1. díl'])('rozpozná %s', title => {
  expect(episodeNumber(title)).toEqual(ep);
  expect(matchesEpisode(title, show, ep)).toBe(true);
});
it.each(['South Park 1x10', 'South Park S11E01', 'South Park S01E101', 'South Park S01',
  'South Park 2 S01E01', 'Jiný South Park S01E01', 'South Park S01E01 trailer'])('vyřadí %s', title => {
  expect(matchesEpisode(title, show, ep)).toBe(false);
});
it('dotazy podle režimu, bez opakování a bez ořezu dlouhého čísla', () => {
  expect(episodeQueries(show, ep, true)).toEqual(['South Park S01E01', 'Městečko South Park S01E01', 'South Park 1x1', 'Městečko South Park 1x1']);
  expect(episodeQueries({ ...show, orig: show.title }, {season: 12, episode: 123}, false))
    .toEqual(['Městečko South Park S12E123', 'Městečko South Park 12x123']);
});
it('starší historie, rozkoukaný díl a přechod mezi řadami', () => {
  const seasons = [{season_number:1, episode_count:2},{season_number:3, episode_count:1}];
  const progress = progressFor(show, [
    { title: 'Jiný 3x1', finished:true, t: 4 },
    { title: 'South Park 1x2', position: 60, t: 3 },
    { title: 'South Park S01E01', finished:true, t: 2 },
    { title: 'South Park 1x2', finished:true, t: 1 },
  ]);
  expect(progress['S01E01'].finished).toBe(true);
  expect(nextEpisode(seasons, progress)).toEqual({ season:1, episode:2 });
  progress['S01E02'].finished = true;
  expect(nextEpisode(seasons, progress)).toEqual({ season:3, episode:1 });
});
it('v názvu souboru může být český i původní název seriálu', () => {
  expect(matchesEpisode('Městečko South Park (South Park) S01E01 CZ', show, ep)).toBe(true);
  expect(matchesEpisode('South Park - Městečko South Park 1x01', show, ep)).toBe(true);
});
it('historie s ID seriálu má přednost před názvem a neplete si stejnojmenný remake', () => {
  expect(progressFor(show, [
    { title: 'South Park S01E01', series: { ...ep, show: { id: 33 } }, t: 4, finished:true },
    { title: 'Video 1', series: { ...ep, show: { id: show.id } }, t: 3, finished:false },
  ])['S01E01'].finished).toBe(false);
});

it('odloží překryvy a při stejných výsledcích dá každé sekci jiný začátek', () => {
  const posters = Array.from({length:20}, (_,index) => ({id:index+1, poster_path:'/p'}));
  const order = seriesOrder();
  const first = order(posters, { priorityIds:[4,3,2] });
  expect(first.slice(0,3).map(item => item.id)).toEqual([4,3,2]);
  const second = order(posters, {});
  expect(second[0].id).toBe(9);
  expect(second).toHaveLength(20);
  const starts = [first,second];
  for (let i=2;i<8;i++) starts.push(order(posters, {}));
  expect(new Set(starts.map(items => items[0].id)).size).toBe(8);
});

it('na začátku sekce upřednostní názvy použitelné pro hledání a zbytek ponechá dostupný', () => {
  const results = [{id:1, name:'ドラえもん', poster_path:'/1'}, {id:2, name:'Arabela', poster_path:'/2'}];
  expect(seriesOrder()(results, {}).map(m => m.id)).toEqual([2,1]);
});
