import { useLayoutEffect, useRef } from 'react';

function isBackdropClick(event) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export default function ModalDialog({ className, label, closeLabel, closeContent = 'Close', onDismiss, children }) {
  const dialog = useRef(null);
  const startedOnBackdrop = useRef(false);

  useLayoutEffect(() => {
    dialog.current.showModal();
  }, []);

  async function close() {
    const element = dialog.current;
    if (!element?.open || element.hasAttribute('data-closing')) return;
    element.setAttribute('data-closing', '');
    await Promise.allSettled(element.getAnimations().map(animation => animation.finished));
    if (element.isConnected && element.open) element.close();
  }

  return <dialog ref={dialog} className={`animated-dialog ${className}`} aria-label={label}
    onCancel={event => { event.preventDefault(); close(); }}
    onClose={onDismiss}
    onPointerDown={event => { startedOnBackdrop.current = isBackdropClick(event); }}
    onClick={event => { if (startedOnBackdrop.current && isBackdropClick(event)) close(); }}>
    <button type="button" className="close" aria-label={closeLabel} onClick={close} autoFocus>{closeContent}</button>
    {children}
  </dialog>;
}
