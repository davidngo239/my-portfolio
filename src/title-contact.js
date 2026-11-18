import { Vector3 } from 'three';
const contacts=new WeakMap();
export function projectedLetter(mesh,camera,width,height){
  const positions=mesh.geometry.attributes.position,index=mesh.geometry.index,point=new Vector3();
  const vertices=Array.from({length:positions.count},(_,i)=>{
    point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).project(camera);
    return {x:(point.x+1)*width/2,y:(1-point.y)*height/2};
  });
  const triangles=[];
  for(let i=0;i<(index?.count??vertices.length);i+=3)triangles.push([0,1,2].map(offset=>vertices[index?index.getX(i+offset):i+offset]));
  return triangles;
}
export function publishTitleContacts(canvas,meshes,camera){
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const masks=meshes.filter(mesh=>mesh.visible).map((mesh,i)=>{
    const triangles=projectedLetter(mesh,camera,width,height),points=triangles.flat();
    const left=Math.floor(Math.min(...points.map(p=>p.x))),top=Math.floor(Math.min(...points.map(p=>p.y)));
    const right=Math.ceil(Math.max(...points.map(p=>p.x))),bottom=Math.ceil(Math.max(...points.map(p=>p.y)));
    const raster=document.createElement('canvas');raster.width=Math.max(1,right-left);raster.height=Math.max(1,bottom-top);
    const context=raster.getContext('2d',{willReadFrequently:true});if(!context)return null;
    context.fillStyle='#fff';
    for(const [a,b,c]of triangles){context.beginPath();context.moveTo(a.x-left,a.y-top);context.lineTo(b.x-left,b.y-top);context.lineTo(c.x-left,c.y-top);context.closePath();context.fill();}
    const pixels=context.getImageData(0,0,raster.width,raster.height).data;
    return {key:`letter-${i}`,width:raster.width,height:raster.height,left,top,alpha:Uint8Array.from({length:pixels.length/4},(_,j)=>pixels[j*4+3])};
  }).filter(Boolean);
  contacts.set(canvas,{width,height,masks});canvas.setAttribute('data-mascot-title','ready');
  canvas.dispatchEvent(new Event('mascotgeometrychange',{bubbles:true}));
}
export function titleContacts(canvas){
  const source=contacts.get(canvas);if(!source)return [];
  const rect=canvas.getBoundingClientRect(),sx=rect.width/source.width,sy=rect.height/source.height;
  return source.masks.map(mask=>({key:mask.key,kind:'text',paint:{...mask,left:rect.left+mask.left*sx,top:rect.top+mask.top*sy,sx,sy,clip:{left:Math.max(0,rect.left),right:Math.min(innerWidth,rect.right),top:Math.max(0,rect.top),bottom:Math.min(innerHeight,rect.bottom)}}}));
}
export function clearTitleContacts(canvas){contacts.delete(canvas);canvas.removeAttribute('data-mascot-title');canvas.dispatchEvent(new Event('mascotgeometrychange',{bubbles:true}));}
