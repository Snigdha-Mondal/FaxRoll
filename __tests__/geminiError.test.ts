import { describe, it, expect } from "vitest";
import { classifyGeminiError } from "@/lib/geminiError";

const sdkError = (status: number, text: string) =>
  Object.assign(new Error(`[GoogleGenerativeAI Error]: Error fetching from https://x: [${status} ] ${text}`), { status });

describe("classifyGeminiError", () => {
  it("treats 429 / quota as a retryable rate limit", () => {
    const c = classifyGeminiError(sdkError(429, "Resource has been exhausted (e.g. check quota)."));
    expect(c).toMatchObject({ kind: "rate_limit", status: 429, retryable: true });
    expect(c.message).toMatch(/quota|busy/i);
  });

  it("treats 5xx as a retryable overload", () => {
    for (const s of [500, 502, 503, 504]) {
      expect(classifyGeminiError(sdkError(s, "The model is overloaded."))).toMatchObject({
        kind: "overloaded",
        status: 503,
        retryable: true,
      });
    }
  });

  it("reads the status out of the message when the error object has none", () => {
    const e = new Error("[GoogleGenerativeAI Error]: Error fetching: [503 Service Unavailable] overloaded");
    expect(classifyGeminiError(e).kind).toBe("overloaded");
  });

  it("treats auth and missing-model errors as non-retryable and points at the owner", () => {
    expect(classifyGeminiError(sdkError(403, "API key not valid"))).toMatchObject({ kind: "auth", retryable: false });
    expect(classifyGeminiError(sdkError(401, "unauthenticated")).kind).toBe("auth");
    expect(classifyGeminiError(sdkError(404, "models/x is not found"))).toMatchObject({
      kind: "not_found",
      retryable: false,
    });
  });

  it("treats a blocked response as non-retryable with a document-specific message", () => {
    const c = classifyGeminiError(new Error("[GoogleGenerativeAI Error]: Text not available. Response was blocked due to SAFETY"));
    expect(c).toMatchObject({ kind: "blocked", retryable: false });
    expect(c.message).toMatch(/different file|shorter/i);
  });

  it("treats a network failure as retryable", () => {
    expect(classifyGeminiError(new TypeError("fetch failed"))).toMatchObject({ kind: "network", retryable: true });
  });

  it("falls back to a generic message and never leaks the raw error or a key", () => {
    const raw = "boom key=AIzaSyFAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE123";
    const c = classifyGeminiError(new Error(raw));
    expect(c.kind).toBe("unknown");
    expect(c.message).not.toContain("AIza");
    for (const e of [null, undefined, "string", 42, {}]) {
      expect(classifyGeminiError(e).message.length).toBeGreaterThan(0);
    }
  });
});
