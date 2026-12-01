# Hook: On Save

Runs TypeScript type-check and the full Vitest suite on every file save.
Surfaces errors immediately so the build is never silently broken.

```json
{
  "hooks": [
    {
      "name": "typecheck-and-test",
      "event": "file:save",
      "match": "**/*.{ts,tsx}",
      "command": "npx tsc --noEmit && npx vitest run --reporter=verbose"
    }
  ]
}
```

**Expected behavior:**
- If `tsc` finds type errors, the hook output shows them and the agent stops to fix them.
- If any Vitest test fails, the hook output shows which test failed and why.
- The agent never marks a task "done" while this hook is reporting failures.

**Note for Kiro IDE:** This hook requires the Next.js project to be initialized
(Phase 0, task 0.1) before it will run successfully. Until then, the hook will
report "command not found" for `npx tsc` — that is expected.
