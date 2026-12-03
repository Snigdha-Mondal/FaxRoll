import * as THREE from "three";
import { PAPER_H, PAPER_W, easeInOut, lerp, liftAboveDesk, paperFocusArc } from "@/lib/paperPose";

/**
 * Sheet pose while it travels between its resting place on the desk and the
 * click-to-read position in front of the camera. One function drives both
 * directions (focus and return) so the path is identical either way, and the
 * unit tests sweep this same code against the machine geometry.
 *
 * `progress` is the raw 0..1 read progress (0 = on the desk, 1 = reading).
 */
export function applyFocusPose(
  sheet: THREE.Object3D,
  rest: { position: THREE.Vector3; quaternion: THREE.Quaternion },
  read: { position: THREE.Vector3; quaternion: THREE.Quaternion; scale: number },
  progress: number,
  options: { arc?: boolean } = {}
): void {
  const t = easeInOut(progress);
  sheet.position.lerpVectors(rest.position, read.position, t);

  // Lift up and forward so the sheet passes over the front panel and its keys.
  if (options.arc !== false) {
    const arc = paperFocusArc(t);
    sheet.position.y += arc.y;
    sheet.position.z += arc.z;
  }

  sheet.quaternion.slerpQuaternions(rest.quaternion, read.quaternion, t);
  sheet.scale.setScalar(lerp(1, read.scale, t));

  // Never let any edge dip below the desk during the move.
  const s = sheet.scale.x;
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(sheet.quaternion);
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(sheet.quaternion);
  const halfY = s * ((PAPER_H / 2) * Math.abs(up.y) + (PAPER_W / 2) * Math.abs(right.y));
  sheet.position.y = liftAboveDesk(sheet.position.y, halfY);
}

export interface FocusRenderState {
  depthTest: boolean;
  renderOrder: number;
}

/**
 * While the sheet is away from the desk it is a reading overlay: it is drawn on
 * top of the scene, so no machine geometry (front panel, keys, deck, handset) can
 * cut through it whatever angle the camera was orbited to before focusing. On the
 * desk it depth-tests normally and the machine hides the part inside the slot.
 */
export function focusRenderState(progress: number): FocusRenderState {
  return progress > 0
    ? { depthTest: false, renderOrder: 10 }
    : { depthTest: true, renderOrder: 0 };
}