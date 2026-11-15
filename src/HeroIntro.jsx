import Icon from './Icon';
import { lazy,Suspense } from 'react';
const HeroTitle3D=lazy(()=>import('./HeroTitle3D'));

export default function HeroIntro({ active, motion, onProfile, onProjects }) {
  return <section className="intro sculpture-intro" id="intro" inert={!active} aria-hidden={!active}>
    <h1 tabIndex={-1} className="accessible-title">Beyond the ordinary. Code. Intelligence. Possibility.</h1>
    <div className="hero-message">
      <Suspense fallback={<div className="hero-3d-stage" aria-hidden="true"><div className="title-3d-fallback">BEYOND<br/>THE ORDINARY</div></div>}><HeroTitle3D active={active} motion={motion}/></Suspense>
    </div>
    <p className="sculpture-description">Code. Intelligence. Possibility.</p>
    <p className="studio-bio">The most interesting engineering is often what the user never has to think about. That’s the thread connecting my work across the web, blockchain and AI.</p>
    <div className="sculpture-actions">
      <button onClick={onProfile}>About me <Icon name="arrow" size={20}/></button>
      <button onClick={onProjects}>Selected work <Icon name="arrow" size={20}/></button>
    </div>
  </section>;
}
