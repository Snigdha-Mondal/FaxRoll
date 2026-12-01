import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { validateContract } from "@/lib/validateContract";

const PROMPT_TEMPLATE = (text: string) => `You are an expert document summarizer creating a dense, information-rich cheat sheet. Return ONLY valid JSON with no markdown, no code fences, no explanation.

Schema:
{
  "title": "<document title, max 80 characters>",
  "summary": "<a dense, information-packed paragraph overview of the entire document, max 400 characters>",
  "takeaways": [
    "<detailed key point 1, max 200 characters>",
    "<detailed key point 2, max 200 characters>",
    "<detailed key point 3, max 200 characters>",
    "<detailed key point 4, max 200 characters>",
    "<detailed key point 5, max 200 characters>",
    "<detailed key point 6, max 200 characters>",
    "<detailed key point 7, max 200 characters>"
  ],
  "diagramPrompt": "<one-line description of a simple diagram that best illustrates the topic, max 80 characters>",
  "pageCount": 1
}

Rules:
- Exactly 7 takeaways. Never fewer, never more.
- Make each takeaway as detailed and informative as possible within 200 characters.
- The summary paragraph should be dense with facts, dates, and names.
- Every string field must fit within its character limit.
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
