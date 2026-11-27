import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF, MeshTransmissionMaterial, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { getState, useStore } from '@/lib/store'
import { rig, scroll } from './rig'

const PARTS = {
  Crystal: { offset: 3.2, group: 0 },
  Bezel: { offset: 2.4, group: 1 },
  HandHour: { offset: 1.5, group: 2 },
  HandMinute: { offset: 1.7, group: 2 },
  HandSeconds: { offset: 1.9, group: 2 },
  Dial: { offset: 1.0, group: 3 },
  Indices: { offset: 1.0, group: 3 },
  Movement: { offset: -1.2, group: 4 },
  Jewels: { offset: -1.2, group: 4 },
  GearTrain: { offset: -1.7, group: 4 },
  Balance: { offset: -1.7, group: 4 },
  Rotor: { offset: -2.3, group: 5 },
  Caseback: { offset: -3.0, group: 6 },
}

const GEAR_SPEED = { Gear1: 0.2, Gear2: -0.35, Gear3: 0.6, Gear4: -1.1 }
const TAU = Math.PI * 2

useGLTF.preload('/models/noctis-n01.glb', '/draco/')

export default function Watch() {
  const { scene, nodes, materials } = useGLTF('/models/noctis-n01.glb', '/draco/')
  const isMobile = useStore((s) => s.isMobile)
  const reducedMotion = useStore((s) => s.reducedMotion)
  const introDone = useStore((s) => s.introDone)
  const finish = useStore((s) => s.finish)
  const invalidate = useThree((s) => s.invalidate)

  const outer = useRef(null)
  const spin = useRef(null)
  const crystal = useRef(null)
  const sparkles = useRef(null)
  const spinAngle = useRef(0)
  const lifts = useRef(new Array(7).fill(0))
  const lastSparkle = useRef(-1)

  // Crystal is re-rendered as an R3F mesh so its material can be replaced.
  const crystalNode = nodes.Crystal
  useLayoutEffect(() => {
    crystalNode.visible = false
    return () => { crystalNode.visible = true }
  }, [crystalNode])

  // Hands and indices draw in the transparent pass, after the crystal (which
  // writes no depth), so they stay sharp; opaque parts still occlude them.
  useLayoutEffect(() => {
    const sharp = [materials.BlueSteel, materials.GoldIndex]
    sharp.forEach((m) => { m.transparent = true; m.needsUpdate = true })
    return () => sharp.forEach((m) => { m.transparent = false; m.needsUpdate = true })
  }, [materials])

  // Native transmission renders white on a transparent canvas, so the caseback
  // window uses see-through glass instead.
  useLayoutEffect(() => {
    const glass = materials.Sapphire
    Object.assign(glass, { transmission: 0, transparent: true, opacity: 0.18, roughness: 0.02, metalness: 0, depthWrite: false })
    glass.needsUpdate = true
  }, [materials])

  useEffect(() => {
    if (!reducedMotion) return undefined
    let interval
    const timeout = setTimeout(() => {
      invalidate(2)
      interval = setInterval(() => invalidate(2), 60000)
    }, 60000 - (Date.now() % 60000))
    return () => { clearTimeout(timeout); clearInterval(interval) }
  }, [reducedMotion, invalidate])

  // On demand, rig and finish changes need a render; two frames because the
  // crystal's transmission buffer lags one.
  useEffect(() => {
    if (!reducedMotion) return
    materials.Steel.roughness = finish === 'blasted' ? 0.55 : 0.18
    invalidate(2)
  }, [reducedMotion, introDone, finish, materials, invalidate])

  const parts = useMemo(() => Object.entries(PARTS).map(([name, p]) => ({
    name, ...p, node: nodes[name], base: nodes[name].position.z,
  })), [nodes])

  useFrame((state, delta) => {
    const { activePart, finish } = getState()
    const d = THREE.MathUtils.damp

    if (outer.current) outer.current.rotation.set(rig.rotX, rig.rotY, 0)

    for (let g = 0; g < 7; g++) {
      const target = rig.explode > 0.5 && g === activePart ? 0.3 : 0
      lifts.current[g] = d(lifts.current[g], target, 6, delta)
    }
    for (const p of parts) {
      const obj = p.name === 'Crystal' ? crystal.current : p.node
      if (obj) obj.position.z = p.base + p.offset * rig.explode + lifts.current[p.group]
    }

    const now = new Date()
    const s = now.getSeconds() + Math.floor(now.getMilliseconds() / 125) / 8
    const m = now.getMinutes() + s / 60
    const h = (now.getHours() % 12) + m / 60
    nodes.HandSeconds.rotation.z = -(s / 60) * TAU
    nodes.HandMinute.rotation.z = -(m / 60) * TAU
    nodes.HandHour.rotation.z = -(h / 12) * TAU

    nodes.Balance.rotation.z = Math.sin(state.clock.elapsedTime * TAU * 4) * 1.2
    for (const name in GEAR_SPEED) nodes[name].rotation.z += delta * GEAR_SPEED[name]
    nodes.Rotor.rotation.z += delta * 0.15 + scroll.velocity * 0.004

    if (rig.idleSpin < 0.01) {
      spinAngle.current = d(spinAngle.current, Math.round(spinAngle.current / TAU) * TAU, 4, delta)
    } else {
      spinAngle.current += delta * 0.25 * rig.idleSpin
    }
    if (spin.current) spin.current.rotation.y = spinAngle.current

    if (!reducedMotion) materials.Steel.roughness = d(materials.Steel.roughness, finish === 'blasted' ? 0.55 : 0.18, 6, delta)

    const op = rig.sparkle * 0.6
    if (sparkles.current && op !== lastSparkle.current) {
      const attr = sparkles.current.geometry.attributes.opacity
      if (attr) {
        attr.array.fill(op)
        attr.needsUpdate = true
        lastSparkle.current = op
      }
    }
  })

  return (
    <group ref={outer} rotation={[rig.rotX, rig.rotY, 0]}>
      <group ref={spin}>
        <primitive object={scene} />
        <mesh
          ref={crystal}
          name="CrystalRuntime"
          geometry={crystalNode.geometry}
          position={crystalNode.position.toArray()}
        >
          {isMobile ? (
            <meshPhysicalMaterial transparent opacity={0.15} roughness={0.05} ior={1.77} metalness={0} depthWrite={false} />
          ) : (
            <MeshTransmissionMaterial samples={6} resolution={512}
              thickness={0.14} ior={1.77} chromaticAberration={0.03}
              anisotropy={0.1} distortion={0} roughness={0.02}
              backside={false} transmission={1} depthWrite={false} />
          )}
        </mesh>
        {!isMobile && (
          <Sparkles ref={sparkles} count={60} scale={[3, 3, 0.05]} size={1.2}
            speed={0.15} color="#F3D9A4" position={[0, 0, 0.36]} opacity={0} />
        )}
      </group>
    </group>
  )
}
