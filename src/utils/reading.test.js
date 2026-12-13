import { parseReference, recent, remember } from './reading';

test.each([
  ['Rom 8', 'Romans', 8, undefined],
  ['1 Cor 13', '1 Corinthians', 13, undefined],
  ['Psalm 119:105', 'Psalms', 119, 105],
  ['jn3:16', 'John', 3, 16],
  ['Song of Songs 2:1', 'Song of Songs', 2, 1],
])('parses %s', (query, book, chapter, verse) => {
  expect(parseReference(query)).toEqual({book, chapter, verse});
});

test('rejects ambiguous books and invalid chapters', () => {
  expect(parseReference('Jo 2').error).toBeTruthy();
  expect(parseReference('John 22').error).toBeTruthy();
  expect(parseReference('John 3:0').error).toBeTruthy();
});

test('keeps five distinct chapters with the latest verse first', () => {
  for (let chapter = 1; chapter <= 6; chapter++) remember('John', chapter, 1);
  remember('John', 4, 9);
  expect(recent().map(item => item.chapter)).toEqual([4, 6, 5, 3, 2]);
  expect(recent()[0].verse).toBe(9);
});
