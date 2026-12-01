import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { validateContract } from "@/lib/validateContract";

const PROMPT_TEMPLATE = (text: string) => `You are a document summarizer. Return ONLY valid JSON with no markdown, no code fences, no explanation.

Schema:
{
  "title": "<document title, max 60 characters>",
  "takeaways": [
    "<key point 1, max 120 characters>",
    "<key point 2, max 120 characters>",
    "<key point 3, max 120 characters>",
    "<key point 4, max 120 characters>",
    "<key point 5, max 120 characters>"
  ],
  "diagramPrompt": "<one-line description of a simple diagram, max 80 characters>",
  "pageCount": 1
}

Rules:
- Exactly 5 takeaways. Never fewer, never more.
- Every string field must fit within its character limit. Count carefully.
- pageCount is always the number 1.
- Return only the JSON object. No explanation, no markdown, no code fences.

Document text:
${text}`;

export async function POST(req: NextRequest) {
  let text: string | undefined;

  try {
    const body = (await req.json()) as { text?: string };
    text = body.text;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!text || typeof text !== "string" || text.trim().length < 20) {
    return NextResponse.json(
      { error: "text is required and must be at least 20 characters" },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Summarization service not configured" },
      { status: 503 }
    );
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-lite-latest" });

    const result = await model.generateContent(PROMPT_TEMPLATE(text.slice(0, 8000)));
    const raw = result.response.text().trim();

    // Strip markdown code fences if Gemini adds them despite instructions
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Gemini returned non-JSON:", cleaned.slice(0, 200));
      return NextResponse.json(
        { error: "AI returned an unreadable response. Please try again." },
        { status: 500 }
      );
    }

    const validation = validateContract(parsed);
    if (!validation.ok) {
      console.error("Contract validation failed:", validation.error, parsed);
      return NextResponse.json(
        { error: `AI response did not meet format requirements: ${validation.error}` },
        { status: 500 }
      );
    }

    return NextResponse.json(validation.contract);
  } catch (err) {
    console.error("Gemini API error:", err);
    return NextResponse.json(
      { error: "Summarization failed. Please try again." },
      { status: 500 }
    );
  }
}
