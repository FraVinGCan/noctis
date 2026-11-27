import { motion } from 'framer-motion'
import ShinyText from '@/components/ShinyText'
import SplitText from '@/components/SplitText'
import { useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const EASE_OUT = [0.76, 0, 0.24, 1]
const H1 = 'font-display text-[clamp(4rem,13vw,13rem)] leading-[0.9] tracking-[-0.02em] pb-[0.15em] -mb-[0.15em]'

export default function Hero({ scene = null }) {
  const loaded = useStore((s) => s.loaded)
  const rm = useStore((s) => s.reducedMotion)

  return (
    <section id="hero" className={sectionClass(rm, 'h-[100vh]')}>
      {scene}
      <div className={frameClass(rm)}>

        <div id="hero-copy" className="absolute bottom-16 left-6 md:left-10 xl:left-16 max-w-[90vw]">
          <div>
            <ShinyText
              text="Caliber N-01 · Automatic · 39 mm"
              speed={4}
              className="font-mono text-xs uppercase tracking-[0.2em]"
            />
          </div>
          {loaded && !rm ? (
            <SplitText
              text="Night, kept."
              tag="h1"
              className={H1}
              delay={45}
              duration={1.2}
              ease="expo.out"
              splitType="chars"
              from={{ opacity: 0, y: 120 }}
              to={{ opacity: 1, y: 0 }}
              threshold={0}
              rootMargin="0px"
              textAlign="left"
            />
          ) : (
            <h1 className={`${H1} ${rm ? '' : 'opacity-0'}`}>Night, kept.</h1>
          )}
          <motion.p
            className="mt-6 font-sans font-light text-lg max-w-[min(34ch,calc(100vw-8rem))] md:max-w-[34ch]"
            initial={{ opacity: 0, y: 24 }}
            animate={loaded ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
            transition={{ delay: 0.9, duration: 1.0, ease: EASE_IN }}
          >
            A slice of the night sky, set in steel and wound by your wrist. Four hundred pieces. Never again.
          </motion.p>
        </div>

        <div className="absolute bottom-16 right-6 md:right-10 xl:right-16 flex flex-col items-center gap-3">
          <span className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold">Scroll</span>
          <motion.span
            className="block w-px h-12 bg-gold"
            animate={{ scaleY: [0, 1, 1, 0], originY: [0, 0, 1, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: EASE_OUT, times: [0, 0.5, 0.5, 1] }}
          />
        </div>
      </div>
    </section>
  )
}
