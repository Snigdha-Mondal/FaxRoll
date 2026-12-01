# PRD — FaxRoll

**Hackathon**: Kiroween 2026  
**Category**: Resurrection + Best Student Project  
**Deadline**: Friday, Dec 4 2026 at 2:00 PM PST (Dec 5, 3:30 AM IST)  
**Sprint length**: 4 days

---

## 1. Problem

Students and developers face information overload. Long articles, READMEs, and lecture PDFs
sit unread because there is no fast, satisfying way to extract what matters. Modern AI
summaries feel sterile; they produce bullet walls with no tactile payoff.

## 2. Solution

FaxRoll resurrects the 1980s thermal fax machine as a UI metaphor. The user drops a URL or
PDF and clicks **FAX IT**. The browser synthesizes period-accurate fax dial tones, then feeds
out a scrolling thermal paper roll that reveals a strict 1-page AI-generated cheat sheet in
real time. The result feels like receiving important intelligence by wire.

## 3. Users

- University students condensing lecture notes or textbook chapters before an exam.
- Developers skimming a long README or documentation page before deciding whether to use a library.
- Anyone who wants a tactile, memorable summary of a long web article.

## 4. Core User Journey

1. User lands on the app (dark charcoal desk UI, `#141518`).
2. User pastes a public URL **or** uploads a PDF (≤ 10 MB).
3. User clicks **FAX IT**.
4. Browser plays synthesized DTMF dial tones → fax handshake chirp → line-tick sounds
   (all via Web Audio API; a Mute/Unmute toggle is always visible).
5. The fax slot feeds out an off-white thermal paper roll (`#F4F1EA`) in real time.
6. The roll reveals:
   - Retro monospaced header: `TO: STUDENT | FROM: FAXROLL | PAGE 1 OF 1`
   - Bold title
   - Strictly bounded key takeaways (AI-generated, guaranteed to fit one page)
   - A black-and-white Atkinson-dithered diagram rendered on HTML5 Canvas
7. A **Download 1-Page PDF** button exports a clean single-page printable cheat sheet.
8. A **Fax Another** button resets the UI.

## 5. What Is In Scope

- URL input (public HTTP/HTTPS pages): fetch → extract text server-side in an API route.
- PDF upload (≤ 10 MB): extract text client-side with `pdf.js`.
- Gemini API call (server-side API route) to compress extracted text into a strict JSON contract.
- Animated thermal-paper-roll reveal (CSS/JS animation, line by line).
- Web Audio API synthesized sound suite (dial tones, handshake, printer ticks).
- Mute/Unmute toggle.
- Atkinson dithering on HTML5 Canvas (applied to a generated or placeholder visual).
- Single-page PDF export (client-side, using `jsPDF` or `html2canvas` + `jsPDF`).
- Vercel deployment.
- Full `/.kiro/` configuration committed and visible to judges.
- MIT LICENSE at repo root.
- Property-based tests (Vitest + fast-check) guaranteeing 1-page overflow safety.

## 6. What Is Out of Scope

- User accounts, authentication, or any persistent storage.
- Paid external services beyond the Gemini API.
- Native mobile app.
- Multi-page output.
- Real fax machine hardware integration.
- Copyrighted audio files (all sound is synthesized).
- Private or paywalled URLs.

## 7. Success Criteria for the Demo

- Paste a Wikipedia URL → cheat sheet rolls out in ≤ 15 seconds.
- Upload a 5-page PDF → cheat sheet rolls out in ≤ 15 seconds.
- Sound plays by default; Mute toggle silences it cleanly.
- Downloaded PDF fits exactly one page.
- PBT suite passes: no layout overflow for any valid input within spec.
- `/.kiro/` is committed, populated, and passes judge inspection.
