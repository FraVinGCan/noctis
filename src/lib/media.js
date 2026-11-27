import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { setState } from './store'

const mobileQuery = window.matchMedia('(max-width: 767px)')
const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

function hasWebGL() {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  } catch {
    return false
  }
}

setState({
  isMobile: mobileQuery.matches,
  reducedMotion: reduceQuery.matches,
  webgl: hasWebGL(),
})

mobileQuery.addEventListener('change', (e) => {
  setState({ isMobile: e.matches })
  ScrollTrigger.refresh()
})

export const sectionClass = (reduced, height) => (reduced ? 'relative min-h-screen' : `relative ${height}`)
export const frameClass = (reduced) => (reduced ? 'relative min-h-screen' : 'sticky top-0 h-screen overflow-hidden')
