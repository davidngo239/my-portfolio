import { CREDENTIAL_SCREEN,TIMELINE_START,TIMELINE_END } from './journey.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { frequencyLevel, entranceProgress,daylightState } from './studio-motion.js';
test('FFT silence produces no columns; measurements stay normalized', () => {
  for(let i=0;i<96;i++) {
    assert.equal(frequencyLevel(new Uint8Array(1024),i),0);
    assert.equal(frequencyLevel(new Uint8Array(1024).fill(255),i),1);
  }
});

test('daylight moves through sunset, moonlight and dew without returning the sun at the end',()=>{
  assert.deepEqual(daylightState(0,CREDENTIAL_SCREEN),{sunset:0,sun:1,moon:0,dew:0,honor:0});
  const sunset=daylightState(1,CREDENTIAL_SCREEN);assert.ok(sunset.sun>0&&sunset.sun<.5);assert.equal(sunset.moon,0);
  assert.equal(daylightState(2,CREDENTIAL_SCREEN).moon,1);assert.equal(daylightState(2,CREDENTIAL_SCREEN).sun,0);
  assert.equal(daylightState(TIMELINE_START,CREDENTIAL_SCREEN).moon,0);
  assert.deepEqual(daylightState(CREDENTIAL_SCREEN,CREDENTIAL_SCREEN),{sunset:1,sun:0,moon:0,dew:0,honor:1});
  const direct=daylightState(2,CREDENTIAL_SCREEN,{from:0,to:CREDENTIAL_SCREEN,blend:.5});
  assert.equal(direct.moon,0);assert.equal(direct.sun,.5);assert.equal(direct.dew,0);assert.equal(direct.honor,.5);
  assert.equal(daylightState(TIMELINE_START,CREDENTIAL_SCREEN).dew,1);
  assert.equal(daylightState(TIMELINE_END,CREDENTIAL_SCREEN).dew,1);
  let previous=1;
  for(let p=TIMELINE_END;p<=CREDENTIAL_SCREEN;p+=.01){const state=daylightState(p,CREDENTIAL_SCREEN);assert.ok(state.dew<=previous&&state.dew>=0);previous=state.dew;}
});
test('bass and treble measurements light different columns without a timer', () => {
  const bass=new Uint8Array(1024),treble=new Uint8Array(1024);
  bass[2]=255;treble[900]=255;
  assert.ok(frequencyLevel(bass,15)>0);
  assert.equal(frequencyLevel(treble,15),0);
  assert.ok(frequencyLevel(treble,94)>0);
  assert.equal(frequencyLevel(bass,94),0);
});

test('entrance brightens once, stays bounded and holds its final value',()=>{
  assert.equal(entranceProgress(0,.2),0);
  assert.equal(entranceProgress(.1,.2),0);
  let previous=0;
  for(let t=0;t<4;t+=.01){const value=entranceProgress(t,.2);assert.ok(value>=previous&&value<=1);previous=value;}
  assert.equal(entranceProgress(4,.2),1);
  assert.equal(entranceProgress(100,.2),1);
});
