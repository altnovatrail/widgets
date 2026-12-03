// The sheet in perspective, worked out apart from the document: the eye that looks at it from one
// of two places, on the table or from above, or turned off them by a drag, and its move between
// them; how it frames the canvas;
// where a point of the sheet's space falls on the canvas and where a point of the canvas falls
// back on the sheet; the flap turning about its line; and the line a drag across the sheet folds
// along. On the table the numbers are the prototype's, which the tests hold. The space has the
// sheet's centre at its origin, x to the right, y to the far edge, z up, a cell one unit; the
// canvas's pixels are whatever the caller gives — device pixels for drawing, CSS pixels for the
// parts' boxes —, since the projection scales with them.
import type { Edge, GridLine } from "./geometry.js";
import type { Side } from "./gesture.js";

/** A point or a direction in the sheet's space. */
export type Vec3 = readonly [number, number, number];

/** A point on the canvas, in its pixels from the top left corner. */
export type Vec2 = readonly [number, number];

export function dot(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function mul(a: Vec3, k: number): Vec3 {
  return [a[0] * k, a[1] * k, a[2] * k];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

/** The direction of a vector, a zero vector left as it is. */
export function norm(a: Vec3): Vec3 {
  const length = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}

type Matrix = readonly [Vec3, Vec3, Vec3];

// The rotation by an angle about a unit axis, as rows.
function rotation(axis: Vec3, angle: number): Matrix {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  const [x, y, z] = axis;
  return [
    [c + x * x * k, x * y * k - z * s, x * z * k + y * s],
    [y * x * k + z * s, c + y * y * k, y * z * k - x * s],
    [z * x * k - y * s, z * y * k + x * s, c + z * z * k],
  ];
}

function apply(m: Matrix, v: Vec3): Vec3 {
  return [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
}

export function clamp(v: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, v));
}

/**
 * Where the eye stands: its azimuth, 0 from the south, the side of the last row, growing toward the
 * east, and its elevation above the table, both in radians; its distance from the sheet's centre is
 * reach cells to each cell of the sheet's longer side, and base more. lift is the height over the
 * sheet the whole view keeps room for, a flap's as it turns, as a share of the longer side.
 */
export interface Preset {
  readonly azimuth: number;
  readonly elevation: number;
  readonly reach: number;
  readonly base: number;
  readonly lift: number;
}

/**
 * The two places the eye takes, which the learner switches between: on the table, the prototype's
 * view, a little west of south and high over it, with the prototype's room for a flap's lift;
 * from above, straight down on the same sheet in the same perspective, so that a flap lifts toward
 * the eye, with less room for the lift — the least in which a fold of a sheet's smaller part, on
 * any sheet up to 26 by 26, stays on the canvas —, so that a large sheet's cells come out larger.
 */
export const PRESETS: { readonly table: Preset; readonly above: Preset } = {
  table: { azimuth: -0.2, elevation: 1.05, reach: 1.7, base: 5, lift: 0.45 },
  above: { azimuth: 0, elevation: Math.PI / 2, reach: 1.7, base: 5, lift: 0.3 },
};

/**
 * How a drag begun off the sheet turns the eye, as the prototype's does: its azimuth by so many
 * radians a CSS pixel across, against the drag, so that the sheet turns with the finger; its
 * elevation by so many a pixel down; the elevation kept between low and high.
 */
export const ORBIT = { azimuth: 0.008, elevation: 0.006, low: 0.35, high: 1.45 } as const;

/**
 * The eye turned off its two places, at an azimuth, taken round the circle, and an elevation: its
 * reach, base and room for a lift go from the table's to the place above's as the elevation goes
 * from the one's to the other's, so that the eye turned up from the table frames as the place
 * above does once it gets there, and either place's angles give that place.
 */
export function turned(azimuth: number, elevation: number): Preset {
  const { table, above } = PRESETS;
  const t = clamp((elevation - table.elevation) / (above.elevation - table.elevation), 0, 1);
  const at = (a: number, b: number) => a + (b - a) * t;
  let az = azimuth % (2 * Math.PI);
  if (az > Math.PI) az -= 2 * Math.PI;
  if (az <= -Math.PI) az += 2 * Math.PI;
  return {
    azimuth: az,
    elevation,
    reach: at(table.reach, above.reach),
    base: at(table.base, above.base),
    lift: at(table.lift, above.lift),
  };
}

/**
 * The eye turned by a drag of dx and dy CSS pixels from where it stands. The elevation keeps
 * within the drag's limits, but an eye that stands beyond one — straight above, or turned lower by
 * the tutor — is never pushed further out, only brought back in.
 */
export function orbit(from: Preset, dx: number, dy: number): Preset {
  const low = Math.min(ORBIT.low, from.elevation);
  const high = Math.max(ORBIT.high, from.elevation);
  return turned(
    from.azimuth - dx * ORBIT.azimuth,
    clamp(from.elevation + dy * ORBIT.elevation, low, high),
  );
}

/** How long the eye takes to go from one place to the other, in milliseconds. */
export const MOVE = 500;

// Slow at both ends.
function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - ((2 - 2 * t) * (2 - 2 * t) * (2 - 2 * t)) / 2;
}

/**
 * Where the eye is at a time since it began to go from one place to another, eased at both ends,
 * the azimuth the short way round; the place it goes to once the move is over.
 */
export function presetAt(from: Preset, to: Preset, elapsed: number): Preset {
  if (!(elapsed < MOVE)) return to;
  const t = ease(Math.max(0, elapsed) / MOVE);
  let turn = to.azimuth - from.azimuth;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  const at = (a: number, b: number) => a + (b - a) * t;
  return {
    azimuth: from.azimuth + turn * t,
    elevation: at(from.elevation, to.elevation),
    reach: at(from.reach, to.reach),
    base: at(from.base, to.base),
    lift: at(from.lift, to.lift),
  };
}

/** The eye and its axes: looking forward, the canvas's right and up; and its place's room for a lift. */
export interface Eye {
  readonly eye: Vec3;
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly lift: number;
}

/**
 * The eye over a sheet from a place, looking at a point just above the sheet's centre. The
 * canvas's right is level, square to the azimuth, so that the eye straight above the sheet has a
 * right and an up as well as the eye beside it.
 */
export function eyeOf(rows: number, cols: number, preset: Preset): Eye {
  const target: Vec3 = [0, 0, 0.2];
  const d = Math.max(cols, rows) * preset.reach + preset.base;
  const { azimuth: az, elevation: el } = preset;
  const eye: Vec3 = [
    target[0] + d * Math.sin(az) * Math.cos(el),
    target[1] - d * Math.cos(az) * Math.cos(el),
    target[2] + d * Math.sin(el),
  ];
  const forward = norm(sub(target, eye));
  const right: Vec3 = [Math.cos(az), Math.sin(az), 0];
  return { eye, forward, right, up: cross(right, forward), lift: preset.lift };
}

/** A box of the sheet's space, by its least and greatest x, y and z. */
export interface Box {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
  readonly z: readonly [number, number];
}

/**
 * What the whole view frames: the sheet with a margin of 0.9 of a cell for its names and its tabs,
 * and the height a flap reaches as it turns, lift of the longer side — the prototype's 0.45 where
 * not given.
 */
export function sheetBox(rows: number, cols: number, lift: number = PRESETS.table.lift): Box {
  const hw = cols / 2;
  const hh = rows / 2;
  return {
    x: [-hw - 0.9, hw + 0.9],
    y: [-hh - 0.9, hh + 0.9],
    z: [0, Math.max(cols, rows) * lift],
  };
}

/** The scale of the view, pixels to a unit at the eye's unit distance, and the centre it frames. */
export interface Fit {
  readonly f: number;
  readonly cx: number;
  readonly cy: number;
}

/** The fit that shows the box whole in a canvas of the size, at 94% of its width or 92% of its height. */
export function fitOf(eye: Eye, box: Box, width: number, height: number): Fit {
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const x of box.x) {
    for (const y of box.y) {
      for (const z of box.z) {
        const q = sub([x, y, z], eye.eye);
        const px = dot(q, eye.right) / dot(q, eye.forward);
        const py = dot(q, eye.up) / dot(q, eye.forward);
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
      }
    }
  }
  return {
    f: Math.min((width * 0.94) / (x1 - x0), (height * 0.92) / (y1 - y0)),
    cx: (x0 + x1) / 2,
    cy: (y0 + y1) / 2,
  };
}

/**
 * The fit one frame on toward the one wanted: the first frame takes it at once, each later one
 * goes 15% of the way, so that a resize or a new framing glides.
 */
export function easeFit(from: Fit | undefined, to: Fit): Fit {
  if (from === undefined) return to;
  return {
    f: from.f + (to.f - from.f) * 0.15,
    cx: from.cx + (to.cx - from.cx) * 0.15,
    cy: from.cy + (to.cy - from.cy) * 0.15,
  };
}

/** A rectangle of the sheet's plane, by its least and greatest x and y. */
export interface Area {
  readonly x: readonly [number, number];
  readonly y: readonly [number, number];
}

/** A cell's square on the sheet's plane, by its index. */
export function cellArea(rows: number, cols: number, index: number): Area {
  const [x, y] = centre(rows, cols, index);
  return { x: [x - 0.5, x + 0.5], y: [y - 0.5, y + 0.5] };
}

/**
 * The fit that frames the areas: their union with a margin of half a cell, at least three cells
 * each way, on the table; the whole view where there are none, where they cover the sheet, or
 * where the whole shows them closer.
 */
export function framing(
  eye: Eye,
  rows: number,
  cols: number,
  areas: readonly Area[],
  width: number,
  height: number,
): Fit {
  const whole = fitOf(eye, sheetBox(rows, cols, eye.lift), width, height);
  if (areas.length === 0) return whole;
  const span = (low: number, high: number): [number, number] => {
    const middle = (low + high) / 2;
    const half = Math.max((high - low) / 2 + 0.5, 1.5);
    return [middle - half, middle + half];
  };
  const box: Box = {
    x: span(Math.min(...areas.map((a) => a.x[0])), Math.max(...areas.map((a) => a.x[1]))),
    y: span(Math.min(...areas.map((a) => a.y[0])), Math.max(...areas.map((a) => a.y[1]))),
    z: [0, 0],
  };
  const covers = (span: readonly [number, number], half: number) =>
    span[0] <= -half && span[1] >= half;
  if (covers(box.x, cols / 2) && covers(box.y, rows / 2)) return whole;
  const parts = fitOf(eye, box, width, height);
  return parts.f > whole.f ? parts : whole;
}

/** The eye with the fit laid in a canvas of the size: what projects. */
export interface Camera extends Eye {
  readonly f: number;
  readonly ox: number;
  readonly oy: number;
}

export function cameraOf(eye: Eye, fit: Fit, width: number, height: number): Camera {
  return { ...eye, f: fit.f, ox: width / 2 - fit.f * fit.cx, oy: height / 2 + fit.f * fit.cy };
}

/** Where a point of the sheet's space falls on the canvas. */
export function project(camera: Camera, p: Vec3): Vec2 {
  const q = sub(p, camera.eye);
  const z = dot(q, camera.forward);
  return [
    camera.ox + (camera.f * dot(q, camera.right)) / z,
    camera.oy - (camera.f * dot(q, camera.up)) / z,
  ];
}

/**
 * Where the ray from the eye through a point of the canvas meets the table's plane, z = 0: what a
 * pointer there touches. Undefined where the ray goes up and never meets it.
 */
export function rayPaper(camera: Camera, at: Vec2): Vec3 | undefined {
  const dir = add(
    camera.forward,
    add(
      mul(camera.right, (at[0] - camera.ox) / camera.f),
      mul(camera.up, (camera.oy - at[1]) / camera.f),
    ),
  );
  if (dir[2] >= 0) return undefined;
  return add(camera.eye, mul(dir, -camera.eye[2] / dir[2]));
}

/** A cell's centre on the sheet's plane, by its index: row A at the far edge, column 1 on the left. */
export function centre(rows: number, cols: number, index: number): Vec3 {
  const row = Math.floor(index / cols);
  const col = index % cols;
  return [col - (cols - 1) / 2, (rows - 1) / 2 - row, 0];
}

/** The cell a point of the plane lies in, by its index; undefined off the sheet or with no point. */
export function cellAt(rows: number, cols: number, w: Vec3 | undefined): number | undefined {
  if (w === undefined) return undefined;
  const col = Math.floor(w[0] + cols / 2);
  const row = Math.floor(rows / 2 - w[1]);
  return col >= 0 && col < cols && row >= 0 && row < rows ? row * cols + col : undefined;
}

/** A cell's square, its corners counter-clockwise from the near left one, shrunk by k on each side. */
export function inset(rows: number, cols: number, index: number, k: number): Vec3[] {
  const [x, y] = centre(rows, cols, index);
  const h = 0.5 - k;
  return [
    [x - h, y - h, 0],
    [x + h, y - h, 0],
    [x + h, y + h, 0],
    [x - h, y + h, 0],
  ];
}

/**
 * The least side of a cell on a canvas of the size, the whole sheet framed from a preset: in the
 * canvas's pixels, the far row's on the table.
 */
export function leastSide(
  rows: number,
  cols: number,
  preset: Preset,
  width: number,
  height: number,
): number {
  const eye = eyeOf(rows, cols, preset);
  const camera = cameraOf(eye, framing(eye, rows, cols, [], width, height), width, height);
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < rows * cols; i++) {
    const corners = inset(rows, cols, i, 0).map((p) => project(camera, p));
    corners.forEach((p, k) => {
      const q = corners[(k + 1) % corners.length] as Vec2;
      least = Math.min(least, Math.hypot(q[0] - p[0], q[1] - p[1]));
    });
  }
  return least;
}

/** Where a line lies on the plane: x for a vertical line, y for a horizontal one. */
export function linePos(rows: number, cols: number, line: GridLine): number {
  return line.vertical ? line.k - cols / 2 : rows / 2 - line.k;
}

/** How far beyond the paper's edge a tab's centre stands, in cells, the prototype's. */
const TAB_AWAY = 0.45;

/**
 * The centre of a line's tab: beyond the paper's far edge for a vertical line, beyond its right
 * one for a horizontal, so that folded paper keeps the tabs at its own edge; the paper's edge is
 * the sheet's where none is given.
 */
export function tabPoint(rows: number, cols: number, line: GridLine, edge?: Edge): Vec3 {
  const p = linePos(rows, cols, line);
  const far = rows / 2 - (edge?.top ?? 0);
  const right = (edge?.right ?? cols) - cols / 2;
  return line.vertical ? [p, far + TAB_AWAY, 0] : [right + TAB_AWAY, p, 0];
}

/**
 * The radius of a tab, how near its centre a pointer takes it, and the gap kept between its disc
 * and the paper's edge or the next disc, in CSS pixels. A point within the reach is the tab's only
 * where it falls on no cell of the sheet, so that the cells round a tab stay the cells'.
 */
export const TAB = { radius: 11, reach: 16, gap: 2 } as const;

/** A line's tab as the camera lays it: its centre in the sheet's space, and whether it is drawn. */
export interface TabSpot {
  readonly line: GridLine;
  readonly at: Vec3;
  readonly shown: boolean;
}

// How far a point of the canvas lies from the line through a and b, in its pixels.
function apart(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return Math.abs(dx * (p[1] - a[1]) - dy * (p[0] - a[0])) / (Math.hypot(dx, dy) || 1);
}

/**
 * Which tabs of one edge are drawn, their centres on the canvas given in the lines' order: every
 * one where neighbours lie need apart or more; where they would crowd, every so many, the least
 * step that keeps them need apart, counted out both ways from the edge's middle line — of two
 * middle ones, the first —, so that the tabs lie evenly about the middle, where the course folds.
 */
export function tabsShown(centres: readonly Vec2[], need: number): boolean[] {
  let least = Number.POSITIVE_INFINITY;
  for (let i = 1; i < centres.length; i++) {
    const [a, b] = [centres[i - 1] as Vec2, centres[i] as Vec2];
    least = Math.min(least, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const step = least >= need ? 1 : least > 0 ? Math.ceil(need / least) : centres.length;
  const middle = Math.floor((centres.length - 1) / 2);
  return centres.map((_, i) => Math.abs(i - middle) % step === 0);
}

/**
 * Each line's tab as the camera lays it: beyond the paper's edge by tabPoint's distance, or farther
 * where that leaves its disc nearer the edge than the gap, as on a large sheet's small cells; and
 * drawn by tabsShown, the tabs of the vertical lines and of the horizontal ones each along their
 * own edge, or where kept names the line — one lit or marked, whose tab shows however it crowds.
 * dpr is the camera's pixels to a CSS pixel.
 */
export function tabSpots(
  camera: Camera,
  rows: number,
  cols: number,
  lines: readonly GridLine[],
  dpr: number,
  edge?: Edge,
  kept: ReadonlySet<string> = new Set(),
): TabSpot[] {
  const clear = (TAB.radius + TAB.gap) * dpr;
  const placed = lines.map((line) => {
    const base = tabPoint(rows, cols, line, edge);
    const out: Vec3 = line.vertical ? [0, 1, 0] : [1, 0, 0];
    const along: Vec3 = line.vertical ? [1, 0, 0] : [0, 1, 0];
    // The point of the edge the tab stands beyond, and the edge's line on the canvas through it.
    const foot = add(base, mul(out, -TAB_AWAY));
    const a = project(camera, foot);
    const b = project(camera, add(foot, along));
    let away = TAB_AWAY;
    // The perspective shrinks a step outward a little, so the distance is set again from where the
    // first guess lays it.
    for (let n = 0; n < 6; n++) {
      const d = apart(project(camera, add(foot, mul(out, away))), a, b);
      if (!(d > 0) || d >= clear - 1e-9) break;
      away *= clear / d;
    }
    return { line, at: add(foot, mul(out, away)) };
  });
  const shown = new Map<GridLine, boolean>();
  for (const vertical of [true, false]) {
    const edgeOf = placed.filter((s) => s.line.vertical === vertical);
    const drawn = tabsShown(
      edgeOf.map((s) => project(camera, s.at)),
      (2 * TAB.radius + TAB.gap) * dpr,
    );
    edgeOf.forEach((s, i) => {
      shown.set(s.line, (drawn[i] as boolean) || kept.has(s.line.name));
    });
  }
  return placed.map((s) => ({ ...s, shown: shown.get(s.line) as boolean }));
}

/**
 * The line whose drawn tab a point of the canvas touches, the nearest where two reach it;
 * undefined where none. dpr is the canvas's pixels to a CSS pixel; edge the paper's, as tabPoint
 * takes it; kept the lines whose tabs show however they crowd, as tabSpots takes them.
 */
export function tabAt(
  camera: Camera,
  rows: number,
  cols: number,
  lines: readonly GridLine[],
  at: Vec2,
  dpr: number,
  edge?: Edge,
  kept?: ReadonlySet<string>,
): GridLine | undefined {
  const onCell = cellAt(rows, cols, rayPaper(camera, at)) !== undefined;
  let nearest: GridLine | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const spot of tabSpots(camera, rows, cols, lines, dpr, edge, kept)) {
    if (!spot.shown) continue;
    const t = project(camera, spot.at);
    const d = Math.hypot(at[0] - t[0], at[1] - t[1]);
    if (d < least && (d < TAB.radius * dpr || (d < TAB.reach * dpr && !onCell))) {
      least = d;
      nearest = spot.line;
    }
  }
  return nearest;
}

/**
 * The cell a cell lands on when the sheet is folded along a line, by its index; undefined where it
 * lands off the sheet.
 */
export function mirrorCell(
  rows: number,
  cols: number,
  line: GridLine,
  index: number,
): number | undefined {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const r = line.vertical ? row : 2 * line.k - 1 - row;
  const c = line.vertical ? 2 * line.k - 1 - col : col;
  return r >= 0 && r < rows && c >= 0 && c < cols ? r * cols + c : undefined;
}

/** The cells on a side of a line, holes left out: "a", left or top; "b", right or bottom. */
export function sideCells(
  rows: number,
  cols: number,
  holes: ReadonlySet<number>,
  line: GridLine,
  side: Side,
): number[] {
  const cells: number[] = [];
  for (let i = 0; i < rows * cols; i++) {
    const at = line.vertical ? i % cols : Math.floor(i / cols);
    if (at < line.k === (side === "a") && !holes.has(i)) cells.push(i);
  }
  return cells;
}

/** How far over its line the flap is lifted above the sheet, so that it never fights it for depth. */
const LIFT = 0.004;

/**
 * Where the flap on a side of a line, turned by phi — 0 flat, π down on the other side —, carries
 * a point of the sheet's space.
 */
export function flapTransform(
  rows: number,
  cols: number,
  line: GridLine,
  side: Side,
  phi: number,
): (v: Vec3) => Vec3 {
  const p = linePos(rows, cols, line);
  const axis: Vec3 = line.vertical ? [0, 1, 0] : [1, 0, 0];
  const pivot: Vec3 = line.vertical ? [p, 0, 0] : [0, p, 0];
  const q = rotation(axis, (side === "a" ? 1 : -1) * phi);
  return (v) => add(add(pivot, apply(q, sub(v, pivot))), [0, 0, LIFT]);
}

/** A fold a drag across the plane chooses: its line, the side laid over and how far, 1 at the line's mirror. */
export interface Chosen {
  readonly line: GridLine;
  readonly side: Side;
  /** Not clamped: past 1 the drag has gone beyond where the flap lies flat on the other side. */
  readonly progress: number;
}

/**
 * The fold a drag from one point of the plane to another chooses: across the vertical lines where
 * it goes more across than along, the line of those it crosses the way it goes nearest the drag's
 * middle, the side it starts on laid over. A line under the start, within 0.08 of a cell, is
 * none; undefined where no line is left.
 */
export function chooseLine(
  rows: number,
  cols: number,
  lines: readonly GridLine[],
  from: Vec3,
  to: Vec3,
): Chosen | undefined {
  const d = sub(to, from);
  const vertical = Math.abs(d[0]) >= Math.abs(d[1]);
  const dc = vertical ? d[0] : d[1];
  const pc = vertical ? from[0] : from[1];
  const middle = pc + dc / 2;
  let best: GridLine | undefined;
  let bd = 1e9;
  for (const line of lines) {
    if (line.vertical !== vertical) continue;
    const p = linePos(rows, cols, line);
    if (Math.abs(p - pc) < 0.08 || Math.sign(p - pc) !== Math.sign(dc)) continue;
    if (Math.abs(p - middle) < bd) {
      bd = Math.abs(p - middle);
      best = line;
    }
  }
  if (best === undefined) return undefined;
  const p = linePos(rows, cols, best);
  const side: Side = vertical ? (pc < p ? "a" : "b") : pc > p ? "a" : "b";
  return { line: best, side, progress: (dc * Math.sign(p - pc)) / (2 * Math.abs(p - pc)) };
}

/** How far a drag goes on the plane, in cells along either axis, before it lifts a flap. */
export const DRAG_START = 0.22;

/** How far a pointer goes on the canvas, in CSS pixels, and still taps: a finger's drift. */
export const TAP_SLOP = 8;

/** Whether a drag on the plane has gone far enough to lift a flap. */
export function dragStarted(from: Vec3, to: Vec3): boolean {
  return Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1])) >= DRAG_START;
}
