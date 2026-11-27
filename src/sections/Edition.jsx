import { motion } from 'framer-motion'
import CountUp from '@/components/CountUp'
import Magnet from '@/components/Magnet'
import StarBorder from '@/components/StarBorder'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { setState, useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const NUMBER = 'font-display text-[clamp(8rem,22vw,22rem)] leading-[0.85]'

export default function Edition() {
  const rm = useStore((s) => s.reducedMotion)
  const active = useStore((s) => s.activeSection === 'edition') || rm

  const line = (delay) => ({
    initial: { opacity: 0, y: 20 },
    animate: active ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 },
    transition: { duration: 0.8, delay, ease: EASE_IN },
  })

  return (
    <section id="edition" className={sectionClass(rm, 'h-[200vh]')}>
      <div className={frameClass(rm)}>

        <div className={`${rm ? 'relative py-24' : 'absolute inset-x-0 top-[14vh]'} px-6 md:px-10 xl:px-16 flex flex-col items-center text-center gap-6`}>
          <motion.p
            className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold"
            initial={{ opacity: 0, x: -12 }}
            animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
            transition={{ duration: 0.6, ease: EASE_IN }}
          >
            05 — The Edition
          </motion.p>
          <Badge variant="outline" className="border-gold text-gold font-mono text-xs uppercase tracking-[0.2em] rounded-full">
            Edition 001 — 400
          </Badge>
          {rm ? (
            <span className={NUMBER}>400</span>
          ) : (
            <CountUp from={0} to={400} duration={2.4} startWhen={active} className={NUMBER} />
          )}
          <div>
            <motion.p className="font-sans font-light text-lg" {...line(0)}>
              pieces, individually numbered.
            </motion.p>
            <motion.p className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-muted" {...line(0.15)}>
              Reservations open 1 February 2027 · CHF 9,400
            </motion.p>
          </div>
          <Magnet padding={80} magnetStrength={3} disabled={rm}>
            <StarBorder as="div" color="#C9A46A" duration={6} thickness={1} radius={28} className="rounded-full p-0!">
              <Button
                size="lg"
                className="rounded-full bg-night text-ink hover:bg-surface px-10 h-14 font-mono text-xs uppercase tracking-[0.2em]"
                onClick={() => setState({ reserveOpen: true })}
              >
                Reserve your number
              </Button>
            </StarBorder>
          </Magnet>
        </div>
      </div>
    </section>
  )
}
