import { describe, it, expect } from "vitest";
import * as THREE from "three";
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
  viewPosition,
  easeInOut,
  paperFocusArc,
} from "@/lib/paperPose";
import { buildFaxMachine } from "@/lib/faxMachineModel";

/** World-space corners of the sheet for a given feed progress (curl excluded). */
function sheetCorners(progress: number): THREE.Vector3[] {
  const pose = feedPose(progress);
  const obj = new THREE.Object3D();
  obj.position.set(pose.x, pose.y, pose.z);
  obj.rotation.set(pose.rotX, 0, pose.rotZ, "XYZ");
  obj.updateMatrixWorld(true);
  const pts: THREE.Vector3[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      pts.push(new THREE.Vector3((sx * PAPER_W) / 2, (sy * PAPER_H) / 2, 0).applyMatrix4(obj.matrixWorld));
    }
  }
  return pts;
}

const PROGRESS_STEPS = Array.from({ length: 101 }, (_, i) => i / 100);

describe("paper feed pose (issue 1)", () => {
  it("runs from z = 0.1 inside the slot to z = 2.35 on the desk", () => {
    expect(feedPose(0).z).toBeCloseTo(0.1, 6);
    expect(feedPose(1).z).toBeCloseTo(2.35, 6);
  });

  it("moves forward monotonically", () => {
    let prev = -Infinity;
    for (const p of PROGRESS_STEPS) {
      const z = feedPose(p).z;
      expect(z).toBeGreaterThanOrEqual(prev);
      prev = z;
    }
  });

  it("stays flat (rotation.x = -PI/2) at y = 0.045, strictly above the desk", () => {
    for (const p of PROGRESS_STEPS) {
      const pose = feedPose(p);
      expect(pose.rotX).toBeCloseTo(-Math.PI / 2, 10);
      expect(pose.y).toBe(0.045);
      expect(pose.y).toBeGreaterThan(0);
    }
  });

  it("no corner of the sheet is ever below the desk surface, even with curl", () => {
    for (const p of PROGRESS_STEPS) {
      for (const corner of sheetCorners(p)) {
        expect(corner.y).toBeGreaterThanOrEqual(FEED.y - 1e-9);
      }
    }
  });

  it("tilts smoothly to rotation.z = -0.08 as it finishes", () => {
    expect(feedPose(0).rotZ).toBeCloseTo(0, 10);
    expect(feedPose(0.5).rotZ).toBeCloseTo(0, 10);
    expect(feedPose(1).rotZ).toBeCloseTo(-0.08, 10);
    let prev = 0;
    for (const p of PROGRESS_STEPS) {
      const rz = feedPose(p).rotZ;
      expect(rz).toBeLessThanOrEqual(prev + 1e-12);
      prev = rz;
    }
  });

  it("diagram (bottom of sheet) leaves the slot before the header (top of sheet)", () => {
    for (const p of PROGRESS_STEPS) {
      const pose = feedPose(p);
      const obj = new THREE.Object3D();
      obj.position.set(pose.x, pose.y, pose.z);
      obj.rotation.set(pose.rotX, 0, pose.rotZ, "XYZ");
      obj.updateMatrixWorld(true);
      const diagramEdge = new THREE.Vector3(0, -PAPER_H / 2, 0).applyMatrix4(obj.matrixWorld);
      const headerEdge = new THREE.Vector3(0, PAPER_H / 2, 0).applyMatrix4(obj.matrixWorld);
      expect(diagramEdge.z).toBeGreaterThan(headerEdge.z);
    }
  });

  it("is mostly inside the body at the start, only the diagram edge past the front face", () => {
    const corners = sheetCorners(0);
    const front = Math.max(...corners.map((c) => c.z));
    const back = Math.min(...corners.map((c) => c.z));
    expect(front).toBeGreaterThan(FEED.clipZ); // diagram edge peeks out
    expect(front - FEED.clipZ).toBeLessThan(0.2);
    expect(back).toBeLessThan(FEED.clipZ - 1); // header edge still deep inside
  });

  it("rests completely clear of the machine front face", () => {
    const back = Math.min(...sheetCorners(1).map((c) => c.z));
    expect(back).toBeGreaterThan(FEED.clipZ);
  });
});

describe("lead-edge curl", () => {
  it("never pushes a vertex below the sheet plane", () => {
    for (const p of PROGRESS_STEPS) {
      for (let i = 0; i <= 24; i++) {
        expect(leadCurl(i / 24, p)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("relaxes completely flat once the sheet is on the desk", () => {
    for (let i = 0; i <= 24; i++) {
      expect(leadCurl(i / 24, 1)).toBe(0);
    }
  });

  it("only affects the leading (diagram) end", () => {
    expect(leadCurl(0, 0)).toBeGreaterThan(0);
    expect(leadCurl(0.5, 0)).toBe(0);
    expect(leadCurl(1, 0)).toBe(0);
  });
});

describe("click-to-straighten reading mode (issue 4)", () => {
  it("scales the sheet to 85% of viewport height at 2.4 in front of the camera", () => {
    const fov = 45;
    const scale = readScale(fov, 16 / 9);
    const visibleH = 2 * READ.distance * Math.tan((fov * Math.PI) / 360);
    expect((scale * PAPER_H) / visibleH).toBeCloseTo(0.85, 6);
    expect(READ.distance).toBe(2.4);
  });

  it("falls back to fitting the width on narrow viewports", () => {
    const fov = 45;
    const aspect = 0.5; // portrait window
    const scale = readScale(fov, aspect);
    const visibleW = 2 * READ.distance * Math.tan((fov * Math.PI) / 360) * aspect;
    expect(scale * PAPER_W).toBeLessThanOrEqual(READ.widthFill * visibleW + 1e-9);
  });

  it("lifts the sheet when any part would dip below the desk, and leaves it alone otherwise", () => {
    expect(liftAboveDesk(0.2, 0.9)).toBeCloseTo(0.9 + READ.minBottomY, 10);
    expect(liftAboveDesk(2.0, 0.9)).toBe(2.0);
    // result always keeps the lowest point at or above the minimum
    for (const cy of [-1, 0, 0.3, 1.1]) {
      const lifted = liftAboveDesk(cy, 0.85);
      expect(lifted - 0.85).toBeGreaterThanOrEqual(READ.minBottomY - 1e-9);
    }
  });

  it("uses the same upward and forward clearance arc while focusing and returning", () => {
    expect(paperFocusArc(0)).toEqual({ y: 0, z: 0 });
    expect(paperFocusArc(1).y).toBeCloseTo(0, 10);
    expect(paperFocusArc(1).z).toBeCloseTo(0, 10);
    expect(paperFocusArc(0.5).y).toBeCloseTo(1.15, 10);
    expect(paperFocusArc(0.5).z).toBeCloseTo(0.65, 10);

    for (const progress of PROGRESS_STEPS) {
      const focusing = paperFocusArc(progress);
      const returning = paperFocusArc(1 - progress);
      expect(focusing.y).toBeCloseTo(returning.y, 10);
      expect(focusing.z).toBeCloseTo(returning.z, 10);
      expect(focusing.y).toBeGreaterThanOrEqual(0);
      expect(focusing.z).toBeGreaterThanOrEqual(0);
    }
  });

  it("an upright sheet in front of the default camera clears the desk without any lift", () => {
    const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.01, 60);
    cam.position.set(...viewPosition(DEFAULT_VIEW));
    cam.lookAt(...DEFAULT_VIEW.target);
    cam.updateMatrixWorld(true);

    const fwd = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    const centre = cam.position.clone().addScaledVector(fwd, READ.distance);
    const s = readScale(cam.fov, cam.aspect);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
    const halfY = s * ((PAPER_H / 2) * Math.abs(up.y) + (PAPER_W / 2) * Math.abs(right.y));

    expect(centre.y - halfY).toBeGreaterThanOrEqual(READ.minBottomY);
  });
});

describe("default camera framing", () => {
  const model = buildFaxMachine();
  model.group.updateMatrixWorld(true);

  const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.01, 60);
  cam.position.set(...viewPosition(DEFAULT_VIEW));
  cam.lookAt(...DEFAULT_VIEW.target);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const ndc = (v: THREE.Vector3) => v.clone().project(cam);
  // Real silhouette: every vertex of the machine body (the cord is not part of the "machine").
  const xs: number[] = [];
  const ys: number[] = [];
  model.body.traverse((o) => {
    const mesh = o as THREE.Mesh;
    const pos = mesh.geometry?.attributes?.position as THREE.BufferAttribute | undefined;
    if (!mesh.isMesh || !pos) return;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).project(cam);
      xs.push(v.x);
      ys.push(v.y);
    }
  });

  it("uses the chosen distance and elevation", () => {
    expect(DEFAULT_VIEW.distance).toBe(3.3);
    expect(DEFAULT_VIEW.elevation).toBeCloseTo(0.7, 6);
  });

  it("fills about three quarters of the viewport with the whole machine in frame", () => {
    const heightFraction = (Math.max(...ys) - Math.min(...ys)) / 2;
    const widthFraction = (Math.max(...xs) - Math.min(...xs)) / 2;
    expect(heightFraction).toBeGreaterThanOrEqual(0.74);
    expect(heightFraction).toBeLessThanOrEqual(0.82);
    expect(widthFraction).toBeGreaterThanOrEqual(0.5);
    expect(Math.max(...ys)).toBeLessThan(0.97); // clear of the top edge
    expect(Math.min(...ys)).toBeGreaterThan(-1);
    expect(Math.max(...xs)).toBeLessThan(0.97);
    expect(Math.min(...xs)).toBeGreaterThan(-0.97);
  });

  it("faces the control panel toward the camera so the on-panel controls stay legible", () => {
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(model.plate.matrixWorld);
    const corners = model.controlCorners();
    const centre = corners.reduce((a, c) => a.add(c), new THREE.Vector3()).multiplyScalar(0.25);
    const toCamera = cam.position.clone().sub(centre).normalize();
    expect(normal.dot(toCamera)).toBeGreaterThan(0.85);
    // and the whole control region is inside the viewport
    for (const c of corners) {
      const p = ndc(c);
      expect(Math.abs(p.x)).toBeLessThan(1);
      expect(Math.abs(p.y)).toBeLessThan(1);
    }
  });

  it("shows the desk in front of the paper slot so the sheet has somewhere to land", () => {
    const slot = ndc(new THREE.Vector3(0, FEED.y, FEED.clipZ));
    const deskAhead = ndc(new THREE.Vector3(0, FEED.y, FEED.clipZ + 0.5));
    expect(slot.y).toBeGreaterThan(-1);
    expect(deskAhead.y).toBeGreaterThan(-1);
    expect(deskAhead.y).toBeLessThan(slot.y);
  });
});
describe("easing", () => {
  it("is 0 at 0, 1 at 1 and monotonic", () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    let prev = 0;
    for (const p of PROGRESS_STEPS) {
      const v = easeInOut(p);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
  });
});
