"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import type { SummaryContract } from "@/types/summaryContract";
import type { FaxStatus } from "./StatusText";
import { atkinsonDither } from "@/lib/atkinsonDither";

// ─── Three.js lazy-loaded to avoid SSR ────────────────────────────────────────
type ThreeModule = typeof import("three");
type OrbitControlsModule = typeof import("three/examples/jsm/controls/OrbitControls.js");

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAPER_W = 1.4;        // Three units wide
const PAPER_H = 1.98;       // A4 ratio
const PAPER_SEGMENTS = 24;  // vertical segments for curl
const DESK_COLOR = 0x8b5e2a;
const BEIGE = 0xe8dcc8;
const DARK_BEIGE = 0xc8b898;
const LED_BG = 0x0a1a0a;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeWoodTexture(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7a4f1e";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = `rgba(${60 + Math.random() * 60},${30 + Math.random() * 30},0,0.18)`;
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 40, 512);
    ctx.stroke();
  }
  return c;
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

  // HUD state
  const [inputMode, setInputMode] = useState<"url" | "pdf">("url");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileObj, setFileObj] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [paperReading, setPaperReading] = useState(false);

  const busy = status !== "idle" && status !== "done" && status !== "error";
  const canFax = !busy && (inputMode === "url" ? url.trim().length > 0 : !!fileName);

  // ── LED label from status ──────────────────────────────────────────────────
  const ledLabel = (() => {
    switch (status) {
      case "dialing":    return "DIALING...";
      case "connecting": return "CONNECTING";
      case "receiving":  return "RECEIVING..";
      case "done":       return "COMPLETE";
      case "error":      return "ERROR";
      default:           return "FAXROLL";
    }
  })();

  // ── Update LED texture when status changes ─────────────────────────────────
  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    const tex = s.three.CanvasTexture ? new s.three.CanvasTexture(makeLedTexture(ledLabel)) : null;
    if (tex && s.ledMesh) {
      (s.ledMesh.material as import("three").MeshBasicMaterial).map = tex;
      (s.ledMesh.material as import("three").MeshBasicMaterial).needsUpdate = true;
      tex.needsUpdate = true;
    }
  }, [ledLabel]);

  // ── Update paper texture when contract arrives ────────────────────────────
  useEffect(() => {
    const s = sceneRef.current;
    if (!s || !contract) return;
    const paperCanvas = renderContractCanvas(contract);
    const tex = new s.three.CanvasTexture(paperCanvas);
    tex.needsUpdate = true;
    if (s.paperMesh) {
      (s.paperMesh.material as import("three").MeshStandardMaterial).map = tex;
      (s.paperMesh.material as import("three").MeshStandardMaterial).needsUpdate = true;
    }
    // Start paper feed animation
    s.paperState.feeding = true;
    s.paperState.feedProgress = 0;
  }, [contract]);

  // ── Three.js scene init (runs once) ───────────────────────────────────────
  useEffect(() => {
    if (!mountRef.current) return;
    const container = mountRef.current;
    let animId: number;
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
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x1a1008);
      container.appendChild(renderer.domElement);

      // ── Scene ─────────────────────────────────────────────────────────────
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0x1a1008, 10, 30);

      // ── Camera ────────────────────────────────────────────────────────────
      const camera = new THREE.PerspectiveCamera(
        45, container.clientWidth / container.clientHeight, 0.01, 50
      );
      camera.position.set(0, 2.8, 5.5);
      camera.lookAt(0, 0.5, 0);

      // ── Orbit controls ────────────────────────────────────────────────────
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(0, 0.5, 0);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minDistance = 2.5;
      controls.maxDistance = 9;
      controls.maxPolarAngle = Math.PI / 2.1;
      controls.minPolarAngle = 0.2;
      controls.update();

      // ── Lights ────────────────────────────────────────────────────────────
      const ambient = new THREE.AmbientLight(0xfff4e0, 0.55);
      scene.add(ambient);

      const sun = new THREE.DirectionalLight(0xfff4cc, 1.2);
      sun.position.set(4, 8, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.near = 0.5;
      sun.shadow.camera.far = 25;
      sun.shadow.camera.left = -6; sun.shadow.camera.right = 6;
      sun.shadow.camera.top = 6; sun.shadow.camera.bottom = -6;
      scene.add(sun);

      const fill = new THREE.DirectionalLight(0xc8e0ff, 0.3);
      fill.position.set(-3, 3, -2);
      scene.add(fill);

      // ── Desk ──────────────────────────────────────────────────────────────
      const woodTex = new THREE.CanvasTexture(makeWoodTexture());
      woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
      woodTex.repeat.set(3, 3);
      const deskGeo = new THREE.BoxGeometry(16, 0.12, 10);
      const deskMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.8, metalness: 0 });
      const desk = new THREE.Mesh(deskGeo, deskMat);
      desk.receiveShadow = true;
      desk.position.set(0, -0.06, 0);
      scene.add(desk);

      // ── Fax machine body assembly ─────────────────────────────────────────
      const machineGroup = new THREE.Group();
      scene.add(machineGroup);
      machineGroup.position.set(0, 0, 0);

      const beigeMat = new THREE.MeshStandardMaterial({ color: BEIGE, roughness: 0.75, metalness: 0.05 });
      const darkBeigeMat = new THREE.MeshStandardMaterial({ color: DARK_BEIGE, roughness: 0.8, metalness: 0 });

      // Main chassis (bottom block)
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.0), beigeMat);
      chassis.position.set(0, 0.275, 0);
      chassis.castShadow = true; chassis.receiveShadow = true;
      machineGroup.add(chassis);

      // Upper body (taller rear section)
      const upperBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.3), beigeMat);
      upperBody.position.set(0, 0.55 + 0.45, -0.35);
      upperBody.castShadow = true; upperBody.receiveShadow = true;
      machineGroup.add(upperBody);

      // Sloped control panel (front face of upper body, angled)
      const panelGeo = new THREE.BoxGeometry(2.4, 0.72, 0.08);
      const panel = new THREE.Mesh(panelGeo, darkBeigeMat);
      panel.position.set(0, 0.72, 0.6);
      panel.rotation.x = -Math.PI / 10;
      panel.castShadow = true;
      machineGroup.add(panel);

      // Paper cradle on top (cylinder roll holder)
      const cradleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.3), darkBeigeMat);
      cradleLeft.position.set(-0.9, 1.65, -0.2);
      machineGroup.add(cradleLeft);
      const cradleRight = cradleLeft.clone();
      cradleRight.position.x = 0.9;
      machineGroup.add(cradleRight);

      // Paper roll cylinder sitting in cradle
      const rollCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 1.6, 20),
        new THREE.MeshStandardMaterial({ color: 0xf8f4ec, roughness: 0.9 })
      );
      rollCyl.position.set(0, 1.72, -0.2);
      rollCyl.rotation.z = Math.PI / 2;
      rollCyl.castShadow = true;
      machineGroup.add(rollCyl);

      // ── LED screen ────────────────────────────────────────────────────────
      const ledGeo = new THREE.PlaneGeometry(0.9, 0.18);
      const ledTex = new THREE.CanvasTexture(makeLedTexture("FAXROLL"));
      const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
      const ledMesh = new THREE.Mesh(ledGeo, ledMat);
      ledMesh.position.set(0, 1.08, 0.645);
      ledMesh.rotation.x = -Math.PI / 10;
      machineGroup.add(ledMesh);

      // ── Coiled cord (left side) ───────────────────────────────────────────
      const cordMat = new THREE.MeshStandardMaterial({ color: 0x888880, roughness: 0.9 });
      const cordGroup = new THREE.Group();
      const turns = 10;
      for (let i = 0; i < turns; i++) {
        const t = i / (turns - 1);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), cordMat);
        ring.position.set(-1.45, 0.08 + t * 0.5, 0.2 - t * 0.1);
        ring.rotation.y = Math.PI / 2;
        cordGroup.add(ring);
      }
      machineGroup.add(cordGroup);

      // ── Handset (right side) ──────────────────────────────────────────────
      const handsetMat = new THREE.MeshStandardMaterial({ color: DARK_BEIGE, roughness: 0.75 });
      const handset = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.55, 4, 8), handsetMat);
      handset.position.set(1.45, 0.42, 0.1);
      handset.rotation.z = Math.PI / 6;
      handset.castShadow = true;
      machineGroup.add(handset);

      // ── Raycasted 3D buttons on the sloped panel ──────────────────────────
      const btnFaxGeo = new THREE.BoxGeometry(0.52, 0.12, 0.04);
      const btnFaxMat = new THREE.MeshStandardMaterial({ color: 0x2a4a2a, roughness: 0.5 });
      const btnFax = new THREE.Mesh(btnFaxGeo, btnFaxMat);
      btnFax.position.set(-0.42, 0.72, 0.64);
      btnFax.rotation.x = -Math.PI / 10;
      btnFax.userData.action = "fax";
      machineGroup.add(btnFax);

      const btnDlGeo = new THREE.BoxGeometry(0.52, 0.12, 0.04);
      const btnDlMat = new THREE.MeshStandardMaterial({ color: 0x1a2a4a, roughness: 0.5 });
      const btnDl = new THREE.Mesh(btnDlGeo, btnDlMat);
      btnDl.position.set(0.42, 0.72, 0.64);
      btnDl.rotation.x = -Math.PI / 10;
      btnDl.userData.action = "download";
      machineGroup.add(btnDl);

      // ── Paper exit slot (bottom front of chassis) ─────────────────────────
      const slotGeo = new THREE.BoxGeometry(1.4, 0.04, 0.08);
      const slotMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
      const slot = new THREE.Mesh(slotGeo, slotMat);
      slot.position.set(0, 0.04, 1.02);
      machineGroup.add(slot);

      // ── Paper mesh (fed from slot) ────────────────────────────────────────
      const paperGeo = new THREE.PlaneGeometry(PAPER_W, PAPER_H, 1, PAPER_SEGMENTS);
      const paperTex = new THREE.CanvasTexture((() => {
        const c = document.createElement("canvas"); c.width = 660; c.height = 930;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#F4F1EA"; ctx.fillRect(0, 0, 660, 930);
        ctx.fillStyle = "#ccc"; ctx.font = "14px monospace"; ctx.textAlign = "center";
        ctx.fillText("WAITING FOR FAX...", 330, 465);
        return c;
      })());
      const paperMat = new THREE.MeshStandardMaterial({
        map: paperTex, side: THREE.DoubleSide, roughness: 0.9,
      });
      const paperMesh = new THREE.Mesh(paperGeo, paperMat);
      // Start tucked inside the machine
      paperMesh.position.set(0, 0.06, 1.0);
      paperMesh.rotation.x = -Math.PI / 2 + 0.08; // nearly flat, slight angle
      paperMesh.userData.isPaper = true;
      scene.add(paperMesh);

      // ── Paper state ───────────────────────────────────────────────────────
      const paperState = {
        feeding: false,
        feedProgress: 0,     // 0..1
        reading: false,      // click-to-straighten
        readProgress: 0,     // 0..1
      };

      // ── Raycaster for click interactions ──────────────────────────────────
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2();

      function onClick(e: MouseEvent) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);

        // Check paper click
        const paperHits = raycaster.intersectObject(paperMesh);
        if (paperHits.length > 0) {
          paperState.reading = !paperState.reading;
          setPaperReading(paperState.reading);
          return;
        }

        // Check 3D button clicks
        const btnHits = raycaster.intersectObjects([btnFax, btnDl]);
        if (btnHits.length > 0) {
          const action = btnHits[0].object.userData.action as string;
          if (action === "download") {
            // Delegate to HUD onExport
            (document.getElementById("faxroll-export-btn") as HTMLButtonElement | null)?.click();
          }
        }
      }
      renderer.domElement.addEventListener("click", onClick);

      // ── Escape to exit reading mode ───────────────────────────────────────
      function onKey(e: KeyboardEvent) {
        if (e.key === "Escape" && paperState.reading) {
          paperState.reading = false;
          setPaperReading(false);
        }
      }
      window.addEventListener("keydown", onKey);

      // ── Resize handler ────────────────────────────────────────────────────
      function onResize() {
        if (!mountRef.current) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
      window.addEventListener("resize", onResize);

      // ── Store scene state for external effect hooks ───────────────────────
      sceneRef.current = {
        three: THREE, renderer, scene, camera, controls,
        ledMesh, paperMesh, paperState,
        cleanup: () => {
          renderer.domElement.removeEventListener("click", onClick);
          window.removeEventListener("keydown", onKey);
          window.removeEventListener("resize", onResize);
          controls.dispose();
          renderer.dispose();
          if (container.contains(renderer.domElement)) {
            container.removeChild(renderer.domElement);
          }
        },
      };

      // ── Animation loop ────────────────────────────────────────────────────
      function animate() {
        animId = requestAnimationFrame(animate);
        controls.update();

        const ps = paperState;

        if (ps.feeding && ps.feedProgress < 1) {
          ps.feedProgress = Math.min(1, ps.feedProgress + 0.008);
          // Feed out from slot: move forward and down
          paperMesh.position.z = 1.0 + ps.feedProgress * 1.2;
          paperMesh.position.y = 0.06 + ps.feedProgress * 0.0;
          // Slight curl: bend vertices
          applyPaperCurl(paperMesh, ps.feedProgress, THREE, ps.reading);
        }

        if (ps.reading) {
          ps.readProgress = Math.min(1, ps.readProgress + 0.04);
        } else {
          ps.readProgress = Math.max(0, ps.readProgress - 0.04);
        }

        if (ps.readProgress > 0) {
          // Spring paper upright in front of camera
          const t = easeInOut(ps.readProgress);
          paperMesh.position.set(
            0,
            0.4 + t * 1.6,
            1.0 + ps.feedProgress * 1.2 - t * 2.8
          );
          paperMesh.rotation.x = (-Math.PI / 2 + 0.08) + t * (Math.PI / 2 - 0.08);
          paperMesh.rotation.y = t * 0.0;
        } else if (ps.feedProgress >= 1) {
          // Resting pose: angled on desk
          paperMesh.position.set(0, 0.06, 1.0 + 1.2);
          paperMesh.rotation.x = -Math.PI / 2 + 0.08 - 0.087; // -5 deg from flat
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    s.camera.position.set(0, 2.8, 5.5);
    s.camera.lookAt(0, 0.5, 0);
    s.controls.target.set(0, 0.5, 0);
    s.controls.update();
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
    <div className="relative w-screen h-screen overflow-hidden bg-[#1a1008]">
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

        {/* DOWNLOAD — hidden button triggered by 3D btn or shown after done */}
        {status === "done" && (
          <button id="faxroll-export-btn" onClick={onExport}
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
          status === "error" ? "text-red-400" : "text-zinc-400"
        }`} role="status" aria-live="polite">
          {statusLabel}
        </div>
      )}

      {/* Reading mode hint */}
      {status === "done" && !paperReading && (
        <div className="absolute bottom-6 left-0 right-0 z-30 text-center font-mono text-xs text-zinc-600">
          CLICK PAPER TO READ · ESC TO RETURN
        </div>
      )}
      {paperReading && (
        <div className="absolute bottom-6 left-0 right-0 z-30 text-center font-mono text-xs text-zinc-500">
          ESC OR CLICK OUTSIDE TO RETURN
        </div>
      )}

      {/* Reset View button */}
      <button onClick={handleResetView}
        className="absolute bottom-6 right-6 z-30 font-mono text-xs text-zinc-600 hover:text-zinc-400 border border-zinc-800 hover:border-zinc-600 px-3 py-1 transition-colors"
        data-testid="reset-view-button">
        RESET VIEW
      </button>
    </div>
  );
}

// ─── Paper curl helper ────────────────────────────────────────────────────────

function applyPaperCurl(
  mesh: import("three").Mesh,
  progress: number,
  THREE: ThreeModule,
  reading: boolean
) {
  const geo = mesh.geometry as import("three").BufferGeometry;
  const pos = geo.attributes.position as import("three").BufferAttribute;
  const count = pos.count;
  const H = PAPER_H;

  for (let i = 0; i < count; i++) {
    const v = pos.getY(i);
    const t = (v + H / 2) / H; // 0 at bottom, 1 at top
    // Curl: bottom exits first, top stays tucked
    const curlAmt = reading ? 0 : Math.max(0, (1 - t) * (1 - progress) * 0.4);
    pos.setZ(i, curlAmt);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function easeInOut(t: number): number {
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

// ─── Scene state type ─────────────────────────────────────────────────────────

interface SceneState {
  three: ThreeModule;
  renderer: import("three").WebGLRenderer;
  scene: import("three").Scene;
  camera: import("three").PerspectiveCamera;
  controls: import("three/examples/jsm/controls/OrbitControls.js").OrbitControls;
  ledMesh: import("three").Mesh;
  paperMesh: import("three").Mesh;
  paperState: { feeding: boolean; feedProgress: number; reading: boolean; readProgress: number };
  cleanup: () => void;
}
