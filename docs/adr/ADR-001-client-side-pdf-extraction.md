# ADR-001: Client-Side PDF Extraction with pdfjs-dist

**Date**: 2026-11-30  
**Status**: Accepted

## Context

FaxRoll needs to extract plain text from user-uploaded PDF files. The two options were:

1. **Server-side**: Upload the file to a Next.js API route, parse it on the server using
   a Node.js PDF library (e.g., `pdf-parse`), return the text.

2. **Client-side**: Parse the PDF entirely in the browser using `pdfjs-dist` (Mozilla's
   PDF.js compiled for browser use), never uploading the file to any server.

## Decision

Client-side extraction with `pdfjs-dist`.

## Consequences

**Positive:**
- No file data leaves the user's browser. Better privacy.
- No Vercel serverless function size or execution-time concern for large PDFs.
- No multipart form upload complexity.
- `pdfjs-dist` is the reference implementation for PDF parsing in JS; it is reliable
  and well-maintained.

**Negative:**
- The `pdfjs-dist` bundle (~3 MB gzipped) is loaded client-side. Mitigated with
  dynamic import (`import('pdfjs-dist')`) so it only loads when the user picks a PDF.
- No server-side caching of extracted text. Acceptable for a demo app.
- Worker setup for `pdfjs-dist` requires pointing `GlobalWorkerOptions.workerSrc`
  to the correct CDN path or bundled worker. Must be handled carefully in Next.js.
