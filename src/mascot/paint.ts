import { titleContacts } from '../title-contact.js';
export interface PaintMask { width:number; height:number; alpha:Uint8Array; left:number; top:number; sx:number; sy:number; clip:{left:number;right:number;top:number;bottom:number} }
interface Surface { left:number;right:number;top:number;bottom:number; paint?:PaintMask }
export function ink(mask:PaintMask,x:number,y:number) {
  const px=mask.left+(x+.5)*mask.sx,py=mask.top+(y+.5)*mask.sy;
  return x>=0&&y>=0&&x<mask.width&&y<mask.height&&px>=mask.clip.left&&px<=mask.clip.right&&py>=mask.clip.top&&py<=mask.clip.bottom&&mask.alpha[y*mask.width+x]>=48;
}
export function paintBounds(mask:PaintMask) {
  let left=mask.width,top=mask.height,right=-1,bottom=-1;
  for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++)if(ink(mask,x,y)){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return right<left?null:{left:mask.left+left*mask.sx,right:mask.left+(right+1)*mask.sx,top:mask.top+top*mask.sy,bottom:mask.top+(bottom+1)*mask.sy};
}
export function surfaceTop(surface:Surface,x:number,radius=8) {
  if(!surface.paint)return x>=surface.left&&x<=surface.right?surface.top:null;
  const mask=surface.paint,from=Math.max(0,Math.floor((x-radius-mask.left)/mask.sx)),to=Math.min(mask.width-1,Math.ceil((x+radius-mask.left)/mask.sx));
  for(let y=0;y<mask.height;y++)for(let col=from;col<=to;col++)if(ink(mask,col,y))return mask.top+y*mask.sy;
  return null;
}
export function surfaceSide(surface:Surface,y:number,side:number) {
  if(!surface.paint)return {x:side<0?surface.left:surface.right,y:Math.max(surface.top,Math.min(surface.bottom,y))};
  const mask=surface.paint,row=Math.floor((y-mask.top)/mask.sy),reach=Math.max(1,Math.ceil(3/mask.sy));
  for(let offset=0;offset<=reach;offset++)for(const line of offset?[row-offset,row+offset]:[row]){
    if(line<0||line>=mask.height)continue;
    for(let i=0;i<mask.width;i++){const col=side<0?i:mask.width-1-i;if(ink(mask,col,line))return {x:mask.left+(col+(side<0?0:1))*mask.sx,y:mask.top+(line+.5)*mask.sy};}
  }
  return null;
}
export function surfaceCrest(surface:Surface,preferredX:number) {
  if(!surface.paint)return {x:Math.max(surface.left+Math.min(8,(surface.right-surface.left)/2),Math.min(surface.right-8,preferredX)),y:surface.top};
  const mask=surface.paint;
  for(let row=0;row<mask.height;row++){
    let best:{x:number;y:number}|null=null;
    for(let col=0;col<mask.width;col++)if(ink(mask,col,row)){
      const point={x:mask.left+(col+.5)*mask.sx,y:mask.top+row*mask.sy};
      if(!best||Math.abs(point.x-preferredX)<Math.abs(best.x-preferredX))best=point;
    }
    if(best)return best;
  }
  return null;
}
function colorAlpha(value:string) {
  if(!value||value==='transparent')return 0;
  const alpha=value.match(/(?:,|\/)\s*([\d.]+)(%)?\s*\)$/);
  return value.startsWith('rgba')||value.includes('/')?Number(alpha?.[1]??0)/(alpha?.[2]?100:1):1;
}
function clipping(element:Element) {
  const clip={left:0,top:0,right:innerWidth,bottom:innerHeight};
  for(let parent=element.parentElement;parent;parent=parent.parentElement){
    const style=getComputedStyle(parent),rect=parent.getBoundingClientRect();
    if(/hidden|clip|auto|scroll/.test(style.overflowX)){clip.left=Math.max(clip.left,rect.left);clip.right=Math.min(clip.right,rect.right);}
    if(/hidden|clip|auto|scroll/.test(style.overflowY)){clip.top=Math.max(clip.top,rect.top);clip.bottom=Math.min(clip.bottom,rect.bottom);}
  }
  return clip;
}
interface Raster {width:number;height:number;alpha:Uint8Array}
export class PaintedGeometry {
  private words=new Map<string,{raster:Raster;advance:number;ascent:number;overhang:number}>();
  private images=new WeakMap<HTMLImageElement,{src:string;raster:Raster}>();
  private context:CanvasRenderingContext2D | null;
  constructor(){this.context=document.createElement('canvas').getContext('2d',{willReadFrequently:true});}
  clearFonts(){this.words.clear();}
  private raster(width:number,height:number,draw:(context:CanvasRenderingContext2D)=>void):Raster|null {
    const context=this.context;if(!context)return null;
    context.canvas.width=Math.max(1,Math.ceil(width));context.canvas.height=Math.max(1,Math.ceil(height));
    try{draw(context);const data=context.getImageData(0,0,context.canvas.width,context.canvas.height).data;return {width:context.canvas.width,height:context.canvas.height,alpha:Uint8Array.from({length:data.length/4},(_,i)=>data[i*4+3])};}catch{return null;}
  }
  masks(element:Element,visible:(element:Element)=>boolean) {
    if(element.tagName==='CANVAS'&&element.hasAttribute('data-mascot-title'))return titleContacts(element);
    const masks:{key:string;kind:'text'|'image'|'object';paint:PaintMask}[]=[],clip=clipping(element);
    const rect=element.getBoundingClientRect(),style=getComputedStyle(element);
    if(rect.right<0||rect.left>innerWidth||rect.bottom<0||rect.top>innerHeight)return masks;
    if(element instanceof HTMLImageElement){
      if(!element.complete||!element.naturalWidth||!this.context)return masks;
      let cached=this.images.get(element);
      if(cached?.src!==element.currentSrc){
        const scale=Math.min(1,256/element.naturalWidth),raster=this.raster(element.naturalWidth*scale,element.naturalHeight*scale,c=>c.drawImage(element,0,0,c.canvas.width,c.canvas.height));
        if(!raster)return masks;cached={src:element.currentSrc,raster};this.images.set(element,cached);
      }
      const {raster}=cached,fit=style.objectFit;
      const scale=fit==='contain'?Math.min(rect.width/element.naturalWidth,rect.height/element.naturalHeight):fit==='cover'?Math.max(rect.width/element.naturalWidth,rect.height/element.naturalHeight):null;
      const width=scale===null?rect.width:element.naturalWidth*scale,height=scale===null?rect.height:element.naturalHeight*scale;
      const position=style.objectPosition.split(' ').map(v=>parseFloat(v)/100);
      const paint={...raster,left:rect.left+(rect.width-width)*(position[0]||0),top:rect.top+(rect.height-height)*(position[1]||0),sx:width/raster.width,sy:height/raster.height,clip:{left:Math.max(clip.left,rect.left),right:Math.min(clip.right,rect.right),top:Math.max(clip.top,rect.top),bottom:Math.min(clip.bottom,rect.bottom)}};
      if(style.maskImage&&style.maskImage!=='none'){
        const stops=[...style.maskImage.matchAll(/([\d.]+)%/g)].map(stop=>Number(stop[1])/100);
        if(!style.maskImage.startsWith('linear-gradient')||stops.length!==2)return masks;
        paint.alpha=raster.alpha.slice();
        for(let y=0;y<raster.height;y++){const position=(paint.top+(y+.5)*paint.sy-rect.top)/rect.height,fade=Math.max(0,Math.min(1,(stops[1]-position)/(stops[1]-stops[0])));for(let x=0;x<raster.width;x++)paint.alpha[y*raster.width+x]*=fade;}
      }
      masks.push({key:'image',kind:'image',paint});
      return masks;
    }
    // A transparent layout box has no physical surface, even when explicitly selected.
    const fill=colorAlpha(style.backgroundColor)>=.15;
    const borders=[style.borderTopWidth,style.borderRightWidth,style.borderBottomWidth,style.borderLeftWidth].map((v,i)=>colorAlpha([style.borderTopColor,style.borderRightColor,style.borderBottomColor,style.borderLeftColor][i])>=.15?parseFloat(v)||0:0);
    if(fill||borders.some(Boolean)){
      const step=Math.max(1,Math.max(rect.width,rect.height)/768),width=Math.ceil(rect.width/step),height=Math.ceil(rect.height/step),alpha=new Uint8Array(width*height),radius=Math.min(Math.min(rect.width,rect.height)/2,parseFloat(style.borderTopLeftRadius)||0);
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const px=(x+.5)*step,py=(y+.5)*step,cx=Math.max(radius,Math.min(rect.width-radius,px)),cy=Math.max(radius,Math.min(rect.height-radius,py));
        const inside=Math.hypot(px-cx,py-cy)<=radius||radius===0;
        if(inside&&(fill||py<borders[0]||rect.width-px<borders[1]||rect.height-py<borders[2]||px<borders[3]))alpha[y*width+x]=255;
      }
      masks.push({key:'object',kind:'object',paint:{width,height,alpha,left:rect.left,top:rect.top,sx:step,sy:step,clip}});
    }
    if(!this.context)return masks;
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);let node:Node|null,index=0;
    while((node=walker.nextNode())){
      const parent=node.parentElement;if(!parent||!visible(parent))continue;
      const textStyle=getComputedStyle(parent);
      if(colorAlpha(textStyle.color)<.15&&!textStyle.backgroundClip.includes('text'))continue;
      for(const word of (node.textContent||'').matchAll(/\S+/gu)){
        const range=document.createRange();range.setStart(node,word.index!);range.setEnd(node,word.index!+word[0].length);
        const boxes=[...range.getClientRects()];if(boxes.length!==1)continue;
        const box=boxes[0];if(!box.width||!box.height)continue;
        const font=`${textStyle.fontStyle} ${textStyle.fontWeight} ${textStyle.fontSize} ${textStyle.fontFamily}`;
        const text=textStyle.textTransform==='uppercase'?word[0].toUpperCase():textStyle.textTransform==='lowercase'?word[0].toLowerCase():word[0];
        const key=`${font}|${textStyle.letterSpacing}|${text}`;
        let cached=this.words.get(key);
        if(!cached){
          const context=this.context;context.font=font;context.letterSpacing=textStyle.letterSpacing==='normal'?'0px':textStyle.letterSpacing;
          const metrics=context.measureText(text),ascent=metrics.fontBoundingBoxAscent||parseFloat(textStyle.fontSize)*.8,descent=metrics.fontBoundingBoxDescent||parseFloat(textStyle.fontSize)*.2,overhang=Math.max(0,metrics.actualBoundingBoxLeft);
          const raster=this.raster(metrics.width+overhang+4,ascent+descent+4,c=>{c.font=font;c.letterSpacing=textStyle.letterSpacing==='normal'?'0px':textStyle.letterSpacing;c.fillStyle='#fff';c.fillText(text,2+overhang,2+ascent);});
          if(!raster)continue;cached={raster,advance:metrics.width,ascent,overhang};if(this.words.size>256)this.words.clear();this.words.set(key,cached);
        }
        const sx=box.width/Math.max(1,cached.advance),sy=box.height/Math.max(1,cached.raster.height-4);
        masks.push({key:`text-${index++}`,kind:'text',paint:{...cached.raster,left:box.left-(2+cached.overhang)*sx,top:box.top-2*sy,sx,sy,clip}});
      }
    }
    return masks;
  }
}
