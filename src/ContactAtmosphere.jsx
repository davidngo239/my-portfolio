import { useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { AdditiveBlending } from 'three';
import { CONTACT_SCREEN,transitionOffset,viewOpacity } from './journey';

export default function ContactAtmosphere({ progress,motion }) {
  const root=useRef(),time=useRef(0),{viewport}=useThree();
  useFrame(({pointer},delta)=>{
    if(motion)time.current+=Math.min(delta,.05);
    const alpha=viewOpacity(transitionOffset(CONTACT_SCREEN,progress.current,progress.transition));
    root.current.visible=alpha>.001;
    if(!root.current.visible)return;
    root.current.rotation.set(.35+(motion?pointer.y*.08:0),-.3+(motion?time.current*.025:0),-.25);
    root.current.traverse(o=>{if(o.material)o.material.opacity=alpha*(o.userData.node?.5:.12);});
  });
  return <group ref={root} position={[-viewport.width*.22,-.3,-4]} name="connect-orbits">
    {[0,1,2].map(i=><group key={i} rotation={[i*.7,i*.45,i*.2]}>
      <mesh><torusGeometry args={[2.7+i*.28,.008,6,128]}/><meshBasicMaterial color={i===1?'#e9b979':'#79d9d1'} transparent depthWrite={false} fog={false} blending={AdditiveBlending}/></mesh>
      <mesh position={[2.7+i*.28,0,0]} userData={{node:true}}><sphereGeometry args={[.055,12,8]}/><meshBasicMaterial color="#bdf1df" transparent depthWrite={false} fog={false}/></mesh>
    </group>)}
  </group>;
}
