import { Suspense, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { PerformanceMonitor, useProgress } from '@react-three/drei'
import * as THREE from 'three'
import { setState, useStore } from '@/lib/store'
import Lights from './Lights'
import Watch from './Watch'
import CameraRig from './CameraRig'

const DPR_STEP = 0.25
const DPR_FLOOR = 1.25

function ProgressBridge() {
  const progress = useProgress((s) => s.progress)
  useEffect(() => { setState({ progress }) }, [progress])
  return null
}

function Warmup() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let alive = true
    const screen = gl.compileAsync(scene, camera)
    const renderTargetVariants = new THREE.WebGLRenderTarget(1, 1)
    gl.setRenderTarget(renderTargetVariants)
    const offscreen = gl.compileAsync(scene, camera)
    gl.setRenderTarget(null)
    Promise.all([screen, offscreen])
      .finally(() => renderTargetVariants.dispose())
      .catch(() => {})
      .then(() => {
        if (!alive) return
        scene.traverse((o) => {
          const mats = o.material ? [].concat(o.material) : []
          mats.forEach((m) => Object.values(m).forEach((v) => { if (v?.isTexture) gl.initTexture(v) }))
        })
        setState({ sceneReady: true })
        requestAnimationFrame(() => invalidate())
      })
    return () => { alive = false }
  }, [gl, scene, camera, invalidate])
  return null
}

export default function Experience() {
  const sceneReady = useStore((s) => s.sceneReady)
  const webglVisible = useStore((s) => s.webglVisible)
  const reducedMotion = useStore((s) => s.reducedMotion)
  const isMobile = useStore((s) => s.isMobile)
  const maxDpr = isMobile ? 1.5 : 1.75
  const [level, setLevel] = useState(maxDpr)
  const ceiling = Math.min(level, maxDpr)

  return (
    <div id="webgl" className={`${reducedMotion ? 'absolute' : 'fixed'} inset-0 z-0 pointer-events-none`} aria-hidden="true">
      <ProgressBridge />
      <Canvas
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
        dpr={[1, ceiling]}
        camera={{ fov: 30, near: 0.1, far: 60, position: [0, 0.6, 18] }}
        frameloop={!sceneReady ? 'never' : reducedMotion ? 'demand' : webglVisible ? 'always' : 'never'}>
        <fog attach="fog" args={['#05060A', 18, 34]} />
        <PerformanceMonitor
          onIncline={() => setLevel((l) => Math.min(maxDpr, l + DPR_STEP))}
          onDecline={() => setLevel((l) => Math.max(DPR_FLOOR, l - DPR_STEP))}
        />
        <Suspense fallback={null}>
          <Lights />
          <Watch />
          <CameraRig />
          <Warmup />
        </Suspense>
      </Canvas>
    </div>
  )
}
