# Steering: Assets Policy

## No Copyrighted Assets — Absolute Rule

FaxRoll must not include, reference, or stream any copyrighted audio, image, font, or
other media file. This rule exists for two reasons:
1. Legal: the app will be publicly deployed.
2. Hackathon: Kiroween judges will inspect the repo.

## Audio

- **All audio is synthesized at runtime** using the Web Audio API.
- No MP3, WAV, OGG, or any other audio file may be added to the repo or loaded from a CDN.
- Permitted: Web Audio API oscillators, noise generators, and gain nodes.

## Images

- No stock photography, icon packs, or illustrations with restrictive licenses.
- The only "image" in the app is the HTML5 Canvas diagram, generated at runtime.
- If a placeholder image is needed during development, use a programmatically drawn
  canvas pattern (e.g., a grid or noise field). Never use a downloaded image file.

## Fonts

- Use system monospaced fonts (`font-family: monospace`) for the thermal roll.
- If a web font is added, it must be from Google Fonts (OFL license) or similar
  explicitly open license. Document the font choice in `docs/adr/`.

## Third-Party Code

- All npm packages must have MIT, Apache-2.0, BSD-2-Clause, or BSD-3-Clause licenses.
- Before adding any new package, verify its license. Log the check in `PROGRESS.md`.
- Do not vendor or copy code from packages with GPL or proprietary licenses.

## Secrets

- API keys, tokens, and credentials never enter the repository.
- Use `.env.local` locally and Vercel environment variables in production.
- `.env.local` is in `.gitignore`. `.env.example` (with placeholder values only) is committed.
