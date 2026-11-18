// Development-only fixture; excluded from Vite's production entry graph.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MascotEngine } from '../src/mascot/engine.ts';
import { DOMPlatforms } from '../src/mascot/platforms.ts';
import { mascotConfig } from '../src/mascot/config.ts';
import ChatPopup from '../src/mascot/ChatPopup.jsx';
import '../src/mascot/mascot.css';
const detector=new DOMPlatforms(document.querySelector('main'));
const pet=new MascotEngine(()=>.9), sprite=document.querySelector('#sprite'), status=document.querySelector('#status');
let previous=0,hold=false;
function tick(now){
  if(detector.dirty)detector.scan(innerWidth,innerHeight);
  if(!hold)pet.step((now-previous)/1000,now/1000,detector.platforms,detector.graph,innerWidth,innerHeight);
  previous=now;
  sprite.style.transform=`translate(${pet.x-32}px,${pet.y-64}px) scaleX(${pet.facing})`;
  sprite.style.backgroundPosition=`${-pet.frame(now/1000)*64}px 0`;
  sprite.style.backgroundImage=`url(${pet.facing<0?mascotConfig.character.mirroredAtlas:mascotConfig.character.atlas})`;
  status.textContent=`${pet.state} · feet (${Math.round(pet.x)}, ${Math.round(pet.y)}) · support ${pet.support||'none'}`;
  requestAnimationFrame(tick);
}
document.querySelector('#climb').onclick=()=>{
  detector.scan(innerWidth,innerHeight);
  const target=detector.platforms.find(p=>p.element===document.querySelector('#platform'));
  pet.y=target.bottom;pet.climb(target,-1);hold=false;
};
document.querySelector('#remove').onclick=()=>document.querySelector('#platform')?.remove();
// Hold individual physical phases for visual inspection without changing engine logic.
document.addEventListener('keydown',event=>{if(event.key==='p')hold=!hold;});
requestAnimationFrame(tick);
let attempt=0;
const provider={label:'Test fixture · fails once, then streams',async *streamMessage(_message,_history,signal){
  if(attempt++===0)throw new Error('Fixture failure');
  for(const chunk of ['Stream ', 'works. <img src=x onerror=alert(1)>']){
    signal.throwIfAborted();await new Promise(resolve=>setTimeout(resolve,150));yield chunk;
  }
}};
const busy=()=>{};
function ChatTest(){
  const [messages,setMessages]=useState([]),[open,setOpen]=useState(false);
  document.querySelector('#chat').onclick=()=>setOpen(true);
  return open?<ChatPopup messages={messages} onMessages={setMessages} onClose={()=>setOpen(false)} onMinimize={()=>setOpen(false)} onBusy={busy} provider={provider} anchor={{left:500,top:180}}/>:null;
}
createRoot(document.querySelector('#chat-test')).render(<ChatTest/>);
