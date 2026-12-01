# PROGRESS — FaxRoll

---

## Status

**Current phase**: 0 — Scaffold & Docs  
**Last session**: 2026-11-30 (initial planning)  
**Build**: ⚪ Not yet initialized  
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

---

## Next

Start Phase 0, task 0.1: initialize the Next.js 14 project (App Router, TypeScript, Tailwind).

---

## Decisions Log

| Date | Decision | Why |
|---|---|---|
| 2026-11-30 | Client-side PDF extraction with pdfjs-dist | Avoids server upload, simpler Vercel deployment, no file-size serverless limits |
| 2026-11-30 | Gemini 1.5-flash (not Pro) | Faster, cheaper; structured JSON output is well within Flash capability |
| 2026-11-30 | jsPDF + html2canvas for export | Pure client-side, widely tested, no server roundtrip for export |
| 2026-11-30 | Web Audio API only, no audio files | Zero copyright risk, no CDN dependency, works offline |
| 2026-11-30 | SummaryContract capped at 5 takeaways × 120 chars + 60-char title | Empirically fits A4 at 14px monospace with the chosen layout margins |

---

## Known Issues

None yet.

---

## Notes for Next Session

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 0.

First task: run `npx create-next-app@latest` in the workspace root with TypeScript, Tailwind,
App Router, and no `src/` directory (keep flat structure for simplicity). Then install dev
dependencies (vitest, fast-check) and verify `tsc --noEmit` passes on the fresh scaffold.
