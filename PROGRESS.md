# PROGRESS — FaxRoll

---

## Status

**Current phase**: 5 — Full Happy Path  
**Last session**: 2026-12-01  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 59/59 pass  
**Blocking issues**: None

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
- [x] **Phase 4 complete** — client-side PDF extraction with pdfjs-dist
  - Dynamic import, CDN worker, 10 MB guard, type guard, 8000-char truncation
  - Full PDF path wired in page.tsx
  - `tsc --noEmit` ✅ clean, `vitest run` ✅ 59/59 pass
  - Committed on `feat/phase-4-pdf-extraction` (dba1874)
  - **Browser verification needed**: upload a PDF → confirm summary appears

---

## Next

Start Phase 5: wire the full animated roll (line-by-line reveal), real Atkinson dithering on DiagramCanvas, loading states, error state, and "Fax Another" reset.

---

## Decisions Log

| Date | Decision | Why |
|---|---|---|
| 2026-11-30 | Client-side PDF extraction with pdfjs-dist | Avoids server upload, simpler Vercel deployment, no file-size serverless limits |
| 2026-11-30 | Gemini 1.5-flash (not Pro) | Faster, cheaper; structured JSON output is well within Flash capability |
| 2026-11-30 | jsPDF + html2canvas for export | Pure client-side, widely tested, no server roundtrip for export |
| 2026-11-30 | Web Audio API only, no audio files | Zero copyright risk, no CDN dependency, works offline |
| 2026-12-01 | Switched Gemini model from `gemini-1.5-flash` → `gemini-flash-lite-latest` | `gemini-1.5-flash` returned 404 for this API key; live model discovery confirmed `gemini-flash-lite-latest` as the working fast model |
| 2026-11-30 | SummaryContract capped at 5 takeaways × 120 chars + 60-char title | Empirically fits A4 at 14px monospace with the chosen layout margins |

---

## Known Issues

None yet.

---

## Notes for Next Session

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 4.

Phase 3 done (`feat/phase-3-api-routes`, 0fe3e48). URL input now calls real Gemini API.
Verify in browser: `npm run dev` → paste a Wikipedia URL → real summary should appear.
Phase 4: build pdfjs-dist client-side extractor. Watch for the worker setup gotcha
documented in ADR-001 — `GlobalWorkerOptions.workerSrc` must point to the CDN path.
