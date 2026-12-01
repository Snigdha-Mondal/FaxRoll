# FaxRoll

**Fax it. Learn it.**

FaxRoll resurrects the 1980s thermal fax machine as a UI metaphor for AI-powered document summarization. Paste any public URL or upload a PDF (up to 10 MB), click **FAX IT**, and watch a strict 1-page cheat sheet feed out of the fax slot line by line with period-accurate synthesized DTMF dial tones, handshake chirps, and printer ticks (all via the Web Audio API), topped off with an in-house 1-bit Atkinson-dithered diagram and a one-click single-page A4 PDF download. Built for **Kiroween 2026** (Resurrection + Best Student Project).

- **Live URL**: *Pending Phase 8 Vercel deployment*
- **License**: [MIT](./LICENSE)

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **AI Summarization**: Google Gemini API (`gemini-flash-lite-latest`) via server-side `/api/summarize`
- **PDF Text Extraction**: `pdfjs-dist` (runs 100% client-side, no server upload)
- **Audio**: Native Web Audio API (runtime-synthesized DTMF, handshake sweep, and line ticks; zero audio files)
- **Graphics**: HTML5 Canvas + custom in-house Atkinson 1-bit dithering
- **PDF Export**: `html2canvas` + `jsPDF` (strict 1-page A4 export)
- **Testing**: Vitest + `fast-check` property-based tests (1-page overflow guarantee)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set your Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npx tsc --noEmit
npx vitest run
npm run build
```
