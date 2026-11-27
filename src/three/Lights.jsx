import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { rig } from './rig'

export default function Lights() {
  const sweep = useRef(null)

  useFrame(() => {
    if (sweep.current) sweep.current.position.x = rig.spotX
  })

  return (
    <>
      <ambientLight intensity={0.05} />
      <Environment resolution={1024} frames={1}>
        <Lightformer form="rect" intensity={3} color="#FFFFFF" position={[0, 5, -6]} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#9FB4FF" position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[6, 1, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#FFD9A0" position={[6, 0, 2]} rotation-y={-Math.PI / 2} scale={[6, 0.6, 1]} />
        <Lightformer form="ring" intensity={0.8} color="#FFFFFF" position={[0, 0, 8]} scale={3} />
      </Environment>
      <spotLight
        ref={sweep}
        name="sweep"
        color="#FFF4E0"
        intensity={60}
        angle={0.35}
        penumbra={0.8}
        distance={30}
        decay={2}
        position={[rig.spotX, 4, 6]}
        castShadow={false}
      />
    </>
  )
}
