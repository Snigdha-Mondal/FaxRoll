# Architecture — FaxRoll

## Stack (all decisions locked — changes need product-owner approval)

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 14 (App Router) + TypeScript | Vercel-native, file-based routing, easy API routes |
| Styling | Tailwind CSS | Utility-first, no runtime CSS-in-JS overhead |
| AI | Gemini API (`gemini-flash-lite-latest`) | Fast, cheap, good at structured JSON output |
| PDF extraction | `pdfjs-dist` (client-side) | No server upload needed; runs in browser |
| Audio | Web Audio API (native) | Zero external files; synthesized tones |
| Canvas graphics | HTML5 Canvas + custom Atkinson dithering | No third-party image library |
| PDF export | `jsPDF` + `html2canvas` | Widely used, client-side only |
| Testing | Vitest + `fast-check` | Fast unit tests + property-based overflow guarantees |
| Deployment | Vercel (Hobby tier) | Free, zero-config Next.js deploy |

---

## System Shape

```
Browser
├── InputPanel          URL text input OR PDF file picker
│   └── PDFExtractor    pdfjs-dist, runs entirely client-side
├── FaxMachine (UI)
│   ├── SoundEngine     Web Audio API — dial tones, handshake, ticks
│   ├── ThermalRoll     Animated paper roll, line-by-line reveal
│   │   ├── Header      Monospaced retro header
│   │   ├── TitleBlock  Bold title from JSON contract
│   │   ├── Takeaways   Bounded key-takeaway list
│   │   └── DiagramCanvas  HTML5 Canvas, Atkinson dithering
│   └── MuteToggle
└── ExportButton        html2canvas → jsPDF → download

Next.js API Routes (Vercel serverless functions)
├── POST /api/fetch-url     Fetches a public URL, strips HTML, returns plain text
└── POST /api/summarize     Receives plain text, calls Gemini, returns SummaryContract JSON

Gemini API (external)
└── gemini-flash-lite-latest Input: plain text ≤ 8000 chars. Output: SummaryContract JSON
```

---

## SummaryContract (the strict 1-page JSON contract)

```ts
type MindmapBranch = {
  label: string;          // ≤ 26 chars, factual branch from the source
  detail?: string;       // ≤ 28 chars, optional factual source note
};

type SummaryContract = {
  title: string;           // ≤ 80 chars
  summary: string;         // ≤ 400 chars — dense paragraph overview
  takeaways: string[];     // exactly 7 items, each ≤ 200 chars
  mindmap: {
    center: string;        // ≤ 24 chars
    branches: MindmapBranch[]; // 4..6 branches
  };
  pageCount: 1;            // always 1 — enforced by prompt and by PBT
};
```

The Gemini prompt instructs the model to return only valid JSON matching this type,
with hard character limits on every field. The PBT suite tests that any valid
SummaryContract renders without overflow in the ThermalRoll component.

---

## Data Flow (happy path)

```
User input (URL or PDF text)
  → [client] extract plain text
  → POST /api/fetch-url (URL only) → plain text
  → POST /api/summarize            → SummaryContract JSON
  → [client] SoundEngine starts
  → [client] ThermalRoll animates line by line
  → [client] MindmapCanvas renders a source-grounded radial mindmap (dithered background only)
  → [client] ExportButton captures text and embeds the crisp mindmap PNG at the bottom of Page 1
```

---

## Key Constraints

- **1-page guarantee**: SummaryContract field limits + CSS `overflow: hidden` on ThermalRoll
  export container + PBT suite together make overflow impossible for valid contracts.
- **No secrets in client bundle**: Gemini API key lives only in `process.env.GEMINI_API_KEY`
  on the server; it is never sent to the browser.
- **No copyrighted assets**: All audio is synthesized at runtime. No MP3/WAV files in repo.
- **Vercel serverless limits**: API routes target ≤ 10 s execution. URL fetch + Gemini call
  comfortably fits; no streaming needed for the demo.
