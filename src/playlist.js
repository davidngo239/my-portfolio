export const playlist = [
  {title:'SoundHelix Song 1',artist:'T. Schürger · SoundHelix',src:'/audio/soundhelix-1.mp3'},
  {title:'SoundHelix Song 2',artist:'T. Schürger · SoundHelix',src:'/audio/soundhelix-2.mp3'},
  {title:'SoundHelix Song 3',artist:'T. Schürger · SoundHelix',src:'/audio/soundhelix-3.mp3'},
];
export function nextTrack(current, direction) {
  return (current + direction + playlist.length) % playlist.length;
}
