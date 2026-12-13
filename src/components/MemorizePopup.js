import React, { useState } from 'react';
import Popup from './Popup';
import { compileWordList, constructFragment } from '../utils/mem';

export default function MemorizePopup({ label, text, close, next }) {
  const words = compileWordList(text);
  const [count, setCount] = useState(0);
  const [wrong, setWrong] = useState(false);
  const done = count === words.length;
  const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
  if (words.some(word => /^\d/.test(word))) rows.unshift('1234567890');

  function enter(key) {
    if (done) return;
    const correct = words[count][0].toUpperCase() === key.toUpperCase();
    setWrong(!correct);
    if (correct) setCount(count + 1);
  }

  return <Popup label={'Memorize ' + label} close={close} onKeyDown={event => {
    if (!event.metaKey && !event.ctrlKey && !event.altKey && /^[a-z0-9]$/i.test(event.key)) {
      enter(event.key);
    }
  }}>
    <h2>{label}</h2>
    <p>Type the first letter of each word.</p>
    <div className="fragment" aria-live="polite" ref={el => {
      if (el) el.scrollTop = el.scrollHeight;
    }}>
      {done ? text : count > 0 && constructFragment(words.slice(0, count), text)}
    </div>
    <p role="status">{wrong ? 'Try again' : done ? 'Verse complete' : count + ' of ' + words.length + ' words'}</p>
    {rows.map(row => <div className="keys" key={row}>
      {row.split('').map(key => <button key={key} onClick={() => enter(key)}>{key}</button>)}
    </div>)}
    <div className="actions">
      <button onClick={() => { setWrong(false); setCount(0); }}>Restart</button>
      <button className="primary" onClick={next || close}>{next ? 'Next verse' : 'Finish'}</button>
    </div>
  </Popup>;
}
