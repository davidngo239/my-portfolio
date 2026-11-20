import { isCompactViewport } from './mobile-layout';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import { MathUtils, AdditiveBlending, Vector3, Color } from 'three';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import Sunlight from './Sunlight';
import ChapterScenes from './ChapterScenes';
import ContactAtmosphere from './ContactAtmosphere';
import { transitionOffset,CREDENTIAL_SCREEN,TIMELINE_START,viewOpacity } from './journey';

function Portal({ motion }) {
  const { size } = useThree();
  const orbit = useRef();
  const dust = useRef();
  const time = useRef(0);
  const positions = useMemo(() => new Float32Array(Array.from({ length: 450 }, (_, i) => {
    const seed = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return ((seed - Math.floor(seed)) - .5) * (i % 3 === 2 ? 8 : 18);
  })), []);
  useFrame((_, delta) => {
    if (!motion||!orbit.current.parent.parent.visible) return;
    time.current += Math.min(delta, .05);
    orbit.current.rotation.z = time.current * .08;
    orbit.current.rotation.y = Math.sin(time.current * .2) * .12;
    dust.current.rotation.y = time.current * .018;
  });
  return <>
    <group userData={{ mascotContact: false }} position={isCompactViewport(size.width,size.height) ? [0, 1, -1] : [-2.65, .3, -1]} scale={isCompactViewport(size.width,size.height) ? .7 : 1} rotation={[0, .15, -.1]}>
      <mesh><torusGeometry args={[2.8, .025, 12, 160]}/><meshBasicMaterial color={[1.5, .15, 3]}/></mesh>
      <mesh rotation={[0, 0, .3]}><torusGeometry args={[3.04, .008, 8, 160, 4.6]}/><meshBasicMaterial color="#635092"/></mesh>
      <group ref={orbit} name="studio-orbit">
        {[0, 1, 2].map(i => <mesh key={i} rotation={[i * .4, i * .3, i * 2.1]}>
          <torusGeometry args={[3.3 + i * .18, .012, 8, 128, Math.PI * 1.15]}/>
          <meshBasicMaterial color={i === 1 ? [0.15, 1.5, 2] : [1, .2, 2]}/>
        </mesh>)}
        {[0, 1, 2, 3, 4, 5].map(i => <mesh key={i} position={[Math.cos(i * 1.05) * 3.3, Math.sin(i * 1.05) * 3.3, .15]} rotation={[i, .5, i]}>
          <octahedronGeometry args={[i % 2 ? .085 : .12]}/><meshStandardMaterial color={i % 2 ? '#bca0ff' : '#7be9ff'} metalness={.85} roughness={.2}/>
        </mesh>)}
      </group>
    </group>
    <points ref={dust}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]}/></bufferGeometry>
      <pointsMaterial size={.018} color="#a5cbff" transparent opacity={.6} blending={AdditiveBlending} depthWrite={false}/>
    </points>
  </>;
}
function Camera({ motion, scroll }) {
  const { camera, pointer } = useThree();
  useFrame((_, delta) => {
    const factor = 1 - Math.exp(-Math.min(delta, .05) * 3);
    camera.position.x = MathUtils.lerp(camera.position.x, motion ? pointer.x * .25 : 0, factor);
    camera.position.y = MathUtils.lerp(camera.position.y, .4 + (motion ? pointer.y * .15 : 0), factor);
    camera.position.z = MathUtils.lerp(camera.position.z, 11.5 - Math.min(scroll.current,1) * .6, factor);
    camera.lookAt(0, 0, 0);
  });
  return null;
}
export default function Scene({ motion, onReady, scroll,galleryQuery,onPhotoSelect,selectedProject,onCredentialSelect,credentialPosition,onCredentialPosition }) {
  const stage = useRef(),floor=useRef(),vignette=useRef();
  const {scene}=useThree();
  const darkFog=useMemo(()=>new Color('#070710'),[]),lightFog=useMemo(()=>new Color('#d6e5e1'),[]);
  const target = useMemo(()=>new Vector3(),[]);
  useEffect(() => { onReady(true); }, [onReady]);
  useFrame((_,delta) => {
    const galleryWeight=Math.max(0,1-Math.abs(transitionOffset(TIMELINE_START,scroll.current,scroll.transition)));
    scene.fog.color.copy(darkFog).lerp(lightFog,galleryWeight);scene.fog.near=10+galleryWeight*12;scene.fog.far=25+galleryWeight*105;
    const projectWeight=viewOpacity(transitionOffset(2,scroll.current,scroll.transition));
    if(vignette.current)vignette.current.uniforms.get('darkness').value=.5*(1-Math.max(galleryWeight,projectWeight*.8));
    stage.current.visible=scroll.current<1;
    stage.current.scale.setScalar(1-Math.min(scroll.current,1)*.85);
    floor.current.visible=scroll.current<TIMELINE_START-.5||scroll.current>CREDENTIAL_SCREEN-.2;
    const blend=motion?1-Math.exp(-Math.min(delta,.05)*5):1;
    stage.current.rotation.y=MathUtils.lerp(stage.current.rotation.y,Math.min(scroll.current,1)*.8,blend);
    stage.current.position.lerp(target.set(-Math.min(scroll.current,1)*4,-Math.min(scroll.current,1)*2,-Math.min(scroll.current,1)*5),blend);
  });
  return <>
    <ContactAtmosphere progress={scroll} motion={motion}/>
    <Sunlight motion={motion} progress={scroll}/>
    <fog attach="fog" args={['#070710', 10, 25]}/>
    <ambientLight intensity={.5}/>
    <pointLight position={[-3, 2, 3]} intensity={35} color="#c076ff"/>
    <pointLight position={[3, 0, 2]} intensity={25} color="#63cfff"/>
    <group ref={stage} name="scroll-stage"><Portal motion={motion}/></group>
    <Grid ref={floor} position={[0, -3.4, 0]} args={[30, 30]} cellSize={.7} cellThickness={.5} cellColor="#20203a" sectionSize={3.5} sectionColor="#5b3e7d" sectionThickness={.8} fadeDistance={22} fadeStrength={1.5} infiniteGrid/>
    <Suspense fallback={null}><ChapterScenes progress={scroll} motion={motion} galleryQuery={galleryQuery} onPhotoSelect={onPhotoSelect} selectedProject={selectedProject} onCredentialSelect={onCredentialSelect} credentialPosition={credentialPosition} onCredentialPosition={onCredentialPosition}/></Suspense>
    <Camera motion={motion} scroll={scroll}/>
    <EffectComposer multisampling={2}><Bloom luminanceThreshold={1.15} intensity={.9} mipmapBlur/><Vignette ref={vignette} offset={.25} darkness={.5}/></EffectComposer>
  </>;
}
