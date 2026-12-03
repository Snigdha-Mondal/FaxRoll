import type { SummaryContract } from "@/types/summaryContract";
import { atkinsonDither } from "@/lib/atkinsonDither";

// Canvas drawing for the fax sheet texture: the SummaryContract is rendered onto an
// offscreen canvas (header, title, overview, 7 takeaways, Atkinson-dithered diagram).

/** Render SummaryContract onto an offscreen canvas for the paper texture */
export function renderContractCanvas(contract: SummaryContract): HTMLCanvasElement {
  const W = 660, H = 930;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;

  // Paper background
  ctx.fillStyle = "#F4F1EA";
  ctx.fillRect(0, 0, W, H);

  const PAD = 36;
  let y = PAD;

  // Header
  ctx.fillStyle = "#444";
  ctx.font = "11px 'Courier New'";
  ctx.fillText("TO: STUDENT  |  FROM: FAXROLL  |  PAGE 1 OF 1", PAD, y);
  y += 14;
  ctx.fillStyle = "#bbb";
  ctx.fillRect(PAD, y, W - PAD * 2, 1);
  y += 14;

  // Title
  ctx.fillStyle = "#111";
  ctx.font = "bold 18px 'Courier New'";
  const title = contract.title.length > 80 ? contract.title.slice(0, 77) + "…" : contract.title;
  ctx.fillText(title, PAD, y);
  y += 24;

  // Overview label
  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("OVERVIEW", PAD, y); y += 14;
  ctx.fillStyle = "#555";
  ctx.font = "11px 'Courier New'";
  // Word-wrap summary
  const sumWords = contract.summary.split(" ");
  let line = "";
  for (const w of sumWords) {
    const test = line ? line + " " + w : w;
    if (ctx.measureText(test).width > W - PAD * 2 - 8) {
      ctx.fillText(line, PAD + 6, y); y += 14; line = w;
    } else { line = test; }
  }
  if (line) { ctx.fillText(line, PAD + 6, y); y += 14; }
  y += 6;

  // Takeaways
  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("KEY TAKEAWAYS", PAD, y); y += 14;
  ctx.fillStyle = "#222";
  ctx.font = "11px 'Courier New'";
  contract.takeaways.slice(0, 7).forEach((t, i) => {
    const prefix = `${i + 1}. `;
    const words = t.split(" ");
    let l = prefix;
    let first = true;
    for (const w of words) {
      const test = l + w + " ";
      if (ctx.measureText(test).width > W - PAD * 2 - 4) {
        ctx.fillText(l, PAD + (first ? 0 : 14), y); y += 13; l = "   " + w + " "; first = false;
      } else { l = test; }
    }
    ctx.fillText(l.trim(), PAD + (first ? 0 : 14), y); y += 16;
  });
  y += 4;

  // Diagram — draw programmatically then Atkinson dither
  const diagH = Math.max(80, H - y - PAD - 20);
  const diagCanvas = document.createElement("canvas");
  diagCanvas.width = W - PAD * 2; diagCanvas.height = diagH;
  const dctx = diagCanvas.getContext("2d")!;
  dctx.fillStyle = "#F4F1EA";
  dctx.fillRect(0, 0, diagCanvas.width, diagH);
  drawDiagramOnCtx(dctx, contract.diagramPrompt, diagCanvas.width, diagH);
  const id = dctx.getImageData(0, 0, diagCanvas.width, diagH);
  atkinsonDither(id);
  dctx.putImageData(id, 0, 0);

  ctx.fillStyle = "#888";
  ctx.font = "10px 'Courier New'";
  ctx.fillText("DIAGRAM", PAD, y); y += 12;
  ctx.drawImage(diagCanvas, PAD, y, W - PAD * 2, diagH);

  return c;
}

/** Minimal diagram renderer shared with 3D paper texture */
function drawDiagramOnCtx(ctx: CanvasRenderingContext2D, prompt: string, w: number, h: number) {
  const p = prompt.toLowerCase();
  ctx.strokeStyle = "#1a1a1a"; ctx.fillStyle = "#1a1a1a"; ctx.lineWidth = 1.5;

  if (p.includes("tree") || p.includes("family") || p.includes("hierarchy")) {
    // Simple tree: root + 2 children + 4 grandchildren
    const root = { x: w / 2, y: 20 };
    const ch = [{ x: w * 0.3, y: h * 0.5 }, { x: w * 0.7, y: h * 0.5 }];
    const gc = [{ x: w*0.15,y:h*0.85 },{ x:w*0.42,y:h*0.85 },{ x:w*0.58,y:h*0.85 },{ x:w*0.85,y:h*0.85 }];
    for (const c of ch) { ctx.beginPath(); ctx.moveTo(root.x,root.y+8); ctx.lineTo(c.x,c.y-8); ctx.stroke(); }
    for (let i=0;i<ch.length;i++) for (let j=i*2;j<i*2+2;j++) { ctx.beginPath(); ctx.moveTo(ch[i].x,ch[i].y+8); ctx.lineTo(gc[j].x,gc[j].y-8); ctx.stroke(); }
    for (const n of [root,...ch,...gc]) { ctx.strokeRect(n.x-20,n.y-8,40,16); }
  } else if (p.includes("timeline") || p.includes("chronolog")) {
    const margin = 20, steps = 5, stepW = (w - margin*2)/(steps-1);
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(margin,h/2); ctx.lineTo(w-margin,h/2); ctx.stroke();
    for (let i=0;i<steps;i++) { const x=margin+i*stepW; ctx.beginPath(); ctx.arc(x,h/2,5,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x,h/2-5); ctx.lineTo(x,h/2-24); ctx.stroke(); ctx.strokeRect(x-18,h/2-40,36,14); }
  } else if (p.includes("flow") || p.includes("process")) {
    const nodes = [{x:60,y:h/2},{x:w*0.38,y:h/2},{x:w*0.62,y:h/2},{x:w-60,y:h/2}];
    for (let i=0;i<nodes.length-1;i++) { ctx.beginPath(); ctx.moveTo(nodes[i].x+28,nodes[i].y); ctx.lineTo(nodes[i+1].x-28,nodes[i+1].y); ctx.stroke(); }
    for (const n of nodes) { ctx.strokeRect(n.x-26,n.y-14,52,28); }
  } else if (p.includes("network") || p.includes("neural") || p.includes("layer")) {
    const layers = [[{x:40,y:h*0.3},{x:40,y:h*0.7}],[{x:w/2,y:h*0.2},{x:w/2,y:h*0.5},{x:w/2,y:h*0.8}],[{x:w-40,y:h*0.4},{x:w-40,y:h*0.6}]];
    ctx.lineWidth=0.8; ctx.strokeStyle="#666";
    for (let l=0;l<layers.length-1;l++) for (const a of layers[l]) for (const b of layers[l+1]) { ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); }
    ctx.fillStyle="#1a1a1a"; for (const layer of layers) for (const n of layer) { ctx.beginPath(); ctx.arc(n.x,n.y,8,0,Math.PI*2); ctx.fill(); }
  } else {
    // Bar chart fallback
    const bars=6, margin=20, bw=(w-margin*2)/bars-6, baseY=h-14;
    ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(margin,10); ctx.lineTo(margin,baseY); ctx.lineTo(w-margin,baseY); ctx.stroke();
    for (let i=0;i<bars;i++) { const bh=20+Math.abs(Math.sin(i*1.3+1))*( h-40); const x=margin+i*((w-margin*2)/bars)+3; ctx.fillStyle=i%2===0?"#333":"#999"; ctx.fillRect(x,baseY-bh,bw,bh); }
  }
}
