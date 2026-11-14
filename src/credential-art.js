import { credentials } from './personal-content.js';

const studies=['Learning','Craft','Possibility'];
export const credentialExhibits=credentials.length?credentials:studies.map((title,index)=>({
  title:`${title} — display preview`,sample:true,
  image:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1980" viewBox="0 0 720 990">
  <defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#241036"/><stop offset=".55" stop-color="#100e20"/><stop offset="1" stop-color="#38204f"/></linearGradient><linearGradient id="gold"><stop stop-color="#a77730"/><stop offset=".4" stop-color="#ffe4a1"/><stop offset=".65" stop-color="#c89a52"/><stop offset="1" stop-color="#f8d995"/></linearGradient></defs>
  <rect width="720" height="990" fill="url(#bg)"/>
  <rect x="22" y="22" width="676" height="946" rx="3" fill="none" stroke="url(#gold)" stroke-width="5"/>
  <rect x="36" y="36" width="648" height="918" fill="none" stroke="#b6996444"/>
  <path d="M50 100V50H100 M620 50H670V100 M50 890V940H100 M620 940H670V890" fill="none" stroke="#f2cf89" stroke-width="2"/>
  <g fill="#e4c389" text-anchor="middle" font-family="Georgia,serif">
  <text x="360" y="140" font-size="13" letter-spacing="5">ANH DEV CAPITAL</text>
  <path d="M260 202H460" stroke="#b89960"/>
  <text x="360" y="288" font-size="16" letter-spacing="6">PERSONAL ARCHIVE</text>
  <text x="360" y="406" font-size="68" fill="url(#gold)">${title}.</text>
  <text x="360" y="472" font-size="21" fill="#ded2e9">A place for the milestones that matter.</text>
  <path d="M170 540H550" stroke="#a6834c"/>
  <text x="360" y="595" font-size="13" letter-spacing="2" fill="#c0accb">DISPLAY STUDY · SAMPLE ${index+1}</text>
  <text x="360" y="635" font-size="15" fill="#bcafc9">Original certificate to be added.</text>
  <circle cx="360" cy="786" r="58" fill="none" stroke="url(#gold)" stroke-width="2"/>
  <circle cx="360" cy="786" r="49" fill="none" stroke="#8c6b42"/>
  <text x="360" y="797" font-size="32">${String(index+1).padStart(2,'0')}</text>
  <text x="360" y="911" font-size="10" letter-spacing="2" fill="#9e8da9">PREVIEW ARTWORK — NOT AN ISSUED CREDENTIAL</text>
  </g></svg>`),
}));
