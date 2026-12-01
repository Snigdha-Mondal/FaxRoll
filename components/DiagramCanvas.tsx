"use client";

import { useEffect, useRef } from "react";
import { atkinsonDither } from "@/lib/atkinsonDither";

interface DiagramCanvasProps {
  prompt: string;
}

const W = 608;
const H = 140;

/** Simple seeded PRNG for deterministic shading/heights */
function seededRand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

function promptSeed(prompt: string) {
  return prompt
    .split("")
    .reduce((a, c) => (a * 31 + c.charCodeAt(0)) & 0xffffffff, 7);
}

const STOP_WORDS = new Set([
  "diagram",
  "showing",
  "simple",
  "chart",
  "graph",
  "tree",
  "timeline",
  "flow",
  "flowchart",
  "network",
  "cycle",
  "with",
  "from",
  "into",
  "over",
  "their",
  "about",
  "that",
  "this",
  "these",
  "those",
  "and",
  "the",
  "for",
  "how",
  "all",
]);

/** Extract concise uppercase labels from prompt keywords, falling back to defaults. */
function pickLabels(prompt: string, defaults: string[]): string[] {
  const words = prompt
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w.toLowerCase()));

  const unique: string[] = [];
  for (const w of words) {
    const clipped = w.slice(0, 7);
    if (!unique.includes(clipped)) unique.push(clipped);
  }

  return defaults.map((fallback, idx) => unique[idx] ?? fallback);
}

/** Draw centered high-contrast monospace label inside a box/node. */
function drawNodeLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  cx: number,
  cy: number,
  color = "#000000",
  font = "bold 9px monospace"
) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, cx, cy + 0.5);
  ctx.restore();
}

/**
 * Detect diagram type from prompt keywords and draw with labeled nodes.
 * All drawing is grayscale — Atkinson dithering converts to 1-bit.
 */
function drawDiagram(ctx: CanvasRenderingContext2D, prompt: string) {
  const p = prompt.toLowerCase();
  const rand = seededRand(promptSeed(prompt));

  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#000000";
  ctx.strokeStyle = "#000000";

  if (p.includes("tree") || p.includes("hierarchy") || p.includes("family")) {
    drawTree(ctx, prompt);
  } else if (
    p.includes("timeline") ||
    p.includes("chronolog") ||
    p.includes("history")
  ) {
    drawTimeline(ctx, prompt, rand);
  } else if (p.includes("flow") || p.includes("process") || p.includes("step")) {
    drawFlowchart(ctx, prompt);
  } else if (p.includes("network") || p.includes("layer") || p.includes("neural")) {
    drawNetwork(ctx, prompt);
  } else if (p.includes("cycle") || p.includes("loop") || p.includes("circular")) {
    drawCycle(ctx, prompt);
  } else {
    drawBarChart(ctx, prompt, rand);
  }
}

function drawTree(ctx: CanvasRenderingContext2D, prompt: string) {
  const labels = pickLabels(prompt, [
    "ROOT",
    "BRANCH1",
    "BRANCH2",
    "LEAF A",
    "LEAF B",
    "LEAF C",
    "LEAF D",
  ]);
  const nodes = [
    { x: W / 2, y: 22, w: 84, h: 20, label: labels[0], dark: true },
    { x: W * 0.28, y: 66, w: 78, h: 20, label: labels[1], dark: false },
    { x: W * 0.72, y: 66, w: 78, h: 20, label: labels[2], dark: false },
    { x: W * 0.14, y: 112, w: 68, h: 20, label: labels[3], dark: false },
    { x: W * 0.37, y: 112, w: 68, h: 20, label: labels[4], dark: false },
    { x: W * 0.63, y: 112, w: 68, h: 20, label: labels[5], dark: false },
    { x: W * 0.86, y: 112, w: 68, h: 20, label: labels[6], dark: false },
  ];

  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.5;

  // Root -> Level 1
  for (const child of [nodes[1], nodes[2]]) {
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y + 10);
    ctx.lineTo(child.x, child.y - 10);
    ctx.stroke();
  }
  // Level 1 -> Level 2
  for (const [pIdx, cIdx] of [
    [1, 3],
    [1, 4],
    [2, 5],
    [2, 6],
  ]) {
    ctx.beginPath();
    ctx.moveTo(nodes[pIdx].x, nodes[pIdx].y + 10);
    ctx.lineTo(nodes[cIdx].x, nodes[cIdx].y - 10);
    ctx.stroke();
  }

  for (const n of nodes) {
    ctx.fillStyle = n.dark ? "#111111" : "#F4F1EA";
    ctx.fillRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h);
    ctx.strokeRect(n.x - n.w / 2, n.y - n.h / 2, n.w, n.h);
    drawNodeLabel(ctx, n.label, n.x, n.y, n.dark ? "#F4F1EA" : "#000000");
  }
}

function drawTimeline(
  ctx: CanvasRenderingContext2D,
  prompt: string,
  rand: () => number
) {
  const labels = pickLabels(prompt, ["ERA 1", "ERA 2", "ERA 3", "ERA 4", "NOW"]);
  const y = H / 2 + 16;
  const margin = 56;
  const steps = 5;
  const stepW = (W - margin * 2) / (steps - 1);

  ctx.lineWidth = 2;
  ctx.strokeStyle = "#000000";
  ctx.fillStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(margin - 12, y);
  ctx.lineTo(W - margin + 12, y);
  ctx.stroke();

  // Arrowhead
  ctx.beginPath();
  ctx.moveTo(W - margin + 18, y);
  ctx.lineTo(W - margin + 8, y - 5);
  ctx.lineTo(W - margin + 8, y + 5);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < steps; i++) {
    const x = margin + i * stepW;
    const tall = i % 2 === 0 || rand() > 0.5;
    const boxY = y - (tall ? 54 : 36);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, boxY + 20);
    ctx.lineTo(x, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    const w = 62;
    const h = 20;
    ctx.fillStyle = "#F4F1EA";
    ctx.fillRect(x - w / 2, boxY, w, h);
    ctx.strokeRect(x - w / 2, boxY, w, h);
    drawNodeLabel(ctx, labels[i], x, boxY + h / 2, "#000000");
  }
}

function drawFlowchart(ctx: CanvasRenderingContext2D, prompt: string) {
  const labels = pickLabels(prompt, ["INPUT", "CHECK", "PATH A", "PATH B", "RESULT"]);
  const nodes = [
    { x: Math.round(W * 0.11), y: H / 2, shape: "rect" as const, label: labels[0] },
    { x: Math.round(W * 0.35), y: H / 2, shape: "diamond" as const, label: labels[1] },
    { x: Math.round(W * 0.62), y: H / 2 - 34, shape: "rect" as const, label: labels[2] },
    { x: Math.round(W * 0.62), y: H / 2 + 34, shape: "rect" as const, label: labels[3] },
    { x: Math.round(W * 0.88), y: H / 2, shape: "rect" as const, label: labels[4] },
  ];

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#000000";

  const arrowPairs: [number, number][] = [
    [0, 1],
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 4],
  ];
  for (const [a, b] of arrowPairs) {
    const na = nodes[a];
    const nb = nodes[b];
    ctx.beginPath();
    ctx.moveTo(na.x + 32, na.y);
    ctx.lineTo(nb.x - 32, nb.y);
    ctx.stroke();
  }

  for (const n of nodes) {
    if (n.shape === "rect") {
      ctx.fillStyle = "#F4F1EA";
      ctx.fillRect(n.x - 32, n.y - 16, 64, 32);
      ctx.strokeRect(n.x - 32, n.y - 16, 64, 32);
      drawNodeLabel(ctx, n.label, n.x, n.y, "#000000");
    } else {
      ctx.fillStyle = "#F4F1EA";
      ctx.beginPath();
      ctx.moveTo(n.x, n.y - 24);
      ctx.lineTo(n.x + 38, n.y);
      ctx.lineTo(n.x, n.y + 24);
      ctx.lineTo(n.x - 38, n.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawNodeLabel(ctx, n.label, n.x, n.y, "#000000", "bold 8px monospace");
    }
  }
}

function drawNetwork(ctx: CanvasRenderingContext2D, prompt: string) {
  const labels = pickLabels(prompt, ["IN", "H1", "H2", "OUT"]);
  const x0 = Math.round(W * 0.13);
  const x1 = Math.round(W * 0.38);
  const x2 = Math.round(W * 0.62);
  const x3 = Math.round(W * 0.87);

  const layers = [
    { x: x0, ys: [H * 0.3, H * 0.68], prefix: "I" },
    { x: x1, ys: [H * 0.22, H * 0.5, H * 0.78], prefix: "A" },
    { x: x2, ys: [H * 0.22, H * 0.5, H * 0.78], prefix: "B" },
    { x: x3, ys: [H * 0.36, H * 0.64], prefix: "O" },
  ];

  ctx.lineWidth = 1;
  ctx.strokeStyle = "#555555";
  for (let l = 0; l < layers.length - 1; l++) {
    for (const ya of layers[l].ys) {
      for (const yb of layers[l + 1].ys) {
        ctx.beginPath();
        ctx.moveTo(layers[l].x, ya);
        ctx.lineTo(layers[l + 1].x, yb);
        ctx.stroke();
      }
    }
  }

  ctx.strokeStyle = "#000000";
  ctx.lineWidth = 1.5;
  for (const layer of layers) {
    layer.ys.forEach((ny, idx) => {
      ctx.fillStyle = "#F4F1EA";
      ctx.beginPath();
      ctx.arc(layer.x, ny, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawNodeLabel(ctx, `${layer.prefix}${idx + 1}`, layer.x, ny, "#000000", "bold 8px monospace");
    });
  }

  drawNodeLabel(ctx, labels[0], x0, H - 9, "#000000", "bold 9px monospace");
  drawNodeLabel(ctx, labels[1], x1, H - 9, "#000000", "bold 9px monospace");
  drawNodeLabel(ctx, labels[2], x2, H - 9, "#000000", "bold 9px monospace");
  drawNodeLabel(ctx, labels[3], x3, H - 9, "#000000", "bold 9px monospace");
}

function drawCycle(ctx: CanvasRenderingContext2D, prompt: string) {
  const labels = pickLabels(prompt, ["PLAN", "BUILD", "TEST", "LEARN"]);
  const cx = W / 2;
  const cy = H / 2;
  const rx = 115;
  const ry = 42;
  const steps = 4;

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#555555";
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = "#000000";
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2 - Math.PI / 2;
    const nx = cx + Math.cos(angle) * rx;
    const ny = cy + Math.sin(angle) * ry;
    const w = 68;
    const h = 22;

    ctx.fillStyle = "#F4F1EA";
    ctx.fillRect(nx - w / 2, ny - h / 2, w, h);
    ctx.strokeRect(nx - w / 2, ny - h / 2, w, h);
    drawNodeLabel(ctx, labels[i], nx, ny, "#000000");
  }
}

function drawBarChart(
  ctx: CanvasRenderingContext2D,
  prompt: string,
  rand: () => number
) {
  const labels = pickLabels(prompt, ["KEY 1", "KEY 2", "KEY 3", "KEY 4", "KEY 5", "KEY 6"]);
  const bars = 6;
  const margin = 42;
  const baseY = H - 22;
  const maxH = H - 46;
  const slotW = (W - margin * 2) / bars;
  const barW = slotW - 14;

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#000000";
  ctx.beginPath();
  ctx.moveTo(margin, 14);
  ctx.lineTo(margin, baseY);
  ctx.lineTo(W - margin, baseY);
  ctx.stroke();

  for (let i = 0; i < bars; i++) {
    const h = Math.round((0.35 + rand() * 0.58) * maxH);
    const x = margin + i * slotW + 7;
    ctx.fillStyle = i % 2 === 0 ? "#444444" : "#888888";
    ctx.fillRect(x, baseY - h, barW, h);
    ctx.strokeRect(x, baseY - h, barW, h);
    drawNodeLabel(ctx, labels[i], x + barW / 2, baseY + 11, "#000000", "bold 8px monospace");
  }
}

export default function DiagramCanvas({ prompt }: DiagramCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    drawDiagram(ctx, prompt);

    // Apply Atkinson dithering for the thermal-print look
    const imageData = ctx.getImageData(0, 0, W, H);
    const dithered = atkinsonDither(imageData);
    ctx.putImageData(dithered, 0, 0);
  }, [prompt]);

  return (
    <div className="mb-1">
      <p className="font-vt text-xs text-zinc-500 uppercase tracking-widest mb-1 leading-none">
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
