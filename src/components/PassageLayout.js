import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { remember } from '../utils/reading';
import VerseActions from './VerseActions';
import MemorizePopup from './MemorizePopup';

export default function PassageLayout({ book, chapter, settings, cache, target, library, practiceEnd }) {
  const [passage, setPassage] = useState(() => cache.cached({book, chapter}));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [actions, setActions] = useState(null);
  const [practice, setPractice] = useState(null);
  const [rangeMissing, setRangeMissing] = useState(false);
  const itemFor = verse => ({ book, chapter: Number(chapter), verse: Number(verse) });
  const select = start => setPractice({ start, end: start });

  useEffect(() => {
    if (!passage || !practiceEnd) return;
    const start = passage.findIndex(v => String(v.verse) === target);
    const end = passage.findIndex(v => Number(v.verse) === practiceEnd);
    if (start >= 0 && end >= start) setPractice({ start, end });
    else setRangeMissing(true);
  }, [passage, target, practiceEnd]);

  useEffect(() => {
    if (!cache.cached({book, chapter})) window.scrollTo(0, 0);
    const { passage, preload } = cache.open({book, chapter});
    let active = true;
    let timer;
    passage.then(verses => {
      if (!active) return;
      setPassage(verses);
      timer = setTimeout(preload, 350);
    }, () => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [book, chapter, attempt, cache]);

  const reading = useRef(null);
  const [highlight, setHighlight] = useState(null);
  const missing = passage && target && !passage.some(v => String(v.verse) === target);

  useLayoutEffect(() => {
    if (!passage) return;
    const verses = Array.from(reading.current.querySelectorAll('[data-verse]'));
    const destination = verses.find(el => el.dataset.verse === target);
    setHighlight(destination ? target : null);
    if (destination) destination.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
    const timer = setTimeout(() => setHighlight(null), 2500);

    // At the end of a chapter the requested verse may be below the first visible one.
    let lastY = window.scrollY;
    let current = destination || verses[0];
    if (!missing) remember(book, chapter, current.dataset.verse);
    const header = document.querySelector('header');
    function track() {
      if (window.scrollY === lastY) return;
      lastY = window.scrollY;
      // Ignore a sliver of the previous verse above the reading margin.
      const top = header.getBoundingClientRect().bottom + 30;
      const visible = verses.find(el => el.getBoundingClientRect().bottom > top);
      if (visible && visible !== current) {
        current = visible;
        remember(book, chapter, current.dataset.verse);
      }
    }
    window.addEventListener('scroll', track, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', track);
    };
  }, [passage, book, chapter, target, missing]);

  return <main ref={reading} className="reading">
    <h1>{book} {chapter}</h1>
    {failed ? <div role="alert">
      <p>We couldn’t load this chapter. Check your connection and try again.</p>
      <button className="primary" onClick={() => {
        setFailed(false);
        setAttempt(attempt + 1);
      }}>Retry</button>
    </div> : !passage ? <p role="status">Loading chapter…</p> : <>
      {missing && <p role="alert">Verse {target} wasn’t found in {book} {chapter}. Showing the chapter from the beginning.</p>}
      {rangeMissing && <p role="alert">This practice range is unavailable.</p>}
      <p>Tap text to practice or a verse number for more options.</p>
      {passage.map(({verse, text}, i) => {
        const item = itemFor(verse);
        const marked = library.has('bookmarks', item);
        const highlighted = library.has('highlights', item);
        return <div className="verse-row" key={verse} data-verse={verse}>
          <button className="verse-number" aria-label={'Verse ' + verse + ' options' + (marked ? ', bookmarked' : '')}
            onClick={() => setActions(i)}>
            {verse}
            {marked && <svg width="10" height="13" viewBox="0 0 10 13" aria-hidden="true">
              <path d="M1 1h8v11L5 9l-4 3Z" fill="currentColor" stroke="none"/>
            </svg>}
          </button>
          <button className={'verse' + (String(verse) === highlight ? ' arrival' : '')}
            style={{fontSize: settings.size, lineHeight: settings.spacing}} onClick={() => select(i)}>
            <span className={highlighted ? 'highlighted' : undefined}>{text}</span>
          </button>
        </div>;
      })}
      {actions !== null && <VerseActions item={itemFor(passage[actions].verse)}
        text={passage[actions].text} library={library} close={() => setActions(null)} />}
      {practice && <MemorizePopup key={practice.start}
        chapterLabel={book + ' ' + chapter} passage={passage} start={practice.start}
        initialEnd={practice.end} item={itemFor(passage[practice.start].verse)} library={library}
        close={() => setPractice(null)} next={select} />}
    </>}
  </main>;
}
