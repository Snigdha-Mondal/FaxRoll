# Design — FaxRoll

## Overview

FaxRoll is a single-page Next.js application. The UI is a dark charcoal desk (`#141518`)
with a centered fax machine slot that feeds out a thermal paper roll (`#F4F1EA`). All
state is local — no database, no authentication, no server-side sessions.

---

## Component Tree

```
app/page.tsx (root page)
└── DeskLayout
    ├── InputPanel
    │   ├── URLInput              (controlled text input)
    │   ├── PDFPicker             (file input, accept=".pdf")
    │   ├── FaxButton             ("FAX IT")
    │   └── StatusText            ("DIALING…" / "CONNECTING…" / "RECEIVING…" / error)
    ├── MuteToggle                (always visible during fax sequence)
    ├── ThermalRoll               (the paper roll, animated)
    │   ├── RollHeader            ("TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1")
    │   ├── TitleBlock            (bold title from SummaryContract)
    │   ├── SummaryBlock          (dense overview paragraph from SummaryContract)
    │   ├── TakeawayList          (7 items from SummaryContract)
    │   └── DiagramCanvas         (HTML5 Canvas, Atkinson dithered)
    └── ExportButton              ("Download 1-Page PDF", appears after roll completes)
```

---

## Data Flow

```
1. User pastes URL or selects PDF
   └── InputPanel validates input, enables FaxButton

2. User clicks FAX IT
   ├── If URL:  fetch('/api/fetch-url', { url }) → plainText
   ├── If PDF:  PDFExtractor (pdfjs-dist, client-side) → plainText
   └── Both paths truncate plainText to 8000 chars

3. fetch('/api/summarize', { text: plainText }) → SummaryContract

4. Client receives SummaryContract
   ├── SoundEngine.start()         (dial → handshake → ticks)
   └── ThermalRoll.animate()       (line-by-line reveal, ~200ms per line)
       └── DiagramCanvas.render()  (Atkinson dither on completion)

5. User clicks "Download 1-Page PDF"
   └── html2canvas(exportContainerRef) → jsPDF → download
```

---

## API Routes

### `POST /api/fetch-url`

```ts
// Request
{ url: string }

// Response 200
{ text: string }  // plain text, ≤ 8000 chars

// Response 400
{ error: string }  // invalid URL

// Response 500
{ error: string }  // fetch failed / timeout
```

**Implementation notes:**
- Use `fetch()` with a 10-second timeout (`AbortController`).
- Strip HTML with a simple regex or the `cheerio`-free approach: use a DOMParser-equivalent.
  Since this runs on Node.js (Vercel serverless), use regex strip: `text.replace(/<[^>]+>/g, ' ')`.
- Remove excess whitespace. Truncate to 8000 chars.

### `POST /api/summarize`

```ts
// Request
{ text: string }

// Response 200
{
  title: string;        // ≤ 80 chars
  summary: string;      // ≤ 400 chars
  takeaways: string[];  // exactly 7 items, each ≤ 200 chars
  mindmap: {
    center: string; // ≤ 24 chars
    branches: Array<{
      label: string; // ≤ 26 chars
      detail?: string; // ≤ 28 chars
    }>; // 4..6, all grounded in source text
  };
  pageCount: 1;
}

// Response 500
{ error: string }
```

**Gemini prompt template:**
```
You are an expert document summarizer creating a dense, information-rich cheat sheet. Return ONLY valid JSON with no markdown, no code fences, no explanation.

Schema:
{
  "title": "<document title, max 80 characters>",
  "summary": "<a dense, information-packed paragraph overview of the entire document, max 400 characters>",
  "takeaways": [
    "<detailed key point 1, max 200 characters>",
    "<detailed key point 2, max 200 characters>",
    "<detailed key point 3, max 200 characters>",
    "<detailed key point 4, max 200 characters>",
    "<detailed key point 5, max 200 characters>",
    "<detailed key point 6, max 200 characters>",
    "<detailed key point 7, max 200 characters>"
  ],
  "mindmap": {
    "center": "<central topic, max 24 characters>",
    "branches": [
      {
        "label": "<factual branch from source, max 26 characters>",
        "detail": "<optional factual source note, max 28 characters>"
      }
    ]
  },
  "pageCount": 1
}

Rules:
- Exactly 7 takeaways and 4–6 mindmap branches.
- Every mindmap center, label and detail must be grounded strictly in facts explicitly present in the source text.
- Every string field must fit within its character limit.
- pageCount is always 1.
- Return only the JSON object. No explanation, no markdown.

Document text:
{text}
```

---

## SoundEngine Design

```ts
class SoundEngine {
  private ctx: AudioContext;
  private muted: boolean = false;

  // Phase 1: DTMF dial tones
  // Dial a fake phone number: each digit = standard DTMF frequency pair
  // e.g., digit "1" = 697 Hz + 1209 Hz, 150ms on, 50ms gap
  dialSequence(): void

  // Phase 2: Handshake chirp
  // Frequency sweep: 300 Hz → 3000 Hz over 1.5 seconds (OscillatorNode, type='sawtooth')
  handshake(): void

  // Phase 3: Line ticks
  // Short burst of white noise (100ms) filtered through a BiquadFilterNode
  // Called once per line of text revealed
  tick(): void

  mute(): void
  unmute(): void
  stop(): void
}
```

---

## ThermalRoll Animation

- The roll starts off-screen (translated down or clipped).
- On `animate()`, each "line" of content is revealed by incrementally increasing the
  visible height using a CSS clip or a `max-height` transition.
- Timing: ~200ms per line, with a tick sound fired at each step.
- The `DiagramCanvas` renders last, after all text lines are revealed.

---

## Atkinson Dithering Algorithm

Atkinson dithering is a 1-bit dithering algorithm. It distributes 3/4 of the error
(not the full error like Floyd-Steinberg) across 6 neighboring pixels:

```
        X   1/8  1/8
  1/8  1/8  1/8
        1/8
```

Steps:
1. Convert source image to grayscale.
2. For each pixel (left to right, top to bottom):
   a. Round the grayscale value to 0 (black) or 255 (white).
   b. Compute error = original - rounded.
   c. Distribute error × (1/8) to the 6 neighbors above.
3. Render the resulting 1-bit pixel grid onto the canvas.

Atkinson dithering is applied only to the mindmap's subtle background shading.
`lib/mindmapCanvas.ts` then draws the center node, 4–6 branch boxes, connectors,
node borders, factual labels and optional details cleanly on top. This preserves
the thermal texture without turning text into dots. No external image is used.

---

## File Structure (application code)

```
app/
  layout.tsx           Root layout, Tailwind setup
  page.tsx             Main page — composes DeskLayout
  globals.css          Minimal: Tailwind directives only
  api/
    fetch-url/
      route.ts         POST /api/fetch-url
    summarize/
      route.ts         POST /api/summarize

components/
  DeskLayout.tsx
  InputPanel.tsx
  ThermalRoll.tsx
  RollHeader.tsx
  TitleBlock.tsx
  TakeawayList.tsx
  DiagramCanvas.tsx
  MuteToggle.tsx
  ExportButton.tsx
  StatusText.tsx

lib/
  soundEngine.ts       Web Audio API sound synthesis
  pdfExtractor.ts      pdfjs-dist wrapper (client-only, dynamic import)
  atkinsonDither.ts    Atkinson dithering algorithm
  validateContract.ts  SummaryContract validation (used server + client)
  exportPDF.ts         html2canvas + jsPDF export logic

types/
  summaryContract.ts   SummaryContract TypeScript type

__tests__/
  takeawayList.test.ts     Overflow bounds unit tests
  summaryContract.test.ts  Contract validation tests
  soundEngine.test.ts      SoundEngine init test
  pdfExtractor.test.ts     Mock extraction + truncation test
  overflow.pbt.test.ts     fast-check PBT suite (1-page guarantee)
```

---

## Styling Notes

- Desk background: `bg-[#141518]`
- Thermal paper: `bg-[#F4F1EA]`
- Thermal paper text: `font-mono text-sm text-zinc-900`
- Roll slot: centered, `max-w-2xl`, with a subtle inset shadow to simulate depth
- All thermal roll content is wrapped in a fixed-height export container with `overflow-hidden`
