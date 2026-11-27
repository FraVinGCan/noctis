import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { XIcon } from 'lucide-react'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { setState, useStore } from '@/lib/store'

const EASE_IN = [0.22, 1, 0.36, 1]
const EASE_OUT = [0.76, 0, 0.24, 1]
const SIZES = ['150–160 mm', '160–170 mm', '170–180 mm', '180–190 mm', '190–200 mm']

const overlay = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5, ease: EASE_IN } },
  exit: { opacity: 0, transition: { duration: 0.4, ease: EASE_OUT } },
}

const panel = {
  initial: { opacity: 0, y: 24, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease: EASE_IN } },
  exit: { opacity: 0, y: 12, transition: { duration: 0.35, ease: EASE_OUT } },
}

const swap = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.3, delayChildren: 0.1, staggerChildren: 0.05 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.25, ease: EASE_OUT } },
}

const item = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_IN } },
}

const Swap = (props) => <motion.div variants={swap} initial="hidden" animate="shown" exit="exit" className="grid gap-4" {...props} />
const Item = (props) => <motion.div variants={item} {...props} />

export default function ReserveDialog() {
  const open = useStore((s) => s.reserveOpen)
  const [sent, setSent] = useState(false)
  const [formKey, setFormKey] = useState(0)

  const reset = () => {
    setSent(false)
    setFormKey((k) => k + 1)
  }

  const onSubmit = (e) => {
    e.preventDefault()
    setSent(true)
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => setState({ reserveOpen: next })}>
      <AnimatePresence onExitComplete={reset}>
        {open && (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay forceMount asChild>
              <motion.div {...overlay} className="fixed inset-0 z-50 bg-night/70 backdrop-blur-md" />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content forceMount asChild data-lenis-prevent>
              <motion.div
                {...panel}
                className="fixed inset-0 z-50 m-auto h-fit w-full max-w-[calc(100%-2rem)] sm:max-w-md grid gap-4 rounded-xl border border-line bg-surface p-4 text-sm text-popover-foreground outline-none"
              >
                <AnimatePresence mode="wait">
                  {sent ? (
                    <Swap key="success">
                      <Item>
                        <DialogHeader>
                          <DialogTitle className="font-display text-3xl font-normal">Thank you.</DialogTitle>
                          <DialogDescription>Your request is with the atelier.</DialogDescription>
                        </DialogHeader>
                      </Item>
                      <Item>
                        <Button className="w-full" onClick={() => setState({ reserveOpen: false })}>Close</Button>
                      </Item>
                    </Swap>
                  ) : (
                    <Swap key="form">
                      <Item>
                        <DialogHeader>
                          <DialogTitle className="font-display text-3xl font-normal">Reserve your number</DialogTitle>
                          <DialogDescription>
                            We will write to you within 48 hours to confirm your piece and arrange delivery.
                          </DialogDescription>
                        </DialogHeader>
                      </Item>
                      <form key={formKey} onSubmit={onSubmit} className="grid gap-4">
                        <Item className="grid gap-2">
                          <Label htmlFor="reserve-name">Full name</Label>
                          <Input id="reserve-name" name="name" required autoComplete="name" />
                        </Item>
                        <Item className="grid gap-2">
                          <Label htmlFor="reserve-email">Email</Label>
                          <Input id="reserve-email" name="email" type="email" required autoComplete="email" />
                        </Item>
                        <Item className="grid gap-2">
                          <Label htmlFor="reserve-size">Wrist size</Label>
                          <Select name="wrist" required>
                            <SelectTrigger id="reserve-size" className="w-full">
                              <SelectValue placeholder="Select a size" />
                            </SelectTrigger>
                            <SelectContent>
                              {SIZES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </Item>
                        <Item>
                          <Button type="submit" className="w-full">Send reservation</Button>
                        </Item>
                      </form>
                    </Swap>
                  )}
                </AnimatePresence>
                <DialogPrimitive.Close asChild>
                  <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2">
                    <XIcon />
                    <span className="sr-only">Close</span>
                  </Button>
                </DialogPrimitive.Close>
              </motion.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  )
}
