import { motion } from 'framer-motion'
import SplitText from '@/components/SplitText'
import ScrollReveal from '@/components/ScrollReveal'
import { useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const H2 = 'mt-4 font-display text-[clamp(2.5rem,6vw,6rem)] leading-[0.95] tracking-[-0.015em] pb-[0.15em] -mb-[0.15em]'
const BODY = 'Copper crystals suspended in deep blue glass catch light the way the sky holds stars. No two dials share a constellation, so each one is matched to its owner by hand.'
const BODY_CLASS = 'font-sans font-light text-xl md:text-2xl leading-snug text-ink'

export default function Dial() {
  const rm = useStore((s) => s.reducedMotion)
  const active = useStore((s) => s.activeSection === 'dial') || rm

  return (
    <section id="dial" className={sectionClass(rm, 'h-[200vh]')}>
      <div className={frameClass(rm)}>

        <div className={`${rm ? 'relative py-24' : 'absolute inset-x-0 bottom-16 md:bottom-auto md:top-1/2 md:-translate-y-1/2'} px-6 md:px-10 xl:px-16 grid grid-cols-12 gap-6`}>
          <div className="col-span-12 md:col-span-5">
            <motion.p
              className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold"
              initial={{ opacity: 0, x: -12 }}
              animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: 0.6, ease: EASE_IN }}
            >
              01 — The Dial
            </motion.p>
            {rm ? (
              <h2 className={H2}>Aventurine, cut at 0.4 mm.</h2>
            ) : (
              <SplitText
                text="Aventurine, cut at 0.4 mm."
                tag="h2"
                splitType="words"
                delay={60}
                duration={1.0}
                ease="power3.out"
                from={{ opacity: 0, y: 40 }}
                to={{ opacity: 1, y: 0 }}
                threshold={0.2}
                rootMargin="-10% 0px"
                textAlign="left"
                className={H2}
              />
            )}
            <div className="mt-6">
              {rm ? (
                <p className={`max-w-[34ch] ${BODY_CLASS}`}>{BODY}</p>
              ) : (
                <ScrollReveal
                  baseOpacity={0.1}
                  enableBlur={true}
                  baseRotation={3}
                  blurStrength={4}
                  rotationEnd="bottom bottom"
                  wordAnimationEnd="bottom bottom"
                  containerClassName="max-w-[34ch]"
                  textClassName={BODY_CLASS}
                >
                  {BODY}
                </ScrollReveal>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
