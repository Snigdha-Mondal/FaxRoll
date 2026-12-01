"use client";

import { useEffect, useRef } from "react";
import { atkinsonDither } from "@/lib/atkinsonDither";

interface DiagramCanvasProps {
  prompt: string;
}

const W = 608;
const H = 140;

/** Simple seeded PRNG for deterministic layouts */
function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function promptSeed(prompt: string) {
  return prompt.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffffffff, 7);
}

/**
 * Detect diagram type from prompt keywords and draw accordingly.
 * All drawing is grayscale — Atkinson dithering converts to 1-bit.
 */
function drawDiagram(ctx: CanvasRenderingContext2D, prompt: string) {
  const p = prompt.toLowerCase();
  const rand = seededRand(promptSeed(prompt));

  // Off-white background
  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#1a1a1a";
  ctx.font = "10px monospace";

  if (p.includes("tree") || p.includes("hierarchy") || p.includes("family")) {
    drawTree(ctx, rand);
  } else if (p.includes("timeline") || p.includes("chronolog") || p.includes("history")) {
    drawTimeline(ctx, prompt, rand);
  } else if (p.includes("flow") || p.includes("process") || p.includes("step")) {
    drawFlowchart(ctx, rand);
  } else if (p.includes("network") || p.includes("layer") || p.includes("neural")) {
    drawNetwork(ctx, rand);
  } else if (p.includes("cycle") || p.includes("loop") || p.includes("circular")) {
    drawCycle(ctx, rand);
  } else {
    drawBarChart(ctx, rand);
  }
}

function drawTree(ctx: CanvasRenderingContext2D, rand: () => number) {
  // Root node at top-center, branch down 2 levels
  const root = { x: W / 2, y: 22 };
  const level1 = [
    { x: W * 0.28, y: 60 },
    { x: W * 0.72, y: 60 },
  ];
  const level2 = [
    { x: W * 0.15, y: 108 },
    { x: W * 0.38, y: 108 },
    { x: W * 0.62, y: 108 },
    { x: W * 0.85, y: 108 },
  ];

  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 1.5;

  // Lines root → level1
  for (const n of level1) {
    ctx.beginPath(); ctx.moveTo(root.x, root.y + 10);
    ctx.lineTo(n.x, n.y - 10); ctx.stroke();
  }
  // Lines level1 → level2
  for (let i = 0; i < level1.length; i++) {
    for (let j = i * 2; j < i * 2 + 2; j++) {
      ctx.beginPath(); ctx.moveTo(level1[i].x, level1[i].y + 10);
      ctx.lineTo(level2[j].x, level2[j].y - 10); ctx.stroke();
    }
  }

  // Draw nodes
  for (const n of [root, ...level1, ...level2]) {
    const w = n === root ? 52 : 44;
    const h = 18;
    ctx.strokeRect(n.x - w / 2, n.y - h / 2, w, h);
    // Deterministic fill pattern using rand
    if (rand() > 0.6) {
      ctx.fillStyle = "#555";
      ctx.fillRect(n.x - w / 2 + 1, n.y - h / 2 + 1, w - 2, h - 2);
      ctx.fillStyle = "#F4F1EA";
      ctx.fillText("●", n.x - 4, n.y + 4);
      ctx.fillStyle = "#1a1a1a";
    }
  }
}

function drawTimeline(ctx: CanvasRenderingContext2D, _prompt: string, rand: () => number) {
  const y = H / 2;
  const margin = 40;
  const steps = 5;
  const stepW = (W - margin * 2) / (steps - 1);

  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(margin, y); ctx.lineTo(W - margin, y); ctx.stroke();

  // Arrow head
  ctx.beginPath();
  ctx.moveTo(W - margin, y);
  ctx.lineTo(W - margin - 8, y - 5);
  ctx.lineTo(W - margin - 8, y + 5);
  ctx.closePath(); ctx.fill();

  for (let i = 0; i < steps; i++) {
    const x = margin + i * stepW;
    const tall = rand() > 0.5;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x, y - (tall ? 28 : 16)); ctx.lineTo(x, y + 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
    // tick label box
    ctx.strokeRect(x - 16, y - (tall ? 48 : 36), 32, 16);
  }
}

function drawFlowchart(ctx: CanvasRenderingContext2D, rand: () => number) {
  const nodes = [
    { x: Math.round(W * 0.12), y: H / 2, shape: "rect" as const },
    { x: Math.round(W * 0.36), y: H / 2, shape: "diamond" as const },
    { x: Math.round(W * 0.61), y: H / 2 - 32, shape: "rect" as const },
    { x: Math.round(W * 0.61), y: H / 2 + 32, shape: "rect" as const },
    { x: Math.round(W * 0.86), y: H / 2, shape: "rect" as const },
  ];

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#1a1a1a";
  ctx.fillStyle = "#1a1a1a";

  // Arrows
  const arrowPairs: [number, number][] = [[0,1],[1,2],[1,3],[2,4],[3,4]];
  for (const [a, b] of arrowPairs) {
    const na = nodes[a], nb = nodes[b];
    ctx.beginPath(); ctx.moveTo(na.x + 28, na.y); ctx.lineTo(nb.x - 28, nb.y); ctx.stroke();
  }

  for (const n of nodes) {
    if (n.shape === "rect") {
      ctx.strokeRect(n.x - 28, n.y - 16, 56, 32);
      if (rand() > 0.5) {
        ctx.fillStyle = "#ddd"; ctx.fillRect(n.x - 27, n.y - 15, 54, 30); ctx.fillStyle = "#1a1a1a";
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(n.x, n.y - 20); ctx.lineTo(n.x + 32, n.y);
      ctx.lineTo(n.x, n.y + 20); ctx.lineTo(n.x - 32, n.y);
      ctx.closePath(); ctx.stroke();
    }
  }
}

function drawNetwork(ctx: CanvasRenderingContext2D, _rand: () => number) {
  const x0 = Math.round(W * 0.12);
  const x1 = Math.round(W * 0.37);
  const x2 = Math.round(W * 0.63);
  const x3 = Math.round(W * 0.88);
  const layers = [
    [{ x: x0, y: H * 0.3 }, { x: x0, y: H * 0.7 }],
    [{ x: x1, y: H * 0.2 }, { x: x1, y: H * 0.5 }, { x: x1, y: H * 0.8 }],
    [{ x: x2, y: H * 0.2 }, { x: x2, y: H * 0.5 }, { x: x2, y: H * 0.8 }],
    [{ x: x3, y: H * 0.4 }, { x: x3, y: H * 0.65 }],
  ];

  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "#666";

  for (let l = 0; l < layers.length - 1; l++) {
    for (const a of layers[l]) {
      for (const b of layers[l + 1]) {
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }

  ctx.fillStyle = "#1a1a1a";
  for (const layer of layers) {
    for (const n of layer) {
      ctx.beginPath(); ctx.arc(n.x, n.y, 8, 0, Math.PI * 2); ctx.fill();
    }
  }

  ctx.fillStyle = "#555";
  ctx.font = "9px monospace";
  ctx.fillText("INPUT", x0 - 16, H - 8);
  ctx.fillText("HIDDEN", x1 - 18, H - 8);
  ctx.fillText("HIDDEN", x2 - 18, H - 8);
  ctx.fillText("OUTPUT", x3 - 18, H - 8);
}

function drawCycle(ctx: CanvasRenderingContext2D, _rand: () => number) {
  const cx = W / 2, cy = H / 2 - 4;
  const r = 44;
  const steps = 4;

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#aaa";
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = "#1a1a1a";

  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const nx = cx + Math.cos(angle) * r;
    const ny = cy + Math.sin(angle) * r;

    ctx.beginPath(); ctx.arc(nx, ny, 14, 0, Math.PI * 2); ctx.stroke();

    // Arrow along the circle
    const nextAngle = ((i + 1) / steps) * Math.PI * 2 - Math.PI / 2;
    const mx = cx + Math.cos((angle + nextAngle) / 2) * (r + 4);
    const my = cy + Math.sin((angle + nextAngle) / 2) * (r + 4);
    ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBarChart(ctx: CanvasRenderingContext2D, rand: () => number) {
  const bars = 6;
  const margin = 40;
  const baseY = H - 24;
  const maxH = H - 44;
  const barW = (W - margin * 2) / bars - 8;

  ctx.lineWidth = 1;
  ctx.strokeStyle = "#1a1a1a";
  // Axes
  ctx.beginPath(); ctx.moveTo(margin, 16); ctx.lineTo(margin, baseY); ctx.lineTo(W - margin, baseY); ctx.stroke();

  for (let i = 0; i < bars; i++) {
    const h = Math.round((0.3 + rand() * 0.65) * maxH);
    const x = margin + i * ((W - margin * 2) / bars) + 4;
    ctx.fillStyle = i % 2 === 0 ? "#333" : "#888";
    ctx.fillRect(x, baseY - h, barW, h);
  }
}

export default function DiagramCanvas({ prompt }: DiagramCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw the diagram
    drawDiagram(ctx, prompt);

    // Apply Atkinson dithering for the thermal-print look
    const imageData = ctx.getImageData(0, 0, W, H);
    const dithered = atkinsonDither(imageData);
    ctx.putImageData(dithered, 0, 0);
  }, [prompt]);

  return (
    <div className="mb-1">
      <p className="font-mono text-xs text-zinc-500 uppercase tracking-widest mb-1">
        DIAGRAM
      </p>
      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        className="w-full h-[140px] border border-zinc-300 block"
        aria-label={`Diagram: ${prompt}`}
        data-testid="diagram-canvas"
      />
    </div>
  );
}
