import { useEffect,useMemo,useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { AdditiveBlending,Object3D,Color } from 'three';
import { automationGraph } from './work-network';

export default function AutomationNetwork({ artwork,motion,onSelect }) {
  const exhibit=useRef(),network=useRef(),core=useRef(),nodes=useRef(),pulses=useRef(),time=useRef(0);
  const dummy=useMemo(()=>new Object3D(),[]);
  const graph=useMemo(()=>automationGraph(),[]);
  const connections=useMemo(()=>new Float32Array(graph.edges.flatMap(([a,b])=>[...graph.nodes[a],...graph.nodes[b]])),[graph]);
  useEffect(()=>{
    graph.nodes.forEach((position,i)=>{
      dummy.position.set(...position);dummy.scale.setScalar(i%7===0?.07:.028);dummy.updateMatrix();
      nodes.current.setMatrixAt(i,dummy.matrix);nodes.current.setColorAt(i,new Color(...(i%7===0?[.5,2,2.4]:[.16,.72,.69])));
    });nodes.current.instanceMatrix.needsUpdate=true;nodes.current.instanceColor.needsUpdate=true;
  },[graph,dummy]);
  const inspect=e=>{e.stopPropagation();onSelect({image:artwork.image.toDataURL(),title:'AI Automation',caption:'A personal project in development · concept visualization'});};
  useFrame(({pointer},delta)=>{
    if(!exhibit.current.parent.parent.visible)return;
    if(motion)time.current+=Math.min(delta,.05);
    const t=time.current;
    network.current.rotation.y=motion?t*.08+pointer.x*.15:0;
    network.current.rotation.z=motion?Math.sin(t*.15)*.1:0;
    core.current.rotation.set(t*.1,t*.15,t*.08);
    core.current.scale.setScalar(motion?1+Math.sin(t*1.5)*.025:1);
    dummy.scale.setScalar(1);
    for(let i=0;i<18;i++){
      const [a,b]=graph.edges[(i*5)%graph.edges.length],f=(t*.19+i/18)%1;
      const start=graph.nodes[a],end=graph.nodes[b];
      dummy.position.set(start[0]+(end[0]-start[0])*f,start[1]+(end[1]-start[1])*f,start[2]+(end[2]-start[2])*f);
      dummy.updateMatrix();pulses.current.setMatrixAt(i,dummy.matrix);
    }
    pulses.current.instanceMatrix.needsUpdate=true;
  });
  return <group ref={exhibit} name="automation-network">
    <group ref={network} name="automation-node-field">
      <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[connections,3]}/></bufferGeometry><lineBasicMaterial color="#53d6dd" transparent opacity={.22} depthWrite={false} fog={false} blending={AdditiveBlending}/></lineSegments>
      <instancedMesh ref={nodes} args={[null,null,graph.nodes.length]} name="automation-nodes" frustumCulled={false}><sphereGeometry args={[1,8,8]}/><meshBasicMaterial color="white" toneMapped={false} fog={false}/></instancedMesh>
      <instancedMesh ref={pulses} args={[null,null,18]} name="automation-data-pulses" frustumCulled={false}><sphereGeometry args={[.045,8,8]}/><meshBasicMaterial color={[.8,2.8,2.6]} toneMapped={false} fog={false}/></instancedMesh>
    </group>
    <group ref={core} name="automation-core" onClick={inspect} onPointerOver={()=>{document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
      <mesh><icosahedronGeometry args={[.83,1]}/><meshStandardMaterial color="#073a43" emissive="#087d89" emissiveIntensity={.5} metalness={.8} roughness={.22} fog={false}/></mesh>
      <mesh scale={1.04}><icosahedronGeometry args={[.83,1]}/><meshBasicMaterial color={[.12,1.4,1.5]} wireframe fog={false}/></mesh>
      <mesh rotation={[.4,0,.1]}><torusGeometry args={[1.1,.018,8,96]}/><meshBasicMaterial color={[.3,2,1.9]} fog={false}/></mesh>
    </group>
    {[[0,0,.25],[.7,.25,-.35],[-.5,.8,.15]].map((rotation,i)=><mesh key={i} rotation={rotation}><torusGeometry args={[2.35+i*.11,.006,6,128]}/><meshBasicMaterial color={i===1?'#9e83d9':'#4c9baf'} transparent opacity={.5} fog={false}/></mesh>)}
    {[{p:[-3.25,.9,0],title:'CONNECT',sub:'DATA & SYSTEMS'},{p:[2.9,1.65,0],title:'REASON',sub:'AGENT INTELLIGENCE'},{p:[2.75,-1.65,0],title:'EXECUTE',sub:'REAL-WORLD ACTION'}].map(({p,title,sub},i)=><group key={title} position={p}>
      <mesh onClick={inspect}><boxGeometry args={[1.6,.7,.08]}/><meshStandardMaterial color="#0c2533" emissive="#164858" emissiveIntensity={.4} metalness={.5} roughness={.3} fog={false}/></mesh>
      <Text font="/fonts/space-grotesk-semibold.ttf" position={[0,.08,.06]} fontSize={.16} letterSpacing={.1} color="#c0f5ef">{title}</Text>
      <Text font="/fonts/space-grotesk-semibold.ttf" position={[0,-.16,.06]} fontSize={.065} letterSpacing={.1} color="#6aadb8">{sub}</Text>
    </group>)}
    <Text font="/fonts/space-grotesk-semibold.ttf" position={[0,-2.95,.1]} fontSize={.1} letterSpacing={.16} color="#67a2a9">INTELLIGENCE IN MOTION / IN DEVELOPMENT</Text>
  </group>;
}
