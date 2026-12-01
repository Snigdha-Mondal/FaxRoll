import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  // Phase 3 implementation — stub for scaffold typecheck
  const { url } = (await req.json()) as { url?: string };
  if (!url) {
    return NextResponse.json({ error: "url is required" }, { status: 400 });
  }
  return NextResponse.json({ text: "" });
}
