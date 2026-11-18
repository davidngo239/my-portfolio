const key='bii-mascot-position-v1';
interface Storage {getItem(key:string):string|null;setItem(key:string,value:string):void}
export function savePosition(storage:Storage,pet:{x:number;y:number;facing:number},width:number,height:number,now=Date.now()) {
  if(!Number.isFinite(pet.x)||!Number.isFinite(pet.y)||width<=0||height<=0)return;
  try{storage.setItem(key,JSON.stringify({x:pet.x/width,y:pet.y/height,facing:pet.facing,at:now}));}catch{/* Optional session storage. */}
}
export function restorePosition(storage:Storage,width:number,height:number,now=Date.now()) {
  try{
    const value=JSON.parse(storage.getItem(key)||'null');
    if(!value||!Number.isFinite(value.x)||!Number.isFinite(value.y)||value.x<0||value.x>1||value.y<0||value.y>1||!Number.isFinite(value.at)||now-value.at>1800000)return null;
    return {x:Math.max(24,Math.min(width-24,value.x*width)),y:Math.max(64,Math.min(height-4,value.y*height)),facing:value.facing===-1?-1:1};
  }catch{return null;}
}
