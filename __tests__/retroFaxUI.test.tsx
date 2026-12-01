import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import FaxMachine from "@/components/FaxMachine";
import InputPanel from "@/components/InputPanel";
import ExportButton from "@/components/ExportButton";
import PaperExitSlot from "@/components/PaperExitSlot";
import type { FaxStatus } from "@/components/StatusText";
import type { SummaryContract } from "@/types/summaryContract";

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

const SAMPLE_CONTRACT: SummaryContract = {
  title: "House of Tudor",
  summary:
    "The Tudor dynasty ruled England from 1485 to 1603 across five monarchs.",
  takeaways: [
    "Henry VII won Bosworth Field in 1485.",
    "Henry VIII established the Church of England in 1534.",
    "Edward VI advanced Protestant reforms from 1547 to 1553.",
    "Mary I restored Roman Catholicism briefly from 1553 to 1558.",
    "Elizabeth I presided over the Elizabethan golden age.",
    "The Spanish Armada was defeated in 1588.",
    "James VI of Scotland succeeded Elizabeth I in 1603.",
  ],
  diagramPrompt: "Tudor dynasty family tree",
  pageCount: 1,
};

describe("Retro Fax Machine UI & Bottom-Slot Interaction", () => {
  let host: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    host.remove();
    vi.restoreAllMocks();
  });

  it("updates LED status text cleanly for idle, dialing, receiving, and done", () => {
    const cases: [FaxStatus, string][] = [
      ["idle", "FAXROLL"],
      ["dialing", "DIALING..."],
      ["receiving", "RECEIVING..."],
      ["done", "COMPLETE"],
    ];

    for (const [status, expectedLed] of cases) {
      act(() => {
        root.render(
          <FaxMachine
            status={status}
            muted={false}
            onMuteToggle={() => {}}
            controls={
              <InputPanel
                status={status}
                onFax={() => {}}
                secondaryAction={
                  <ExportButton
                    targetRef={{ current: null }}
                    disabled={status !== "done"}
                  />
                }
              />
            }
            paperSlot={null}
          />
        );
      });

      const led = host.querySelector('[data-testid="status-text"]');
      expect(led?.textContent).toBe(expectedLed);

      const exportBtn = host.querySelector(
        '[data-testid="export-pdf-button"]'
      ) as HTMLButtonElement;
      expect(exportBtn.disabled).toBe(status !== "done");
    }
  });

  it("toggles between URL and PDF slots cleanly", () => {
    act(() => {
      root.render(<InputPanel status="idle" onFax={() => {}} />);
    });

    expect(host.querySelector('[data-testid="url-input"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="pdf-input"]')).toBeNull();

    const pdfModeBtn = host.querySelector(
      '[data-testid="mode-pdf"]'
    ) as HTMLButtonElement;
    act(() => {
      pdfModeBtn.click();
    });

    expect(host.querySelector('[data-testid="url-input"]')).toBeNull();
    expect(host.querySelector('[data-testid="pdf-input"]')).not.toBeNull();
  });

  it("feeds paper diagram-first out of overflow-hidden bottom slot and straightens on click", () => {
    act(() => {
      root.render(
        <PaperExitSlot
          contract={SAMPLE_CONTRACT}
          status="receiving"
          visibleSteps={1}
          exportRef={{ current: null }}
        />
      );
    });

    const chute = host.querySelector('[data-testid="paper-exit-chute"]');
    expect(chute?.className).toContain("overflow-hidden");

    const trigger = host.querySelector(
      '[data-testid="desk-paper-trigger"]'
    ) as HTMLElement;
    expect(trigger.style.transform).toBe("translateY(-78%)");

    // Finish printing -> rests angled on desk (-6deg)
    act(() => {
      root.render(
        <PaperExitSlot
          contract={SAMPLE_CONTRACT}
          status="done"
          visibleSteps={11}
          exportRef={{ current: null }}
        />
      );
    });

    expect(trigger.className).toContain("-rotate-[6deg]");
    expect(host.querySelector('[data-testid="reading-backdrop"]')).toBeNull();

    // Click paper -> straightens into centered modal (0deg)
    act(() => {
      trigger.click();
    });

    const backdrop = host.querySelector(
      '[data-testid="reading-backdrop"]'
    ) as HTMLElement;
    const sheet = host.querySelector(
      '[data-testid="reading-sheet"]'
    ) as HTMLElement;
    expect(backdrop).not.toBeNull();
    expect(sheet.className).toContain("rotate-0");

    // Click outside (on dimmed backdrop) -> returns to desk resting angle
    act(() => {
      backdrop.click();
    });
    expect(host.querySelector('[data-testid="reading-backdrop"]')).toBeNull();
  });
});
