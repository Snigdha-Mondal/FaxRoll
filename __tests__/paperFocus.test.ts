import { describe, it, expect } from "vitest";
import * as THREE from "three";
import { applyFocusPose, focusRenderState } from "@/lib/paperFocus";
import { MACHINE, PROFILE } from "@/lib/faxMachineModel";
import {
  DEFAULT_VIEW,
  PAPER_H,
  PAPER_W,
  READ,
  feedPose,
  readScale,
} from "@/lib/paperPose";

/** Side profile of the machine housing in (z, y); the body spans |x| < halfWidth. */
const PROFILE_POLY: [number, number][] = [
  [MACHINE.backZ, 0],
  [MACHINE.frontZ, 0],
  [MACHINE.frontZ, MACHINE.bandTop],
  [MACHINE.frontZ + MACHINE.lipOverhang, MACHINE.bandTop],
  [MACHINE.frontZ + MACHINE.lipOverhang, MACHINE.lipTop],
  [MACHINE.frontZ, MACHINE.lipTop],
  [PROFILE.panelEnd.z, PROFILE.panelEnd.y],
  [PROFILE.stepEnd.z, PROFILE.stepEnd.y],
  [MACHINE.backZ, MACHINE.deckY],
];

function insideProfile(z: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = PROFILE_POLY.length - 1; i < PROFILE_POLY.length; j = i++) {
    const [zi, yi] = PROFILE_POLY[i];
    const [zj, yj] = PROFILE_POLY[j];
    if (yi > y !== yj > y && z < ((zj - zi) * (y - yi)) / (yj - yi) + zi) inside = !inside;
  }
  return inside;
}

function cameraAt(azimuthDeg: number, distance: number, elevation: number) {
  const [tx, ty, tz] = DEFAULT_VIEW.target;
  const a = (azimuthDeg * Math.PI) / 180;
  const cam = new THREE.PerspectiveCamera(45, 16 / 9, 0.01, 60);
  cam.position.set(
    tx + Math.sin(a) * distance * Math.cos(elevation),
    ty + distance * Math.sin(elevation),
    tz + Math.cos(a) * distance * Math.cos(elevation)
  );
  cam.lookAt(tx, ty, tz);
  cam.updateMatrixWorld(true);
  return cam;
}

function poses(cam: THREE.PerspectiveCamera) {
  const rp = feedPose(1);
  const rest = {
    position: new THREE.Vector3(rp.x, rp.y, rp.z),
    quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(rp.rotX, 0, rp.rotZ, "XYZ")),
  };
  const fwd = new THREE.Vector3();
  cam.getWorldDirection(fwd);
  const read = {
    position: cam.position.clone().addScaledVector(fwd, READ.distance),
    quaternion: cam.quaternion.clone(),
    scale: readScale(cam.fov, cam.aspect),
  };
  return { rest, read };
}

/** Number of sampled path frames in which any part of the sheet is inside the housing. */
function framesInsideMachine(cam: THREE.PerspectiveCamera, arc: boolean, direction: "focus" | "return") {
  const { rest, read } = poses(cam);
  const sheet = new THREE.Object3D();
  let frames = 0;
  for (let i = 0; i <= 60; i++) {
    const p = direction === "focus" ? i / 60 : 1 - i / 60;
    applyFocusPose(sheet, rest, read, p, { arc });
    sheet.updateMatrixWorld(true);
    let hit = false;
    for (let u = -1; u <= 1 && !hit; u += 0.1) {
      for (let v = -1; v <= 1 && !hit; v += 0.05) {
        const w = new THREE.Vector3((u * PAPER_W) / 2, (v * PAPER_H) / 2, 0).applyMatrix4(sheet.matrixWorld);
        if (Math.abs(w.x) < MACHINE.halfWidth && insideProfile(w.z, w.y)) hit = true;
      }
    }
    if (hit) frames++;
  }
  return frames;
}

describe("sheet focus / return path", () => {
  const views: [string, number, number, number][] = [
    ["default view", 0, DEFAULT_VIEW.distance, DEFAULT_VIEW.elevation],
    ["orbited 40 deg", 40, 3.3, 0.7],
    ["orbited 90 deg (side on)", 90, 3.3, 0.7],
    ["zoomed out", 0, 7, 0.5],
  ];

  for (const [name, az, dist, elev] of views) {
    it(`never enters the machine body, in either direction (${name})`, () => {
      const cam = cameraAt(az, dist, elev);
      expect(framesInsideMachine(cam, true, "focus")).toBe(0);
      expect(framesInsideMachine(cam, true, "return")).toBe(0);
    });
  }

  it("the clearance arc is what keeps it clear from the side (the test can fail)", () => {
    const cam = cameraAt(90, 3.3, 0.7);
    expect(framesInsideMachine(cam, false, "focus")).toBeGreaterThan(0);
    expect(framesInsideMachine(cam, true, "focus")).toBe(0);
  });

  it("the pose depends only on progress, so going and returning cannot take different paths", () => {
    const cam = cameraAt(0, DEFAULT_VIEW.distance, DEFAULT_VIEW.elevation);
    const { rest, read } = poses(cam);
    const sheet = new THREE.Object3D();
    for (const p of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      applyFocusPose(sheet, rest, read, p);
      const first = { pos: sheet.position.clone(), quat: sheet.quaternion.clone(), s: sheet.scale.x };
      // travel somewhere else in between (as a focus then a return would), then come back to p
      applyFocusPose(sheet, rest, read, 1);
      applyFocusPose(sheet, rest, read, 0);
      applyFocusPose(sheet, rest, read, p);
      expect(sheet.position.distanceTo(first.pos)).toBeLessThan(1e-9);
      expect(sheet.quaternion.angleTo(first.quat)).toBeLessThan(1e-6) // acos amplifies ~1e-16 rounding to ~1e-8;
      expect(sheet.scale.x).toBeCloseTo(first.s, 9);
    }
  });

  it("starts exactly at rest and ends exactly at the reading pose", () => {
    const cam = cameraAt(0, DEFAULT_VIEW.distance, DEFAULT_VIEW.elevation);
    const { rest, read } = poses(cam);
    const sheet = new THREE.Object3D();
    applyFocusPose(sheet, rest, read, 0);
    expect(sheet.position.distanceTo(rest.position)).toBeLessThan(1e-9);
    expect(sheet.scale.x).toBeCloseTo(1, 9);
    applyFocusPose(sheet, rest, read, 1);
    expect(sheet.position.distanceTo(read.position)).toBeLessThan(1e-9);
    expect(sheet.scale.x).toBeCloseTo(read.scale, 9);
  });

  it("lifts clear of the keys mid-flight by the requested arc", () => {
    const cam = cameraAt(0, DEFAULT_VIEW.distance, DEFAULT_VIEW.elevation);
    const { rest, read } = poses(cam);
    const withArc = new THREE.Object3D();
    const withoutArc = new THREE.Object3D();
    applyFocusPose(withArc, rest, read, 0.5);
    applyFocusPose(withoutArc, rest, read, 0.5, { arc: false });
    expect(withArc.position.y - withoutArc.position.y).toBeGreaterThan(1.1);
    expect(withArc.position.z - withoutArc.position.z).toBeCloseTo(0.65, 2);
  });
});

describe("focus render state", () => {
  it("depth-tests normally on the desk and draws on top whenever the sheet is away", () => {
    expect(focusRenderState(0)).toEqual({ depthTest: true, renderOrder: 0 });
    expect(focusRenderState(0.01)).toEqual({ depthTest: false, renderOrder: 10 });
    expect(focusRenderState(1)).toEqual({ depthTest: false, renderOrder: 10 });
  });
});
