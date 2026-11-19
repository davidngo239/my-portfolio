import { useEffect, useRef } from 'react';
import { mascotTricks, movementActions } from './commands.ts';
import Icon from '../Icon';
import { usePanelGestures } from './PanelResize';

export default function PlayPanel({ title, onPlay, onStop, onClose, status, error, anchor, onLayout, pinned, onPin }) {
  const close=useRef(null);
  const { dragProps, resizeHandles } = usePanelGestures(anchor, onLayout);
  const holding = status.mode === 'holding';
  const movement = movementActions[holding ? 1 : 0];
  useEffect(()=>{if (!pinned) close.current?.focus({preventScroll:true});},[]);
  return <section className="mascot-play-panel" role="dialog" aria-modal="false" aria-labelledby="mascot-play-title" style={anchor}
    onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose();}}}>
    <div className="mascot-play-heading" {...dragProps}>
      <h2 id="mascot-play-title" title={title}>{title}</h2>
      <div className="mascot-chat-actions">
        <button type="button" className="mascot-chat-pin" aria-pressed={pinned} aria-label={pinned ? 'Bỏ ghim bảng trò chơi' : 'Ghim bảng trò chơi'} title={pinned ? 'Bỏ ghim' : 'Ghim'} onClick={onPin}><Icon name="pin" size={14}/></button>
        <button ref={close} type="button" className="mascot-chat-close" aria-label="Đóng bảng trò chơi" title="Đóng" onClick={onClose}><Icon name="x" size={14}/></button>
      </div>
    </div>
    <div className="mascot-play-tools"><button type="button" disabled={holding} onClick={()=>onPlay(mascotTricks[Math.floor(Math.random()*mascotTricks.length)].id)}>✦ Bất ngờ đi!</button><button type="button" title={movement.detail} onClick={()=>onPlay(movement.id)}>{movement.label}</button><button type="button" disabled={status.mode!=='controlled'} onClick={onStop}>Dừng trò</button></div>
    {error&&<p className="mascot-error" role="alert">{error}</p>}
    <div className="mascot-tricks">{mascotTricks.map((trick,index)=><button type="button" disabled={holding} key={trick.id} onClick={()=>onPlay(trick.id)} aria-label={`${trick.label}. ${trick.detail}`}><span className="mascot-trick-number">{String(index+1).padStart(2,'0')}</span><strong>{trick.label}</strong><small>{trick.detail}</small></button>)}</div>
    <p className="mascot-play-note">Kéo mình hoặc mở chat để dừng trò đang diễn. Xong trò, mình tự đi khám phá tiếp.</p>
    {resizeHandles}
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
