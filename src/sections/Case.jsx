import { Fragment, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import SplitText from '@/components/SplitText'
import CountUp from '@/components/CountUp'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { getState, setState, useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const H2 = 'mt-4 font-display text-[clamp(2.5rem,6vw,6rem)] leading-[0.95] tracking-[-0.015em] pb-[0.15em] -mb-[0.15em]'
const VALUE = 'font-display text-3xl md:text-5xl'

const FINISHES = [
  { value: 'polished', label: 'Polished', body: 'Mirror flanks catch every street light on the walk home.' },
  { value: 'blasted', label: 'Bead-blasted', body: 'A soft matte grain that turns the case into a shadow.' },
]

const DEMO_DELAY = 1000
const DEMO_HOLD = 1400

const SPECS = [
  { label: 'Diameter', to: 39, unit: 'mm' },
  { label: 'Thickness', to: 11.2, unit: 'mm' },
  { label: 'Power reserve', to: 72, unit: 'h' },
  { label: 'Water resistance', to: 100, unit: 'm' },
  { label: 'Weight', to: 68, unit: 'g' },
]

export default function Case() {
  const rm = useStore((s) => s.reducedMotion)
  const active = useStore((s) => s.activeSection === 'case') || rm
  const finish = useStore((s) => s.finish)
  const webgl = useStore((s) => s.webgl)
  const demo = useRef({ done: false, touched: false })

  useEffect(() => {
    const d = demo.current
    if (rm || !webgl || !active || d.done || d.touched) return undefined
    let showing = false
    let back
    const start = setTimeout(() => {
      d.done = true
      showing = true
      setState({ finish: 'blasted' })
      back = setTimeout(() => {
        showing = false
        if (!d.touched) setState({ finish: 'polished' })
      }, DEMO_HOLD)
    }, DEMO_DELAY)
    return () => {
      clearTimeout(start)
      clearTimeout(back)
      if (showing && !d.touched && getState().finish === 'blasted') setState({ finish: 'polished' })
    }
  }, [rm, webgl, active])

  const touch = () => { demo.current.touched = true }
  const choose = (v) => {
    touch()
    setState({ finish: v })
  }

  return (
    <section id="case" className={sectionClass(rm, 'h-[200vh]')}>
      <div className={frameClass(rm)}>

        <div className={`${rm ? 'relative py-24' : 'absolute inset-x-0 bottom-12 md:bottom-auto md:top-[calc(50%+2rem)] md:-translate-y-1/2'} px-6 md:px-10 xl:px-16 grid grid-cols-12 gap-6`}>
          <div className="col-span-12 md:col-span-5">
            <motion.p
              className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold"
              initial={{ opacity: 0, x: -12 }}
              animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: 0.6, ease: EASE_IN }}
            >
              03 — The Case
            </motion.p>
            {rm ? (
              <h2 className={H2}>Thirty-nine millimetres of quiet.</h2>
            ) : (
              <SplitText
                text="Thirty-nine millimetres of quiet."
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

            <Tabs value={finish} onValueChange={choose} className="mt-8">
              <TabsList onPointerDown={touch} onKeyDown={touch} className="bg-transparent border border-line rounded-full p-1 md:group-data-horizontal/tabs:h-11">
                {FINISHES.map((f) => (
                  <TabsTrigger
                    key={f.value}
                    value={f.value}
                    className="relative rounded-full px-5 md:px-7 font-mono text-xs md:text-sm uppercase tracking-[0.2em] data-[state=active]:bg-transparent"
                  >
                    {finish === f.value && (
                      <motion.span
                        layoutId="finish-pill"
                        className="absolute inset-0 rounded-full bg-gold/15 border border-gold"
                        transition={{ duration: 0.5, ease: EASE_IN }}
                      />
                    )}
                    <span className="relative">{f.label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
              {FINISHES.map((f) => (
                <TabsContent key={f.value} value={f.value} className="font-sans font-light text-lg text-muted">
                  {f.body}
                </TabsContent>
              ))}
            </Tabs>

            <div className="mt-6">
              {SPECS.map((s, i) => (
                <Fragment key={s.label}>
                  {i > 0 && <Separator className="bg-line" />}
                  <dl className="flex justify-between items-baseline py-2 md:py-4">
                    <dt className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold">{s.label}</dt>
                    <dd>
                      {rm ? (
                        <span className={VALUE}>{s.to}</span>
                      ) : (
                        <CountUp
                          from={0}
                          to={s.to}
                          duration={1.6}
                          separator=","
                          startWhen={active}
                          className={VALUE}
                        />
                      )}
                      <span className="font-mono text-xs text-muted ml-2">{s.unit}</span>
                    </dd>
                  </dl>
                </Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
