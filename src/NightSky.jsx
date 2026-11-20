import { useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending } from 'three';

const nebula=`varying vec2 vUv;uniform float alpha;
void main(){vec2 p=vUv-.5;float band=exp(-pow((p.y-p.x*.48)*9.,2.));
float dust=.45+.3*sin(p.x*25.+sin(p.y*23.))+.15*sin(p.x*71.+p.y*53.);
vec3 c=mix(vec3(.18,.21,.47),vec3(.56,.39,.66),vUv.x);
gl_FragColor=vec4(c,band*dust*.25*alpha);}`;
const planeVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
function Station({ index }) {
  return <group scale={index===0?.65:.34} rotation={[.3,.2,.25]}>
    <mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.12,.12,.75,12]}/><meshStandardMaterial color="#c6d5de" emissive="#647c93" emissiveIntensity={.25} metalness={.75} roughness={.35} fog={false}/></mesh>
    <mesh><boxGeometry args={[2.1,.035,.035]}/><meshBasicMaterial color="#a1b7cf" fog={false}/></mesh>
    {[-1,1].map(side=><group key={side} position={[side*.7,0,0]}>
      <mesh><boxGeometry args={[.58,.7,.025]}/><meshStandardMaterial color="#244875" emissive="#12385e" emissiveIntensity={.7} metalness={.7} roughness={.25} fog={false}/></mesh>
      {[-.2,0,.2].map(y=><mesh key={y} position={[0,y,.017]}><boxGeometry args={[.56,.008,.006]}/><meshBasicMaterial color="#7996c9" fog={false}/></mesh>)}
    </group>)}
    <mesh position={[0,.19,0]}><sphereGeometry args={[.055,10,8]}/><meshBasicMaterial color={[1.5,.7,.2]} fog={false}/></mesh>
  </group>;
}
export default function NightSky({ alpha,moonGroup,motion,frame }) {
  const stars=useRef(),haze=useRef(),orbit=useRef(),stations=useRef([]),time=useRef(0);
  const positions=useMemo(()=>new Float32Array(Array.from({length:1800},(_,i)=>{
    const r=Math.sin((i+1)*127.1)*43758.5453,unit=r-Math.floor(r);
    return i%3===2?-25-unit*35:(unit-.5)*(i%3===0?100:65);
  })),[]);
  useFrame((_,delta)=>{
    if(motion)time.current+=Math.min(delta,.05);
    const a=alpha.current;
    stars.current.visible=a>.001;haze.current.visible=a>.001;orbit.current.visible=a>.001;
    if(a<.001)return;
    stars.current.material.opacity=a*.8;haze.current.material.uniforms.alpha.value=a;
    stars.current.rotation.z=motion?time.current*.0015:0;
    const t=time.current*.13;
    orbit.current.position.copy(moonGroup.current.position);
    orbit.current.rotation.z=motion?time.current*.025:0;
    stations.current.forEach((station,i)=>{
      const angle=t+i*2.1;
      station.position.set(Math.cos(angle)*frame.height*.21,Math.sin(angle)*frame.height*.075,Math.sin(angle)*2.7);
      station.rotation.set(.2,angle,.35);
    });
    orbit.current.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=a;}});
  });
  return <>
    <points ref={stars} name="night-stars"><bufferGeometry><bufferAttribute attach="attributes-position" args={[positions,3]}/></bufferGeometry><pointsMaterial size={.038} color="#d1e0ff" transparent depthWrite={false} fog={false} blending={AdditiveBlending}/></points>
    <mesh ref={haze} position={[0,4,-45]} renderOrder={-18} name="milky-way"><planeGeometry args={[92,48]}/><shaderMaterial uniforms={{alpha:{value:0}}} vertexShader={planeVertex} fragmentShader={nebula} transparent depthWrite={false} fog={false} blending={AdditiveBlending}/></mesh>
    <group ref={orbit} name="lunar-orbital-stations" userData={{ mascotContact: false }}>
      <mesh rotation={[.7,.15,-.2]} scale={[1,.75,1]}><torusGeometry args={[frame.height*.21,.006,6,140]}/><meshBasicMaterial color="#688cb3" transparent opacity={.25} fog={false}/></mesh>
      {[0,1,2,3,4].map(i=><mesh key={`rock${i}`} position={[Math.cos(i*1.3)*frame.height*.24,Math.sin(i*1.3)*frame.height*.07,Math.sin(i)*2]} rotation={[i,.5,i]}><icosahedronGeometry args={[.08+(i%3)*.035,0]}/><meshStandardMaterial color="#7a8597" emissive="#33435c" emissiveIntensity={.4} roughness={.85} fog={false}/></mesh>)}
      {[0,1,2].map(i=><group key={i} ref={g=>{stations.current[i]=g;}}><Station index={i}/></group>)}
    </group>
  </>;
}
