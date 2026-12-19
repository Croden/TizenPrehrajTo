// Skutečný klíč používá jen Node. Náhled ani test ho neposílá do stránky.
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

function createTmdbClient() {
  const file = path.join(__dirname, '../.env');
  if (!fs.existsSync(file)) return null;
  const key = parseEnv(fs.readFileSync(file, 'utf8')).TMDB_API_KEY;
  if (!key) return null;
  return async function query(route, params) {
    if (!/^\/3\/(discover\/(movie|tv)|tv\/\d+(?:\/season\/\d+)?|trending\/movie\/week|search\/(movie|multi|tv)|movie\/\d+(?:\/recommendations)?)$/.test(route)) {
      return { status: 404, body: '{}' };
    }
    const url = new URL(route, 'https://api.themoviedb.org');
    url.search = params.toString();
    url.searchParams.set('api_key', key);
    try {
      const result = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' });
      if (!result.ok) return { status: result.status, body: '{}' };
      return { status: 200, body: await result.text() };
    } catch {
      return { status: 502, body: '{}' };
    }
  };
}
module.exports = createTmdbClient;
