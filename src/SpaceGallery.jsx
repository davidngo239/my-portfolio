import { useEffect,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Photograph } from './WorkImage';

export default function SpaceGallery({ images,motion,onSelect }) {
  const cards=useRef([]),root=useRef(),offset=useRef(0),target=useRef(0),drag=useRef(null),moved=useRef(false);
  useEffect(()=>{
    const move=e=>{
      if(drag.current===null)return;
      const dx=e.clientX-drag.current;if(Math.abs(dx)>2)moved.current=true;
      target.current=Math.max(-.7,Math.min(.7,target.current+dx*.003));drag.current=e.clientX;
    };
    const end=()=>{drag.current=null;};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);};
  },[]);
  useFrame(({pointer},delta)=>{
    if(!root.current.parent.parent.visible)return;
    offset.current+=(target.current-offset.current)*(motion?1-Math.exp(-Math.min(delta,.05)*7):1);
    root.current.rotation.y=motion?pointer.x*.045:0;
    cards.current.forEach((card,i)=>{
      const angle=(i-2)*.56+offset.current;
      card.position.set(Math.sin(angle)*6.2,Math.cos(angle)*.3-.05,(Math.cos(angle)-1)*4.5);
      card.rotation.y=angle*.55;
      card.rotation.z=-Math.sin(angle)*.04;
    });
  });
  const select=item=>{if(!moved.current)onSelect(item);};
  return <group ref={root} scale={.86} name="space-gallery"
    onPointerDown={e=>{drag.current=e.clientX;moved.current=false;}}>
    {[images[3],images[1],images[0],images[2],images[4]].map((texture,i)=><group key={i} ref={g=>{cards.current[i]=g;}} name={`space-gallery-panel-${i}`}>
      <Photograph texture={texture} width={2.75} height={3.9} position={[0,0,0]} bend={.5} name={`space-photo-${i}`} onSelect={select}/>
      <Text font="/fonts/space-grotesk-semibold.ttf" position={[0,-2.18,.05]} fontSize={.11} color="#dabaa1" anchorX="center">{['DETAILS','LIVING','SPACE T','BEDROOM','THE PLATFORM'][i]}</Text>
    </group>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.5,-1]}><circleGeometry args={[5.2,64]}/><meshBasicMaterial color="#1d2630" transparent opacity={.5} fog={false}/></mesh>
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.49,-1]}><ringGeometry args={[4.5,4.52,96]}/><meshBasicMaterial color="#d4aa7d" transparent opacity={.45} fog={false}/></mesh>
  </group>;
}
