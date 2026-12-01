/**
 * Client-side PDF text extraction using pdfjs-dist.
 * Dynamic import — the ~3 MB bundle only loads when the user picks a PDF.
 * Never runs on the server (no file upload needed).
 *
 * Per ADR-001: client-side extraction preserves privacy and avoids
 * Vercel serverless upload limits.
 */

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_CHARS = 8000;

export type ExtractionResult =
  | { ok: true; text: string; pageCount: number }
  | { ok: false; error: string };

export async function extractPdfText(file: File): Promise<ExtractionResult> {
  // Guard: file type
  if (file.type !== "application/pdf") {
    return { ok: false, error: "Only PDF files are supported." };
  }

  // Guard: file size
  if (file.size > MAX_FILE_BYTES) {
    return {
      ok: false,
      error: `File is ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximum is 10 MB.`,
    };
  }

  try {
    // Dynamic import — loads pdfjs-dist only when needed
    const pdfjs = await import("pdfjs-dist");

    // Point the worker at the CDN copy that matches our installed version.
    // This avoids bundling the heavy worker into the main chunk.
    if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
    }

    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
    const pageCount = pdf.numPages;

    const textParts: string[] = [];
    let totalChars = 0;

    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      if (totalChars >= MAX_TEXT_CHARS) break;

      const page = await pdf.getPage(pageNum);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) => {
          // pdfjs text items have a `str` property
          if ("str" in item) return (item as { str: string }).str;
          return "";
        })
        .join(" ")
        .replace(/\s{2,}/g, " ")
        .trim();

      textParts.push(pageText);
      totalChars += pageText.length;
    }

    const fullText = textParts.join("\n").slice(0, MAX_TEXT_CHARS);

    if (fullText.trim().length < 20) {
      return {
        ok: false,
        error: "Could not extract readable text from this PDF.",
      };
    }

    return { ok: true, text: fullText, pageCount };
  } catch (err) {
    console.error("PDF extraction error:", err);
    return {
      ok: false,
      error: "Failed to read the PDF. Make sure it is not password-protected.",
    };
  }
}
