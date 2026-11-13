import { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, OrbitControls, Html, ContactShadows } from '@react-three/drei';
import { Quaternion, Vector3, DoubleSide } from 'three';
import Character from './Character';
import { leafGeometry } from './geometry';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { blinkScale, windAngle } from './animation';

const purple = '#b552ff';
function Box({ position, size = [1, 1, 1], color = '#191526', radius = 0.06, glow = false, ...props }) {
  return <RoundedBox position={position} args={size} radius={radius} smoothness={3} castShadow receiveShadow {...props}><meshStandardMaterial color={color} roughness={0.48} metalness={0.18} emissive={glow ? color : '#000'} emissiveIntensity={glow ? 2.5 : 0}/></RoundedBox>;
}
function Orb({ position, scale = [1, 1, 1], color = '#e7ac94', ...props }) {
  return <mesh position={position} scale={scale} castShadow {...props}><sphereGeometry args={[1, 28, 20]}/><meshStandardMaterial color={color} roughness={0.6}/></mesh>;
}
function Ring({ position, radius, color = purple, rotation = [0, 0, 0], tube = 0.018 }) {
  return <mesh position={position} rotation={rotation}><torusGeometry args={[radius, tube, 10, 64]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={2}/></mesh>;
}
function Cable({ points, color = '#171322', radius = 0.025 }) {
  const start = new Vector3(...points[0]), end = new Vector3(...points[1]);
  const direction = end.clone().sub(start);
  return <mesh position={start.clone().add(end).multiplyScalar(0.5)} quaternion={new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize())} castShadow><cylinderGeometry args={[radius, radius, direction.length(), 10]}/><meshStandardMaterial color={color}/></mesh>;
}

function Plant({ position, scale = 1, motion }) {
  const leaves = useRef();
  const leaf = useMemo(leafGeometry, []);
  useEffect(() => () => leaf.dispose(), [leaf]);
  useFrame(({ clock }) => { leaves.current.rotation.z = motion ? windAngle(clock.elapsedTime, position[0], 0.045) : 0; });
  return <group position={position} scale={scale}>
    <mesh castShadow><cylinderGeometry args={[0.28, 0.21, 0.40, 32]}/><meshStandardMaterial color="#9a6b8f" roughness={0.8}/></mesh>
    <group ref={leaves} position={[0, 0.15, 0]}>
      {Array.from({ length: 32 }, (_, i) => { const a = i * 2.4, y = 0.12 + (i % 8) * 0.16; const x = Math.sin(a) * (0.2 + i % 3 * 0.15), z = Math.cos(a) * 0.4; return <group key={i}>
        <Cable points={[[0, 0, 0], [x, y, z]]} color="#375440" radius={0.012}/>
        <group position={[x, y, z]} rotation={[0.3, a, -Math.sin(a) * 1.2]}><mesh geometry={leaf} castShadow><meshStandardMaterial color={i % 2 ? '#355c32' : '#617d37'} roughness={0.56} side={DoubleSide}/></mesh><Cable points={[[0,0,0.008],[0,0.50,0.008]]} color="#899151" radius={0.003}/></group>
      </group>; })}
    </group>
  </group>;
}
function Robot({ motion }) {
  const robot = useRef(), eyes = useRef();
  useFrame(({ clock }) => {
    robot.current.rotation.z = motion ? Math.sin(clock.elapsedTime) * 0.04 : 0;
    eyes.current.scale.y = motion ? blinkScale(clock.elapsedTime, 1.7) : 1;
  });
  return <group ref={robot} position={[-4.1, 3.6, -0.8]} scale={0.75}>
    <Box position={[0, 0.65, 0]} size={[0.87, 0.72, 0.62]} radius={0.23} color="#c6a6d8"/>
    <Box position={[0, 0.65, 0.32]} size={[0.69, 0.47, 0.05]} radius={0.16} color="#081a2c"/>
    <group ref={eyes} position={[0, 0.68, 0.36]}>{[-1, 1].map(s => <Orb key={s} position={[s * 0.16, 0, 0]} scale={[0.07, 0.095, 0.025]} color="#72ebff"/>)}</group>
    <Box position={[0, 0.45, 0.36]} size={[0.15, 0.025, 0.02]} radius={0.009} color="#72ebff" glow/>
    <Orb position={[0, 0, 0]} scale={[0.27, 0.38, 0.24]} color="#c6a6d8"/>
    {[-1, 1].map(s => <group key={s}><Orb position={[s * 0.37, 0.05, 0]} scale={[0.1, 0.26, 0.1]} color="#c6a6d8" rotation={[0, 0, s * 0.4]}/><Orb position={[s * 0.17, -0.33, 0.07]} scale={[0.14, 0.12, 0.21]} color="#c6a6d8"/></group>)}
    <Ring position={[0, 0.08, 0.24]} radius={0.075} color="#73dfff" tube={0.012}/>
  </group>;
}

function Monitor({ tab, setTab }) {
  return <group position={[1.55, 2.38, -0.52]} scale={1.26}>
    <Box size={[3.55, 2.08, 0.17]} radius={0.08} color="#060910"/>
    <Box position={[0, 1.04, 0]} size={[3.42, 0.018, 0.03]} radius={0.008} color="#ac56ff" glow/>
    <Box position={[0, -1.21, -0.12]} size={[0.19, 0.48, 0.19]}/><Box position={[0, -1.44, 0.03]} size={[1.1, 0.07, 0.65]}/>
    <Box position={[0, 1.11, 0]} size={[0.36, 0.14, 0.12]} radius={0.03}/><Orb position={[0, 1.11, 0.07]} scale={[0.035, 0.035, 0.015]} color="#191c32"/>
    <Html transform position={[0, 0, 0.096]} distanceFactor={1.46} zIndexRange={[10, 0]}>
      <div className={`monitor-screen ${tab === 'Overview' ? 'ambient-screen' : ''}`}>
        <div className="screen-bar"><span className="dots">● ● ●</span><span>anhdev / workspace</span><span>⌘</span></div>
        <div className="screen-tabs">{['Overview', 'Projects', 'About'].map(t => <button key={t} className={tab === t ? 'selected' : ''} onClick={() => setTab(t)}>{t}</button>)}<span className="live-dot">● LIVE</span></div>
        {tab === 'Overview' ? <div className="ambient-view"><svg viewBox="0 0 950 535" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#203f74"/><stop offset=".5" stopColor="#a68bb5"/><stop offset=".75" stopColor="#efb0af"/><stop offset="1" stopColor="#596e99"/></linearGradient><radialGradient id="sun"><stop stopColor="#fff8d6"/><stop offset=".17" stopColor="#ffd7b1" stopOpacity=".85"/><stop offset="1" stopColor="#f7a7a8" stopOpacity="0"/></radialGradient><linearGradient id="mist" x2="0" y2="1"><stop stopColor="#b1adcf" stopOpacity="0"/><stop offset="1" stopColor="#9ba4d0"/></linearGradient></defs><path fill="url(#sky)" d="M0 0H950V535H0z"/><ellipse cx="570" cy="304" rx="260" ry="150" fill="url(#sun)"/><circle cx="570" cy="305" r="13" fill="#ffebbd"/>{Array.from({length:7},(_,i)=><path key={i} d={`M0 ${280+i*30} ${Array.from({length:26},(_,j)=>`L${j*40} ${280+i*27-Math.sin(j*.8+i)*22-Math.cos(j*1.9)*17}`).join(' ')} L950 535H0Z`} fill={['#566284','#4c5e80','#405779','#364c70','#2c4265','#263b5d','#1b2f4e'][i]}/>)}<path d="M0 340 Q200 440 400 360 T950 390 V535H0Z" fill="url(#mist)" opacity=".65"/><path d="M0 450 Q200 310 430 440 T950 430 V535H0Z" fill="url(#mist)" opacity=".4"/></svg><div className="ambient-caption"><span>A LITTLE CURIOSITY. ENDLESS POSSIBILITIES.</span><h2>Build something<br/><em>meaningful.</em></h2></div><button className="screen-explore" aria-label="Explore projects on monitor" onClick={()=>setTab('Projects')}>↗</button><div className="ambient-bottom"><span>ANHDEVCAPITAL / SELECTED WORK</span><span>EXPLORE PROJECTS ↗</span></div></div> : tab === 'Projects' ? <div className="screen-content projects-screen"><span className="eyebrow">SELECTED WORK / 01</span><h2>AnhDevCapital<span className="accent">.</span></h2><p>Simulation tools, reference charts,<br/>and a collection of things I learn.</p><a href="https://anhdevcapital.com/" target="_blank" rel="noreferrer">Explore the project ↗</a><div className="terminal"><span>Research. Experiment. Build.</span><br/><b>❯</b> Always a work in progress.</div></div> : <div className="screen-content"><span className="eyebrow">THE HUMAN BEHIND THE CODE</span><h2>Hello, I'm<br/><em>AnhDevCapital.</em></h2><p>Developer · AI Automation Builder<br/>Product-minded. Always curious.</p><a href="https://cv.anhdevcapital.com/" target="_blank" rel="noreferrer">View my background ↗</a></div>}
      </div>
    </Html>
  </group>;
}

function Computer({ motion }) {
  const fans = useRef();
  useFrame((_, delta) => { if (motion) fans.current.children.forEach(f => { f.rotation.z += delta * 1.3; }); });
  return <group position={[4.35, 1.85, -0.1]} scale={1.22}>
    <Box size={[0.85, 1.83, 1.02]} radius={0.07} color="#10101c"/>
    <Box position={[0, 0, 0.52]} size={[0.72, 1.65, 0.035]} radius={0.03} color="#1b1231"/>
    <group ref={fans}>{[-0.46, 0.35].map(y => <group key={y} position={[0, y, 0.56]}><Ring radius={0.28}/>{Array.from({ length: 7 }, (_, i) => <Orb key={i} position={[Math.cos(i * 0.9) * 0.14, Math.sin(i * 0.9) * 0.14, 0]} scale={[0.13, 0.045, 0.015]} rotation={[0, 0, i * 0.9]} color="#7543b5"/>)}<Orb scale={[0.07, 0.07, 0.025]} color="#242239"/></group>)}</group>
    <Box position={[0.33, 0, 0.55]} size={[0.015, 1.6, 0.02]} color="#6395ff" glow radius={0.006}/>
  </group>;
}
function Desk({ motion, tab, setTab }) {
  return <group>
    <Box position={[0.6, 0.68, 0]} size={[8.7, 0.18, 2.25]} radius={0.07} color="#31253d"/>
    <Box position={[0.6, 0.8, -0.91]} size={[8.5, 0.04, 0.025]} color={purple} glow radius={0.01}/>
    <Box position={[3.3, -0.25, 0.1]} size={[1.2, 1.7, 1.7]} radius={0.05} color="#1b1625"/>
    {[0.2, -0.3, -0.8].map(y => <Box key={y} position={[3.3, y, 0.97]} size={[1.05, 0.025, 0.025]} radius={0.01} color="#4d365f"/>)}
    <Monitor tab={tab} setTab={setTab}/><Computer motion={motion}/>
    <group position={[1.2, 0.83, 0.65]} rotation={[0.12, 0, 0]}>
      <Box size={[1.85, 0.1, 0.64]} color="#0c0a14" radius={0.04}/><Box position={[0, -0.02, 0.32]} size={[1.8, 0.025, 0.025]} color={purple} glow radius={0.01}/>
      {Array.from({ length: 56 }, (_, i) => <Box key={i} position={[-0.83 + (i % 14) * 0.128, 0.07, -0.22 + Math.floor(i / 14) * 0.14]} size={[0.10, 0.045, 0.10]} radius={0.012} color={i % 9 === 0 ? '#a766de' : '#494567'}/>)}
    </group>
    <Box position={[2.8, 0.79, 0.67]} size={[1.05, 0.012, 0.7]} radius={0.03} color="#10101c"/><Orb position={[2.8, 0.85, 0.67]} scale={[0.16, 0.10, 0.24]} color="#37334e"/>
    <group position={[-0.35, 0.98, 0.58]}><mesh castShadow><cylinderGeometry args={[0.17, 0.14, 0.4, 32]}/><meshStandardMaterial color="#35293f"/></mesh><mesh position={[0, 0.203, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.145, 32]}/><meshStandardMaterial color="#160e18"/></mesh><Ring position={[-0.18, 0, 0]} radius={0.12} color="#604875" tube={0.03}/></group>
    <group position={[3, 0.96, -0.55]}><Box size={[0.26, 0.4, 0.26]} color="#ffc48d" glow radius={0.025}/><Box position={[0, -0.2, 0]} size={[0.33, 0.08, 0.33]}/><pointLight color="#ffb780" intensity={1.2} distance={2}/></group>
  </group>;
}
function CameraRig({ explore, resetKey }) {
  const { camera, size } = useThree();
  const controls = useRef();
  useEffect(() => {
    const narrow = size.width < 760;
    const distance = narrow ? 11 : Math.max(7.4, 10.4 / camera.aspect);
    camera.position.set(0.25, 2.85, distance);
    camera.lookAt(0, 2.0, 0);
    controls.current?.target.set(0, 2.0, 0);
    controls.current?.update();
  }, [camera, size.width, size.height, resetKey]);
  return <OrbitControls ref={controls} enabled={explore} target={[0, 2, 0]} enablePan={false} minDistance={6.8} maxDistance={13} minPolarAngle={Math.PI / 3} maxPolarAngle={Math.PI / 2.1} minAzimuthAngle={-0.45} maxAzimuthAngle={0.45} enableDamping/>;
}
export default function Scene({ motion, explore, resetKey, tab, setTab }) {
  return <>
    <color attach="background" args={['#0d0b1b']}/><fog attach="fog" args={['#0d0b1b', 16, 30]}/>
    <ambientLight intensity={0.38} color="#b9b3de"/><hemisphereLight args={['#c5c5f2', '#191128', 0.8]}/>
    <directionalLight position={[-1, 5, 7]} intensity={2.8} color="#ffe0d2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.03}/>
    <rectAreaLight position={[-3, 4, 0]} rotation={[0,Math.PI/3,0]} color="#bd48ff" intensity={12} width={3} height={4}/>
    <pointLight position={[-3.4, 3.8, 0.8]} color="#bf4cff" intensity={34} distance={7}/>
    <pointLight position={[0.2, 3.5, 1.7]} color="#528aff" intensity={17} distance={7}/>
    <pointLight position={[0.8, 1.1, -1.3]} color="#b932ff" intensity={28} distance={8}/>
    <Box position={[0, -1.16, 0]} size={[22, 0.2, 18]} color="#151222" radius={0.02}/>
    <Box position={[0, 2.1, -2.05]} size={[15, 7, 0.2]} color="#17172d" radius={0.01}/>
    <Box position={[0.9, 2.6, -1.9]} size={[5.8, 4.5, 0.03]} color="#102640" radius={0.01}/>
    {Array.from({ length: 24 }, (_, i) => <Box key={i} position={[-1.8 + (i % 12) * 0.48, 0.7 + Math.floor(i / 12) * 1.3 + Math.sin(i * 7) * 0.25, -1.86]} size={[0.26, 0.8 + (i % 3) * 0.3, 0.025]} color={i % 3 ? '#192f4c' : '#243b5b'} radius={0.01}/>)}
    {[-2.1, -0.1, 1.9, 3.9].map(x => <Box key={x} position={[x, 2.6, -1.72]} size={[0.09, 4.5, 0.1]} color="#090b17" radius={0.01}/>)}
    {[0.4, 2.65, 4.85].map(y => <Box key={y} position={[0.9, y, -1.72]} size={[6.1, 0.1, 0.12]} color="#090b17" radius={0.01}/>)}
    <Box position={[-3.55, 3.28, -0.9]} size={[2.8, 0.12, 0.75]} color="#39304a"/>
    <Box position={[-3.55, 3.21, -0.6]} size={[2.7, 0.02, 0.02]} color={purple} glow radius={0.008}/>
    <Box position={[-3.8, 1.1, -1.15]} size={[2.8, 0.12, 0.65]} color="#39304a"/>
    <Robot motion={motion}/>
    {[0, 1, 2, 3].map(i => <Box key={i} position={[-3 + i * 0.14, 3.60, -1]} size={[0.11, 0.55 + i * 0.035, 0.34]} color={['#5b396e', '#8172a0', '#2e3a64', '#a97195'][i]}/>)}
    <Html transform position={[-2.6, 3.6, -1.7]} distanceFactor={2}><div className="neon-sign">&lt;/&gt;</div></Html>
    <Plant position={[-4.5, 2.6, -0.7]} scale={1.6} motion={motion}/><Plant position={[4.75, 3.1, -1.2]} scale={1.4} motion={motion}/>
    <Plant position={[-4.6, 0.96, 0]} scale={1.2} motion={motion}/>
    <Desk motion={motion} tab={tab} setTab={setTab}/><Character motion={motion}/>
    <ContactShadows position={[0, -1.05, 0]} opacity={0.55} scale={16} blur={2.5} far={6} resolution={256} frames={1}/>
    <CameraRig explore={explore} resetKey={resetKey}/>
    <EffectComposer multisampling={0}><Bloom luminanceThreshold={1.1} mipmapBlur intensity={0.55}/><Vignette offset={0.3} darkness={0.35}/></EffectComposer>
  </>;
}
