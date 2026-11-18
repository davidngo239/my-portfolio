import { Component, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import fontData from './assets/studio-title.typeface.json';
import { createTitleWord } from './title-geometry';
import { entranceProgress } from './studio-motion';
import { publishTitleContacts,clearTitleContacts } from './title-contact';

const font=new FontLoader().parse(fontData);
function FallbackTitle(){return <div className="title-3d-fallback" data-mascot-title-fallback="">BEYOND<br/>THE ORDINARY</div>;}
class TitleBoundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onReady(true);}
  render(){return this.state.failed?<FallbackTitle/>:this.props.children;}
}
function TitleSculpture({ motion, ready, onReady }) {
  const root=useRef(),startedAt=useRef(null);
  const {viewport,invalidate,gl,camera}=useThree();
  const published=useRef(false);
  const words=useMemo(()=>[createTitleWord(font,'BEYOND',1),createTitleWord(font,'THE ORDINARY',1)],[]);
  const letters=useMemo(()=>words.flatMap((word,row)=>word.letters.map(letter=>({...letter,y:row===0?.68:-.68}))),[words]);
  const fit=Math.min(viewport.width*.94/Math.max(...words.map(word=>word.width)),viewport.height*.82/2.5);
  useEffect(()=>()=>letters.forEach(letter=>letter.geometry.dispose()),[letters]);
  useEffect(()=>{onReady(true);},[onReady]);
  useEffect(()=>{published.current=false;clearTitleContacts(gl.domElement);if(ready)invalidate();},[ready,motion,fit,viewport.width,viewport.height,invalidate,gl]);
  useEffect(()=>()=>clearTitleContacts(gl.domElement),[gl]);
  useFrame(()=>{
    if(!ready)return;
    const stagger=.03,letterDuration=.64;
    const duration=letterDuration+(letters.length-1)*stagger;
    const now=performance.now();
    startedAt.current??=now;
    if(!motion)startedAt.current=now-duration*1000;
    const elapsed=motion?(now-startedAt.current)/1000:duration;
    letters.forEach((letter,index)=>{
      const mesh=root.current.children[index];
      const progress=entranceProgress(elapsed,index*stagger,letterDuration);
      const remaining=1-progress;
      mesh.visible=progress>0;
      mesh.position.set(letter.x,letter.y-remaining*.34,-remaining*1.5);
      mesh.rotation.x=remaining*.48;
      mesh.scale.setScalar(progress);
    });
    root.current.visible=true;
    if(elapsed>=duration&&!published.current){root.current.updateWorldMatrix(true,true);camera.updateMatrixWorld();publishTitleContacts(gl.domElement,root.current.children,camera);published.current=true;}
    if(elapsed<duration)invalidate();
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
    <group ref={root} visible={false} scale={fit} rotation={[.03,-.03,0]} name="hero-title-sculpture">
      {letters.map((letter,i)=><mesh key={i} geometry={letter.geometry} position={[letter.x,letter.y,0]}>
        <meshPhysicalMaterial attach="material-0" color="#d5d9f4" metalness={.65} roughness={.19} clearcoat={1} iridescence={.45} iridescenceIOR={1.35} envMapIntensity={1.3}/>
        <meshStandardMaterial attach="material-1" color="#242c53" metalness={.85} roughness={.23} envMapIntensity={1.6}/>
      </mesh>)}
    </group>
  </>;
}
export default function HeroTitle3D({ motion, ready, onReady }) {
  return <div className="hero-3d-stage" data-mascot-title-stage="" aria-hidden="true">
    <TitleBoundary onReady={onReady}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[0,0,12],fov:35,near:.1,far:40}} gl={{alpha:true,antialias:true,powerPreference:'high-performance'}} fallback={<FallbackTitle/>}><TitleSculpture motion={motion} ready={ready} onReady={onReady}/></Canvas></TitleBoundary>
  </div>;
}
