# BACKLOG — FaxRoll

Work is split into phases with clear exit goals. Complete phases in order.
Items marked 🔒 require product-owner approval before starting.
Items marked ✅ are done.

---

## Phase 0 — Scaffold & Docs
**Exit goal**: Repo has all planning docs, `.kiro/` wired up, Next.js project initialized,
and the on-save hook runs `tsc` + `vitest` without error.

- [ ] 0.1 — Initialize Next.js 14 project (App Router, TypeScript, Tailwind)
- [ ] 0.2 — Add `vitest` + `fast-check` dev dependencies and configure
- [ ] 0.3 — Add `pdfjs-dist`, `jsPDF`, `html2canvas` dependencies
- [ ] 0.4 — Verify `.kiro/hooks/on-save.md` triggers on file save in Kiro IDE
- [ ] 0.5 — Add `.gitignore` (exclude `.env.local`, `node_modules`, `.next`)
- [ ] 0.6 — Write `docs/README.md` and first ADR (ADR-001: client-side PDF extraction)
- [ ] 0.7 — Verify `tsc --noEmit` passes on fresh scaffold
- [ ] 0.8 — Commit scaffold on `feat/phase-0-scaffold`

---

## Phase 1 — Static Thermal-Roll UI
**Exit goal**: Opening `localhost:3000` shows the dark desk, the fax slot, and a static
thermal paper roll rendering a hardcoded `SummaryContract` correctly.

- [ ] 1.1 — Build `DeskLayout` component (charcoal `#141518` background, centered slot)
- [ ] 1.2 — Build `ThermalRoll` component (off-white `#F4F1EA` paper, monospaced font)
- [ ] 1.3 — Build `Header` sub-component (`TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1`)
- [ ] 1.4 — Build `TitleBlock` and `TakeawayList` sub-components
- [ ] 1.5 — Build `DiagramCanvas` placeholder (blank canvas, correct dimensions)
- [ ] 1.6 — Add `InputPanel` (URL text input + PDF file picker + FAX IT button, unstyled logic)
- [ ] 1.7 — Add `MuteToggle` button (UI only, no audio yet)
- [ ] 1.8 — Write Vitest unit tests for `TakeawayList` overflow bounds
- [ ] 1.9 — Verify in browser: static roll renders without overflow
- [ ] 1.10 — Commit on `feat/phase-1-static-ui`

---

## Phase 2 — Sound Engine
**Exit goal**: Clicking FAX IT plays the full dial-tone → handshake → printer-tick sequence
in a real browser. Mute toggle silences it cleanly.

- [ ] 2.1 — Build `SoundEngine` module using Web Audio API
  - DTMF dial tones (standard 697/1209 Hz etc. pairs)
  - Fax handshake chirp (frequency sweep)
  - Line-tick sound (short noise burst, one per line of revealed text)
- [ ] 2.2 — Wire `MuteToggle` to `SoundEngine`
- [ ] 2.3 — Verify in real browser: sound plays, mute silences, unmute resumes
- [ ] 2.4 — Write Vitest unit test: `SoundEngine` initializes without throwing
- [ ] 2.5 — Commit on `feat/phase-2-sound`

---

## Phase 3 — URL Fetch + Gemini Summarize API Routes
**Exit goal**: `POST /api/fetch-url` returns clean plain text from a public URL.
`POST /api/summarize` returns a valid `SummaryContract` JSON from that text.

- [ ] 3.1 — Build `POST /api/fetch-url`: fetch URL, strip HTML tags, truncate to 8000 chars
- [ ] 3.2 — Build `POST /api/summarize`: call Gemini `gemini-1.5-flash` with structured prompt,
  parse and validate `SummaryContract` response
- [ ] 3.3 — Define `SummaryContract` TypeScript type in `src/types/`
- [ ] 3.4 — Add server-side `SummaryContract` validation (zod or manual)
- [ ] 3.5 — Write Vitest tests: validate contract schema, test field length enforcement
- [ ] 3.6 🔒 — Confirm `GEMINI_API_KEY` env var set in `.env.local` and Vercel project settings
- [ ] 3.7 — Test against real Wikipedia URL: verify contract returned matches spec
- [ ] 3.8 — Commit on `feat/phase-3-api-routes`

---

## Phase 4 — Client-Side PDF Extraction
**Exit goal**: Uploading a PDF runs `pdfjs-dist` in the browser, extracts text, and passes
it to the summarize API route, returning a valid `SummaryContract`.

- [ ] 4.1 — Build `PDFExtractor` utility using `pdfjs-dist` (dynamic import, client-only)
- [ ] 4.2 — Wire `InputPanel` file picker to `PDFExtractor`
- [ ] 4.3 — Add file size guard (reject > 10 MB, show user-friendly error)
- [ ] 4.4 — Truncate extracted text to 8000 chars before sending to API
- [ ] 4.5 — Write Vitest test: mock PDF extraction, verify truncation
- [ ] 4.6 — Test with a real 5-page PDF: verify contract returned
- [ ] 4.7 — Commit on `feat/phase-4-pdf-extraction`

---

## Phase 5 — Full Happy Path (URL → Animated Roll)
**Exit goal**: Pasting a Wikipedia URL and clicking FAX IT plays sound and animates the
full thermal roll with live AI-generated content including the canvas diagram.

- [ ] 5.1 — Wire `InputPanel` → fetch-url API → summarize API → `ThermalRoll` animation
- [ ] 5.2 — Build line-by-line roll animation (CSS transform or JS requestAnimationFrame)
- [ ] 5.3 — Build Atkinson dithering algorithm in `DiagramCanvas`
  - Accept a source image URL or a generated placeholder pattern
  - Apply 1-bit Atkinson dither and render on canvas
- [ ] 5.4 — Add loading state: "DIALING…" / "CONNECTING…" / "RECEIVING…" status text
- [ ] 5.5 — Add error state: show friendly error message, reset button
- [ ] 5.6 — Add "Fax Another" reset button
- [ ] 5.7 — Test full flow in browser with Wikipedia URL (record evidence in PROGRESS.md)
- [ ] 5.8 — Commit on `feat/phase-5-happy-path`

---

## Phase 6 — PDF Export
**Exit goal**: Clicking **Download 1-Page PDF** produces a clean, single-page PDF that
opens correctly and shows no overflow.

- [ ] 6.1 — Build `ExportButton` component
- [ ] 6.2 — Use `html2canvas` to capture the `ThermalRoll` export container
- [ ] 6.3 — Use `jsPDF` to place the canvas image on a single A4 page
- [ ] 6.4 — Verify downloaded PDF: opens in browser PDF viewer, fits one page
- [ ] 6.5 — Commit on `feat/phase-6-pdf-export`

---

## Phase 7 — Property-Based Tests (1-Page Guarantee)
**Exit goal**: `vitest run` passes. `fast-check` PBT suite proves no valid `SummaryContract`
causes layout overflow in the `ThermalRoll` export container.

- [ ] 7.1 — Write PBT: generate arbitrary valid `SummaryContract` values within spec limits
- [ ] 7.2 — Mount `ThermalRoll` in a headless container, measure rendered height
- [ ] 7.3 — Assert `scrollHeight <= clientHeight` for every generated contract
- [ ] 7.4 — Run suite: record pass count in PROGRESS.md
- [ ] 7.5 — Commit on `feat/phase-7-pbt`

---

## Phase 8 — Vercel Deploy & Demo Polish 🔒
**Exit goal**: App is live on Vercel, demo rehearsed, README complete, repo public.

- [ ] 8.1 🔒 — Deploy to Vercel (set `GEMINI_API_KEY` in Vercel environment)
- [ ] 8.2 — Write `README.md` with one-paragraph description, live URL, and setup instructions
- [ ] 8.3 — Rehearse demo: Wikipedia URL in ≤ 15 s, PDF upload in ≤ 15 s
- [ ] 8.4 — Final check: `.kiro/` committed, LICENSE present, no secrets in repo
- [ ] 8.5 — Tag release `v1.0.0-kiroween`
