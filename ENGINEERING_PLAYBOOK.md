# Engineering Playbook — FaxRoll

This file is the engineering manager. The agent reads it at the start of every session.

---

## The 9-Step Session Loop

Every session completes exactly one small, working, tested slice:

1. **Orient** — Read this Playbook, `PROGRESS.md`, and the current phase in `BACKLOG.md`.
2. **Select** — Pick the next unblocked task. Respect phase order. Stop at any 🔒 and ask.
3. **Plan** — Write a short plan: what changes, which files, how it will be verified.
4. **Build** — Build the smallest piece that does the job. No gold-plating.
5. **Test** — Write and run tests. Run the real thing and observe it working.
6. **Review** — Check own work for bugs, security issues, and standards violations.
7. **Record** — Update `PROGRESS.md` and any doc the change touched.
8. **Commit** — Commit with a clear message. Open a PR at the end of a slice.
9. **Reflect** — Log new tasks, risks, or decisions. Start the loop again.

---

## Roles

| Role | Who | Owns |
|---|---|---|
| Product owner | The human | Priorities, approvals, anything risky or external |
| Engineering manager | This Playbook | Process, standards, rules |
| Engineer | The AI agent | Planning, building, testing, keeping docs in sync |

---

## Source of Truth (highest wins)

1. What the product owner says right now
2. `PRD.md` (product intent)
3. `ARCHITECTURE.md` (technical shape)
4. This Playbook (process)
5. `BACKLOG.md` (concrete tasks)
6. Existing code and comments (may be stale)

If two documents conflict: surface the conflict and suggest a fix. Do not silently pick one.
If a detail is missing: propose adding it. Do not invent an unwritten decision.
If something is already decided: do not re-argue it.

---

## Phase Plan

Build phases in order. Get a thin end-to-end slice working before adding polish.
Do not work on a later phase while an earlier one has unproven exit criteria.

| Phase | Exit goal |
|---|---|
| 0 | Repo scaffold, all docs, `.kiro/` wired up, CI hook runs |
| 1 | Static thermal-roll UI renders correctly in browser |
| 2 | Sound engine plays full sequence; Mute toggle works |
| 3 | URL fetch + Gemini summarize API route returns valid SummaryContract |
| 4 | Client-side PDF extraction with pdfjs-dist works end-to-end |
| 5 | Full happy path: URL → summary → animated roll → canvas diagram |
| 6 | PDF export produces a clean single-page download |
| 7 | PBT suite passes; no layout overflow for any valid SummaryContract |
| 8 | Vercel deploy live; demo rehearsed against real URLs |

---

## Task Management

- One task at a time. Break big tasks into smaller ones before starting.
- Log new work discovered mid-task in `BACKLOG.md` instead of doing it immediately.
- Every task needs a clear outcome before starting (Definition of Ready).

## Definition of Ready

- [ ] The outcome is clear and unambiguous.
- [ ] All dependencies are already done.
- [ ] It fits in one session.
- [ ] The relevant docs have been read.

## Definition of Done

- [ ] It meets the stated goal.
- [ ] Tests pass (`vitest run`).
- [ ] It was run and seen working (evidence in `PROGRESS.md`).
- [ ] Self-reviewed for bugs, security, and standards.
- [ ] No secrets committed.
- [ ] Docs updated in the same commit.
- [ ] Build is green (`tsc --noEmit` passes).
- [ ] Committed with a clear message.

---

## Engineering Standards

- Follow existing patterns in the codebase. Where the codebase is silent, follow Next.js App
  Router and TypeScript best practices.
- Settings go in environment variables, not hard-coded.
- Keep it simple. No abstraction until it is needed twice.
- `SummaryContract` field limits are enforced at the Gemini prompt level AND validated
  client-side before rendering. Never render unvalidated AI output.
- All Tailwind classes for the thermal-roll and desk UI live in dedicated component files,
  not in `globals.css`.

## Testing and Verification

- "It compiles" is not "it works."
- Every feature slice must be verified by running it and recording what was observed.
- PBT tests (fast-check) must cover the 1-page overflow guarantee explicitly.
- For audio: verify that sound plays in a real browser session (record in PROGRESS.md).
- For the PDF export: verify the downloaded file opens and fits one page.

## Git and Commits

- Work on feature branches (`feat/phase-N-description`).
- Keep commits small and scoped to one logical change.
- Commit message format: `feat(phaseN): short description`.
- Only commit work that is clean, tested, and verified.
- Never force-push to main.

---

## Hard Rules (NEVER without product-owner approval)

- Delete or drop data
- Deploy to production or spend real money
- Commit secrets or personal data
- Weaken security to "make it work"
- Add a new npm dependency not in `ARCHITECTURE.md`
- Change a locked tech decision
- Expand scope beyond PRD

## Pause Checkpoints (ask before proceeding)

- Any change to `SummaryContract` shape
- Any change to Gemini prompt that affects output format
- Any new Vercel environment variable
- Any change that affects the PDF export layout
- Anything involving user-uploaded file handling

## When Stuck

Same failure twice on the same problem → stop, write a clear summary of the blocker in
`PROGRESS.md`, and ask the product owner with a recommended option. Do not loop.

---

## Memory (how to write PROGRESS.md)

After every session, write a dated entry containing:
- What was done (with evidence: test output, observed behavior)
- What is still open (flagged 🔴)
- Any new decisions (add to Decisions Log)
- Notes for the next session (last section, literally addressed to the next agent instance)

Good entry: "Ran `vitest run` — 12 tests pass. Opened http://localhost:3000, pasted
Wikipedia URL, roll animated correctly, sound played."  
Bad entry: "Implemented the thermal roll component. It works."

---

## Anti-Patterns to Avoid

- Reading full log output when searching for one error (search for the error string instead).
- Writing tests that pass by matching the docs rather than testing real behavior.
- Silently picking one side of a doc conflict.
- Polishing phase N+1 before phase N exit criteria are proven.
- Adding a dependency without checking if a native browser API already does the job.
- Faking data or test results to make a step look complete.
