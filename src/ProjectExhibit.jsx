import { useEffect,useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { artwork } from './project-art';
import ProjectDisplay from './ProjectDisplay';
import { mobileExhibitLayout,isCompactViewport } from './mobile-layout';

export default function ProjectExhibit({ selectedProject,motion,onPhotoSelect,onLoad }) {
  const {size,viewport,gl}=useThree(),small=isCompactViewport(size.width,size.height);
  const style=getComputedStyle(gl.domElement.closest('.workspace'));
  const mobile=mobileExhibitLayout(size.width,size.height,parseFloat(style.getPropertyValue('--safe-top'))||0,parseFloat(style.getPropertyValue('--safe-bottom'))||0);
  const textures=useTexture(['/images/journey/spacet.png','/images/anhdevcapital-logo.png','/images/journey/spacet-interior.webp','/images/journey/spacet-detail-01.webp','/images/journey/spacet-detail-02.webp','/images/journey/spacet-detail-03.webp']);
  const personalArtwork=useMemo(()=>[artwork(textures[1].image,false),artwork(textures[1].image,true)],[textures[1]]);
  useEffect(()=>()=>personalArtwork.forEach(texture=>texture.dispose()),[personalArtwork]);
  const covers=[textures[2],...personalArtwork],screenshots=[textures[0],...personalArtwork];
  const cover=covers[selectedProject],aspect=1.5;
  const artWidth=small?mobile.workWidth:Math.min(size.width*.54,size.height*(size.height<800?.48:.57)*aspect);
  const artScale=viewport.width*(artWidth/size.width)/8.8;
  const artTop=small?mobile.workTop:size.height*.20;
  const artHeight=artWidth/aspect;
  const artPosition=[small?0:viewport.width*.16,(.5-(artTop+artHeight/2)/size.height)*viewport.height,0];
  useEffect(onLoad,[]);
  return <group position={artPosition} scale={artScale}>
      <ProjectDisplay key={selectedProject} texture={screenshots[selectedProject]} cover={cover} details={selectedProject===0?textures.slice(3):[textures[1],personalArtwork[selectedProject-1]]} selected={selectedProject} motion={motion} onSelect={onPhotoSelect}/>
  </group>;
}
