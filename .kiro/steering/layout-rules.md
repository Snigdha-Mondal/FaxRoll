# Steering: 1-Page Thermal Layout Rules

These rules enforce the "strictly 1 page" guarantee. They are non-negotiable.

## SummaryContract Field Limits

| Field | Limit | Enforced by |
|---|---|---|
| `title` | ≤ 80 characters | Gemini prompt + client validation |
| `summary` | ≤ 400 characters | Gemini prompt + client validation |
| `takeaways` | Exactly 7 items | Gemini prompt + client validation |
| Each takeaway | ≤ 200 characters | Gemini prompt + client validation |
| `mindmap.center` | ≤ 24 characters | Gemini prompt + client validation |
| `mindmap.branches` | 4 to 6 items | Gemini prompt + client validation |
| Each branch `label` | ≤ 26 characters | Gemini prompt + client validation |
| Optional branch `detail` | ≤ 28 characters | Gemini prompt + client validation |
| `pageCount` | Always `1` | Gemini prompt + client validation |

## ThermalRoll Export Container

- Fixed size: `656px × 927px` (matches A4 210:297 proportion without exceeding 297mm).
- `overflow: hidden` on the export container — content cannot visually bleed.
- The mindmap canvas has fixed CSS height (`140px`) in `ThermalRoll`; its backing canvas is `1200×280` for crisp labels.
- Atkinson dithering is restricted to mindmap background shading. Connectors, borders, labels and details are drawn cleanly afterward.
- Font: monospaced, 14px title / 12px body.
- Padding: 24px all sides inside the paper boundary (`p-6`).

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
