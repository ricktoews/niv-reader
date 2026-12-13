import React, { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './App.scss';
import { label, parseReference, recent, save, appearance } from './utils/reading';
import PassageLayout from './components/PassageLayout';
import Appearance from './components/Appearance';
import { createPassages } from './utils/passages';
import Popup from './components/Popup';
import { books, bookData, getPrevChapter, getNextChapter } from './utils/book-data';

function path(book, chapter) {
  return '/' + book + '/' + chapter;
}

function History({ passages, choose }) {
  const [open, setOpen] = useState(false);
  return <>
    <button className="history" aria-label="Recent passages" title="Recent passages"
      aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2" strokeLinecap="round"/>
      </svg>
    </button>
    {open && <Popup label="Recent passages" close={() => setOpen(false)}>
      <h2>Recent passages</h2>
      <div className="recent">
        {passages.map(item => <button key={label(item)}
          onClick={() => choose(item.book, item.chapter, item.verse)}>
          {label(item)}<span aria-hidden="true">›</span>
        </button>)}
      </div>
    </Popup>}
  </>;
}

function Picker({ initialBook, choose, last }) {
  const [book, setBook] = useState(initialBook);
  const [query, setQuery] = useState('');
  const [newTestament, setNewTestament] = useState(books.indexOf(initialBook) >= 39);
  useLayoutEffect(() => {
    if (!initialBook) window.scrollTo(0, 0);
  }, [book, initialBook]);

  const search = query.trim().toLowerCase();
  const reference = parseReference(search);
  const results = search
    ? books.filter(name => name.toLowerCase().includes(search))
    : newTestament ? books.slice(39) : books.slice(0, 39);

  if (book) return <>
    <button className="back" onClick={() => setBook(null)}>‹ All books</button>
    <h1>{book}</h1>
    <p>Choose a chapter</p>
    <div className="chapters">
      {Array.from({ length: bookData[book] }, (_, i) =>
        <button key={i} onClick={() => choose(book, i + 1)}>{i + 1}</button>)}
    </div>
  </>;

  return <>
    {initialBook && <h1>Choose a passage</h1>}
    {!search && last && <button className="resume" onClick={() => choose(last.book, last.chapter, last.verse)}>
      Continue reading <strong>{label(last)} ›</strong>
    </button>}
    <label className="search">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>
      </svg>
      <input type="search" placeholder="Search books or references" aria-label="Search books or enter a reference"
        value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            if (reference) {
              if (!reference.error) choose(reference.book, reference.chapter, reference.verse);
              return;
            }
            const match = results.find(name => name.toLowerCase() === search);
            if (match || results.length === 1) setBook(match || results[0]);
          }
        }} />
    </label>
    {!search && <div className="tabs">
      <button aria-pressed={!newTestament} onClick={() => setNewTestament(false)}>Old Testament</button>
      <button aria-pressed={newTestament} onClick={() => setNewTestament(true)}>New Testament</button>
    </div>}
    {reference ? (reference.error ? <p role="status">{reference.error}</p> :
      <button className="primary" onClick={() => choose(reference.book, reference.chapter, reference.verse)}>
        Read {label(reference)}
      </button>) : <div className="books">
      {results.map(name => <button key={name} onClick={() => setBook(name)}>
        {name}<span aria-hidden="true">›</span>
      </button>)}
    </div>}
    {!reference && !results.length && <p role="status">No books found. Try a shorter name.</p>}
  </>;
}

function ChapterLink({ reference: { book, chapter }, previous }) {
  return <Link to={path(book, chapter)} aria-label={`${previous ? 'Previous' : 'Next'} chapter, ${book} ${chapter}`}>
    {previous && <span>‹</span>}{book} {chapter}{!previous && <span>›</span>}
  </Link>;
}

export default function Main({ match, history, location }) {
  const { book, chapter } = match.params;
  const valid = books.includes(book) && /^[1-9]\d*$/.test(chapter) && chapter <= bookData[book];
  const passages = valid ? [] : recent();
  const [panel, setPanel] = useState(null);
  const [settings, setSettings] = useState(appearance);
  const [cache] = useState(createPassages);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);
  useLayoutEffect(() => {
    if (!valid) cache.clear();
    return cache.clear;
  }, [valid, cache]);
  function change(key, value) {
    setSettings(current => ({ ...current, [key]: value }));
    save(key, value);
  }
  const target = /^#v[1-9]\d*$/.test(location.hash) ? location.hash.slice(2) : null;
  const close = () => setPanel(null);
  const choose = (name, number, verse) => {
    close();
    history.push(path(name, number) + (verse ? '#v' + verse : ''));
  };
  const reference = { book, chapter };
  return <>
    <header><div className={valid ? 'bar reader-bar' : 'bar'}>
      <Link className="brand" to="/" aria-label="NIV Reader home">
        <svg width="31" height="30" viewBox="0 0 32 30" aria-hidden="true">
          <path d="M16 8Q10 4 2 5v19q8-1 14 3 6-4 14-3V5q-8-1-14 3v19"/>
        </svg>
        <span>NIV Reader</span>
      </Link>
      {passages.length > 0 && <History passages={passages} choose={choose} />}
      {valid && <>
        <button className="reference" onClick={() => setPanel('picker')}>{book} {chapter} <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M2 2l5 5 5-5"/></svg></button>
        <button className="type" aria-label="Reading preferences" onClick={() => setPanel('appearance')}>Aa</button>
      </>}
    </div></header>
    {!valid ? <main className="picker">
      {book && <p role="alert">That passage wasn’t found. Choose another below.</p>}
      <Picker choose={choose} last={passages[0]} />
    </main> : <>
      <PassageLayout key={path(book, chapter)} book={book} chapter={chapter} settings={settings} cache={cache} target={target}/>
      <footer><nav className="bar" aria-label="Chapter navigation">
        <ChapterLink previous reference={getPrevChapter(reference)} />
        <ChapterLink reference={getNextChapter(reference)} />
      </nav></footer>
      {panel && <Popup close={close} label={panel === 'picker' ? 'Choose a passage' : 'Reading preferences'}>
        {panel === 'picker' ? <Picker initialBook={book} choose={choose} /> :
          <Appearance settings={settings} change={change} />}
      </Popup>}
    </>}
  </>;
}
