// Where the line lies on the widget's stage, in CSS pixels: each place's point and the side its
// post stands out to, by the line's shape — a row, upright, a round ring or a ring with corners —
// and the stage's width; which places carry their number; the target each place takes a touch in;
// the path along the line from one place to another; a jumper's hop; and the camera's framing of
// parts, with its scale between the stage and the screen. Nothing here names the DOM.
import type { Line } from "../../kinds/line/line.js";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A place where it lies: its number, its point, and the unit vector its post stands out along. */
export interface Spot {
  readonly number: number;
  readonly at: Point;
  readonly normal: Point;
}

/** How the line is drawn: a row left to right, upright from the bottom, a circle, or a figure. */
export type Shape = "row" | "upright" | "round" | "figure";

export interface Layout {
  readonly shape: Shape;
  /** The stage's size, the line within it. */
  readonly width: number;
  readonly height: number;
  /** The places in order, the first first. */
  readonly spots: readonly Spot[];
  /** The ring's centre, and its radius where it is round; the stage's middle and 0 otherwise. */
  readonly centre: Point;
  readonly radius: number;
  /** The least distance between neighbouring places. */
  readonly pitch: number;
  /** Whether each place's number is written beside it. */
  readonly labelled: readonly boolean[];
}

/** The room beside an open line, and round a ring, for the posts, the jumper's hops and the words. */
export const MARGIN = 32;
export const RING_MARGIN = 64;
/** A row's line lies this far down a stage this high. */
export const ROW_Y = 80;
export const ROW_HEIGHT = 124;
/** An upright line's places lie this far apart, closer where so many would pass the span. */
export const UPRIGHT_PITCH = 40;
export const UPRIGHT_SPAN = 540;
/** A round ring's greatest radius, and the greatest height of a figure's. */
export const RADIUS = 150;
export const FIGURE_HEIGHT = 300;
/** The least side of a pointer's target that WCAG 2.2 asks, in CSS pixels. */
export const TARGET = 24;
/** The greatest side of a place's target along the line, so that a long gap is no target. */
export const REACH = 48;
/** How far a place's target reaches out to its post's side, and to the other. */
export const OUT = 44;
export const IN = 20;
/** A post's length, the jumper's radius and how far out from the line it stands. */
export const POST = 30;
export const JUMPER = { radius: 11, lift: 16 } as const;
/** The size of the numbers of places, and the room a digit takes at it. */
export const LABEL = 12;
export const DIGIT = 7.2;
/** How far a number lies from its place, to the side away from the post. */
export const LABEL_OFF = 18;

const STEPS = [1, 2, 5, 10, 20, 25, 50, 100];

const add = (a: Point, b: Point, k = 1): Point => ({ x: a.x + b.x * k, y: a.y + b.y * k });
const sub = (a: Point, b: Point): Point => ({ x: a.x - b.x, y: a.y - b.y });
const length = (a: Point): number => Math.hypot(a.x, a.y);
const unit = (a: Point): Point => {
  const l = length(a);
  return l === 0 ? { x: 0, y: -1 } : { x: a.x / l, y: a.y / l };
};

/** The shape a line is drawn in. */
export function shapeOf(line: Line): Shape {
  if (line.closed) return line.sides === null ? "round" : "figure";
  return line.vertical ? "upright" : "row";
}

/**
 * The corners of a polygon whose sides have the lengths given, all on one circle, so that equal
 * sides make a square and a pair of each a rectangle; where no such polygon closes, the longest
 * side as long as the others together, the corners of a regular one. In units of the lengths.
 */
export function corners(sides: readonly number[]): Point[] {
  const total = sides.reduce((sum, side) => sum + side, 0);
  const longest = Math.max(...sides);
  if (2 * longest >= total) {
    return sides.map((_, i) => {
      const a = (2 * Math.PI * i) / sides.length;
      return { x: Math.cos(a), y: Math.sin(a) };
    });
  }
  const angle = (side: number, r: number) => 2 * Math.asin(Math.min(1, side / (2 * r)));
  const sum = (r: number, skip = -1) =>
    sides.reduce((s, side, i) => (i === skip ? s : s + angle(side, r)), 0);
  const at = sides.indexOf(longest);
  // The centre inside the polygon where the sides' angles at the least radius go round the circle
  // or more; else outside it, the longest side's angle the others' together.
  const inside = sum(longest / 2) >= 2 * Math.PI;
  const off = (r: number) => (inside ? sum(r) - 2 * Math.PI : sum(r, at) - angle(longest, r));
  let low = longest / 2;
  let high = total * 10;
  for (let i = 0; i < 200; i++) {
    const mid = (low + high) / 2;
    // inside: the angles fall as the radius grows; outside, the difference rises.
    if (off(mid) > 0 === inside) low = mid;
    else high = mid;
  }
  const r = (low + high) / 2;
  const points: Point[] = [];
  let phi = 0;
  sides.forEach((side, i) => {
    points.push({ x: r * Math.cos(phi), y: r * Math.sin(phi) });
    phi += !inside && i === at ? -angle(side, r) : angle(side, r);
  });
  return points;
}

// A figure's corners turned so that its first side runs right along its top, laid clockwise on
// the screen, and fitted into a box.
function placeFigure(points: readonly Point[], width: number, height: number): Point[] {
  const [p0, p1] = points as [Point, Point];
  const a = Math.atan2(p1.y - p0.y, p1.x - p0.x);
  const [c, s] = [Math.cos(-a), Math.sin(-a)];
  let turned = points.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
  const middle = turned.reduce((m, p) => add(m, p, 1 / turned.length), { x: 0, y: 0 });
  if (middle.y < (turned[0] as Point).y) turned = turned.map((p) => ({ x: p.x, y: -p.y }));
  const xs = turned.map((p) => p.x);
  const ys = turned.map((p) => p.y);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [bw, bh] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  const k = Math.min(width / (bw || 1), height / (bh || 1));
  const dx = (width - bw * k) / 2;
  return turned.map((p) => ({ x: dx + (p.x - x0) * k, y: (p.y - y0) * k }));
}

/** The room a place's number takes along the line, the largest number's. */
function labelRoom(line: Line, shape: Shape): number {
  if (shape === "upright") return LABEL + 4;
  return String(line.first + line.places - 1).length * DIGIT + 6;
}

/**
 * Which places carry their number: the first, then every number a multiple of the least step that
 * keeps the numbers apart, and an open line's last, which takes the place of the one before it
 * where both would not fit.
 */
export function labels(line: Line, pitch: number, room: number): boolean[] {
  const n = line.places;
  const step = STEPS.find((k) => k * pitch >= room) ?? n;
  const shown: number[] = [0];
  const apart = (a: number, b: number) => Math.abs(a - b) * pitch >= room;
  for (let i = 1; i < n; i++) {
    const number = line.first + i;
    if (number % step !== 0 || !apart(i, shown.at(-1) as number)) continue;
    if (line.closed && !apart(n, i)) continue;
    shown.push(i);
  }
  const last = n - 1;
  if (!line.closed && shown.at(-1) !== last) {
    if (!apart(last, shown.at(-1) as number) && shown.length > 1) shown.pop();
    if (apart(last, shown.at(-1) as number)) shown.push(last);
  }
  return Array.from({ length: n }, (_, i) => shown.includes(i));
}

/** Where the line lies on a stage of a width, in CSS pixels. */
export function layout(line: Line, width: number): Layout {
  const shape = shapeOf(line);
  const n = line.places;
  const number = (i: number) => line.first + i;
  let spots: Spot[];
  let height: number;
  let centre: Point;
  let radius = 0;
  if (shape === "row") {
    const s = (width - 2 * MARGIN) / (n - 1);
    spots = Array.from({ length: n }, (_, i) => ({
      number: number(i),
      at: { x: MARGIN + i * s, y: ROW_Y },
      normal: { x: 0, y: -1 },
    }));
    height = ROW_HEIGHT;
    centre = { x: width / 2, y: ROW_Y };
  } else if (shape === "upright") {
    const s = Math.min(UPRIGHT_PITCH, UPRIGHT_SPAN / (n - 1));
    const x = width / 2 - MARGIN;
    spots = Array.from({ length: n }, (_, i) => ({
      number: number(i),
      at: { x, y: MARGIN + (n - 1 - i) * s },
      normal: { x: 1, y: 0 },
    }));
    height = (n - 1) * s + 2 * MARGIN;
    centre = { x, y: height / 2 };
  } else if (shape === "round") {
    radius = Math.max(0, Math.min(RADIUS, width / 2 - RING_MARGIN));
    centre = { x: width / 2, y: RING_MARGIN + radius };
    spots = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const normal = { x: Math.cos(a), y: Math.sin(a) };
      return { number: number(i), at: add(centre, normal, radius), normal };
    });
    height = 2 * (RING_MARGIN + radius);
  } else {
    const sides = line.sides as readonly number[];
    const room = Math.max(0, width - 2 * RING_MARGIN);
    const placed = placeFigure(corners(sides), room, Math.min(room, FIGURE_HEIGHT)).map((p) =>
      add(p, { x: RING_MARGIN, y: RING_MARGIN }),
    );
    centre = placed.reduce((m, p) => add(m, p, 1 / placed.length), { x: 0, y: 0 });
    height = Math.max(...placed.map((p) => p.y)) + RING_MARGIN;
    // Each side's outward normal: of its two, the one away from the figure's middle.
    const normals = placed.map((p, i) => {
      const d = unit(sub(placed[(i + 1) % placed.length] as Point, p));
      const out = { x: d.y, y: -d.x };
      const mid = add(p, d);
      return length(sub(add(mid, out), centre)) >= length(sub(mid, centre))
        ? out
        : { x: -out.x, y: -out.y };
    });
    spots = [];
    sides.forEach((side, k) => {
      const from = placed[k] as Point;
      const to = placed[(k + 1) % placed.length] as Point;
      for (let t = 0; t < side; t++) {
        const normal =
          t === 0
            ? unit(
                add(normals[k] as Point, normals[(k + sides.length - 1) % sides.length] as Point),
              )
            : (normals[k] as Point);
        spots.push({
          number: number(spots.length),
          at: add(from, sub(to, from), t / side),
          normal,
        });
      }
    });
  }
  let pitch = Number.POSITIVE_INFINITY;
  const pairs = line.closed ? n : n - 1;
  for (let i = 0; i < pairs; i++) {
    const a = spots[i] as Spot;
    const b = spots[(i + 1) % n] as Spot;
    pitch = Math.min(pitch, length(sub(b.at, a.at)));
  }
  // The numbers of a ring lie inside it, where the room between them is less.
  const inner = shape === "round" && radius > 0 ? (pitch * (radius - LABEL_OFF)) / radius : pitch;
  return {
    shape,
    width,
    height,
    spots,
    centre,
    radius,
    pitch,
    labelled: labels(line, inner, labelRoom(line, shape)),
  };
}

/** A point beside a place: out along its post's side, or in, the other way, where negative. */
export function beside(spot: Pick<Spot, "at" | "normal">, out: number): Point {
  return add(spot.at, spot.normal, out);
}

/** The places from one to another by their indices, forward, round a ring past the last one. */
export function along(l: Layout, from: number, to: number): number[] {
  const n = l.spots.length;
  const closed = l.shape === "round" || l.shape === "figure";
  if (!closed) {
    const [a, b] = from <= to ? [from, to] : [to, from];
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }
  const count = (((to - from) % n) + n) % n;
  return Array.from({ length: (count === 0 ? n : count) + 1 }, (_, i) => (from + i) % n);
}

const pt = (p: Point) => `${round(p.x)} ${round(p.y)}`;
const round = (v: number) => Math.round(v * 100) / 100;

/**
 * The path along the line from a place to another, by their indices: forward, and on a ring the
 * whole way round where both are one place; as an SVG path's data.
 */
export function between(l: Layout, from: number, to: number): string {
  const spots = l.spots;
  const a = spots[from] as Spot;
  if (l.shape === "round") {
    const n = spots.length;
    const count = (((to - from) % n) + n) % n;
    const r = round(l.radius);
    if (count === 0) {
      const opposite = beside(a, -2 * l.radius);
      return `M ${pt(a.at)} A ${r} ${r} 0 1 1 ${pt(opposite)} A ${r} ${r} 0 1 1 ${pt(a.at)}`;
    }
    const large = 2 * count > n ? 1 : 0;
    return `M ${pt(a.at)} A ${r} ${r} 0 ${large} 1 ${pt((spots[to] as Spot).at)}`;
  }
  const route = along(l, from, to).map((i) => (spots[i] as Spot).at);
  return `M ${route.map(pt).join(" L ")}`;
}

/**
 * The stretch a goal asks a post on every place of, by its places' indices, as an SVG path's data:
 * where it starts and ends on one place it is that place alone, never the way round a ring, and a
 * path of no length, which the band's round caps draw as a dot.
 */
export function band(l: Layout, from: number, to: number): string {
  if (from !== to) return between(l, from, to);
  const at = pt((l.spots[from] as Spot).at);
  return `M ${at} L ${at}`;
}

/** The whole line as an SVG path's data. */
export function track(l: Layout): string {
  if (l.shape === "row" || l.shape === "upright") return between(l, 0, l.spots.length - 1);
  return `${between(l, 0, 0)}${l.shape === "figure" ? " Z" : ""}`;
}

/**
 * The points a stretch of the line passes from a place to another, forward: the places, and on a
 * round ring the arc's points between them, so that a box round them holds the arc.
 */
export function stretchPoints(l: Layout, from: number, to: number): Point[] {
  const route = along(l, from, to);
  if (l.shape !== "round") return route.map((i) => (l.spots[i] as Spot).at);
  const n = l.spots.length;
  const points: Point[] = [];
  route.forEach((i, k) => {
    const spot = l.spots[i] as Spot;
    points.push(spot.at);
    if (k === route.length - 1) return;
    for (const f of [0.25, 0.5, 0.75]) {
      const a = -Math.PI / 2 + (2 * Math.PI * (i + f)) / n;
      points.push(add(l.centre, { x: Math.cos(a), y: Math.sin(a) }, l.radius));
    }
  });
  return points;
}

/**
 * The middle of the line from a place to another, forward, halfway along its length — on a ring the
 * whole way round where both are one place —, with the unit vector there out to the posts' side.
 */
export function midway(l: Layout, from: number, to: number): Pick<Spot, "at" | "normal"> {
  const points = stretchPoints(l, from, to);
  const first = points[0] as Point;
  const steps = points.slice(1).map((p, i) => length(sub(p, points[i] as Point)));
  let left = steps.reduce((sum, step) => sum + step, 0) / 2;
  let at = first;
  let side = { x: 0, y: 0 };
  for (const [i, step] of steps.entries()) {
    const a = points[i] as Point;
    const b = points[i + 1] as Point;
    if (left <= step) {
      at = step === 0 ? a : add(a, sub(b, a), left / step);
      side = sub(b, a);
      break;
    }
    left -= step;
  }
  if (l.shape === "row" || l.shape === "upright") {
    return { at, normal: (l.spots[from] as Spot).normal };
  }
  const radial = unit(sub(at, l.centre));
  if (l.shape === "round" || length(side) === 0) return { at, normal: radial };
  // On a side of a figure, square to the side and out of the ring, whatever its corners' centre.
  const across = unit({ x: side.y, y: -side.x });
  const outward = across.x * radial.x + across.y * radial.y >= 0;
  return { at, normal: outward ? across : { x: -across.x, y: -across.y } };
}

/** The box round points, grown by a pad on each side. */
export function boxAround(points: readonly Point[], pad: number): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [x, y] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return { x, y, width: Math.max(...xs) + pad - x, height: Math.max(...ys) + pad - y };
}

/**
 * The target a place takes a touch in: along the line as far as halfway to its neighbours, no
 * farther than the reach, and across it out over its post and in over its number; on a ring a
 * square on the place.
 */
export function placeBox(l: Layout, index: number): Box {
  const { at } = l.spots[index] as Spot;
  const side = Math.min(l.pitch, REACH);
  if (l.shape === "row")
    return { x: at.x - side / 2, y: at.y - OUT, width: side, height: OUT + IN };
  if (l.shape === "upright") {
    return { x: at.x - IN, y: at.y - side / 2, width: OUT + IN, height: side };
  }
  return { x: at.x - side / 2, y: at.y - side / 2, width: side, height: side };
}

const inBox = (b: Box, p: Point) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/** The place a point on the stage touches: the nearest whose target holds it, if any. */
export function nearest(l: Layout, p: Point): number | undefined {
  let best: number | undefined;
  let distance = Number.POSITIVE_INFINITY;
  l.spots.forEach((spot, i) => {
    const d = length(sub(p, spot.at));
    if (d < distance && inBox(placeBox(l, i), p)) {
      best = i;
      distance = d;
    }
  });
  return best;
}

/** Where the jumper stands on a place: out from it along its post's side. */
export function perch(l: Layout, index: number): Point {
  return beside(l.spots[index] as Spot, JUMPER.lift);
}

/**
 * A hop of the jumper from a place to another, by their indices, as a curve that rises out from
 * the line: its start, its control point and its end.
 */
export function hopCurve(
  l: Layout,
  from: number,
  to: number,
): { readonly from: Point; readonly control: Point; readonly to: Point } {
  const a = perch(l, from);
  const b = perch(l, to);
  const d = sub(b, a);
  const mid = add(a, d, 0.5);
  if (l.shape === "round" || l.shape === "figure") {
    // Round the ring's outside, its top as far out as the ring and a little more, the short way
    // round, which a hop across the middle takes forward.
    const v = sub(mid, l.centre);
    const out = length(v) > 1 ? unit(v) : unit({ x: d.y, y: -d.x });
    const reach = Math.max(length(sub(a, l.centre)), length(sub(b, l.centre)));
    return { from: a, control: add(l.centre, out, 2 * reach - length(v) + 24), to: b };
  }
  const n = (l.spots[from] as Spot).normal;
  return { from: a, control: add(mid, n, Math.min(0.5 * length(d), 80) + 16), to: b };
}

/** How long the jumper's hop takes, in milliseconds. */
export const HOP_MS = 420;

/** The point of a hop at a share of its time, 0 to 1, eased at both ends. */
export function hopAt(curve: ReturnType<typeof hopCurve>, share: number): Point {
  const s = Math.min(1, Math.max(0, share));
  const t = s * s * (3 - 2 * s);
  const u = 1 - t;
  return {
    x: u * u * curve.from.x + 2 * u * t * curve.control.x + t * t * curve.to.x,
    y: u * u * curve.from.y + 2 * u * t * curve.control.y + t * t * curve.to.y,
  };
}

/** The part of the stage the camera shows, in the stage's pixels. */
export type View = Box;

/** The whole stage. */
export function whole(l: Layout): View {
  return { x: 0, y: 0, width: l.width, height: l.height };
}

/**
 * The view that frames boxes on the stage: round them with a pad, widened to the stage's
 * proportion, never closer than a third of the stage's width; the whole stage where there are none.
 */
export function framing(l: Layout, boxes: readonly Box[]): View {
  if (boxes.length === 0 || l.width <= 0 || l.height <= 0) return whole(l);
  const around = boxAround(
    boxes.flatMap((b) => [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
    ]),
    16,
  );
  const ratio = l.width / l.height;
  const width = Math.max(around.width, around.height * ratio, l.width / 3);
  const height = width / ratio;
  // Boxes as wide as the stage or wider are framed by the whole stage, never by a part of it.
  if (width >= l.width) return whole(l);
  const cx = around.x + around.width / 2;
  const cy = around.y + around.height / 2;
  return { x: cx - width / 2, y: cy - height / 2, width, height };
}

/** How the stage's pixels lie on the screen's under a view: screen = stage × scale + offset. */
export interface Fit {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

/** The fit of a view on a screen's box of a size, the view centred where proportions differ. */
export function fitOf(view: View, size: { readonly width: number; readonly height: number }): Fit {
  const scale = Math.min(size.width / view.width, size.height / view.height);
  return {
    scale,
    x: (size.width - view.width * scale) / 2 - view.x * scale,
    y: (size.height - view.height * scale) / 2 - view.y * scale,
  };
}

/** A box of the stage on the screen. */
export function onScreen(fit: Fit, box: Box): Box {
  return {
    x: box.x * fit.scale + fit.x,
    y: box.y * fit.scale + fit.y,
    width: box.width * fit.scale,
    height: box.height * fit.scale,
  };
}

/** A point of the screen on the stage. */
export function onStage(fit: Fit, p: Point): Point {
  return { x: (p.x - fit.x) / fit.scale, y: (p.y - fit.y) / fit.scale };
}

/**
 * The place a stroke across the line cuts, as a saw's: the place nearest the stroke's middle,
 * where it starts on one side of the line and ends on the other, each end out far enough; none
 * where it does not cross so.
 */
export function crossed(l: Layout, a: Point, b: Point): number | undefined {
  const index = nearest(l, add(a, sub(b, a), 0.5));
  if (index === undefined) return undefined;
  const spot = l.spots[index] as Spot;
  const side = (p: Point) => (p.x - spot.at.x) * spot.normal.x + (p.y - spot.at.y) * spot.normal.y;
  const [sa, sb] = [side(a), side(b)];
  return sa * sb < 0 && Math.min(Math.abs(sa), Math.abs(sb)) >= STROKE ? index : undefined;
}

/** How far out from the line each end of a cutting stroke lies, at least. */
export const STROKE = 8;
