# Requirements — FaxRoll

## Introduction

FaxRoll is a Next.js web application that summarizes documents (URLs and PDFs) into a
strict 1-page animated thermal-fax cheat sheet, with period-accurate synthesized audio and
a one-click PDF export. Built for Kiroween 2026 (Resurrection + Best Student Project).

## Requirements

### Requirement 1: URL Input and Text Extraction

**User Story**: As a user, I want to paste a public URL so that FaxRoll can summarize the
page content for me.

**Acceptance Criteria**:

1. WHEN the user pastes a valid HTTP/HTTPS URL into the input field
   THEN the app accepts it and enables the FAX IT button.

2. WHEN the user clicks FAX IT with a URL
   THEN the app calls `POST /api/fetch-url`, which fetches the page, strips HTML tags,
   and returns plain text truncated to 8000 characters.

3. WHEN the fetched URL returns a non-200 status or times out
   THEN the app displays a user-friendly error message and resets to the input state.

4. WHEN the URL points to a private or paywalled page that returns no readable text
   THEN the app displays a user-friendly error and does not call the summarize API.

---

### Requirement 2: PDF Upload and Text Extraction

**User Story**: As a user, I want to upload a study PDF so that FaxRoll can summarize it.

**Acceptance Criteria**:

1. WHEN the user selects a PDF file ≤ 10 MB
   THEN `pdfjs-dist` extracts the text client-side and the FAX IT button is enabled.

2. WHEN the user selects a file > 10 MB
   THEN the app rejects it immediately with a clear size-limit error, before any extraction.

3. WHEN the user selects a non-PDF file
   THEN the app rejects it with a clear file-type error.

4. WHEN PDF extraction completes
   THEN the extracted text is truncated to 8000 characters before being sent to the API.

---

### Requirement 3: AI Summarization

**User Story**: As a user, I want the extracted text to be condensed into a strict 1-page
cheat sheet so that I can absorb it quickly.

**Acceptance Criteria**:

1. WHEN plain text is sent to `POST /api/summarize`
   THEN the route calls Gemini `gemini-flash-lite-latest` with a structured prompt and returns
   a `SummaryContract` JSON object.

2. WHEN the Gemini response is received
   THEN the server validates it matches `SummaryContract` before returning it to the client.

3. The `SummaryContract` MUST contain:
   - `title`: string, ≤ 80 characters
   - `summary`: string, ≤ 400 characters
   - `takeaways`: string[], exactly 7 items, each ≤ 200 characters
   - `mindmap.center`: string, ≤ 24 characters
   - `mindmap.branches`: 4–6 objects
     - `label`: string, ≤ 26 characters, fact grounded in source text
     - `detail`: optional string, ≤ 28 characters, fact grounded in source text
   - `pageCount`: number, always 1

4. WHEN Gemini returns malformed JSON or a contract that fails validation
   THEN the API returns a 500 error and the client shows a friendly retry message.

5. The Gemini API key MUST NOT appear in any client-side code or bundle.

---

### Requirement 4: Audio Sequence

**User Story**: As a user, I want to hear authentic fax machine sounds so that the
retro experience feels immersive.

**Acceptance Criteria**:

1. WHEN the user clicks FAX IT
   THEN the browser synthesizes and plays: DTMF dial tones → fax handshake chirp →
   line-tick sounds (one per line of revealed text).

2. All audio MUST be synthesized using the Web Audio API. No audio files permitted.

3. WHEN the user clicks the Mute button
   THEN audio stops immediately.

4. WHEN the user clicks Unmute
   THEN audio resumes from the current point in the sequence.

5. The Mute/Unmute toggle MUST be visible at all times during the fax sequence.

---

### Requirement 5: Animated Thermal Roll

**User Story**: As a user, I want to watch the cheat sheet appear line by line so that
it feels like a real fax arriving.

**Acceptance Criteria**:

1. WHEN the summarize API returns a valid `SummaryContract`
   THEN the thermal roll animates into view, revealing content line by line.

2. The roll MUST display on an off-white background (`#F4F1EA`) in a monospaced font.

3. The roll MUST include the retro header: `TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1`.

4. The roll MUST display the title, overview summary, all 7 takeaways, and the canvas diagram.

5. The app MUST display status text during loading: "DIALING…" / "CONNECTING…" / "RECEIVING…".

6. WHEN an error occurs at any stage
   THEN the app displays a friendly error message and shows a reset button.

---

### Requirement 6: Source-Grounded Thermal Mindmap

**User Story**: As a user, I want a readable mindmap grounded in my source so that the
visual reinforces facts instead of showing a generic chart.

**Acceptance Criteria**:

1. WHEN the thermal roll renders
   THEN `DiagramCanvas` draws `SummaryContract.mindmap` as a center node connected to 4–6 factual branch boxes split left and right.

2. Every label and optional detail MUST come from the validated Gemini response, which is instructed to use only facts explicitly present in the source text.

3. Labels MUST automatically wrap or shrink inside their nodes. Dithering MUST be restricted to background shading; connectors, borders and text are drawn cleanly afterward.

4. The canvas MUST have a fixed CSS height that does not grow with content, and the Atkinson implementation MUST remain in-house.

---

### Requirement 7: PDF Export

**User Story**: As a user, I want to download a clean single-page PDF so that I can
print or save the cheat sheet.

**Acceptance Criteria**:

1. WHEN the thermal roll has fully rendered
   THEN a "Download 1-Page PDF" button is visible.

2. WHEN the user clicks the button
   THEN `html2canvas` captures the text block and `jsPDF` embeds both that capture and the rendered mindmap PNG on one A4 page.

3. The mindmap MUST appear on Page 1 exactly 10 mm below the 7 takeaways, and the entire A4 page MUST use the thermal-paper background `#F4F1EA` with no white gaps. The PDF MUST fit exactly one page with no overflow, cropping, or content scaling.

---

### Requirement 8: Kiro IDE Integration

**User Story**: As a hackathon judge, I want to see `.kiro/` configured and committed
so that I can verify the project used Kiro IDE.

**Acceptance Criteria**:

1. The `.kiro/` directory MUST be committed to the repo (never `.gitignored`).

2. `.kiro/steering/` MUST contain the tech stack, layout rules, and assets policy.

3. `.kiro/specs/faxroll/` MUST contain `requirements.md`, `design.md`, and `tasks.md`,
   kept in sync with the actual implementation.

4. `.kiro/hooks/` MUST contain an on-save hook that runs `tsc --noEmit` and `vitest run`.

5. A MIT `LICENSE` file MUST exist at the repo root.
