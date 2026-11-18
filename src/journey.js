export const WORK_START=2;
export const WORK_END=4;
export const TIMELINE_START = WORK_END+1;
export const TIMELINE_STOPS = 18;
export const TIMELINE_END = TIMELINE_START + TIMELINE_STOPS - 1;
export const CREDENTIAL_SCREEN = TIMELINE_END + 1;
export const CONTACT_SCREEN=CREDENTIAL_SCREEN+1;
export const JOURNEY_LAST = CONTACT_SCREEN;
export const LOVED_ENABLED = false;
export const SCREENS = [0, 1, 2, TIMELINE_START, CREDENTIAL_SCREEN,CONTACT_SCREEN];
export const VISIBLE_SCREENS = SCREENS.filter(screen=>LOVED_ENABLED||screen!==TIMELINE_START);
export const screenNames = {0:'Studio',1:'About',2:'Work',[TIMELINE_START]:'Loved · Photo timeline',[CREDENTIAL_SCREEN]:'Milestones',[CONTACT_SCREEN]:'Connect'};
export const clampJourney = value => Math.max(0,Math.min(JOURNEY_LAST,value));
export function journeyDestination(next, previous) {
  const value=Math.round(clampJourney(next));
  if(!LOVED_ENABLED&&value>=TIMELINE_START&&value<=TIMELINE_END)return value>previous?CREDENTIAL_SCREEN:WORK_END;
  return value;
}
export function panelOffset(screen, progress) {
  if(screen===WORK_START)return progress<WORK_START?WORK_START-progress:progress>WORK_END?WORK_END-progress:0;
  return screen===TIMELINE_START ? (progress<TIMELINE_START?TIMELINE_START-progress:progress>TIMELINE_END?TIMELINE_END-progress:0) : screen-progress;
}
export function currentScreen(progress) {
  return SCREENS.reduce((best,screen)=>Math.abs(panelOffset(screen,progress))<Math.abs(panelOffset(best,progress))?screen:best,0);
}
export const projectIndex=value=>Math.max(0,Math.min(WORK_END-WORK_START,Math.round(value-WORK_START)));
export const timelineIndex = progress => Math.max(0,Math.min(TIMELINE_STOPS-1,Math.round(progress-TIMELINE_START)));
export const advanceTimelineAutoplay = (progress, seconds) => Math.min(TIMELINE_END, progress + Math.min(seconds, .05) * .16);
export function wheelStep(state,delta,now) {
  // Momentum belongs to the same gesture until wheel events go quiet.
  if(now-state.lastAt>180){state.total=0;state.blocked=false;}
  state.lastAt=now;
  if(state.blocked)return 0;
  if(Math.sign(delta)!==Math.sign(state.total))state.total=0;
  state.total+=delta;
  if(Math.abs(state.total)<30)return 0;
  const direction=Math.sign(state.total);
  state.total=0;state.blocked=true;
  return direction;
}
export function transitionOffset(screen,progress,transition) {
  if(!transition||transition.from===transition.to||transition.blend===1)return panelOffset(screen,progress);
  if(screen===transition.from)return -transition.direction*transition.blend;
  if(screen===transition.to)return transition.direction*(1-transition.blend);
  return 2;
}

export function viewOpacity(offset) {
  const t=Math.max(0,Math.min(1,Math.abs(offset)));
  return 1-t*t*(3-2*t);
}

export function nextJourneyStop(screen, progress) {
  if(screen===CONTACT_SCREEN)return 0;
  return screen===WORK_START?Math.min(TIMELINE_START,Math.round(progress)+1):screen===TIMELINE_START?Math.min(CREDENTIAL_SCREEN,Math.round(progress)+1):screen+1;
}

export function workTransitionPose(transition,motion=true) {
  const rest={opacity:1,x:0,z:0,rotationY:0,scale:1};
  if(!transition||transition.from!==WORK_START||transition.to!==WORK_START||transition.workFrom===transition.workTo||transition.blend>=1)return rest;
  const outgoing=transition.blend<.5,phase=outgoing?transition.blend*2:(1-transition.blend)*2;
  if(!motion)return {...rest,opacity:viewOpacity(phase)};
  const direction=Math.sign(transition.workTo-transition.workFrom)||1;
  return {opacity:viewOpacity(phase),x:(outgoing?-1:1)*direction*phase*1.2,z:-phase*2.2,rotationY:(outgoing?-1:1)*direction*phase*.15,scale:1-phase*.06};
}

export function swipeStep(deltaX,deltaY) {
  return Math.abs(deltaY)>55&&Math.abs(deltaY)>Math.abs(deltaX)*1.2?Math.sign(deltaY):0;
}

export function canScrollView({scrollTop,scrollHeight,clientHeight},direction) {
  return direction>0?scrollTop+clientHeight<scrollHeight-1:direction<0&&scrollTop>1;
}
