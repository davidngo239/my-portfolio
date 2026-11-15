import { useEffect,useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { MathUtils,Raycaster,Vector2 } from 'three';
import { Text } from '@react-three/drei';
import { Photograph } from './WorkImage';
import { filterSceneHits,sceneUiSelector } from './scene-interaction';
import { WORK_PHOTO_COUNT,workOrbitPose } from './work-orbit';

export default function SpaceGallery({ images,motion,onSelect }) {
  const cards=useRef([]),root=useRef(),offset=useRef(0),target=useRef(0),drag=useRef(null),moved=useRef(false);
  const {gl,camera}=useThree();
  useEffect(()=>{
    const workspace=gl.domElement.closest('.workspace'),raycaster=new Raycaster(),pointer=new Vector2();
    const move=e=>{
      const start=drag.current;if(!start||e.pointerId!==start.id)return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if(!start.axis&&Math.max(Math.abs(dx),Math.abs(dy))>7)start.axis=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
      if(start.axis)moved.current=true;
      if(start.axis!=='x')return;
      target.current=start.turn+dx/Math.max(70,workspace.clientWidth*.18);
      if(e.cancelable)e.preventDefault();
    };
    const end=e=>{if(!drag.current||(e?.pointerId!==undefined&&e.pointerId!==drag.current.id))return;drag.current=null;document.body.style.cursor='';};
    const wheel=e=>{
      if(e.ctrlKey||!root.current.parent.parent.visible||e.target.closest(sceneUiSelector))return;
      const rect=workspace.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);raycaster.setFromCamera(pointer,camera);
      if(!filterSceneHits(raycaster.intersectObject(root.current,true),{current:2}).length)return;
      e.preventDefault();e.stopImmediatePropagation();
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      target.current+=delta*(e.deltaMode===1?16:e.deltaMode===2?rect.height:1)*.0035;
    };
    const key=e=>{
      if(!root.current.parent.parent.visible||e.target.closest('button,a,input,textarea,select,dialog'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();target.current+=(e.key==='ArrowLeft'?-1:1)*Math.PI*2/WORK_PHOTO_COUNT;}
    };
    window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);window.addEventListener('blur',end);window.addEventListener('keydown',key);
    workspace.addEventListener('wheel',wheel,{capture:true,passive:false});
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window.removeEventListener('blur',end);window.removeEventListener('keydown',key);workspace.removeEventListener('wheel',wheel,true);document.body.style.cursor='';};
  },[gl,camera]);
  useFrame(({pointer},delta)=>{
    if(!root.current.parent.parent.visible){drag.current=null;return;}
    offset.current=MathUtils.damp(offset.current,target.current,motion?7:16,Math.min(delta,.05));
    root.current.userData.turn=offset.current;
    root.current.rotation.y=motion?pointer.x*.045:0;
    cards.current.forEach((card,i)=>{
      const p=workOrbitPose(i,offset.current);
      card.position.set(p.x,p.y,p.z);card.rotation.set(0,p.rotationY,p.rotationZ);
    });
  });
  const select=item=>{if(!moved.current)onSelect(item);};
  return <group ref={root} scale={.86} name="space-gallery" onPointerDown={e=>{
    if(e.button!==0)return;e.stopPropagation();moved.current=false;
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,turn:target.current,axis:null};
  }}>
    {Array.from({length:WORK_PHOTO_COUNT},(_,i)=><group key={i} ref={g=>{cards.current[i]=g;}} name={`space-gallery-panel-${i}`}>
      <Photograph texture={images[[3,1,0,2,4][i%5]]} width={2.75} height={3.9} position={[0,0,0]} bend={.5} name={`space-photo-${i}`} onSelect={select}/>
      <Text font="/fonts/space-grotesk-semibold.ttf" position={[0,-2.18,.05]} fontSize={.11} color="#dabaa1" anchorX="center">{['DETAILS','LIVING','SPACE T','BEDROOM','THE PLATFORM'][i%5]}</Text>
    </group>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.5,-1]}><circleGeometry args={[5.2,64]}/><meshBasicMaterial color="#1d2630" transparent opacity={.5} fog={false}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.49,-1]}><ringGeometry args={[4.5,4.52,96]}/><meshBasicMaterial color="#d4aa7d" transparent opacity={.45} fog={false}/></mesh>
  </group>;
}
