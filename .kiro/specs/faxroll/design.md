# Design — FaxRoll

## Overview

FaxRoll is a single-page Next.js 14 App Router application with no database,
authentication, or server session. The active interface is a full-viewport Three.js scene:
a procedurally generated room and oak desk hold a bevelled retro fax machine whose native
HTML controls are projected onto its sloped panel. A generated thermal sheet feeds from the
bottom slot, rests on the desk, and moves into a camera-facing reading pose when clicked.

All document and PDF rendering happens in the browser. The only AI boundary is the
server-side `POST /api/summarize` route, which reads `GEMINI_API_KEY` and calls
`gemini-flash-lite-latest`. No source PDF is uploaded to a server.

---

## Architecture

```text
Next.js 14 App Router
├── app/layout.tsx
└── app/page.tsx (client orchestration and fax state machine)
    ├── FaxMachine3D (dynamic import, ssr: false)
    │   ├── full-viewport WebGL scene, lights, room and desk
    │   ├── buildFaxMachine() procedural hardware model
    │   ├── projected HTML control overlay
    │   ├── LED CanvasTexture
    │   └── segmented paper mesh + generated 660×930 CanvasTexture
    └── offscreen text-only DOM target for PDF export

Browser-only modules
├── pdfExtractor       pdfjs-dist text extraction, ≤ 10 MB and ≤ 8000 chars
├── SoundEngine        Web Audio API synthesis
├── mindmapCanvas      shared mindmap layout and drawing
├── paperTexture       3D sheet composition
└── exportPDF          html2canvas + jsPDF

App Router handlers
├── POST /api/fetch-url
└── POST /api/summarize → Gemini gemini-flash-lite-latest
```

Three.js is excluded from server rendering through a dynamic client import. Tailwind CSS
styles the projected controls and small HUD elements; generated geometry, canvas textures,
and native browser APIs provide the scene, paper, audio, and diagrams.

---

## Components and Interfaces

### Fax state machine

`Home` owns:

```ts
type FaxStatus =
  | "idle"
  | "dialing"
  | "connecting"
  | "receiving"
  | "done"
  | "error";
```

It also owns the validated `SummaryContract`, mute state, current error message, a
single-run lock, and a monotonically increasing run ID. The run ID prevents stale async
work from changing state after reset.

`FaxMachine3D` is controlled through this interface:

```ts
interface FaxMachine3DProps {
  status: FaxStatus;
  errorMessage?: string;
  contract: SummaryContract | null;
  muted: boolean;
  onMuteToggle: () => void;
  onFax: (
    input: { type: "url"; url: string } | { type: "pdf"; file: File }
  ) => void;
  onExport: () => void;
  onReset: () => void;
}
```

The projected panel owns only transient control state: URL/PDF mode, URL text, selected
file, and whether the paper is in reading mode. It contains the status/error readout,
URL/PDF rocker, native URL or file input, sound rocker, and `FAX IT`, `DOWNLOAD IT`, and
`FAX ANOTHER` keys.

### End-to-end data flow

```text
1. User submits a URL or PDF.
2. Home initializes the SoundEngine during the user gesture and enters DIALING.
   ├── DTMF sequence starts.
   ├── URL: POST /api/fetch-url → plain text.
   └── PDF: pdfjs-dist extracts text locally in the browser.
3. After dialing, Home enters CONNECTING.
   ├── Fax handshake starts.
   └── POST /api/summarize sends ≤ 8000 characters.
4. The server calls Gemini, normalizes minor string overruns, performs nested
   SummaryContract validation, and returns only a valid contract.
5. The client validates the response again, enters RECEIVING, installs the contract,
   and plays 10 synthesized printer ticks at 220 ms intervals.
6. Independently, the 3D paper texture is generated and the segmented sheet feeds from
   the bottom slot for 2.4 seconds. Home then enters DONE.
7. DOWNLOAD IT captures the offscreen text target and combines it with a separately
   rendered mindmap PNG on one A4 page.
8. FAX ANOTHER invalidates pending work, closes and replaces the audio engine, and
   clears the contract, error, mute state, and status.
```

---

## Three.js Scene and Retro Hardware

`FaxMachine3D` creates one long-lived antialiased `WebGLRenderer`, a 45° perspective
camera, damped `OrbitControls`, fog, local clipping, and PCF shadows. The responsive
full-viewport scene contains warm hemisphere and directional lighting, generated vertical
wall paneling, trim, and a generated oak desk texture. The default camera frames the
machine at about three quarters of a 16:9 viewport while keeping the control panel legible.

`buildFaxMachine()` builds the hardware entirely from Three.js geometry:

- bevelled extruded cream housing with a 22° control panel and inset plate;
- lower-band seams, lip, creases, side trim, and a dark bottom paper slit;
- recessed LED window and bezel;
- speaker grille, roll trough, flanges, paper roll, and core;
- recessed handset tray, cradle posts, and a smoothed arched handset;
- a TubeGeometry cord following a 30-turn helix over a gravity-draped path.

The model exposes the machine group, key meshes, and `controlCorners()`, which returns the
four world-space corners of the panel region used by the HTML controls.

### Projected control overlay

The controls remain real accessible HTML inputs, switches, and buttons. Every animation
frame, the panel corners are projected through the camera and `quadToMatrix3d()` computes
a CSS `matrix3d` homography for the fixed `720×196` overlay. The overlay follows camera
orbit and resize, fades based on the plate-facing dot product, and becomes hidden and
non-interactive when behind the camera, too edge-on, or while the paper is in reading mode.

### LED status texture

The LED is a Three.js plane using an sRGB `CanvasTexture`. It maps application status to
`FAXROLL`, `DIALING...`, `CONNECTING`, `RECEIVING..`, `COMPLETE`, or `ERROR`, with green
monospaced text and generated scan lines. Replacing a status disposes the previous texture.

---

## Paper Feed and Reading Interaction

The A4-ratio sheet is a `1.4×1.98` PlaneGeometry with 24 vertical segments and a diffuse
Lambert material. It remains hidden until a validated contract exists in `receiving` or
`done`. A new contract regenerates its canvas texture and resets feed/read progress.

The paper feed is defined by pure functions in `lib/paperPose.ts`:

- it moves from center `z = 0.1` inside the machine to `z = 2.35` on the desk over 2.4 s;
- it stays flat at `y = 0.045`, above the desk, and settles to `rotation.z = -0.08`;
- a clipping plane at the machine front hides geometry still inside the housing;
- the mindmap edge exits first;
- the lead-edge curl only lifts vertices, affects the leading 40%, and relaxes to zero.

After feeding finishes, raycasting makes the visible sheet clickable. Read mode disables
orbit, removes clipping, moves the sheet 2.4 world units in front of the camera, faces it
toward the camera, and scales it to at most 85% of viewport height or 92% of viewport
width. The focus and return use the same reversible sine arc, peaking at `+1.15` world Y
and `+0.65` world Z. A per-frame clearance calculation prevents any paper edge from
crossing the desk. Escape or a click outside returns the sheet; orbit drags are not treated
as paper clicks.

---

## Document Input and API Boundaries

### Client-side PDF extraction

`lib/pdfExtractor.ts` dynamically imports `pdfjs-dist` only after PDF selection and runs
entirely in the browser. It rejects non-PDF MIME types and files over 10 MB before parsing,
uses a version-matched worker, extracts pages in order, normalizes whitespace, stops at
8000 characters, and rejects output shorter than 20 readable characters. The result is a
discriminated success/error object; PDF bytes never leave the browser.

### `POST /api/fetch-url`

```ts
// Request
{ url: string }

// Success
{ text: string } // normalized plain text, ≤ 8000 characters
```

The route accepts only HTTP/HTTPS URLs, identifies itself with a fixed user agent, requests
HTML or plain text, and enforces a 10-second abort timeout. For HTML it removes scripts,
styles, tags, common entities, and excess whitespace. It returns:

- `400` for malformed JSON, a missing URL, malformed URL, or unsupported protocol;
- `422` when fewer than 50 readable characters remain;
- `502` for an upstream non-success response, timeout, or fetch failure.

### `POST /api/summarize`

The route accepts `{ text: string }`, requires at least 20 characters, truncates to 8000,
and reads `GEMINI_API_KEY` only from the server environment. It calls
`gemini-flash-lite-latest` with `responseMimeType: "application/json"` and temperature
`0.3`. Prompt budgets are deliberately below the public contract limits: title 75,
summary 360, and each takeaway 185 characters. The prompt requires exactly seven
takeaways and four to six source-grounded mindmap branches.

The route strips accidental code fences, parses JSON, clamps minor string overruns without
repairing structural errors, and validates the full nested contract. It retries Gemini once
when parsing or validation fails. It returns `400` for an invalid request, `503` when the
server key is absent, and `500` after two invalid model responses or a Gemini failure.

---

## Data Models

```ts
type SummaryContract = {
  title: string;        // ≤ 80 characters
  summary: string;      // ≤ 400 characters
  takeaways: string[];  // exactly 7, each ≤ 200 characters
  mindmap: {
    center: string;     // non-empty, ≤ 24 characters
    branches: Array<{
      label: string;    // non-empty, ≤ 26 characters
      detail?: string;  // when present, ≤ 28 characters
    }>;                 // 4..6 branches
  };
  pageCount: 1;
};
```

`normalizeContract()` trims and word-clamps strings at every level but never adds or removes
takeaways or mindmap branches and never invents missing fields. `validateContract()` checks
top-level types and limits, exact takeaway count, nested mindmap object/array structure,
branch count, non-empty center and labels, optional-detail type and limit, and
`pageCount === 1`. Blank optional details are omitted from the clean returned object.
Server validation protects the API boundary; client validation prevents unvalidated AI
output from reaching canvas, WebGL, or export rendering.

Source grounding is established by the Gemini prompt, which forbids inference and outside
knowledge and asks for concrete facts from the supplied text. Runtime validation enforces
shape and bounds; it cannot independently prove semantic grounding.

---

## Shared Mindmap Renderer and Atkinson Dithering

`lib/mindmapCanvas.ts` is the single renderer used by the 3D paper texture, legacy
`DiagramCanvas`, and PDF export. It deterministically splits four to six branches between
left and right, places non-overlapping boxes around a center node, draws elbow connectors,
and wraps or shrinks center, label, and optional-detail text to bounded lines. Its default
backing canvas is `1200×280`.

Atkinson dithering is implemented in-house. Each grayscale pixel is quantized to black or
white and one eighth of its error is distributed to six forward neighbors, preserving the
algorithm's characteristic three-quarter error diffusion. Dithering applies only to a
subtle generated radial background. Connectors, endpoint dots, node fills, borders, labels,
details, and the center node are drawn afterward at full resolution, so all semantic marks
remain crisp and one-bit styled. No external image is used by the renderer.

---

## Thermal Layouts and One-Page Export

### 3D paper texture

`lib/paperTexture.ts` renders the active sheet to a fixed `660×930` offscreen canvas with
36 px padding and monospaced text. It uses measured wrapping for the overview and seven
numbered takeaways. The `MINDMAP` heading starts dynamically exactly 28 px after the final
takeaway, and the shared mindmap consumes the remaining bounded height. Texture generation
throws if no positive mindmap area remains.

### ThermalRoll contract-bound guarantee

The retained `ThermalRoll` compatibility surface is the executable layout oracle for the
strict contract limits. It remains exactly `656×927` px, uses 24 px padding and
`overflow: hidden`, and displays the `1200×280` mindmap backing canvas at a fixed 140 px CSS
height. The fast-check suite renders arbitrary valid contracts and asserts
`scrollHeight <= clientHeight`; it also checks exact maximum-length contracts and rejects
out-of-bounds contract values. The active 3D texture has separate maximum-contract layout
tests for its `660×930` canvas and dynamic 28 px gap.

### A4 PDF export

The active export target is an offscreen, text-only 656 px-wide DOM element. The mindmap is
rendered separately through the shared canvas renderer. `exportThermalRollToPdf()`
dynamically imports `html2canvas` and `jsPDF`, captures only the text target at scale 2,
and creates one portrait A4 page (`210×297` mm).

The exporter:

- paints the complete page `#F4F1EA`, including margins and unused space;
- uses 8 mm page margins and the natural text aspect ratio without shrinking content;
- places the mindmap PNG exactly 10 mm below the text block;
- limits the mindmap to its natural ratio and at most 62 mm high;
- embeds both PNGs with jsPDF `FAST` compression;
- rejects the export before image insertion if the natural composition exceeds Page 1;
- never calls `addPage`.

---

## Web Audio Design

`SoundEngine` lazily creates one `AudioContext` during the FAX IT user gesture and routes
all generated sound through a master gain. No audio files are loaded.

- **Dial:** DTMF pairs for `18005329255`; each digit uses two sine oscillators for 140 ms
  followed by a 50 ms gap.
- **Handshake:** a sawtooth exponential sweep from 300 Hz to 3000 Hz over 1.6 s, followed
  by a 1100 Hz CNG sine tone for 500 ms.
- **Printer ticks:** 70 ms generated white-noise buffers through a 2800 Hz band-pass filter
  with exponential gain decay.
- **Mute:** changes master gain to zero immediately while sequence timing continues;
  unmute restores gain at the current point.
- **Stop/reset:** closes the context, cancels future sequence work through the stopped flag,
  and replaces the module singleton for the next fax.

---

## Error Handling

| Boundary | Behavior |
|---|---|
| URL selection/fetch | Invalid URL input or route errors become the panel error readout; reset remains available. |
| PDF selection | Wrong MIME type and files over 10 MB are rejected before extraction; unreadable or protected PDFs return a friendly extraction error. |
| Summarization | Invalid request, missing server configuration, Gemini failures, and malformed contracts return JSON errors; the client enters `error`. |
| Async reset | Run IDs make late fetch, audio, or summarize completions no-ops after reset. |
| Rendering | Only a twice-validated contract is installed on the paper mesh. |
| PDF composition | Empty captures and one-page overflow throw; the current client logs export failures to the console. |

The projected LCD uses `role="status"` and `aria-live="polite"` for state and error text.
Action keys are disabled when their operation is unavailable, and `FAX ANOTHER` restores
the initial state after completion or error.

---

## Correctness Properties

The following invariants map the design to executable Vitest and fast-check checks.

### Property 1: Contract closure

For every generated `SummaryContract` satisfying all hard limits, nested validation succeeds
and reconstructs a contract with exactly seven takeaways, four to six branches, and
`pageCount: 1`. Any generated over-limit field or invalid count is rejected.

**Validates: Requirements 3.2, 3.3, 3.4**

**Tests: `validateContract.test.ts`, `overflow.pbt.test.tsx`**

### Property 2: One-page ThermalRoll bound

For every valid generated contract, a rendered `656×927` ThermalRoll has
`scrollHeight <= clientHeight`, fixed dimensions, hidden overflow, seven takeaways, and a
fixed-height diagram. Exact maximum-length contracts also fit the conservative height model.

**Validates: Requirements 5.2, 5.3, 5.4, 6.4, 7.3**

**Tests: `overflow.pbt.test.tsx`**

### Property 3: Atkinson one-bit output

For arbitrary image data, dithering preserves dimensions and alpha while every output
channel is either 0 or 255 before background recoloring.

**Validates: Requirements 6.3, 6.4**

**Tests: `atkinsonDither.test.ts`**

### Property 4: Mindmap layout safety

For branch counts 4, 5, and 6, every node stays within the canvas, branch boxes do not
overlap, text fitting respects width and line limits, and background dithering occurs before
crisp connectors and text.

**Validates: Requirements 6.1, 6.3, 6.4**

**Tests: `mindmapCanvas.test.ts`**

### Property 5: Paper feed safety

Across feed progress from 0 through 1, sheet movement is monotonic, no corner or curl
crosses the desk, the mindmap edge leads, clipping hides the in-machine portion, and the
final sheet clears the housing.

**Validates: Requirements 5.1, 5.4**

**Tests: `paperPose.test.ts`**

### Property 6: Reversible focus motion

For every focus progress `p`, the clearance offset equals the return offset at `1 - p`,
remains non-negative, and has zero endpoint displacement. Read scaling remains within the
height and width fill bounds.

**Validates: Requirements 5.1**

**Tests: `paperPose.test.ts`**

### Property 7: Projected controls

Panel corners map to overlay corners under perspective and affine cases, the homography
matrix uses the required CSS slots, and facing opacity is bounded and monotonic.

**Validates: Requirements 4.5, 5.5, 5.6**

**Tests: `projectOverlay.test.ts`**

### Property 8: Hardware geometry

Generated machine bounds, panel angle, slot, plate, LED, grille, roll flanges, handset, and
cord remain within their measured construction invariants.

**Validates: Requirements 5.1, 5.2**

**Tests: `faxMachineModel.test.ts`**

### Property 9: 3D texture flow

Maximum contract text fits the `660×930` texture, the mindmap gap is exactly 28 px after the
final takeaway, and the remaining mindmap height is positive.

**Validates: Requirements 5.3, 5.4, 6.1, 7.3**

**Tests: `paperTexture.test.ts`**

### Property 10: A4 composition

Export always constructs portrait A4, paints all `210×297` mm thermal, inserts no second
page, places the mindmap exactly 10 mm below text, uses two images when a mindmap is present,
and rejects natural overflow before saving.

**Validates: Requirements 7.2, 7.3**

**Tests: `exportPDF.test.ts`**

### Property 11: Input bounds

PDF MIME, 10 MB, readable-text, and 8000-character guards return the documented result
shape. URL route helper and response cases enforce protocol, timeout, readability, and
truncation behavior.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4**

**Tests: `pdfExtractor.test.ts`, `apiRoutes.test.ts`**

### Property 12: Audio lifecycle

The SoundEngine public API is safe before initialization, mute state is retained, and
singleton reset returns a new engine. Audible timing and browser playback remain
real-browser verification concerns.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

**Tests: `soundEngine.test.ts`**

## Testing Strategy

Vitest runs in jsdom, with fast-check used for bounded contract and layout properties.
Pure geometry, projection, validation, rendering order, texture flow, and export composition
are automated in focused unit and property suites. The `ThermalRoll` PBT supplements
jsdom's limited layout metrics with a conservative analytical height calculation and exact
maximum-length cases.

WebGL interaction, actual audio output, real network/Gemini calls, and downloaded-PDF visual
inspection require browser-level verification because the suite does not mount the full
`FaxMachine3D` scene or exercise real browser media APIs. Route tests cover helpers and
response logic but do not execute the complete App Router handlers against live services.

---

## Implementation Map

```text
app/page.tsx                    orchestration, state machine, hidden export target
app/api/fetch-url/route.ts      URL extraction boundary
app/api/summarize/route.ts      server-only Gemini boundary
components/FaxMachine3D.tsx     active scene, controls, LED, paper interaction
components/ThermalRoll.tsx      fixed layout/PBT compatibility surface
lib/faxMachineModel.ts          procedural bevelled machine geometry
lib/projectOverlay.ts           panel-to-screen homography
lib/paperPose.ts                feed, curl, focus and camera mathematics
lib/paperTexture.ts             660×930 3D paper CanvasTexture
lib/mindmapCanvas.ts            shared source-grounded mindmap renderer
lib/atkinsonDither.ts           in-house one-bit background dithering
lib/soundEngine.ts              synthesized fax audio
lib/pdfExtractor.ts             browser-only pdfjs-dist extraction
lib/validateContract.ts         normalization and nested validation
lib/exportPDF.ts                strict one-page A4 composition
types/summaryContract.ts        bounded contract types and limits
```
