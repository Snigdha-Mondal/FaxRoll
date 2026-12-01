# PROGRESS — FaxRoll

---

## Status

**Current phase**: 4 — Client-Side PDF Extraction  
**Last session**: 2026-12-01  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 47/47 pass  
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
- [x] **Phase 3 complete** — URL fetch + Gemini summarize API routes
  - `POST /api/fetch-url`: real fetch, HTML strip, 10s timeout, 8000-char truncation
  - `POST /api/summarize`: Gemini 1.5-flash, structured prompt, server-side validation
  - Full happy path wired in page.tsx: dial runs with fetch, handshake runs with Gemini
  - `tsc --noEmit` ✅ clean
  - `vitest run` ✅ 47/47 pass
  - Committed on `feat/phase-3-api-routes` (0fe3e48)
  - **Browser verification needed**: `npm run dev` → paste Wikipedia URL → confirm Tudor (or other) summary appears

---

## Next

Start Phase 4: build `lib/pdfExtractor.ts` with `pdfjs-dist` (client-side, dynamic import), wire into `InputPanel`, add 10 MB guard and 8000-char truncation.

---

## Decisions Log

| Date | Decision | Why |
|---|---|---|
| 2026-11-30 | Client-side PDF extraction with pdfjs-dist | Avoids server upload, simpler Vercel deployment, no file-size serverless limits |
| 2026-11-30 | Gemini 1.5-flash (not Pro) | Faster, cheaper; structured JSON output is well within Flash capability |
| 2026-11-30 | jsPDF + html2canvas for export | Pure client-side, widely tested, no server roundtrip for export |
| 2026-11-30 | Web Audio API only, no audio files | Zero copyright risk, no CDN dependency, works offline |
| 2026-11-30 | Upgraded Next.js from 14.2.29 → 14.2.35 | 14.2.29 had a known security vulnerability |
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
