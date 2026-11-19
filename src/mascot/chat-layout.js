import { clamp } from './config.ts';

export function readChatLayout(key = 'bii-chat-layout') {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.pinned === true && ['left', 'top', 'width', 'height'].every(field => Number.isFinite(saved[field]))) return saved;
    if (saved) localStorage.removeItem(key);
  } catch { /* Storage is optional. */ }
  return null;
}

export function saveChatLayout(layout, key = 'bii-chat-layout') {
  try {
    if (layout?.pinned === true) localStorage.setItem(key, JSON.stringify(layout));
    else localStorage.removeItem(key);
  } catch { /* Storage is optional. */ }
}

export function fitChatLayout(layout, width, height) {
  const maxWidth = Math.max(1, width - 16), maxHeight = Math.max(1, height - 16);
  const w = clamp(layout.width ?? 352, Math.min(280, maxWidth), maxWidth);
  const h = clamp(layout.height ?? 520, Math.min(180, maxHeight), maxHeight);
  return {
    left: clamp(layout.left, 8, Math.max(8, width - w - 8)),
    top: clamp(layout.top, 8, Math.max(8, height - h - 8)),
    width: w, height: h,
  };
}

export function resizeChatLayout(box, edge, dx, dy, width, height) {
  let { left, top, width: w, height: h } = box;
  const minWidth = Math.min(280, Math.max(1, width - 16));
  const minHeight = Math.min(180, Math.max(1, height - 16));
  if (edge.includes('w')) {
    const right = left + w;
    left = clamp(left + dx, 8, right - minWidth);
    w = right - left;
  } else if (edge.includes('e')) w = clamp(w + dx, minWidth, width - left - 8);
  if (edge.includes('n')) {
    const bottom = top + h;
    top = clamp(top + dy, 8, bottom - minHeight);
    h = bottom - top;
  } else if (edge.includes('s')) h = clamp(h + dy, minHeight, height - top - 8);
  return { left, top, width: w, height: h };
}

export function placePlayPanel(button, viewportWidth, viewportHeight) {
  const bottom = button.top - 8;
  const height = Math.min(728, Math.max(180, bottom - 8));
  return fitChatLayout({ left: button.right - 352, top: bottom - height, height }, viewportWidth, viewportHeight);
}
