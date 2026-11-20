import { Matrix4, Vector3 } from 'three';
const contacts=new WeakMap();
export function projectedLetter(mesh,camera,width,height,matrix=mesh.matrixWorld){
  const positions=mesh.geometry.attributes.position,index=mesh.geometry.index,point=new Vector3();
  const vertices=Array.from({length:positions.count},(_,i)=>{
    point.fromBufferAttribute(positions,i).applyMatrix4(matrix).project(camera);
    return {x:(point.x+1)*width/2,y:(1-point.y)*height/2,z:point.z};
  });
  const triangles=[];
  for(let i=0;i<(index?.count??vertices.length);i+=3){
    const triangle=[0,1,2].map(offset=>vertices[index?index.getX(i+offset):i+offset]);
    if(triangle.every(p=>p.z>=-1&&p.z<=1))triangles.push(triangle);
  }
  return triangles;
}
export function publishTitleContacts(canvas,meshes,camera,kind='text'){
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const instances=meshes.filter(mesh=>{
    if(!mesh.visible)return false;
    for(let object=mesh;object;object=object.parent){
      if(object.userData.mascotContact===false)return false;
    }
    return true;
  }).flatMap(mesh=>{
    if(!mesh.isInstancedMesh)return [{mesh,matrix:mesh.matrixWorld,key:mesh.uuid}];
    return Array.from({length:mesh.count},(_,i)=>{const matrix=new Matrix4();mesh.getMatrixAt(i,matrix);return {mesh,matrix:matrix.premultiply(mesh.matrixWorld),key:`${mesh.uuid}-${i}`};});
  });
  const masks=instances.map(({mesh,matrix,key})=>{
    const triangles=projectedLetter(mesh,camera,width,height,matrix);if(!triangles.length)return null;
    let left=width,top=height,right=0,bottom=0;
    for(const triangle of triangles)for(const p of triangle){left=Math.min(left,p.x);top=Math.min(top,p.y);right=Math.max(right,p.x);bottom=Math.max(bottom,p.y);}
    left=Math.max(0,Math.floor(left));top=Math.max(0,Math.floor(top));right=Math.min(width,Math.ceil(right));bottom=Math.min(height,Math.ceil(bottom));
    if(right<=left||bottom<=top)return null;
    const scale=kind==='text'?1:Math.min(1,256/Math.max(right-left,bottom-top));
    const raster=document.createElement('canvas');raster.width=Math.max(1,Math.ceil((right-left)*scale));raster.height=Math.max(1,Math.ceil((bottom-top)*scale));
    const context=raster.getContext('2d',{willReadFrequently:true});if(!context)return null;
    context.fillStyle='#fff';
    context.scale(scale,scale);
    for(const [a,b,c]of triangles){context.beginPath();context.moveTo(a.x-left,a.y-top);context.lineTo(b.x-left,b.y-top);context.lineTo(c.x-left,c.y-top);context.closePath();context.fill();}
    const pixels=context.getImageData(0,0,raster.width,raster.height).data;
    return {key,kind,width:raster.width,height:raster.height,left,top,sx:1/scale,sy:1/scale,alpha:Uint8Array.from({length:pixels.length/4},(_,j)=>pixels[j*4+3])};
  }).filter(Boolean);
  contacts.set(canvas,{width,height,masks});
  if(!canvas.hasAttribute('data-mascot-title'))canvas.setAttribute('data-mascot-title','ready');
  canvas.dispatchEvent(new Event('mascotgeometrychange',{bubbles:true}));
}
export function titleContacts(canvas){
  const source=contacts.get(canvas);if(!source)return [];
  const rect=canvas.getBoundingClientRect(),sx=rect.width/source.width,sy=rect.height/source.height;
  return source.masks.map(mask=>({key:mask.key,kind:mask.kind,paint:{...mask,left:rect.left+mask.left*sx,top:rect.top+mask.top*sy,sx:sx*mask.sx,sy:sy*mask.sy,clip:{left:Math.max(0,rect.left),right:Math.min(innerWidth,rect.right),top:Math.max(0,rect.top),bottom:Math.min(innerHeight,rect.bottom)}}}));
}
export function clearTitleContacts(canvas){contacts.delete(canvas);canvas.removeAttribute('data-mascot-title');canvas.dispatchEvent(new Event('mascotgeometrychange',{bubbles:true}));}
