import { motion } from 'framer-motion'
import SplitText from '@/components/SplitText'
import TiltedCard from '@/components/TiltedCard'
import ScrollVelocity from '@/components/ScrollVelocity'
import { useStore } from '@/lib/store'
import { frameClass, sectionClass } from '@/lib/media'

const EASE_IN = [0.22, 1, 0.36, 1]
const H2 = 'mt-4 font-display text-[clamp(2.5rem,6vw,6rem)] leading-[0.95] tracking-[-0.015em] pb-[0.15em] -mb-[0.15em]'
const MARQUEE = ['Hand-finished · Numbered · Four hundred ·', 'Aventurine · Caliber N-01 · Seventy-two hours ·']
const MARQUEE_CLASS = 'font-display italic text-[clamp(2.5rem,6vw,5rem)] text-ink/20 px-6'

const CARDS = [
  { src: '/images/atelier-polishing.webp', caption: 'Polishing · 14 hours per case' },
  { src: '/images/atelier-assembly.webp', caption: 'Assembly · 212 components' },
  { src: '/images/atelier-inspection.webp', caption: 'Inspection · 30 days on the timing machine' },
]

export default function Atelier() {
  const rm = useStore((s) => s.reducedMotion)
  const active = useStore((s) => s.activeSection === 'atelier') || rm
  const isMobile = useStore((s) => s.isMobile)
  const h = isMobile ? '56vh' : '62vh'
  const w = isMobile ? '44.8vh' : '49.6vh'

  return (
    <section id="atelier" className={sectionClass(rm, 'h-[300vh]')}>
      <div className={frameClass(rm)}>

        {/* Behind the track so the cards and captions sit above the marquee. */}
        {!rm && (
          <div className="absolute bottom-8 inset-x-0">
            <ScrollVelocity
              texts={MARQUEE}
              velocity={40}
              numCopies={6}
              damping={50}
              stiffness={400}
              className={MARQUEE_CLASS}
              parallaxClassName="py-1"
            />
          </div>
        )}

        <div
          id="atelier-track"
          className={rm
            ? 'relative grid grid-cols-1 md:grid-cols-3 gap-6 px-6 md:px-10 xl:px-16 py-24 justify-items-center'
            : 'relative flex items-center h-full gap-[5vw] pl-[8vw] pr-[8vw] w-max will-change-transform'}
        >
          <div className={rm ? 'md:col-span-3 justify-self-start max-w-2xl' : 'w-[34vw] min-w-[300px]'}>
            <motion.p
              className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold"
              initial={{ opacity: 0, x: -12 }}
              animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
              transition={{ duration: 0.6, ease: EASE_IN }}
            >
              04 — The Atelier
            </motion.p>
            {rm ? (
              <h2 className={H2}>Made by six pairs of hands.</h2>
            ) : (
              <SplitText
                text="Made by six pairs of hands."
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
              Every Noctis passes through the same six pairs of hands in one small atelier. Nothing is outsourced. Nothing is rushed.
            </p>
          </div>

          {CARDS.map((c) => (
            <TiltedCard
              key={c.src}
              imageSrc={c.src}
              altText={c.caption}
              captionText=""
              containerHeight={h}
              containerWidth={w}
              imageHeight={h}
              imageWidth={w}
              rotateAmplitude={8}
              scaleOnHover={1.04}
              showTooltip={false}
              intro={false}
              displayOverlayContent={true}
              overlayContent={
                <p className="absolute bottom-5 left-5 font-mono text-xs uppercase tracking-[0.2em] text-ink">
                  {c.caption}
                </p>
              }
            />
          ))}

          <div className={rm ? 'md:col-span-3 justify-self-start' : 'w-[30vw] min-w-[260px]'}>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
              212 components · 6 watchmakers · 1 atelier
            </p>
          </div>
        </div>

        {rm && (
          <p className={`relative pb-16 overflow-hidden whitespace-nowrap ${MARQUEE_CLASS}`}>{MARQUEE.join(' ')}</p>
        )}
      </div>
    </section>
  )
}
