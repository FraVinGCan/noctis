import { useSyncExternalStore } from 'react'

let state = {
  progress: 0,
  sceneReady: false,
  loaded: false,
  introDone: false,
  activeSection: 'hero',
  activePart: 0,
  finish: 'polished',
  webglVisible: true,
  reserveOpen: false,
  isMobile: false,
  reducedMotion: false,
  webgl: true,
}

const listeners = new Set()

export const getState = () => state

export function setState(partial) {
  state = { ...state, ...partial }
  listeners.forEach((l) => l())
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStore(selector) {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
}
