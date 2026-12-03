import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FEED } from "@/lib/paperPose";

/**
 * Geometry for the retro fax machine (modelled on public/fax-machine.png).
 * No DOM or canvas use, so it can be built and measured in unit tests; textures
 * (LED screen) are assigned by the component.
 *
 * World frame: desk top is y = 0, +z points at the camera, machine centred on x = 0.
 * The front face of the lower band sits at z = FEED.clipZ, where the paper exits.
 */

/** CSS pixel size of the control overlay; its aspect fixes the on-panel region. */
export const OVERLAY_SIZE = { width: 720, height: 196 } as const;

export const COLORS = {
  body: 0xe8d9bc, // cream plastic
  plate: 0xeadcc0,
  trim: 0xcdbd9a,
  bezel: 0xa5967a,
  seam: 0x2b2219,
  panelLine: 0x8f8266,
  grille: 0x5e4f3a,
  flange: 0xd9d5c9,
  roll: 0xf6f1e4,
  core: 0x8a7b62,
  handset: 0xe2d2b2,
  cord: 0x6b6154,
  led: 0x050a05,
} as const;

const PANEL_ANGLE = (22 * Math.PI) / 180; // big control panel, degrees above horizontal

export const MACHINE = {
  halfWidth: 1.5,
  frontZ: FEED.clipZ,
  backZ: -1.2,
  bandTop: 0.5,
  lipOverhang: 0.05,
  lipTop: 0.66,
  panelRun: 0.9,
  panelAngle: PANEL_ANGLE,
  stepRun: 0.2,
  deckY: 1.3,
  bevel: 0.02,
} as const;

/** Key points of the side profile, as (z, y). */
export const PROFILE = (() => {
  const panelStart = { z: MACHINE.frontZ, y: MACHINE.lipTop };
  const panelEnd = {
    z: MACHINE.frontZ - MACHINE.panelRun,
    y: MACHINE.lipTop + MACHINE.panelRun * Math.tan(MACHINE.panelAngle),
  };
  const stepEnd = { z: panelEnd.z - MACHINE.stepRun, y: MACHINE.deckY };
  return { panelStart, panelEnd, stepEnd };
})();

/** The inset panel plate that carries the controls. */
export const PLATE = {
  width: 2.7,
  length: 0.82,
  depth: 0.02,
  bevel: 0.012,
  /** local z of the plate's front surface */
  faceZ: 0.02 / 2 + 0.012,
} as const;

/** Region of the plate (local units) the HTML overlay is pinned to. */
export const CONTROL_REGION = {
  width: 2.5,
  height: (2.5 * OVERLAY_SIZE.height) / OVERLAY_SIZE.width,
} as const;

// ─── helpers ──────────────────────────────────────────────────────────────────

function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/**
 * Bevelled extrusion whose silhouette equals `shape` exactly (bevelOffset pulls
 * the bevel inward), centred on z = 0 so the thickness is depth + 2 * bevel.
 */
function bevelExtrude(shape: THREE.Shape, depth: number, bevel: number, segments = 3) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: segments,
    curveSegments: 8,
    steps: 1,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function plastic(color: number, roughness = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02 });
}

function shadowed<T extends THREE.Mesh>(m: T, cast = true): T {
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

// ─── coiled cord ──────────────────────────────────────────────────────────────

export const CORD = {
  coilRadius: 0.06,
  tubeRadius: 0.02,
  turns: 30,
  /** height of the cord's centre line while lying on the desk */
  deskY: 0.11,
} as const;

/**
 * Helical curve wound around a gravity-draped base path: out of the machine's left
 * side, over a small arch, down to the desk and curling away across it.
 */
export function buildCordCurve(): THREE.CatmullRomCurve3 {
  const y = CORD.deskY;
  const base = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-1.52, 0.86, -0.05),
      new THREE.Vector3(-1.75, 1.05, -0.02),
      new THREE.Vector3(-1.98, 0.85, 0.12),
      new THREE.Vector3(-2.05, 0.45, 0.3),
      new THREE.Vector3(-2.02, 0.16, 0.55),
      new THREE.Vector3(-2.12, y, 0.95),
      new THREE.Vector3(-2.45, y, 1.25),
      new THREE.Vector3(-2.9, y, 1.35),
    ],
    false,
    "centripetal"
  );

  const N = 900;
  const frames = base.computeFrenetFrames(N, false);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = base.getPointAt(t);
    const theta = t * CORD.turns * Math.PI * 2;
    const n = frames.normals[i].clone().multiplyScalar(Math.cos(theta) * CORD.coilRadius);
    const b = frames.binormals[i].clone().multiplyScalar(Math.sin(theta) * CORD.coilRadius);
    pts.push(c.add(n).add(b));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  curve.arcLengthDivisions = 3000; // dense helix: the default 200 would make the tube lumpy
  return curve;
}

// ─── handset ──────────────────────────────────────────────────────────────────

export const HANDSET = { length: 0.9, endWidth: 0.46, handleWidth: 0.27, height: 0.12, arch: 0.08 } as const;

function buildHandsetGeometry(): THREE.BufferGeometry {
  const half = HANDSET.length / 2;
  const hw = (yy: number) => {
    const a = Math.abs(yy);
    // grows from the handle width to the end width, then rounds off at the tip
    const grow = THREE.MathUtils.smoothstep(a, 0.14, 0.3);
    let w = HANDSET.handleWidth / 2 + (HANDSET.endWidth / 2 - HANDSET.handleWidth / 2) * grow;
    // rounded cap that stops short of a point: a pointed tip would collapse under the bevel inset
    const tip = Math.min(0.93, Math.max(0, a - (half - 0.13)) / 0.13);
    w *= Math.sqrt(1 - tip * tip);
    return w;
  };
  const N = 48;
  const right: THREE.Vector2[] = [];
  const left: THREE.Vector2[] = [];
  for (let i = 0; i <= N; i++) {
    const yy = -half + (HANDSET.length * i) / N;
    right.push(new THREE.Vector2(hw(yy), yy));
    left.push(new THREE.Vector2(-hw(yy), yy));
  }
  const shape = new THREE.Shape([...right, ...left.reverse()]);
  const bevel = 0.025;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: HANDSET.height,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 8,
  });
  // extrusion axis -> up, shape y (length) -> world z
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  // arch the handle so the earpiece and mouthpiece rest on the cradle and the grip lifts
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const zz = pos.getZ(i);
    const k = 1 - Math.min(1, (zz / half) ** 2);
    pos.setY(i, pos.getY(i) + HANDSET.arch * k);
  }
  pos.needsUpdate = true;
  // weld the faceted extrusion and recompute normals so the handset shades smoothly
  g.deleteAttribute("uv");
  g.deleteAttribute("normal");
  const smooth = mergeVertices(g, 1e-4);
  smooth.computeVertexNormals();
  return smooth;
}

// ─── model ────────────────────────────────────────────────────────────────────

export interface FaxMachineModel {
  group: THREE.Group;
  /** everything except the cord (used to measure the machine's footprint) */
  body: THREE.Group;
  /** the bevelled main housing (lower band, sloped panel, LED step, top deck) */
  housing: THREE.Mesh;
  plate: THREE.Mesh;
  ledGroup: THREE.Group;
  ledMesh: THREE.Mesh;
  slot: THREE.Mesh;
  roll: THREE.Mesh;
  handset: THREE.Mesh;
  cord: THREE.Mesh;
  cordCurve: THREE.CatmullRomCurve3;
  /** World-space corners of the control region: top-left, top-right, bottom-right, bottom-left. */
  controlCorners: () => THREE.Vector3[];
}

export function buildFaxMachine(): FaxMachineModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const bodyMat = plastic(COLORS.body);
  const plateMat = plastic(COLORS.plate, 0.5);
  const trimMat = plastic(COLORS.trim);
  const bezelMat = plastic(COLORS.bezel, 0.6);
  const seamMat = new THREE.MeshStandardMaterial({ color: COLORS.seam, roughness: 0.9 });
  const lineMat = new THREE.MeshStandardMaterial({ color: COLORS.panelLine, roughness: 0.8 });

  const { frontZ, backZ, halfWidth, bandTop, lipOverhang, lipTop, deckY, bevel } = MACHINE;
  const { panelEnd, stepEnd } = PROFILE;

  // ── Main housing: side profile extruded across the width ──────────────────
  const profile = new THREE.Shape();
  profile.moveTo(backZ, 0);
  profile.lineTo(frontZ, 0);
  profile.lineTo(frontZ, bandTop);
  profile.lineTo(frontZ + lipOverhang, bandTop);
  profile.lineTo(frontZ + lipOverhang, lipTop);
  profile.lineTo(frontZ, lipTop);
  profile.lineTo(panelEnd.z, panelEnd.y);
  profile.lineTo(stepEnd.z, stepEnd.y);
  profile.lineTo(backZ, deckY);
  profile.closePath();

  const housingDepth = halfWidth * 2 - 2 * bevel;
  const housing = shadowed(
    new THREE.Mesh(
      new THREE.ExtrudeGeometry(profile, {
        depth: housingDepth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelOffset: -bevel,
        bevelSegments: 3,
        curveSegments: 4,
        steps: 1,
      }),
      bodyMat
    )
  );
  // shape x -> world z, extrusion -> world -x; centre the width on x = 0
  housing.rotation.y = -Math.PI / 2;
  housing.position.x = housingDepth / 2;
  body.add(housing);

  // ── Seam grooves ──────────────────────────────────────────────────────────
  const seam = (w: number, h: number, d: number, mat = seamMat) => {
    const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), false);
    m.name = "seam";
    return m;
  };

  // front face: plinth line and the shadow line under the panel lip
  const s1 = seam(2.92, 0.014, 0.012);
  s1.position.set(0, 0.17, frontZ - 0.005);
  body.add(s1);
  const s2 = seam(2.92, 0.014, 0.012);
  s2.position.set(0, bandTop - 0.012, frontZ - 0.005);
  body.add(s2);

  // paper exit slit (the sheet leaves through this)
  const slot = seam(2.0, 0.075, 0.012);
  slot.position.set(0, FEED.y, frontZ - 0.005);
  body.add(slot);

  // side trim lines along both flanks
  for (const sx of [-1, 1]) {
    const side = seam(0.012, 0.014, frontZ - backZ - 0.1);
    side.position.set(sx * (halfWidth - 0.005), bandTop, (frontZ + backZ) / 2);
    body.add(side);
  }

  // surface orientation helpers
  const stepAngle = Math.atan2(stepEnd.y - panelEnd.y, panelEnd.z - stepEnd.z);
  const panelTilt = -(Math.PI / 2 - MACHINE.panelAngle); // rotation.x aligning local +z with the surface normal
  const stepTilt = -(Math.PI / 2 - stepAngle);
  const panelNormal = new THREE.Vector2(Math.sin(MACHINE.panelAngle), Math.cos(MACHINE.panelAngle)); // (z, y)
  const stepNormal = new THREE.Vector2(Math.sin(stepAngle), Math.cos(stepAngle));

  // creases: panel -> LED step, LED step -> top deck
  const crease1 = seam(2.94, 0.014, 0.012);
  crease1.position.set(0, panelEnd.y - panelNormal.y * 0.005, panelEnd.z - panelNormal.x * 0.005);
  crease1.rotation.x = panelTilt;
  body.add(crease1);
  const crease2 = seam(2.94, 0.014, 0.012);
  crease2.position.set(0, stepEnd.y - stepNormal.y * 0.005, stepEnd.z - stepNormal.x * 0.005);
  crease2.rotation.x = stepTilt;
  body.add(crease2);

  // ── Control plate on the big sloped panel ─────────────────────────────────
  const slopeMid = {
    z: (PROFILE.panelStart.z + panelEnd.z) / 2,
    y: (PROFILE.panelStart.y + panelEnd.y) / 2,
  };
  const plate = shadowed(
    new THREE.Mesh(bevelExtrude(roundedRect(PLATE.width, PLATE.length, 0.05), PLATE.depth, PLATE.bevel), plateMat)
  );
  plate.rotation.x = panelTilt;
  const lift = PLATE.faceZ - 0.01; // back 0.01 sunk into the slope, front proud of it
  plate.position.set(0, slopeMid.y + panelNormal.y * lift, slopeMid.z + panelNormal.x * lift);
  body.add(plate);

  // inset rectangle printed on the plate (as on the reference photo)
  const lineY = PLATE.length / 2 - 0.045;
  const lineX = PLATE.width / 2 - 0.1;
  for (const sy of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(lineX * 2, 0.008, 0.004), lineMat);
    l.position.set(0, sy * lineY, PLATE.faceZ);
    plate.add(l);
  }
  for (const sx of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.008, lineY * 2, 0.004), lineMat);
    l.position.set(sx * lineX, 0, PLATE.faceZ);
    plate.add(l);
  }
  // ── LED window in a taupe bezel on the step ───────────────────────────────
  const stepMid = { z: (panelEnd.z + stepEnd.z) / 2, y: (panelEnd.y + stepEnd.y) / 2 };
  const ledGroup = new THREE.Group();
  ledGroup.rotation.x = stepTilt;
  ledGroup.position.set(0, stepMid.y + stepNormal.y * 0.006, stepMid.z + stepNormal.x * 0.006);
  body.add(ledGroup);

  const bezelDepth = 0.015;
  const bezelBevel = 0.01;
  const bezel = shadowed(new THREE.Mesh(bevelExtrude(roundedRect(1.8, 0.27, 0.03), bezelDepth, bezelBevel), bezelMat));
  ledGroup.add(bezel);
  const bezelFace = bezelDepth / 2 + bezelBevel;
  const ledWell = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.175),
    new THREE.MeshStandardMaterial({ color: COLORS.led, roughness: 0.4 })
  );
  ledWell.position.z = bezelFace + 0.001;
  ledGroup.add(ledWell);
  const ledMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.1406), // 256:48 texture aspect
    new THREE.MeshBasicMaterial({ color: 0x0a1a0a })
  );
  ledMesh.position.z = bezelFace + 0.002;
  ledGroup.add(ledMesh);

  // ── Top deck: speaker grille (top-left) ───────────────────────────────────
  const grilleW = 0.46;
  const grilleD = 0.5;
  const grillePlate = shadowed(
    new THREE.Mesh(bevelExtrude(roundedRect(grilleW, grilleD, 0.03), 0.008, 0.008, 2), trimMat),
    false
  );
  grillePlate.rotation.x = -Math.PI / 2;
  grillePlate.position.set(-1.18, deckY + 0.008, -0.85);
  body.add(grillePlate);
  const slatMat = new THREE.MeshStandardMaterial({ color: COLORS.grille, roughness: 0.9 });
  const slatCount = 9;
  for (let i = 0; i < slatCount; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(grilleW - 0.1, 0.006, 0.016), slatMat);
    slat.position.set(-1.18, deckY + 0.018, -0.85 - grilleD / 2 + 0.06 + (i * (grilleD - 0.12)) / (slatCount - 1));
    slat.name = "grille-slat";
    body.add(slat);
  }

  // ── Top deck: paper-roll trough, side flanges and the thermal roll ────────
  const rollX = -0.25;
  const rollZ = -0.68;
  const trough = shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.7), seamMat), false);
  trough.position.set(rollX, deckY + 0.004, rollZ);
  body.add(trough);

  const flangeMat = plastic(COLORS.flange, 0.4);
  for (const sx of [-1, 1]) {
    const flange = shadowed(new THREE.Mesh(bevelExtrude(roundedRect(0.56, 0.62, 0.05), 0.03, 0.01, 2), flangeMat));
    flange.rotation.y = Math.PI / 2; // plate faces along x, thin in x
    flange.position.set(rollX + sx * 0.64, deckY + 0.31, rollZ);
    flange.name = "roll-flange";
    body.add(flange);
  }

  const rollR = 0.24;
  const roll = shadowed(
    new THREE.Mesh(
      new THREE.CylinderGeometry(rollR, rollR, 1.2, 40),
      new THREE.MeshStandardMaterial({ color: COLORS.roll, roughness: 0.92 })
    )
  );
  roll.rotation.z = Math.PI / 2;
  roll.position.set(rollX, deckY + 0.04 + rollR, rollZ);
  body.add(roll);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 1.34, 16),
    new THREE.MeshStandardMaterial({ color: COLORS.core, roughness: 0.7 })
  );
  core.rotation.z = Math.PI / 2;
  core.position.copy(roll.position);
  body.add(core);

  // ── Top deck, right: recessed cradle and contoured handset ────────────────
  const cradleX = 1.05;
  const cradleZ = -0.65;
  const tray = shadowed(new THREE.Mesh(bevelExtrude(roundedRect(0.7, 1.0, 0.07), 0.012, 0.008, 2), plastic(COLORS.trim, 0.7)), false);
  tray.rotation.x = -Math.PI / 2;
  tray.position.set(cradleX, deckY + 0.002, cradleZ); // spans deckY-0.012 .. deckY+0.016
  body.add(tray);
  // dark seam outline just proud of the tray so it reads as a recessed cradle
  const trayEdge = [
    { w: 0.72, h: 0.012, d: 0.008, x: 0, z: -0.5 },
    { w: 0.72, h: 0.012, d: 0.008, x: 0, z: 0.5 },
    { w: 0.012, h: 0.012, d: 1.0, x: -0.36, z: 0 },
    { w: 0.012, h: 0.012, d: 1.0, x: 0.36, z: 0 },
  ];
  for (const e of trayEdge) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(e.w, e.h, e.d), seamMat);
    m.position.set(cradleX + e.x, deckY + 0.014, cradleZ + e.z);
    body.add(m);
  }
  const postH = 0.07;
  const postBevel = 0.012;
  const postThickness = postH + 2 * postBevel;
  const trayTop = deckY + 0.016;
  for (const sz of [-1, 1]) {
    const post = shadowed(new THREE.Mesh(bevelExtrude(roundedRect(0.34, 0.1, 0.03), postH, postBevel, 2), trimMat));
    post.rotation.x = -Math.PI / 2;
    post.position.set(cradleX, trayTop + postThickness / 2, cradleZ + sz * 0.38);
    body.add(post);
  }
  const handset = shadowed(new THREE.Mesh(buildHandsetGeometry(), plastic(COLORS.handset, 0.45)));
  handset.position.set(cradleX, trayTop + postThickness, cradleZ); // ends rest on the posts
  body.add(handset);

  // ── Coiled cord on the left, draped onto the desk ─────────────────────────
  const cordCurve = buildCordCurve();
  const cord = shadowed(
    new THREE.Mesh(
      new THREE.TubeGeometry(cordCurve, 1400, CORD.tubeRadius, 6, false),
      new THREE.MeshStandardMaterial({ color: COLORS.cord, roughness: 0.5, metalness: 0.05 })
    )
  );
  group.add(cord);
  const boot = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.14, 12), plastic(COLORS.cord, 0.6)));
  boot.rotation.z = Math.PI / 2;
  boot.position.set(-1.5, 0.86, -0.05);
  body.add(boot);

  // ── Control-region corners in world space ─────────────────────────────────
  const hw = CONTROL_REGION.width / 2;
  const hh = CONTROL_REGION.height / 2;
  const z = PLATE.faceZ + 0.002;
  const local = [
    new THREE.Vector3(-hw, hh, z),
    new THREE.Vector3(hw, hh, z),
    new THREE.Vector3(hw, -hh, z),
    new THREE.Vector3(-hw, -hh, z),
  ];
  const controlCorners = () => {
    plate.updateWorldMatrix(true, false);
    return local.map((p) => p.clone().applyMatrix4(plate.matrixWorld));
  };

  return { group, body, housing, plate, ledGroup, ledMesh, slot, roll, handset, cord, cordCurve, controlCorners };
}
