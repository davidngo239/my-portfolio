import React, { Component, Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';
import './mobile.css';
import AudioPlayer from './AudioPlayer';
import VisitorCount from './VisitorCount';
import Icon from './Icon';
import ProfileView from './ProfileView';
import { profile } from './personal-content';
import HeroIntro from './HeroIntro';
import { ProjectScreen,TimelineScreen,CredentialsScreen } from './JourneyScreens';
import { LOVED_ENABLED,VISIBLE_SCREENS,screenNames,CREDENTIAL_SCREEN,CONTACT_SCREEN,TIMELINE_START,nextJourneyStop } from './journey';
import useJourney from './useJourney';
import ContactScreen from './ContactScreen';
import CredentialDocument from './CredentialDocument';
import ModalDialog from './ModalDialog';
import { credentialTarget } from './credential-carousel';
import { credentialExhibits } from './credential-art';
import './website-connect/bii-adapter';
import { monitorChatProvider } from './mascot/monitor-chat';
const biiChat = import.meta.env.VITE_WEBSITE_CONNECT_SITE_ID || document.querySelector('script[data-monitor-url][data-site-id]')
  ? monitorChatProvider(import.meta.env.VITE_WEBSITE_CONNECT_SITE_ID, fetch, { allowOwnerFallback: import.meta.env.DEV })
  : undefined;
const SceneCanvas=lazy(()=>import('./SceneCanvas'));
const Mascot=lazy(()=>import('./mascot/Mascot'));

class SceneBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<div className="fallback" role="status">The 3D scene is unavailable. All profile sections remain accessible from the menu.</div>:this.props.children;}
}
function App() {
  const workspace=useRef(),musicPlayer=useRef();
  const [galleryQuery,setGalleryQuery]=useState(''),[photo,setPhoto]=useState(null);
  const [credential,setCredential]=useState(null);
  const [credentialPosition,setCredentialPosition]=useState(0);
  const motion=true;
  const [ready,setReady]=useState(false),[portraitReady,setPortraitReady]=useState(false),[titleReady,setTitleReady]=useState(false);
  const studioReady=ready&&portraitReady&&titleReady;
  const [musicBackground,setMusicBackground]=useState(null);
  const closeDialogs=useCallback(()=>{
    workspace.current.querySelectorAll('dialog[open]').forEach(dialog=>{
      dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
    });
    document.body.style.cursor='';
  },[]);
  const {progress,screen,memory,selectedProject,goTo}=useJourney(workspace,motion,closeDialogs);
  useEffect(()=>{
    const recovery=history.state?.portfolioSceneRecovery;
    if(recovery?.destination!==undefined){
      history.replaceState({...history.state,portfolioSceneRecovery:{entry:recovery.entry}},'');
      goTo(recovery.destination);
    }
    const recover=event=>{
      // An open tab can still request a lazy chunk removed by a new build.
      if(history.state?.portfolioSceneRecovery?.entry===import.meta.url)return;
      event.preventDefault();
      history.replaceState({...history.state,portfolioSceneRecovery:{
        entry:import.meta.url,destination:progress.transition?.destination??screen,
      }},'');
      location.reload();
    };
    window.addEventListener('vite:preloadError',recover);
    return()=>window.removeEventListener('vite:preloadError',recover);
  },[goTo,progress,screen]);
  useEffect(closeDialogs,[screen,selectedProject,closeDialogs]);
  const cues={0:'SCROLL TO ABOUT',1:'SCROLL TO WORK',2:selectedProject<2?'NEXT WORK':(LOVED_ENABLED?'ENTER THE TIMELINE':'SCROLL TO MILESTONES'),[TIMELINE_START]:'CONTINUE THE STORY',[CREDENTIAL_SCREEN]:'LET’S CONNECT',[CONTACT_SCREEN]:'BACK TO STUDIO'};
  return <main ref={workspace} className={`workspace journey-workspace ${ready?'scene-ready':''} ${studioReady?'studio-ready':''} ${screen===TIMELINE_START?'timeline-active':''} ${screen===2?`project-view work-${selectedProject}`:''} ${screen===1?'profile-view':''} ${screen===CREDENTIAL_SCREEN?'honor-view':''} ${screen===CONTACT_SCREEN?'connect-view':''} ${motion?'':'motion-paused'}`}>
    <a className="skip" href="#intro" onClick={()=>goTo(0)}>Skip to introduction</a>
    <div className="music-background" ref={setMusicBackground} aria-hidden="true"/>
    <div className="scene" aria-label="3D portfolio, project exhibits, cloud photo timeline and credential gallery">
      <SceneBoundary><Suspense fallback={<div className="loading"><span/>Opening the studio…</div>}><SceneCanvas workspace={workspace} motion={motion} onReady={setReady} scroll={progress} galleryQuery={galleryQuery} onPhotoSelect={setPhoto} selectedProject={selectedProject} onCredentialSelect={setCredential} credentialPosition={credentialPosition} onCredentialPosition={setCredentialPosition}/></Suspense></SceneBoundary>
    </div>
    <div className="portrait-stage" aria-hidden={screen!==0}><span className="portrait-word" aria-hidden="true">CREATE.</span><img className={`portrait-sample ${portraitReady?'portrait-loaded':''}`} onLoad={()=>setPortraitReady(true)} onError={()=>setPortraitReady(true)} src="/images/anh-dev-capital-portrait-transparent.png" alt="Portrait of Anh Dev Capital" fetchPriority="high"/></div>
    <div className="portrait-caption" aria-hidden={screen!==0}><span>{profile.title}</span><b>Anh Dev <span className="capital-word">Capital</span></b></div>
    <div className="shade"/>
    <div className="right-atmosphere" aria-hidden="true"><div className="aurora aurora-violet"/><div className="aurora aurora-blue"/></div>
    <header>
      <a href="#intro" className="brand" onClick={()=>goTo(0)} aria-label="ADev Capital studio"><img className="brand-logo" src="/icons/anhdevcapital-48.png" srcSet="/icons/anhdevcapital-96.png 2x, /icons/anhdevcapital-192.png 4x" alt="" width="48" height="48"/><span className="brand-wordmark">ADev <em>Capital</em><small>{profile.title}</small></span></a>
      <nav className="studio-dock" aria-label="Studio navigation">{[['Studio',0],['About',1],['Work',2],['Loved',TIMELINE_START],['Milestones',CREDENTIAL_SCREEN],['Connect',CONTACT_SCREEN]].filter(([,index])=>VISIBLE_SCREENS.includes(index)).map(([name,index])=>{const selected=screen===index;return <button key={name} className={selected?'active':''} aria-current={selected?'page':undefined} onClick={()=>goTo(index)}><span className="studio-label">{name}</span></button>;})}</nav>
      <button className="cv-link" onClick={()=>goTo(1)}><span>About me</span></button>
    </header>
    <div className="journey-panel studio-panel" data-screen="0"><HeroIntro active={screen===0} motion={motion} ready={studioReady} onReady={setTitleReady} onProfile={()=>goTo(1)} onProjects={()=>goTo(2)}/></div>
    <div className="journey-panel" data-screen="1"><ProfileView active={screen===1}/></div>
    <section className="journey-panel" data-screen="2" aria-label="Company project"><ProjectScreen selected={selectedProject}/></section>
    {LOVED_ENABLED&&<section className="journey-panel timeline-panel" data-screen={TIMELINE_START} aria-label="Personal photo timeline"><TimelineScreen memory={memory} onMemory={index=>goTo(TIMELINE_START+index)} query={galleryQuery} onQuery={setGalleryQuery}/></section>}
    <section className="journey-panel" data-screen={CREDENTIAL_SCREEN} aria-label="Certificates and education"><CredentialsScreen position={credentialPosition} onSelectIndex={index=>setCredentialPosition(value=>credentialTarget(value,index,credentialExhibits.length))}/></section>
    <section className="journey-panel" data-screen={CONTACT_SCREEN} aria-label="Contact and social profiles"><ContactScreen/></section>
    <footer inert={screen!==0}><span className="footer-left"><span className="status-dot"/>{ready?'Interactive workspace':'Loading workspace…'}</span></footer>
    <button className="scroll-cue" aria-label={cues[screen]} onClick={()=>goTo(nextJourneyStop(screen,progress.current))}><span className="studio-label">{cues[screen]}</span><span className={screen===CONTACT_SCREEN?'scroll-icon reversed':'scroll-icon'}><Icon name="arrow-down" size={20}/></span></button>
    <div className="view-pagination" aria-label="Portfolio chapters">{VISIBLE_SCREENS.map((index,i)=><button key={index} className={screen===index?'active':''} onClick={()=>goTo(index)} aria-label={screenNames[index]} aria-current={screen===index?'step':undefined}>{String(i+1).padStart(2,'0')}</button>)}</div>
    <div className="journey-progress" aria-hidden="true"/>
    {photo&&<ModalDialog className="photo-lightbox" label={photo.title} closeLabel="Close photograph" closeContent={<Icon name="x" size={22}/>} onDismiss={()=>setPhoto(null)}><img src={photo.image} alt={photo.title}/><h3>{photo.title}</h3><p>{photo.caption||'Sample photograph · personal images to follow.'}</p></ModalDialog>}
    {credential&&<ModalDialog className="credential-lightbox" label={credential.title} closeLabel="Close credential" closeContent={<Icon name="x" size={22}/>} onDismiss={()=>setCredential(null)}><CredentialDocument key={credential.image} item={credential}/><div><span>{credential.type.toUpperCase()}</span><h3>{credential.title}</h3><p>{credential.issuer}<br/>{credential.year}{credential.note&&<><br/>{credential.note}</>}</p></div></ModalDialog>}
    <AudioPlayer ref={musicPlayer} motion={motion} background={musicBackground}/>
    <VisitorCount/>
    <Suspense fallback={null}><Mascot workspace={workspace} chapter={screen} goTo={goTo} progress={progress} motion={motion} provider={biiChat}/></Suspense>
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
