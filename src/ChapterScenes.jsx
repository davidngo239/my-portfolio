import { lazy,Suspense,useEffect,useLayoutEffect,useRef,useState } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
const CredentialCarousel=lazy(()=>import('./CredentialCarousel'));
const TimelineGallery=lazy(()=>import('./TimelineGallery'));
const ProjectExhibit=lazy(()=>import('./ProjectExhibit'));
import { transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_START,workTransitionPose } from './journey';
import { readExhibitSlot,isCompactViewport } from './mobile-layout';

export default function ChapterScenes({ progress,motion,galleryQuery,onPhotoSelect,selectedProject,onCredentialSelect,credentialPosition,onCredentialPosition }) {
  const {size,viewport,camera,gl}=useThree(),small=isCompactViewport(size.width,size.height);
  const [slots,setSlots]=useState({});
  useLayoutEffect(()=>{
    const root=gl.domElement.closest('.workspace');
    if(!root||!small)return;
    const work=root.querySelector('.project-art-slot');
    const credential=root.querySelector('.credential-art-slot');
    const measure=()=>setSlots({work:readExhibitSlot(work,root),credential:readExhibitSlot(credential,root)});
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(root);
    observer.observe(work);
    observer.observe(credential);
    return()=>observer.disconnect();
  },[gl,small,selectedProject]);
  const credentialSlot=small?slots.credential:null;
  const credentialX=credentialSlot?((credentialSlot.left+credentialSlot.width/2)/size.width-.5)*viewport.width:2.2;
  const credentialY=credentialSlot?(.5-(credentialSlot.top+credentialSlot.height/2)/size.height)*viewport.height:0;
  const credentialScale=credentialSlot?Math.min(
    viewport.width*credentialSlot.width/size.width/8,
    viewport.height*credentialSlot.height/size.height/5.4,
  ):.9;
  const [loaded,setLoaded]=useState([]);
  const opacityCache=useRef({}),roots=useRef({}),project=useRef(),certs=useRef();
  useEffect(()=>{delete opacityCache.current[2];},[selectedProject,size.width,size.height]);
  useFrame(({pointer},delta)=>{
    const p=progress.current;
    const destination=progress.transition?.to;
    if([2,TIMELINE_START,CREDENTIAL_SCREEN].includes(destination)&&!loaded.includes(destination))setLoaded(previous=>previous.includes(destination)?previous:[...previous,destination]);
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
    <group ref={g=>{roots.current[2]=g;}} name="project-scene" userData={{interactionScreen:2}}><group ref={project}>
      {loaded.includes(2)&&<Suspense fallback={null}><ProjectExhibit selectedProject={selectedProject} motion={motion} small={small} slot={slots.work} onPhotoSelect={onPhotoSelect} onLoad={()=>{delete opacityCache.current[2];}}/></Suspense>}
    </group></group>
    <group ref={g=>{roots.current[TIMELINE_START]=g;}} name="photo-timeline-scene" userData={{interactionScreen:TIMELINE_START}}>
      {loaded.includes(TIMELINE_START)&&<Suspense fallback={null}><TimelineGallery progress={progress} motion={motion} query={galleryQuery} onSelect={onPhotoSelect}/></Suspense>}
    </group>
    <group ref={g=>{roots.current[CREDENTIAL_SCREEN]=g;}} name="credentials-scene" userData={{interactionScreen:CREDENTIAL_SCREEN}}><group ref={certs} visible={!small||Boolean(credentialSlot)} position={[credentialX,credentialY,0]} scale={credentialScale}>{loaded.includes(CREDENTIAL_SCREEN)&&<Suspense fallback={null}><CredentialCarousel position={credentialPosition} onPosition={onCredentialPosition} onSelect={onCredentialSelect} progress={progress} motion={motion}/></Suspense>}</group></group>
  </>;
}
