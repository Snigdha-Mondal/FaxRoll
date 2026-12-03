/**
 * Pure maths for the 3D fax paper: feed pose, lead-edge curl, read-mode scale,
 * and the default camera. Kept free of Three.js imports so it can be unit-tested.
 *
 * World frame: desk top is y = 0, +z points toward the camera, the machine front
 * face (and paper exit slot) sits at z = FEED.clipZ.
 *
 * The paper plane is rotated rotation.x = -PI/2, so its local +Y (top of sheet,
 * header text) points to world -z and its local -Y (bottom of sheet, diagram)
 * points to world +z. The diagram therefore leaves the slot first.
 */

export const PAPER_W = 1.4;
export const PAPER_H = 1.98; // A4 ratio against PAPER_W

/** Paper feed from the bottom slot onto the desk. */
export const FEED = {
  /** Paper centre z while still inside the machine (front edge just past the slot). */
  startZ: 0.1,
  /** Paper centre z once resting on the desk. */
  endZ: 2.35,
  /** Paper height above the desk surface (y = 0). Always > 0. */
  y: 0.045,
  /** In-plane skew (rotation.z with rotation.x = -PI/2) reached as the sheet settles. */
  restTiltZ: -0.08,
  /** Machine front face. Paper geometry with z below this is clipped (hidden inside the body). */
  clipZ: 1.0,
  /** Roughly matches the 10 line ticks x 220 ms played by app/page.tsx. */
  seconds: 2.4,
} as const;

/** Click-to-straighten reading mode. */
export const READ = {
  /** Distance in front of the camera. */
  distance: 2.4,
  /** Fraction of viewport height the sheet fills. */
  heightFill: 0.85,
  /** Fraction of viewport width the sheet may fill (narrow / portrait windows). */
  widthFill: 0.92,
  /** The sheet's lowest point never goes below this height (same as FEED.y). */
  minBottomY: 0.045,
  seconds: 0.45,
} as const;

/**
 * Default camera: distance and elevation (radians above the horizontal) around
 * a look-at point. Chosen so the machine fills about three quarters of a 16:9
 * viewport (about 76% of the height), the panel faces the camera
 * squarely (about 0.89) so the on-panel controls stay legible, and the top deck
 * (roll, grille, handset) is visible, as in the reference photo. The resting
 * sheet is then only partly in frame (its header end); click-to-read shows all
 * of it. See ADR-003 for the trade-off against showing the whole sheet.
 */
export const DEFAULT_VIEW = {
  distance: 3.3,
  elevation: 0.7,
  target: [0, 1.35, 1.0] as [number, number, number],
} as const;

export function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeInOut(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : -1 + (4 - 2 * x) * x;
}

export interface PaperFocusArc {
  y: number;
  z: number;
}

/**
 * Symmetric clearance arc used while the sheet focuses and returns. Endpoints
 * remain unchanged while the midpoint lifts above and moves forward of the panel.
 */
export function paperFocusArc(focusLerp: number): PaperFocusArc {
  const arc = Math.sin(clamp(focusLerp, 0, 1) * Math.PI);
  return { y: arc * 1.15, z: arc * 0.65 };
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface FeedPose {
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotZ: number;
}

/** Resting-pose transform for a feed progress between 0 (in slot) and 1 (on desk). */
export function feedPose(progress: number): FeedPose {
  const p = clamp(progress, 0, 1);
  return {
    x: 0,
    y: FEED.y,
    z: lerp(FEED.startZ, FEED.endZ, easeInOut(p)),
    rotX: -Math.PI / 2,
    rotZ: FEED.restTiltZ * smoothstep(0.65, 1, p),
  };
}

/**
 * Upward lift (world +y) of a vertex near the sheet's leading edge, so the paper
 * leaves the slot with a gentle curl that relaxes flat. `tFromFront` is 0 at the
 * leading (diagram) edge and 1 at the trailing (header) edge. Never negative, so
 * the sheet cannot dip below the desk.
 */
export function leadCurl(tFromFront: number, progress: number): number {
  const amplitude = 0.07 * (1 - easeInOut(progress));
  const lead = clamp((0.4 - tFromFront) / 0.4, 0, 1);
  return amplitude * lead * lead;
}

/** Uniform scale so the sheet fills `READ.heightFill` of the viewport height at `READ.distance`. */
export function readScale(fovDeg: number, aspect: number): number {
  const visibleH = 2 * READ.distance * Math.tan((fovDeg * Math.PI) / 360);
  const byHeight = (READ.heightFill * visibleH) / PAPER_H;
  const byWidth = (READ.widthFill * visibleH * aspect) / PAPER_W;
  return Math.min(byHeight, byWidth);
}

/**
 * Raises `centerY` just enough that the sheet's lowest point stays at or above
 * `minY`. `halfExtentY` is half the sheet's vertical extent in world space
 * (its scaled half-height and half-width projected onto the y axis).
 */
export function liftAboveDesk(
  centerY: number,
  halfExtentY: number,
  minY: number = READ.minBottomY
): number {
  const bottomY = centerY - halfExtentY;
  return bottomY < minY ? centerY + (minY - bottomY) : centerY;
}

/** Camera position for a view (orbit around `target`, looking toward -z). */
export function viewPosition(view: {
  distance: number;
  elevation: number;
  target: readonly [number, number, number];
}): [number, number, number] {
  const [tx, ty, tz] = view.target;
  return [
    tx,
    ty + view.distance * Math.sin(view.elevation),
    tz + view.distance * Math.cos(view.elevation),
  ];
}
