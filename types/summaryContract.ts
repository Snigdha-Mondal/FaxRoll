export type SummaryContract = {
  title: string;        // ≤ 60 chars
  takeaways: string[];  // exactly 5 items, each ≤ 120 chars
  diagramPrompt: string; // ≤ 80 chars
  pageCount: 1;
};

export const LIMITS = {
  title: 60,
  takeaway: 120,
  takeawayCount: 5,
  diagramPrompt: 80,
} as const;
