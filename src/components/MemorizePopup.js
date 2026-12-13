import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Popup from './Popup';
import { practiceWords } from '../utils/mem';

export default function MemorizePopup({ chapterLabel, passage, start, initialEnd = start, item, library, close, next }) {
  const [end, setEnd] = useState(initialEnd);
  const range = { ...item, end: Number(passage[end].verse) };
  const saved = library?.has('memory', range);
  const [count, setCount] = useState(0);
  const [hint, setHint] = useState(false);
  const [review, setReview] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fragment = useRef(null);
  const label = chapterLabel + ':' + passage[start].verse +
    (end > start ? '–' + passage[end].verse : '');
  const { text, words, rows } = useMemo(() => {
    const text = passage.slice(start, end + 1).map(v => v.text).join('\n');
    const words = practiceWords(text);
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
    if (words.some(({word}) => /^\d/.test(word))) rows.unshift('1234567890');
    return { text, words, rows };
  }, [passage, start, end]);

  const done = count >= words.length;
  const last = end === passage.length - 1;
  const current = words[count];
  const revealed = done || review ? text : count ? text.slice(0, current.start) : '';

  useLayoutEffect(() => {
    const box = fragment.current;
    box.scrollTop = review || done ? 0 : box.scrollHeight;
  }, [count, review, hint, end, done]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 550);
    return () => clearTimeout(timer);
  }, [feedback]);

  function reset() {
    setHint(false);
    setReview(false);
    setFeedback(null);
    setCount(0);
  }

  function enter(key) {
    if (done || review) return;
    const correct = current.word[0].toUpperCase() === key;
    setFeedback({key, correct});
    if (correct) {
      setHint(false);
      if (count + 1 === words.length) library?.complete(range);
      setCount(count + 1);
    }
  }

  function handleKey(event) {
    if (event.target.tagName === 'SELECT' || event.repeat || event.metaKey ||
        event.ctrlKey || event.altKey || !/^[a-z0-9]$/i.test(event.key)) return;
    enter(event.key.toUpperCase());
  }

  return <Popup label={'Memorize ' + label} close={close} onKeyDown={handleKey}>
    <div className="practice">
      <h2>{label}</h2>
      <div className="practice-tools">
        {start < passage.length - 1 && <label className="range">Through verse
          <select value={end} onChange={event => {
            const newEnd = Number(event.target.value);
            setEnd(newEnd);
            if (newEnd < end) reset();
            else setHint(false);
            fragment.current.focus();
          }}>
            {passage.slice(start).map(({verse}, i) =>
              <option key={verse} value={start + i}>{verse}</option>)}
          </select>
        </label>}
        {library && <button className="save-range" aria-pressed={saved}
          aria-label="Save memory passage" onClick={() => library.toggle('memory', range)}>
          {saved ? 'Saved ✓' : 'Save'}
        </button>}
      </div>
      {library?.unsaved && <p role="alert">Changes are temporary. Browser storage is unavailable.</p>}
      <div className="progress-label">
        <span role="status">{done ? (end === start ? 'Verse complete' : 'Passage complete') :
          review ? 'Reviewing' : feedback && !feedback.correct ? 'Try again' : 'Type each first letter'}</span>
        <span>{count} of {words.length} words</span>
      </div>
      <progress aria-label="Words recalled" value={count} max={words.length || 1}/>
      <div className={review || done ? 'fragment expanded' : 'fragment'} ref={fragment} tabIndex={0} aria-live="polite">
        {revealed}
        {!review && !done && (hint ? <mark>{current.word}</mark> :
          <span className="blank" aria-hidden="true" />)}
      </div>
      {!done && <>
        <div className="aids">
          {!review && <button aria-pressed={hint} onClick={() => setHint(!hint)}>
            {hint ? 'Hide hint' : 'Hint'}
          </button>}
          <button aria-pressed={review} onClick={() => {
            setReview(!review);
            setFeedback(null);
          }}>{review ? 'Resume' : 'Reveal'}</button>
        </div>
        {!review && rows.map(row => <div className="keys" key={row}>
          {row.split('').map(key => <button key={key}
            className={feedback?.key === key ? (feedback.correct ? 'correct' : 'incorrect') : ''}
            onClick={() => enter(key)}>{key}</button>)}
        </div>)}
      </>}
      <div className="actions">
        <button onClick={reset}>{done ? 'Practice again' : 'Restart'}</button>
        <button className="primary" onClick={last ? close : () => next(end + 1)}>
          {last ? 'Finish' : 'Next verse'}
        </button>
      </div>
    </div>
  </Popup>;
}
