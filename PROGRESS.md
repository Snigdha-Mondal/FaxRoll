# PROGRESS — FaxRoll

---

## Status

**Current phase**: Phase 8 — Deploy & Polish  
**Last session**: 2026-12-01  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 80/80 pass  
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
  - Updated `SummaryContract` (`title ≤ 80`, `summary ≤ 400`, `7 × takeaways ≤ 200`, `diagramPrompt ≤ 80`, `pageCount: 1`)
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

---

## Known Issues

- Browser UI + PDF download visual inspection could not be automated because Chrome remote debugging (`DevToolsActivePort`) was unavailable; live API flow and Next.js production build were verified, and PDF export + layout overflow were verified in Vitest (`75/75`).
- Sandbox blocks creating `.git/*.lock` files (`Permission denied`), so git commits/branches should be run by the user outside the sandbox (or with explicit permission).

---

## Notes for Next Session

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 8.

Three.js 3D scene committed at `1b7e6eb`. Run `npm run dev` to verify in browser:
1. Dark scene loads, 3D fax machine visible, orbit drag works
2. Paste a Wikipedia URL, click FAX IT → dial tones play, paper feeds from slot
3. Click the paper → springs upright for reading mode, Esc returns it
4. Click DOWNLOAD IT → PDF saves
5. Next: `git push origin main`, then deploy to Vercel (Phase 8.1 🔒)
