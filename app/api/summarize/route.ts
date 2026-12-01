import { NextRequest, NextResponse } from "next/server";
import type { SummaryContract } from "@/types/summaryContract";

export async function POST(req: NextRequest) {
  // Phase 3 implementation — stub for scaffold typecheck
  const { text } = (await req.json()) as { text?: string };
  if (!text) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }
  const stub: SummaryContract = {
    title: "Stub",
    takeaways: ["a", "b", "c", "d", "e"],
    diagramPrompt: "stub",
    pageCount: 1,
  };
  return NextResponse.json(stub);
}
