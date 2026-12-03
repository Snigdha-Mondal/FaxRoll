![faxroll-thumbnail](https://raw.githubusercontent.com/Snigdha-Mondal/FaxRoll/main/docs/images/faxroll-thumbnail.gif)

# FaxRoll

**Fax it. Learn it.**

### Live demo: [https://fax-roll.vercel.app/](https://fax-roll.vercel.app/)

FaxRoll resurrects the 1980s thermal fax machine as a UI metaphor for AI-powered document summarization. Paste any public URL or upload a PDF (up to 10 MB), click **FAX IT**, and watch a strict 1-page cheat sheet feed out of the fax slot line by line with period-accurate synthesized DTMF dial tones, handshake chirps, and printer ticks (all via the Web Audio API), topped off with a mindmap built from the facts in your source (crisp labels over a retro in-house Atkinson-dithered texture) and a one-click single-page A4 PDF download. Built for **Kiroween 2026** (Resurrection + Best Student Project).

- **Live URL**: [https://fax-roll.vercel.app/](https://fax-roll.vercel.app/)
- **License**: [MIT](./LICENSE)

## How the Idea Came About

Students and developers spend a lot of time facing material they will never read in full: long Wikipedia articles, lecture PDFs, sprawling READMEs. AI summaries help, but they usually come back as a wall of bullet points that is forgotten as quickly as it is read.

This entry is for Kiroween 2026, whose category is **Resurrection**, so the question became: what old technology could be brought back to make summaries feel like something? The 1980s thermal fax machine fit. A fax takes a page, sends it down a phone line in a burst of unmistakable noise, and prints it on the other end. You hear it dial, hear the handshake, and watch the page come out. FaxRoll keeps that ritual and keeps the one-page limit, and turns the limit into a hard rule instead of a style choice: whatever you feed it, you get exactly one page back.

## How I Built It

**Spec first, with Kiro.** Before writing any application code I wrote the planning documents (product requirements, architecture, an engineering playbook, a phased backlog and a progress log) and set up the `.kiro/` folder: steering files for the locked tech stack, the one-page layout rules and a no-copyrighted-assets rule, plus a spec with requirements, design and tasks. The working method came from a guide I followed, *How I Built DeftBench with an AI Agent Loop*: build one small slice at a time, count a slice as done only when it has been run and seen working, and stop and ask before changing a locked decision.

**Phases 0 to 8, each ending in a working build:** scaffold, static thermal-paper UI, synthesized sound, URL fetch and Gemini summarization, client-side PDF extraction, the full happy path, one-page PDF export, property-based tests, then deployment.

**How it works**

- You paste a URL or pick a PDF. URLs are fetched and stripped to text by a server route. PDF text is extracted in the browser with `pdfjs-dist`, so the PDF file itself is never uploaded. Only the extracted text, capped at 8,000 characters, is sent on for summarizing.
- A server route sends the text to Gemini and requires a strict JSON contract back: a title, a short overview, exactly seven takeaways and a mindmap. Every field has a length limit, checked on the server and again in the browser.
- The mindmap is meant to come from facts in the source. Gemini is told to use only what the text states. Over-long strings are trimmed, and anything structurally wrong (for example the wrong number of takeaways or branches) is rejected and retried. The checks enforce the shape and the lengths; they cannot guarantee the facts, which still depend on the model.
- All sound is generated at runtime with the Web Audio API: DTMF dial tones, a handshake sweep and printer ticks. There are no audio files.
- The page feeds out of the slot of a real-time 3D fax machine built with Three.js. You can orbit the camera, click the sheet to stand it up and read it, and press the keys on the machine's front panel to fax, download or start over.
- **Download** produces a single A4 PDF with the same text and mindmap, painted on thermal-paper cream.
- 147 automated tests cover the contract, the layout and the PDF export. Property-based tests (`fast-check`) generate arbitrary valid summaries and check that every one fits on one page.

**It changed along the way.** The first version was a flat photo of a fax machine with HTML laid over it. It worked but could not do what I wanted, which was paper that actually slides out and can be picked up. I replaced it with the Three.js scene (recorded in `docs/adr/`).

## Problems I Faced Along the Way

- **A secret in git.** My API key ended up in the first scaffold commit and GitHub's push protection blocked the push. I rewrote the history to remove the file, rotated the key, and confirmed `.env.local` is ignored.
- **A model that disappeared.** The Gemini model I planned to use (`gemini-1.5-flash`) returned 404 for my key. I listed the models the key could actually reach and switched to `gemini-flash-lite-latest`.
- **Tooling surprises.** `create-next-app` refused the folder name because of the capital letters, so I set the project up by hand. The Next.js version I first installed was flagged as vulnerable, and Next 14 rejects `next.config.ts`, so it became `next.config.mjs`.
- **Diagrams that did not mean anything.** My first diagrams were chosen from keywords in a prompt, so they looked plausible and often had nothing to do with the document. Dithering also turned their labels into noise. I replaced them with the structured, source-grounded mindmap, and apply the dither only to the background so the text stays crisp.
- **The one-page guarantee.** A longer summary can overflow a page, so I fixed a length limit on every field, sized the sheet to the A4 ratio, and wrote property-based tests that try to break it.
- **Making a 3D fax machine behave.** The paper first clipped through the desk and the machine. A clipping plane at the slot and a pose that keeps the sheet above the desk fixed that. Later, a bug that looked like the sheet passing through the buttons was really the front-panel controls reappearing on top of it, so they now stay hidden until the sheet lands. Three.js had also changed its lighting scale and dropped a shadow type since the examples I started from.
- **Controls on the machine, not above it.** The buttons and input live on the machine's sloped panel. I project the panel's corners through the 3D camera and warp a normal HTML control strip to match with a CSS `matrix3d`, which keeps real inputs, typing and the file picker working.
- **A PDF that was one shade off.** The page color rendered a single level different from the images on it, which showed as faint boxes. The cause was jsPDF rounding colors to two decimals. I measured the rendered pixels to find it and wrote the exact color value myself. The same pass fixed an oversized gap above the mindmap and a PDF that was close to 10 MB.
- **"Summarization failed."** A PDF once failed with that generic message even though the same text summarized fine when I tested it. The route did not retry temporary Gemini errors and hid the real reason. It now retries them and says whether it was a quota limit, an overload or a blocked document.
- **Testing a WebGL scene.** Headless Chrome renders it at about 7 frames per second, so I checked behavior, pixels and PDF contents rather than timing, and I kept my test servers separate because several dev servers sharing one build cache corrupted it.

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **AI Summarization**: Google Gemini API (`gemini-flash-lite-latest`) via server-side `/api/summarize`
- **PDF Text Extraction**: `pdfjs-dist` (runs 100% client-side, no server upload)
- **Audio**: Native Web Audio API (runtime-synthesized DTMF, handshake sweep, and line ticks; zero audio files)
- **3D Scene**: Three.js (`three` 0.187), a real-time WebGL fax machine you can orbit, with the controls pinned to its front panel as HTML warped by a CSS `matrix3d`
- **Graphics**: HTML5 Canvas for the source-grounded mindmap, with custom in-house Atkinson 1-bit dithering used only for the background texture so labels stay crisp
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
