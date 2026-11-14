import { useEffect, useRef, useState } from 'react';
import { clampJourney,currentScreen,transitionOffset,projectIndex,timelineIndex,wheelStep,JOURNEY_LAST,viewOpacity } from './journey';

export default function useJourney(workspace, motion) {
  const progress=useRef(0),target=useRef(0);
  const [screen,setScreen]=useState(0),[memory,setMemory]=useState(0),[selectedProject,setSelectedProject]=useState(0);
  useEffect(()=>{
    const root=workspace.current,panels=[...root.querySelectorAll('[data-screen]')];
    let frame,renderedValue,renderedScreen,lastScreen=0,lastMemory=0,lastProject=0,touchY=null,touchScroller=null,touchScrollTop=0;
    let tween={from:progress.current,to:progress.current,start:performance.now(),fromScreen:currentScreen(progress.current),toScreen:currentScreen(progress.current)};
    const gesture={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
    const isTransport=element=>element instanceof Element&&element.closest('input,textarea,select, .music-player, .music-playlist, dialog');
    const step=direction=>{target.current=clampJourney(Math.round(target.current)+direction);};
    const wheel=event=>{
      if(event.ctrlKey||isTransport(event.target)||document.querySelector('dialog[open]'))return;
      const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
      const scroller=event.target.closest('[data-view-scroll]');
      if(scroller&&(delta>0?scroller.scrollTop+scroller.clientHeight<scroller.scrollHeight-1:scroller.scrollTop>0))return;
      event.preventDefault();
      const direction=wheelStep(gesture,delta,performance.now());
      if(direction)step(direction);
    };
    const key=event=>{
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,button,a,dialog'))return;
      const direction=['ArrowDown','PageDown',' '].includes(event.key)?1:['ArrowUp','PageUp'].includes(event.key)?-1:0;
      if(direction&&!event.repeat){event.preventDefault();if(performance.now()>=gesture.lockedUntil){step(direction);gesture.lockedUntil=performance.now()+950;}}
      if(event.key==='Home'||event.key==='End'){event.preventDefault();target.current=event.key==='Home'?0:JOURNEY_LAST;}
    };
    const touchStart=event=>{touchY=isTransport(event.target)?null:event.touches[0].clientY;touchScroller=event.target.closest('[data-view-scroll]');touchScrollTop=touchScroller?.scrollTop||0;};
    const touchMove=event=>{if(touchY!==null&&!event.target.closest('[data-view-scroll]'))event.preventDefault();};
    const touchEnd=event=>{
      if(touchY===null)return;
      const delta=touchY-event.changedTouches[0].clientY;touchY=null;
      if(touchScroller&&touchScroller.scrollTop!==touchScrollTop)return;
      if(Math.abs(delta)>55&&performance.now()>=gesture.lockedUntil){step(Math.sign(delta));gesture.lockedUntil=performance.now()+950;}
    };
    const tick=now=>{
      if(target.current!==tween.to)tween={from:progress.current,to:target.current,start:now,fromScreen:currentScreen(progress.current),toScreen:currentScreen(target.current)};
      const t=motion?Math.min(1,(now-tween.start)/820):1,blend=1-(1-t)**3;
      progress.current=tween.from+(tween.to-tween.from)*blend;
      if(t===1)progress.current=tween.to;
      const value=progress.current;
      progress.transition={from:tween.fromScreen,to:tween.toScreen,blend,direction:Math.sign(tween.to-tween.from)||1};
      const next=blend<.5?tween.fromScreen:tween.toScreen,nextMemory=timelineIndex(value);
      // Settled views do not need their DOM attributes rewritten on every animation frame.
      if(value!==renderedValue||next!==renderedScreen){
        root.style.setProperty('--journey',Math.min(value,1));root.style.setProperty('--journey-progress',value/JOURNEY_LAST);root.style.setProperty('--portrait-presence',Math.max(0,Math.min(1,2-value)));
        panels.forEach(panel=>{
          const offset=transitionOffset(Number(panel.dataset.screen),value,progress.transition),distance=Math.abs(offset);
          panel.style.opacity=String(viewOpacity(offset));
          panel.style.transform=motion?`translate3d(0,${offset*100}svh,${-distance*60}px)`:'none';
          panel.style.visibility=viewOpacity(offset)>.001?'visible':'hidden';
          panel.inert=Number(panel.dataset.screen)!==next;
          panel.setAttribute('aria-hidden',String(Number(panel.dataset.screen)!==next));
          panel.style.pointerEvents=Number(panel.dataset.screen)===next?'auto':'none';
        });
        renderedValue=value;renderedScreen=next;
      }
      if(next!==lastScreen){lastScreen=next;setScreen(next);if(document.activeElement?.closest('[inert]'))document.activeElement.blur();}
      const nextProject=projectIndex(value);
      if(nextProject!==lastProject){lastProject=nextProject;setSelectedProject(nextProject);}
      if(nextMemory!==lastMemory){lastMemory=nextMemory;setMemory(nextMemory);}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    root.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',key);
    root.addEventListener('touchstart',touchStart,{passive:true});root.addEventListener('touchmove',touchMove,{passive:false});root.addEventListener('touchend',touchEnd,{passive:true});
    return()=>{cancelAnimationFrame(frame);root.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key);root.removeEventListener('touchstart',touchStart);root.removeEventListener('touchmove',touchMove);root.removeEventListener('touchend',touchEnd);};
  },[workspace,motion]);
  return {progress,screen,memory,selectedProject,goTo:next=>{target.current=Math.round(clampJourney(next));}};
}
