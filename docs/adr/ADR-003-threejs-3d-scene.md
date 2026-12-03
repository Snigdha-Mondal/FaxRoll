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
