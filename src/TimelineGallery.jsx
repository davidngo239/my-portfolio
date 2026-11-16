import { isCompactViewport } from './mobile-layout';
import { useEffect,useMemo,useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { Cloud,Clouds,useTexture } from '@react-three/drei';
import { MeshBasicMaterial,MathUtils } from 'three';
import { galleryPhotos } from './personal-content';
import { galleryCloudDepth,galleryLayout } from './timeline-layout';
import { TIMELINE_END,TIMELINE_START,viewOpacity,transitionOffset } from './journey';

const skyVertex=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const skyFragment=`varying vec2 vUv;uniform float viewOpacity;void main(){vec3 top=vec3(.48,.51,.57),bottom=vec3(.70,.54,.47);gl_FragColor=vec4(mix(bottom,top,vUv.y),viewOpacity);}`;
// Photo, thin border and condensation share one material/draw instead of three planes.
function photoSurface(shader) {
  const material=this;
  const time=material.userData.dewTime||(material.userData.dewTime={value:0});
  shader.uniforms.dewTime=time;
  shader.fragmentShader=`uniform float dewTime;
float dewHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float condensation(vec2 photoUv){
 vec2 uv=photoUv*vec2(8.,6.),cell=floor(uv);float seed=dewHash(cell);
 vec2 p=fract(uv)-vec2(.25+seed*.5,.3+fract(seed*13.)*.4);
 p.y+=sin(dewTime*.35+seed*20.)*.025;
 if(seed>.83)p.y+=mod(dewTime*.025+seed,.35);
 p*=vec2(1.,.85);float d=length(p)/(.028+seed*.05);
 return exp(-pow((d-.88)*13.,2.))*.25+exp(-length((p/(.028+seed*.05))-vec2(-.28,.35))*14.)*.8+(1.-smoothstep(.2,.85,d))*.045;
}
`+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
 vec2 photoUv=vMapUv;
 vec4 sampledDiffuseColor=texture2D(map,photoUv);
 diffuseColor*=sampledDiffuseColor;
 float edge=min(min(photoUv.x,1.-photoUv.x),min(photoUv.y,1.-photoUv.y));
 diffuseColor.rgb=mix(vec3(.18,.15,.15),diffuseColor.rgb,smoothstep(.003,.006,edge));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.97,1.),clamp(condensation(photoUv),0.,1.));
#endif`);
}
const banks=[
  {p:[0,0,-24],bounds:[13,9,6],volume:24,color:'#aaa8b4',opacity:.52,seed:153},
  {p:[-10,5,-7],bounds:[7,4,5],volume:24,color:'#aaa9b6',opacity:.62,seed:11},
  {p:[13,-3,-18],bounds:[9,5,6],volume:22,color:'#e5b7a5',opacity:.6,seed:29},
  {p:[-9,-8,-38],bounds:[10,6,8],volume:24,color:'#dfb6aa',opacity:.65,seed:47},
  {p:[7,10,-52],bounds:[12,7,8],volume:20,color:'#a7a7b4',opacity:.6,seed:68},
  {p:[-20,2,-66],bounds:[12,9,10],volume:24,color:'#a9abb8',opacity:.6,seed:85},
  {p:[22,-2,-80],bounds:[15,10,12],volume:28,color:'#dfb9aa',opacity:.65,seed:109},
  {p:[2,-10,16],bounds:[18,7,10],volume:28,color:'#dfb9ad',opacity:.65,seed:121},
];
export default function TimelineGallery({ progress,motion,query,onSelect }) {
  const {size}=useThree(),small=isCompactViewport(size.width,size.height);
  const textures=useTexture(galleryPhotos.map(p=>p.image));
  const layout=useMemo(()=>galleryLayout(size.width/size.height),[size.width,size.height]);
  const cards=useRef([]),world=useRef(),cloudWorld=useRef(),cloudBanks=useRef([]),sky=useRef(),hovered=useRef(-1),dewTime=useRef(0);
  const pan=useRef({x:0,y:0}),drag=useRef(null),moved=useRef(false);
  const canPick=(event,photo)=>event.object.parent.visible&&progress.current>=TIMELINE_START-.1&&progress.current<=TIMELINE_END+.1&&(!query||photo.title.toLowerCase().includes(query.toLowerCase()))&&!(event.nativeEvent.target instanceof Element&&event.nativeEvent.target.closest('button,a,input,nav,dialog,.music-player'));
  useEffect(()=>{
    const down=e=>{
      if(progress.current<TIMELINE_START-.1||progress.current>TIMELINE_END+.1||e.pointerType==='touch'||e.target.closest('button,a,input,dialog,nav,.music-player'))return;
      drag.current={x:e.clientX,y:e.clientY};moved.current=false;
    };
    const move=e=>{
      if(!drag.current)return;
      const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;
      if(Math.abs(dx)+Math.abs(dy)>3)moved.current=true;
      pan.current.x=Math.max(-8,Math.min(8,pan.current.x+dx*.018));
      pan.current.y=Math.max(-5,Math.min(5,pan.current.y-dy*.018));
      drag.current={x:e.clientX,y:e.clientY};
    };
    const up=()=>{drag.current=null;};
    const key=e=>{
      if(progress.current<TIMELINE_START-.1||progress.current>TIMELINE_END+.1||e.target.closest('input,button,a,dialog'))return;
      if(e.key.toLowerCase()==='a')pan.current.x+=.6;
      if(e.key.toLowerCase()==='d')pan.current.x-=.6;
      if(e.key.toLowerCase()==='w')pan.current.y-=.6;
      if(e.key.toLowerCase()==='s')pan.current.y+=.6;
    };
    window.addEventListener('pointerdown',down);window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('keydown',key);
    return()=>{window.removeEventListener('pointerdown',down);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('keydown',key);document.body.style.cursor='';};
  },[progress]);
  useFrame(({pointer},delta)=>{
    if(motion)dewTime.current+=Math.min(delta,.05);
    const history=Math.max(0,Math.min(TIMELINE_END-TIMELINE_START,progress.current-TIMELINE_START)),blend=motion?1-Math.exp(-Math.min(delta,.05)*4):1;
    const sectionOpacity=viewOpacity(transitionOffset(TIMELINE_START,progress.current,progress.transition));
    sky.current.uniforms.viewOpacity.value=sectionOpacity;
    cloudWorld.current.traverse(object=>{if(object.material)object.material.opacity=sectionOpacity;});
    if(sectionOpacity<.001)return;
    world.current.position.x=MathUtils.lerp(world.current.position.x,pan.current.x+(motion?pointer.x*.25:0),blend);
    world.current.position.y=MathUtils.lerp(world.current.position.y,pan.current.y+(motion?pointer.y*.15:0),blend);
    world.current.position.z=-history*12;
    cloudWorld.current.position.set(world.current.position.x*.28,world.current.position.y*.28,0);
    const cloudHistory=motion?history:0;
    const drift=Math.sin(cloudHistory*.45)*1.8;
    cloudBanks.current.forEach((cloud,index)=>{
      if(!cloud)return;
      const [x,y,baseDepth]=banks[index].p;
      const depth=galleryCloudDepth(baseDepth,cloudHistory,index);
      cloud.position.set(x+drift*Math.cos(index),y+drift*Math.sin(index)*.35,depth);
      // Recycle distant clouds after they taper out, behind the camera.
      cloud.scale.setScalar(Math.max(.01,MathUtils.smoothstep(depth,-92,-74)));
    });
    cloudWorld.current.updateWorldMatrix(true,true);
    cards.current.forEach((group,i)=>{
      if(!group)return;
      const photo=galleryPhotos[i%galleryPhotos.length];
      const depth=layout[i].z+world.current.position.z;
      group.visible=depth<7.5&&depth>-125&&(!query||photo.title.toLowerCase().includes(query.toLowerCase()));
      if(!group.visible)return;
      const arrival=Math.max(0,Math.min(1,(7.5-depth)/3)),material=group.children[0].material;
      material.opacity=arrival*sectionOpacity;
      if(material.userData.dewTime)material.userData.dewTime.value=dewTime.current;
      const scale=hovered.current===i?1.1:1;
      group.scale.lerp({x:scale,y:scale,z:scale},blend);
    });
  },-1);
  return <>
    <mesh position={[0,0,-115]} renderOrder={-100}><planeGeometry args={[360,240]}/><shaderMaterial ref={sky} uniforms={{viewOpacity:{value:1}}} transparent vertexShader={skyVertex} fragmentShader={skyFragment} depthWrite={false} toneMapped={false}/></mesh>
    <group ref={cloudWorld} name="cloud-photo-world">
      <Clouds texture="/images/journey/cloud.png" material={MeshBasicMaterial} limit={small?150:250} frustumCulled={false}>
        {banks.map((bank,i)=><Cloud key={i} ref={cloud=>{cloudBanks.current[i]=cloud;}} position={bank.p} bounds={bank.bounds} volume={bank.volume} color={bank.color} opacity={bank.opacity} seed={bank.seed} segments={small?10:15} growth={.08} speed={motion?.06:0} fade={6} concentrate="inside"/>)}
      </Clouds>
    </group>
    <group ref={world} name="scattered-photo-world">
      {layout.map((item,i)=>{const photo=galleryPhotos[i%galleryPhotos.length];return <group key={i} ref={g=>{cards.current[i]=g;}} position={[item.x,item.y,item.z]} name={`gallery-photo-${i}`}>
        <mesh onPointerOver={e=>{if(!canPick(e,photo))return;e.stopPropagation();hovered.current=i;document.body.style.cursor='pointer';}} onPointerOut={()=>{hovered.current=-1;document.body.style.cursor='';}} onClick={e=>{if(!canPick(e,photo))return;e.stopPropagation();if(!moved.current)onSelect(photo);}}>
          <planeGeometry args={[item.height*textures[i%textures.length].image.width/textures[i%textures.length].image.height,item.height]}/><meshBasicMaterial map={textures[i%textures.length]} toneMapped={false} transparent depthWrite={false} onBeforeCompile={photoSurface}/>
        </mesh>
      </group>;})}
    </group>
  </>;
}
