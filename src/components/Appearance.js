import React from 'react';
import { themes } from '../utils/reading';

export default function Appearance({ settings, change }) {
  const { theme, size, spacing } = settings;
  return <div className="appearance">
    <h2>Reading preferences</h2>
    <div className="themes" role="group" aria-label="Theme">
      {themes.map(name => <button key={name} data-theme={name}
        aria-pressed={theme === name} onClick={() => change('theme', name)}>
        <span aria-hidden="true">Aa</span>{name}
      </button>)}
    </div>
    <label>Text size <span>{size} px</span>
      <input type="range" min="16" max="30" value={size} aria-label="Text size"
        onChange={e => change('size', Number(e.target.value))} />
    </label>
    <label>Line spacing <span>{spacing.toFixed(1)}×</span>
      <input type="range" min="1.3" max="2.3" step="0.1" value={spacing} aria-label="Line spacing"
        onChange={e => change('spacing', Number(e.target.value))} />
    </label>
    <div className="sample" style={{fontSize: size, lineHeight: spacing}}>
      The morning light fell across the hills and the quiet valley below.
    </div>
  </div>;
}
