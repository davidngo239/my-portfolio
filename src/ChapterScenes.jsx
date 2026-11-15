import { useEffect,useLayoutEffect,useMemo,useRef } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import CredentialCarousel from './CredentialCarousel';
import { transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_START,workTransitionPose } from './journey';
import { artwork } from './project-art';
import ProjectDisplay from './ProjectDisplay';
import TimelineGallery from './TimelineGallery';
import { mobileExhibitLayout,isCompactViewport } from './mobile-layout';

export default function ChapterScenes({ progress,motion,galleryQuery,onPhotoSelect,selectedProject,onCredentialSelect,credentialPosition,onCredentialPosition }) {
  const {size,viewport,camera,gl}=useThree(),small=isCompactViewport(size.width,size.height);
  const workspaceStyle=getComputedStyle(gl.domElement.closest('.workspace'));
  const safeTop=parseFloat(workspaceStyle.getPropertyValue('--safe-top'))||0,safeBottom=parseFloat(workspaceStyle.getPropertyValue('--safe-bottom'))||0;
  const mobile=mobileExhibitLayout(size.width,size.height,safeTop,safeBottom);
  useLayoutEffect(()=>{
    const root=gl.domElement.closest('.workspace');
    if(!root)return;
    const layout=mobileExhibitLayout(size.width,size.height,safeTop,safeBottom);
    for(const [name,value] of Object.entries({'--work-art-top':layout.workTop,'--work-art-height':layout.workHeight,'--certificate-bottom':layout.certificateBottom}))root.style.setProperty(name,value+'px');
  },[size.width,size.height,gl,safeTop,safeBottom]);
  const opacityCache=useRef({}),roots=useRef({}),project=useRef(),certs=useRef();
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
  useEffect(()=>{delete opacityCache.current[2];},[selectedProject,size.width,size.height]);
  useFrame(({pointer},delta)=>{
    const p=progress.current;
    [2,TIMELINE_START,CREDENTIAL_SCREEN].forEach(index=>{
      const g=roots.current[index];if(!g)return;
      const offset=transitionOffset(index,p,progress.transition),pose=index===2?workTransitionPose(progress.transition,motion):null;
      const opacity=viewOpacity(offset)*(pose?pose.opacity:1);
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
      if(pose){g.position.x=pose.x;g.position.z=pose.z;g.rotation.y=pose.rotationY;g.scale.setScalar(pose.scale);}
    });
    if(project.current)project.current.quaternion.copy(camera.quaternion);
    if(certs.current)certs.current.rotation.y=motion?Math.sin(performance.now()*.0002)*.035+pointer.x*.08:0;

  });
  return <>
    <group ref={g=>{roots.current[2]=g;}} name="project-scene" userData={{interactionScreen:2}}><group ref={project} position={artPosition} scale={artScale}>
      <ProjectDisplay key={selectedProject} texture={screenshots[selectedProject]} cover={cover} details={selectedProject===0?textures.slice(3):[textures[1],personalArtwork[selectedProject-1]]} selected={selectedProject} motion={motion} onSelect={onPhotoSelect}/>
    </group></group>
    <group ref={g=>{roots.current[TIMELINE_START]=g;}} name="photo-timeline-scene" userData={{interactionScreen:TIMELINE_START}}>
      <TimelineGallery progress={progress} motion={motion} query={galleryQuery} onSelect={onPhotoSelect}/>
    </group>
    <group ref={g=>{roots.current[CREDENTIAL_SCREEN]=g;}} name="credentials-scene" userData={{interactionScreen:CREDENTIAL_SCREEN}}><group ref={certs} position={[small?0:2.2,small?(.5-mobile.certificateCenter/size.height)*viewport.height:0,0]} scale={small?mobile.certificateScale:.9}><CredentialCarousel position={credentialPosition} onPosition={onCredentialPosition} onSelect={onCredentialSelect} progress={progress} motion={motion}/></group></group>
  </>;
}
