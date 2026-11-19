import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {playlist,nextTrack} from './playlist.js';
import { reloadAudio } from './audio-recovery.js';

test('audio reload restores playback position only after metadata and cancels stale seeks',()=>{
  const media=new EventTarget();media.currentTime=87;media.duration=100;
  media.load=()=>{media.currentTime=0;};
  reloadAudio(media,87);
  assert.equal(media.currentTime,0);
  media.dispatchEvent(new Event('loadedmetadata'));assert.equal(media.currentTime,87);
  media.currentTime=5;media.dispatchEvent(new Event('loadedmetadata'));assert.equal(media.currentTime,5);
  const cancel=reloadAudio(media,87);cancel();
  media.dispatchEvent(new Event('loadedmetadata'));assert.equal(media.currentTime,0);
  reloadAudio(media,200);media.dispatchEvent(new Event('loadedmetadata'));assert.equal(media.currentTime,100);
});
test('playlist wraps both directions and only uses unique local audio sources',()=>{
  assert.equal(nextTrack(playlist.length-1,1),0);
  assert.equal(nextTrack(0,-1),playlist.length-1);
  assert.equal(new Set(playlist.map(t=>t.src)).size,playlist.length);
  for(const [index,track] of playlist.entries()){
    assert.equal(nextTrack(index,1),(index+1)%playlist.length);
    assert.ok(track.src.startsWith('/audio/'));
    assert.ok(track.title&&track.artist);
  }
});

test('playlist sources exist as MP3 files in public',()=>{
  for(const track of playlist){
    const bytes=readFileSync(new URL('../public'+track.src,import.meta.url));
    assert.equal(bytes.subarray(0,3).toString(),'ID3',track.src);
  }
});
