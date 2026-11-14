import { useEffect,useMemo,useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { useTexture, RoundedBox } from '@react-three/drei';
import { credentialExhibits } from './credential-art';
import { transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_START } from './journey';
import { artwork } from './project-art';
import ProjectDisplay from './ProjectDisplay';
import TimelineGallery from './TimelineGallery';

function Certificate({ item,index,onSelect }) {
  const texture=useTexture(item.image),hover=useRef();
  return <group ref={hover} position={[(index-1)*1.6,0,index===1?.6:-.35]} scale={index===1?1:.9} rotation={[0,(index-1)*-.12,0]} name={`credential-exhibit-${index}`}>
    <RoundedBox args={[2.95,4.1,.12]} radius={.04}><meshStandardMaterial color="#d2a955" emissive="#6b3e1e" emissiveIntensity={.25} metalness={.65} roughness={.26} fog={false}/></RoundedBox>
    <mesh position={[0,0,.071]} onPointerOver={e=>{e.stopPropagation();document.body.style.cursor='pointer';hover.current.scale.setScalar(index===1?1.04:.94);}} onPointerOut={()=>{document.body.style.cursor='';hover.current.scale.setScalar(index===1?1:.9);}} onClick={e=>{e.stopPropagation();onSelect(item);}}>
      <planeGeometry args={[2.85,4]}/><meshBasicMaterial map={texture} toneMapped={false} fog={false}/>
    </mesh>
  </group>;
}
export default function ChapterScenes({ progress,motion,galleryQuery,onPhotoSelect,selectedProject,onCredentialSelect }) {
  const {size,viewport,camera}=useThree(),small=size.width<760;
  const opacityCache=useRef({}),roots=useRef({}),project=useRef(),certs=useRef();
  const textures=useTexture(['/images/journey/spacet.png','/images/anhdevcapital-logo.png','/images/journey/spacet-interior.webp','/images/journey/spacet-detail-01.webp','/images/journey/spacet-detail-02.webp','/images/journey/spacet-detail-03.webp']);
  const personalArtwork=useMemo(()=>[artwork(textures[1].image,false),artwork(textures[1].image,true)],[textures[1]]);
  useEffect(()=>()=>personalArtwork.forEach(texture=>texture.dispose()),[personalArtwork]);
  const covers=[textures[2],...personalArtwork],screenshots=[textures[0],...personalArtwork];
  const cover=covers[selectedProject],aspect=1.5;
  const artWidth=small?size.width*.86:Math.min(size.width*.54,size.height*(size.height<800?.48:.57)*aspect);
  const artScale=viewport.width*(artWidth/size.width)/8.8;
  const artTop=small?(size.height<780?250:285):size.height*.20;
  const artHeight=artWidth/aspect;
  const artPosition=[small?0:viewport.width*.16,(.5-(artTop+artHeight/2)/size.height)*viewport.height,0];
  useEffect(()=>{delete opacityCache.current[2];},[selectedProject,size.width,size.height]);
  useFrame(({pointer},delta)=>{
    const p=progress.current;
    [2,TIMELINE_START,CREDENTIAL_SCREEN].forEach(index=>{
      const g=roots.current[index];if(!g)return;
      const offset=transitionOffset(index,p,progress.transition),opacity=viewOpacity(offset);
      g.visible=opacity>.001;
      if(index!==TIMELINE_START&&opacityCache.current[index]!==opacity)g.traverse(object=>{
        const materials=Array.isArray(object.material)?object.material:object.material?[object.material]:[];
        materials.forEach(material=>{
          if(material.userData.managedOpacity)return;
          if(material.userData.viewBaseOpacity===undefined){material.userData.viewBaseOpacity=material.opacity;material.transparent=true;material.needsUpdate=true;}
          material.opacity=material.userData.viewBaseOpacity*opacity;material.depthWrite=opacity>.99;
        });
      });
      opacityCache.current[index]=opacity;
      g.position.y=offset*3;g.rotation.x=0;
    });
    if(project.current)project.current.quaternion.copy(camera.quaternion);
    if(certs.current)certs.current.rotation.y=motion?Math.sin(performance.now()*.0002)*.035+pointer.x*.08:0;

  });
  return <>
    <group ref={g=>{roots.current[2]=g;}} name="project-scene"><group ref={project} position={artPosition} scale={artScale}>
      <ProjectDisplay key={selectedProject} texture={screenshots[selectedProject]} cover={cover} details={selectedProject===0?textures.slice(3):[textures[1],personalArtwork[selectedProject-1]]} selected={selectedProject} motion={motion} onSelect={onPhotoSelect}/>
    </group></group>
    <group ref={g=>{roots.current[TIMELINE_START]=g;}} name="photo-timeline-scene">
      <TimelineGallery progress={progress} motion={motion} query={galleryQuery} onSelect={onPhotoSelect}/>
    </group>
    <group ref={g=>{roots.current[CREDENTIAL_SCREEN]=g;}} name="credentials-scene"><group ref={certs} position={[small?0:2.4,small?.1:0,0]} scale={small?.46:1.08}>{credentialExhibits.slice(0,3).map((item,i)=><Certificate key={item.title} item={item} index={i} onSelect={onCredentialSelect}/>)}</group></group>
  </>;
}
