import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const generateContent = vi.fn();

vi.mock("@google/generative-ai", () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel() {
      return { generateContent };
    }
  },
}));

const VALID = {
  title: "Atomic and Molecular Structure",
  summary: "Covers the Schrodinger equation, particle in a box and molecular orbital theory.",
  takeaways: ["a", "b", "c", "d", "e", "f", "g"].map((x) => `Point ${x} from the source.`),
  mindmap: {
    center: "Atomic Structure",
    branches: [
      { label: "Schrodinger equation" },
      { label: "Particle in a box" },
      { label: "Molecular orbitals", detail: "Butadiene and benzene" },
      { label: "Crystal field theory" },
    ],
  },
  pageCount: 1,
};

const ok = (body: unknown = VALID) => ({ response: { text: () => JSON.stringify(body) } });
const upstream = (status: number, text: string) =>
  Object.assign(new Error(`[GoogleGenerativeAI Error]: Error fetching: [${status} ] ${text}`), { status });

async function post(text = "Some extracted PDF text about chemistry that is long enough.") {
  const { POST } = await import("@/app/api/summarize/route");
  const res = await POST(
    new NextRequest("http://localhost/api/summarize", {
      method: "POST",
      body: JSON.stringify({ text }),
    })
  );
  return { status: res.status, body: (await res.json()) as Record<string, unknown> };
}

describe("POST /api/summarize resilience", () => {
  beforeEach(() => {
    vi.resetModules();
    generateContent.mockReset();
    vi.stubEnv("GEMINI_API_KEY", "test-key-not-real");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("returns the contract on a normal response", async () => {
    generateContent.mockResolvedValueOnce(ok());
    const { status, body } = await post();
    expect(status).toBe(200);
    expect((body.mindmap as { branches: unknown[] }).branches).toHaveLength(4);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("retries a transient 503 once and then succeeds", async () => {
    generateContent
      .mockRejectedValueOnce(upstream(503, "The model is overloaded."))
      .mockResolvedValueOnce(ok());
    const { status } = await post();
    expect(status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("gives up on repeated 429s and says it is a quota/busy problem, not a generic failure", async () => {
    generateContent.mockRejectedValue(upstream(429, "Resource has been exhausted (check quota)."));
    const { status, body } = await post();
    expect(status).toBe(429);
    expect(String(body.error)).toMatch(/quota|busy/i);
    expect(String(body.error)).not.toMatch(/^Summarization failed\. Please try again\.$/);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("does not retry a bad API key and tells the owner", async () => {
    generateContent.mockRejectedValue(upstream(403, "API key not valid."));
    const { status, body } = await post();
    expect(status).toBe(502);
    expect(String(body.error)).toMatch(/GEMINI_API_KEY/);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("reports a blocked response specifically and does not retry", async () => {
    generateContent.mockResolvedValue({
      response: {
        text: () => {
          throw new Error("[GoogleGenerativeAI Error]: Text not available. Response was blocked due to SAFETY");
        },
      },
    });
    const { status, body } = await post();
    expect(status).toBe(422);
    expect(String(body.error)).toMatch(/different file|shorter/i);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("still retries a malformed answer and recovers", async () => {
    generateContent
      .mockResolvedValueOnce({ response: { text: () => "not json at all" } })
      .mockResolvedValueOnce(ok());
    const { status } = await post();
    expect(status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("never echoes the API key or raw upstream text to the client", async () => {
    generateContent.mockRejectedValue(new Error("boom test-key-not-real leaked"));
    const { body } = await post();
    expect(JSON.stringify(body)).not.toContain("test-key-not-real");
    expect(JSON.stringify(body)).not.toContain("boom");
  });
});
