import { useEffect,useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture,RoundedBox } from '@react-three/drei';
import { credentialExhibits } from './credential-art';
import { documentProjection } from './document-framing';
import { credentialOffset,credentialTransitionPose } from './credential-carousel';

import { MathUtils,Raycaster,Vector2 } from 'three';
import { useThree } from '@react-three/fiber';
import { CREDENTIAL_SCREEN,transitionOffset,viewOpacity,wheelStep } from './journey';
import { filterSceneHits,sceneUiSelector } from './scene-interaction';

function Certificate({ item,index,onSelect,carousel,progress,motion }) {
  const texture=useTexture(item.image),group=useRef(),frame=useRef(),image=useRef();
  const uniforms=useMemo(()=>({map:{value:texture},paper:{value:documentProjection(item.crop)},opacity:{value:1}}),[texture,item]);
  const width=4.45,height=width/item.aspect;
  useFrame(()=>{
    const offset=credentialOffset(index,carousel.current.value,credentialExhibits.length),pose=credentialTransitionPose(index,carousel.current,credentialExhibits.length,motion);
    group.current.visible=pose.visible;
    if(!pose.visible)return;
    group.current.position.set(pose.x,pose.y,pose.z);
    group.current.rotation.set(pose.rotationX,pose.rotationY,pose.rotationZ);group.current.scale.setScalar(pose.scale);
    // Draw each frame/photo as a pair; opacity must not switch depth modes at the end.
    group.current.renderOrder=100-Math.abs(offset)-offset*.001;
    const opacity=viewOpacity(transitionOffset(CREDENTIAL_SCREEN,progress.current,progress.transition))*viewOpacity(Math.max(0,(Math.abs(offset)-1.8)/.7))*pose.opacity;
    image.current.material.uniforms.opacity.value=opacity;image.current.material.opacity=opacity;frame.current.material.opacity=opacity;
  });
  return <group ref={group} name={`credential-exhibit-${index}`}>
    <RoundedBox ref={frame} args={[width+.14,height+.14,.12]} radius={.04}><meshStandardMaterial userData={{managedOpacity:true}} transparent depthWrite={false} depthTest={false} color="#d2a955" emissive="#6b3e1e" emissiveIntensity={.25} metalness={.65} roughness={.26} fog={false}/></RoundedBox>
    <mesh ref={image} renderOrder={1} position={[0,0,.071]} onClick={e=>{e.stopPropagation();if(!carousel.current.moved)onSelect(item);}}>
      <planeGeometry args={[width,height]}/><shaderMaterial userData={{managedOpacity:true}} transparent depthWrite={false} depthTest={false} uniforms={uniforms} toneMapped={false} vertexShader={`varying vec2 paperUv; void main(){paperUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`} fragmentShader={`uniform sampler2D map; uniform mat3 paper; uniform float opacity; varying vec2 paperUv; void main(){vec3 p=paper*vec3(paperUv.x,1.-paperUv.y,1.);vec2 uv=p.xy/p.z;gl_FragColor=vec4(texture2D(map,vec2(uv.x,1.-uv.y)).rgb,opacity);
#include <colorspace_fragment>
}`} />
    </mesh>
  </group>;
}

export default function CredentialCarousel({ position,onPosition,onSelect,progress,motion }) {
  const deck=useRef(),drag=useRef(null),carousel=useRef({value:position,target:position,from:position,to:position,elapsed:1,blend:1,moved:false});
  const {gl,camera}=useThree();
  useEffect(()=>{carousel.current.target=position;},[position]);
  useFrame((_,delta)=>{
    if(!deck.current.parent.parent.visible){drag.current=null;return;}
    const state=carousel.current;
    const dt=Math.min(delta,.05);
    if(drag.current?.axis==='x'){
      state.value=MathUtils.damp(state.value,state.target,18,dt);
      state.from=state.value;state.to=state.target;state.elapsed=0;state.blend=1;
      return;
    }
    if(state.target!==state.to){state.from=state.value;state.to=state.target;state.elapsed=0;}
    state.elapsed+=dt;
    // Direct navigation still has a short transition when ambient motion is reduced.
    state.blend=Math.min(1,state.elapsed/(motion?.85:.32));
    const ease=state.blend*state.blend*(3-2*state.blend);
    state.value=state.from+(state.to-state.from)*ease;
  });
  useEffect(()=>{
    const root=gl.domElement.closest('.workspace'),raycaster=new Raycaster(),pointer=new Vector2();
    const gesture={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
    const move=e=>{
      const start=drag.current;if(!start||e.pointerId!==start.id)return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if(!start.axis&&Math.max(Math.abs(dx),Math.abs(dy))>7)start.axis=Math.abs(dx)>Math.abs(dy)*1.2?'x':'y';
      if(start.axis)carousel.current.moved=true;
      if(start.axis!=='x')return;
      carousel.current.target=start.position-dx/Math.max(90,root.clientWidth*.17);
      if(e.cancelable)e.preventDefault();
    };
    const end=e=>{
      if(!drag.current||(e?.pointerId!==undefined&&e.pointerId!==drag.current.id))return;
      const state=carousel.current;state.target=Math.round(state.target);onPosition(state.target);
      drag.current=null;document.body.style.cursor='';
    };
    const wheel=e=>{
      if(!deck.current.parent.parent.visible||e.target.closest(sceneUiSelector))return;
      const rect=root.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);raycaster.setFromCamera(pointer,camera);
      if(!filterSceneHits(raycaster.intersectObject(deck.current,true),progress).length)return;
      e.preventDefault();e.stopImmediatePropagation();
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
      const direction=wheelStep(gesture,delta*(e.deltaMode===1?16:e.deltaMode===2?root.clientHeight:1),performance.now());
      if(direction){carousel.current.target=Math.round(carousel.current.target)+direction;onPosition(carousel.current.target);}
    };
    window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);window.addEventListener('blur',end);
    root.addEventListener('wheel',wheel,{capture:true,passive:false});
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window.removeEventListener('blur',end);root.removeEventListener('wheel',wheel,true);document.body.style.cursor='';};
  },[gl,camera,progress,onPosition]);
  return <group ref={deck} name="credential-carousel" onPointerDown={e=>{
    if(e.button!==0)return;e.stopPropagation();carousel.current.moved=false;
    drag.current={x:e.clientX,y:e.clientY,id:e.pointerId,position:carousel.current.target,axis:null};
  }} onPointerOver={()=>{document.body.style.cursor='grab';}} onPointerOut={()=>{if(!drag.current)document.body.style.cursor='';}}>
    {credentialExhibits.map((item,index)=><Certificate key={item.image} item={item} index={index} carousel={carousel} progress={progress} motion={motion} onSelect={onSelect}/>)}
  </group>;
}
