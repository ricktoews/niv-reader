import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { remember } from '../utils/reading';
import MemorizePopup from './MemorizePopup';

export default function PassageLayout({ book, chapter, settings, cache, target }) {
  const [passage, setPassage] = useState(() => cache.cached({book, chapter}));
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, select] = useState(null);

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
      <p>Select a verse to memorize it.</p>
      {passage.map(({verse, text}, i) =>
        <button key={verse} data-verse={verse} className={String(verse) === highlight ? 'verse arrival' : 'verse'} style={{fontSize: settings.size, lineHeight: settings.spacing}} onClick={() => select(i)}>
          <sup>{verse}</sup><span>{text}</span>
        </button>)}
      {selected !== null && <MemorizePopup key={selected}
        label={book + ' ' + chapter + ':' + passage[selected].verse}
        text={passage[selected].text} close={() => select(null)}
        next={selected + 1 < passage.length ? () => select(selected + 1) : null} />}
    </>}
  </main>;
}
