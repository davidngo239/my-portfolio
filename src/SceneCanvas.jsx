import { useMemo } from 'react';
import { Canvas,events } from '@react-three/fiber';
import { filterSceneHits,sceneUiSelector } from './scene-interaction';
import Scene from './Scene';

export default function SceneCanvas({ workspace,...props }) {
  const sceneEvents=useMemo(()=>state=>{
    const manager=events(state);
    return {...manager,
      filter:hits=>filterSceneHits(hits,props.scroll),
      compute:(event,state,previous)=>{
        manager.compute(event,state,previous);
        if(event.target instanceof Element&&event.target.closest(sceneUiSelector))state.raycaster.camera=null;
      },
    };
  },[props.scroll]);
  return <Canvas events={sceneEvents} eventSource={workspace} eventPrefix="client" dpr={[1,1.5]} camera={{fov:40,near:.1,far:200,position:[0,.4,11.5]}} gl={{antialias:true,powerPreference:'high-performance'}} fallback={<div className="fallback">3D needs WebGL. Use the menu to read all sections.</div>}><Scene {...props}/></Canvas>;
}
