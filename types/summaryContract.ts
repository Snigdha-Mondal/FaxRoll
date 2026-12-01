export type SummaryContract = {
  title: string; // ≤ 60 chars
  takeaways: string[]; // exactly 5 items, each ≤ 120 chars
  diagramPrompt: string; // ≤ 80 chars
  pageCount: 1;
};
