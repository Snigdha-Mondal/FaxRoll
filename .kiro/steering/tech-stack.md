# Steering: Tech Stack

These decisions are locked. Changing any of them requires explicit product-owner approval.

## Framework
- **Next.js 14** with App Router and TypeScript.
- No Pages Router. No `src/` directory.
- Deployed to **Vercel** (Hobby tier).

## Styling
- **Tailwind CSS** only. No CSS-in-JS libraries (styled-components, emotion).
- UI tokens: desk background `#141518`, thermal paper `#F4F1EA`.

## AI
- **Gemini API** — model `gemini-flash-lite-latest`.
- Called only from server-side API routes (`/api/summarize`). Never from client code.
- API key stored in `GEMINI_API_KEY` environment variable. Never committed to the repo.
- Output must conform to `SummaryContract` (see `ARCHITECTURE.md`).

## PDF Extraction
- **`pdfjs-dist`** — runs entirely client-side in the browser.
- No server-side PDF parsing. No file uploads to any server.
- Maximum file size: 10 MB (enforced client-side before extraction).

## Audio
- **Web Audio API** (native browser API) only.
- Zero external audio files (no MP3, WAV, OGG). All sound synthesized at runtime.
- Sounds required: DTMF dial tones, fax handshake chirp, line-tick printer sound.

## Graphics
- **HTML5 Canvas** for the diagram visual.
- Atkinson dithering algorithm implemented in-house (no third-party dithering library).
- Output: 1-bit black-and-white only (matches thermal paper aesthetic).

## PDF Export
- **`jsPDF`** + **`html2canvas`** — both client-side only.
- Output: single A4 page. No multi-page output allowed.

## Testing
- **Vitest** for unit and integration tests.
- **`fast-check`** for property-based tests (1-page overflow guarantee).
- No other test frameworks.
