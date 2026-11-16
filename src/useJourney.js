import { useCallback,useEffect, useRef, useState } from 'react';
import { advanceTimelineAutoplay,journeyDestination,LOVED_ENABLED,currentScreen,transitionOffset,projectIndex,timelineIndex,wheelStep,JOURNEY_LAST,viewOpacity,workTransitionPose,WORK_START,swipeStep,TIMELINE_START,TIMELINE_END } from './journey';

export default function useJourney(workspace, motion,onNavigate) {
  const progress=useRef(0),target=useRef(0);
  const [screen,setScreen]=useState(0),[memory,setMemory]=useState(0),[selectedProject,setSelectedProject]=useState(0);
  const goTo=useCallback(next=>{
    const value=journeyDestination(next,target.current);
    if(target.current===value)return;
    onNavigate();target.current=value;
  },[onNavigate]);
  useEffect(()=>{
    const root=workspace.current,panels=[...root.querySelectorAll('[data-screen]')];
    const autoplay=root.querySelector('.timeline-autoplay');
    const hover=window.matchMedia('(hover: hover)');
    let lastTick=performance.now();
    let frame,renderedValue,renderedScreen,lastScreen=0,lastMemory=0,lastProject=0,touchY=null,touchX=null,touchScroller=null,touchScrollTop=0;
    let tween={from:progress.current,to:progress.current,start:performance.now(),fromScreen:currentScreen(progress.current),toScreen:currentScreen(progress.current)};
    const gesture={lastAt:-Infinity,total:0,blocked:false};
    let keyLockedUntil=0;
    const isTransport=element=>element instanceof Element&&element.closest('input,textarea,select, .music-player, .music-playlist, dialog');
    const step=direction=>goTo(Math.round(target.current)+direction);
    const wheel=event=>{
      if(event.ctrlKey||Math.abs(event.deltaX)>Math.abs(event.deltaY))return;
      const modal=event.target.closest('dialog[open]');
      if(!modal&&isTransport(event.target))return;
      const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
      const scroller=modal||event.target.closest('[data-view-scroll]');
      if(scroller&&(delta>0?scroller.scrollTop+scroller.clientHeight<scroller.scrollHeight-1:scroller.scrollTop>0))return;
      event.preventDefault();
      const direction=wheelStep(gesture,delta,performance.now());
      if(direction)step(direction);
    };
    const key=event=>{
      if(event.target instanceof Element&&event.target.closest('input,textarea,select,button,a,dialog'))return;
      const direction=['ArrowDown','PageDown',' '].includes(event.key)?1:['ArrowUp','PageUp'].includes(event.key)?-1:0;
      if(direction&&!event.repeat){event.preventDefault();if(performance.now()>=keyLockedUntil){step(direction);keyLockedUntil=performance.now()+950;}}
      if(event.key==='Home'||event.key==='End'){event.preventDefault();goTo(event.key==='Home'?0:JOURNEY_LAST);}
    };
    const touchStart=event=>{touchX=event.touches[0].clientX;touchY=isTransport(event.target)&&!event.target.closest('dialog[open]')?null:event.touches[0].clientY;touchScroller=event.target.closest('dialog[open],[data-view-scroll]');touchScrollTop=touchScroller?.scrollTop||0;};
    const touchMove=event=>{if(touchY!==null&&!event.target.closest('dialog[open],[data-view-scroll]'))event.preventDefault();};
    const touchEnd=event=>{
      if(touchY===null)return;
      const direction=swipeStep(touchX-event.changedTouches[0].clientX,touchY-event.changedTouches[0].clientY);touchY=null;
      if(touchScroller&&touchScroller.scrollTop!==touchScrollTop)return;
      if(direction)step(direction);
    };
    const tick=now=>{
      const seconds=Math.max(0,now-lastTick)/1000;
      lastTick=now;
      if(target.current!==tween.to)tween={from:progress.current,to:target.current,start:now,fromScreen:currentScreen(progress.current),toScreen:currentScreen(target.current)};
      const t=Math.min(1,(now-tween.start)/(motion?1000:500)),blend=t*t*(3-2*t);
      const autoAdvance=LOVED_ENABLED&&motion&&t===1&&progress.current===tween.to&&tween.to>=TIMELINE_START&&tween.to<TIMELINE_END&&
        !document.hidden&&touchY===null&&!autoplay.matches('[aria-pressed="true"],:focus-visible')&&
        !(hover.matches&&autoplay.matches(':hover'))&&!root.querySelector('dialog[open],.timeline-toolbar :focus');
      if(autoAdvance)target.current=tween.to=advanceTimelineAutoplay(tween.to,seconds);
      progress.current=tween.from+(tween.to-tween.from)*blend;
      if(t===1)progress.current=tween.to;
      const value=progress.current;
      progress.transition={from:tween.fromScreen,to:tween.toScreen,destination:tween.to,blend,direction:Math.sign(tween.to-tween.from)||1,workFrom:projectIndex(tween.from),workTo:projectIndex(tween.to)};
      const workPose=workTransitionPose(progress.transition,motion);
      const next=blend<.5?tween.fromScreen:tween.toScreen,nextMemory=timelineIndex(value);
      // Settled views do not need their DOM attributes rewritten on every animation frame.
      if(value!==renderedValue||next!==renderedScreen){
        root.style.setProperty('--journey',Math.min(value,1));root.style.setProperty('--journey-progress',value/JOURNEY_LAST);root.style.setProperty('--portrait-presence',Math.max(0,Math.min(1,2-value)));
        if(!autoAdvance)panels.forEach(panel=>{
          const offset=transitionOffset(Number(panel.dataset.screen),value,progress.transition),distance=Math.abs(offset);
          panel.style.opacity=String(viewOpacity(offset)*(Number(panel.dataset.screen)===WORK_START?workPose.opacity:1));
          panel.style.transform=motion?`translate3d(0,${offset*32}svh,${-distance*60}px)`:'none';
          panel.style.visibility=viewOpacity(offset)>.001?'visible':'hidden';
          if(motion&&next!==0&&next!==lastScreen&&Number(panel.dataset.screen)===next){
            const textRows=[...panel.querySelectorAll('*')].flatMap(element=>{
              const style=getComputedStyle(element);
              if(style.getPropertyValue('--chapter-text-item')!=='1'||!element.getClientRects().length)return [];
              const top=element.getBoundingClientRect().top;
              return [{element,top}];
            }).sort((a,b)=>a.top-b.top);
            let rowTop=-Infinity,row=-1;
            const step=Math.min(.12,.95/Math.max(1,textRows.length-1));
            for(const {element,top} of textRows){
              if(top-rowTop>12){rowTop=top;row++;}
              element.style.setProperty('--chapter-row-delay',`${.06+row*step}s`);
            }
          }
          panel.inert=Number(panel.dataset.screen)!==next;
          panel.setAttribute('aria-hidden',String(Number(panel.dataset.screen)!==next));
          panel.style.pointerEvents=Number(panel.dataset.screen)===next?'auto':'none';
        });
        renderedValue=value;renderedScreen=next;
      }
      if(next!==lastScreen){lastScreen=next;setScreen(next);if(document.activeElement?.closest('[inert]'))document.activeElement.blur();}
      const nextProject=tween.fromScreen===WORK_START&&tween.toScreen===WORK_START?(blend<.5?projectIndex(tween.from):projectIndex(tween.to)):projectIndex(value);
      if(nextProject!==lastProject){lastProject=nextProject;setSelectedProject(nextProject);}
      if(nextMemory!==lastMemory){lastMemory=nextMemory;setMemory(nextMemory);}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    root.addEventListener('wheel',wheel,{passive:false});window.addEventListener('keydown',key);
    root.addEventListener('touchstart',touchStart,{passive:true});root.addEventListener('touchmove',touchMove,{passive:false});root.addEventListener('touchend',touchEnd,{passive:true});
    return()=>{cancelAnimationFrame(frame);root.removeEventListener('wheel',wheel);window.removeEventListener('keydown',key);root.removeEventListener('touchstart',touchStart);root.removeEventListener('touchmove',touchMove);root.removeEventListener('touchend',touchEnd);};
  },[workspace,motion,goTo]);
  return {progress,screen,memory,selectedProject,goTo};
}
