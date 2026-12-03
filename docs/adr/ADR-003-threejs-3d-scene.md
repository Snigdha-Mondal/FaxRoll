# ADR-003: Three.js Real-Time 3D Scene for Fax Machine UI

**Date**: 2026-12-01  
**Status**: Accepted

## Context

The existing UI renders the fax machine as a flat photorealistic PNG (`public/fax-machine.png`)
with CSS percentage-positioned overlays for the LED, controls, and paper slot. This works
but limits interactivity: orbit/drag camera, 3D paper feed animation, raycasted button
clicks, and scroll zoom are not achievable with CSS overlays alone.

## Decision

Replace `FaxMachine.tsx` + `DeskLayout.tsx` with a single `components/FaxMachine3D.tsx`
component that owns a full-viewport Three.js WebGL canvas. All backend routes, PDF export,
`soundEngine.ts`, `pdfExtractor.ts`, `atkinsonDither.ts`, and `.kiro/` remain untouched.

**New dependencies (MIT license, verified):**
- `three@0.187.0` (MIT) — 3D rendering
- `@types/three@0.187.0` (MIT) — TypeScript types

**Retained dependencies:** Next.js 14, Tailwind CSS, Vitest, fast-check, jsPDF,
html2canvas, pdfjs-dist, @google/generative-ai.

## Architecture

- `FaxMachine3D.tsx` — `"use client"`, full-viewport canvas, owns the Three.js scene lifetime
- Scene: warm wooden desk (procedural `CanvasTexture`), `PCFSoftShadowMap`, ambient + directional lights
- Fax machine body: `BoxGeometry` parts assembled (chassis, sloped panel, paper cradle, handset, coiled cord)
- LED screen: `CanvasTexture` updated live from status state
- Paper mesh: segmented `PlaneGeometry`, `CanvasTexture` from offscreen canvas (SummaryContract render)
- Paper animation: `requestAnimationFrame` feed from bottom slot, slight curl, `-5deg` resting angle
- Interaction: `OrbitControls` (constrained), `Raycaster` for 3D button + paper clicks
- HUD: Tailwind-styled `position: absolute` bar overlaid on the canvas (URL/PDF input, FAX IT, DOWNLOAD IT, mute)

## Consequences

**Positive:**
- Full 3D interactivity: orbit, drag, scroll-zoom, raycasted clicks
- Paper feed animation is physically convincing
- Click-to-read mode straightens paper in front of camera
- Judges see a genuinely novel resurrection of fax technology

**Negative:**
- Three.js adds ~600 KB gzipped to the client bundle (dynamic import mitigates initial load)
- `FaxMachine.tsx`, `DeskLayout.tsx`, and `PaperExitSlot.tsx` are replaced/removed
- `public/fax-machine.png` is no longer used (can be deleted post-launch)
- WebGL is unavailable in jsdom; 3D scene tests use mocks

## Addendum 2026-12-02: paper feed, camera framing, lighting

- **Paper feed**: the sheet is hidden until RECEIVING, lies flat at `y = 0.045`, and a clipping plane at the machine front (`z = 1.0`) hides the part still inside the body. Pose maths lives in `lib/paperPose.ts` (no Three.js import) so it is unit-tested in `__tests__/paperPose.test.ts`.
- **Camera framing is a trade-off, not a free choice.** An A4 sheet is about as deep as the machine, so from a low 16:9 view the machine and the whole resting sheet cannot both be large. Measured by projecting through a real `PerspectiveCamera`:

  | View (distance, elevation, look-at) | Machine height | Resting sheet on screen |
  |---|---|---|
  | `4.1, 0.50, (0, 0.35, 0.45)` (first proposal) | 71%, roll top cropped | about 40%, diagram end off screen |
  | `4.1, 0.50, (0, 0.7, 0.8)` (**chosen**) | 63% | about 47% |
  | `5.6, 0.52, (0, 0.3, 1.0)` | 48% | all of it |

  The chosen view favours a large machine; the full sheet is one click away in read mode. Switching views is a one-line change to `DEFAULT_VIEW`.
- **Lighting**: Three r155+ removed the legacy x PI light scaling. Light intensities are multiplied by `LIGHT_SCALE = 2.0` (a full PI clipped the warm desk and cream body).
- **Shadows**: `PCFSoftShadowMap` was removed in `three@0.187.0`; `PCFShadowMap` is used.

## Addendum 2026-12-03: detailed hardware and controls on the machine

The numbers in the 2026-12-02 camera table describe the first, simpler machine and are superseded by this section.

- **Model**: `lib/faxMachineModel.ts` builds the machine without touching the DOM, so tests can measure it. The housing is a bevelled `ExtrudeGeometry` of the machine's side profile (bevel pulled inward with `bevelOffset`, so the silhouette and the front face at `z = 1.0` are exact). Seam grooves are thin dark strips; the grille, roll flanges, handset cradle and the coiled cord (a `TubeGeometry` along a helix wound around a draped base curve) follow `public/fax-machine.png`.
- **Controls on the machine**: the HTML overlay is warped each frame by a CSS `matrix3d`. The four corners of the panel's control region are projected through the Three.js camera and a homography (`lib/projectOverlay.ts`) maps the overlay's fixed 720×196 px box onto that screen quad. Options considered:

  | Option | Verdict |
  |---|---|
  | `CSS3DRenderer` (second renderer layered under or over the canvas) | Needs a second render loop and its camera must be kept in sync; no gain for one flat panel |
  | Buttons and inputs drawn on a canvas texture | Loses native typing, paste, autofill, file picker, focus and accessibility |
  | **HTML overlay + projected `matrix3d`** (chosen) | Native controls and React state, no new dependency, maths unit-tested. Limitation: it is flat HTML above the canvas, so 3D geometry cannot occlude it; it fades out in read mode and hides when the panel is edge-on |

- **Framing** is now measured on the machine's real vertices, not bounding-box corners (which overstated the fill). Default view: distance 3.3, elevation 0.70, look-at (0, 1.35, 1.0): 76% of the viewport height, 55% of the width, panel facing the camera at 0.89, about 18% of the resting sheet in frame.
- The raycasted 3D `FAX IT` / `DOWNLOAD IT` buttons were removed; the on-panel controls replace them.