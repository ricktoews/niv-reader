import React, { useEffect, useRef } from 'react';

export default function Popup({ label, close, children, onKeyDown }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  return <dialog onKeyDown={onKeyDown} ref={dialog} aria-label={label} onCancel={close}
    onClick={e => { if (e.target === dialog.current) close(); }}>
    <div className="panel">
      <button className="close" aria-label="Close" onClick={close}>×</button>
      {children}
    </div>
  </dialog>;
}
