import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, Html } from '@react-three/drei';
import { headGeometry, taperedCurve } from './geometry';
import { blinkScale, windAngle } from './animation';

const skin = '#d9aa91';
function Curve({ points, radii = [0.02,0.02], color = '#17131f', roughness = 0.5, ...props }) {
  const geometry = useMemo(() => taperedCurve(points, radii), [JSON.stringify(points), JSON.stringify(radii)]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} castShadow {...props}><meshStandardMaterial color={color} roughness={roughness}/></mesh>;
}
function Soft({ position, scale, color, ...props }) {
  return <mesh position={position} scale={scale} castShadow {...props}><sphereGeometry args={[1,48,32]}/><meshStandardMaterial color={color} roughness={color === skin ? 0.58 : 0.86}/></mesh>;
}
function Glasses() {
  return <group position={[0,0.045,0.414]}>
    {[-1,1].map(s => <group key={s} position={[s*0.213,0,0]}>
      <Curve points={[[-0.17,0.095,-0.025],[-0.17,-0.065,0],[-0.12,-0.135,0.005],[0.08,-0.14,0.005],[0.17,-0.07,-0.008],[0.17,0.095,-0.025],[0,0.12,-0.005],[-0.17,0.095,-0.025]]} radii={[0.012,0.012]} color="#211925"/>
      <mesh position={[0,-0.013,-0.008]} scale={[0.168,0.125,0.015]}><sphereGeometry args={[1,32,24]}/><meshPhysicalMaterial color="#c0c9f3" transparent opacity={0.075} roughness={0.08} metalness={0.15} depthWrite={false}/></mesh>
    </group>)}
    <Curve points={[[-0.05,0.04,0],[0,0.065,0.022],[0.05,0.04,0]]} radii={[0.012,0.012]}/>
    {[-1,1].map(s => <Curve key={s} points={[[s*0.39,0.06,-0.03],[s*0.46,0.075,-0.15],[s*0.46,0.04,-0.32]]} radii={[0.014,0.01]}/>)}
  </group>;
}
function Eyes({ motion }) {
  const lids = useRef();
  useFrame(({clock}) => { lids.current.scale.y = motion ? blinkScale(clock.elapsedTime) : 1; });
  return <group ref={lids} position={[0,0.055,0]}>
    {[-1,1].map(s => <group key={s} position={[s*0.205,0,0.356]} rotation={[0,s*0.12,s*-0.04]}>
      <Soft position={[0,0,0]} scale={[0.122,0.067,0.035]} color="#d6c8bd"/>
      <Soft position={[0.005,0,0.026]} scale={[0.053,0.059,0.016]} color="#4d2e22"/>
      <Soft position={[0.005,0,0.039]} scale={[0.026,0.035,0.009]} color="#0e0a0d"/>
      <Soft position={[-0.009,0.02,0.046]} scale={[0.013,0.013,0.004]} color="#ffffff"/>
      <Curve points={[[-0.123,0,0],[0,0.067,0.025],[0.123,0,0]]} radii={[0.009,0.014,0.007]} color="#72493e"/>
      <Curve points={[[-0.123,-0.003,0],[0,-0.06,0.02],[0.123,0,0]]} radii={[0.004,0.008,0.004]} color="#b67e6a"/>
    </group>)}
  </group>;
}
function Hair({ motion }) {
  const group = useRef();
  useFrame(({clock}) => { group.current.rotation.z = motion ? windAngle(clock.elapsedTime,0,0.012) : 0; });
  const locks = useMemo(() => Array.from({length:40},(_,i) => {
    const t = i/39, x = -0.49+t*0.98, sweep = x < 0.15 ? -1 : 1;
    return [[x*0.75,0.52,-0.06],[x+sweep*0.11,0.65+Math.sin(t*5)*0.06,0.03],[x+sweep*0.17,0.52,0.27],[x+sweep*0.11,0.29+Math.sin(t*8)*0.10,0.37],[x+sweep*0.03,0.22+Math.sin(t*9)*0.12,0.32]];
  }),[]);
  return <group ref={group}>
    <Soft position={[0,0.35,-0.12]} scale={[0.49,0.35,0.36]} color="#13101b"/>
    <Soft position={[0,0.11,-0.22]} scale={[0.455,0.43,0.22]} color="#12101a"/>
    {locks.map((points,i) => <Curve key={i} points={points} radii={[0.035,0.045,0.032,0.001]} color={i%4===0?'#282033':'#18131f'} roughness={0.43}/>)}
    {locks.filter((_,i)=>i%2===0).map((p,i) => <Curve key={`fine-${i}`} points={p.map(([x,y,z])=>[x+0.011,y+0.025,z+0.032])} radii={[0.004,0.008,0.003,0.0005]} color="#3a2944" roughness={0.38}/>)}
    {[-1,1].map(s => <group key={s}>{Array.from({length:8},(_,i)=><Curve key={i} points={[[s*0.39,0.39,-0.14+i*0.035],[s*0.49,0.18,-0.12+i*0.035],[s*0.44,-0.11,-0.07+i*0.022]]} radii={[0.035,0.027,0.001]} color="#1c1625"/>)}</group>)}
  </group>;
}
function Hand() {
  return <group position={[0.55,2.13,0.55]} rotation={[0.15,0.08,-0.2]}>
    <Soft position={[0,-0.02,0]} scale={[0.13,0.18,0.075]} color={skin}/>
    {[0,1,2,3].map(i => <Curve key={i} points={[[0.07-i*0.055,0.04,0],[0.09-i*0.055,0.18-i*0.016,0.015],[0.02-i*0.05,0.23-i*0.018,0.07],[-0.025-i*0.042,0.16-i*0.012,0.09]]} radii={[0.032,0.028,0.024,0.017]} color={skin}/>)}
    <Curve points={[[-0.1,-0.05,0],[-0.17,0.03,0.03],[-0.18,0.12,0.02]]} radii={[0.045,0.035,0.023]} color={skin}/>
  </group>;
}
function Headphones() {
  return <group position={[0,1.72,0.20]} rotation={[0.20,0,-0.07]}>
    <Curve points={[[-0.48,0.01,0.12],[-0.45,0.26,-0.2],[0,0.4,-0.31],[0.45,0.26,-0.2],[0.48,0.01,0.12]]} radii={[0.052,0.055,0.052]} color="#181723"/>
    {[-1,1].map(s=><group key={s} position={[s*0.47,0,0.14]} rotation={[0,s*0.3,0]}>
      <Soft scale={[0.20,0.28,0.13]} color="#11121c"/><Soft position={[0,0,0.09]} scale={[0.176,0.25,0.065]} color="#2c263b"/>
      <mesh position={[0,0,0.15]} scale={[0.79,1,1]}><torusGeometry args={[0.215,0.009,8,64]}/><meshStandardMaterial color="#d7a8ff" emissive="#a43dff" emissiveIntensity={4}/></mesh>
      <Html transform position={[0,0,0.16]} distanceFactor={0.5}><span className="headphone-logo">&lt;/&gt;</span></Html>
    </group>)}
  </group>;
}
export default function Character({motion}) {
  const body = useRef();
  const head = useMemo(headGeometry,[]);
  useEffect(()=>()=>head.dispose(),[head]);
  useFrame(({clock})=>{ body.current.position.y = motion?Math.sin(clock.elapsedTime*1.2)*0.008:0; });
  return <group position={[-2.15,-0.10,1.15]} rotation={[0,0.04,-0.015]} scale={1.21}>
    <group position={[-0.12,1.22,-0.43]} rotation={[0.10,0,-0.10]}>
      <RoundedBox args={[1.62,2.47,0.25]} radius={0.26} smoothness={6} castShadow><meshStandardMaterial color="#15131d" roughness={0.6}/></RoundedBox>
      <Curve points={[[-0.73,-1.12,0.14],[-0.77,0.46,0.14],[-0.58,1.15,0.14],[0,1.23,0.14],[0.58,1.15,0.14],[0.77,0.46,0.14],[0.73,-1.12,0.14]]} radii={[0.012,0.012]} color="#a159c8"/>
      {[-1,1].map(s=><Soft key={s} position={[s*0.62,-0.04,0.18]} scale={[0.19,0.87,0.12]} color="#211a2c"/>)}
    </group>
    <group ref={body}>
      <Soft position={[0,0.88,0.02]} scale={[0.74,0.87,0.43]} color="#252032"/>
      <Soft position={[0,1.58,-0.015]} scale={[0.50,0.27,0.38]} color="#32273e"/>
      <Curve points={[[-0.43,1.58,0.19],[-0.36,1.76,0.05],[0,1.83,-0.05],[0.39,1.72,0.05],[0.45,1.53,0.21]]} radii={[0.09,0.11,0.09]} color="#2e243b"/>
      <Soft position={[0,1.88,0.04]} scale={[0.185,0.28,0.18]} color={skin}/>
      <group position={[0,2.46,0.10]} rotation={[0,-0.04,-0.12]}>
        <mesh geometry={head} castShadow><meshPhysicalMaterial vertexColors roughness={0.54} clearcoat={0.04}/></mesh>
        {[-1,1].map(s=><group key={s}><Soft position={[s*0.455,-0.035,-0.015]} scale={[0.087,0.145,0.067]} color={skin}/><Soft position={[s*0.485,-0.025,0.036]} scale={[0.04,0.083,0.016]} color="#b87d72"/>
          <Curve points={[[s*0.09,0.20,0.37],[s*0.20,0.24,0.37],[s*0.33,0.21,0.31]]} radii={[0.013,0.024,0.008]} color="#34242a"/>
        </group>)}
        <Eyes motion={motion}/><Glasses/><Hair motion={motion}/>
        <Curve points={[[-0.13,-0.29,0.364],[0,-0.32,0.389],[0.13,-0.28,0.365]]} radii={[0.005,0.012,0.004]} color="#9e635f"/>
        <Curve points={[[-0.09,-0.325,0.37],[0,-0.345,0.38],[0.09,-0.318,0.37]]} radii={[0.006,0.015,0.005]} color="#c28a7e"/>
      </group>
      <Curve points={[[-0.55,1.43,0],[-0.78,1.15,0.1],[-0.86,0.61,0.30],[-0.56,0.32,0.58]]} radii={[0.27,0.28,0.23,0.19]} color="#292136"/>
      <Curve points={[[0.56,1.43,0],[0.78,1.11,0.15],[0.86,0.73,0.37],[0.81,1.22,0.61]]} radii={[0.27,0.26,0.22,0.19]} color="#292136"/>
      <Curve points={[[0.81,1.21,0.61],[0.71,1.54,0.59],[0.57,1.99,0.55]]} radii={[0.155,0.14,0.105]} color={skin}/>
      <Hand/>
      <group position={[0.69,1.61,0.60]} rotation={[0,0,0.32]}><RoundedBox args={[0.29,0.15,0.22]} radius={0.05}><meshStandardMaterial color="#151b28"/></RoundedBox><RoundedBox position={[0,0,0.12]} args={[0.19,0.13,0.024]} radius={0.03}><meshStandardMaterial color="#365068" metalness={0.7} roughness={0.23}/></RoundedBox></group>
      <Headphones/>
      <Curve points={[[-0.16,1.57,0.42],[-0.19,1.22,0.46],[-0.15,0.93,0.46]]} radii={[0.012,0.012]} color="#65516e"/>
      <Curve points={[[0.16,1.57,0.42],[0.2,1.20,0.46],[0.23,1.01,0.46]]} radii={[0.012,0.012]} color="#65516e"/>
      {Array.from({length:9},(_,i)=><Curve key={i} points={[[-0.56+i*0.12,0.32,0.3],[-0.47+i*0.10,0.57,0.43],[-0.40+i*0.09,0.87,0.44]]} radii={[0.004,0.014,0.001]} color="#33273f"/>)}
      <Html transform position={[0.24,1.02,0.43]} distanceFactor={0.65}><div className="hoodie-logo">&lt;/&gt;<small>anhdevcapital</small></div></Html>
      <Soft position={[-0.38,-0.05,0.65]} scale={[0.40,0.29,0.91]} color="#211c2c" rotation={[0,0.16,0]}/>
      <Soft position={[0.45,-0.16,0.73]} scale={[0.44,0.34,0.92]} color="#211c2c" rotation={[0,-0.18,-0.08]}/>
    </group>
    {[-1,1].map(s=><RoundedBox key={s} position={[s*0.93,0.43,0.42]} args={[0.3,0.17,0.8]} radius={0.08} castShadow><meshStandardMaterial color="#292333" roughness={0.4}/></RoundedBox>)}
  </group>;
}
