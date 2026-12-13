import React, { useState } from 'react';
import Popup from './Popup';
import { label } from '../utils/reading';

export default function VerseActions({ item, text, library, close }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(text + ' — ' + label(item) + ' (NIV)');
      setStatus('Verse copied.');
    } catch {
      setStatus('Copy unavailable. Select the text above to copy it manually.');
    }
  }
  return <Popup label={label(item)} close={close}>
    <h2>{label(item)}</h2>
    <p className="verse-preview">{text}</p>
    <div className="verse-actions">
      {['bookmarks', 'highlights'].map(key => {
        const active = library.has(key, item);
        return <button key={key} aria-pressed={active} onClick={() => library.toggle(key, item)}>
          {key === 'bookmarks' ? 'Bookmark' : 'Highlight'}{active && ' ✓'}
        </button>;
      })}
      <button onClick={copy}>Copy</button>
    </div>
    {status && <p role="status">{status}</p>}
    {library.unsaved && <p role="alert">Browser storage is unavailable. Changes are temporary.</p>}
  </Popup>;
}
