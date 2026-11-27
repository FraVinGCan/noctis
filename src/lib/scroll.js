import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { getState, subscribe } from './store'
import { scroll } from '@/three/rig'

gsap.registerPlugin(ScrollTrigger, SplitText)
ScrollTrigger.config({ ignoreMobileResize: true })

export const lenis = getState().reducedMotion
  ? null
  : new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, touchMultiplier: 1.2, autoRaf: false })

const locks = new Set()
export function setScrollLock(reason, locked) {
  if (locked) locks.add(reason)
  else locks.delete(reason)
  if (!lenis) return
  if (locks.size) lenis.stop()
  else lenis.start()
}

if (lenis) {
  lenis.on('scroll', (e) => {
    ScrollTrigger.update()
    scroll.velocity = e.velocity
  })
  gsap.ticker.add((time) => lenis.raf(time * 1000))
  gsap.ticker.lagSmoothing(0)
  setScrollLock('intro', true)
}

let dialogOpen = getState().reserveOpen
subscribe(() => {
  const { reserveOpen } = getState()
  if (reserveOpen !== dialogOpen) {
    dialogOpen = reserveOpen
    setScrollLock('dialog', reserveOpen)
  }
})

const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4)

export function scrollToSection(id) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { duration: 2.0, easing: easeOutQuart })
  else el.scrollIntoView()
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 2.2 })
  else window.scrollTo(0, 0)
}
