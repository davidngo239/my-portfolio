import { mascotConfig } from './config.ts';
import { PaintedGeometry, paintBounds, surfaceTop, type PaintMask } from './paint.ts';
export interface Platform { id: string; left: number; right: number; top: number; bottom: number; element?: Element; kind?:'text'|'image'|'object'; paint?:PaintMask }
export interface Connection { target: Platform; kind: 'jump' | 'climb' | 'descend' | 'walk' }
export function navigationGraph(platforms: Platform[]) {
  const graph = new Map<string, Connection[]>();
  const handReach = mascotConfig.movement.jumpSpeed ** 2 / (2 * mascotConfig.movement.gravity) + 32;
  for (const from of platforms) graph.set(from.id, platforms.filter(to => to !== from).flatMap<Connection>(to => {
    const gap = Math.max(0, from.left - to.right, to.left - from.right);
    const rise = from.top - to.top;
    if(from.paint&&to.paint&&gap<=12&&Math.abs(rise)<=12)return [{target:to,kind:'walk' as const}];
    // Hands can catch the lower edge before the feet can reach the top.
    if (gap <= 170 && rise >= 16 && from.top - to.bottom <= handReach) return [{ target: to, kind: 'climb' as const }];
    const edgeGap = Math.min(Math.abs(to.left - from.left), Math.abs(to.right - from.right));
    if (!from.paint && rise < -60 && to.top <= from.bottom && to.left >= from.left && to.right <= from.right && edgeGap <= 170) return [{ target: to, kind: 'descend' as const }];
    if (gap <= 170 && rise <= 145 && (gap > 12 || Math.abs(rise) >= 16)) return [{ target: to, kind: 'jump' as const }];
    return [];
  }));
  return graph;
}
export function landing(platforms: Platform[], x: number, oldY: number, newY: number) {
  return platforms.flatMap(platform=>{const top=surfaceTop(platform,x);return top!==null&&oldY<=top+1&&newY>=top?[{...platform,top}]:[];}).sort((a,b)=>a.top-b.top)[0];
}
export function visibleElement(element: Element, config = mascotConfig.platforms) {
  const title=element.closest('[data-mascot-title-stage]');
  if (element.closest(config.excludedSelectors.filter(selector=>!(title&&selector==='[aria-hidden="true"]')).join(','))) return false;
  for (let node: Element | null = element; node; node = node.parentElement) {
    if(title&&node!==title&&node.getAttribute('aria-hidden')==='true')return false;
    const style = getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < .15) return false;
  }
  return true;
}
export class DOMPlatforms {
  platforms: Platform[] = [];
  graph = new Map<string, Connection[]>();
  dirty = true;
  private ids = new WeakMap<Element, number>();
  private nextId = 0;
  private resize: ResizeObserver;
  private mutation: MutationObserver;
  private candidates: Element[] = [];
  private refresh = true;
  private root: HTMLElement;
  private config: typeof mascotConfig.platforms;
  private painter: PaintedGeometry;
  private fontReady = () => {this.painter.clearFonts();this.mark();};
  private mark = () => { this.dirty = true; };
  constructor(root: HTMLElement, config = mascotConfig.platforms) {
    this.root = root; this.config = config;
    this.painter = new PaintedGeometry();
    this.resize = new ResizeObserver(this.mark);
    this.mutation = new MutationObserver(records => {
      if (records.every(r => (r.target instanceof Element ? r.target : r.target.parentElement)?.closest('[data-mascot-root]'))) return;
      this.refresh ||= records.some(r => r.type === 'childList'||r.attributeName==='data-mascot-title');
      this.mark();
    });
    this.mutation.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden', 'inert', 'open','data-mascot-title'] });
    root.addEventListener('mascotgeometrychange',this.mark,true);
    window.addEventListener('resize', this.mark);
    root.addEventListener('scroll', this.mark, true);
    root.addEventListener('transitionend', this.mark, true);
    root.addEventListener('animationend', this.mark, true);
    document.fonts?.ready.then(this.fontReady);
    root.addEventListener('load',this.mark,true);
  }
  scan(width: number, height: number) {
    if (this.refresh) {
      this.resize.disconnect();
      this.resize.observe(this.root);
      this.candidates = [...this.root.querySelectorAll(this.config.allowedSelectors.join(','))].slice(0, 240);
      this.candidates.forEach(element => this.resize.observe(element));
      this.refresh = false;
    }
    const platforms: Platform[] = [{ id: 'floor', left: 0, right: width, top: height - 4, bottom: height }],seen=new Set<string>();
    for (const element of this.candidates) {
      if (!visibleElement(element, this.config)) continue;
      if (!this.ids.has(element)) this.ids.set(element, ++this.nextId);
      const base = String(this.ids.get(element));
      for(const {key,kind,paint} of this.painter.masks(element,e=>visibleElement(e,this.config))){
        if(kind==='text'?!this.config.enableTextClimbing:!this.config.enableElementClimbing)continue;
        paint.clip.top=Math.max(64,paint.clip.top);
        const bounds=paintBounds(paint);if(!bounds||bounds.right-bounds.left<3||bounds.top>height-6)continue;
        const stamp=`${kind}:${Math.round(bounds.left)}:${Math.round(bounds.top)}:${Math.round(bounds.right)}:${Math.round(bounds.bottom)}`;
        if(seen.has(stamp))continue;seen.add(stamp);
        platforms.push({id:`${base}:${key}`, ...bounds,paint,kind,element});
      }
    }
    this.platforms = platforms.slice(0, 180);
    this.graph = navigationGraph(this.platforms);
    this.dirty = false;
    return this.platforms;
  }
  destroy() {
    this.resize.disconnect(); this.mutation.disconnect();
    window.removeEventListener('resize', this.mark);
    this.root.removeEventListener('scroll', this.mark, true);
    this.root.removeEventListener('transitionend', this.mark, true);
    this.root.removeEventListener('animationend', this.mark, true);
    this.root.removeEventListener('load',this.mark,true);
    this.root.removeEventListener('mascotgeometrychange',this.mark,true);
  }
}
