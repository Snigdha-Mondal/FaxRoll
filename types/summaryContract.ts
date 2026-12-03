export type MindmapBranch = {
  label: string; // <= 26 chars
  detail?: string; // <= 28 chars
};

export type SummaryMindmap = {
  center: string; // <= 24 chars
  branches: MindmapBranch[]; // 4..6 source-grounded branches
};

export type SummaryContract = {
  title: string; // <= 80 chars
  summary: string; // <= 400 chars — a dense paragraph overview
  takeaways: string[]; // exactly 7 items, each <= 200 chars
  mindmap: SummaryMindmap;
  pageCount: 1;
};

export const LIMITS = {
  title: 80,
  summary: 400,
  takeaway: 200,
  takeawayCount: 7,
  mindmapCenter: 24,
  mindmapBranchLabel: 26,
  mindmapBranchDetail: 28,
  mindmapBranchMin: 4,
  mindmapBranchMax: 6,
} as const;
