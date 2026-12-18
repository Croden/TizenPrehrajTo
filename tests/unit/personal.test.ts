import { expect, it } from 'vitest';
import { mixSuggestions, watchedFilms } from '../../src/domain/personal';
import type { TmdbResult } from '../../src/domain/types';

const film = (id: number, title: string, genre = 16, year = 2020): TmdbResult =>
  ({ id, title, genre_ids: [genre], poster_path: '/p', release_date: year + '-01-01' });

it('přeskočí epizody, odliší remaky a pozná viděný film podle originálu', () => {
  const watched = watchedFilms([{title:'Film (1999) CZ dabing'}, {title:'Seriál S01E01'}]);
  expect(watched).toHaveLength(1);
  const films = [film(1,'Film'), {...film(2,'Jiný',16,1999), original_title:'Film'}, film(3,'Film',16,1999)];
  expect(mixSuggestions([films], watched, false).map(m => m.id)).toEqual([1]);
});
it('v dětském režimu vynechá nevhodné tipy, vždy vynechá budoucí a explicitní filmy', () => {
  const films = [film(4,'Horor',27), film(5,'Drama',18), film(6,'Animovaný'), film(7,'Budoucí',16,2099),
    {...film(8,'Explicitní'), adult:true}];
  expect(mixSuggestions([films], [], false).map(m => m.id)).toEqual([6]);
  expect(mixSuggestions([films], [], true).map(m => m.id)).toEqual([4,5,6]);
});
