import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { frequencyLevel } from './studio-motion';
import Icon from './Icon';
import { playlist, nextTrack } from './playlist';
import { reloadAudio } from './audio-recovery';

export default function AudioPlayer({ motion, background, ref }) {
  const audio=useRef(), graph=useRef(), canvas=useRef(), mounted=useRef(false);
  const playRequest=useRef(0);
  const needsGesture=useRef(false), wantsPlayback=useRef(true);
  const retries=useRef(0), lastPosition=useRef(0), cancelRestore=useRef(()=>{});
  const [track,setTrack]=useState(0),[showPlaylist,setShowPlaylist]=useState(false);
  const current=playlist[track];
  const [playing,setPlaying]=useState(false),[ready,setReady]=useState(false);
  const [blocked,setBlocked]=useState(false),[error,setError]=useState('');
  const [volume,setVolume]=useState(35),[position,setPosition]=useState(0),[duration,setDuration]=useState(0);

  const play=async()=>{
    wantsPlayback.current=true;
    const request=++playRequest.current;
    try {
      setError('');
      if(audio.current.error){
        cancelRestore.current();
        cancelRestore.current=reloadAudio(audio.current,lastPosition.current);
      }
      if(!graph.current&&navigator.userActivation?.hasBeenActive){
        const context=new AudioContext();
        const source=context.createMediaElementSource(audio.current);
        const gain=context.createGain(),analyser=context.createAnalyser();
        gain.gain.value=volume/100;analyser.fftSize=2048;analyser.smoothingTimeConstant=.65;
        source.connect(gain);gain.connect(analyser);analyser.connect(context.destination);
        graph.current={context,gain,analyser};
        context.onstatechange=()=>{
          if(!mounted.current)return;
          const interrupted=context.state!=='running'&&wantsPlayback.current;
          needsGesture.current=interrupted;
          setBlocked(interrupted);
          if(interrupted)audio.current.pause();
        };
      }
      audio.current.volume=graph.current?1:volume/100;
      if(graph.current){
        if(graph.current.context.state!=='running'){needsGesture.current=true;setBlocked(true);}
        await Promise.all([graph.current.context.resume(),audio.current.play()]);
      }else await audio.current.play();
      if(!mounted.current||request!==playRequest.current)return;
      setBlocked(false);
      needsGesture.current=!graph.current;
    } catch(e){
      if(!mounted.current||request!==playRequest.current)return;
      if(e.name==='NotAllowedError'||e.name==='AbortError'){needsGesture.current=true;setBlocked(true);}
      else setError('Unable to play this audio. Try again.');
    }
  };
  useEffect(()=>{
    mounted.current=true;
    play();
    const unlock=event=>{if(event.target instanceof Element && event.target.closest('.music-player, .music-playlist'))return;if(needsGesture.current&&wantsPlayback.current)play();};
    window.addEventListener('click',unlock);
    window.addEventListener('keydown',unlock);
    const resume=()=>{if(!document.hidden&&wantsPlayback.current&&(audio.current.error||audio.current.paused||graph.current?.context.state!=='running'))play();};
    window.addEventListener('online',resume);
    window.addEventListener('pageshow',resume);
    document.addEventListener('visibilitychange',resume);
    return()=>{mounted.current=false;cancelRestore.current();window.removeEventListener('click',unlock);window.removeEventListener('keydown',unlock);window.removeEventListener('online',resume);window.removeEventListener('pageshow',resume);document.removeEventListener('visibilitychange',resume);audio.current?.pause();graph.current?.context.close();};
  },[]);
  useEffect(()=>{
    if(graph.current)graph.current.gain.gain.setTargetAtTime(volume/100,graph.current.context.currentTime,.03);
    else if(audio.current)audio.current.volume=volume/100;
  },[volume]);
  useEffect(()=>{
    const element=canvas.current;if(!element)return;
    const ctx=element.getContext('2d'),bins=new Uint8Array(1024);
    let frame;
    const draw=()=>{
      const width=element.clientWidth,height=element.clientHeight;
      if(element.width!==width||element.height!==height){element.width=width;element.height=height;}
      ctx.clearRect(0,0,width,height);
      if(playing&&motion&&volume>0&&graph.current){
        graph.current.analyser.getByteFrequencyData(bins);
        const binHz=graph.current.context.sampleRate/graph.current.analyser.fftSize;
        const audible=bins.subarray(Math.ceil(40/binHz),Math.min(bins.length,Math.ceil(8000/binHz)));
        const gradient=ctx.createLinearGradient(0,0,width,0);
        ['#ff3765','#ff8b2b','#ffe44f','#60ed8d','#34e6e2','#488aff','#aa61ff','#f465cf'].forEach((color,i)=>gradient.addColorStop(i/7,color));
        ctx.fillStyle=gradient;
        const step=width/96;
        for(let i=0;i<96;i++){
          const bar=frequencyLevel(audible,i)*(height-6);
          const gap=i===95?0:2;
          for(let y=0;y<bar;y+=7)ctx.fillRect(i*step,height-y-4,step-gap,4);
        }
        frame=requestAnimationFrame(draw);
      }
    };
    draw();
    const resize=()=>{cancelAnimationFrame(frame);draw();};
    window.addEventListener('resize',resize);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);};
  },[playing,motion,volume,background]);
  const selectTrack=index=>{
    if(index===track){play();return;}
    ++playRequest.current;
    cancelRestore.current();retries.current=0;lastPosition.current=0;
    wantsPlayback.current=true;
    audio.current.pause();
    graph.current?.context.resume().catch(()=>{});
    setReady(false);setPosition(0);setDuration(0);setError('');
    setTrack(index);
  };
  useImperativeHandle(ref,()=>({selectTrack}));
  const toggle=()=>{
    if(playing&&!blocked){wantsPlayback.current=false;needsGesture.current=false;++playRequest.current;audio.current.pause();}
    else play();
  };
  const seek=e=>{const value=Math.max(0,Math.min(duration,Number(e.target.value)));audio.current.currentTime=value;lastPosition.current=value;setPosition(value);};
  const syncTime=e=>{
    const media=e.currentTarget;
    if(e.type==='timeupdate'&&!media.error&&media.readyState>=2)lastPosition.current=Number.isFinite(media.currentTime)?media.currentTime:0;
    setDuration(Number.isFinite(media.duration)&&media.duration>0?media.duration:0);
    setPosition(Number.isFinite(media.currentTime)?media.currentTime:0);
  };
  const loadError=()=>{
    setPlaying(false);
    if(wantsPlayback.current&&navigator.onLine!==false&&[2,3].includes(audio.current.error?.code)&&retries.current++<1){play();return;}
    setReady(true);needsGesture.current=false;setBlocked(false);
    setError('Audio interrupted. Tap play to retry.');
  };
  return <>
    <audio ref={audio} autoPlay playsInline src={current.src} preload="auto" onCanPlay={()=>{setReady(true);if(wantsPlayback.current)play();}} onEnded={()=>selectTrack(nextTrack(track,1))} onLoadedMetadata={syncTime} onDurationChange={syncTime} onTimeUpdate={syncTime} onPlaying={()=>{setPlaying(true);setError('');}} onPause={()=>{setPlaying(false);if(wantsPlayback.current&&!audio.current.ended){needsGesture.current=true;setBlocked(true);}}} onError={loadError}/>
    {background&&createPortal(<canvas ref={canvas} className="music-backdrop" aria-hidden="true"/>,background)}
    {showPlaylist&&<aside className="music-playlist" id="music-playlist" aria-label="Local music playlist">
      <div className="music-playlist-heading"><span>Playlist · {playlist.length} tracks</span><button onClick={()=>setShowPlaylist(false)} aria-label="Close playlist"><Icon name="x" size={18}/></button></div>
      {playlist.map((item,index)=><button key={item.src} className={index===track?'current':''} onClick={()=>selectTrack(index)} aria-current={index===track?'true':undefined}><span className="track-number">{String(index+1).padStart(2,'0')}</span><span><b>{item.title}</b><small>{item.artist}</small></span><Icon name={index===track&&playing?'volume-2':'play'} size={16}/></button>)}
    </aside>}
    <div className={`music-player ${playing?'is-playing':''}`}>
      <button className="music-step" onClick={()=>selectTrack(nextTrack(track,-1))} aria-label="Previous track" title="Previous track"><Icon name="skip-back" size={17}/></button>
      <button className="music-toggle" disabled={!ready} onClick={toggle} aria-label={blocked?'Enable music sound':playing?'Pause music':'Play music'} title={blocked?'Click to enable sound - autoplay was blocked by the browser':playing?'Pause music':'Play music'}><Icon name={blocked?'volume-2':playing?'pause':'play'} size={17}/></button>
      <button className="music-step" onClick={()=>selectTrack(nextTrack(track,1))} aria-label="Next track" title="Next track"><Icon name="skip-forward" size={17}/></button>
      <label className="music-volume"><Icon name={volume===0?'volume-x':'volume-2'} size={16}/><input aria-label="Music volume" type="range" min="0" max="100" value={volume} disabled={!ready} onChange={e=>setVolume(Number(e.target.value))}/></label>
      <button className="view-player" onClick={()=>setShowPlaylist(v=>!v)} aria-label="Open playlist" aria-expanded={showPlaylist} aria-controls="music-playlist" title={current.title}><Icon name="list-music" size={18}/></button>
      {(error||blocked)&&<span className="music-error" role="status">{error||'Sound is paused by your browser. Tap the sound button to resume.'}</span>}
    </div>
    <input className="music-seek" aria-label="Music progress" aria-valuetext={`${Math.floor(position)} of ${Math.floor(duration)} seconds`} type="range" min="0" max={duration||1} step=".1" value={Math.min(position,duration||1)} disabled={!ready||duration<=0} style={{'--played':`${duration>0?Math.min(100,position/duration*100):0}%`}} onChange={seek}/>
  </>;
}
