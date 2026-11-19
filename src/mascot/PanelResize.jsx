import { useRef } from 'react';
import { resizeChatLayout } from './chat-layout.js';

const edges = ['n', 'e', 's', 'w', 'ne', 'nw', 'sw', 'se'];
const arrows = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };

export function usePanelGestures(anchor, onLayout) {
  const gesture = useRef(null);
  function handlers(edge) {
    return {
      onPointerDown(event) {
        if (event.button !== 0 || !event.isPrimary || (!edge && event.target.closest('button'))) return;
        if (edge) event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = { x: event.clientX, y: event.clientY, anchor };
      },
      onPointerMove(event) {
        if (!gesture.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const { x, y, anchor: from } = gesture.current;
        const dx = event.clientX - x, dy = event.clientY - y;
        onLayout(edge ? resizeChatLayout(from, edge, dx, dy, innerWidth, innerHeight)
          : { ...from, left: from.left + dx, top: from.top + dy });
      },
      onLostPointerCapture() { gesture.current = null; },
    };
  }

  return {
    dragProps: handlers(),
    resizeHandles: edges.map(edge => <button key={edge} type="button" className="mascot-chat-resize" data-edge={edge}
      tabIndex={edge === 'se' ? 0 : -1} aria-hidden={edge !== 'se'} aria-label="Đổi kích thước bằng các phím mũi tên"
      {...handlers(edge)} onKeyDown={event => {
        const delta = arrows[event.key];
        if (delta) {
          event.preventDefault();
          onLayout(resizeChatLayout(anchor, edge, ...delta, innerWidth, innerHeight));
        }
      }}/>),
  };
}
