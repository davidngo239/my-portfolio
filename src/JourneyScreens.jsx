import { projects,credentials } from './personal-content';
import { credentialExhibits } from './credential-art';
import { TIMELINE_STOPS } from './journey';

export function ProjectScreen({ selected }) {
  const project=projects[selected];
  return <div className="project-exhibition">
    <div className="project-story">
      <span className="chapter-eyebrow">SELECTED WORK / {String(selected+1).padStart(2,'0')}</span>
      <h2>{project.title}</h2>
      <span className="project-discipline">{project.type}</span>
      <p>{project.description}</p>
      <div className="project-destinations">{project.url?<a href={project.url} target="_blank" rel="noreferrer">Visit project</a>:<span>In development · link coming later</span>}{project.details&&<a href={project.details} target="_blank" rel="noreferrer">The case study</a>}</div>
    </div>
    <span className="project-image-help">{['DRAG THE GALLERY · CLICK TO EXPLORE','MOVE TO ROTATE · CLICK THE EMBLEM','FOLLOW THE SIGNAL · CLICK THE CORE'][selected]} · SCROLL FOR NEXT WORK</span>
  </div>;
}
export function TimelineScreen({ memory,onMemory,query,onQuery }) {
  return <div className="timeline-content cloud-gallery-ui">
    <div className="timeline-toolbar"><label><span className="accessible-title">Search sample photographs</span><input type="search" value={query} onChange={e=>onQuery(e.target.value)} placeholder="a collection of moments"/></label>{query&&<button onClick={()=>onQuery('')}>CLEAR</button>}</div>
    <div className="memory-index" aria-label="Timeline depth">{[['Start',0],['Middle',Math.floor((TIMELINE_STOPS-1)/2)],['End',TIMELINE_STOPS-1]].map(([label,index])=><button key={label} className={memory===index?'active':''} aria-current={memory===index?'step':undefined} onClick={()=>onMemory(index)}>{label}</button>)}</div>
    <span className="timeline-interaction">DRAG · SCROLL · WASD</span><span className="timeline-depth-status">{String(memory+1).padStart(2,'0')} / {TIMELINE_STOPS}</span><span className="timeline-sample-note">Sample images · Click to open</span>
  </div>;
}
export function CredentialsScreen({ onSelect }) {
  return <div className="chapter-content credentials-content" data-view-scroll>
    <span className="chapter-eyebrow">05 / CERTIFICATES & EDUCATION</span><h2>A record<br/><em>of learning.</em></h2>
    <p className="chapter-intro">A personal collection of qualifications, certificates and milestones.</p>
    <div className="credential-preview-actions">{credentialExhibits.map((item,i)=><button key={item.title} onClick={()=>onSelect(item)}><span>{String(i+1).padStart(2,'0')}</span>{item.sample?['Learning','Craft','Possibility'][i]:item.title}<small>Open preview</small></button>)}</div>
    {credentials.length?credentials.map(item=><article key={item.title}><h3>{item.title}</h3><p>{item.issuer} · {item.year}</p>{item.url&&<a href={item.url} target="_blank" rel="noreferrer">View credential</a>}</article>):<div className="credential-empty"><span>COLLECTION IN PREPARATION</span><h3>The collection is taking shape.</h3><p>Original documents, issuers and dates will be added to this collection.</p><span className="pending-label">No credentials published yet</span></div>}
  </div>;
}
