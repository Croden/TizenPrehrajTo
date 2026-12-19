import { scrapeAcquire } from '../../services/rateLimiter';
import { type SearchContext, saveSearchContext } from '../search/context';

// Náhradní dotaz nahradí stránku, aby Zpět vedlo přímo na seznam dílů.
export function tryEpisodeSearch(ctx: SearchContext, interacted: boolean) {
  const { series, query } = ctx;
  const listing = document.getElementById('snippet-videoListing-videoListingWrapper');
  if (!ctx.auto || !series || !listing) return;
  saveSearchContext(ctx, query, { series });
  if (interacted || location.search || document.querySelector('.pt-best')) return;
  const index = series.queries.indexOf(query);
  if (index < 0) return;
  const next = series.queries[index + 1];
  if (!next) {
    const notice = document.createElement('p');
    notice.className = 'pt-series-message pt-no-episode';
    notice.textContent = 'Tento díl se nepodařilo najít. Zkus upravit název ve vyhledávání.';
    listing.parentNode?.insertBefore(notice, listing);
    return;
  }
  let cancelled = false;
  const cancel = () => { cancelled = true; };
  const events = ['keydown', 'click', 'input', 'pagehide'];
  for (const event of events) window.addEventListener(event, cancel, true);
  // Ponechat prostor i pozdě doplněným kartám webu.
  setTimeout(() => {
    scrapeAcquire(done => {
      for (const event of events) window.removeEventListener(event, cancel, true);
      done(0);
      if (cancelled || document.querySelector('.pt-best') || !document.body.contains(listing)) return;
      saveSearchContext(ctx, next, { auto: true, series });
      location.replace('/hledej/' + encodeURIComponent(next));
    }, 'user');
  }, 350);
}
