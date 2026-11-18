import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment,Lightformer,Text,useTexture } from '@react-three/drei';
import { Photograph } from './WorkImage';

export default function CapitalSculpture({ logo,artwork,motion,onSelect }) {
  const exhibit=useRef(),sculpture=useRef(),orbit=useRef(),time=useRef(0);
  const screenshots=useTexture(['/images/journey/capital-home.png','/images/journey/capital-dca.png','/images/journey/capital-plans.png','/images/journey/capital-dashboard.jpg']);
  useFrame(({pointer},delta)=>{
    if(!exhibit.current.parent.parent.visible)return;
    if(motion)time.current+=Math.min(delta,.05);
    sculpture.current.rotation.y=motion?Math.sin(time.current*.2)*.16+pointer.x*.15:0;
    sculpture.current.position.y=motion?Math.sin(time.current*.45)*.08:0;
    orbit.current.rotation.z=motion?time.current*.06:0;
  });
  return <group ref={exhibit} name="capital-sculpture">
    <Environment resolution={64} frames={1}>
      <Lightformer intensity={4} position={[0,5,3]} scale={[8,3,1]}/>
      <Lightformer intensity={3} color="#ffc47c" position={[-5,0,2]} rotation={[0,Math.PI/2,0]} scale={[5,8,1]}/>
      <Lightformer intensity={2} color="#a0b8ff" position={[5,1,-3]} rotation={[0,-Math.PI/2,0]} scale={[4,6,1]}/>
    </Environment>
    <group ref={sculpture} name="capital-gold-object">
      <mesh rotation={[0,.2,0]}><torusGeometry args={[1.72,.21,32,128]}/><meshStandardMaterial color="#d89b43" metalness={1} roughness={.19} fog={false}/></mesh>
      <mesh rotation={[.65,-.4,.3]}><torusGeometry args={[2.12,.045,16,128]}/><meshStandardMaterial color="#f5d293" metalness={1} roughness={.12} fog={false}/></mesh>
      <mesh position={[0,0,-.25]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[1.65,1.65,.25,96]} /><meshStandardMaterial color="#231b19" metalness={.85} roughness={.28} fog={false}/></mesh>
      <mesh position={[0,0,.08]} onClick={e=>{e.stopPropagation();onSelect({image:artwork.image.toDataURL(),title:'Anh Dev Capital',caption:'Personal platform · visual identity study'});}} onPointerOver={()=>{document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
        <planeGeometry args={[2.8,2.8]}/><meshBasicMaterial map={logo} transparent toneMapped={false} fog={false}/>
      </mesh>
    </group>
    <group ref={orbit} rotation={[.15,.25,0]} name="capital-orbit">
      {[0,1,2].map(i=><group key={i} position={[Math.cos(i*2.094)*3,Math.sin(i*2.094)*2.2,-.5]}>
        <mesh><octahedronGeometry args={[.15,0]}/><meshStandardMaterial color="#f4c576" metalness={.9} roughness={.15} fog={false}/></mesh>
      </group>)}
    </group>
    <group position={[0,-2.35,.25]}><Text font="/fonts/space-grotesk-semibold.ttf" fontSize={.21} letterSpacing={.16} color="#ffe0a4" anchorX="center">ANH DEV CAPITAL</Text><Text font="/fonts/space-grotesk-semibold.ttf" position={[0,-.36,0]} fontSize={.095} letterSpacing={.12} color="#b69a74" anchorX="center">SIMULATION / RESEARCH / NOTES</Text></group>
    {screenshots.map((texture,index)=><Photograph key={texture.uuid} texture={texture} width={2.5} height={2.5*texture.image.height/texture.image.width} position={[[-3,1.1,.3],[3,1.1,.3],[-3,-1.1,.3],[3,-1.1,.3]][index]} rotation={index===1?-.06:.04} name={`capital-preview-${index}`} onSelect={photo=>onSelect({...photo,title:['Anh Dev Capital / Homepage','Anh Dev Capital / DCA simulation','Anh Dev Capital / Plans','Anh Dev Capital / Dashboard'][index],caption:'Anh Dev Capital · product screenshot'})}/>)}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-2.95,0]}><ringGeometry args={[2.6,3.3,96]}/><meshStandardMaterial color="#6e4a27" metalness={.9} roughness={.25} fog={false}/></mesh>
  </group>;
}
