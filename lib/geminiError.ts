/**
 * Turns whatever @google/generative-ai throws into a stable kind, an HTTP status
 * for our own API, a message that is safe and useful to show the user, and whether
 * a retry is worthwhile. The raw error is only ever logged server-side.
 */

export type GeminiErrorKind =
  | "rate_limit"
  | "overloaded"
  | "auth"
  | "bad_request"
  | "not_found"
  | "blocked"
  | "network"
  | "unknown";

export interface ClassifiedGeminiError {
  kind: GeminiErrorKind;
  /** HTTP status our /api/summarize should answer with. */
  status: number;
  /** Safe to show the user; never contains keys or raw upstream text. */
  message: string;
  /** Transient: another attempt moments later may succeed. */
  retryable: boolean;
}

function upstreamStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const s = (err as { status?: unknown }).status;
  if (typeof s === "number") return s;
  const m = String((err as { message?: unknown }).message ?? "").match(/\[(\d{3})[^\]]*\]/);
  return m ? Number(m[1]) : undefined;
}

export function classifyGeminiError(err: unknown): ClassifiedGeminiError {
  const message = String(
    err && typeof err === "object" ? (err as { message?: unknown }).message ?? "" : err ?? ""
  );
  const status = upstreamStatus(err);

  if (/blocked|SAFETY|PROHIBITED|RECITATION|finishReason/i.test(message) && !status) {
    return {
      kind: "blocked",
      status: 422,
      message:
        "The AI declined to summarize this document. Try a different file or a shorter excerpt.",
      retryable: false,
    };
  }
  if (status === 429 || /quota|rate.?limit|RESOURCE_EXHAUSTED/i.test(message)) {
    return {
      kind: "rate_limit",
      status: 429,
      message: "The AI service is busy or its quota is used up. Wait a minute and try again.",
      retryable: true,
    };
  }
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return {
      kind: "overloaded",
      status: 503,
      message: "The AI service is temporarily overloaded. Please try again in a moment.",
      retryable: true,
    };
  }
  if (status === 401 || status === 403) {
    return {
      kind: "auth",
      status: 502,
      message: "The AI service rejected the server's API key. The site owner needs to check GEMINI_API_KEY.",
      retryable: false,
    };
  }
  if (status === 404) {
    return {
      kind: "not_found",
      status: 502,
      message: "The configured AI model is not available. The site owner needs to update the model name.",
      retryable: false,
    };
  }
  if (status === 400) {
    return {
      kind: "bad_request",
      status: 502,
      message: "The AI service could not process this document. Try a different file.",
      retryable: false,
    };
  }
  if (/fetch failed|ECONN|ENOTFOUND|ETIMEDOUT|network|timeout|socket/i.test(message)) {
    return {
      kind: "network",
      status: 503,
      message: "Could not reach the AI service. Check your connection and try again.",
      retryable: true,
    };
  }
  return {
    kind: "unknown",
    status: 500,
    message: "Summarization failed unexpectedly. Please try again.",
    retryable: false,
  };
}
