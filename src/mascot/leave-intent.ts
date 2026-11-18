export function watchLeaveIntent(root:Document,onLeave:()=>void,now=()=>performance.now()) {
  let last=-Infinity;
  const notify=()=>{const time=now();if(time-last<20000)return;last=time;onLeave();};
  const out=(event:MouseEvent)=>{if(!event.relatedTarget&&event.clientY<=8)notify();};
  const link=(event:MouseEvent)=>{
    const anchor=(event.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;
    if(!anchor||anchor.target==='_blank'||anchor.hasAttribute('download'))return;
    try{const url=new URL(anchor.href,root.location.href);if(/^https?:$/.test(url.protocol)&&url.origin!==root.location.origin)notify();}catch{/* Invalid link is not an exit signal. */}
  };
  root.addEventListener('mouseout',out);root.addEventListener('mouseover',link);
  return ()=>{root.removeEventListener('mouseout',out);root.removeEventListener('mouseover',link);};
}
