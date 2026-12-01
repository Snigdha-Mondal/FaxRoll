# PROGRESS — FaxRoll

---

## Status

**Current phase**: 2 — Sound Engine  
**Last session**: 2026-11-30  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 20/20 pass  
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
- [x] **Phase 1 complete** — full static thermal-roll UI renders in browser
  - DeskLayout, ThermalRoll, RollHeader, TitleBlock, TakeawayList, DiagramCanvas (placeholder)
  - InputPanel (URL + PDF modes), MuteToggle (UI-only), StatusText
  - validateContract lib (server + client)
  - `tsc --noEmit` ✅ clean
  - `vitest run` ✅ 20/20 tests pass
  - Committed on `feat/phase-1-static-ui` (74da257)

---

## Next

Start Phase 2: build the `SoundEngine` module (DTMF dial tones → handshake chirp → line ticks), all synthesized via Web Audio API, then wire `MuteToggle` to it.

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

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 2.

Phase 1 done (`feat/phase-1-static-ui`, 74da257). The app shows the full static UI at
`localhost:3000` — dark desk, thermal roll with hardcoded demo contract, URL/PDF input.
Phase 2: build `lib/soundEngine.ts` using Web Audio API only. Wire MuteToggle.
