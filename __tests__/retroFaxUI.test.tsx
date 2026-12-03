import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import FaxMachine from "@/components/FaxMachine";
import InputPanel from "@/components/InputPanel";
import MuteToggle from "@/components/MuteToggle";
import ExportButton from "@/components/ExportButton";
import PaperExitSlot from "@/components/PaperExitSlot";
import DiagramCanvas from "@/components/DiagramCanvas";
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
  mindmap: {
    center: "Tudor Dynasty",
    branches: [
      { label: "Henry VII", detail: "Bosworth, 1485" },
      { label: "Henry VIII", detail: "Break with Rome" },
      { label: "Mary I", detail: "Catholic restoration" },
      { label: "Elizabeth I", detail: "Armada, 1588" },
    ],
  },
  pageCount: 1,
};

describe("Retro Fax Machine UI & 16:9 Overlay Stage", () => {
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

  it("positions LED, sloped control panel (rotateX), and bottom slot overlays over /fax-machine.png", () => {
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
            controls={
              <InputPanel
                status={status}
                onFax={() => {}}
                headerExtras={<MuteToggle muted={false} onToggle={() => {}} />}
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

      const img = host.querySelector('img[src="/fax-machine.png"]');
      expect(img).not.toBeNull();

      const ledOverlay = host.querySelector(
        '[data-testid="led-overlay"]'
      ) as HTMLElement;
      expect(ledOverlay.style.top).toBe("32.3%");

      const panelOverlay = host.querySelector(
        '[data-testid="control-panel-overlay"]'
      ) as HTMLElement;
      expect(panelOverlay.style.transform).toContain("perspective(900px) rotateX(18deg)");

      const bottomSlot = host.querySelector(
        '[data-testid="bottom-paper-slot"]'
      ) as HTMLElement;
      expect(bottomSlot.style.top).toBe("74.2%");
      expect(bottomSlot.style.left).toBe("32%");
      expect(bottomSlot.style.width).toBe("43%");

      const ledText = host.querySelector('[data-testid="status-text"]');
      expect(ledText?.textContent).toBe(expectedLed);

      const exportBtn = host.querySelector(
        '[data-testid="export-pdf-button"]'
      ) as HTMLButtonElement;
      expect(exportBtn.disabled).toBe(status !== "done");
    }
  });

  it("toggles between URL and PDF input modes", () => {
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

    act(() => {
      backdrop.click();
    });
    expect(host.querySelector('[data-testid="reading-backdrop"]')).toBeNull();
  });

  it("draws source-grounded mindmap labels cleanly after background dithering", () => {
    const fillText = vi.fn();
    const putImageData = vi.fn();
    const addColorStop = vi.fn();
    const fakeCtx = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 1,
      font: "",
      textAlign: "left",
      textBaseline: "alphabetic",
      lineCap: "butt",
      lineJoin: "miter",
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      arc: vi.fn(),
      drawImage: vi.fn(),
      createRadialGradient: () => ({ addColorStop }),
      measureText: (text: string) => ({ width: text.length * 10 }),
      fillText,
      getImageData: () => ({
        width: 1200,
        height: 280,
        data: new Uint8ClampedArray(1200 * 280 * 4),
        colorSpace: "srgb",
      }),
      putImageData,
    } as unknown as CanvasRenderingContext2D;

    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fakeCtx);

    act(() => {
      root.render(<DiagramCanvas mindmap={SAMPLE_CONTRACT.mindmap} />);
    });

    const texts = fillText.mock.calls.map(([text]) => String(text));
    expect(texts).toContain("Tudor Dynasty");
    expect(texts).toContain("Henry VII");
    expect(texts).toContain("Bosworth, 1485");
    expect(texts).toContain("Elizabeth I");
    expect(putImageData).toHaveBeenCalled();
    // Dithering finishes before any label is drawn, so text never becomes dots.
    expect(putImageData.mock.invocationCallOrder[0]).toBeLessThan(
      fillText.mock.invocationCallOrder[0]
    );
  });
});
