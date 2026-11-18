import test from 'node:test';
import assert from 'node:assert/strict';
import { canScrollView } from './journey.js';

test('view swipes leave content at either edge, including Safari overscroll',()=>{
  const content={scrollHeight:700,clientHeight:400,scrollTop:120};
  assert.equal(canScrollView(content,1),true);
  assert.equal(canScrollView(content,-1),true);
  for(const scrollTop of [299.5,300,315])assert.equal(canScrollView({...content,scrollTop},1),false);
  for(const scrollTop of [-15,0,.5])assert.equal(canScrollView({...content,scrollTop},-1),false);
  assert.equal(canScrollView({...content,scrollHeight:400,scrollTop:0},1),false);
  assert.equal(canScrollView(content,0),false);
});
import { advanceTimelineAutoplay,journeyDestination,VISIBLE_SCREENS,clampJourney,currentScreen,panelOffset,timelineIndex,SCREENS,TIMELINE_START,TIMELINE_END,TIMELINE_STOPS,CREDENTIAL_SCREEN,JOURNEY_LAST,nextJourneyStop,CONTACT_SCREEN,WORK_START,WORK_END,projectIndex } from './journey.js';
test('journey reaches every chapter and clamps its endpoints',()=>{
  assert.equal(clampJourney(-10),0);assert.equal(clampJourney(JOURNEY_LAST+10),JOURNEY_LAST);
  for(const screen of SCREENS)assert.equal(currentScreen(screen),screen);
  assert.equal(clampJourney(.37),.37);assert.equal(currentScreen(2.2),2);assert.equal(currentScreen(TIMELINE_START+.8),TIMELINE_START);
});
test('extended archive has 18 complete depth stops before credentials',()=>{
  assert.equal(TIMELINE_STOPS,18);
  for(let p=TIMELINE_START;p<=TIMELINE_END;p++){
    assert.equal(panelOffset(TIMELINE_START,p),0);assert.equal(currentScreen(p),TIMELINE_START);assert.equal(timelineIndex(p),p-TIMELINE_START);
  }
  assert.equal(CREDENTIAL_SCREEN,TIMELINE_END+1);assert.equal(currentScreen(CREDENTIAL_SCREEN),CREDENTIAL_SCREEN);
  assert.equal(timelineIndex(CREDENTIAL_SCREEN),TIMELINE_STOPS-1);
});
test('panel offsets remain continuous at every archive boundary',()=>{
  for(const screen of SCREENS)for(let p=.01;p<=JOURNEY_LAST;p+=.01)assert.ok(Math.abs(panelOffset(screen,p)-panelOffset(screen,p-.01))<.011);
});

test('Loved autoplay progresses slowly and cannot leave the archive',()=>{
  assert.equal(advanceTimelineAutoplay(TIMELINE_START,0),TIMELINE_START);
  assert.equal(advanceTimelineAutoplay(TIMELINE_START,.025),TIMELINE_START+.004);
  assert.equal(advanceTimelineAutoplay(TIMELINE_START,2),advanceTimelineAutoplay(TIMELINE_START,.05));
  assert.equal(advanceTimelineAutoplay(TIMELINE_END-.001,.05),TIMELINE_END);
});

test('continue reads the current settled depth and exits the final archive stop',()=>{
  assert.equal(nextJourneyStop(TIMELINE_START,TIMELINE_START),TIMELINE_START+1);
  assert.equal(nextJourneyStop(TIMELINE_START,TIMELINE_END),CREDENTIAL_SCREEN);
  assert.equal(nextJourneyStop(CREDENTIAL_SCREEN,CREDENTIAL_SCREEN),CONTACT_SCREEN);
  assert.equal(nextJourneyStop(CONTACT_SCREEN,CONTACT_SCREEN),0);
});

test('Work scroll visits all projects before Loved, without tabs or extra chapters',()=>{
  assert.deepEqual(SCREENS,[0,1,2,TIMELINE_START,CREDENTIAL_SCREEN,CONTACT_SCREEN]);
  for(let p=WORK_START;p<=WORK_END;p++){
    assert.equal(currentScreen(p),WORK_START);assert.equal(panelOffset(WORK_START,p),0);
    assert.equal(projectIndex(p),p-WORK_START);assert.equal(nextJourneyStop(WORK_START,p),p+1);
  }
  assert.equal(TIMELINE_START,WORK_END+1);
});

test('temporarily hidden Loved is skipped in both directions and chapter controls',()=>{
  assert.deepEqual(VISIBLE_SCREENS,[0,1,WORK_START,CREDENTIAL_SCREEN,CONTACT_SCREEN]);
  assert.equal(journeyDestination(WORK_END+1,WORK_END),CREDENTIAL_SCREEN);
  assert.equal(journeyDestination(CREDENTIAL_SCREEN-1,CREDENTIAL_SCREEN),WORK_END);
  assert.equal(journeyDestination(nextJourneyStop(WORK_START,WORK_END),WORK_END),CREDENTIAL_SCREEN);
  assert.equal(journeyDestination(TIMELINE_START+4,0),CREDENTIAL_SCREEN);
  assert.equal(journeyDestination(WORK_START+1,WORK_START),WORK_START+1);
});
