# Steering: 1-Page Thermal Layout Rules

These rules enforce the "strictly 1 page" guarantee. They are non-negotiable.

## SummaryContract Field Limits

| Field | Limit | Enforced by |
|---|---|---|
| `title` | ≤ 60 characters | Gemini prompt + client validation |
| `takeaways` | Exactly 5 items | Gemini prompt + client validation |
| Each takeaway | ≤ 120 characters | Gemini prompt + client validation |
| `diagramPrompt` | ≤ 80 characters | Gemini prompt + client validation |
| `pageCount` | Always `1` | Gemini prompt + client validation |

## ThermalRoll Export Container

- Fixed height: matches A4 proportion at the rendered pixel width.
- `overflow: hidden` on the export container — content cannot visually bleed.
- The `DiagramCanvas` has a fixed height (never grows with content).
- Font: monospaced, 14px base size, 1.5 line-height.
- Padding: 24px all sides inside the paper boundary.

## Property-Based Test Requirement

The Vitest + fast-check PBT suite **must** verify:

> For every arbitrary `SummaryContract` value that satisfies the field limits above,
> when rendered into the `ThermalRoll` export container,
> `scrollHeight <= clientHeight`.

This test must pass before Phase 7 is marked done.

## PDF Export Constraint

- `jsPDF` page size: A4 (210mm × 297mm).
- `html2canvas` capture must target only the export container, not the full page.
- If `html2canvas` output height exceeds one A4 page at the chosen scale, the export
  is broken — fix the layout, do not scale down the content.
