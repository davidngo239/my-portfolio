import ChapterTitle, { TitleLetters } from './ChapterTitle';
import { professionalWork, projects } from './personal-content';
import { useEffect, useRef, useState } from 'react';

import Icon from './Icon';
import ModalDialog from './ModalDialog';
import { TIMELINE_STOPS } from './journey';
import { credentialExhibits } from './credential-art';

const timelinePrompt = 'a collection of moments';

export function ProjectScreen({ selected }) {
  const project = projects[selected], [archive, setArchive] = useState(false);
  useEffect(() => { setArchive(false); }, [selected]);
  return <div className="project-exhibition">
    <div className="project-story" key={selected}>
      <span className="chapter-eyebrow">SELECTED WORK / {String(selected + 1).padStart(2, '0')}</span>
      <ChapterTitle lines={[project.title]} />
      <span className="project-discipline">{project.type}</span>
      <div className="project-art-slot" aria-hidden="true"/>
      <div className="project-summary"><p><span className="mobile-full-copy">{project.description}</span><span className="mobile-short-copy">{project.mobileDescription}</span></p>
        {selected === 0 && <dl className="space-t-journey">
          <div><dt>Inspiration</dt><dd>Editorial guides and a community for exploring ideas.</dd></div>
          <div><dt>Design</dt><dd>Discover interior firms and see their work.</dd></div>
          <div><dt>Furniture</dt><dd>Explore products for the rooms you’re planning.</dd></div>
        </dl>}
        <div className="project-destinations">{project.url ? <a href={project.url} target="_blank" rel="noreferrer">Visit project</a> : <span>In development · link coming later</span>}{project.details && <a hidden href={project.details} target="_blank" rel="noreferrer">The case study</a>}{selected === 0 && <button hidden className="professional-work-button" onClick={() => setArchive(true)}>More work</button>}</div></div>
    </div>
    {archive && <ModalDialog className="background-dialog work-archive-dialog" label="Professional work archive" closeLabel="Close work archive" onDismiss={() => setArchive(false)}><span className="chapter-eyebrow">FROM MY CV / PROFESSIONAL WORK</span><h3>Projects & contributions.</h3><div className="work-archive-grid">{professionalWork.map(item => <article key={item.title}>{item.image && <img src={item.image} alt={item.title} loading="lazy" />}<h4>{item.title}</h4><p>{item.description}</p><a href={item.url} target="_blank" rel="noreferrer">View project</a></article>)}</div></ModalDialog>}
    <span className="project-image-help">{['DRAG SIDEWAYS TO EXPLORE', 'MOVE TO ROTATE · CLICK THE EMBLEM', 'FOLLOW THE SIGNAL · CLICK THE CORE'][selected]} · SCROLL FOR NEXT WORK</span>
    {project.portfolioCount && <div className="project-portfolio-note"><strong>{project.portfolioCount}</strong><span>Other projects built</span></div>}
  </div>;
}
export function TimelineScreen({ memory, onMemory, query, onQuery }) {
  const [paused, setPaused] = useState(false);
  return <div className="timeline-content cloud-gallery-ui">
    <div className="timeline-toolbar"><label><span className="accessible-title">Search sample photographs</span><input type="search" value={query} onChange={e => onQuery(e.target.value)} placeholder={timelinePrompt} /><span className="timeline-search-title" aria-hidden="true"><span><TitleLetters text={timelinePrompt} /></span></span></label>{query && <button onClick={() => onQuery('')}>CLEAR</button>}</div>
    <div className="memory-index" aria-label="Timeline depth">{[['Start', 0], ['Middle', Math.floor((TIMELINE_STOPS - 1) / 2)], ['End', TIMELINE_STOPS - 1]].map(([label, index]) => <button key={label} className={memory === index ? 'active' : ''} aria-current={memory === index ? 'step' : undefined} onClick={() => onMemory(index)}>{label}</button>)}</div>
    <button type="button" className="timeline-autoplay" aria-label="Pause Loved autoplay" aria-pressed={paused} onClick={() => setPaused(value => !value)}>
      <Icon name={paused ? 'play' : 'pause'} size={19} />
    </button>
    <span className="timeline-interaction"><span className="desktop-hint">DRAG · SCROLL · WASD</span><span className="touch-hint">SWIPE TO TRAVEL · TAP TO EXPLORE</span></span><span className="timeline-depth-status">{String(memory + 1).padStart(2, '0')} / {TIMELINE_STOPS}</span><span className="timeline-sample-note">Sample images · Click to open</span>
  </div>;
}
export function CredentialsScreen({ position, onSelectIndex }) {
  const list = useRef();
  useEffect(() => {
    const reveal = () => {
      const selected = list.current.querySelector('[aria-pressed="true"]');
      if (!selected) return;
      const frame = list.current.getBoundingClientRect(), button = selected.getBoundingClientRect();
      if (button.top < frame.top) list.current.scrollTop += button.top - frame.top;
      else if (button.bottom > frame.bottom) list.current.scrollTop += button.bottom - frame.bottom;
    };
    reveal(); const observer = new ResizeObserver(reveal); observer.observe(list.current);
    return () => observer.disconnect();
  }, [position]);
  return <div className="chapter-content credentials-content" data-view-scroll>
    <span className="chapter-eyebrow">05 / CERTIFICATIONS & RECOGNITION</span><ChapterTitle lines={['A record', 'of learning.']} emphasizeLast />
    <p className="chapter-intro">Professional certifications, academic recognition and the ideas that earned their place.</p>
    <div className="credential-art-slot" aria-hidden="true"/>
    <span className="credential-carousel-help" aria-live="polite">DRAG / SWIPE · {String(((Math.round(position) % credentialExhibits.length) + credentialExhibits.length) % credentialExhibits.length + 1).padStart(2, '0')} / {String(credentialExhibits.length).padStart(2, '0')}</span>
    <div ref={list} className="credential-preview-actions" data-view-scroll>{credentialExhibits.map((item, i) => <button key={item.title} aria-pressed={((Math.round(position) % credentialExhibits.length) + credentialExhibits.length) % credentialExhibits.length === i} onClick={() => onSelectIndex(i)}><span>{String(i + 1).padStart(2, '0')}</span><b>{item.title}</b><small>{item.year}</small></button>)}</div>
  </div>;
}
