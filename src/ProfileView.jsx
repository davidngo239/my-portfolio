import { useEffect, useRef, useState } from 'react';

import { profile } from './personal-content';

export default function ProfileView({ active }) {
  const [expanded, setExpanded] = useState(false), dialog = useRef();
  useEffect(() => { if (expanded && active) dialog.current?.showModal(); }, [expanded, active]);
  useEffect(() => { if (!active) setExpanded(false); }, [active]);
  return <section className="profile-panel personal-profile" id="profile" aria-labelledby="profile-title" aria-hidden={!active} inert={!active}>
    <div className="profile-scroll" data-view-scroll>
      <div className="personal-profile-heading"><span>01 / A LITTLE MORE HUMAN</span><span>{profile.location.toUpperCase()}</span></div>
      <div className="personal-profile-layout">
        <div className="personal-profile-identity">
          <span className="personal-profile-alias">{profile.name.toUpperCase()} / {profile.alias.toUpperCase()}</span>
          <h2 id="profile-title" tabIndex={-1}>Anh Dev<br /><em>Capital.</em></h2>
          <p className="personal-profile-title">{profile.title}</p>
          <p className="personal-profile-description"><span className="mobile-full-copy">{profile.summary}</span><span className="mobile-short-copy">Digital products, thoughtful experiences and reliable delivery.</span></p>
          <div className="personal-profile-contact"><a href={`mailto:${profile.email}`}>Let’s connect</a></div>
        </div>
        <div className="personal-profile-notes">
          <div className="personal-profile-experience"><span className="personal-note-label">THE CRAFT</span><p><strong>{profile.experienceYears}</strong><span>years in <br />digital engineering</span></p><div>Product development, performance, quality and team leadership.</div></div>
          <div className="personal-profile-pair">
            <article><span className="personal-note-label">SAIGON UNIVERSITY</span><h3>Saigon<br />University.</h3><p><span className="mobile-full-copy">Electronics and Communication Engineering Technology.</span><span className="mobile-short-copy">Electronics & Telecom.</span></p><small>Honors / 2020</small></article>
            <article><span className="personal-note-label">OUTSIDE THE CODE</span><h3>Keep learning.<br />Keep moving.</h3><p><span className="mobile-full-copy">New technology, badminton, swimming and gym.</span><span className="mobile-short-copy">Tech, badminton, swimming & gym.</span></p></article>
          </div>
          <article className="personal-profile-outlook"><span className="personal-note-label">WHAT I’M MOVING TOWARD</span><p>Meaningful products. <br />Always room to learn.</p></article>
          <button className="profile-background-button" onClick={() => setExpanded(true)}>More about me</button>
        </div>
      </div>
    </div>
    {expanded && <dialog ref={dialog} className="background-dialog" aria-label="About Ngo Van Hung" onClose={() => setExpanded(false)} onCancel={() => setExpanded(false)} onClick={e => { if (e.target === e.currentTarget) setExpanded(false); }}>
      <button className="close" aria-label="Close background" onClick={() => setExpanded(false)} autoFocus>Close</button>
      <span className="chapter-eyebrow">A LITTLE MORE ABOUT ME</span><h3>{profile.name}</h3><p>{profile.goal}</p>
      <div className="background-columns"><div><h4>Professional background</h4>{profile.experience.map(item => <article key={item.company}><b>{item.company}</b><span>{item.role} / {item.period}</span><p>{item.summary}</p></article>)}</div>
        <div><h4>Education</h4>{profile.education.map(item => <article key={item.school}><b>{item.school}</b><span>{item.title} / {item.period}</span><p>{item.note}</p></article>)}<h4>Strengths & interests</h4><p>{profile.strengths.join('. ')}.</p><p>{profile.hobbies.join(', ')}. {profile.activities.join('. ')}.</p><h4>Personal details</h4><p>{profile.languages.join(' / ')}<br />{profile.location}<br />Date of birth: {profile.birthDate}<br /><a href={`tel:${profile.phone}`}>{profile.phone}</a><br /><a href={`mailto:${profile.email}`}>{profile.email}</a></p></div></div>
    </dialog>}
  </section>;
}
