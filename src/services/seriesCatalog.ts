import { seriesOrder } from '../domain/series';
import type { RowConfig } from '../domain/types';
import { tmdbFetch } from './tmdb';

// Stahování běží souběžně. Postery vybíráme od horní řady dolů,
// aby pořadí síťových odpovědí neměnilo výběr ani návrat na poster.
export function firstSeriesPages(rows: RowConfig[]) {
  const order = seriesOrder();
  let previous = Promise.resolve();
  return rows.map(cfg => {
    const request = cfg.recent ? Promise.resolve({ results: cfg.recent, total_pages: 1 }) : tmdbFetch(cfg, 1);
    const page = Promise.all([previous, request.catch(() => null)]).then(([, data]) => {
      if (!data) throw new Error('Sekce seriálů není dostupná');
      return { results: order(data.results || [], cfg), total_pages: data.total_pages };
    });
    previous = page.then(() => {}, () => {});
    return page;
  });
}
