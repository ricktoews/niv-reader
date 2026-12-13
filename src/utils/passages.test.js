import { createPassages } from './passages';

const verses = [{verse: 1, text: 'Sample'}];
const response = {ok: true, json: async () => verses};
const john = chapter => ({book: 'John', chapter});

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue(response);
});

test('shares pending requests and keeps only adjacent chapters', async () => {
  const cache = createPassages();
  const current = cache.open(john(3));
  await current.passage;
  expect(fetch).toHaveBeenCalledTimes(1);
  current.preload();
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(fetch.mock.calls.map(([url]) => url.slice(-6))).toEqual(['John/3','John/4','John/2']);
  const next = cache.open(john(4));
  await next.passage;
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(cache.cached(john(4))).toBe(verses);
  expect(cache.cached(john(3))).toBe(verses);
  expect(cache.cached(john(2))).toBeUndefined();
});

test('retries an unsuccessful preload across a book boundary', async () => {
  const cache = createPassages();
  const current = cache.open(john(21));
  await current.passage;
  fetch.mockRejectedValueOnce(new Error('offline'));
  current.preload();
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(await cache.open({book:'Acts', chapter:1}).passage).toBe(verses);
  expect(fetch).toHaveBeenCalledTimes(4);
});
