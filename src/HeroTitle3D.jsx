import { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { MathUtils } from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import fontData from './assets/studio-title.typeface.json';
import { createTitleWord } from './title-geometry';
import { entranceProgress } from './studio-motion';

const font=new FontLoader().parse(fontData);
function FallbackTitle(){return <div className="title-3d-fallback">BEYOND<br/>THE ORDINARY</div>;}
class TitleBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){return this.state.failed?<FallbackTitle/>:this.props.children;}
}
function TitleSculpture({ motion }) {
  const root=useRef(),meshes=useRef([]),time=useRef(0);
  const {viewport}=useThree();
  const words=useMemo(()=>[createTitleWord(font,'BEYOND',1),createTitleWord(font,'THE ORDINARY',1)],[]);
  const letters=useMemo(()=>words.flatMap((word,row)=>word.letters.map(letter=>({...letter,y:row===0?.68:-.68}))),[words]);
  const fit=Math.min(viewport.width*.94/Math.max(...words.map(word=>word.width)),viewport.height*.82/2.5);
  useEffect(()=>()=>letters.forEach(letter=>letter.geometry.dispose()),[letters]);
  useFrame(({pointer},delta)=>{
    const dt=Math.min(delta,.05);
    time.current=motion?time.current+dt:3;
    const blend=motion?1-Math.exp(-dt*5):1;
    root.current.rotation.y=MathUtils.lerp(root.current.rotation.y,motion?pointer.x*.1-.03:-.03,blend);
    root.current.rotation.x=MathUtils.lerp(root.current.rotation.x,motion?-pointer.y*.1:.03,blend);
    letters.forEach((letter,i)=>{
      const mesh=meshes.current[i];
      const progress=motion?entranceProgress(time.current,i*.025,1.4):1;
      const remaining=1-progress;
      mesh.position.set(letter.x,letter.y-remaining*.25,remaining*-1.1);
      mesh.rotation.set(remaining*.07,0,0);
    });
    root.current.visible=true;
  });
  return <>
    <ambientLight intensity={.8}/>
    <directionalLight position={[0,4,8]} intensity={3.5} color="#f5f4ff"/>
    <pointLight position={[-5,1,4]} intensity={55} color="#68dfff"/>
    <pointLight position={[5,-1,3]} intensity={45} color="#ad7bff"/>
    <Environment resolution={128} frames={1}>
      <Lightformer position={[-3,3,4]} rotation={[0,.6,0]} scale={[4,6,1]} intensity={4} color="#d8f5ff"/>
      <Lightformer position={[4,1,3]} rotation={[0,-.7,0]} scale={[2,7,1]} intensity={3} color="#a987ff"/>
      <Lightformer position={[0,5,-2]} rotation={[Math.PI/2,0,0]} scale={[8,3,1]} intensity={2}/>
    </Environment>
    <group ref={root} visible={false} scale={fit} name="hero-title-sculpture">
      {letters.map((letter,i)=><mesh key={i} ref={mesh=>{meshes.current[i]=mesh;}} geometry={letter.geometry} position={[letter.x,letter.y,0]}>
        <meshPhysicalMaterial attach="material-0" color="#d5d9f4" metalness={.65} roughness={.19} clearcoat={1} iridescence={.45} iridescenceIOR={1.35} envMapIntensity={1.3}/>
        <meshStandardMaterial attach="material-1" color="#242c53" metalness={.85} roughness={.23} envMapIntensity={1.6}/>
      </mesh>)}
    </group>
  </>;
}
export default function HeroTitle3D({ motion, active }) {
  return <div className="hero-3d-stage" aria-hidden="true">
    {active&&<TitleBoundary><Canvas dpr={[1,1.5]} camera={{position:[0,0,12],fov:35,near:.1,far:40}} gl={{alpha:true,antialias:true,powerPreference:'high-performance'}} fallback={<FallbackTitle/>}><TitleSculpture motion={motion}/></Canvas></TitleBoundary>}
  </div>;
}
