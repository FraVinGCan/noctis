# NOCTIS N-01 — Night, kept.

A single-page scroll story for a fictional luxury watch: a 39 mm hand-finished automatic with an aventurine-glass dial, made in a numbered run of 400 pieces.

The page has one fixed WebGL canvas behind the DOM content. It holds a watch model built in Blender, and scroll drives the camera, the lighting and an exploded view of the movement.

> **This is a concept site.** NOCTIS is not a real product and nothing is for sale. The reserve form sends nothing anywhere.

## Stack

| Tool | Job |
|---|---|
| React 19 + Vite 8 | Component tree, dev server, production build, manual chunk splitting |
| three.js, react-three-fiber, drei | The 3D scene: Draco-compressed GLB, procedural environment lighting, transmission crystal, dial sparkles, adaptive DPR |
| GSAP + ScrollTrigger | Master scroll timeline, camera choreography, hero intro, horizontal atelier track |
| Lenis | Smooth scrolling, used as the scroll source for ScrollTrigger |
| Framer Motion | UI motion only: preloader curtain, nav, tabs, captions, dialog |
| Tailwind CSS v4 + shadcn | Layout, design tokens, UI primitives |
| react-bits | Text and effect components (SplitText, ScrollReveal, CountUp, Particles, …) copied into `src/components` |
| Blender 5 + blender-mcp | Modelling, materials, UVs, textures and GLB export of the watch |

## Getting started

Requires Node.js 20.19+ (needed by Vite 8).

```bash
npm install
npm run dev       # dev server at http://localhost:5173
npm run build     # production build to dist/
npm run preview   # serve the production build
```

## Story sections

| # | Section | What happens |
|---|---|---|
| S0 | Preloader | Wordmark, 3-digit load counter, curtain wipes up |
| S1 | Hero — "Night, kept." | Watch emerges from darkness, warm spotlight sweeps across, camera dollies in |
| S2 | Dial | Continuous push-in to a macro of the aventurine dial, gold sparkles above the glass |
| S3 | Movement | Orbit to a side view; the watch explodes into seven captioned layers, then reassembles |
| S4 | Case | 3/4 view with specs; toggle Polished / Bead-blasted finish |
| S5 | Atelier | Canvas dissolves to the night sky; horizontal photo gallery and velocity marquee |
| S6 | Edition | Watch spins slowly, "400" counts up, reserve call to action |
| — | Footer | FAQ accordion, giant wordmark, concept disclaimer |

## Project structure

```
src/
  main.jsx, App.jsx     entry point and page composition
  sections/             one component per story section, plus Nav, Preloader, ReserveDialog
  three/                Experience (Canvas), Watch, Lights, CameraRig, rig.js (camera keyframes)
  lib/                  store (useSyncExternalStore), scroll (Lenis + GSAP), timeline, media queries
  components/           react-bits components
  components/ui/        shadcn components
public/
  models/noctis-n01.glb   the watch (Draco compressed)
  draco/                  Draco decoder served locally
  images/                 night sky and atelier photographs (WebP)
assets-src/               original PNG sources for the site images
blender/
  noctis-n01.blend        Blender source file
  scripts/01–09_*.py      the scripted model pipeline
  textures/               original PNG sources for the dial and strap textures
```

## Rebuilding the 3D model

The watch is built entirely from Python scripts that run in Blender through blender-mcp, in order:

| Script | Step |
|---|---|
| `01_reset.py` | Clear the scene, set metric units and EEVEE |
| `02_materials.py` | The ten Principled BSDF materials |
| `03_case.py` | Case middle, bezel, crystal, crown, caseback |
| `04_dial.py` | Dial, indices, hour/minute/seconds hands |
| `05_movement.py` | Movement, jewels, gear train, balance, rotor |
| `06_strap.py` | Top strap with buckle, perforated bottom strap |
| `07_uv_textures.py` | UVs, dial and leather textures, strap bend applied |
| `08_review_light.py` | Review lighting and a rendered view (Blender only, not exported) |
| `09_export.py` | Export `public/models/noctis-n01.glb` (Draco, WebP textures), save the `.blend`, re-import to verify |

To run them, start Blender 5.0+ with the MCP add-on enabled, then start the server:

```bash
uv --directory C:\blender_mcp\mcp run blender-mcp
```

`.mcp.json` already registers this server for Claude Code.

Paths in the scripts are relative to the open `.blend`, so **open `blender/noctis-n01.blend` first**.

## Accessibility and fallbacks

- **Reduced motion** (`prefers-reduced-motion: reduce`): no Lenis and no scroll timeline. The watch stays still in the hero, the sections flow normally, and the animated text shows as plain text.
- **No WebGL2:** the canvas and particles are skipped; the night-sky background and all content remain.
- One `h1`, a visible gold focus ring on every interactive element, keyboard-operable dialog and sheet.

## Performance budget

- 3D: ≤ 70,000 triangles, ≤ 60 draw calls, GLB ≤ 2.5 MB
- JS: ≤ 575 KB gzip in total; entry chunk ≤ 160 KB gzip (the 3D scene is lazy-loaded)
- Target 60 fps while scrolling on a recent laptop; DPR is capped at 1.75 (1.5 on mobile) and steps down when frame rate drops
