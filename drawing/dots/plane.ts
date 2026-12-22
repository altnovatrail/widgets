// Where the panel of dots lays a plane figure, in CSS pixels, from the scene and the width alone:
// its corners scaled alike into the device's room, less the room its lengths' words take round it,
// and centred; its outline; each side's ticks across its middle; and the length the picture gives
// it, written outward from its middle. The figure is no drawing to scale: its lengths are the
// words, so a side drawn longer than another may be told shorter. Each side is a part with a band
// along its middle, shortened at each end as far as the corner's angle asks for two sides that meet
// there to share no area,
// which a finger taps to write a length there where the scene plays write and every band is a
// finger's length; the staircase's steps of each way are laid where a push lays them, on the
// sides of the figure's box they face. What the state writes and pushes is showing.ts's. Nothing
// here names the DOM.

import type { Scene } from "../../kinds/dots/kind.js";
import type { Place } from "../../kinds/dots/pieces.js";
import { type Facing, facingsOf, pushedSide, type Way, wayOf } from "../../kinds/dots/plane.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import { band } from "./geometry.js";

/** The type of a length's words, by the device. */
export const LENGTH_SIZE: Readonly<Record<Device, number>> = { phone: 15, ipad: 18 };
/** How far a length's words stand off their side, and the room a tick takes across and along it. */
const LABEL_GAP = 6;
const TICK = 10;
const TICK_GAP = 4;

/** What the plane figure is laid within: the room, the panel's edge and the least band a finger taps. */
export interface PlaneSizes {
  readonly room: { readonly width: number; readonly height: number };
  readonly edge: number;
  readonly target: number;
}

/** A side of the figure as it is laid. */
export interface LaidEdge {
  readonly number: number;
  /** What the picture writes on it, and how many ticks mark it. */
  readonly length: number | "?" | null;
  readonly ticks: number;
  readonly from: Point;
  readonly to: Point;
  /** The centre of its length's words, outward from its middle. */
  readonly label: Point;
  /** The band along its middle a finger taps, how long it runs along the side, and the box round it. */
  readonly band: readonly Point[];
  readonly reach: number;
  readonly box: Box;
}

export interface LaidPlane {
  readonly corners: readonly Point[];
  /** The box round the figure's corners. */
  readonly box: Box;
  readonly edges: readonly LaidEdge[];
  /** The type of the lengths' words, and the unit written after each. */
  readonly size: number;
  readonly unit: string | null;
  /** Whether a tap on a side chooses it to write a length on: the scene plays write and every band holds a finger. */
  readonly writes: boolean;
  /** The outline, the ticks and the lengths the picture gives, which no state changes. */
  readonly figures: readonly Drawn[];
  /** The sides of each way where a push lays them, on the sides of the figure's box. */
  readonly pushed: Readonly<Record<Way, readonly Drawn[]>>;
  /** The foot of the room the figure and its words take. */
  readonly bottom: number;
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);
const line = (a: Point, b: Point): string => `M${r(a.x)} ${r(a.y)} L${r(b.x)} ${r(b.y)}`;

/** The words of a length, with the scene's unit where it writes one: "9 cm", "?". */
export const lengthWords = (length: number | "?", unit: string | null): string =>
  length === "?" || unit === null ? String(length) : `${length} ${unit}`;

/** The widest words a side of the figure may take, a length the learner writes there among them. */
const widest = (unit: string | null, size: number): number =>
  Math.max(...[100, 88, "?" as const].map((length) => wordsWidth(lengthWords(length, unit), size)));

/** Whether the corners run clockwise on the screen, whose y grows downward. */
function clockwise(corners: readonly Point[]): boolean {
  let twice = 0;
  for (const [i, a] of corners.entries()) {
    const b = corners[(i + 1) % corners.length] as Point;
    twice += a.x * b.y - b.x * a.y;
  }
  return twice > 0;
}

/**
 * The plane figure of a scene from a height down; null on any other scene. Its words stand
 * outside it, so the room is narrowed by the widest a length may be on each side and by a line of
 * them above and under.
 */
export function layPlane(
  scene: Scene,
  device: Device,
  s: PlaneSizes,
  width: number,
  top: number,
): LaidPlane | null {
  const { plane } = scene;
  if (plane === null) return null;
  const size = LENGTH_SIZE[device];
  const wordsWide = widest(plane.unit, size);
  const aside = wordsWide + LABEL_GAP + s.edge;
  const above = size + LABEL_GAP;
  const round = boxAround(plane.corners, 0);
  // A panel too narrow for any figure still lays one, a pixel wide, so that no side has no length.
  const wide = Math.max(1, Math.min(s.room.width, width) - 2 * aside);
  const high = Math.max(1, s.room.height - 2 * above);
  // A figure turns at each corner, so its box has both a width and a height.
  const scale = Math.min(wide / round.width, high / round.height);
  const left = (width - round.width * scale) / 2;
  const at = (p: Place): Point => ({
    x: left + (p.x - round.x) * scale,
    y: top + above + (p.y - round.y) * scale,
  });
  const corners = plane.corners.map(at);
  const turns = clockwise(corners) ? 1 : -1;
  const insets = corners.map((corner, i) =>
    insetAt(
      corner,
      corners[(i + corners.length - 1) % corners.length] as Point,
      corners[(i + 1) % corners.length] as Point,
      s.target / 2,
    ),
  );
  const edges = plane.sides.map((side, i): LaidEdge => {
    const from = at(side.from);
    const to = at(side.to);
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const along = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
    // On a figure clockwise on the screen its inside lies to the right of a side walked forward.
    const out = { x: turns * along.y, y: -turns * along.x };
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const room = (Math.abs(out.x) * wordsWide) / 2 + (Math.abs(out.y) * size) / 2;
    const off = LABEL_GAP + room;
    // A side too short for both insets keeps a sliver at its middle, which no finger taps.
    const [first, last] = [insets[i] as number, insets[(i + 1) % insets.length] as number];
    const kept = Math.max(long / 8, long - first - last);
    const start = Math.min(first, (long - kept) / 2);
    const strip = band(
      { x: from.x + along.x * start, y: from.y + along.y * start },
      { x: from.x + along.x * (start + kept), y: from.y + along.y * (start + kept) },
      s.target,
    );
    return {
      number: side.number,
      length: side.length,
      ticks: side.ticks,
      from,
      to,
      label: { x: middle.x + out.x * off, y: middle.y + out.y * off },
      band: strip,
      reach: kept,
      box: boxAround(strip, 0),
    };
  });
  const figures: Drawn[] = [
    path("plane", `M${corners.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")} Z`),
    ...plane.sides.flatMap((side, i) => {
      const edge = edges[i] as LaidEdge;
      const laid: Drawn[] = [];
      if (side.ticks > 0) laid.push(path("tick", ticksOf(edge, side.ticks)));
      if (typeof side.length === "number") {
        laid.push(
          words("length", edge.label.x, edge.label.y, size, lengthWords(side.length, plane.unit)),
        );
      }
      return laid;
    }),
  ];
  const facings = facingsOf(plane);
  const pushedOf = (way: Way): Drawn[] =>
    facings === null
      ? []
      : plane.sides
          .filter((side) => wayOf(side) === way)
          .map((side) => {
            const [a, b] = pushedSide(plane, side, facings[side.number - 1] as Facing);
            return path("pushed", line(at(a), at(b)));
          });
  const box = boxAround(corners, 0);
  return {
    corners,
    box,
    edges,
    size,
    unit: plane.unit,
    writes: scene.plays.has("write") && edges.every((edge) => edge.reach >= s.target),
    figures,
    pushed: { across: pushedOf("across"), down: pushedOf("down") },
    bottom: box.y + box.height + above,
  };
}

/**
 * How far from a corner the bands of its two sides start, each half a width across, so that they
 * share no area: the half width over the tangent of half its angle, where their ends meet.
 */
function insetAt(corner: Point, before: Point, after: Point, half: number): number {
  const angle = Math.abs(
    Math.atan2(before.y - corner.y, before.x - corner.x) -
      Math.atan2(after.y - corner.y, after.x - corner.x),
  );
  const between = angle > Math.PI ? 2 * Math.PI - angle : angle;
  // A pixel more keeps the two from touching by the arithmetic alone.
  return half / Math.tan(between / 2) + 1;
}

/** A side's ticks, each a stroke across its middle, spaced along it. */
function ticksOf(edge: LaidEdge, count: number): string {
  const long = Math.hypot(edge.to.x - edge.from.x, edge.to.y - edge.from.y);
  const along = { x: (edge.to.x - edge.from.x) / long, y: (edge.to.y - edge.from.y) / long };
  const across = { x: -along.y, y: along.x };
  const middle = { x: (edge.from.x + edge.to.x) / 2, y: (edge.from.y + edge.to.y) / 2 };
  const strokes: string[] = [];
  for (let k = 0; k < count; k++) {
    const shift = (k - (count - 1) / 2) * TICK_GAP;
    const c = { x: middle.x + along.x * shift, y: middle.y + along.y * shift };
    strokes.push(
      line(
        { x: c.x - (across.x * TICK) / 2, y: c.y - (across.y * TICK) / 2 },
        { x: c.x + (across.x * TICK) / 2, y: c.y + (across.y * TICK) / 2 },
      ),
    );
  }
  return strokes.join(" ");
}

/**
 * What a state lays on the figure: on a side the picture asks or leaves blank, the length the
 * learner wrote there, or the "?" while none is; and the steps of each way pushed out.
 */
export function planeLaid(
  laid: LaidPlane,
  written: readonly (number | null)[],
  pushed: readonly Way[],
): Drawn[] {
  return [
    ...pushed.flatMap((way) => laid.pushed[way]),
    ...laid.edges.flatMap((edge, i): Drawn[] => {
      const length = written[i] ?? null;
      if (length !== null) {
        return [
          words("written", edge.label.x, edge.label.y, laid.size, lengthWords(length, laid.unit)),
        ];
      }
      return edge.length === "?"
        ? [words("length", edge.label.x, edge.label.y, laid.size, "?")]
        : [];
    }),
  ];
}
