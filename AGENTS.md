# AGENTS.md — FaxRoll

**Read `ENGINEERING_PLAYBOOK.md` before doing any work.**

---

## What This Project Is

FaxRoll is a Next.js web app that resurrects the 1980s thermal fax machine as a UI
metaphor for AI-powered document summarization. Users paste a URL or upload a PDF,
click FAX IT, and receive a strict 1-page animated cheat sheet with period-accurate
synthesized fax sounds. Built for the Kiroween 2026 hackathon (Resurrection category).

See `PRD.md` for full product intent. See `ARCHITECTURE.md` for the technical shape.

---

## 8 Golden Rules

1. **Small, verified slices.** Never leave the build broken.
2. **Evidence over assertion.** "Done" means you ran it and saw it work.
3. **Respect fixed decisions.** Changing any locked tech choice means asking the product owner.
4. **Use the shared building blocks.** Don't hard-wire Gemini or any vendor into UI components.
5. **Never** commit secrets, personal data, copyrighted assets, or real API keys.
6. **Stop and ask** when stuck twice on the same problem, or when anything is unclear or sensitive.
7. **Keep docs in sync with code.** Update `PROGRESS.md` every session. Doc drift = bug.
8. **Verify without drowning in output.** Search logs for the error; don't read them in full.

---

## Fixed Decisions (locked — ask before changing)

| Decision | Value |
|---|---|
| Framework | Next.js 14 App Router + TypeScript |
| Styling | Tailwind CSS |
| AI | Gemini API — `gemini-flash-lite-latest` |
| PDF extraction | `pdfjs-dist` (client-side only) |
| Audio | Web Audio API (synthesized, no files) |
| Canvas | HTML5 Canvas + custom Atkinson dithering |
| PDF export | `jsPDF` + `html2canvas` |
| Testing | Vitest + `fast-check` |
| Deployment | Vercel |

---

## Where to Find Things

| Need | File |
|---|---|
| Product intent, scope, success criteria | `PRD.md` |
| Technical shape, stack, data flow | `ARCHITECTURE.md` |
| Session process, checklists, rules | `ENGINEERING_PLAYBOOK.md` |
| What to build next | `BACKLOG.md` |
| Where we left off, decisions, known issues | `PROGRESS.md` |
| Kiro spec requirements | `.kiro/specs/faxroll/requirements.md` |
| Kiro spec design | `.kiro/specs/faxroll/design.md` |
| Kiro spec tasks | `.kiro/specs/faxroll/tasks.md` |
| Steering: tech stack | `.kiro/steering/tech-stack.md` |
| Steering: layout rules | `.kiro/steering/layout-rules.md` |
| Steering: assets policy | `.kiro/steering/assets-policy.md` |
| Architecture decisions | `docs/adr/` |
| Docs index | `docs/README.md` |
