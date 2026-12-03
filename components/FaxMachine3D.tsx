"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import type { FaxStatus } from "./StatusText";
import { atkinsonDither } from "@/lib/atkinsonDither";
import {
  PAPER_W,
  PAPER_H,
  FEED,
  READ,
  DEFAULT_VIEW,
  feedPose,
  leadCurl,
  readScale,
  liftAboveDesk,
  easeInOut,
  viewPosition,
  lerp,
  clamp,
} from "@/lib/paperPose";

// ─── Three.js lazy-loaded to avoid SSR ────────────────────────────────────────
type ThreeModule = typeof import("three");
type OrbitControlsModule = typeof import("three/examples/jsm/controls/OrbitControls.js");

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAPER_SEGMENTS = 24; // vertical segments for the lead-edge curl

// Warm studio palette
const WALL_COLOR = 0x3d2e22;
const DESK_BASE = "#d89b52";
const BODY_COLOR = 0xeadbc0; // retro cream
const PANEL_COLOR = 0xd6c39b; // slightly darker cream for the sloped panel
const FAX_BTN_COLOR = "#ea580c"; // orange-red
const DL_BTN_COLOR = "#15803d"; // teal-green

/**
 * Three r155+ dropped the legacy "x PI" light scaling, so a light of intensity 1
 * is about 3x dimmer than the same number looked in older releases. The
 * intensities below (hemisphere 0.85, directional 1.0) are multiplied by this
 * so the scene reads bright. A full PI over-exposed the warm desk and cream body
 * (flat, clipped colours), so 2.0 is used instead.
 */
const LIGHT_SCALE = 2.0;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** CanvasTexture tagged sRGB so painted colours match their hex values. */
function canvasTex(THREE: ThreeModule, canvas: HTMLCanvasElement) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeWoodTexture(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = DESK_BASE;
  ctx.fillRect(0, 0, 512, 512);
  // dark grain
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = `rgba(${110 + Math.random() * 40},${60 + Math.random() * 25},${15 + Math.random() * 15},0.20)`;
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 40, 512);
    ctx.stroke();
  }
  // light highlights
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = "rgba(255,225,170,0.10)";
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 30, 512);
    ctx.stroke();
  }
  return c;
}

function ledLabelFor(status: FaxStatus): string {
  switch (status) {
    case "dialing":    return "DIALING...";
    case "connecting": return "CONNECTING";
    case "receiving":  return "RECEIVING..";
    case "done":       return "COMPLETE";
    case "error":      return "ERROR";
    default:           return "FAXROLL";
  }
}

function makeLedTexture(label: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 48;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#0a1a0a";
  ctx.fillRect(0, 0, 256, 48);
  ctx.fillStyle = "#00ff44";
  ctx.font = "bold 28px 'Courier New', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 26);
  // Scanline effect
  for (let y = 0; y < 48; y += 3) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, y, 256, 1);
  }
  return c;
}

/** Crisp label painted on the top face of a 3D panel button. */
function makeButtonLabel(label: string, bg: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let size = 76;
  do {
    ctx.font = `bold ${size}px 'Courier New', monospace`;
    size -= 4;
  } while (ctx.measureText(label).width > 430 && size > 20);
  ctx.fillText(label, 256, 68);
  return c;
}

/** Render SummaryContract onto an offscreen canvas for the paper texture */
function renderContractCanvas(contract: SummaryContract): HTMLCanvasElement {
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


// ─── Scene state ──────────────────────────────────────────────────────────────

type OrbitControlsInstance = import("three/examples/jsm/controls/OrbitControls.js").OrbitControls;

interface PaperState {
  feeding: boolean;
  feedProgress: number; // 0 = inside the slot, 1 = resting on the desk
  reading: boolean; // click-to-straighten
  readProgress: number; // 0 = on desk, 1 = upright in front of the camera
}

interface SceneState {
  three: ThreeModule;
  renderer: import("three").WebGLRenderer;
  scene: import("three").Scene;
  camera: import("three").PerspectiveCamera;
  controls: OrbitControlsInstance;
  ledMesh: import("three").Mesh;
  paperMesh: import("three").Mesh;
  paperState: PaperState;
  lastContract: SummaryContract | null;
  cleanup: () => void;
}

// ─── Scene helpers ────────────────────────────────────────────────────────────

function applyDefaultView(
  camera: import("three").PerspectiveCamera,
  controls: OrbitControlsInstance
) {
  const [px, py, pz] = viewPosition(DEFAULT_VIEW);
  camera.position.set(px, py, pz);
  controls.target.set(...DEFAULT_VIEW.target);
  camera.lookAt(controls.target);
  controls.update();
}

/** Gentle lead-edge curl: only ever lifts vertices (local +z = world up). */
function applyLeadCurl(mesh: import("three").Mesh, progress: number) {
  const geo = mesh.geometry as import("three").BufferGeometry;
  const pos = geo.attributes.position as import("three").BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    // 0 at the leading (diagram) edge, 1 at the trailing (header) edge
    const t = (pos.getY(i) + PAPER_H / 2) / PAPER_H;
    pos.setZ(i, leadCurl(t, progress));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

/**
 * Keeps the paper mesh in step with app state. The sheet is hidden until the
 * RECEIVING stage starts, and a new contract restarts the bottom-slot feed.
 */
function syncPaper(s: SceneState, status: FaxStatus, contract: SummaryContract | null) {
  const ps = s.paperState;
  const showing = contract !== null && (status === "receiving" || status === "done");

  if (!showing) {
    s.paperMesh.visible = false;
    ps.feeding = false;
    ps.feedProgress = 0;
    ps.reading = false;
    ps.readProgress = 0;
    s.controls.enabled = true;
    s.lastContract = null;
    return;
  }

  if (s.lastContract !== contract) {
    const mat = s.paperMesh.material as import("three").MeshStandardMaterial;
    mat.map?.dispose();
    mat.map = canvasTex(s.three, renderContractCanvas(contract));
    mat.needsUpdate = true;
    s.lastContract = contract;
    ps.feeding = true;
    ps.feedProgress = 0;
    ps.reading = false;
    ps.readProgress = 0;
    s.controls.enabled = true;
  }
  s.paperMesh.visible = true;
}

// ─── Main Component ────────────────────────────────────────────────────────────

interface FaxMachine3DProps {
  status: FaxStatus;
  errorMessage?: string;
  contract: SummaryContract | null;
  muted: boolean;
  onMuteToggle: () => void;
  onFax: (input: { type: "url"; url: string } | { type: "pdf"; file: File }) => void;
  onExport: () => void;
  onReset: () => void;
}

export default function FaxMachine3D({
  status,
  errorMessage,
  contract,
  muted,
  onMuteToggle,
  onFax,
  onExport,
  onReset,
}: FaxMachine3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneState | null>(null);

  // Latest props for the long-lived Three.js closure
  const propsRef = useRef({ status, contract });
  propsRef.current = { status, contract };
  const actionsRef = useRef<{ fax: () => void; download: () => void }>({
    fax: () => {},
    download: () => {},
  });

  // HUD state
  const [inputMode, setInputMode] = useState<"url" | "pdf">("url");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileObj, setFileObj] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [paperReading, setPaperReading] = useState(false);

  const busy = status !== "idle" && status !== "done" && status !== "error";
  const canFax = !busy && (inputMode === "url" ? url.trim().length > 0 : !!fileName);

  // ── LED screen follows status ─────────────────────────────────────────────
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    const mat = s.ledMesh.material as import("three").MeshBasicMaterial;
    mat.map?.dispose();
    mat.map = canvasTex(s.three, makeLedTexture(ledLabelFor(status)));
    mat.needsUpdate = true;
  }, [status]);

  // ── Paper: hidden until RECEIVING, new contract restarts the feed ─────────
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    syncPaper(s, status, contract);
    setPaperReading(s.paperState.reading);
  }, [status, contract]);

  // ── Three.js scene init (runs once) ───────────────────────────────────────
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    let animId = 0;
    let disposed = false;

    (async () => {
      const THREE = (await import("three")) as ThreeModule;
      const { OrbitControls } = (await import(
        "three/examples/jsm/controls/OrbitControls.js"
      )) as OrbitControlsModule;

      if (disposed || !mountRef.current) return;

      // ── Renderer ──────────────────────────────────────────────────────────
      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = true;
      // PCFSoftShadowMap was removed in this Three.js version; PCFShadowMap is its soft-filtered replacement
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.localClippingEnabled = true; // paper is clipped at the machine front
      renderer.setClearColor(WALL_COLOR);
      container.appendChild(renderer.domElement);

      // ── Scene ─────────────────────────────────────────────────────────────
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(WALL_COLOR, 14, 40);

      // ── Camera ────────────────────────────────────────────────────────────
      const camera = new THREE.PerspectiveCamera(
        45, container.clientWidth / container.clientHeight, 0.01, 60
      );

      // ── Orbit controls ────────────────────────────────────────────────────
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.5;
      controls.maxDistance = 9;
      controls.maxPolarAngle = Math.PI / 2.1;
      controls.minPolarAngle = 0.2;
      applyDefaultView(camera, controls);

      // ── Lights: bright warm studio ────────────────────────────────────────
      scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8d6e4c, 0.85 * LIGHT_SCALE));

      const sun = new THREE.DirectionalLight(0xfff5e4, 1.0 * LIGHT_SCALE);
      sun.position.set(3.5, 7, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 0.5;
      sun.shadow.camera.far = 25;
      sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
      sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
      sun.shadow.bias = -0.0004;
      sun.shadow.normalBias = 0.025;
      scene.add(sun);

      const fill = new THREE.DirectionalLight(0xffe9d0, 0.25 * LIGHT_SCALE);
      fill.position.set(-4, 3, 3);
      scene.add(fill);

      // ── Backdrop wall ─────────────────────────────────────────────────────
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 14),
        new THREE.MeshStandardMaterial({ color: WALL_COLOR, roughness: 1 })
      );
      wall.position.set(0, 6, -5.2);
      wall.receiveShadow = true;
      scene.add(wall);

      // ── Desk (top surface at y = 0) ───────────────────────────────────────
      const woodTex = canvasTex(THREE, makeWoodTexture());
      woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
      woodTex.repeat.set(3, 3);
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(16, 0.12, 10),
        new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.75, metalness: 0 })
      );
      desk.receiveShadow = true;
      desk.position.set(0, -0.06, 0);
      scene.add(desk);

      // ── Fax machine body assembly ─────────────────────────────────────────
      const machineGroup = new THREE.Group();
      scene.add(machineGroup);

      const bodyMat = new THREE.MeshStandardMaterial({ color: BODY_COLOR, roughness: 0.7, metalness: 0.03 });
      const panelMat = new THREE.MeshStandardMaterial({ color: PANEL_COLOR, roughness: 0.75, metalness: 0 });

      // Main chassis (bottom block, front face at z = 1.0)
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.0), bodyMat);
      chassis.position.set(0, 0.275, 0);
      chassis.castShadow = true; chassis.receiveShadow = true;
      machineGroup.add(chassis);

      // Upper body (taller rear section)
      const upperBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.3), bodyMat);
      upperBody.position.set(0, 0.55 + 0.45, -0.35);
      upperBody.castShadow = true; upperBody.receiveShadow = true;
      machineGroup.add(upperBody);

      // Sloped control panel
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.72, 0.08), panelMat);
      panel.position.set(0, 0.72, 0.6);
      panel.rotation.x = -Math.PI / 10;
      panel.castShadow = true; panel.receiveShadow = true;
      machineGroup.add(panel);

      // Paper cradle on top (cylinder roll holder)
      const cradleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.3), panelMat);
      cradleLeft.position.set(-0.9, 1.65, -0.2);
      cradleLeft.castShadow = true;
      machineGroup.add(cradleLeft);
      const cradleRight = cradleLeft.clone();
      cradleRight.position.x = 0.9;
      machineGroup.add(cradleRight);

      // Paper roll cylinder sitting in cradle
      const rollCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 1.6, 24),
        new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.9 })
      );
      rollCyl.position.set(0, 1.72, -0.2);
      rollCyl.rotation.z = Math.PI / 2;
      rollCyl.castShadow = true;
      machineGroup.add(rollCyl);

      // ── LED screen, recessed into the top of the sloped panel ─────────────
      const ledBezel = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.26, 0.02),
        new THREE.MeshStandardMaterial({ color: 0x1b1b17, roughness: 0.6 })
      );
      ledBezel.position.set(0, 0.2, 0.05);
      panel.add(ledBezel);

      const ledMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.9, 0.18),
        new THREE.MeshBasicMaterial({
          map: canvasTex(THREE, makeLedTexture(ledLabelFor(propsRef.current.status))),
        })
      );
      ledMesh.position.set(0, 0.2, 0.062);
      panel.add(ledMesh);

      // ── Labeled 3D buttons on the sloped panel ────────────────────────────
      function makeButton(label: string, bg: string, action: string, x: number) {
        const sideColor = new THREE.Color(bg).multiplyScalar(0.6);
        const side = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.5 });
        const top = new THREE.MeshStandardMaterial({
          map: canvasTex(THREE, makeButtonLabel(label, bg)),
          roughness: 0.45,
        });
        // BoxGeometry face order: +x, -x, +y, -y, +z, -z. +z faces out of the panel.
        const btn = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.07), [
          side, side, side, side, top, side,
        ]);
        btn.position.set(x, -0.13, 0.075);
        btn.userData.action = action;
        btn.castShadow = true;
        panel.add(btn);
        return btn;
      }
      const btnFax = makeButton("FAX IT", FAX_BTN_COLOR, "fax", -0.55);
      const btnDl = makeButton("DOWNLOAD IT", DL_BTN_COLOR, "download", 0.55);

      // ── Coiled cord (left side) ───────────────────────────────────────────
      const cordMat = new THREE.MeshStandardMaterial({ color: 0x8a8a82, roughness: 0.9 });
      const turns = 10;
      for (let i = 0; i < turns; i++) {
        const t = i / (turns - 1);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), cordMat);
        ring.position.set(-1.45, 0.08 + t * 0.5, 0.2 - t * 0.1);
        ring.rotation.y = Math.PI / 2;
        machineGroup.add(ring);
      }

      // ── Handset (right side) ──────────────────────────────────────────────
      const handset = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.55, 4, 8), panelMat);
      handset.position.set(1.45, 0.42, 0.1);
      handset.rotation.z = Math.PI / 6;
      handset.castShadow = true;
      machineGroup.add(handset);

      // ── Paper exit slit on the front face of the chassis ──────────────────
      const slot = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 0.07, 0.01),
        new THREE.MeshStandardMaterial({ color: 0x15110d, roughness: 0.9 })
      );
      slot.position.set(0, FEED.y, FEED.clipZ + 0.005);
      machineGroup.add(slot);

      // ── Paper mesh: hidden until RECEIVING, clipped inside the machine ────
      const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -FEED.clipZ);
      const paperMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        roughness: 0.9,
        clippingPlanes: [clipPlane],
        clipShadows: true,
      });
      const paperMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(PAPER_W, PAPER_H, 1, PAPER_SEGMENTS),
        paperMat
      );
      paperMesh.visible = false;
      paperMesh.castShadow = true;
      paperMesh.receiveShadow = true;
      const startPose = feedPose(0);
      paperMesh.position.set(startPose.x, startPose.y, startPose.z);
      paperMesh.rotation.set(startPose.rotX, 0, startPose.rotZ);
      scene.add(paperMesh);

      const paperState: PaperState = {
        feeding: false,
        feedProgress: 0,
        reading: false,
        readProgress: 0,
      };

      // ── Raycasting: paper + 3D buttons ────────────────────────────────────
      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();

      function castFrom(e: { clientX: number; clientY: number }) {
        const rect = renderer.domElement.getBoundingClientRect();
        ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
      }

      /** True when the ray hits the visible part of the sheet. */
      function hitsPaper(): boolean {
        if (!paperMesh.visible) return false;
        const hits = raycaster.intersectObject(paperMesh);
        if (hits.length === 0) return false;
        // On the desk only the part outside the machine is real; reading mode has no clip.
        return paperState.readProgress > 0 || hits.some((h) => h.point.z >= FEED.clipZ);
      }

      function setReading(v: boolean) {
        if (paperState.reading === v) return;
        paperState.reading = v;
        controls.enabled = !v; // keep the camera still while the sheet sits in front of it
        setPaperReading(v);
      }

      let downX = 0;
      let downY = 0;
      function onPointerDown(e: PointerEvent) {
        downX = e.clientX;
        downY = e.clientY;
      }

      function onClick(e: MouseEvent) {
        // An orbit drag also ends in a click; ignore it.
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
        castFrom(e);
        const overPaper = hitsPaper();

        if (paperState.reading) {
          if (!overPaper) setReading(false); // click outside the sheet returns it to the desk
          return;
        }
        if (overPaper && paperState.feedProgress >= 1) {
          setReading(true);
          return;
        }

        const btnHits = raycaster.intersectObjects([btnFax, btnDl]);
        if (btnHits.length > 0) {
          const action = btnHits[0].object.userData.action as string;
          if (action === "fax") actionsRef.current.fax();
          else if (action === "download") actionsRef.current.download();
        }
      }

      function onPointerMove(e: PointerEvent) {
        if (e.buttons !== 0) return;
        castFrom(e);
        const overBtn = raycaster.intersectObjects([btnFax, btnDl]).length > 0;
        const overPaper = paperState.feedProgress >= 1 && hitsPaper();
        renderer.domElement.style.cursor = overBtn || overPaper ? "pointer" : "";
      }

      renderer.domElement.addEventListener("pointerdown", onPointerDown);
      renderer.domElement.addEventListener("click", onClick);
      renderer.domElement.addEventListener("pointermove", onPointerMove);

      function onKey(e: KeyboardEvent) {
        if (e.key === "Escape") setReading(false);
      }
      window.addEventListener("keydown", onKey);

      function onResize() {
        if (!mountRef.current) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
      window.addEventListener("resize", onResize);

      // ── Expose scene to the React effects ─────────────────────────────────
      const sceneState: SceneState = {
        three: THREE, renderer, scene, camera, controls,
        ledMesh, paperMesh, paperState,
        lastContract: null,
        cleanup: () => {
          renderer.domElement.removeEventListener("pointerdown", onPointerDown);
          renderer.domElement.removeEventListener("click", onClick);
          renderer.domElement.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("keydown", onKey);
          window.removeEventListener("resize", onResize);
          controls.dispose();
          renderer.dispose();
          if (container.contains(renderer.domElement)) {
            container.removeChild(renderer.domElement);
          }
        },
      };
      sceneRef.current = sceneState;
      syncPaper(sceneState, propsRef.current.status, propsRef.current.contract);

      // ── Animation loop ────────────────────────────────────────────────────
      let lastTime = performance.now();
      const restPos = new THREE.Vector3();
      const readPos = new THREE.Vector3();
      const camFwd = new THREE.Vector3();
      const axis = new THREE.Vector3();
      const euler = new THREE.Euler();
      const restQuat = new THREE.Quaternion();

      function animate() {
        animId = requestAnimationFrame(animate);
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        controls.update();

        if (paperMesh.visible) {
          const ps = paperState;

          // Feed out of the bottom slot (diagram edge first)
          if (ps.feeding && ps.feedProgress < 1) {
            ps.feedProgress = Math.min(1, ps.feedProgress + dt / FEED.seconds);
            applyLeadCurl(paperMesh, ps.feedProgress);
            if (ps.feedProgress >= 1) ps.feeding = false;
          }

          // Click-to-straighten blend
          ps.readProgress = clamp(
            ps.readProgress + (ps.reading ? dt : -dt) / READ.seconds, 0, 1
          );

          // Resting pose on the desk: flat, above y = 0, skewing to restTiltZ as it settles
          const pose = feedPose(ps.feedProgress);
          restPos.set(pose.x, pose.y, pose.z);
          euler.set(pose.rotX, 0, pose.rotZ, "XYZ");
          restQuat.setFromEuler(euler);

          const t = easeInOut(ps.readProgress);
          if (t > 0) {
            // Upright, facing the camera, READ.distance in front of it
            camera.getWorldDirection(camFwd);
            readPos.copy(camera.position).addScaledVector(camFwd, READ.distance);
            const scale = readScale(camera.fov, camera.aspect);

            paperMesh.position.lerpVectors(restPos, readPos, t);
            paperMesh.position.y += Math.sin(t * Math.PI) * 0.2; // lift arc
            paperMesh.quaternion.slerpQuaternions(restQuat, camera.quaternion, t);
            paperMesh.scale.setScalar(lerp(1, scale, t));

            // Never let any edge dip below the desk during the move
            const s = paperMesh.scale.x;
            axis.set(0, 1, 0).applyQuaternion(paperMesh.quaternion);
            const upY = Math.abs(axis.y);
            axis.set(1, 0, 0).applyQuaternion(paperMesh.quaternion);
            const rightY = Math.abs(axis.y);
            const halfY = s * ((PAPER_H / 2) * upY + (PAPER_W / 2) * rightY);
            paperMesh.position.y = liftAboveDesk(paperMesh.position.y, halfY);

            paperMat.clippingPlanes = [clipPlane];
            clipPlane.constant = 1000; // no clipping while it is in front of the camera
          } else {
            paperMesh.position.copy(restPos);
            paperMesh.quaternion.copy(restQuat);
            paperMesh.scale.setScalar(1);
            clipPlane.constant = -FEED.clipZ;
          }
        }

        renderer.render(scene, camera);
      }
      animate();
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      sceneRef.current?.cleanup();
      sceneRef.current = null;
    };
  }, []);

  // ── HUD handlers ──────────────────────────────────────────────────────────
  const handleFaxClick = useCallback(() => {
    if (!canFax) return;
    if (inputMode === "url") {
      onFax({ type: "url", url: url.trim() });
    } else if (fileObj) {
      onFax({ type: "pdf", file: fileObj });
    }
  }, [canFax, inputMode, url, fileObj, onFax]);

  // The raycasted 3D buttons call the same handlers as the HUD buttons
  useEffect(() => {
    actionsRef.current = {
      fax: handleFaxClick,
      download: () => {
        if (status === "done") onExport();
      },
    };
  }, [handleFaxClick, onExport, status]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") { alert("Only PDF files are supported."); return; }
    if (file.size > 10 * 1024 * 1024) { alert("File must be under 10 MB."); return; }
    setFileName(file.name);
    setFileObj(file);
  }, []);

  const handleResetView = useCallback(() => {
    const s = sceneRef.current;
    if (!s) return;
    applyDefaultView(s.camera, s.controls);
  }, []);

  // ── Status label for HUD ──────────────────────────────────────────────────
  const statusLabel = (() => {
    if (status === "error") return errorMessage ?? "TRANSMISSION FAILED";
    if (status === "done") return "TRANSMISSION COMPLETE";
    if (status === "dialing") return "DIALING...";
    if (status === "connecting") return "CONNECTING...";
    if (status === "receiving") return "RECEIVING...";
    return "";
  })();

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#3d2e22]">
      {/* Three.js canvas mount */}
      <div ref={mountRef} className="absolute inset-0" data-testid="threejs-mount" />

      {/* Top HUD bar */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-sm">
        {/* Mode toggle */}
        <div className="flex font-mono text-xs">
          {(["url", "pdf"] as const).map((m) => (
            <button key={m} onClick={() => setInputMode(m)}
              className={`px-3 py-1 border tracking-widest uppercase transition-colors ${
                inputMode === m
                  ? "bg-zinc-700 border-zinc-500 text-white"
                  : "bg-transparent border-zinc-700 text-zinc-500 hover:text-zinc-300"
              }`}>
              {m.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Input */}
        {inputMode === "url" ? (
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)}
            placeholder="https://en.wikipedia.org/wiki/..."
            disabled={busy}
            className="flex-1 bg-zinc-900 border border-zinc-700 font-mono text-xs text-white placeholder-zinc-600 px-3 py-1 focus:outline-none focus:border-zinc-400 disabled:opacity-40"
            onKeyDown={(e) => e.key === "Enter" && handleFaxClick()}
            data-testid="url-input"
          />
        ) : (
          <label className="flex-1 flex items-center gap-2 cursor-pointer">
            <span className="font-mono text-xs text-zinc-400 border border-zinc-700 px-3 py-1 hover:text-zinc-200 hover:border-zinc-500">
              SELECT PDF
            </span>
            <span className="font-mono text-xs text-zinc-500 truncate max-w-xs">
              {fileName ?? "no file selected"}
            </span>
            <input ref={fileInputRef} type="file" accept="application/pdf"
              className="hidden" onChange={handleFileChange} data-testid="pdf-input" />
          </label>
        )}

        {/* FAX IT */}
        <button onClick={handleFaxClick} disabled={!canFax}
          className={`font-mono text-xs tracking-widest px-4 py-1 border transition-colors ${
            canFax
              ? "border-white text-white hover:bg-white hover:text-black"
              : "border-zinc-700 text-zinc-600 cursor-not-allowed"
          }`}
          data-testid="fax-button">
          FAX IT
        </button>

        {/* DOWNLOAD IT (also on the machine's panel) */}
        {status === "done" && (
          <button onClick={onExport}
            className="font-mono text-xs tracking-widest px-4 py-1 border border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-white transition-colors"
            data-testid="export-button">
            DOWNLOAD IT
          </button>
        )}

        {/* Mute */}
        {(busy || status === "done") && (
          <button onClick={onMuteToggle}
            className="font-mono text-xs tracking-widest px-3 py-1 border border-zinc-600 text-zinc-400 hover:text-zinc-200 hover:border-zinc-400 transition-colors"
            data-testid="mute-toggle">
            {muted ? "[ MUTED ]" : "[ 🔊 ]"}
          </button>
        )}

        {/* Reset / Fax Another */}
        {(status === "done" || status === "error") && (
          <button onClick={onReset}
            className="font-mono text-xs tracking-widest px-3 py-1 text-zinc-500 hover:text-zinc-300 transition-colors"
            data-testid="reset-button">
            FAX ANOTHER
          </button>
        )}
      </div>

      {/* Status bar */}
      {statusLabel && (
        <div className={`absolute top-12 left-0 right-0 z-30 text-center font-mono text-xs tracking-widest py-1 ${
          status === "error" ? "text-red-400" : "text-zinc-300"
        }`} role="status" aria-live="polite">
          {statusLabel}
        </div>
      )}

      {/* Reading mode hint */}
      {status === "done" && !paperReading && (
        <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-30 flex justify-center">
          <span className="rounded bg-black/60 px-3 py-1 font-mono text-xs text-zinc-100">
            CLICK PAPER TO READ · ESC TO RETURN
          </span>
        </div>
      )}
      {paperReading && (
        <div className="pointer-events-none absolute bottom-6 left-0 right-0 z-30 flex justify-center">
          <span className="rounded bg-black/60 px-3 py-1 font-mono text-xs text-zinc-100">
            ESC OR CLICK OUTSIDE TO RETURN
          </span>
        </div>
      )}

      {/* Reset View button */}
      <button onClick={handleResetView}
        className="absolute bottom-6 right-6 z-30 font-mono text-xs text-zinc-300/70 hover:text-zinc-100 border border-zinc-500/40 hover:border-zinc-300 px-3 py-1 transition-colors"
        data-testid="reset-view-button">
        RESET VIEW
      </button>
    </div>
  );
}
