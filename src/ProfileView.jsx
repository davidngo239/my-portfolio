// Interests and outlook are editable draft copy; education awaits the owner's details.
export default function ProfileView({ active }) {
  return <section className="profile-panel personal-profile" id="profile" aria-labelledby="profile-title" aria-hidden={!active} inert={!active}>
    <div className="profile-scroll" data-view-scroll>
      <div className="personal-profile-heading"><span>01 / A LITTLE MORE HUMAN</span><span>HO CHI MINH CITY, VIETNAM</span></div>
      <div className="personal-profile-layout">
        <div className="personal-profile-identity">
          <span className="personal-profile-alias">DAVID NGO</span>
          <h2 id="profile-title" tabIndex={-1}>Anh Dev<br/><em>Capital.</em></h2>
          <p className="personal-profile-title">Full-Stack Developer<br/>Blockchain & AI Automation</p>
          <p className="personal-profile-description">Curious about how things work.<br/>Driven by what they could become.</p>
          <div className="personal-profile-contact"><a href="mailto:ngohung2395@gmail.com">Let’s connect</a><a href="https://github.com/davidngo239" target="_blank" rel="noreferrer">GitHub</a></div>
        </div>
        <div className="personal-profile-notes">
          <div className="personal-profile-experience"><span className="personal-note-label">THE CRAFT</span><p><strong>5+</strong><span>years building<br/>digital products</span></p><div>From interfaces to full-stack systems, with work in blockchain and a growing focus on AI automation.</div></div>
          <div className="personal-profile-pair">
            <article><span className="personal-note-label">ALWAYS LEARNING</span><h3>A student of<br/>how things work.</h3><p>Software, systems and learning by building.</p><small>School & major · to be added</small></article>
            <article><span className="personal-note-label">OUTSIDE THE CODE</span><h3>Space to<br/>stay curious.</h3><p>Technology, photography and exploring new ideas.</p></article>
          </div>
          <article className="personal-profile-outlook"><span className="personal-note-label">WHAT I’M MOVING TOWARD</span><p>More freedom to create.<br/>More meaning in what I make.</p></article>
        </div>
      </div>
    </div>
  </section>;
}
