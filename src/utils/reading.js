import { books, bookData } from './book-data';

const normalize = name => name.toLowerCase().replace(/[.\s]/g, '');
const aliases = { ps: 'Psalms', jn: 'John', mt: 'Matthew', mk: 'Mark', lk: 'Luke',
  '1jn': '1 John', '2jn': '2 John', '3jn': '3 John', phil: 'Philippians' };

export function parseReference(query) {
  const match = query.trim().match(/^(.+?[a-z.])\s*(\d+)\s*(?::\s*(\d+))?$/i);
  if (!match) return null;
  const name = normalize(match[1]);
  const candidates = books.filter(book => normalize(book).startsWith(name));
  const book = candidates.find(book => normalize(book) === name) ||
    aliases[name] || (candidates.length === 1 && candidates[0]);
  if (!book) return { error: 'Enter a full book name or a more specific abbreviation.' };
  const chapter = Number(match[2]);
  if (!chapter || chapter > bookData[book]) {
    return { error: 'Choose a chapter from 1 to ' + bookData[book] + ' for ' + book + '.' };
  }
  const verse = Number(match[3]);
  if (match[3] && (!verse || !Number.isSafeInteger(verse))) {
    return { error: 'Enter a verse number starting at 1.' };
  }
  return { book, chapter, verse: verse || undefined };
}

export function label({ book, chapter, verse }) {
  return book + ' ' + chapter + (verse ? ':' + verse : '');
}

function read(key) {
  try { return JSON.parse(localStorage.getItem('niv.' + key)); }
  catch { return null; }
}

export function save(key, value) {
  try { localStorage.setItem('niv.' + key, JSON.stringify(value)); }
  catch { /* Reading still works when browser storage is unavailable. */ }
}

export function textSize() {
  const size = read('size');
  return Number.isInteger(size) && size >= 16 && size <= 30 ? size : 20;
}

export function recent() {
  const list = read('recent');
  return Array.isArray(list) ? list.filter(item => item && books.includes(item.book) &&
    Number.isInteger(item.chapter) && item.chapter >= 1 && item.chapter <= bookData[item.book] &&
    Number.isInteger(item.verse) && item.verse > 0).slice(0, 5) : [];
}

export function remember(book, chapter, verse) {
  const others = recent().filter(item => item.book !== book || item.chapter !== +chapter);
  save('recent', [{ book, chapter: +chapter, verse: +verse }, ...others.slice(0, 4)]);
}

export const themes = ['Light', 'Sepia', 'Dark'];

export function appearance() {
  const theme = read('theme');
  const spacing = read('spacing');
  return {
    size: textSize(),
    theme: themes.includes(theme) ? theme : 'Light',
    spacing: typeof spacing === 'number' && spacing >= 1.3 && spacing <= 2.3 ? spacing : 1.7
  };
}
