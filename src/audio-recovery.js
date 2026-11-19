export function reloadAudio(media, position = 0) {
  const restore = () => {
    const end = Number.isFinite(media.duration) ? media.duration : position;
    if (position > 0) media.currentTime = Math.min(position, Math.max(0, end));
  };
  media.addEventListener('loadedmetadata', restore, { once: true });
  media.load();
  return () => media.removeEventListener('loadedmetadata', restore);
}
