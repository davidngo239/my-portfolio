import { projects,professionalWork } from './personal-content';
import { credentialExhibits } from './credential-art';
import { useEffect,useRef,useState } from 'react';
import { TIMELINE_STOPS } from './journey';

export function ProjectScreen({ selected }) {
  const project=projects[selected],dialog=useRef(),[archive,setArchive]=useState(false);
  useEffect(()=>{if(archive)dialog.current?.showModal();},[archive]);
  useEffect(()=>{setArchive(false);},[selected]);
  return <div className="project-exhibition">
    <div className="project-story">
      <span className="chapter-eyebrow">SELECTED WORK / {String(selected+1).padStart(2,'0')}</span>
      <h2>{project.title}</h2>
      <span className="project-discipline">{project.type}</span>
      <div className="project-summary"><p><span className="mobile-full-copy">{project.description}</span><span className="mobile-short-copy">{project.mobileDescription}</span></p>
      {selected===0&&<dl className="space-t-journey">
        <div><dt>Inspiration</dt><dd>Editorial guides and a community for exploring ideas.</dd></div>
        <div><dt>Design</dt><dd>Discover interior firms and see their work.</dd></div>
        <div><dt>Furniture</dt><dd>Explore products for the rooms you’re planning.</dd></div>
      </dl>}
      <div className="project-destinations">{project.url?<a href={project.url} target="_blank" rel="noreferrer">Visit project</a>:<span>In development · link coming later</span>}{project.details&&<a href={project.details} target="_blank" rel="noreferrer">The case study</a>}{selected===0&&<button className="professional-work-button" onClick={()=>setArchive(true)}>More work</button>}</div></div>
    </div>
    {archive&&<dialog ref={dialog} className="background-dialog work-archive-dialog" aria-label="Professional work archive" onClose={()=>setArchive(false)} onCancel={()=>setArchive(false)}><button className="close" aria-label="Close work archive" onClick={()=>setArchive(false)} autoFocus>Close</button><span className="chapter-eyebrow">FROM MY CV / PROFESSIONAL WORK</span><h3>Projects & contributions.</h3><div className="work-archive-grid">{professionalWork.map(item=><article key={item.title}>{item.image&&<img src={item.image} alt={item.title} loading="lazy"/>}<h4>{item.title}</h4><p>{item.description}</p><a href={item.url} target="_blank" rel="noreferrer">View project</a></article>)}</div></dialog>}
    <span className="project-image-help">{['DRAG SIDEWAYS TO EXPLORE','MOVE TO ROTATE · CLICK THE EMBLEM','FOLLOW THE SIGNAL · CLICK THE CORE'][selected]} · SCROLL FOR NEXT WORK</span>
  </div>;
}
export function TimelineScreen({ memory,onMemory,query,onQuery }) {
  return <div className="timeline-content cloud-gallery-ui">
    <div className="timeline-toolbar"><label><span className="accessible-title">Search sample photographs</span><input type="search" value={query} onChange={e=>onQuery(e.target.value)} placeholder="a collection of moments"/></label>{query&&<button onClick={()=>onQuery('')}>CLEAR</button>}</div>
    <div className="memory-index" aria-label="Timeline depth">{[['Start',0],['Middle',Math.floor((TIMELINE_STOPS-1)/2)],['End',TIMELINE_STOPS-1]].map(([label,index])=><button key={label} className={memory===index?'active':''} aria-current={memory===index?'step':undefined} onClick={()=>onMemory(index)}>{label}</button>)}</div>
    <span className="timeline-interaction"><span className="desktop-hint">DRAG · SCROLL · WASD</span><span className="touch-hint">SWIPE TO TRAVEL · TAP TO EXPLORE</span></span><span className="timeline-depth-status">{String(memory+1).padStart(2,'0')} / {TIMELINE_STOPS}</span><span className="timeline-sample-note">Sample images · Click to open</span>
  </div>;
}
export function CredentialsScreen({ position,onSelectIndex }) {
  const list=useRef();
  useEffect(()=>{
    const reveal=()=>{
      const selected=list.current.querySelector('[aria-pressed="true"]');
      if(!selected)return;
      const frame=list.current.getBoundingClientRect(),button=selected.getBoundingClientRect();
      if(button.top<frame.top)list.current.scrollTop+=button.top-frame.top;
      else if(button.bottom>frame.bottom)list.current.scrollTop+=button.bottom-frame.bottom;
    };
    reveal();const observer=new ResizeObserver(reveal);observer.observe(list.current);
    return()=>observer.disconnect();
  },[position]);
  return <div className="chapter-content credentials-content" data-view-scroll>
    <span className="chapter-eyebrow">05 / CERTIFICATIONS & RECOGNITION</span><h2>A record<br/><em>of learning.</em></h2>
    <p className="chapter-intro">Professional certifications, academic recognition and the ideas that earned their place.</p>
    <span className="credential-carousel-help" aria-live="polite">DRAG / SWIPE · {String(((Math.round(position)%credentialExhibits.length)+credentialExhibits.length)%credentialExhibits.length+1).padStart(2,'0')} / {String(credentialExhibits.length).padStart(2,'0')}</span>
    <div ref={list} className="credential-preview-actions" data-view-scroll>{credentialExhibits.map((item,i)=><button key={item.title} aria-pressed={((Math.round(position)%credentialExhibits.length)+credentialExhibits.length)%credentialExhibits.length===i} onClick={()=>onSelectIndex(i)}><span>{String(i+1).padStart(2,'0')}</span><b>{item.title}</b><small>{item.year}</small></button>)}</div>
  </div>;
}
