"use client";

import { useEffect, useRef, useCallback, useState, type ChangeEvent } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { SummaryContract } from "@/types/summaryContract";
import type { FaxStatus } from "./StatusText";
import { renderContractCanvas } from "@/lib/paperTexture";
import {
  PAPER_W,
  PAPER_H,
  FEED,
  READ,
  DEFAULT_VIEW,
  feedPose,
  leadCurl,
  readScale,
  viewPosition,
  clamp,
} from "@/lib/paperPose";
import { applyFocusPose, focusRenderState } from "@/lib/paperFocus";
import { buildFaxMachine, OVERLAY_SIZE } from "@/lib/faxMachineModel";
import { quadToMatrix3d, facingOpacity, type ScreenQuad } from "@/lib/projectOverlay";

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAPER_SEGMENTS = 24; // vertical segments for the lead-edge curl

const BACKDROP = 0x2a1d15;
const DESK_BASE = "#d89b52"; // warm oak

/**
 * Three r155+ dropped the legacy "x PI" light scaling, so a light of intensity 1
 * is about 3x dimmer than the same number looked in older releases. Light
 * intensities are multiplied by this so the scene reads bright; a full PI
 * over-exposed the warm desk and cream plastic, and 2.0 still washed the cream out to pale yellow.
 */
const LIGHT_SCALE = 1.45;

// ─── Texture helpers ──────────────────────────────────────────────────────────

/** CanvasTexture tagged sRGB so painted colours match their hex values. */
function canvasTex(canvas: HTMLCanvasElement) {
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
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = `rgba(${110 + Math.random() * 40},${60 + Math.random() * 25},${15 + Math.random() * 15},0.20)`;
    ctx.lineWidth = 1 + Math.random() * 2.5;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 40, 512);
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = "rgba(255,225,170,0.10)";
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 30, 512);
    ctx.stroke();
  }
  return c;
}

/** Dark vertical wood slats separated by thin grooves (tiles horizontally). */
function makePanelingTexture(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const ctx = c.getContext("2d")!;
  const slats = 8;
  const sw = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const r = 46 + Math.random() * 12;
    ctx.fillStyle = `rgb(${r},${r * 0.68},${r * 0.5})`;
    ctx.fillRect(i * sw, 0, sw, 512);
    for (let g = 0; g < 7; g++) {
      ctx.strokeStyle = `rgba(255,210,160,${0.03 + Math.random() * 0.04})`;
      ctx.lineWidth = 1;
      const x = i * sw + 6 + Math.random() * (sw - 12);
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (Math.random() - 0.5) * 6, 512); ctx.stroke();
    }
    ctx.fillStyle = "#140d08";
    ctx.fillRect(i * sw, 0, 4, 512);
    ctx.fillStyle = "rgba(255,220,170,0.10)";
    ctx.fillRect(i * sw + 4, 0, 2, 512);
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
  for (let y = 0; y < 48; y += 3) {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, y, 256, 1);
  }
  return c;
}

function setLed(mesh: THREE.Mesh, status: FaxStatus) {
  const mat = mesh.material as THREE.MeshBasicMaterial;
  mat.map?.dispose();
  mat.map = canvasTex(makeLedTexture(ledLabelFor(status)));
  mat.color.set(0xffffff); // white so the texture shows at full strength
  mat.needsUpdate = true;
}

// ─── Room: dark wood paneling above a trim rail, blue-grey wall below ────────

function buildRoom(): THREE.Group {
  const room = new THREE.Group();
  const z = -3.8;

  const lower = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x7c8a8d, roughness: 0.95 })
  );
  lower.position.set(0, 0.14 + 0.25, z);
  lower.receiveShadow = true;
  room.add(lower);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.14, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x4a2d1c, roughness: 0.7 })
  );
  base.position.set(0, 0.07, z + 0.04);
  base.receiveShadow = true;
  room.add(base);

  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.16, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x74402a, roughness: 0.55 })
  );
  rail.position.set(0, 0.72, z + 0.05);
  rail.castShadow = true;
  rail.receiveShadow = true;
  room.add(rail);

  const panelTex = canvasTex(makePanelingTexture());
  panelTex.wrapS = panelTex.wrapT = THREE.RepeatWrapping;
  panelTex.repeat.set(36, 1);
  const paneling = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 6.2),
    new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.8 })
  );
  paneling.position.set(0, 0.8 + 3.1, z);
  paneling.receiveShadow = true;
  room.add(paneling);

  return room;
}

// ─── Scene state ──────────────────────────────────────────────────────────────

interface PaperState {
  feeding: boolean;
  feedProgress: number; // 0 = inside the slot, 1 = resting on the desk
  reading: boolean; // click-to-straighten
  readProgress: number; // 0 = on desk, 1 = upright in front of the camera
}

interface SceneState {
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  ledMesh: THREE.Mesh;
  paperMesh: THREE.Mesh;
  paperState: PaperState;
  lastContract: SummaryContract | null;
  cleanup: () => void;
}

function applyDefaultView(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
  const [px, py, pz] = viewPosition(DEFAULT_VIEW);
  camera.position.set(px, py, pz);
  controls.target.set(...DEFAULT_VIEW.target);
  camera.lookAt(controls.target);
  controls.update();
}

/** Gentle lead-edge curl: only ever lifts vertices (local +z = world up). */
function applyLeadCurl(mesh: THREE.Mesh, progress: number) {
  const geo = mesh.geometry as THREE.BufferGeometry;
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + PAPER_H / 2) / PAPER_H; // 0 at the leading (diagram) edge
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
    const mat = s.paperMesh.material as THREE.MeshLambertMaterial;
    mat.map?.dispose();
    mat.map = canvasTex(renderContractCanvas(contract));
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

// ─── On-panel control widgets (HTML, pinned to the 3D panel) ─────────────────

interface PanelButtonProps {
  label: string;
  bg: string;
  edge: string;
  text?: string;
  disabled: boolean;
  onClick: () => void;
  testId: string;
  grow?: number;
}

/** Chunky key with a visible edge that squashes when pressed. */
function PanelButton({ label, bg, edge, text = "#ffffff", disabled, onClick, testId, grow = 1 }: PanelButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      style={{ backgroundColor: bg, color: text, flexGrow: grow, ["--edge" as string]: edge }}
      className={[
        "pointer-events-auto relative flex-1 basis-0 rounded-[9px] font-mono text-[19px] font-bold tracking-[0.12em]",
        "shadow-[0_6px_0_var(--edge),0_9px_10px_rgba(0,0,0,0.35),inset_0_2px_0_rgba(255,255,255,0.35)]",
        "transition-[transform,box-shadow,filter] duration-75 select-none",
        "hover:brightness-110 active:translate-y-[5px]",
        "active:shadow-[0_1px_0_var(--edge),0_2px_3px_rgba(0,0,0,0.35),inset_0_2px_0_rgba(255,255,255,0.25)]",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:brightness-100 disabled:active:translate-y-0",
        "disabled:active:shadow-[0_6px_0_var(--edge),0_9px_10px_rgba(0,0,0,0.35),inset_0_2px_0_rgba(255,255,255,0.35)]",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

interface RockerProps {
  /** "left" | "right" position of the knob */
  right: boolean;
  leftLabel: string;
  rightLabel: string;
  onToggle: () => void;
  disabled?: boolean;
  testId: string;
  ariaLabel: string;
  width: number;
}

/** Two-position switch: a cream knob slides over the active label. */
function Rocker({ right, leftLabel, rightLabel, onToggle, disabled, testId, ariaLabel, width }: RockerProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={right}
      aria-label={ariaLabel}
      onClick={onToggle}
      disabled={disabled}
      data-testid={testId}
      style={{ width }}
      className={[
        "pointer-events-auto relative shrink-0 rounded-full bg-[#1d1812] p-[5px] font-mono text-[17px] font-bold tracking-[0.1em]",
        "shadow-[inset_0_3px_6px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.55)] select-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
      ].join(" ")}
    >
      <span
        aria-hidden
        className="absolute bottom-[5px] top-[5px] w-[calc(50%-5px)] rounded-full bg-[#efe2c6] shadow-[0_3px_0_#9d8f72,0_5px_6px_rgba(0,0,0,0.45)] transition-transform duration-150"
        style={{ left: 5, transform: right ? "translateX(100%)" : "translateX(0)" }}
      />
      <span className="relative flex h-full items-center">
        <span className={`flex-1 text-center transition-colors ${right ? "text-[#a89c82]" : "text-[#2b2118]"}`}>{leftLabel}</span>
        <span className={`flex-1 text-center transition-colors ${right ? "text-[#2b2118]" : "text-[#a89c82]"}`}>{rightLabel}</span>
      </span>
    </button>
  );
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
  const overlayRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneState | null>(null);

  // Latest props for the long-lived Three.js closure
  const propsRef = useRef({ status, contract });
  propsRef.current = { status, contract };

  // Control state
  const [inputMode, setInputMode] = useState<"url" | "pdf">("url");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileObj, setFileObj] = useState<File | null>(null);
  const [paperReading, setPaperReading] = useState(false);
  // true from the moment the sheet leaves the desk until it has fully landed again
  const [paperAway, setPaperAway] = useState(false);

  const busy = status !== "idle" && status !== "done" && status !== "error";
  const canFax = !busy && (inputMode === "url" ? url.trim().length > 0 : !!fileObj);

  // ── LED screen follows status ─────────────────────────────────────────────
  useEffect(() => {
    const s = sceneRef.current;
    if (s) setLed(s.ledMesh, status);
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

    // ── Renderer ────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    // PCFSoftShadowMap was removed in this Three.js version; PCFShadowMap is its soft-filtered replacement
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.localClippingEnabled = true; // paper is clipped at the machine front
    renderer.setClearColor(BACKDROP);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BACKDROP, 16, 44);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.01, 60);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.2;
    controls.maxDistance = 9;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minPolarAngle = 0.2;
    applyDefaultView(camera, controls);

    // ── Lights: bright warm studio ──────────────────────────────────────────
    scene.add(new THREE.HemisphereLight(0xfffaf0, 0x8d6e4c, 1.0 * LIGHT_SCALE));

    const sun = new THREE.DirectionalLight(0xfff5e4, 1.1 * LIGHT_SCALE);
    sun.position.set(3.5, 7, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 25;
    sun.shadow.camera.left = -7; sun.shadow.camera.right = 7;
    sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);

    // front fill so the cream front faces and the panel are not left in shade
    const front = new THREE.DirectionalLight(0xfff0dc, 0.8 * LIGHT_SCALE);
    front.position.set(0.5, 3, 8);
    scene.add(front);

    const fill = new THREE.DirectionalLight(0xffe9d0, 0.3 * LIGHT_SCALE);
    fill.position.set(-5, 3, 2);
    scene.add(fill);

    // ── Room + desk (desk top surface at y = 0) ─────────────────────────────
    scene.add(buildRoom());

    const woodTex = canvasTex(makeWoodTexture());
    woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
    woodTex.repeat.set(3, 3);
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.12, 10),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.7, metalness: 0 })
    );
    desk.receiveShadow = true;
    desk.position.set(0, -0.06, 0);
    scene.add(desk);

    // ── Fax machine (bevelled housing, grille, roll cradle, handset, cord) ──
    const model = buildFaxMachine();
    scene.add(model.group);
    setLed(model.ledMesh, propsRef.current.status);

    // ── Paper mesh: hidden until RECEIVING, clipped inside the machine ──────
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -FEED.clipZ);
    // Lambert (diffuse only): a specular term would haze the small text under the bright studio lights
    const paperMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      clippingPlanes: [clipPlane],
      clipShadows: true,
    });
    const paperMesh = new THREE.Mesh(new THREE.PlaneGeometry(PAPER_W, PAPER_H, 1, PAPER_SEGMENTS), paperMat);
    paperMesh.visible = false;
    paperMesh.castShadow = true;
    paperMesh.receiveShadow = true;
    const startPose = feedPose(0);
    paperMesh.position.set(startPose.x, startPose.y, startPose.z);
    paperMesh.rotation.set(startPose.rotX, 0, startPose.rotZ);
    scene.add(paperMesh);

    const paperState: PaperState = { feeding: false, feedProgress: 0, reading: false, readProgress: 0 };

    // ── Raycasting: click the sheet to read it ──────────────────────────────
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
      if (overPaper && paperState.feedProgress >= 1) setReading(true);
    }

    function onPointerMove(e: PointerEvent) {
      if (e.buttons !== 0) return;
      castFrom(e);
      renderer.domElement.style.cursor = paperState.feedProgress >= 1 && hitsPaper() ? "pointer" : "";
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("click", onClick);
    renderer.domElement.addEventListener("pointermove", onPointerMove);

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setReading(false);
    }
    window.addEventListener("keydown", onKey);

    function onResize() {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    // ── Pin the HTML control overlay onto the sloped panel ──────────────────
    let lastTransform = "";
    const panelNormal = new THREE.Vector3();
    const centre = new THREE.Vector3();
    const toCamera = new THREE.Vector3();
    const inView = new THREE.Vector3();
    const projected = new THREE.Vector3();

    function updateOverlay() {
      const ov = overlayRef.current;
      if (!ov) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      const corners = model.controlCorners();

      let behind = false;
      centre.set(0, 0, 0);
      const quad = corners.map((c) => {
        inView.copy(c).applyMatrix4(camera.matrixWorldInverse);
        if (inView.z > -camera.near) behind = true;
        projected.copy(c).project(camera);
        centre.add(c);
        return { x: ((projected.x + 1) / 2) * w, y: ((1 - projected.y) / 2) * h };
      }) as ScreenQuad;
      centre.multiplyScalar(0.25);

      panelNormal.set(0, 0, 1).transformDirection(model.plate.matrixWorld);
      toCamera.copy(camera.position).sub(centre).normalize();
      const opacity = facingOpacity(panelNormal.dot(toCamera));

      // hide while the panel is edge-on / turned away (also stops stray clicks)
      if (behind || opacity < 0.25) {
        if (ov.style.visibility !== "hidden") ov.style.visibility = "hidden";
        return;
      }
      const transform = quadToMatrix3d(quad, OVERLAY_SIZE.width, OVERLAY_SIZE.height);
      if (transform !== lastTransform) {
        ov.style.transform = transform;
        lastTransform = transform;
      }
      ov.style.opacity = String(opacity);
      ov.style.visibility = "visible";
    }

    // ── Expose scene to the React effects ───────────────────────────────────
    let animId = 0;
    const sceneState: SceneState = {
      camera, controls,
      ledMesh: model.ledMesh,
      paperMesh,
      paperState,
      lastContract: null,
      cleanup: () => {
        cancelAnimationFrame(animId);
        renderer.domElement.removeEventListener("pointerdown", onPointerDown);
        renderer.domElement.removeEventListener("click", onClick);
        renderer.domElement.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("resize", onResize);
        controls.dispose();
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      },
    };
    sceneRef.current = sceneState;
    syncPaper(sceneState, propsRef.current.status, propsRef.current.contract);

    // ── Animation loop ──────────────────────────────────────────────────────
    let lastTime = performance.now();
    let lastAway = false;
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

      // If the sheet is hidden (reset / new fax) while flagged as away, release the controls.
      if (!paperMesh.visible && lastAway) {
        lastAway = false;
        setPaperAway(false);
      }

      if (paperMesh.visible) {
        const ps = paperState;

        // Feed out of the bottom slot (diagram edge first)
        if (ps.feeding && ps.feedProgress < 1) {
          ps.feedProgress = Math.min(1, ps.feedProgress + dt / FEED.seconds);
          applyLeadCurl(paperMesh, ps.feedProgress);
          if (ps.feedProgress >= 1) ps.feeding = false;
        }

        // Click-to-straighten blend
        ps.readProgress = clamp(ps.readProgress + (ps.reading ? dt : -dt) / READ.seconds, 0, 1);

        // Resting pose on the desk: flat, above y = 0, skewing to restTiltZ as it settles
        const pose = feedPose(ps.feedProgress);
        restPos.set(pose.x, pose.y, pose.z);
        euler.set(pose.rotX, 0, pose.rotZ, "XYZ");
        restQuat.setFromEuler(euler);

        const away = ps.readProgress > 0;
        if (away !== lastAway) {
          lastAway = away;
          setPaperAway(away); // keeps the on-panel controls hidden while the sheet is in flight
        }
        const render = focusRenderState(ps.readProgress);
        paperMat.depthTest = render.depthTest;
        paperMesh.renderOrder = render.renderOrder;
        if (away) {
          // Upright, facing the camera, READ.distance in front of it
          camera.getWorldDirection(camFwd);
          readPos.copy(camera.position).addScaledVector(camFwd, READ.distance);
          // One shared pose for focus and return: lifts up and forward over the front panel
          applyFocusPose(
            paperMesh,
            { position: restPos, quaternion: restQuat },
            {
              position: readPos,
              quaternion: camera.quaternion,
              scale: readScale(camera.fov, camera.aspect),
            },
            ps.readProgress
          );
          clipPlane.constant = 1000; // no clipping while it is in front of the camera
        } else {
          paperMesh.position.copy(restPos);
          paperMesh.quaternion.copy(restQuat);
          paperMesh.scale.setScalar(1);
          clipPlane.constant = -FEED.clipZ;
        }
      }

      renderer.render(scene, camera);
      updateOverlay(); // after render so the camera matrices are current
    }
    animate();

    return () => {
      sceneRef.current?.cleanup();
      sceneRef.current = null;
    };
  }, []);

  // ── Control handlers ──────────────────────────────────────────────────────
  const handleFaxClick = useCallback(() => {
    if (!canFax) return;
    if (inputMode === "url") onFax({ type: "url", url: url.trim() });
    else if (fileObj) onFax({ type: "pdf", file: fileObj });
  }, [canFax, inputMode, url, fileObj, onFax]);

  const handleFileChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") { alert("Only PDF files are supported."); return; }
    if (file.size > 10 * 1024 * 1024) { alert("File must be under 10 MB."); return; }
    setFileName(file.name);
    setFileObj(file);
  }, []);

  const handleResetView = useCallback(() => {
    const s = sceneRef.current;
    if (s) applyDefaultView(s.camera, s.controls);
  }, []);

  // ── LCD-style readout on the panel (status, or the error message) ─────────
  const isError = status === "error";
  const readout = (() => {
    if (isError) return errorMessage ?? "TRANSMISSION FAILED";
    if (status === "done") return "TRANSMISSION COMPLETE";
    if (status === "dialing") return "DIALING...";
    if (status === "connecting") return "CONNECTING...";
    if (status === "receiving") return "RECEIVING...";
    return inputMode === "url" ? "READY - PASTE A URL" : "READY - SELECT A PDF";
  })();

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2a1d15]">
      {/* Three.js canvas mount */}
      <div ref={mountRef} className="absolute inset-0" data-testid="threejs-mount" />

      {/*
        Controls live ON the machine: this fixed-size box is warped each frame by a
        CSS matrix3d so it sits on the sloped front panel, below the LED window.
      */}
      <div
        ref={overlayRef}
        data-testid="control-overlay"
        className="pointer-events-none absolute left-0 top-0 z-20 origin-top-left"
        style={{ width: OVERLAY_SIZE.width, height: OVERLAY_SIZE.height, visibility: "hidden" }}
      >
        <div
          className={`flex h-full w-full flex-col gap-2 p-[14px] transition-opacity duration-200 ${
            paperReading || paperAway ? "invisible opacity-0" : "opacity-100"
          }`}
        >
          {/* Readout strip */}
          <div
            role="status"
            aria-live="polite"
            data-testid="status-readout"
            className={`flex h-[28px] shrink-0 items-center rounded-[4px] bg-[#1d2a1a] px-3 font-mono text-[15px] tracking-[0.12em] shadow-[inset_0_2px_4px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.5)] ${
              isError ? "text-[#ff9b8a]" : "text-[#7dff93]"
            }`}
          >
            <span className="truncate">{readout}</span>
          </div>

          {/* Row 1: URL/PDF switch, input slot, audio switch */}
          <div className="flex h-[56px] shrink-0 items-stretch gap-3">
            <Rocker
              right={inputMode === "pdf"}
              leftLabel="URL"
              rightLabel="PDF"
              onToggle={() => setInputMode((m) => (m === "url" ? "pdf" : "url"))}
              disabled={busy}
              testId="mode-toggle"
              ariaLabel="Input type: URL or PDF"
              width={170}
            />

            <div className="pointer-events-auto flex min-w-0 flex-1 items-center rounded-[7px] bg-[#1d1812] px-3 shadow-[inset_0_3px_7px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.55)] focus-within:ring-2 focus-within:ring-[#f1e4c8]/70">
              {inputMode === "url" ? (
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleFaxClick()}
                  placeholder="https://en.wikipedia.org/wiki/..."
                  disabled={busy}
                  aria-label="URL to fax"
                  data-testid="url-input"
                  className="w-full min-w-0 bg-transparent font-mono text-[18px] text-[#f3e7cc] placeholder-[#8f836b] outline-none disabled:opacity-50"
                />
              ) : (
                <label className="flex w-full min-w-0 cursor-pointer items-center gap-3">
                  <span className="shrink-0 rounded-[5px] bg-[#efe2c6] px-3 py-[5px] font-mono text-[15px] font-bold tracking-[0.1em] text-[#2b2118] shadow-[0_3px_0_#9d8f72]">
                    SELECT PDF
                  </span>
                  <span className="truncate font-mono text-[16px] text-[#cbbfa4]">{fileName ?? "no file selected"}</span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={busy}
                    data-testid="pdf-input"
                  />
                </label>
              )}
            </div>

            <Rocker
              right={!muted}
              leftLabel="OFF"
              rightLabel="SOUND"
              onToggle={onMuteToggle}
              testId="mute-toggle"
              ariaLabel={muted ? "Turn sound on" : "Turn sound off"}
              width={180}
            />
          </div>

          {/* Row 2: action keys */}
          <div className="flex h-[64px] shrink-0 gap-3">
            <PanelButton
              label="FAX IT"
              bg="#ea580c"
              edge="#9a3412"
              disabled={!canFax}
              onClick={handleFaxClick}
              testId="fax-button"
              grow={1.2}
            />
            <PanelButton
              label="DOWNLOAD IT"
              bg="#15803d"
              edge="#0b4a24"
              disabled={status !== "done"}
              onClick={onExport}
              testId="export-button"
              grow={1.35}
            />
            <PanelButton
              label="FAX ANOTHER"
              bg="#d9c9a3"
              edge="#8a7b5a"
              text="#2b2118"
              disabled={status !== "done" && status !== "error"}
              onClick={onReset}
              testId="reset-button"
              grow={1.2}
            />
          </div>
        </div>
      </div>

      {/* Reading mode hint */}
      {status === "done" && !paperReading && (
        <div className="pointer-events-none absolute bottom-5 left-5 z-30">
          <span className="rounded bg-black/60 px-3 py-1 font-mono text-xs text-zinc-100">
            CLICK PAPER TO READ · ESC TO RETURN
          </span>
        </div>
      )}
      {paperReading && (
        <div className="pointer-events-none absolute bottom-5 left-5 z-30">
          <span className="rounded bg-black/60 px-3 py-1 font-mono text-xs text-zinc-100">
            ESC OR CLICK OUTSIDE TO RETURN
          </span>
        </div>
      )}

      {/* Reset View */}
      <button
        type="button"
        onClick={handleResetView}
        data-testid="reset-view-button"
        className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full border-2 border-[#2b2118] bg-[#f1e4c8] px-5 py-2.5 font-mono text-sm font-bold tracking-[0.14em] text-[#2b2118] shadow-[0_3px_0_#2b2118,0_6px_14px_rgba(0,0,0,0.4)] transition hover:bg-white active:translate-y-[2px] active:shadow-[0_1px_0_#2b2118,0_2px_6px_rgba(0,0,0,0.4)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <span aria-hidden className="text-lg leading-none">↺</span>
        RESET VIEW
      </button>
    </div>
  );
}
