"use client";

import { useEffect, useRef } from "react";

interface DiagramCanvasProps {
  /** Short description of what to draw — used as a seed for the pattern */
  prompt: string;
}

/**
 * Phase 1: placeholder canvas — draws a simple hash/grid pattern dithered
 * in the style of thermal print. Full Atkinson dithering arrives in Phase 5.
 */
export default function DiagramCanvas({ prompt }: DiagramCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Off-white paper background
    ctx.fillStyle = "#F4F1EA";
    ctx.fillRect(0, 0, W, H);

    // Simple deterministic noise pattern seeded by prompt length
    // as a placeholder for the real Atkinson dithering in Phase 5
    const seed = prompt.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
    const cellSize = 6;
    for (let y = 0; y < H; y += cellSize) {
      for (let x = 0; x < W; x += cellSize) {
        const val = ((x * 7 + y * 13 + seed * 3) % 17) / 17;
        if (val > 0.72) {
          ctx.fillStyle = "#1a1a1a";
          ctx.fillRect(x, y, cellSize - 1, cellSize - 1);
        }
      }
    }

    // Label
    ctx.fillStyle = "#6b7280";
    ctx.font = "9px monospace";
    ctx.fillText("[ DIAGRAM PLACEHOLDER — PHASE 5 ]", 8, H - 6);
  }, [prompt]);

  return (
    <div className="mb-2">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-1">
        DIAGRAM
      </p>
      <canvas
        ref={canvasRef}
        width={560}
        height={120}
        className="w-full h-auto border border-zinc-300"
        aria-label={`Diagram: ${prompt}`}
        data-testid="diagram-canvas"
      />
    </div>
  );
}
