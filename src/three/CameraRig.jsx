import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getState } from '@/lib/store'
import { rig, pointer } from './rig'

const isTouch = () => window.matchMedia('(pointer: coarse)').matches

export default function CameraRig() {
  const p = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame(({ camera, gl }, delta) => {
    const { isMobile, reducedMotion } = getState()
    const parallax = !isMobile && !reducedMotion && !isTouch()
    const d = THREE.MathUtils.damp
    p.current.x = d(p.current.x, parallax ? pointer.x : 0, 3, delta)
    p.current.y = d(p.current.y, parallax ? pointer.y : 0, 3, delta)

    const az = rig.az + p.current.x * 0.04
    const el = rig.el + p.current.y * 0.02
    camera.position.set(
      rig.tx + rig.r * Math.cos(el) * Math.sin(az),
      rig.ty + rig.r * Math.sin(el),
      rig.tz + rig.r * Math.cos(el) * Math.cos(az),
    )
    camera.lookAt(rig.tx, rig.ty, rig.tz)

    if (camera.fov !== rig.fov) {
      camera.fov = rig.fov
      camera.updateProjectionMatrix()
    }

    gl.toneMappingExposure = rig.exposure
  })

  return null
}
