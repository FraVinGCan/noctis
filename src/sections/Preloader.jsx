import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setState, useStore } from '@/lib/store'
import { playIntro } from '@/lib/timeline'

const EASE_IN = [0.22, 1, 0.36, 1]
const EASE_OUT = [0.76, 0, 0.24, 1]

export default function Preloader() {
  const loadProgress = useStore((s) => s.progress)
  const sceneReady = useStore((s) => s.sceneReady)
  const webgl = useStore((s) => s.webgl)
  const progress = webgl ? loadProgress : 100
  const ready = webgl ? sceneReady : true
  const [fontsReady, setFontsReady] = useState(false)
  const [minTime, setMinTime] = useState(false)

  useEffect(() => {
    let alive = true
    document.fonts.ready.then(() => alive && setFontsReady(true))
    const t = setTimeout(() => setMinTime(true), 1200)
    return () => { alive = false; clearTimeout(t) }
  }, [])

  const show = !(progress === 100 && ready && fontsReady && minTime)

  return (
    <AnimatePresence onExitComplete={() => { setState({ loaded: true }); playIntro() }}>
      {show && (
        <motion.div
          key="preloader"
          className="fixed inset-0 z-[60] bg-night flex flex-col items-center justify-center"
          initial={{ clipPath: 'inset(0 0 0 0)' }}
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 1.1, ease: EASE_OUT }}
        >
          <p className="font-display text-6xl tracking-[0.3em]">NOCTIS</p>
          <p className="mt-4 font-mono text-xs text-muted" aria-live="polite">
            {String(Math.round(progress)).padStart(3, '0')}
          </p>
          <motion.div
            className="absolute bottom-16 h-px w-40 bg-gold origin-left"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: progress / 100 }}
            transition={{ duration: 0.4, ease: EASE_IN }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
