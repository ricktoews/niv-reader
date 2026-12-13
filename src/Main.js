import React, { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './App.scss';
import PassageLayout from './components/PassageLayout';
import Popup from './components/Popup';
import { books, bookData, getPrevChapter, getNextChapter } from './utils/book-data';

function path(book, chapter) {
  return '/' + book + '/' + chapter;
}

function Picker({ initialBook, choose }) {
  const [book, setBook] = useState(initialBook);
  const [query, setQuery] = useState('');
  const [newTestament, setNewTestament] = useState(books.indexOf(initialBook) >= 39);
  useLayoutEffect(() => {
    if (!initialBook) window.scrollTo(0, 0);
  }, [book, initialBook]);

  const search = query.trim().toLowerCase();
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
    <h1>Choose a passage</h1>
    <label className="search">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/>
      </svg>
      <input type="search" placeholder="Search all 66 books" aria-label="Search all books"
        value={query} onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            const match = results.find(name => name.toLowerCase() === search);
            if (match || results.length === 1) setBook(match || results[0]);
          }
        }} />
    </label>
    {!search && <div className="tabs">
      <button aria-pressed={!newTestament} onClick={() => setNewTestament(false)}>Old Testament</button>
      <button aria-pressed={newTestament} onClick={() => setNewTestament(true)}>New Testament</button>
    </div>}
    <div className="books">
      {results.map(name => <button key={name} onClick={() => setBook(name)}>
        {name}<span aria-hidden="true">›</span>
      </button>)}
    </div>
    {!results.length && <p role="status">No books found. Try a shorter name.</p>}
  </>;
}

function ChapterLink({ reference: { book, chapter }, previous }) {
  return <Link to={path(book, chapter)} aria-label={`${previous ? 'Previous' : 'Next'} chapter, ${book} ${chapter}`}>
    {previous && <span>‹</span>}{book} {chapter}{!previous && <span>›</span>}
  </Link>;
}

export default function Main({ match, history }) {
  const { book, chapter } = match.params;
  const valid = books.includes(book) && /^[1-9]\d*$/.test(chapter) && chapter <= bookData[book];
  const [panel, setPanel] = useState(null);
  const [size, setSize] = useState(20);
  const close = () => setPanel(null);
  const choose = (name, number) => {
    close();
    history.push(path(name, number));
  };
  const reference = { book, chapter };
  return <>
    <header><div className="bar">
      <Link className="brand" to="/" aria-label="NIV Reader home">
        <svg width="31" height="30" viewBox="0 0 32 30" aria-hidden="true">
          <path d="M16 8Q10 4 2 5v19q8-1 14 3 6-4 14-3V5q-8-1-14 3v19"/>
        </svg>
        <span>NIV Reader</span>
      </Link>
      {valid && <>
        <button className="reference" onClick={() => setPanel('picker')}>{book} {chapter} <svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M2 2l5 5 5-5"/></svg></button>
        <button className="type" aria-label="Text size" onClick={() => setPanel('size')}>Aa</button>
      </>}
    </div></header>
    {!valid ? <main className="picker">
      {book && <p role="alert">That passage wasn’t found. Choose another below.</p>}
      <Picker choose={choose} />
    </main> : <>
      <PassageLayout key={path(book, chapter)} book={book} chapter={chapter} size={size}/>
      <footer><nav className="bar" aria-label="Chapter navigation">
        <ChapterLink previous reference={getPrevChapter(reference)} />
        <ChapterLink reference={getNextChapter(reference)} />
      </nav></footer>
      {panel && <Popup close={close} label={panel === 'picker' ? 'Choose a passage' : 'Text size'}>
        {panel === 'picker' ? <Picker initialBook={book} choose={choose} /> : <>
          <h2>Text size</h2>
          <p style={{font: size + 'px Georgia'}}>{book} {chapter}</p>
          <input type="range" min="16" max="30" value={size} aria-label="Text size"
            onChange={e => setSize(Number(e.target.value))} />
        </>}
      </Popup>}
    </>}
  </>;
}
