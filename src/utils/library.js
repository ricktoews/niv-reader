import { useState } from 'react';
import { read, save, label } from './reading';
import { books, bookData } from './book-data';

export const sections = {
  bookmarks: 'Bookmarks',
  highlights: 'Highlights',
  memory: 'Memory passages',
  history: 'Practice history'
};

export function reference(item) {
  return label(item) + (item.end > item.verse ? '–' + item.end : '');
}

function loadLibrary() {
  const stored = read('library');
  const result = {};
  for (const key of Object.keys(sections)) {
    const items = stored?.[key];
    result[key] = Array.isArray(items) ? items.filter(item =>
      item && books.includes(item.book) && Number.isInteger(item.chapter) &&
      item.chapter > 0 && item.chapter <= bookData[item.book] &&
      Number.isInteger(item.verse) && item.verse > 0 &&
      (item.end == null || (Number.isInteger(item.end) && item.end >= item.verse)) &&
      (key !== 'history' || Number.isFinite(item.completed))) : [];
  }
  return result;
}

export function useLibrary() {
  const [items, setItems] = useState(loadLibrary);
  const [unsaved, setUnsaved] = useState(false);

  function update(key, list) {
    const updated = { ...items, [key]: list };
    setItems(updated);
    setUnsaved(!save('library', updated));
  }

  function has(key, item) {
    return items[key].some(saved => reference(saved) === reference(item));
  }

  function toggle(key, item) {
    update(key, has(key, item)
      ? items[key].filter(saved => reference(saved) !== reference(item))
      : [item, ...items[key]]);
  }

  function complete(item) {
    update('history', [{...item, completed: Date.now()}, ...items.history]);
  }

  function remove(key, item) {
    update(key, items[key].filter(saved => saved !== item));
  }

  return { items, has, toggle, complete, remove, unsaved };
}
