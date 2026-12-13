import React, { useEffect, useState } from 'react';
import MemorizePopup from './MemorizePopup';

export default function PassageLayout({ book, chapter, size }) {
  const [passage, setPassage] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selected, select] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 20000);
    async function load() {
      try {
        const response = await fetch(
          `https://niv.toews-api.com/rest.php/getpassage/${encodeURIComponent(book)}/${chapter}`,
          { signal: controller.signal }
        );
        if (!response.ok) throw new Error('Passage unavailable');
        const verses = await response.json();
        if (!Array.isArray(verses) || !verses.length ||
          verses.some(v => !v.verse || typeof v.text !== 'string')) {
          throw new Error('Invalid passage');
        }
        if (active) setPassage(verses);
      } catch {
        if (active) setFailed(true);
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [book, chapter, attempt]);

  return <main className="reading">
    <h1>{book} {chapter}</h1>
    {failed ? <div role="alert">
      <p>We couldn’t load this chapter. Check your connection and try again.</p>
      <button className="primary" onClick={() => {
        setFailed(false);
        setAttempt(attempt + 1);
      }}>Retry</button>
    </div> : !passage ? <p role="status">Loading chapter…</p> : <>
      <p>Select a verse to memorize it.</p>
      {passage.map(({verse, text}, i) =>
        <button key={verse} className="verse" style={{fontSize: size}} onClick={() => select(i)}>
          <sup>{verse}</sup><span>{text}</span>
        </button>)}
      {selected !== null && <MemorizePopup key={selected}
        label={book + ' ' + chapter + ':' + passage[selected].verse}
        text={passage[selected].text} close={() => select(null)}
        next={selected + 1 < passage.length ? () => select(selected + 1) : null} />}
    </>}
  </main>;
}
