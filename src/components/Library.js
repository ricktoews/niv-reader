import React, { useRef, useState } from 'react';
import Popup from './Popup';
import { reference, sections } from '../utils/library';

const empty = {
  recent: 'Open a chapter to start your reading history.',
  bookmarks: 'Tap a verse number while reading to bookmark it.',
  highlights: 'Tap a verse number while reading to highlight it.',
  memory: 'Tap verse text, choose the last verse and select Save.',
  history: 'Completed practice sessions will appear here.'
};

export default function Library({ library, passages, choose }) {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState('recent');
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef(null);
  const collections = { recent: 'Recent passages', ...sections };
  function collapse() {
    setExpanded(false);
    trigger.current.focus();
  }
  function navigate(event) {
    if (!expanded) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      collapse();
      return;
    }
    const options = Array.from(event.currentTarget.querySelectorAll('.collections button'));
    const index = options.indexOf(event.target);
    const positions = {
      ArrowDown: (index + 1) % options.length,
      ArrowUp: index <= 0 ? options.length - 1 : index - 1,
      Home: 0,
      End: options.length - 1
    };
    if (Object.prototype.hasOwnProperty.call(positions, event.key)) {
      event.preventDefault();
      options[positions[event.key]].focus();
    }
  }
  const list = section === 'recent' ? passages : library.items[section];
  const practice = section === 'memory' || section === 'history';
  return <>
    <button className="history" aria-label="My library" title="My library"
      aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 3h4v18H3zM10 3h3v18h-3zM15 5l3-1 4 16-3 1z"/>
      </svg>
    </button>
    {open && <Popup label="My library" close={() => { setExpanded(false); setOpen(false); }}>
      <h2>My library</h2>
      <div className="library">
        <div className="collection-picker" onKeyDown={navigate}>
          <button ref={trigger} className="collection-trigger" aria-expanded={expanded}
            aria-controls="library-collections" onClick={() => setExpanded(!expanded)}>
            {collections[section]}{section !== 'recent' && ' (' + list.length + ')'}
            <svg width="16" height="12" viewBox="0 0 16 12" aria-hidden="true">
              <path d="M2 3l6 6 6-6"/>
            </svg>
          </button>
          <div className="collections" id="library-collections" role="group"
            aria-label="Library collection" hidden={!expanded}>
            {expanded && Object.entries(collections).map(([key, title]) =>
              <button key={key} aria-pressed={section === key}
                onClick={() => { setSection(key); collapse(); }}>
                {title}{key !== 'recent' && ' (' + library.items[key].length + ')'}
                {section === key && <span aria-hidden="true">✓</span>}
              </button>)}
          </div>
        </div>
        {library.unsaved && <p role="alert">Browser storage is unavailable. Changes are temporary.</p>}
        {!expanded && !list.length && <p>{empty[section]}</p>}
        {!expanded && list.map((item, index) => <div className="entry" key={reference(item) + '-' + index}>
          <button onClick={() => choose(item.book, item.chapter, item.verse, practice && item.end)}>
            <span>{reference(item)}</span>
            {item.completed && <small>{new Date(item.completed).toLocaleString()}</small>}
          </button>
          {section !== 'recent' && <button aria-label={'Remove ' + reference(item)}
            onClick={() => library.remove(section, item)}>×</button>}
        </div>)}
      </div>
    </Popup>}
  </>;
}
