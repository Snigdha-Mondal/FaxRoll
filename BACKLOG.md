# BACKLOG — FaxRoll

Work is split into phases with clear exit goals. Complete phases in order.
Items marked 🔒 require product-owner approval before starting.
Items marked ✅ are done.

---

## Phase 0 — Scaffold & Docs

- [x] 0.1 — Initialize Next.js 14 project (App Router, TypeScript, Tailwind)
- [x] 0.2 — Add `vitest` + `fast-check` dev dependencies and configure
- [x] 0.3 — Add `pdfjs-dist`, `jsPDF`, `html2canvas` dependencies
- [x] 0.4 — Verify `.kiro/hooks/on-save.md` triggers on file save in Kiro IDE
- [x] 0.5 — Add `.gitignore` (exclude `.env.local`, `node_modules`, `.next`)
- [x] 0.6 — Write `docs/README.md` and first ADR (ADR-001: client-side PDF extraction)
- [x] 0.7 — Verify `tsc --noEmit` passes on fresh scaffold
- [x] 0.8 — Commit scaffold on `feat/phase-0-scaffold`

---

## Phase 1 — Static Thermal-Roll UI
**Exit goal**: Opening `localhost:3000` shows the dark desk, the fax slot, and a static
thermal paper roll rendering a hardcoded `SummaryContract` correctly.

- [x] 1.1 — Build `DeskLayout` component (charcoal `#141518` background, centered slot)
- [x] 1.2 — Build `ThermalRoll` component (off-white `#F4F1EA` paper, monospaced font)
- [x] 1.3 — Build `RollHeader` sub-component (`TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1`)
- [x] 1.4 — Build `TitleBlock`, `SummaryBlock`, and `TakeawayList` sub-components
- [x] 1.5 — Build `DiagramCanvas` placeholder (blank canvas, correct dimensions)
- [x] 1.6 — Add `InputPanel` (URL text input + PDF file picker + FAX IT button)
- [x] 1.7 — Add `MuteToggle` button
- [x] 1.8 — Write Vitest unit tests for `TakeawayList` overflow bounds
- [x] 1.9 — Verify in browser: static roll renders without overflow
- [x] 1.10 — Commit on `feat/phase-1-static-ui`

---

## Phase 2 — Sound Engine
**Exit goal**: Clicking FAX IT plays the full dial-tone → handshake → printer-tick sequence
in a real browser. Mute toggle silences it cleanly.

- [x] 2.1 — Build `SoundEngine` module using Web Audio API
  - DTMF dial tones (standard 697/1209 Hz etc. pairs)
  - Fax handshake chirp (frequency sweep)
  - Line-tick sound (short noise burst, one per line of revealed text)
- [x] 2.2 — Wire `MuteToggle` to `SoundEngine`
- [x] 2.3 — Verify in real browser: sound plays, mute silences, unmute resumes
- [x] 2.4 — Write Vitest unit test: `SoundEngine` initializes without throwing
- [x] 2.5 — Commit on `feat/phase-2-sound`

---

## Phase 3 — URL Fetch + Gemini Summarize API Routes
**Exit goal**: `POST /api/fetch-url` returns clean plain text from a public URL.
`POST /api/summarize` returns a valid `SummaryContract` JSON from that text.

- [x] 3.1 — Build `POST /api/fetch-url`: fetch URL, strip HTML tags, truncate to 8000 chars
- [x] 3.2 — Build `POST /api/summarize`: call Gemini `gemini-flash-lite-latest` with structured prompt,
  parse and validate `SummaryContract` response
- [x] 3.3 — Define `SummaryContract` TypeScript type in `types/`
- [x] 3.4 — Add server-side `SummaryContract` validation (`validateContract`)
- [x] 3.5 — Write Vitest tests: validate contract schema, test field length enforcement
- [x] 3.6 🔒 — Confirm `GEMINI_API_KEY` env var set in `.env.local` (Vercel pending Phase 8)
- [x] 3.7 — Test against real Wikipedia URL: verify contract returned matches spec
- [x] 3.8 — Commit on `feat/phase-3-api-routes`

---

## Phase 4 — Client-Side PDF Extraction
**Exit goal**: Uploading a PDF runs `pdfjs-dist` in the browser, extracts text, and passes
it to the summarize API route, returning a valid `SummaryContract`.

- [x] 4.1 — Build `PDFExtractor` utility using `pdfjs-dist` (dynamic import, client-only)
- [x] 4.2 — Wire `InputPanel` file picker to `PDFExtractor`
- [x] 4.3 — Add file size guard (reject > 10 MB, show user-friendly error)
- [x] 4.4 — Truncate extracted text to 8000 chars before sending to API
- [x] 4.5 — Write Vitest test: mock PDF extraction, verify truncation
- [ ] 4.6 — Test with a real 5-page PDF in browser (rehearsed in Phase 8)
- [x] 4.7 — Commit on `feat/phase-4-pdf-extraction`

---

## Phase 5 — Full Happy Path (URL → Animated Roll)
**Exit goal**: Pasting a Wikipedia URL and clicking FAX IT plays sound and animates the
full thermal roll with live AI-generated content including the canvas diagram.

- [x] 5.1 — Wire `InputPanel` → fetch-url API → summarize API → `ThermalRoll` animation
- [x] 5.2 — Build line-by-line roll animation (progressive `visibleSteps` reveal synced with ticks)
- [x] 5.3 — Build Atkinson dithering algorithm in `DiagramCanvas`
  - Source-grounded structured mindmap keyed by `mindmap.center` and `mindmap.branches`
  - Apply 1-bit Atkinson dither (`lib/atkinsonDither.ts`) and render on canvas
- [x] 5.4 — Add loading state: "DIALING…" / "CONNECTING…" / "RECEIVING…" status text
- [x] 5.5 — Add error state: show friendly error message, reset button
- [x] 5.6 — Add "Fax Another" reset button
- [x] 5.7 — Verify API flow against live Wikipedia URL (`https://en.wikipedia.org/wiki/Fax`); visual UI check pending Chrome DevTools
- [ ] 5.8 — Commit Phase 5–7 changes

---

## Phase 6 — PDF Export
**Exit goal**: Clicking **Download 1-Page PDF** produces a clean, single-page PDF that
opens correctly and shows no overflow.

- [x] 6.1 — Build `ExportButton` component (`components/ExportButton.tsx`)
- [x] 6.2 — Use `html2canvas` to capture the `ThermalRoll` export container (`lib/exportPDF.ts`)
- [x] 6.3 — Use `jsPDF` to place the canvas image on a single A4 page (210mm × 297mm)
- [ ] 6.4 — Verify downloaded PDF in browser: opens in PDF viewer, fits one page (unit-tested with mocks; browser download verification pending)
- [ ] 6.5 — Commit Phase 6 changes

---

## Phase 7 — Property-Based Tests (1-Page Guarantee)
**Exit goal**: `vitest run` passes. `fast-check` PBT suite proves no valid `SummaryContract`
causes layout overflow in the `ThermalRoll` export container.

- [x] 7.1 — Write PBT: generate arbitrary valid `SummaryContract` values within spec limits
- [x] 7.2 — Mount `ThermalRoll` in jsdom container, extract rendered text, measure height
- [x] 7.3 — Assert rendered height ≤ 927px (`scrollHeight <= clientHeight`) for every generated contract
- [x] 7.4 — Run suite: record pass count in `PROGRESS.md` (79/79 pass across 10 test files)
- [ ] 7.5 — Commit Phase 7 changes

---

## Retro UI Redesign — 1980s Fax Machine Desk
- [x] R.1 — Centered 16:9 `public/fax-machine.png` stage on wooden desk (`DeskLayout.tsx`, `FaxMachine.tsx`)
- [x] R.2 — Percentage overlays: LED screen (`FAXROLL` / `DIALING...` / `RECEIVING...` / `COMPLETE`) + `perspective(900px) rotateX(18deg)` sloped control panel (`URL`/`PDF`, input slot, 3D `FAX IT` & `DOWNLOAD IT`, Mute toggle)
- [x] R.3 — Bottom-slot `overflow-hidden` mask (`top ~74%`, `left ~32%–75%`) + diagram-first feed + crisp node labels in `DiagramCanvas.tsx` + `Caveat`/`VT323` fonts (`ADR-002`)
- [x] R.4 — Angled resting pose (`-6deg`) + click-to-straighten (`0deg`) reading modal (`PaperExitSlot.tsx`)
- [x] R.5 — Vitest suite (`retroFaxUI.test.tsx` + `overflow.pbt.test.tsx`) passes (80/80)
- [ ] R.6 — Browser verification & fine-tuning of overlay alignment on `localhost:3000` (superseded by the Three.js scene below, ADR-003)

---

## Three.js 3D Scene (ADR-003)
**Exit goal**: the fax machine is a real-time 3D scene; the sheet feeds out of the bottom slot onto the desk and can be read upright in front of the camera.

- [x] T.1 — Install `three` + `@types/three`; ADR-003
- [x] T.2 — `FaxMachine3D.tsx` scene, LED, orbit, Reset View, HUD
- [x] T.3 — `SummaryContract` -> offscreen canvas -> paper `CanvasTexture` (Atkinson-dithered diagram)
- [x] T.4 — Paper feed: hidden until RECEIVING, flat above the desk, clipped inside the machine, `z 0.1 -> 2.35`, `rotation.z -> -0.08`
- [x] T.5 — Default camera (distance 4.1, elevation 0.50, look-at `(0, 0.7, 0.8)`), machine 63% of viewport height
- [x] T.6 — Bright warm lighting/colours; labelled `FAX IT` / `DOWNLOAD IT` 3D buttons wired to the real handlers (later replaced by the on-panel controls, T.14)
- [x] T.7 — Click-to-straighten reading mode (2.4 from camera, 85% viewport height, Esc / click outside)
- [x] T.8 — `paperPose.test.ts` (20 tests); suite 100/100
- [x] T.9 — Headless Chrome verification against the real Gemini flow
- [ ] T.10 — Real-browser check at 60 fps (typing/autofill into the on-panel input, trackpad/touch orbit, every key)
- [x] T.11 — Source-grounded structured mindmap replaces the generic prompt-keyword diagram; crisp renderer shared by 3D sheet and PDF
- [x] T.12 — Detailed hardware (bevelled housing, seam grooves, grille, roll flanges, handset cradle, helical cord)
- [x] T.13 — Retro office room, brighter lighting, cream body
- [x] T.14 — Top HUD removed; controls on the sloped panel via CSS `matrix3d` overlay
- [x] T.15 — `↺ RESET VIEW` pill, bottom-right
- [x] T.16 — Default camera: machine 76% of viewport height (measured on vertices)
- [x] T.17 — New tests (model 17, projection 6, framing); suite 123/123
- [x] T.18 — PDF filename double prefix fixed
- [x] T.19 — Mindmap embedded at bottom of Page 1; PNG compression shrinks verified PDF from ~9.7 MB to ~221 KB
- [ ] T.20 — Larger sheet text for 720p
- [x] T.21 — Bounded source-grounded `mindmap` added to SummaryContract, Gemini prompt and validation
- [x] T.22 — Shared crisp mindmap renderer: background-only dithering, clean text/borders/connectors
- [x] T.23 — Nested mindmap PBT + renderer/export tests; suite 117/117
- [x] T.24 — Real Gemini + 3D sheet + one-page PDF verified on isolated localhost:3002

---

## Phase 8 — Vercel Deploy & Demo Polish 🔒
**Exit goal**: App is live on Vercel, demo rehearsed, README complete, repo public.

- [ ] 8.1 🔒 — Deploy to Vercel (set `GEMINI_API_KEY` in Vercel environment)
- [x] 8.2 — Write `README.md` with one-paragraph description, live URL placeholder, and setup instructions
- [ ] 8.3 — Rehearse demo: Wikipedia URL in ≤ 15 s, PDF upload in ≤ 15 s, verify PDF download
- [x] 8.4 — Final check: `.kiro/` committed, `LICENSE` present, no secrets in repo
- [ ] 8.5 — Tag release `v1.0.0-kiroween`
