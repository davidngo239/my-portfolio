export const playlist = [
  {title:'Viên Đá Nhỏ',artist:'F47 Cover x Ân Nhi · Chạm Music Box',src:'/audio/vien-da-nho.mp3'},
  {title:'Tìm Em',artist:'F47 Cover x Trịnh Đình Quang · Chạm Music Box',src:'/audio/tim-em.mp3'},
];
export function nextTrack(current, direction) {
  return (current + direction + playlist.length) % playlist.length;
}
