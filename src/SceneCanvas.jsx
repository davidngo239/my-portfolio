import { useMemo } from 'react';
import { Canvas,events } from '@react-three/fiber';
import { filterSceneHits,sceneUiSelector } from './scene-interaction';
import Scene from './Scene';
import SceneContacts from './SceneContacts';

export default function SceneCanvas({ workspace,...props }) {
  const sceneEvents=useMemo(()=>state=>{
    const manager=events(state);
    return {...manager,
      filter:hits=>filterSceneHits(hits,props.scroll),
      compute:(event,state)=>{
        const {left,top,width,height}=state.gl.domElement.getBoundingClientRect();
        if(width<=0||height<=0||!Number.isFinite(event.clientX)||!Number.isFinite(event.clientY)){
          state.raycaster.camera=null;
          return;
        }
        state.pointer.set((event.clientX-left)/width*2-1,1-(event.clientY-top)/height*2);
        state.raycaster.setFromCamera(state.pointer,state.camera);
        if(event.target instanceof Element&&event.target.closest(sceneUiSelector))state.raycaster.camera=null;
      },
    };
  },[props.scroll]);
  return <Canvas events={sceneEvents} eventSource={workspace} dpr={[1,1.5]} camera={{fov:40,near:.1,far:200,position:[0,.4,11.5]}} gl={{antialias:true,powerPreference:'high-performance'}} fallback={<div className="fallback">3D needs WebGL. Use the menu to read all sections.</div>}><Scene {...props}/><SceneContacts/></Canvas>;
}
