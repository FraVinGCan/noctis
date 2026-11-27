import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { getState, setState } from './store'
import { setScrollLock } from './scroll'
import { rig } from '@/three/rig'

const CAMERA = {
  desktop: {
    hero: { az: 0, el: 0.04, r: 14, tx: 0, ty: 0, tz: 0, fov: 30 },
    dialIn: { r: 6.2, ty: 0 },
    dialMacro: { r: 5.0 },
    movement: { r: 10.5, ty: 0 },
    caseView: { r: 9.0, tx: -1.65, ty: 0, tz: -1.13 },
    edition: { r: 11 },
    intro: [18, 14],
  },
  mobile: {
    hero: { az: 0, el: 0.04, r: 19, tx: 0, ty: -1.2, tz: 0, fov: 36 },
    dialIn: { r: 8.6, ty: -0.9 },
    dialMacro: { r: 7.2 },
    movement: { r: 17, ty: -1.0 },
    caseView: { r: 13, tx: 0, ty: -1.4, tz: 0 },
    edition: { r: 16 },
    intro: [24, 19],
  },
}

const camera = () => (getState().isMobile ? CAMERA.mobile : CAMERA.desktop)

export function playIntro() {
  ScrollTrigger.refresh()
  buildProgress()
  const k = camera()

  if (getState().reducedMotion) {
    Object.assign(rig, k.hero, { exposure: 1.0 })
    setState({ introDone: true })
    return
  }

  Object.assign(rig, { fov: k.hero.fov, ty: k.hero.ty })
  const done = () => {
    setState({ introDone: true })
    setScrollLock('intro', false)
    buildMaster()
  }
  gsap.timeline()
    .fromTo(rig, { r: k.intro[0] }, { r: k.intro[1], duration: 2.4, ease: 'expo.out' }, 0)
    .fromTo(rig, { exposure: 0.15 }, { exposure: 1.0, duration: 2.0, ease: 'power2.out' }, 0)
    .fromTo(rig, { spotX: -6 }, { spotX: 6, duration: 3.2, ease: 'power2.inOut' }, 0.2)
    // Scroll unlocks when the dolly lands; the spotlight sweep finishes after.
    .call(done, null, 2.4)
}

function buildProgress() {
  gsap.fromTo('#progress', { scaleX: 0 }, {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: true },
  })
}

let mm = null
function buildMaster() {
  mm?.revert()
  mm = gsap.matchMedia()
  mm.add({
    isDesktop: '(min-width: 768px)',
    isMobile: '(max-width: 767px)',
    reduce: '(prefers-reduced-motion: reduce)',
  }, (ctx) => {
    const { isMobile, reduce } = ctx.conditions
    if (reduce) return
    const { hero, dialIn, dialMacro, movement, caseView, edition } = isMobile ? CAMERA.mobile : CAMERA.desktop
    const track = document.getElementById('atelier-track')
    // Absent without WebGL.
    const canvas = document.getElementById('webgl')

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 1.2, invalidateOnRefresh: true },
      onUpdate: () => syncStore(tl),
    })
    tl.set(rig, hero, 0)
    // Hero → Dial
    tl.to('#hero-copy', { opacity: 0, y: -80, ease: 'power1.in', duration: 60 }, 10)
    tl.to(rig, { r: dialIn.r, el: 0.02, rotX: 0, rotY: 0, ty: dialIn.ty, duration: 100 }, 0)
    tl.to(rig, { sparkle: 1, ease: 'none', duration: 60 }, 60)
    // Dial
    tl.to(rig, { r: dialMacro.r, ease: 'none', duration: 120 }, 100)
    // Dial → Movement
    tl.to(rig, { az: 0.785, el: 0.22, r: movement.r, ty: movement.ty, sparkle: 0, duration: 80 }, 220)
    // Movement: explode, orbit, reassemble
    tl.to(rig, { explode: 1, ease: 'power3.inOut', duration: 120 }, 300)
    tl.to(rig, { az: 2.356, el: 0.12, duration: 120 }, 420)
    tl.to(rig, { explode: 0, ease: 'power3.inOut', duration: 60 }, 540)
    // Movement → Case
    tl.to(rig, { az: 5.683, r: caseView.r, tx: caseView.tx, ty: caseView.ty, tz: caseView.tz, duration: 100 }, 540)
    // Case
    tl.to(rig, { az: 5.983, ease: 'none', duration: 160 }, 640)
    // Case → Atelier: canvas fades out, camera moves to the Edition view while hidden
    if (canvas) tl.to(canvas, { opacity: 0, ease: 'power1.out', duration: 40 }, 800)
    tl.fromTo('#atelier-track', { x: 0 }, { x: () => -(track.scrollWidth - window.innerWidth), ease: 'none', duration: 220 }, 840)
    tl.set(rig, { az: 6.283, el: 0.05, r: edition.r, tx: 0, ty: 1.6, tz: 0, explode: 0 }, 1090)
    // Edition
    if (canvas) tl.to(canvas, { opacity: 1, ease: 'power1.in', duration: 40 }, 1100)
    tl.to(rig, { idleSpin: 1, ease: 'none', duration: 40 }, 1100)
    tl.set({}, {}, 1200)
  })
}

function syncStore(tl) {
  const t = tl.time()
  const activeSection = t < 100 ? 'hero' : t < 300 ? 'dial' : t < 600 ? 'movement'
    : t < 800 ? 'case' : t < 1100 ? 'atelier' : 'edition'
  const activePart = t >= 330 && t < 540 ? Math.min(6, Math.max(0, Math.floor((t - 330) / 30))) : getState().activePart
  const webglVisible = !(t >= 840 && t < 1100)
  const s = getState()
  if (s.activeSection !== activeSection || s.activePart !== activePart || s.webglVisible !== webglVisible) {
    setState({ activeSection, activePart, webglVisible })
  }
}
