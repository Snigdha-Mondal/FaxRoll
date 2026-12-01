export type SummaryContract = {
  title: string;        // ≤ 80 chars
  summary: string;      // ≤ 400 chars — a dense paragraph overview
  takeaways: string[];  // exactly 7 items, each ≤ 200 chars
  diagramPrompt: string; // ≤ 80 chars
  pageCount: 1;
};

export const LIMITS = {
  title: 80,
  summary: 400,
  takeaway: 200,
  takeawayCount: 7,
  diagramPrompt: 80,
} as const;
