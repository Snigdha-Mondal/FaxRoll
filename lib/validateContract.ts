import type {
  MindmapBranch,
  SummaryContract,
  SummaryMindmap,
} from "@/types/summaryContract";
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

function normalizeMindmap(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const mindmap = raw as Record<string, unknown>;
  return {
    ...mindmap,
    center:
      typeof mindmap.center === "string"
        ? clampText(mindmap.center, LIMITS.mindmapCenter)
        : mindmap.center,
    branches: Array.isArray(mindmap.branches)
      ? mindmap.branches.map((branch) => {
          if (!branch || typeof branch !== "object" || Array.isArray(branch)) {
            return branch;
          }
          const b = branch as Record<string, unknown>;
          return {
            ...b,
            label:
              typeof b.label === "string"
                ? clampText(b.label, LIMITS.mindmapBranchLabel)
                : b.label,
            detail:
              typeof b.detail === "string"
                ? clampText(b.detail, LIMITS.mindmapBranchDetail)
                : b.detail,
          };
        })
      : mindmap.branches,
  };
}

/**
 * Normalizes minor LLM length overruns before strict validation. Structural
 * checks remain strict: 7 takeaways, 4..6 mindmap branches and pageCount === 1.
 */
export function normalizeContract(raw: unknown): unknown {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const r = raw as Record<string, unknown>;
  return {
    ...r,
    title: typeof r.title === "string" ? clampText(r.title, LIMITS.title) : r.title,
    summary:
      typeof r.summary === "string"
        ? clampText(r.summary, LIMITS.summary)
        : r.summary,
    takeaways: Array.isArray(r.takeaways)
      ? r.takeaways.map((t) =>
          typeof t === "string" ? clampText(t, LIMITS.takeaway) : t
        )
      : r.takeaways,
    mindmap: normalizeMindmap(r.mindmap),
  };
}

function validateMindmap(raw: unknown):
  | { ok: true; mindmap: SummaryMindmap }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "mindmap must be an object" };
  }
  const m = raw as Record<string, unknown>;
  if (typeof m.center !== "string" || m.center.trim().length === 0) {
    return { ok: false, error: "mindmap.center must be a non-empty string" };
  }
  if (m.center.length > LIMITS.mindmapCenter) {
    return {
      ok: false,
      error: `mindmap.center exceeds ${LIMITS.mindmapCenter} chars`,
    };
  }
  if (!Array.isArray(m.branches)) {
    return { ok: false, error: "mindmap.branches must be an array" };
  }
  if (
    m.branches.length < LIMITS.mindmapBranchMin ||
    m.branches.length > LIMITS.mindmapBranchMax
  ) {
    return {
      ok: false,
      error: `mindmap.branches must have ${LIMITS.mindmapBranchMin} to ${LIMITS.mindmapBranchMax} items`,
    };
  }

  const branches: MindmapBranch[] = [];
  for (let i = 0; i < m.branches.length; i++) {
    const rawBranch = m.branches[i];
    if (!rawBranch || typeof rawBranch !== "object" || Array.isArray(rawBranch)) {
      return { ok: false, error: `mindmap.branches[${i}] must be an object` };
    }
    const b = rawBranch as Record<string, unknown>;
    if (typeof b.label !== "string" || b.label.trim().length === 0) {
      return {
        ok: false,
        error: `mindmap.branches[${i}].label must be a non-empty string`,
      };
    }
    if (b.label.length > LIMITS.mindmapBranchLabel) {
      return {
        ok: false,
        error: `mindmap.branches[${i}].label exceeds ${LIMITS.mindmapBranchLabel} chars`,
      };
    }
    if (b.detail !== undefined && typeof b.detail !== "string") {
      return {
        ok: false,
        error: `mindmap.branches[${i}].detail must be a string when present`,
      };
    }
    if (
      typeof b.detail === "string" &&
      b.detail.length > LIMITS.mindmapBranchDetail
    ) {
      return {
        ok: false,
        error: `mindmap.branches[${i}].detail exceeds ${LIMITS.mindmapBranchDetail} chars`,
      };
    }
    branches.push({
      label: b.label,
      ...(typeof b.detail === "string" && b.detail.trim()
        ? { detail: b.detail }
        : {}),
    });
  }

  return { ok: true, mindmap: { center: m.center, branches } };
}

export function validateContract(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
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

  const mindmapResult = validateMindmap(r.mindmap);
  if (!mindmapResult.ok) return mindmapResult;

  if (r.pageCount !== 1) {
    return { ok: false, error: "pageCount must be 1" };
  }

  return {
    ok: true,
    contract: {
      title: r.title,
      summary: r.summary,
      takeaways: r.takeaways as string[],
      mindmap: mindmapResult.mindmap,
      pageCount: 1,
    },
  };
}
