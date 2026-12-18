import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { persistentMap } from '../../src/core/storage';
import { readRecoPos } from '../../src/features/recommendations/position';

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null }); });

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('cache slučuje zápisy, odstraní nejstarší položku a při odchodu zapíše hned', () => {
  vi.useFakeTimers();
  const setItem = vi.fn();
  vi.stubGlobal('localStorage', { getItem: () => '{"old":{"t":1}}', setItem });
  const cache = persistentMap('k', 2);
  cache.set('a', { t: 2 });
  cache.set('b', { t: 3 });
  expect(cache.get('b')).toEqual({ t: 3 });
  expect(setItem).not.toHaveBeenCalled();
  vi.advanceTimersByTime(150);
  expect(setItem).toHaveBeenCalledExactlyOnceWith('k', '{"a":{"t":2},"b":{"t":3}}');
  cache.set('c', { t: 4 });
  cache.flush();
  vi.advanceTimersByTime(1000);
  expect(setItem).toHaveBeenCalledTimes(2);
});
it('plné nebo rozbité úložiště nezastaví aplikaci', () => {
  vi.stubGlobal('localStorage', { getItem: () => '{', setItem() { throw Error(); } });
  const cache = persistentMap('k', 2);
  cache.set('x', { t: 1 });
  cache.flush();
  expect(cache.get('x')).toEqual({ t: 1 });
});
it('obnovení pozice expiruje po šesti hodinách', () => {
  vi.useFakeTimers();
  const pos = { t: Date.now(), c: 2, r: 3, g: 1 };
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(pos) });
  expect(readRecoPos()).toEqual(pos);
  vi.advanceTimersByTime(21600001);
  expect(readRecoPos()).toBeNull();
});
it('429 nezabere místo ve frontě, pauza se zdvojnásobí a fokus předběhne pozadí', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', { __PT_SCRAPE__: { perMin: 2, concurrency: 1, pause: 1000 } });
  const { scrapeAcquire } = await import('../../src/services/rateLimiter');
  const log: string[] = [];
  scrapeAcquire(done => done(429), 'user');
  scrapeAcquire(done => { log.push('bg'); done(200); }, 'bg');
  scrapeAcquire(done => { log.push('user'); done(429); }, 'user');
  vi.advanceTimersByTime(999);
  expect(log).toEqual([]);
  vi.advanceTimersByTime(150);
  expect(log).toEqual(['user']);
  vi.advanceTimersByTime(1899);
  expect(log).toEqual(['user']);
  vi.advanceTimersByTime(200);
  expect(log).toEqual(['user','bg']);
});
it('anonymní limit pustí pět dotazů za minutu, potom další', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', { body: {}, querySelector: () => ({}) });
  vi.stubGlobal('location', { pathname: '/' });
  const { scrapeAcquire } = await import('../../src/services/rateLimiter');
  let total = 0;
  for (let i = 0; i < 6; i++) scrapeAcquire(done => { total++; done(200); }, 'user');
  expect(total).toBe(5);
  vi.advanceTimersByTime(60100);
  expect(total).toBe(6);
});
it('přihlášený má šestnáct míst na pozadí a čtyři vyhrazená pro fokus', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('window', {});
  vi.stubGlobal('document', { body: {} });
  vi.stubGlobal('location', { pathname: '/oblibena-videa/' });
  const { scrapeAcquire } = await import('../../src/services/rateLimiter');
  const log: string[] = [];
  for (let i = 0; i < 17; i++) scrapeAcquire(done => { log.push('bg'); done(200); });
  expect(log).toHaveLength(16);
  for (let i = 0; i < 5; i++) scrapeAcquire(done => { log.push('user'); done(200); }, 'user');
  expect(log).toHaveLength(20);
  vi.advanceTimersByTime(60100);
  expect(log.slice(20)).toEqual(['user', 'bg']);
});
it('zneplatní záznam jen podle jeho odkazu, při návratu obnoví nová data', () => {
  let json = '{"a":{"t":1},"b":{"t":2}}';
  vi.stubGlobal('localStorage', { getItem: () => json, setItem: (_: string, value: string) => {json=value;} });
  const cache = persistentMap('k', 4);
  cache.removeWhere(entry => entry.t === 2);
  cache.flush();
  expect(json).toBe('{"a":{"t":1}}');
  json = '{"a":{"t":3}}';
  cache.reload();
  expect(cache.get('a')).toEqual({t:3});
});
