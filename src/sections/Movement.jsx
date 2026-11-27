import { AnimatePresence, motion } from 'framer-motion'
import SplitText from '@/components/SplitText'
import DecryptedText from '@/components/DecryptedText'
import { useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const EASE_OUT = [0.76, 0, 0.24, 1]
const H2 = 'mt-4 font-display text-[clamp(2.5rem,6vw,6rem)] leading-[0.95] tracking-[-0.015em] pb-[0.15em] -mb-[0.15em]'
const H3 = 'font-mono text-sm uppercase tracking-[0.2em]'
const DETAIL = 'mt-2 font-sans font-light text-lg text-muted'

const CAPTIONS = [
  ['Sapphire crystal', 'Double-domed, anti-reflective on both faces.'],
  ['Bezel', '316L steel, polished to a mirror.'],
  ['Hands', 'Blued by hand at 290 °C.'],
  ['Dial', 'Aventurine glass on a brass base.'],
  ['Caliber N-01', '28 jewels, 28,800 vph, 72-hour reserve.'],
  ['Rotor', '22k gold, engraved with the night of your choosing.'],
  ['Caseback', 'Sapphire exhibition window, screw-down.'],
]

export default function Movement() {
  const rm = useStore((s) => s.reducedMotion)
  const active = useStore((s) => s.activeSection === 'movement') || rm
  const activePart = useStore((s) => s.activePart)
  const [title, detail] = CAPTIONS[activePart]

  return (
    <section id="movement" className={sectionClass(rm, 'h-[300vh]')}>
      <div className={frameClass(rm)}>

        <div className={`${rm ? 'relative pt-24 px-6 md:px-10 xl:px-16' : 'absolute top-24 left-6 md:left-10 xl:left-16'} max-w-[min(90vw,44rem)]`}>
          <motion.p
            className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold"
            initial={{ opacity: 0, x: -12 }}
            animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
            transition={{ duration: 0.6, ease: EASE_IN }}
          >
            02 — The Movement
          </motion.p>
          {rm ? (
            <h2 className={H2}>Twenty-eight jewels. Seventy-two hours.</h2>
          ) : (
            <SplitText
              text="Twenty-eight jewels. Seventy-two hours."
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
          <p className="mt-6 font-sans font-light text-lg max-w-[34ch]">
            Open the case and the night keeps going. Every component is finished by hand, including the ones you will never see.
          </p>
        </div>

        {rm ? (
          <ol className="relative px-6 md:px-10 xl:px-16 py-16 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {CAPTIONS.map(([t, d]) => (
              <li key={t} className="border-l border-gold pl-5">
                <h3 className={H3}>{t}</h3>
                <p className={DETAIL}>{d}</p>
              </li>
            ))}
          </ol>
        ) : (
          <>
            <motion.div
              className="absolute bottom-16 left-6 md:left-10 xl:left-16 w-[calc(100vw-8rem)] md:w-[min(90vw,28rem)] border-l border-gold pl-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: active ? 1 : 0 }}
              transition={{ duration: 0.5, ease: EASE_IN }}
              aria-live="polite"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePart}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_IN } }}
                  exit={{ opacity: 0, y: -12, transition: { duration: 0.3, ease: EASE_OUT } }}
                >
                  <h3 className={H3}>
                    <DecryptedText
                      text={title}
                      speed={40}
                      maxIterations={12}
                      sequential={true}
                      revealDirection="start"
                      animateOn="view"
                      characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
                      className="text-ink"
                      encryptedClassName="text-gold/60"
                    />
                  </h3>
                  <p className={DETAIL}>{detail}</p>
                </motion.div>
              </AnimatePresence>
            </motion.div>

            <p className="absolute bottom-16 right-6 md:right-10 xl:right-16 font-mono text-xs text-muted">
              0{activePart + 1} / 07
            </p>
          </>
        )}
      </div>
    </section>
  )
}
