import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { normalizeContract, validateContract } from "@/lib/validateContract";

const PROMPT_TEMPLATE = (text: string) => `You are an expert document summarizer creating a dense, information-rich cheat sheet. Return ONLY valid JSON with no markdown, no code fences, no explanation.

Schema:
{
  "title": "<document title, max 75 characters>",
  "summary": "<a dense, information-packed paragraph overview of the entire document, max 360 characters>",
  "takeaways": [
    "<detailed key point 1, max 185 characters>",
    "<detailed key point 2, max 185 characters>",
    "<detailed key point 3, max 185 characters>",
    "<detailed key point 4, max 185 characters>",
    "<detailed key point 5, max 185 characters>",
    "<detailed key point 6, max 185 characters>",
    "<detailed key point 7, max 185 characters>"
  ],
  "mindmap": {
    "center": "<concise central topic, max 24 characters>",
    "branches": [
      {
        "label": "<key factual branch, max 26 characters>",
        "detail": "<optional short factual sub-note, max 28 characters>"
      }
    ]
  },
  "pageCount": 1
}

Rules:
- Exactly 7 takeaways. Never fewer, never more.
- Make each takeaway dense and informative within 185 characters.
- The summary paragraph should be dense with facts, dates, and names within 360 characters.
- mindmap.branches MUST contain 4 to 6 distinct branches.
- Ground every mindmap center, label, and detail strictly in facts explicitly present in the Document text. Do not infer, generalize, invent, or use outside knowledge.
- Prefer concrete names, dates, causes, components, stages, or outcomes from the source. If the source does not support a detail, omit that branch's detail property.
- Keep the center <= 24 characters, every branch label <= 26 characters, and every detail <= 28 characters.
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
    const model = genAI.getGenerativeModel({
      model: "gemini-flash-lite-latest",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.3,
      },
    });

    const prompt = PROMPT_TEMPLATE(text.slice(0, 8000));
    let lastError = "Summarization failed. Please try again.";

    // Attempt up to 2 times in case Gemini returns malformed JSON or wrong takeaway count
    for (let attempt = 0; attempt < 2; attempt++) {
      const result = await model.generateContent(prompt);
      const raw = result.response.text().trim();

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
        lastError = "AI returned an unreadable response. Please try again.";
        continue;
      }

      const normalized = normalizeContract(parsed);
      const validation = validateContract(normalized);
      if (!validation.ok) {
        console.error("Contract validation failed:", validation.error, parsed);
        lastError = `AI response did not meet format requirements: ${validation.error}`;
        continue;
      }

      return NextResponse.json(validation.contract);
    }

    return NextResponse.json({ error: lastError }, { status: 500 });
  } catch (err) {
    console.error("Gemini API error:", err);
    return NextResponse.json(
      { error: "Summarization failed. Please try again." },
      { status: 500 }
    );
  }
}
