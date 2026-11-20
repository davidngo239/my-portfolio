import { isCompactViewport } from './mobile-layout';
import { useEffect,useMemo,useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { AdditiveBlending,Vector3,Object3D } from 'three';
import { entranceProgress,daylightState } from './studio-motion';
import { CREDENTIAL_SCREEN } from './journey';
import NightSky from './NightSky';

const vertex=`varying vec2 vUv;varying vec3 vNormal;
void main(){vUv=uv;vNormal=normalize(normalMatrix*normal);vec4 p=vec4(position,1.0);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;}`;
const atmosphere=`varying vec2 vUv;uniform float aspect,sun,moon,dew,sunset,honor,time;
void main(){
  vec2 p=(vUv-vec2(-.01-sunset*.035,.82-sunset*.10))*vec2(aspect,1.);
  float d=length(p);
  float corona=exp(-pow((d-.19)*9.,2.))*.18;
  vec3 warm=mix(vec3(1.,.57,.20),vec3(.95,.25,.09),sunset);
  float warmAlpha=(corona+exp(-d*2.1)*.16)*sun;
  float md=length((vUv-vec2(.94,.88))*vec2(aspect,1.));
  float coldAlpha=(exp(-md*md*18.)*.27+exp(-md*2.2)*.12)*moon;
  float mist=(.025+.055*pow(vUv.y,2.)) * dew;
  vec2 sea=(vUv-vec2(.83,.28))*vec2(aspect,1.);
  float coastMask=smoothstep(.12,.18,vUv.y)*(1.-smoothstep(.29,.36,vUv.y))*smoothstep(.6,.75,vUv.x);
  float shore=exp(-dot(sea,sea)*12.)*sun*sunset*coastMask;
  float waves=pow(.5+.5*sin(vUv.y*210.+sin(vUv.x*22.-time*.3)*2.-time*.7),16.);
  waves*=.45+.55*(.5+.5*sin(vUv.x*160.+sin(vUv.y*45.)+time*.3));
  vec3 water=mix(vec3(.16,.28,.33),vec3(.95,.50,.24),waves)*shore*.4;
  float spotlight=exp(-length((vUv-vec2(.78,.65))*vec2(aspect,1.))*1.8)*honor;
  vec3 color=warm*warmAlpha+vec3(.22,.52,1.)*coldAlpha+vec3(.30,.65,.75)*mist+water+vec3(.23,.10,.38)*spotlight;
  gl_FragColor=vec4(color,1.);
}`;
const solar=`varying vec3 vNormal;uniform float sun,sunset;
void main(){float n=max(vNormal.z,0.);vec3 color=mix(vec3(1.5,.94,.40),vec3(1.3,.40,.13),sunset);
gl_FragColor=vec4(color*sun,.6*smoothstep(0.,.24,n));}`;
const lunar=`varying vec2 vUv;varying vec3 vNormal;uniform sampler2D lunarMap;uniform float moon;
void main(){float light=.12+.95*max(dot(normalize(vNormal),normalize(vec3(-.4,.5,1.))),0.);
vec3 albedo=texture2D(lunarMap,vUv).rgb;
vec3 color=albedo*vec3(1.25,1.5,1.85)*light;
gl_FragColor=vec4(color,moon);}`;
const droplet=`varying vec3 vNormal;uniform float dew;
void main(){vec3 n=normalize(vNormal);float rim=pow(1.-max(n.z,0.),3.);
float shine=pow(max(dot(n,normalize(vec3(-.5,.65,1.))),0.),60.);
float glint=pow(max(dot(n,normalize(vec3(.5,-.5,.2))),0.),22.);
vec3 color=vec3(.32,.65,.75)*rim+vec3(.84,.97,1.)*shine*1.8+vec3(.39,.82,.95)*glint;
float alpha=(.025+rim*.3+shine*.8+glint*.25)*dew;
gl_FragColor=vec4(color,alpha);}`;

export default function Sunlight({ motion,progress }) {
  const {camera,viewport,size}=useThree(),small=isCompactViewport(size.width,size.height);
  const root=useRef(),sunMesh=useRef(),moonMesh=useRef(),drops=useRef(),time=useRef(0),nightAlpha=useRef(0);
  const lunarMap=useTexture('/images/moon-nasa.jpg');
  const uniforms=useMemo(()=>({aspect:{value:1},sun:{value:0},moon:{value:0},dew:{value:0},sunset:{value:0},honor:{value:0},time:{value:0},lunarMap:{value:lunarMap}}),[lunarMap]);
  const frame=viewport.getCurrentViewport(camera,new Vector3(0,0,-20));
  const dropFrame=viewport.getCurrentViewport(camera,new Vector3(0,0,-2));
  const moonFrame=viewport.getCurrentViewport(camera,new Vector3(0,0,-28));
  const dummy=useMemo(()=>new Object3D(),[]);
  const count=small?35:65;
  const placements=useMemo(()=>{
    const dummy=new Object3D(),matrices=[];
    for(let i=0;i<count;i++){
      const random=n=>{const x=Math.sin((i+1)*n)*43758.5453;return x-Math.floor(x);};
      const radius=.016+random(73.1)**3*.06;
      dummy.position.set((random(127.1)-.5)*dropFrame.width,(random(311.7)-.5)*dropFrame.height,-2);
      dummy.scale.set(radius,radius*(1+random(59.7)*.2),radius*.55);dummy.updateMatrix();matrices.push({matrix:dummy.matrix.clone(),x:dummy.position.x,y:dummy.position.y,radius});
    }
    return matrices;
  },[count,dropFrame.width,dropFrame.height]);
  useEffect(()=>{
    placements.forEach((item,i)=>drops.current.setMatrixAt(i,item.matrix));
    drops.current.instanceMatrix.needsUpdate=true;
  },[placements]);
  useFrame((_,delta)=>{
    if(motion)time.current+=Math.min(delta,.05);
    const state=daylightState(progress.current,CREDENTIAL_SCREEN,progress.transition);
    const entrance=motion?entranceProgress(time.current,.15,2.2):1;
    uniforms.sun.value=state.sun*entrance*(small?.7:1);
    uniforms.moon.value=state.moon*entrance;
    uniforms.dew.value=state.dew;uniforms.honor.value=state.honor;uniforms.time.value=time.current;
    nightAlpha.current=state.moon;
    moonMesh.current.position.set(moonFrame.width*(.42+(1-state.moon)*.5),moonFrame.height*.30,-28-(1-state.moon)*5);
    if(motion&&state.dew>.001){
      placements.forEach((item,i)=>{
        dummy.matrix.copy(item.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
        dummy.position.x=item.x+Math.sin(time.current*.22+i)*.045;
        dummy.position.y=((item.y-time.current*(.045+(i%4)*.012)+dropFrame.height*50)%dropFrame.height)-dropFrame.height*.5;
        dummy.updateMatrix();drops.current.setMatrixAt(i,dummy.matrix);
      });drops.current.instanceMatrix.needsUpdate=true;
    }
    uniforms.sunset.value=state.sunset;uniforms.aspect.value=frame.width/frame.height;
    sunMesh.current.position.set(-frame.width*(.52+state.sunset*.04),frame.height*(.32-state.sunset*.1),-20-state.sunset*1.5);
    sunMesh.current.scale.setScalar(1-state.sunset*.12);
    sunMesh.current.visible=state.sun>.001;moonMesh.current.visible=state.moon>.001;
    drops.current.visible=state.dew>.001;
    root.current.children.forEach(mesh=>{
      for(const key of ['sun','moon','dew','sunset','aspect','honor','time'])mesh.material.uniforms[key].value=uniforms[key].value;
    });
  });
  return <>
    <NightSky alpha={nightAlpha} moonGroup={moonMesh} motion={motion} frame={moonFrame}/>
    <group ref={root} name="daylight-journey">
    <mesh position={[0,0,-21]} renderOrder={-20}><planeGeometry args={[frame.width*1.15,frame.height*1.15]}/><shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={atmosphere} transparent blending={AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false}/></mesh>
    <mesh ref={sunMesh} name="half-sun" renderOrder={-19}><sphereGeometry args={[frame.height*(small?.15:.19),64,40]}/><shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={solar} transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false}/></mesh>
    <mesh ref={moonMesh} name="moon" userData={{ mascotContact: false }} position={[moonFrame.width*.92,moonFrame.height*.30,-33]} rotation={[0,-1.2,.15]} renderOrder={-19}><sphereGeometry args={[moonFrame.height*(small?.105:.14),64,40]}/><shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={lunar} transparent depthWrite={false} toneMapped={false}/></mesh>
    <instancedMesh ref={drops} name="morning-dew" args={[null,null,count]} frustumCulled={false}><sphereGeometry args={[1,20,14]}/><shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={droplet} transparent depthWrite={false} toneMapped={false}/></instancedMesh>
  </group></>;
}
