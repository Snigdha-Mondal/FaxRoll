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
} from "@/lib/paperPose";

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

describe("default camera (issue 2)", () => {
  const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.01, 60);
  cam.position.set(...viewPosition(DEFAULT_VIEW));
  cam.lookAt(...DEFAULT_VIEW.target);
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();

  const ndc = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).project(cam);

  // Corners of the chassis, upper body and the top of the paper roll
  const machinePoints: [number, number, number][] = [];
  for (const x of [-1.3, 1.3]) {
    for (const z of [-1, 1]) machinePoints.push([x, 0, z], [x, 0.55, z]);
    for (const z of [-1, 0.3]) machinePoints.push([x, 1.45, z]);
  }
  machinePoints.push([0, 1.94, -0.2]);

  it("uses distance 4.1 and 0.50 rad elevation", () => {
    expect(DEFAULT_VIEW.distance).toBe(4.1);
    expect(DEFAULT_VIEW.elevation).toBe(0.5);
  });

  it("fits the whole machine in frame with the roll top clear of the HUD bar", () => {
    const ys = machinePoints.map((p) => ndc(...p).y);
    const xs = machinePoints.map((p) => ndc(...p).x);
    expect(Math.max(...ys)).toBeLessThanOrEqual(0.9);
    expect(Math.min(...ys)).toBeGreaterThan(-1);
    expect(Math.max(...xs)).toBeLessThan(1);
    expect(Math.min(...xs)).toBeGreaterThan(-1);
  });

  it("fills a large share of the viewport height", () => {
    const ys = machinePoints.map((p) => ndc(...p).y);
    const heightFraction = (Math.max(...ys) - Math.min(...ys)) / 2;
    expect(heightFraction).toBeGreaterThanOrEqual(0.6);
  });

  it("shows desk below the paper slot so the sheet has somewhere to land", () => {
    const slot = ndc(0, FEED.y, FEED.clipZ);
    const deskAhead = ndc(0, FEED.y, FEED.clipZ + 1.0);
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
