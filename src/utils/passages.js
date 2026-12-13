import { getNextChapter, getPrevChapter } from './book-data';

const key = ({ book, chapter }) => encodeURIComponent(book) + '/' + chapter;

async function request(path, controller) {
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch('https://niv.toews-api.com/rest.php/getpassage/' + path,
      { signal: controller.signal });
    if (!response.ok) throw new Error('Passage unavailable');
    const verses = await response.json();
    if (!Array.isArray(verses) || !verses.length ||
      verses.some(v => !v.verse || typeof v.text !== 'string')) {
      throw new Error('Invalid passage');
    }
    return verses;
  } finally {
    clearTimeout(timer);
  }
}

// Keep only the open chapter and its neighbors, including requests in progress.
export function createPassages() {
  const entries = new Map();
  function load(reference) {
    const path = key(reference);
    if (!entries.has(path)) {
      const controller = new AbortController();
      const entry = { controller };
      entry.promise = request(path, controller).then(verses => {
        entry.verses = verses;
        return verses;
      }).catch(error => {
        if (entries.get(path) === entry) entries.delete(path);
        throw error;
      });
      entries.set(path, entry);
    }
    return entries.get(path).promise;
  }

  function prune(keep = []) {
    for (const [path, entry] of entries) {
      if (!keep.includes(path)) {
        entries.delete(path);
        if (!entry.verses) entry.controller.abort();
      }
    }
  }

  return {
    cached: reference => entries.get(key(reference))?.verses,
    clear: () => prune(),
    open(reference) {
      const neighbors = [getNextChapter(reference), getPrevChapter(reference)];
      prune([reference, ...neighbors].map(key));
      return {
        passage: load(reference),
        preload() {
          if (navigator.connection?.saveData) return;
          // Failed background requests are retried on navigation.
          neighbors.forEach(item => load(item).catch(() => {}));
        }
      };
    }
  };
}
