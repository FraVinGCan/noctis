import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { setState, useStore } from '@/lib/store'
import { lenis, scrollToSection, setScrollLock } from '@/lib/scroll'

const EASE_IN = [0.22, 1, 0.36, 1]
const EASE_OUT = [0.76, 0, 0.24, 1]

const LINKS = [
  { id: 'dial', label: 'Dial' },
  { id: 'movement', label: 'Movement' },
  { id: 'case', label: 'Case' },
  { id: 'atelier', label: 'Atelier' },
  { id: 'edition', label: 'Edition' },
]

export default function Nav() {
  const introDone = useStore((s) => s.introDone)
  const activeSection = useStore((s) => s.activeSection)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    if (!lenis) return undefined
    return lenis.on('scroll', ({ direction, scroll }) => {
      if (direction === 1 && scroll > 120) setHidden(true)
      else if (direction === -1) setHidden(false)
    })
  }, [])

  const onSheetChange = (open) => {
    setScrollLock('sheet', open)
    setSheetOpen(open)
  }

  return (
    <motion.header
      className="fixed top-0 inset-x-0 z-40 h-16 px-6 md:px-10 xl:px-16 flex justify-between items-center bg-night/40 backdrop-blur-md border-b border-line"
      initial={{ y: '-100%' }}
      animate={{ y: introDone && !hidden ? '0%' : '-100%' }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
    >
      <a href="#hero" className="font-display text-2xl" onClick={(e) => { e.preventDefault(); scrollToSection('hero') }}>
        NOCTIS
      </a>

      <nav className="hidden md:flex gap-10" aria-label="Sections">
        {LINKS.map(({ id, label }) => {
          const active = activeSection === id
          return (
            <a
              key={id}
              href={`#${id}`}
              onClick={(e) => { e.preventDefault(); scrollToSection(id) }}
              className={`relative py-1 font-mono text-xs uppercase tracking-[0.2em] transition-colors ${active ? 'text-gold' : 'text-ink'}`}
            >
              {label}
              {active && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute left-0 right-0 -bottom-0.5 h-px bg-gold"
                  transition={{ duration: 0.5, ease: EASE_IN }}
                />
              )}
            </a>
          )
        })}
      </nav>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-9 rounded-full px-5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-gold border-gold/60 bg-transparent hover:bg-gold hover:text-night dark:border-gold/60 dark:bg-transparent dark:hover:bg-gold duration-300"
          onClick={() => setState({ reserveOpen: true })}
        >
          Reserve
        </Button>
        <Sheet open={sheetOpen} onOpenChange={onSheetChange}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="bg-surface" data-lenis-prevent aria-describedby={undefined}>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <nav className="flex flex-col gap-6 px-6 pt-20" aria-label="Sections">
              {LINKS.map(({ id, label }) => (
                <a
                  key={id}
                  href={`#${id}`}
                  className="font-display text-4xl"
                  onClick={(e) => { e.preventDefault(); onSheetChange(false); scrollToSection(id) }}
                >
                  {label}
                </a>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      <div id="progress" className="absolute bottom-0 left-0 h-px w-full bg-gold origin-left" style={{ transform: 'scaleX(0)' }} />
    </motion.header>
  )
}
