import Icon from './Icon';
import { lazy, Suspense } from 'react';
const HeroTitle3D = lazy(() => import('./HeroTitle3D'));

export default function HeroIntro({ active, motion, ready, onReady, onProfile, onProjects }) {
  return <section className="intro sculpture-intro" id="intro" inert={!active} aria-hidden={!active}>
    <h1 tabIndex={-1} className="accessible-title">Beyond the ordinary. Code. Intelligence. Possibility.</h1>
    <div className="hero-message">
      <Suspense fallback={<div className="hero-3d-stage" aria-hidden="true" />}><HeroTitle3D motion={motion} ready={ready} onReady={onReady} /></Suspense>
    </div>
    <p className="sculpture-description">Code. Intelligence. Possibility.</p>
    <p className="studio-bio">
      ❝The most interesting engineering is often what the user never has to think about. That’s the thread connecting the web, blockchain and AI - where complexity finds its clarity, ideas transcend their original boundaries, and technology becomes something greater than the sum of its parts.❞
    </p>
    <div className="sculpture-actions">
      <button onClick={onProfile}><span className="studio-label">About me</span> <Icon name="arrow" size={20} /></button>
      <button onClick={onProjects}><span className="studio-label">Selected work</span> <Icon name="arrow" size={20} /></button>
    </div>
  </section>;
}
