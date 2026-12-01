# Tasks — FaxRoll

Mirrors `BACKLOG.md`. This is the Kiro-native task list for the specs workflow.
Status: [ ] not started, [x] done, [~] in progress.

---

## Phase 0 — Scaffold & Docs

- [ ] 0.1 Initialize Next.js 14 (App Router, TypeScript, Tailwind)
- [ ] 0.2 Add vitest + fast-check dev dependencies
- [ ] 0.3 Add pdfjs-dist, jsPDF, html2canvas
- [ ] 0.4 Verify .kiro/hooks on-save hook fires in Kiro IDE
- [ ] 0.5 Add .gitignore
- [ ] 0.6 Write docs/README.md + ADR-001
- [ ] 0.7 Verify tsc --noEmit passes on scaffold
- [ ] 0.8 Commit feat/phase-0-scaffold

## Phase 1 — Static Thermal-Roll UI

- [ ] 1.1 DeskLayout component
- [ ] 1.2 ThermalRoll component
- [ ] 1.3 RollHeader sub-component
- [ ] 1.4 TitleBlock + TakeawayList sub-components
- [ ] 1.5 DiagramCanvas placeholder
- [ ] 1.6 InputPanel (URL + PDF picker + FAX IT button)
- [ ] 1.7 MuteToggle (UI only)
- [ ] 1.8 Vitest tests: TakeawayList overflow bounds
- [ ] 1.9 Browser verification: static roll renders
- [ ] 1.10 Commit feat/phase-1-static-ui

## Phase 2 — Sound Engine

- [ ] 2.1 SoundEngine module (dial, handshake, tick)
- [ ] 2.2 Wire MuteToggle to SoundEngine
- [ ] 2.3 Browser verification: sound plays, mute works
- [ ] 2.4 Vitest test: SoundEngine init
- [ ] 2.5 Commit feat/phase-2-sound

## Phase 3 — API Routes

- [ ] 3.1 POST /api/fetch-url
- [ ] 3.2 POST /api/summarize (Gemini call)
- [ ] 3.3 SummaryContract TypeScript type
- [ ] 3.4 Server-side contract validation
- [ ] 3.5 Vitest tests: schema + field limits
- [ ] 3.6 🔒 Confirm GEMINI_API_KEY in .env.local + Vercel
- [ ] 3.7 Real URL test (Wikipedia)
- [ ] 3.8 Commit feat/phase-3-api-routes

## Phase 4 — PDF Extraction

- [ ] 4.1 PDFExtractor utility (pdfjs-dist, client-only)
- [ ] 4.2 Wire InputPanel file picker
- [ ] 4.3 10 MB size guard
- [ ] 4.4 Truncation to 8000 chars
- [ ] 4.5 Vitest test: mock extraction + truncation
- [ ] 4.6 Real PDF test (5-page document)
- [ ] 4.7 Commit feat/phase-4-pdf-extraction

## Phase 5 — Full Happy Path

- [ ] 5.1 Wire InputPanel → APIs → ThermalRoll
- [ ] 5.2 Line-by-line roll animation
- [ ] 5.3 Atkinson dithering in DiagramCanvas
- [ ] 5.4 Loading status text
- [ ] 5.5 Error state + reset
- [ ] 5.6 "Fax Another" reset button
- [ ] 5.7 Browser verification: full flow with Wikipedia URL
- [ ] 5.8 Commit feat/phase-5-happy-path

## Phase 6 — PDF Export

- [ ] 6.1 ExportButton component
- [ ] 6.2 html2canvas capture of export container
- [ ] 6.3 jsPDF A4 packaging
- [ ] 6.4 Verify downloaded PDF fits one page
- [ ] 6.5 Commit feat/phase-6-pdf-export

## Phase 7 — Property-Based Tests

- [ ] 7.1 fast-check PBT: generate valid SummaryContracts
- [ ] 7.2 Mount ThermalRoll, measure rendered height
- [ ] 7.3 Assert scrollHeight <= clientHeight
- [ ] 7.4 Run suite, record pass count
- [ ] 7.5 Commit feat/phase-7-pbt

## Phase 8 — Deploy & Polish 🔒

- [ ] 8.1 🔒 Vercel deploy (set GEMINI_API_KEY)
- [ ] 8.2 README.md with live URL
- [ ] 8.3 Demo rehearsal (URL ≤ 15s, PDF ≤ 15s)
- [ ] 8.4 Final audit: .kiro/ committed, LICENSE present, no secrets
- [ ] 8.5 Tag v1.0.0-kiroween
