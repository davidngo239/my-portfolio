export const playlist = [
  {title:'Chill Wave',artist:'Kevin MacLeod',src:'/audio/chill-wave.mp3'},
  {title:'Cipher',artist:'Kevin MacLeod',src:'/audio/cipher.mp3'},
  {title:'Dream Culture',artist:'Kevin MacLeod',src:'/audio/dream-culture.mp3'},
];
export function nextTrack(current, direction) {
  return (current + direction + playlist.length) % playlist.length;
}
