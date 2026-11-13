import React, { Component, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import './style.css';
const Scene = lazy(() => import('./Scene'));

function Icon({ name, ...props }) {
  const paths = { arrow: 'M5 19 19 5M5 5h14v14', file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h6', code: 'm8 5-7 7 7 7m8-14 7 7-7 7m-3-17-2 20', orbit: 'M21 12a9 9 0 1 1-3-6.7M21 3v6h-6M8 12h8m-4-4v8', pause: 'M8 5v14M16 5v14', play: 'm8 4 12 8-12 8z', reset: 'M3 10a9 9 0 1 1 2 8M3 3v7h7' };
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]}/></svg>;
}
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <div className="fallback" role="status">Your browser couldn't open the 3D workspace.<br/>You can still explore my CV and projects below.</div> : this.props.children; }
}
function App() {
  const [motion, setMotion] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [explore, setExplore] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [tab, setTab] = useState('Overview');
  const [panel, setPanel] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listener = e => setMotion(!e.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);
  useEffect(() => { if (panel) document.querySelector('dialog')?.showModal(); }, [panel]);
  const reset = () => { setResetKey(k => k + 1); setExplore(false); };
  return <main className={explore ? 'workspace exploring' : 'workspace'}>
    <a className="skip" href="#intro">Skip to introduction</a>
    <div className="scene" aria-label="Interactive 3D purple developer studio with a character, blinking robot, plants and computer">
      <SceneBoundary><Suspense fallback={<div className="loading"><span/>Building my little corner of the internet…</div>}><Canvas shadows dpr={[1, 1.5]} camera={{ fov: 40, near: 0.1, far: 50, position: [5.1, 3.6, 10.7] }} gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={() => setReady(true)} fallback={<div className="fallback">3D needs WebGL. My CV and projects are still available below.</div>}><Scene motion={motion} explore={explore} resetKey={resetKey} tab={tab} setTab={setTab}/></Canvas></Suspense></SceneBoundary>
    </div>
    <div className="shade"/>
    <header>
      <a href="#intro" className="brand" onClick={reset}><span className="brand-icon">&lt;/&gt;</span><span>anhdevcapital.com</span></a>
      <nav aria-label="Main navigation"><button className={!panel ? 'active' : ''} onClick={() => { reset(); setTab('Overview'); }}>Home</button><button onClick={() => { setTab('About'); setPanel('About'); }}>About</button><button onClick={() => { setTab('Projects'); setPanel('Projects'); }}>Projects</button><button onClick={() => setPanel('AI Automation')}>AI Automation</button><a href="https://anhdevcapital.com/" target="_blank" rel="noreferrer">Blog <span>↗</span></a></nav>
      <a className="cv-link" href="https://cv.anhdevcapital.com/" target="_blank" rel="noreferrer"><Icon name="file"/><span>cv.anhdevcapital.com</span><Icon name="arrow"/></a>
    </header>
    <div className="scene-label"><span className="status-dot"/><span>INSIDE MY WORKSPACE</span><span className="label-line"/><span>01 / PERSONAL SPACE</span></div>
    <section className="intro" id="intro">
      <div className="hello"><span>✳</span> Hey, I'm AnhDevCapital</div>
      <h1>I build <span>AI Automation</span><br/>that gets real work done<span className="period">.</span></h1>
      <p>Developer. AI Automation Builder. Product-minded.<br className="mobile-break"/> Turning curiosity into things that work.</p>
      <div className="actions"><a className="primary" href="https://cv.anhdevcapital.com/" target="_blank" rel="noreferrer"><Icon name="file"/>View my CV<Icon name="arrow"/></a><button className="secondary" onClick={() => { setTab('Projects'); setPanel('Projects'); }}><Icon name="code"/>Explore projects<span>↗</span></button></div>
    </section>
    <aside className="scene-note"><span className="note-star">✦</span><span>A space to think.<br/><strong>A place to create.</strong></span></aside>
    <footer><span className="footer-left"><span className="status-dot"/>{ready ? 'REAL-TIME 3D' : 'LOADING WORKSPACE'}<span className="footer-divider">/</span>BUILT WITH CURIOSITY</span><div className="scene-controls"><button className={explore ? 'control selected' : 'control'} onClick={() => setExplore(v => !v)} aria-pressed={explore}><Icon name="orbit"/>{explore ? 'Exit explore' : 'Explore in 3D'}</button><button className="control icon-control" onClick={() => setMotion(v => !v)} aria-label={motion ? 'Pause animations' : 'Resume animations'} title={motion ? 'Pause animations' : 'Resume animations'}><Icon name={motion ? 'pause' : 'play'}/></button><button className="control icon-control" onClick={reset} aria-label="Reset camera" title="Reset camera"><Icon name="reset"/></button></div><span className="footer-right">DESIGNED TO KEEP EXPLORING <span>↗</span></span></footer>
    {explore && <div className="explore-hint" role="status">Drag to look around · Scroll to zoom</div>}
    {panel && <dialog aria-labelledby="panel-title" onCancel={() => setPanel(null)} onClose={() => setPanel(null)} onClick={e => { if (e.target === e.currentTarget) setPanel(null); }}><button className="close" aria-label="Close panel" onClick={() => setPanel(null)} autoFocus>×</button><span className="eyebrow">ANHDEVCAPITAL / {panel.toUpperCase()}</span><h2 id="panel-title">{panel === 'About' ? 'The human behind the code.' : panel === 'Projects' ? 'Built with curiosity.' : 'Less repetition. More possibility.'}</h2><p>{panel === 'About' ? 'I’m AnhDevCapital — a developer and AI automation builder with a product mindset. This is my personal workspace: a place for ideas, experiments, and things that help get real work done.' : panel === 'Projects' ? 'AnhDevCapital is where I share simulation tools, reference charts, and knowledge from personal research and experiments.' : 'I’m interested in turning repetitive work into useful systems with AI. Explore my background and projects to learn more about what I build.'}</p><a className="primary" href={panel === 'About' ? 'https://cv.anhdevcapital.com/' : 'https://anhdevcapital.com/'} target="_blank" rel="noreferrer">{panel === 'About' ? 'Read my CV' : 'Visit AnhDevCapital'}<Icon name="arrow"/></a></dialog>}
  </main>;
}
createRoot(document.getElementById('root')).render(<App/>);
