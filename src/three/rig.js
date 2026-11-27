// One mutable object written by GSAP and read by useFrame every frame.
export const rig = { az: 0, el: 0.04, r: 18, tx: 0, ty: 0, tz: 0,
  fov: 30, explode: 0, rotX: 0.18, rotY: -0.35, sparkle: 0,
  idleSpin: 0, exposure: 0.15, spotX: -6 }

// Window pointermove, normalised −1…1.
export const pointer = { x: 0, y: 0 }

// Written in the Lenis scroll handler.
export const scroll = { velocity: 0 }
