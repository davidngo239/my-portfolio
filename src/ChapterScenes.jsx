import { lazy,Suspense,useEffect,useLayoutEffect,useRef,useState } from 'react';
import { useFrame,useThree } from '@react-three/fiber';
const CredentialCarousel=lazy(()=>import('./CredentialCarousel'));
const TimelineGallery=lazy(()=>import('./TimelineGallery'));
const ProjectExhibit=lazy(()=>import('./ProjectExhibit'));
import { transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_START,workTransitionPose } from './journey';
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
      {loaded.includes(2)&&<Suspense fallback={null}><ProjectExhibit selectedProject={selectedProject} motion={motion} onPhotoSelect={onPhotoSelect} onLoad={()=>{delete opacityCache.current[2];}}/></Suspense>}
    </group></group>
    <group ref={g=>{roots.current[TIMELINE_START]=g;}} name="photo-timeline-scene" userData={{interactionScreen:TIMELINE_START}}>
      {loaded.includes(TIMELINE_START)&&<Suspense fallback={null}><TimelineGallery progress={progress} motion={motion} query={galleryQuery} onSelect={onPhotoSelect}/></Suspense>}
    </group>
    <group ref={g=>{roots.current[CREDENTIAL_SCREEN]=g;}} name="credentials-scene" userData={{interactionScreen:CREDENTIAL_SCREEN}}><group ref={certs} position={[small?0:2.2,small?(.5-mobile.certificateCenter/size.height)*viewport.height:0,0]} scale={small?mobile.certificateScale:.9}>{loaded.includes(CREDENTIAL_SCREEN)&&<Suspense fallback={null}><CredentialCarousel position={credentialPosition} onPosition={onCredentialPosition} onSelect={onCredentialSelect} progress={progress} motion={motion}/></Suspense>}</group></group>
  </>;
}
