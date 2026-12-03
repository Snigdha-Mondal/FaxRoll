# PROGRESS — FaxRoll

---

## Status

**Current phase**: Phase 8 — Deploy & Polish  
**Last session**: 2026-12-03  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 147/147 pass (18 test files), `next build` succeeds
**Blocking issues**: None — requires Vercel deploy + `GEMINI_API_KEY` in Vercel env (🔒 user action)

---

## Done

- [x] PRD.md written and approved
- [x] ARCHITECTURE.md written
- [x] ENGINEERING_PLAYBOOK.md written
- [x] AGENTS.md written
- [x] BACKLOG.md written (phased, 8 phases)
- [x] PROGRESS.md initialized
- [x] .kiro/steering/ populated (tech-stack, layout-rules, assets-policy)
- [x] .kiro/specs/faxroll/ populated (requirements, design, tasks)
- [x] .kiro/hooks/on-save.md written
- [x] LICENSE (MIT) added
- [x] .env.example added
- [x] docs/README.md and docs/adr/ initialized
- [x] **Phases 0–4 complete** (`feat/phase-0-scaffold` through `feat/phase-4-pdf-extraction`)
- [x] **Phase 5 — Full Happy Path + SummaryContract + Atkinson Dithering**:
  - Updated `SummaryContract` (`title ≤ 80`, `summary ≤ 400`, `7 × takeaways ≤ 200`, `pageCount: 1`; visual field later migrated from `diagramPrompt` to the structured `mindmap` recorded below)
  - Implemented `SummaryBlock.tsx`, updated `TitleBlock.tsx` and `TakeawayList.tsx` with `[overflow-wrap:anywhere]`
  - Implemented `lib/atkinsonDither.ts` (1-bit Atkinson dithering) and programmatic diagrams in `DiagramCanvas.tsx` (`608×140`)
  - Updated `ThermalRoll.tsx` to `656px × 927px` (A4 210:297 ratio, `≤ 297mm`) with `p-6`, `overflow-hidden`, and progressive `visibleSteps` (1..11) line-by-line roll animation synced with `engine.tick()` in `app/page.tsx`
  - Replaced `alert()` in `InputPanel.tsx` with inline `fileError` alert state
  - Added `__tests__/atkinsonDither.test.ts` (5 tests)
  - Verified live API roundtrip (`POST /api/fetch-url` + `POST /api/summarize` with `https://en.wikipedia.org/wiki/Fax`) returned a valid 7-takeaway `SummaryContract` with `timeline` diagram prompt
- [x] **Phase 6 — 1-Page PDF Export**:
  - Implemented `lib/exportPDF.ts` (`exportThermalRollToPdf`, `buildPdfFilename`) using dynamic imports of `html2canvas` + `jsPDF` (A4 portrait, strict single-page guard)
  - Implemented `components/ExportButton.tsx` and wired it into `app/page.tsx` alongside `[ FAX ANOTHER ]`
  - Added `__tests__/exportPDF.test.ts` (4 tests, mocked `html2canvas` + `jsPDF`)
- [x] **Phase 7 — Property-Based Tests (1-Page Guarantee)**:
  - Enabled `esbuild: { jsx: "automatic" }` in `vitest.config.ts`
  - Added `__tests__/overflow.pbt.test.tsx` (`fast-check` PBT: 120 arbitrary valid contracts mounted in `ThermalRoll`, 50 max-length boundary contracts, 300 invalid contract rejections — all fit `≤ 927px` / A4 `≤ 297mm`)
  - Verified `tsc --noEmit` (0 errors) and `vitest run` (**76/76 pass across 9 test files**, including `normalizeContract` clamping in `lib/validateContract.ts` and Gemini JSON-mode + retry in `app/api/summarize/route.ts`)
- [x] **Retro 1980s Fax Machine UI Redesign**:
  - Updated `app/layout.tsx`, `tailwind.config.ts`, and `DeskLayout.tsx` with a warm wooden desk surface, centered ~80% retro fax stage, and Google Fonts `Caveat` + `VT323` (documented in `docs/adr/ADR-002-handwritten-retro-fonts.md`)
  - Built `components/FaxMachine.tsx` (CSS + SVG molded beige FX-84 chassis, coiled handset cradle, green segmented LED screen, recessed URL/PDF input slot with drag-and-drop, `FAX IT` + `DOWNLOAD IT` + `AUDIO ON`/`MUTED` controls, and dedicated bottom paper-exit chute)
  - Built `components/PaperExitSlot.tsx` for bottom-slot `overflow-hidden` diagram-first emergence, `-6deg` angled resting pose on desk, click-to-straighten (`0deg`) reading modal, and offscreen upright A4 export target
  - Updated `RollHeader.tsx` (`VT323`) and `TitleBlock.tsx` / `SummaryBlock.tsx` / `TakeawayList.tsx` (`Caveat`) while preserving 1-page `656px × 927px` bounds
  - Added `__tests__/retroFaxUI.test.tsx` (3 tests) and updated `__tests__/overflow.pbt.test.tsx` (79/79 total tests pass)
- [x] **Photorealistic 16:9 `public/fax-machine.png` Stage + Labeled Diagrams**:
  - Updated `DeskLayout.tsx` & `FaxMachine.tsx` to render `public/fax-machine.png` as a full-bleed centered 16:9 stage (~80% viewport) with percentage-positioned overlays: LED screen (`top: 32.3%`, `left: 34.1%`), sloped 3D front control panel (`top: 43%`, `left: 26.5%`, `perspective(900px) rotateX(18deg)`), and bottom-base horizontal paper exit mask (`top: 74.2%`, `left: 32%`, `width: 43%`)
  - Upgraded `DiagramCanvas.tsx` so every diagram type (`tree`, `timeline`, `flowchart`, `network`, `cycle`, `barchart`) renders crisp non-empty labels inside every node before 1-bit Atkinson dithering
  - Updated `PaperExitSlot.tsx` with `ResizeObserver`-scaled sheet matching the physical slot width, `overflow-hidden` bottom-slot diagram-first emergence, `-6deg` desk resting pose, and click-to-straighten (`0deg`) reading modal
  - Expanded `__tests__/retroFaxUI.test.tsx` (4 tests covering overlay alignment, LED states, bottom-slot feed, and non-empty node labels across all 6 diagram types)
- [x] **Three.js Real-Time 3D Scene** (`FaxMachine3D.tsx`, ADR-003):
  - Full-viewport WebGL canvas: procedural wood desk, PCFSoftShadowMap, ambient + directional lights
  - Assembled 3D fax machine: chassis, sloped panel, paper cradle, roll cylinder, coiled cord, handset
  - Live LED CanvasTexture: FAXROLL → DIALING... → CONNECTING → RECEIVING.. → COMPLETE
  - Paper feed: PlaneGeometry (24 segments), curl via vertex displacement, -5deg resting angle
  - Click-to-read: Raycaster paper hit → spring paper upright → Esc to return
  - Raycasted 3D FAX IT / DOWNLOAD IT buttons on sloped panel
  - Constrained OrbitControls + Reset View HUD button
  - SummaryContract → offscreen canvas → CanvasTexture on paper mesh
  - Dynamic import (ssr:false) keeps Three.js out of SSR bundle
  - `three@0.187.0` + `@types/three@0.187.0` added (MIT)
  - `tsc --noEmit` ✅ clean, `vitest run` ✅ 80/80 pass
  - Committed on `main` (1b7e6eb)
- [x] **Three.js scene fixes** (`FaxMachine3D.tsx`, new `lib/paperPose.ts`, `__tests__/paperPose.test.ts`):
  1. **Paper feed**: sheet is `visible = false` until `RECEIVING`; flat (`rotation.x = -PI/2`) at `y = 0.045`; a clipping plane at the machine front (`z = 1.0`) hides the part still inside the body; centre `z` eases `0.1 → 2.35` over 2.4 s while `rotation.z` settles to `-0.08`; the diagram edge leaves the slot first; lead-edge curl only ever lifts vertices (never below the desk). A dark slit on the chassis front marks the exit.
  2. **Camera**: distance `4.1`, elevation `0.50` rad, look-at `(0, 0.7, 0.8)` (the look-at point was moved from your `(0, 0.35, 0.45)`, see Decisions Log). Machine fills **63%** of a 16:9 viewport height, roll top at NDC 0.86 (clear of the HUD bar).
  3. **Look**: `HemisphereLight(0xfffaf0, 0x8d6e4c, 0.85)` + `DirectionalLight(0xfff5e4, 1.0)` (both x `LIGHT_SCALE = 2.0`), wall `#3d2e22`, desk `#d89b52`, body `#eadbc0`; 3D buttons `FAX IT #ea580c` and `DOWNLOAD IT #15803d` with `CanvasTexture` labels on their top faces. The LED now sits recessed in the sloped panel (it floated in front of it before). The 3D `FAX IT` / `DOWNLOAD IT` buttons call the real handlers (`FAX IT` did nothing before).
  4. **Read mode**: sheet moves to 2.4 in front of the camera, scaled to 85% of viewport height, facing the camera; a per-frame clamp keeps its lowest point at or above `y = 0.045`; orbit is disabled while reading; Esc or a click outside returns it; orbit drags no longer register as clicks.
  - Also fixed: sRGB tagging on all `CanvasTexture`s; removed deprecated `THREE.Clock` and `PCFSoftShadowMap` (both log warnings in `three@0.187.0`); a UTF-8 double-encoding bug I introduced while assembling the file (`🔊`, `·`, `…` were garbled) was repaired.
  - **Evidence**: `tsc --noEmit` exit 0; `vitest run` 100/100 (20 new tests assert: `y = 0.045 > 0` for every progress, no corner below the desk, `z 0.1 → 2.35`, `rotation.z → -0.08`, diagram edge exits first, sheet clipped inside the body at start and clear of it at rest, read scale = 85% at distance 2.4, default-camera framing). Headless Chrome (1280×720, real Gemini call on `https://en.wikipedia.org/wiki/Fax`) walked the full flow with zero console warnings or errors: feed from the slot, rest on the desk, click paper → read, Esc → return, click paper → read, click outside → return. Resting and post-click-outside frames were byte-identical; read-mode sheet spanned y 54→666 of 720 (85%).
- [x] **Detailed hardware + controls on the machine** (`lib/faxMachineModel.ts`, `lib/projectOverlay.ts`, `lib/paperTexture.ts`, `components/FaxMachine3D.tsx`; modelled on `public/fax-machine.png`):
  1. **Hardware**: housing is a bevelled `ExtrudeGeometry` of the machine's side profile (lower band with the paper slit, lip, 22° control panel, 54° LED step, top deck) with dark seam grooves (plinth line, lip shadow line, panel/step creases, side trim lines, inset rectangle on the panel); speaker grille of 9 horizontal slats at the top-left; roll trough with two thin vertical flanges holding the white roll; arched, welded-smooth handset on two posts in a tray on the right; thick coiled cord (`TubeGeometry` along a 30-turn helix wound around a draped path) from the left wall onto the desk. Room: dark vertical paneling above a red-brown rail, blue-grey band below, warm oak desk; cream `#e8d9bc` body.
  2. **Controls on the machine**: the top HUD bar is gone. A 720×196 px HTML overlay is warped every frame with a CSS `matrix3d` (homography from the four projected corners of the panel's control region) so it sits on the sloped panel below the LED window. It holds: LCD readout (status or the error message), URL/PDF rocker switch, input slot (native `<input type=url>` or PDF picker), sound on/off rocker, and `FAX IT` / `DOWNLOAD IT` / `FAX ANOTHER` keys with a visible edge that squashes when pressed. It fades out while reading and hides when the panel turns edge-on. The old raycasted 3D buttons were removed (the overlay replaces them).
  3. **`↺ RESET VIEW`**: `fixed bottom-5 right-5 z-30` cream pill, charcoal border, hover and press states.
  4. **Framing**: default camera distance `3.3`, elevation `0.70`, look-at `(0, 1.35, 1.0)`. Measured on every vertex of the machine body: **76% of the viewport height, 55% of the width**, 4% clear above, 20% of desk in front of the slot, panel faces the camera at 0.89, about 18% of the resting sheet in frame.
  5. **Unchanged behaviour**: slit paper feed (`FEED`), skewed rest pose, click-to-read, `soundEngine`, `pdfExtractor`, PDF export.
  - Also fixed: the PDF was saved as `faxroll-faxroll-….pdf` (`page.tsx` passed an already-built filename into a function that builds it); paper uses a Lambert material (no specular haze); hint pill moved to the bottom-left so it no longer covers the resting sheet; `LIGHT_SCALE` 2.0 → 1.45 (cream was washing out to pale yellow).
  - **Evidence**: `tsc --noEmit` exit 0; `vitest run` 123/123 (new: 17 model tests for bounds, slit height/width, panel tilt and plate placement, control-region rectangle and aspect, LED above controls, grille slat count, flanges bracket the roll, handset arch and dog-bone width, cord start/drape/never below the desk/helix; 6 projection tests for the homography corners, diagonal-intersection centre, affine fallback, matrix3d slot order; the framing test now measures real vertices). Headless Chrome on an isolated copy of the project, real mouse events and a real Gemini call: no old HUD in the DOM; reset button 20 px from the corner at z-30; `elementFromPoint` at each control's centre returns that control through the warp (URL/PDF rocker, sound rocker, URL input, `FAX IT`, `DOWNLOAD IT`, `FAX ANOTHER`); typing into the input worked; feed, rest, `DOWNLOAD IT` wrote a 1-page PDF named `faxroll-history-and-capabilities-of-fax-technology.pdf`; read mode hid the overlay and Esc restored it; an orbit drag kept the overlay pinned (upside-down from behind, as a real surface would be) without toggling read mode; `RESET VIEW` restored it; zero console warnings or errors.
- [x] **Source-grounded mindmap + PDF parity**:
  1. `SummaryContract` now contains `mindmap.center` (≤24 chars) and 4–6 factual branches (`label` ≤26, optional `detail` ≤28); `diagramPrompt` is removed. Gemini is instructed to use only facts explicitly present in the URL/PDF source, omit unsupported details, and retry if nested validation fails. Normalization clamps nested strings but never invents or pads branches.
  2. `lib/mindmapCanvas.ts` draws one shared horizontal radial mindmap for `DiagramCanvas`, the 3D paper texture and PDF: center node; branches split left/right; elbow connectors; automatic wrapping/font fitting; optional details. Atkinson dithering is applied only to faint background shading; connectors, borders and text are drawn afterward, so labels remain crisp.
  3. `DOWNLOAD IT` captures the text block, calls `mindmapCanvas.toDataURL("image/png")`, and embeds that PNG at the bottom of Page 1 with `doc.addImage`. Both images use `FAST` compression. The verified Fax sample fell from ~9.7 MB to **221,219 bytes**.
  4. PBT now generates arbitrary valid nested mindmaps (4–6 branches) and invalid center/count/label cases while retaining the strict 1-page bounds. New layout/fit/render-order tests cover 4, 5 and 6 branches, non-overlap, wrapping, and dither-before-text. PDF tests assert two images, a gap between text and mindmap, no `addPage`, and Page 1 bounds.
  - **Evidence**: `tsc --noEmit` exit 0; `vitest run` 117/117 across 14 files. On isolated `localhost:3002`, the live Fax Wikipedia source returned 5 grounded branches (`Alexander Bain / British patent 9745`, `Giovanni Caselli / Pantelegraph service`, `Shelford Bidwell / Scanning phototelegraph`, `Richard H. Ranger / Wireless photoradiogram`, `Western Union / Deskfax`). The 3D read-mode sheet showed crisp labels/details over a background-only dither. The downloaded PDF viewer showed Page `1 / 1`, the mindmap at the bottom, 4 image objects (text and mindmap plus PNG masks), and zero browser issues.
- [x] **T.20 readable paper + PDF and return-path fixes** (`lib/paperTexture.ts`, `lib/exportPDF.ts`, `lib/paperFocus.ts`, `components/FaxMachine3D.tsx`, `app/page.tsx`):
  1. **3D sheet**: 12px body / 11px headings with more line spacing. `MINDMAP` sits exactly 28px under the last takeaway and the diagram now keeps its natural aspect directly below the heading. It was previously stretched to the page bottom with the nodes centred in it, which left a second gap under the heading. The cost is blank paper below the diagram.
  2. **PDF**: the whole A4 page is painted `#F4F1EA` (`setFillColor(244,241,234)` + `rect(...,"F")`). jsPDF 2.5.2's `setFillColor` hard-codes two decimals, so that call alone is written `0.96 0.95 0.92 rg` and renders as `245,242,235`, one level off the `244,241,234` images (the faint boxes). An exact `0.9569 0.9451 0.9176 rg` is written right after it. The mindmap is aligned to the text column and placed exactly 10mm after the last text line. The export block had 36px of bottom padding, which made the real gap about 23mm; it now has 12px (needed so the last line isn't cropped) and `exportPDF` subtracts it again.
  3. **Return path**: the focus/return pose moved out of the animation loop into `lib/paperFocus.ts` (`applyFocusPose`, +1.15 Y / +0.65 Z sine arc, same code both directions). Sweeping that function against the machine's side profile showed the sheet never enters the machine from the default view, even without the arc. The arc only matters from other angles (side-on: 4 intersecting frames without it, 0 with it), and from behind or very close the reading spot itself can overlap the machine. What actually looked like "passing through the buttons" was the on-panel HTML controls reappearing on top of the sheet the moment `Esc` was pressed. Fixes: the controls stay hidden until the sheet has landed (`paperAway`), and while the sheet is away it renders on top (`depthTest` off) so no geometry can cut through it from any camera angle.
  - **Evidence**: `tsc --noEmit` exit 0; `vitest run` **133/133 across 16 files** (new: `paperFocus` 9 tests including a geometric sweep over 4 camera angles in both directions that fails without the arc, `exportPDF` exact-colour/paint-order/placement, `paperTexture` natural height); production `next build` succeeds. Headless Chrome on `localhost:3002` (isolated copy, real Gemini flow): PDF was `1 / 1` pages, fill operator `0.9569 0.9451 0.9176 rg` present, every sampled page, text-area and mindmap-area pixel exactly `244 241 234` (was `245 242 235` on the page), mindmap about 10mm below the last takeaway, takeaway 7 fully visible. During a real `Esc` return the controls read `hidden` for the first frames and `visible` once landed.
  - **Not verified**: a 3D return frame captured in flight with the sheet drawn over the machine (the harness stalled on focus in the last run); my own mid-flight frames are from an earlier run before `depthTest` was changed. Real GPU at 60 fps is still untested (T.10).
- [x] **PDF "Summarization failed" report** (`lib/geminiError.ts`, `app/api/summarize/route.ts`):
  - **Reproduced?** No. The reporter's file (12-page chemistry slides, 843 KB) extracts to 5,077 clean characters (no control characters or bad surrogates). Posting that exact text to the real route in an isolated copy returned `200` with a valid 5-branch mindmap 3 times out of 3. So the PDF content and extraction are not the cause.
  - **Likely cause (not proven)**: the generic message only comes from the route's `catch`, which means Gemini threw, and the old route did not retry a thrown error at all (only bad-JSON answers were retried). A single transient `503`/`429` therefore failed the whole request with no retry and no explanation. I could not read the failing request's server log, so I can't confirm which error it was.
  - **Fix**: `classifyGeminiError` maps upstream errors to a kind, HTTP status, safe user message and retry flag (rate limit/quota, overloaded, bad key, missing model, blocked content, network). The route now retries transient errors (up to 2 upstream failures, 3 attempts total) and returns the specific message instead of the generic one. Raw errors are only logged server-side; tests assert the key and raw text are never sent to the client.
  - **Evidence**: `tsc --noEmit` exit 0; `vitest run` **147/147 across 18 files** (new: 7 classifier tests, 7 route tests covering normal, 503-retry-then-success, repeated 429, bad key not retried, blocked content, malformed-JSON retry, no key leak).
  - **Next time it fails**: the message on the machine will now say which of these it was, and the `next dev` terminal logs `Gemini <kind> (attempt n)` with the raw error.
---

## Next

1. Commit current changes on `main` (or feature branch outside sandbox if `.git` lock is restricted).
2. Rehearse browser flow manually (Wikipedia URL, 5-page PDF upload, sound/mute toggle, and **Download 1-Page PDF** inspection).
3. 🔒 **Phase 8.1**: Deploy to Vercel (connect repo or run `vercel`, set `GEMINI_API_KEY` in Vercel Project Settings), update `README.md` with the live URL, and tag `v1.0.0-kiroween`.

---

## Decisions Log

| Date | Decision | Why |
|---|---|---|
| 2026-11-30 | Client-side PDF extraction with pdfjs-dist | Avoids server upload, simpler Vercel deployment, no file-size serverless limits |
| 2026-11-30 | Gemini 1.5-flash (not Pro) | Faster, cheaper; structured JSON output is well within Flash capability |
| 2026-11-30 | jsPDF + html2canvas for export | Pure client-side, widely tested, no server roundtrip for export |
| 2026-11-30 | Web Audio API only, no audio files | Zero copyright risk, no CDN dependency, works offline |
| 2026-12-01 | Switched Gemini model from `gemini-1.5-flash` → `gemini-flash-lite-latest` | `gemini-1.5-flash` returned 404 for this API key; live model discovery confirmed `gemini-flash-lite-latest` as the working fast model |
| 2026-12-01 | Replaced CSS/PNG fax machine UI with Three.js 3D scene | Enables orbit/drag camera, 3D paper feed animation, raycasted button clicks, and click-to-read mode — not achievable with CSS overlays (ADR-003) |
| 2026-12-01 | Added `three@0.187.0` dependency (MIT) | Required for 3D WebGL rendering; dynamic import keeps initial bundle size acceptable |
| 2026-12-02 | Default camera: kept distance `4.1` and elevation `0.50`, moved look-at to `(0, 0.7, 0.8)` | Projecting through a real 16:9 `PerspectiveCamera` showed `(0, 0.35, 0.45)` cropped the roll top (NDC 1.05) and put the resting sheet's front edge at NDC -2.33. A whole A4 sheet visible at rest caps the machine at ~50% of the height; ~65% machine leaves ~half the sheet visible. Machine size was prioritised; the full sheet is one click away |
| 2026-12-02 | Camera `phi` treated as elevation above the horizontal | Reading it as the polar angle from vertical gives a near top-down view (61° elevation), not "slightly higher" than the old 23° |
| 2026-12-02 | Light intensities multiplied by `LIGHT_SCALE = 2.0` | Three r155+ removed the legacy x PI factor, so your 0.85 / 1.0 render ~3x dimmer than intended. A full PI clipped the desk and cream body, 2.0 does not |
| 2026-12-02 | `PCFShadowMap` instead of `PCFSoftShadowMap` | `three@0.187.0` removed `PCFSoftShadowMap` (logs a warning and substitutes `PCFShadowMap`) |
| 2026-12-03 | Controls are an HTML overlay warped by CSS `matrix3d`, not `CSS3DRenderer` or canvas-drawn buttons | Keeps native inputs (typing, paste, file picker, focus, accessibility) and plain React state, adds no dependency, and the homography is unit-tested. Cost: the overlay is flat HTML on top of the canvas, so it can't be occluded by 3D geometry (it fades out in read mode and when the panel turns edge-on) |
| 2026-12-03 | Removed the raycasted 3D `FAX IT` / `DOWNLOAD IT` buttons | They would sit under the new on-panel controls and duplicate them |
| 2026-12-03 | Default camera moved to distance `3.3`, elevation `0.70` (40°), look-at `(0, 1.35, 1.0)` | Your 75–80% target is now reachable (76% of the height on the real silhouette). 40° faces the panel squarely (0.89), which keeps the on-panel controls legible, and shows the top deck as in the reference photo. My first estimate for the new machine used bounding-box corners (76% × 67%) and overstated what the screenshot showed (about 72% × 52%), so framing is now measured on the machine's real vertices |
| 2026-12-03 | `LIGHT_SCALE` 2.0 → 1.45; paper uses `MeshLambertMaterial` | With the extra front fill, 2.0 washed the cream plastic out to pale yellow; a specular term hazed the small text on the sheet |
| 2026-12-03 | Replaced `diagramPrompt` with a bounded, source-grounded `mindmap` | Prompt-keyword diagrams produced generic or factually unrelated graphics. Structured center/branches let Gemini select explicit source facts and let validation enforce layout-safe lengths/counts |
| 2026-12-03 | One shared mindmap renderer for 3D paper, legacy `DiagramCanvas`, and PDF | Prevents visual drift. Background dithering happens before crisp connectors/borders/text, so the retro texture cannot destroy labels |
| 2026-12-03 | PDF embeds text capture and mindmap PNG separately on one A4 page | Ensures the downloaded sheet matches the 3D output. `FAST` image compression reduced the verified sample to 221,219 bytes without adding a page |

---

## Known Issues

- 3D scene was verified in headless Chrome with a software WebGL renderer (~7 fps). The frame-time cap in the animation loop (`dt <= 0.05`) therefore ran animations at about a third of real time there; at 60 fps the cap never triggers. A real-browser check on your own `npm run dev` is still outstanding (tasks.md T.10): real GPU, trackpad/touch orbit, and typing with an IME or autofill into the on-panel input.
- Several `next dev` instances share this project's `.next` folder (one was already running on 3000 and another on 3001 before I started). That corrupted the webpack cache during testing (`Restoring pack … failed`, then `/api/fetch-url` returning 404). If the dev server misbehaves, stop all of them and delete `.next` before restarting. The OneDrive location also makes cache writes flaky.
- At the default camera only about 18% of the resting sheet is on screen (its header end); the diagram end is below the frame until you click the sheet to read it. The machine was prioritised at 76% of the viewport height. Trade-off recorded in the Decisions Log.
- The 3D handset is a simplified contoured shape, not a copy of the photo's long handset, and it lies along the top deck rather than running down onto the panel.
- Sandbox blocks creating `.git/*.lock` files (`Permission denied`), so git commits/branches should be run by the user outside the sandbox (or with explicit permission).

---

## Notes for Next Session

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 8.

Hardware + on-machine controls and the source-grounded mindmap are in. Where things live: machine geometry in `lib/faxMachineModel.ts`; overlay projection in `lib/projectOverlay.ts`; feed/read/camera constants in `lib/paperPose.ts`; controls and scene in `components/FaxMachine3D.tsx`; mindmap layout/drawing in `lib/mindmapCanvas.ts`; 3D sheet composition in `lib/paperTexture.ts`; PDF placement/compression in `lib/exportPDF.ts`.

To see more of the resting sheet, pull the camera back: edit `DEFAULT_VIEW` and the thresholds in the "default camera framing" test. A bigger machine costs resting-sheet visibility (76% of the height leaves ~18% of the sheet in frame).

Run your own `npm run dev` (stop any older ones first, they share `.next`) and check in a real browser at 60 fps:
1. Machine fills about three quarters of the window height, controls sit on the sloped panel below the green window, nothing floats at the top of the screen
2. Type or paste a URL into the slot, press the orange `FAX IT` key → dial tones, readout and green window change, paper slides out of the bottom slit
3. Flip URL/PDF and sound switches; press and hold a key to see it squash
4. Click the sheet → it stands up facing the camera and the controls fade; Esc or a click outside returns it
5. `DOWNLOAD IT` saves Page 1 of 1 with the same factual mindmap 10mm after the takeaways on a full thermal-paper background; `FAX ANOTHER` resets; drag to orbit, then `↺ RESET VIEW`
6. Next: `git push origin main`, then deploy to Vercel (Phase 8.1 🔒)
