# PROGRESS — FaxRoll

---

## Status

**Current phase**: 3 — URL Fetch + Gemini API Routes  
**Last session**: 2026-11-30  
**Build**: 🟢 `tsc --noEmit` clean, `vitest run` 32/32 pass  
**Blocking issues**: None — requires `GEMINI_API_KEY` in `.env.local` for task 3.6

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
- [x] **Phase 2 complete** — Web Audio API sound engine, MuteToggle wired
  - DTMF dial tones (1-800-FAXROLL number, standard frequency pairs)
  - Handshake chirp: sawtooth sweep 300→3000 Hz + 1100 Hz CNG tone
  - Line tick: bandpass-filtered white noise burst per revealed line
  - Master GainNode for glitch-free mute/unmute
  - Singleton lifecycle with resetSoundEngine()
  - `tsc --noEmit` ✅ clean
  - `vitest run` ✅ 32/32 pass
  - Committed on `feat/phase-2-sound` (5858492)
  - **Browser verification**: run `npm run dev`, click FAX IT, confirm sound plays and mute works

---

## Next

Start Phase 3: build `POST /api/fetch-url` and `POST /api/summarize` with the real Gemini API call. Requires `GEMINI_API_KEY` in `.env.local`.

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

Start at: `AGENTS.md` → `ENGINEERING_PLAYBOOK.md` → this file → `BACKLOG.md` Phase 3.

Phase 2 done (`feat/phase-2-sound`, 5858492). Clicking FAX IT now plays the full DTMF
dial sequence, handshake chirp, and line ticks. MuteToggle silences instantly via
master GainNode. Phase 3: implement real API routes — URL fetch and Gemini summarize.
Confirm GEMINI_API_KEY is set in .env.local before starting task 3.7.
