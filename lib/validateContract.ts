import type { SummaryContract } from "@/types/summaryContract";
import { LIMITS } from "@/types/summaryContract";

export type ValidationResult =
  | { ok: true; contract: SummaryContract }
  | { ok: false; error: string };

function clampText(value: string, maxLen: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= maxLen) return trimmed;
  const cut = trimmed.slice(0, maxLen - 3);
  const lastSpace = cut.lastIndexOf(" ");
  const base = lastSpace > Math.floor(maxLen * 0.6) ? cut.slice(0, lastSpace) : cut;
  return `${base.trimEnd()}...`;
}

/**
 * Normalizes minor LLM length overruns on string fields before strict validation,
 * preserving structural/type checks (e.g. exact 7 takeaways, pageCount === 1).
 */
export function normalizeContract(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown>;
  return {
    ...r,
    title: typeof r.title === "string" ? clampText(r.title, LIMITS.title) : r.title,
    summary: typeof r.summary === "string" ? clampText(r.summary, LIMITS.summary) : r.summary,
    takeaways: Array.isArray(r.takeaways)
      ? r.takeaways.map((t) =>
          typeof t === "string" ? clampText(t, LIMITS.takeaway) : t
        )
      : r.takeaways,
    diagramPrompt:
      typeof r.diagramPrompt === "string"
        ? clampText(r.diagramPrompt, LIMITS.diagramPrompt)
        : r.diagramPrompt,
  };
}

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
