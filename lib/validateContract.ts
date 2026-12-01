import type { SummaryContract } from "@/types/summaryContract";
import { LIMITS } from "@/types/summaryContract";

export type ValidationResult =
  | { ok: true; contract: SummaryContract }
  | { ok: false; error: string };

export function validateContract(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Response is not an object" };
  }
  const r = raw as Record<string, unknown>;

  if (typeof r.title !== "string") {
    return { ok: false, error: "title must be a string" };
  }
  if (r.title.length > LIMITS.title) {
    return { ok: false, error: `title exceeds ${LIMITS.title} chars` };
  }

  if (typeof r.summary !== "string") {
    return { ok: false, error: "summary must be a string" };
  }
  if (r.summary.length > LIMITS.summary) {
    return { ok: false, error: `summary exceeds ${LIMITS.summary} chars` };
  }

  if (!Array.isArray(r.takeaways)) {
    return { ok: false, error: "takeaways must be an array" };
  }
  if (r.takeaways.length !== LIMITS.takeawayCount) {
    return {
      ok: false,
      error: `takeaways must have exactly ${LIMITS.takeawayCount} items`,
    };
  }
  for (let i = 0; i < r.takeaways.length; i++) {
    const t = r.takeaways[i];
    if (typeof t !== "string") {
      return { ok: false, error: `takeaways[${i}] must be a string` };
    }
    if (t.length > LIMITS.takeaway) {
      return {
        ok: false,
        error: `takeaways[${i}] exceeds ${LIMITS.takeaway} chars`,
      };
    }
  }

  if (typeof r.diagramPrompt !== "string") {
    return { ok: false, error: "diagramPrompt must be a string" };
  }
  if (r.diagramPrompt.length > LIMITS.diagramPrompt) {
    return {
      ok: false,
      error: `diagramPrompt exceeds ${LIMITS.diagramPrompt} chars`,
    };
  }

  if (r.pageCount !== 1) {
    return { ok: false, error: "pageCount must be 1" };
  }

  return {
    ok: true,
    contract: {
      title: r.title,
      summary: r.summary,
      takeaways: r.takeaways as string[],
      diagramPrompt: r.diagramPrompt,
      pageCount: 1,
    },
  };
}
