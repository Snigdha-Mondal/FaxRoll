"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { SummaryMindmap } from "@/types/summaryContract";
import {
  MINDMAP_CANVAS_HEIGHT,
  MINDMAP_CANVAS_WIDTH,
  drawMindmap,
} from "@/lib/mindmapCanvas";

interface DiagramCanvasProps {
  mindmap: SummaryMindmap;
  className?: string;
}

/**
 * Shared crisp mindmap canvas. Dithering is confined to the background;
 * connectors, node borders, labels and factual details are drawn cleanly on top.
 */
const DiagramCanvas = forwardRef<HTMLCanvasElement, DiagramCanvasProps>(
  ({ mindmap, className = "w-full h-[140px]" }, forwardedRef) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    useImperativeHandle(forwardedRef, () => canvasRef.current as HTMLCanvasElement);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      drawMindmap(ctx, mindmap, canvas.width, canvas.height);
    }, [mindmap]);

    return (
      <div className="mb-1">
        <p className="font-vt text-xs text-zinc-500 uppercase tracking-widest mb-1 leading-none">
          MINDMAP
        </p>
        <canvas
          ref={canvasRef}
          width={MINDMAP_CANVAS_WIDTH}
          height={MINDMAP_CANVAS_HEIGHT}
          className={`${className} border border-zinc-300 block`}
          aria-label={`Mindmap: ${mindmap.center}`}
          data-testid="diagram-canvas"
        />
      </div>
    );
  }
);

DiagramCanvas.displayName = "DiagramCanvas";
export default DiagramCanvas;
