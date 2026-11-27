import { motion } from 'framer-motion'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { scrollToTop } from '@/lib/scroll'

const EASE_IN = [0.22, 1, 0.36, 1]

const FAQ = [
  ['When will my watch be delivered?', 'Pieces ship in numbered order from September 2027, each with its timing certificate.'],
  ['Is my number chosen for me?', 'You pick any free number from 001 to 400 when we confirm your reservation.'],
  ['What does the rotor engraving show?', 'The night sky above a place and date you name, engraved by hand from star-chart data.'],
  ['Is there a warranty?', 'Five years, covering the movement and the case.'],
]

export default function Footer() {
  return (
    <footer className="relative z-10 bg-night py-32 px-6 md:px-10 xl:px-16 overflow-hidden">
      <div className="max-w-2xl">
        <p className="font-mono font-medium text-xs uppercase tracking-[0.2em] text-gold">Questions</p>
        <Accordion type="single" collapsible className="mt-6">
          {FAQ.map(([q, a], i) => (
            <AccordionItem key={q} value={`faq-${i}`}>
              <AccordionTrigger className="font-display text-2xl font-normal">{q}</AccordionTrigger>
              <AccordionContent className="font-sans font-light text-lg text-muted">{a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>

      <motion.p
        className="mt-32 font-display text-[clamp(6rem,24vw,24rem)] leading-none tracking-[-0.03em]"
        initial={{ y: '40%', opacity: 0 }}
        whileInView={{ y: '0%', opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.2, ease: EASE_IN }}
        aria-hidden="true"
      >
        NOCTIS
      </motion.p>

      <div className="flex justify-between items-center gap-6 border-t border-line pt-6">
        <p className="font-sans font-light text-sm text-muted">
          © 2026 Noctis Horlogerie — a concept site. No real product is for sale.
        </p>
        <Button variant="link" onClick={scrollToTop}>Back to top</Button>
      </div>
    </footer>
  )
}
