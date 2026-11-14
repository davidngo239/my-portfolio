import Icon from './Icon';
import HeroTitle3D from './HeroTitle3D';

export default function HeroIntro({ active, motion, onProfile, onProjects }) {
  return <section className="intro sculpture-intro" id="intro" inert={!active} aria-hidden={!active}>
    <h1 tabIndex={-1} className="accessible-title">Beyond the ordinary. Code. Intelligence. Possibility.</h1>
    <div className="hero-message">
      <HeroTitle3D active={active} motion={motion}/>
    </div>
    <p className="sculpture-description">Code. Intelligence. Possibility.</p>
    <div className="sculpture-actions">
      <button onClick={onProfile}>About me <Icon name="arrow" size={20}/></button>
      <button onClick={onProjects}>Selected work <Icon name="arrow" size={20}/></button>
    </div>
  </section>;
}
