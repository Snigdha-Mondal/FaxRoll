# ADR-002: Handwritten & Retro LED Fonts via Google Fonts (OFL)

**Status**: Accepted  
**Date**: 2026-12-01

## Context

The retro 1980s fax machine redesign requires a readable handwritten study-note aesthetic for the thermal sheet body and a period-accurate segmented/dot-matrix retro monospace font for the LED screen and fax header (`TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1`). Per `.kiro/steering/assets-policy.md`, any web font must use an explicitly open license (such as Google Fonts OFL) and be documented in `docs/adr/`.

## Decision

Load `Caveat` (weights `500`, `700`, SIL Open Font License 1.1) and `VT323` (weight `400`, SIL Open Font License 1.1) from Google Fonts via `next/font/google` in `app/layout.tsx`, mapped to Tailwind font utilities `font-hand` and `font-vt`.

## Consequences

- Zero copyrighted font assets in the repository; both fonts are OFL-licensed and self-hosted by Next.js at build time.
- System monospace remains the fallback for tests (`jsdom`) and environments without web fonts.
- `Caveat` maintains compact glyph widths so worst-case `SummaryContract` values (`80` / `400` / `7×200`) still fit inside the `656px × 927px` 1-page A4 export container.
