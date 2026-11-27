import { lazy, Suspense } from 'react'
import { MotionConfig } from 'framer-motion'
import Particles from '@/components/Particles'
import Preloader from '@/sections/Preloader'
import Nav from '@/sections/Nav'
import Hero from '@/sections/Hero'
import Dial from '@/sections/Dial'
import Movement from '@/sections/Movement'
import Case from '@/sections/Case'
import Atelier from '@/sections/Atelier'
import Edition from '@/sections/Edition'
import Footer from '@/sections/Footer'
import ReserveDialog from '@/sections/ReserveDialog'
import { useStore } from '@/lib/store'

const Experience = lazy(() => import('@/three/Experience'))

const GOLD = ['#C9A46A', '#F3D9A4', '#E3B964']

export default function App() {
  const reducedMotion = useStore((s) => s.reducedMotion)
  const webgl = useStore((s) => s.webgl)
  const webglVisible = useStore((s) => s.webglVisible)
  const scene = webgl ? <Suspense fallback={null}><Experience /></Suspense> : null

  return (
    <MotionConfig reducedMotion="user">
      <Preloader />

      <img
        src="/images/nightfield.webp"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover z-0 opacity-85 pointer-events-none"
      />

      {webgl && (
        <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
          <Particles
            particleCount={170}
            particleBaseSize={90}
            speed={0.07}
            glow={0.6}
            twinkle={0.38}
            opacity={0.82}
            particleColors={GOLD}
            particleSpread={12}
            alphaParticles={true}
            sizeRandomness={1}
            moveParticlesOnHover={true}
            particleHoverFactor={0.2}
            hoverEffect="parallax"
            clickBurst={false}
            intro={false}
            connections={false}
            pixelRatio={1}
            paused={!webglVisible}
          />
        </div>
      )}

      {!reducedMotion && scene}

      {/* One legibility gradient for every sticky frame, so there are no seams between frames. */}
      <div className="fixed inset-x-0 bottom-0 h-1/2 z-0 pointer-events-none bg-linear-to-t from-night/85 to-transparent" aria-hidden="true" />
      <Nav />
      <main id="story" className="relative z-10">
        <Hero scene={reducedMotion ? scene : null} />
        <Dial />
        <Movement />
        <Case />
        <Atelier />
        <Edition />
      </main>
      <Footer />
      <ReserveDialog />
    </MotionConfig>
  )
}
