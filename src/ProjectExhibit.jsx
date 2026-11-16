import { useEffect,useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { artwork } from './project-art';
import ProjectDisplay from './ProjectDisplay';

export default function ProjectExhibit({ selectedProject,motion,small,slot,onPhotoSelect,onLoad }) {
  const {size,viewport}=useThree();
  const textures=useTexture(['/images/journey/spacet.png','/images/anhdevcapital-logo.png','/images/journey/spacet-interior.webp','/images/journey/spacet-detail-01.webp','/images/journey/spacet-detail-02.webp','/images/journey/spacet-detail-03.webp']);
  const personalArtwork=useMemo(()=>[artwork(textures[1].image,false),artwork(textures[1].image,true)],[textures[1]]);
  useEffect(()=>()=>personalArtwork.forEach(texture=>texture.dispose()),[personalArtwork]);
  const covers=[textures[2],...personalArtwork],screenshots=[textures[0],...personalArtwork];
  const cover=covers[selectedProject],aspect=1.5;
  const artWidth=small&&slot?Math.min(slot.width,slot.height*aspect):Math.min(size.width*.54,size.height*.54*aspect);
  const artScale=viewport.width*(artWidth/size.width)/8.8;
  const artHeight=artWidth/aspect;
  const centerY=small&&slot?slot.top+slot.height/2:size.height*.20+artHeight/2;
  const centerX=small&&slot?(slot.left+slot.width/2)/size.width-.5:.16;
  const artPosition=[viewport.width*centerX,(.5-centerY/size.height)*viewport.height,0];
  useEffect(onLoad,[]);
  return <group visible={!small||Boolean(slot)} position={artPosition} scale={artScale}>
      <ProjectDisplay key={selectedProject} texture={screenshots[selectedProject]} cover={cover} details={selectedProject===0?textures.slice(3):[textures[1],personalArtwork[selectedProject-1]]} selected={selectedProject} motion={motion} onSelect={onPhotoSelect}/>
  </group>;
}
