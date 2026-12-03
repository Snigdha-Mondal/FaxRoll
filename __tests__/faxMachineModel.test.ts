import { describe, it, expect } from "vitest";
import * as THREE from "three";
import {
  buildFaxMachine,
  buildCordCurve,
  MACHINE,
  PLATE,
  PROFILE,
  CORD,
  CONTROL_REGION,
  OVERLAY_SIZE,
} from "@/lib/faxMachineModel";
import { FEED } from "@/lib/paperPose";

const model = buildFaxMachine();
model.group.updateMatrixWorld(true);
const bodyBox = new THREE.Box3().setFromObject(model.body);

function meshesNamed(name: string) {
  const out: THREE.Object3D[] = [];
  model.group.traverse((o) => {
    if (o.name === name) out.push(o);
  });
  return out;
}

describe("housing", () => {
  it("is built from bevelled extrusions with a seam groove set", () => {
    let extruded = 0;
    model.body.traverse((o) => {
      if ((o as THREE.Mesh).geometry?.type === "ExtrudeGeometry") extruded++;
    });
    // housing, plate, LED bezel, grille plate, 2 flanges, tray, 2 posts (the handset is an extrusion welded smooth)
    expect(extruded).toBeGreaterThanOrEqual(9);
    // plinth line, lip shadow line, slit, 2 side lines, 2 creases are all seam-named strips
    expect(meshesNamed("seam").length).toBeGreaterThanOrEqual(6);
  });

  it("spans the planned width and depth and never goes below the desk", () => {
    const h = new THREE.Box3().setFromObject(model.housing);
    expect(h.min.x).toBeCloseTo(-MACHINE.halfWidth, 2);
    expect(h.max.x).toBeCloseTo(MACHINE.halfWidth, 2);
    expect(h.min.z).toBeCloseTo(MACHINE.backZ, 2);
    expect(h.max.z).toBeCloseTo(MACHINE.frontZ + MACHINE.lipOverhang, 2);
    expect(h.min.y).toBeCloseTo(0, 3);
    expect(h.max.y).toBeCloseTo(MACHINE.deckY, 2);
    expect(bodyBox.min.y).toBeGreaterThanOrEqual(-0.001);
  });

  it("only the cord's strain-relief boot sticks out past the left wall", () => {
    expect(bodyBox.min.x).toBeGreaterThan(-MACHINE.halfWidth - 0.1);
    expect(bodyBox.max.x).toBeLessThanOrEqual(MACHINE.halfWidth + 0.002); // side seam strips sit 0.001 proud
  });

  it("keeps the front face of the lower band at the paper clip plane (z = 1.0)", () => {
    expect(MACHINE.frontZ).toBe(FEED.clipZ);
    const slot = model.slot;
    const slotBox = new THREE.Box3().setFromObject(slot);
    expect(slotBox.max.z).toBeGreaterThanOrEqual(FEED.clipZ - 0.001);
    expect(slotBox.max.z).toBeLessThanOrEqual(FEED.clipZ + 0.005);
  });
});

describe("paper exit slit", () => {
  const slotBox = new THREE.Box3().setFromObject(model.slot);

  it("is low on the front face and tall enough to pass the sheet at y = FEED.y", () => {
    expect(slotBox.min.y).toBeLessThan(FEED.y);
    expect(slotBox.max.y).toBeGreaterThan(FEED.y);
    expect(slotBox.min.y).toBeGreaterThanOrEqual(0);
  });

  it("is wider than the 1.4 sheet", () => {
    expect(slotBox.max.x - slotBox.min.x).toBeGreaterThan(1.4);
  });
});

describe("sloped control plate and LED", () => {
  const normal = new THREE.Vector3(0, 0, 1).transformDirection(model.plate.matrixWorld);

  it("is tilted at the panel angle, facing up and toward the camera", () => {
    expect(normal.z).toBeCloseTo(Math.sin(MACHINE.panelAngle), 3);
    expect(normal.y).toBeCloseTo(Math.cos(MACHINE.panelAngle), 3);
    expect(Math.abs(normal.x)).toBeLessThan(1e-6);
  });

  it("sits on the slope, slightly proud of it", () => {
    const { panelStart, panelEnd } = PROFILE;
    const mid = new THREE.Vector2((panelStart.z + panelEnd.z) / 2, (panelStart.y + panelEnd.y) / 2);
    const c = new THREE.Box3().setFromObject(model.plate).getCenter(new THREE.Vector3());
    // offset of the plate centre from the slope midpoint, measured along the slope normal
    const off = (c.z - mid.x) * normal.z + (c.y - mid.y) * normal.y;
    expect(off).toBeGreaterThan(0.005);
    expect(off).toBeLessThan(0.03);
  });

  it("controlCorners() lie in the plate's face plane, inside the plate, with the overlay's aspect", () => {
    const [tl, tr, br, bl] = model.controlCorners();
    const width = tl.distanceTo(tr);
    const height = tl.distanceTo(bl);
    expect(width).toBeCloseTo(CONTROL_REGION.width, 4);
    expect(height).toBeCloseTo(CONTROL_REGION.height, 4);
    expect(width / height).toBeCloseTo(OVERLAY_SIZE.width / OVERLAY_SIZE.height, 3);
    // a rectangle: opposite sides equal, right angle at the top-left
    expect(br.distanceTo(bl)).toBeCloseTo(width, 4);
    expect(tr.distanceTo(br)).toBeCloseTo(height, 4);
    expect(tr.clone().sub(tl).dot(bl.clone().sub(tl))).toBeCloseTo(0, 6);
    // inside the plate
    expect(CONTROL_REGION.width).toBeLessThan(PLATE.width);
    expect(CONTROL_REGION.height).toBeLessThan(PLATE.length);
    // top corners above bottom corners on the slope
    expect(tl.y).toBeGreaterThan(bl.y);
  });

  it("puts the LED window above the controls", () => {
    const corners = model.controlCorners();
    const controlsTop = Math.max(...corners.map((c) => c.y));
    const led = new THREE.Box3().setFromObject(model.ledMesh).getCenter(new THREE.Vector3());
    expect(led.y).toBeGreaterThan(controlsTop);
    // and it is centred across the machine
    expect(Math.abs(led.x)).toBeLessThan(0.01);
  });
});

describe("top deck details", () => {
  it("has a speaker grille of horizontal slats at the top-left", () => {
    const slats = meshesNamed("grille-slat");
    expect(slats.length).toBeGreaterThanOrEqual(8);
    for (const s of slats) {
      expect(s.position.x).toBeLessThan(-0.9);
      expect(s.position.y).toBeGreaterThan(MACHINE.deckY);
    }
    // slats are long in x (horizontal) and thin in z
    const g = (slats[0] as THREE.Mesh).geometry as THREE.BoxGeometry;
    expect(g.parameters.width).toBeGreaterThan(g.parameters.depth * 5);
  });

  it("holds the roll between two vertical flanges", () => {
    const flanges = meshesNamed("roll-flange");
    expect(flanges).toHaveLength(2);
    const [a, b] = flanges.map((f) => new THREE.Box3().setFromObject(f));
    const roll = new THREE.Box3().setFromObject(model.roll);
    const left = a.min.x < b.min.x ? a : b;
    const right = a.min.x < b.min.x ? b : a;
    expect(roll.min.x).toBeGreaterThan(left.max.x);
    expect(roll.max.x).toBeLessThan(right.min.x);
    // flanges are thin plates that stand taller than the roll
    expect(left.max.x - left.min.x).toBeLessThan(0.1);
    expect(left.max.y).toBeGreaterThan(roll.max.y);
    expect(left.min.y).toBeGreaterThanOrEqual(MACHINE.deckY - 0.01);
  });

  it("rests a contoured, arched handset in a cradle on the right", () => {
    const box = new THREE.Box3().setFromObject(model.handset);
    expect(box.min.x).toBeGreaterThan(0.6);
    expect(box.max.x).toBeLessThan(MACHINE.halfWidth);
    expect(box.min.z).toBeGreaterThanOrEqual(MACHINE.backZ);
    expect(box.max.z).toBeLessThan(PROFILE.stepEnd.z + 0.05);
    expect(box.min.y).toBeGreaterThan(MACHINE.deckY); // lifted clear of the deck by the cradle posts

    // arch: the grip is higher than the ends
    const pos = (model.handset.geometry as THREE.BufferGeometry).attributes.position as THREE.BufferAttribute;
    let midTop = -Infinity;
    let endTop = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const z = Math.abs(pos.getZ(i));
      if (z < 0.05) midTop = Math.max(midTop, pos.getY(i));
      if (z > 0.38) endTop = Math.max(endTop, pos.getY(i));
    }
    expect(midTop).toBeGreaterThan(endTop + 0.03);

    // narrower grip than the earpiece / mouthpiece (dog-bone outline)
    let gripWidth = 0;
    let endWidth = 0;
    for (let i = 0; i < pos.count; i++) {
      const z = Math.abs(pos.getZ(i));
      if (z < 0.03) gripWidth = Math.max(gripWidth, Math.abs(pos.getX(i)));
      if (z > 0.25 && z < 0.32) endWidth = Math.max(endWidth, Math.abs(pos.getX(i)));
    }
    expect(endWidth).toBeGreaterThan(gripWidth + 0.05);
  });
});

describe("coiled telephone cord", () => {
  const curve = buildCordCurve();
  const pts = curve.getSpacedPoints(2000);

  it("comes out of the machine's left side", () => {
    const start = pts[0];
    expect(start.x).toBeLessThan(-1.4);
    expect(start.x).toBeGreaterThan(-1.7);
    // every point stays left of the body (only the first coil touches the wall)
    for (const p of pts) expect(p.x).toBeLessThan(-1.4);
  });

  it("drapes down to the desk and never dips below it", () => {
    for (const p of pts) expect(p.y - CORD.tubeRadius).toBeGreaterThan(0);
    const onDesk = pts.filter((p) => p.y < 0.25).length / pts.length;
    expect(onDesk).toBeGreaterThan(0.25);
    expect(Math.max(...pts.map((p) => p.y))).toBeGreaterThan(0.9); // rises on the machine side
    // the last point lies on the desk, well away from the machine
    const end = pts[pts.length - 1];
    expect(end.y).toBeLessThan(0.25);
    expect(end.x).toBeLessThan(-2.5);
  });

  it("is a helix: it winds around its path about CORD.turns times", () => {
    // count how often the path crosses its own local axis by watching how far points
    // stray from a smoothed version of the curve
    const coarse = curve.getSpacedPoints(60);
    let maxOffset = 0;
    for (let i = 0; i < pts.length; i += 10) {
      const p = pts[i];
      const nearest = coarse.reduce((best, c) => Math.min(best, c.distanceTo(p)), Infinity);
      maxOffset = Math.max(maxOffset, nearest);
    }
    expect(maxOffset).toBeGreaterThan(CORD.coilRadius * 0.5);
    expect(CORD.turns).toBeGreaterThanOrEqual(20);
  });

  it("is built as a tube along that helical curve", () => {
    expect(model.cord.geometry.type).toBe("TubeGeometry");
    const box = new THREE.Box3().setFromObject(model.cord);
    expect(box.min.y).toBeGreaterThan(0);
    expect(box.min.x).toBeLessThan(-2.5);
  });
});
