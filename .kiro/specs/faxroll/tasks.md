# Tasks — FaxRoll

Mirrors `BACKLOG.md`. This is the Kiro-native task list for the specs workflow.
Status: [ ] not started, [x] done, [~] in progress.

---

## Phase 0 — Scaffold & Docs

- [x] 0.1 Initialize Next.js 14 (App Router, TypeScript, Tailwind)
- [x] 0.2 Add vitest + fast-check dev dependencies
- [x] 0.3 Add pdfjs-dist, jsPDF, html2canvas
- [x] 0.4 Verify .kiro/hooks on-save hook fires in Kiro IDE
- [x] 0.5 Add .gitignore
- [x] 0.6 Write docs/README.md + ADR-001
- [x] 0.7 Verify tsc --noEmit passes on scaffold
- [x] 0.8 Commit feat/phase-0-scaffold

## Phase 1 — Static Thermal-Roll UI

- [x] 1.1 DeskLayout component
- [x] 1.2 ThermalRoll component
- [x] 1.3 RollHeader sub-component
- [x] 1.4 TitleBlock + SummaryBlock + TakeawayList sub-components
- [x] 1.5 DiagramCanvas placeholder
- [x] 1.6 InputPanel (URL + PDF picker + FAX IT button)
- [x] 1.7 MuteToggle
- [x] 1.8 Vitest tests: TakeawayList overflow bounds
- [x] 1.9 Browser verification: static roll renders
- [x] 1.10 Commit feat/phase-1-static-ui

## Phase 2 — Sound Engine

- [x] 2.1 SoundEngine module (dial, handshake, tick)
- [x] 2.2 Wire MuteToggle to SoundEngine
- [x] 2.3 Browser verification: sound plays, mute works
- [x] 2.4 Vitest test: SoundEngine init
- [x] 2.5 Commit feat/phase-2-sound

## Phase 3 — API Routes

- [x] 3.1 POST /api/fetch-url
- [x] 3.2 POST /api/summarize (Gemini call — `gemini-flash-lite-latest`)
- [x] 3.3 SummaryContract TypeScript type
- [x] 3.4 Server-side contract validation
- [x] 3.5 Vitest tests: schema + field limits
- [x] 3.6 🔒 Confirm GEMINI_API_KEY in .env.local (Vercel pending Phase 8)
- [x] 3.7 Real URL test (Wikipedia)
- [x] 3.8 Commit feat/phase-3-api-routes

## Phase 4 — PDF Extraction

- [x] 4.1 PDFExtractor utility (pdfjs-dist, client-only)
- [x] 4.2 Wire InputPanel file picker
- [x] 4.3 10 MB size guard
- [x] 4.4 Truncation to 8000 chars
- [x] 4.5 Vitest test: mock extraction + truncation
- [ ] 4.6 Real PDF test (5-page document)
- [x] 4.7 Commit feat/phase-4-pdf-extraction

## Phase 5 — Full Happy Path

- [x] 5.1 Wire InputPanel → APIs → ThermalRoll
- [x] 5.2 Line-by-line roll animation
- [x] 5.3 Atkinson dithering in DiagramCanvas
- [x] 5.4 Loading status text
- [x] 5.5 Error state + reset
- [x] 5.6 "Fax Another" reset button
- [x] 5.7 Live API verification with Wikipedia URL (visual UI pending browser)
- [ ] 5.8 Commit Phase 5 changes

## Phase 6 — PDF Export

- [x] 6.1 ExportButton component
- [x] 6.2 html2canvas capture of export container
- [x] 6.3 jsPDF A4 packaging
- [ ] 6.4 Verify downloaded PDF fits one page in browser
- [ ] 6.5 Commit Phase 6 changes

## Phase 7 — Property-Based Tests

- [x] 7.1 fast-check PBT: generate valid SummaryContracts
- [x] 7.2 Mount ThermalRoll, measure rendered height
- [x] 7.3 Assert scrollHeight <= clientHeight (<= 927px)
- [x] 7.4 Run suite, record pass count (79/79 pass)
- [ ] 7.5 Commit Phase 7 changes

## Retro UI Redesign — 1980s Fax Machine Desk

- [x] R.1 Centered 16:9 `public/fax-machine.png` stage (`DeskLayout`, `FaxMachine`)
- [x] R.2 LED overlay + `perspective(900px) rotateX(18deg)` sloped control panel overlays
- [x] R.3 Bottom-slot `overflow-hidden` mask (`top 74.2%`, `left 32%–75%`) + labeled nodes in `DiagramCanvas` + `Caveat`/`VT323` fonts
- [x] R.4 Angled `-6deg` resting pose + click-to-straighten `0deg` reading modal (`PaperExitSlot`)
- [x] R.5 Vitest verification (`80/80` pass across 10 test files)
- [ ] R.6 Browser verification & alignment fine-tuning on `localhost:3000` (superseded by the Three.js scene below, ADR-003)

## Three.js 3D Scene (ADR-003)
- [x] T.1 Install `three@0.187.0` + `@types/three@0.187.0`; write ADR-003
- [x] T.2 `FaxMachine3D.tsx`: WebGL scene, wood desk, machine, live LED `CanvasTexture`, constrained orbit, Reset View, HUD (URL/PDF, FAX IT, DOWNLOAD IT, mute)
- [x] T.3 `SummaryContract` rendered to an offscreen canvas (Atkinson-dithered diagram) as the paper `CanvasTexture`
- [x] T.4 Fix 1: paper hidden until RECEIVING, flat at `y = 0.045`, clipped inside the machine, feeds `z 0.1 -> 2.35` with `rotation.z -> -0.08`, diagram edge first (`lib/paperPose.ts`)
- [x] T.5 Fix 2: default camera distance `4.1`, elevation `0.50`, look-at `(0, 0.7, 0.8)`; machine fills 63% of viewport height
- [x] T.6 Fix 3: hemisphere + directional light, wall `#3d2e22`, desk `#d89b52`, body `#eadbc0`; `FAX IT #ea580c` / `DOWNLOAD IT #15803d` 3D buttons with labelled top faces wired to the real handlers (the 3D buttons were later replaced by the on-panel controls, T.14)
- [x] T.7 Fix 4: click-to-straighten at 2.4 in front of the camera, 85% viewport height, never below the desk; Esc / click outside returns it
- [x] T.8 `__tests__/paperPose.test.ts` (20 tests); full suite 100/100; `tsc --noEmit` clean
- [x] T.9 Headless Chrome run at 1280x720 against the real Gemini flow: feed, rest, read, Esc, re-read, click outside
- [ ] T.10 Real-browser check at 60 fps on `localhost:3000`, including typing or autofill into the on-panel input, trackpad/touch orbit and every key (user)
- [x] T.11 Replace prompt-keyword diagrams with a source-grounded structured mindmap (`center` + 4–6 factual branches with optional details); crisp radial renderer shared by 3D paper and `DiagramCanvas`, with dithering restricted to the background
- [x] T.12 Detailed hardware modelled on `public/fax-machine.png`: bevelled `ExtrudeGeometry` housing with dark seam grooves, speaker grille, roll trough with two vertical flanges, arched handset on a cradle, helical coiled cord onto the desk (`lib/faxMachineModel.ts`)
- [x] T.13 Warm retro office room: dark vertical paneling above a trim rail, blue-grey band, oak desk, cream `#e8d9bc` body, brighter studio lighting
- [x] T.14 Top HUD bar removed; controls pinned to the sloped panel as an HTML overlay warped by a CSS `matrix3d` homography (`lib/projectOverlay.ts`): URL/PDF switch, sound switch, input slot, `FAX IT` / `DOWNLOAD IT` / `FAX ANOTHER` keys with press states
- [x] T.15 `↺ RESET VIEW` pill at `fixed bottom-5 right-5 z-30`
- [x] T.16 Default camera distance 3.3, elevation 0.70, look-at (0, 1.35, 1.0): machine 76% of viewport height; framing measured on real vertices, not bounding-box corners
- [x] T.17 Tests: `faxMachineModel` (17), `projectOverlay` (6), framing; suite 123/123; headless Chrome with real mouse events through the warp
- [x] T.18 PDF filename fixed (it was saved as `faxroll-faxroll-...pdf`)
- [x] T.19 Embed the rendered mindmap canvas as a PNG at the bottom of Page 1; keep one page; compress both PDF images (`FAST`), reducing the verified sample from ~9.7 MB to ~221 KB
- [x] T.20 Larger body text on the sheet texture so it reads at 720p (`lib/paperTexture.ts`), plus approved fixes: dynamic 28px texture mindmap gap with natural-height diagram, exact-colour thermal A4 PDF with 10mm mindmap gap, and a shared focus/return pose with controls held hidden until the sheet lands
  - Evidence: `npx tsc --noEmit` exit 0; `npx vitest run` 122/122 tests across 15 files. Localhost:3002 reached Ready, but automated Chrome inspection was not feasible because its remote debugging endpoint did not open.

- [x] T.21 `SummaryContract` + Gemini prompt + normalizer/validator: bounded `mindmap` (`center ≤24`, `4..6` branches, `label ≤26`, optional `detail ≤28`), strict source-grounding instructions and retry on invalid structure
- [x] T.22 `lib/mindmapCanvas.ts`: horizontal radial layout, automatic wrapping/font fitting, background-only Atkinson texture, clean connectors/borders/text; shared by 3D paper, legacy `DiagramCanvas`, and PDF
- [x] T.23 PBT updated with arbitrary valid/invalid nested mindmaps; renderer/layout/export tests; full suite 117/117 across 14 files
- [x] T.24 Verified on isolated `localhost:3002` with the real Fax Wikipedia source: Gemini returned 5 grounded branches; 3D read-mode sheet showed crisp labels/details; downloaded PDF was Page 1 of 1 with the readable mindmap at the bottom, 221,219 bytes, zero browser errors
## Phase 8 — Deploy & Polish 🔒

- [ ] 8.1 🔒 Vercel deploy (set GEMINI_API_KEY)
- [x] 8.2 README.md with setup instructions (live URL pending deploy)
- [ ] 8.3 Demo rehearsal (URL ≤ 15s, PDF ≤ 15s)
- [x] 8.4 Final audit: .kiro/ committed, LICENSE present, no secrets
- [ ] 8.5 Tag v1.0.0-kiroween
