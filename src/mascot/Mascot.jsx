import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { canExplore, clamp, mascotConfig as config, routeAllowed } from './config.ts';
import { DOMPlatforms } from './platforms.ts';
import { MascotEngine } from './engine.ts';
import ChatPopup from './ChatPopup';
import PlayPanel, { TrickProps } from './PlayPanel';
import { mascotCommands, mascotToolDefinition } from './commands.ts';
import { MascotPerformer } from './performance.ts';
import { savePosition,restorePosition } from './continuity.ts';
import ContactHands from './ContactHands';
import { watchLeaveIntent } from './leave-intent.ts';
import { fitChatLayout, placePlayPanel, readChatLayout, saveChatLayout } from './chat-layout';
import './mascot.css';

function savedPreference() { try { return localStorage.getItem('bii-mascot-hidden') === 'true'; } catch { return false; } }
const playLayoutKey = 'bii-play-layout';
export default function Mascot({ workspace, chapter, goTo, progress, provider, motion = true }) {
  const layer = useRef(null), body = useRef(null), bubble = useRef(null), engine = useRef(null), detector = useRef(null);
  const sprite = useRef(null), stage = useRef(null), feedback = useRef(null), feedbackText = useRef(null), gameTarget = useRef(null), performer = useRef(null), launcher = useRef(null);
  const hands=useRef(null);
  const [savedLayout] = useState(readChatLayout);
  const [savedPlayLayout] = useState(() => readChatLayout(playLayoutKey));
  const controls = useRef({ hovered: false, hoverUntil: 0, chat: savedLayout?.pinned === true, pinned: savedLayout?.pinned === true, playPinned:!!savedPlayLayout, busy: false, hidden: savedPreference(), lastInteraction: performance.now(), userTask: false, chapter });
  const drag = useRef(null), leaveTimer = useRef(null), paused = useRef(null);
  const [hidden, setHidden] = useState(controls.current.hidden), [hovered, setHovered] = useState(false), [chat, setChat] = useState(controls.current.chat);
  const [pinned, setPinned] = useState(controls.current.pinned);
  const [messages, setMessages] = useState([]), [anchor, setAnchor] = useState(() => fitChatLayout(savedLayout || { left: 16, top: 100 }, innerWidth, innerHeight)), [assetError, setAssetError] = useState(false);
  const [profile, setProfile] = useState(null), [restoring, setRestoring] = useState(!!provider?.restoreHistory);
  const agentName = profile?.name || config.character.name;
  const playTitle = `Chơi với ${agentName}`;
  const [play, setPlay] = useState(!!savedPlayLayout), [playError, setPlayError] = useState('');
  const [playPinned, setPlayPinned] = useState(controls.current.playPinned);
  const [playAnchor, setPlayAnchor] = useState(() => fitChatLayout(savedPlayLayout || { left: 8, top: 90, height: 520 }, innerWidth, innerHeight));
  const [commandStatus,setCommandStatus]=useState({mode:'default'}),[commandView,setCommandView]=useState(null);
  const setBusy = useCallback(value => { controls.current.busy = value; }, []);
  useEffect(() => {
    if (!chat) return;
    setRestoring(!!provider?.restoreHistory);
    const controller = new AbortController(), { signal } = controller;
    let timer;
    provider?.profile?.(signal).then(setProfile).catch(() => {});
    const restore = async () => {
      try {
        if (await provider?.restoreHistory?.(signal, setMessages)) timer = setTimeout(restore, 1500);
        else if (!signal.aborted) setRestoring(false);
      } catch { if (!signal.aborted) setRestoring(false); }
    };
    void restore();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [provider, chat]);
  useEffect(() => { if (pinned) saveChatLayout({ ...anchor, pinned }); }, [anchor, pinned]);
  useEffect(() => { if (playPinned) saveChatLayout({ ...playAnchor, pinned: true }, playLayoutKey); }, [playAnchor, playPinned]);
  function pinPlay(value) {
    if (!value) saveChatLayout(null, playLayoutKey);
    controls.current.playPinned = value;
    setPlayPinned(value);
  }
  function updateLayout(layout) {
    setAnchor(fitChatLayout(layout, innerWidth, innerHeight));
  }
  function pin(value) {
    if (!value) saveChatLayout(null);
    controls.current.pinned = value;
    setPinned(value);
  }
  const placeChat = useCallback(() => {
    if (controls.current.pinned) return;
    const pet = engine.current;
    const leftSide = pet.x < innerWidth / 2;
    const left = clamp(pet.x + (leftSide ? 36 : -388), 8, Math.max(8, innerWidth - 360));
    const layout = innerWidth <= 600 ? { left: 8, top: pet.y > innerHeight/2 ? pet.y - 516 : pet.y + 12 } : { left, top: pet.y - 380 };
    setAnchor(fitChatLayout(layout, innerWidth, innerHeight));
  }, []);
  const close = useCallback(() => {
    controls.current.chat = false; setChat(false); body.current?.focus({ preventScroll: true });
    clearTimeout(leaveTimer.current); controls.current.hovered = false; setHovered(false);
  }, []);
  useEffect(() => { controls.current.chapter = chapter; if (detector.current) detector.current.dirty = true; }, [chapter]);
  useEffect(() => {
    const root = workspace.current, surfaces = new DOMPlatforms(root);
    const fresh=!engine.current,pet=engine.current||(engine.current=new MascotEngine());
    if(fresh){pet.y=innerHeight-4;try{const saved=restorePosition(sessionStorage,innerWidth,innerHeight);if(saved)Object.assign(pet,saved);}catch{/* Optional storage. */}}
    const showCommand = () => {
      const current=mascotCommands.current();setCommandStatus(mascotCommands.getStatus());
      setCommandView(current?{action:current.command.action,source:current.source,interacted:current.interacted}:null);
    };
    const unsubscribe=mascotCommands.subscribe(showCommand);
    const disconnect=mascotCommands.connect(()=>config.enabled&&!controls.current.hidden&&!drag.current&&routeAllowed(location.pathname)&&config.navigation.allowedChapters.includes(controls.current.chapter)&&!document.hidden&&!document.querySelector('dialog[open],[aria-modal="true"]'),()=>surfaces.platforms.map(({id,left,right,top,bottom,element})=>({id,left,right,top,bottom,type:element?.tagName.toLowerCase()||'floor'})));
    const bridge=Object.freeze({run:command=>mascotCommands.run(command,'ai'),stop:()=>{if(mascotCommands.current()?.source==='user')return false;mascotCommands.stop('external_stop');return true;},getStatus:()=>mascotCommands.getStatus(),getTargets:()=>mascotCommands.getTargets(),listActions:()=>mascotToolDefinition.parameters.properties.action.enum.slice(),getToolDefinition:()=>structuredClone(mascotToolDefinition)});
    window.biiMascot=bridge;performer.current=new MascotPerformer(pet,mascotCommands);
    const stopLeaveWatch=watchLeaveIntent(document,()=>{if(!controls.current.chat&&!drag.current)performer.current?.leave();});
    showCommand();
    detector.current = surfaces; engine.current = pet;
    let frame = 0, last = 0, scanAt = 0, savedAt=0, feedbackHeight=80, nextNavigate = performance.now() + config.navigation.interval, disposed = false;
    const persist=()=>{try{savePosition(sessionStorage,pet,innerWidth,innerHeight);}catch{/* Optional storage. */}};
    window.addEventListener('pagehide',persist);
    import.meta.hot?.on('vite:beforeFullReload',persist);
    const image = new Image(); image.src = config.character.atlas;
    image.onerror = () => { if (!disposed) setAssetError(true); };
    const mirroredImage=new Image();mirroredImage.src=config.character.mirroredAtlas;
    let pointerX=innerWidth/2;
    const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'input', 'change'];
    const resizeChat = () => {
      setAnchor(previous => fitChatLayout(previous, innerWidth, innerHeight));
      setPlayAnchor(previous => fitChatLayout(previous, innerWidth, innerHeight));
    };
    const activity = event => {
      if(event.type==='pointermove')pointerX=event.clientX;
      if (event.target?.closest?.('[data-mascot-root]')) return;
      controls.current.lastInteraction = performance.now();
      if (event.type === 'input' || event.type === 'change') controls.current.userTask = true;
    };
    const tick = now => {
      frame = requestAnimationFrame(tick);
      if (document.hidden) { last = now; return; }
      if (now - last < 1000 / config.movement.maxFps) return;
      const dt = Math.min((now - (last || now)) / 1000, .25); last = now;
      const state = controls.current;
      const blocked = !!document.querySelector('dialog[open],[aria-modal="true"]');
      const allowed = config.enabled && routeAllowed(location.pathname) && config.navigation.allowedChapters.includes(state.chapter);
      layer.current.hidden = !allowed || blocked;
      body.current.hidden = state.hidden;
      if (!allowed || blocked || state.hidden) {mascotCommands.stop('unavailable');return;}
      if (progress?.transition?.blend < 1) surfaces.dirty = true;
      if (surfaces.dirty && now - scanAt > 250) { surfaces.scan(innerWidth, innerHeight); scanAt = now; }
      const command = mascotCommands.current();
      const override = drag.current?.moved ? 'DRAGGING' : state.chat && !state.pinned && !command ? state.busy ? 'SPEAKING' : 'CHATTING' : drag.current || (state.hovered&&now<state.hoverUntil&&!command) ? 'HOVERED' : null;
      if (override) { if (!paused.current) paused.current = pet.state; pet.state = override; }
      else if (paused.current) { pet.state = paused.current; paused.current = null; }
      const visual=performer.current.step(dt,now,surfaces.platforms,surfaces.graph,innerWidth,innerHeight,pointerX,!motion,!!override,canExplore(document,state.chat,state.lastInteraction,now));
      body.current.style.transform = `translate3d(${pet.x - 32}px,${pet.y - 64}px,0)`;
      if(now-savedAt>1000){persist();savedAt=now;}
      const holding = mascotCommands.holding && !drag.current;
      body.current.dataset.state = holding ? 'IDLE' : pet.state;
      const contact=!!pet.handholds&&!holding&&(!state.chat||state.pinned)&&!drag.current?.moved&&(!visual||visual.action==='move_to');
      const index = holding ? config.character.frames.IDLE[0] : contact&&pet.state==='HOVERED'?6:visual?.frame ?? pet.frame(now / 1000, !motion);
      sprite.current.style.backgroundPosition = `${-index * 64}px 0`;
      sprite.current.style.backgroundImage=`url(${pet.facing<0?config.character.mirroredAtlas:config.character.atlas})`;
      sprite.current.style.transform = `scaleX(${pet.facing})`;
      hands.current.toggleAttribute('hidden',!contact);body.current.dataset.contact=String(contact);body.current.dataset.surface=pet.support||pet.target?.id||'';
      if(contact)pet.handholds.forEach((point,i)=>{const x=point.x-pet.x+32,y=point.y-pet.y+64;hands.current.querySelector(`[data-arm="${i}"]`).setAttribute('d',`M${i?43:21} 34 Q${i?48:16} 18 ${x} ${y}`);const hand=hands.current.querySelector(`[data-hand="${i}"]`);hand.setAttribute('cx',String(x));hand.setAttribute('cy',String(y));});
      stage.current.dataset.action=visual?.action||'';stage.current.dataset.paused=String(!!override);
      feedback.current.hidden=!visual||state.chat;
      if(gameTarget.current)gameTarget.current.hidden=!visual?.ready||!!command?.interacted||visual.chasing;
      if(visual){
        if(feedbackText.current.textContent!==visual.text){feedbackText.current.textContent=visual.text;feedbackHeight=feedback.current.offsetHeight||80;}
        const game=['high_five','catch_star'].includes(mascotCommands.current()?.command.action);
        feedback.current.style.left=`${clamp(pet.x-110,8,innerWidth-228)}px`;feedback.current.style.top=`${clamp(pet.y-64-feedbackHeight-(game?64:12),8,innerHeight-feedbackHeight-8)}px`;
        if(gameTarget.current){
          const targetX=mascotCommands.current()?.command.action==='catch_star'?visual.starX:pet.x;
          gameTarget.current.style.left=`${clamp(targetX-22,8,innerWidth-52)}px`;gameTarget.current.style.top=`${clamp(pet.y-108,8,innerHeight-64)}px`;
        }
      }
      if (bubble.current) {
        bubble.current.style.left = `${clamp(pet.x - 100, 8, innerWidth - 208)}px`;
        bubble.current.style.top = `${clamp(pet.y - 134, 8, innerHeight - 80)}px`;
        bubble.current.hidden = !state.hovered || state.chat;
      }
      if (config.navigation.autoNavigateBetweenRoutes && !mascotCommands.current()&&!state.userTask && now >= nextNavigate && canExplore(document, state.chat, state.lastInteraction, now)) {
        const chapters = config.navigation.allowedChapters;
        goTo(chapters[(chapters.indexOf(state.chapter) + 1) % chapters.length]);
        nextNavigate = now + config.navigation.interval;
      }
    };
    frame = requestAnimationFrame(tick);
    activityEvents.forEach(name => window.addEventListener(name, activity, { capture: true, passive: true }));
    window.addEventListener('resize', resizeChat);
    return () => {
      stopLeaveWatch();
      persist();window.removeEventListener('pagehide',persist);import.meta.hot?.off('vite:beforeFullReload',persist);
      unsubscribe();disconnect();if(window.biiMascot===bridge)delete window.biiMascot;
      disposed = true; image.onerror = null; cancelAnimationFrame(frame); clearTimeout(leaveTimer.current); surfaces.destroy();
      activityEvents.forEach(name => window.removeEventListener(name, activity, true));
      window.removeEventListener('resize', resizeChat);
    };
  }, [workspace, goTo, progress, placeChat, motion]);
  function hover(value) {
    clearTimeout(leaveTimer.current);
    if (value) { controls.current.hovered = true; controls.current.hoverUntil=performance.now()+2000; setHovered(true); }
    else leaveTimer.current = setTimeout(() => { controls.current.hovered = false; setHovered(false); }, 240);
  }
  function open() {
    mascotCommands.stop('chat_opened');
    if (!controls.current.playPinned) setPlay(false);
    placeChat();
    controls.current.chat = true; setChat(true); hover(false);
  }
  function hide() {
    close(); controls.current.hidden = true; setHidden(true);
    try { localStorage.setItem('bii-mascot-hidden', 'true'); } catch { /* Storage is optional. */ }
  }
  function show() {
    controls.current.hidden = false; setHidden(false);
    try { localStorage.setItem('bii-mascot-hidden', 'false'); } catch { /* Storage is optional. */ }
  }
  function down(event) {
    if (event.button !== 0) return;
    mascotCommands.stop('pointer_interaction');
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, px: engine.current.x, py: engine.current.y, moved: false };
  }
  function openPlay(event){
    const button = event.currentTarget.getBoundingClientRect();
    if(controls.current.chat && !controls.current.pinned)close();
    clearTimeout(leaveTimer.current);controls.current.hovered=false;setHovered(false);
    setPlay(true);setPlayError('');
    if (!controls.current.playPinned) {
      setPlayAnchor(placePlayPanel(button, innerWidth, innerHeight));
    }
  }
  function closePlay(){setPlay(false);launcher.current?.focus({preventScroll:true});}
  function playTrick(action){
    if (!controls.current.playPinned) setPlay(false);
    controls.current.hovered=false;setHovered(false);setPlayError('');
    void mascotCommands.run({action},'user').catch(error=>{setPlayError(error.message);setPlay(true);});
    if (!controls.current.playPinned) launcher.current?.focus({preventScroll:true});
  }
  function move(event) {
    const start = drag.current;
    if (!start) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) start.moved = true;
    if (start.moved) {engine.current.handholds=null; engine.current.x = clamp(start.px + event.clientX - start.x, 32, innerWidth - 32); engine.current.y = clamp(start.py + event.clientY - start.y, 64, innerHeight - 4); }
  }
  function up(event, cancelled = false) {
    const start = drag.current;
    if (!start) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (start.moved || cancelled) {
      engine.current.release(); paused.current = null; controls.current.hovered = false; setHovered(false);
      if (controls.current.chat) placeChat();
    }
    else open();
  }
  return createPortal(<div ref={layer} data-mascot-root="" className="mascot-root" lang="vi" onWheel={e => e.stopPropagation()} onTouchStart={e => e.stopPropagation()} onTouchMove={e => e.stopPropagation()} onTouchEnd={e => e.stopPropagation()}>
    <button ref={body} type="button" className="mascot-body" aria-label={`${agentName}: mở chat, hoặc kéo để di chuyển`} aria-expanded={chat} aria-controls={chat ? 'mascot-chat-wrap' : undefined}
      onPointerEnter={event => { if (event.pointerType !== 'touch') hover(true); }} onPointerLeave={() => hover(false)} onFocus={() => hover(true)} onBlur={event => { if (!event.relatedTarget?.closest('[data-mascot-root]')) hover(false); }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={event => up(event, true)} onLostPointerCapture={event => { if (drag.current) up(event, true); }}
      onClick={event => { if (event.detail === 0) open(); }} style={{ visibility: assetError ? 'hidden' : undefined }}>
      <span ref={stage} className="mascot-performance" aria-hidden="true"><span ref={sprite} className="mascot-sprite" style={{ backgroundImage: `url(${config.character.atlas})` }}/><TrickProps action={commandView?.action} interacted={commandView?.interacted}/></span>
      <ContactHands hands={hands} active={false}/>
    </button>
    <div ref={bubble} className="mascot-bubble" hidden={!hovered || chat || hidden} onPointerEnter={() => hover(true)} onPointerLeave={() => hover(false)}>
      <button type="button" onClick={open}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg> {config.hoverMessage}</button><button type="button" aria-label={playTitle} onClick={openPlay}>✦</button><button type="button" aria-label="Ẩn Bii" onClick={hide}>×</button>
    </div>
    <div ref={feedback} hidden className="mascot-feedback"><small>{commandView?.source==='ai'?'AI đang điều khiển':commandView?.source==='user'?'Chơi cùng bạn':'Bii tự chơi'}</small><span ref={feedbackText} role="status" aria-live="polite"/><button type="button" aria-label="Dừng hành động của Bii" onClick={()=>mascotCommands.stop('user_stop')}>×</button></div>
    {commandView&&['high_five','catch_star'].includes(commandView.action)&&<button ref={gameTarget} hidden type="button" className={`mascot-game-target game-${commandView.action}`} aria-label={commandView.action==='high_five'?'Đập tay với Bii':'Bắt ngôi sao cùng Bii'} onClick={()=>{
      performer.current.interact();
      window.dispatchEvent(new CustomEvent('website-connect:event',{detail:'mascot.'+commandView.action}));
    }}>{commandView.action==='high_five'?'✋':'★'}</button>}
    {!hidden&&<button ref={launcher} type="button" className="mascot-play-launcher" aria-expanded={play} title={playTitle} onClick={play?closePlay:openPlay}>✦ {playTitle}</button>}
    {play&&!hidden&&<PlayPanel title={playTitle} onPlay={playTrick} onStop={()=>mascotCommands.stop('user_stop')} onClose={()=>{pinPlay(false);closePlay();}} status={commandStatus} error={playError} anchor={playAnchor} pinned={playPinned} onPin={()=>pinPlay(!playPinned)} onLayout={layout=>setPlayAnchor(fitChatLayout(layout, innerWidth, innerHeight))}/>}
    {chat && !hidden && <div id="mascot-chat-wrap"><ChatPopup messages={messages} onMessages={setMessages} onClose={() => { pin(false); close(); }} onMinimize={close} onBusy={setBusy} provider={provider} anchor={anchor} pinned={pinned} onPin={() => pin(!pinned)} onLayout={updateLayout} profile={profile} restoring={restoring}/></div>}
    {hidden && <button type="button" className="mascot-restore" onClick={show}>Hiện Bii</button>}
    {assetError && !hidden && <button type="button" className="mascot-restore" onClick={open}>Chat với {agentName}</button>}
  </div>, document.body);
}
