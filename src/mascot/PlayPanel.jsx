import { useEffect, useRef } from 'react';
import { mascotTricks } from './commands.ts';

export default function PlayPanel({ onPlay, onStop, onClose, status, error, left }) {
  const close=useRef(null);
  useEffect(()=>{close.current?.focus();},[]);
  return <section className="mascot-play-panel" role="dialog" aria-modal="false" aria-labelledby="mascot-play-title" style={{left}}
    onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose();}}}>
    <div className="mascot-play-heading"><div><h2 id="mascot-play-title">Chọc Bii một chút</h2><p>Chọn một trò rồi xem mình diễn nhé.</p></div><button ref={close} type="button" aria-label="Đóng bảng trò chơi" onClick={onClose}>×</button></div>
    <div className="mascot-play-tools"><button type="button" onClick={()=>onPlay(mascotTricks[Math.floor(Math.random()*mascotTricks.length)].id)}>✦ Bất ngờ đi!</button><button type="button" disabled={status.mode==='default'} onClick={onStop}>Thôi, nghỉ đi</button></div>
    {error&&<p className="mascot-error" role="alert">{error}</p>}
    <div className="mascot-tricks">{mascotTricks.map((trick,index)=><button type="button" key={trick.id} onClick={()=>onPlay(trick.id)} aria-label={`${trick.label}. ${trick.detail}`}><span className="mascot-trick-number">{String(index+1).padStart(2,'0')}</span><strong>{trick.label}</strong><small>{trick.detail}</small></button>)}</div>
    <p className="mascot-play-note">Kéo mình hoặc mở chat để dừng trò đang diễn. Xong trò, mình tự đi khám phá tiếp.</p>
  </section>;
}

export function TrickProps({ action, interacted }) {
  const effect=interacted?'celebrate':action;
  return <span className={`mascot-props props-${effect}`} aria-hidden="true">
    {effect==='juggle'&&[0,1,2].map(i=><i className="mascot-ball" key={i} style={{'--i':i}}/>)}
    {effect==='peekaboo'&&<span className="mascot-box">?</span>}
    {effect==='magic'&&<><span className="mascot-wand"/>{[0,1,2,3,4].map(i=><i className="mascot-spark" key={i} style={{'--i':i}}>✦</i>)}</>}
    {effect==='celebrate'&&[0,1,2,3,4,5,6,7].map(i=><i className="mascot-confetti" key={i} style={{'--i':i}}/>)}
    {effect==='heart'&&[0,1,2].map(i=><i className="mascot-heart" key={i} style={{'--i':i}}>♥</i>)}
    {effect==='sleep'&&<span className="mascot-zzz">z Z z</span>}
    {effect==='shy'&&<><i className="mascot-blush blush-left"/><i className="mascot-blush blush-right"/></>}
    {effect==='laugh'&&<><i className="mascot-tear tear-left"/><i className="mascot-tear tear-right"/></>}
    {effect==='tantrum'&&<span className="mascot-steam">♨</span>}
    {effect==='spin'&&<span className="mascot-dizzy">✧ ✦ ✧</span>}
    {effect==='play_dead'&&<span className="mascot-ghost">…?</span>}
  </span>;
}
