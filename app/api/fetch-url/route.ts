import { NextRequest, NextResponse } from "next/server";

const MAX_CHARS = 8000;
const TIMEOUT_MS = 10_000;

/** Strips HTML tags and collapses whitespace to plain text. */
function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function POST(req: NextRequest) {
  let url: string | undefined;

  try {
    const body = (await req.json()) as { url?: string };
    url = body.url;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }

  // Basic URL validation
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return NextResponse.json(
      { error: "Only http and https URLs are supported" },
      { status: 400 }
    );
  }

  // Fetch with timeout
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        // Identify ourselves; some servers block default Node fetch UA
        "User-Agent": "FaxRoll/1.0 (hackathon project; github.com/faxroll)",
        Accept: "text/html,text/plain",
      },
    });
    clearTimeout(timer);

    if (!response.ok) {
      return NextResponse.json(
        { error: `Remote server returned ${response.status}` },
        { status: 502 }
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    const rawText = await response.text();

    const plain = contentType.includes("text/html")
      ? htmlToText(rawText)
      : rawText.replace(/\s{2,}/g, " ").trim();

    if (plain.length < 50) {
      return NextResponse.json(
        { error: "Page returned no readable text" },
        { status: 422 }
      );
    }

    return NextResponse.json({ text: plain.slice(0, MAX_CHARS) });
  } catch (err) {
    clearTimeout(timer);
    const isAbort =
      err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      { error: isAbort ? "Request timed out" : "Failed to fetch URL" },
      { status: 502 }
    );
  }
}
