// Where the panel of dots lays a plane figure, in CSS pixels, from the scene and the width alone:
// its corners scaled alike, as large as the panel's width and the device's room let the figure, its
// bands and its lengths' words stand, and centred; its outline; each side's ticks across its middle;
// and the length the picture gives it, written outward from its middle, clear of the band and of the
// ring a lesson's step lays along it. The figure is no drawing to scale: its lengths are the words,
// so a side drawn longer than another may be told shorter. Each side is a part with a band along its
// middle, shortened at each end as far as the corner's angle asks for two sides that meet there to
// share no area, which a finger taps, where every band is a finger's length: to walk along the side,
// to choose it for a length, whose place stands dashed beside it, or to push a staircase's steps of
// its way. What a state lays on the figure — the trail and the ladybird, the lengths written, the
// steps pushed to the sides of the figure's box they face, with a ghost where each stood — is worked
// out here too, and so is what the tutor shows on it. Nothing here names the DOM.

import type { Scene } from "../../kinds/dots/kind.js";
import type { Place } from "../../kinds/dots/pieces.js";
import {
  type Facing,
  facingsOf,
  minLength,
  type Plane,
  pushedSide,
  pushes,
  stepsOf,
  type Way,
  ways,
} from "../../kinds/dots/plane.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import { band } from "./geometry.js";

/** The type of a length's words, by the device. */
export const LENGTH_SIZE: Readonly<Record<Device, number>> = { phone: 15, ipad: 18 };
/** The most the figure takes, without the words round it, by the device. */
const FIGURE: Readonly<Record<Device, { readonly width: number; readonly height: number }>> = {
  phone: { width: 240, height: 180 },
  ipad: { width: 400, height: 260 },
};
/** Half the ladybird's length from her middle to the tip of her head, by the device. */
const LADYBIRD: Readonly<Record<Device, number>> = { phone: 14, ipad: 17 };
/**
 * How far a length's words stand off their side: past the band's half width and half the widest
 * ring the sheet lays along it, the verdict's, so that no ring crosses them.
 */
const LABEL_GAP = 18;
/** The room round a length's words in the dashed place a learner writes one in. */
const PLACE = { x: 6, y: 5 } as const;
/** The room a tick takes across and along its side. */
const TICK = 10;
const TICK_GAP = 4;

/** What the plane figure is laid within: the panel's edge and the least band a finger taps. */
export interface PlaneSizes {
  readonly edge: number;
  readonly target: number;
}

/** A side of the figure as it is laid. */
export interface LaidEdge {
  readonly number: number;
  /** What the picture writes on it, and how many ticks mark it. */
  readonly length: number | "?" | null;
  readonly ticks: number;
  /** The way a push takes it, where it is a step of a staircase; null for a long or a tall side. */
  readonly step: Way | null;
  readonly from: Point;
  readonly to: Point;
  /** The room of its length beside it: the words', or the place's to write one in. */
  readonly label: Box;
  /** The band along its middle a finger taps, how long it runs along the side, and the box round it. */
  readonly band: readonly Point[];
  readonly reach: number;
  readonly box: Box;
}

/** What a tap on a side does: she walks along it, it is chosen for a length, its way's steps go out. */
export type Tapped = "walk" | "write" | "push";

export interface LaidPlane {
  readonly corners: readonly Point[];
  /** The box round the figure's corners. */
  readonly box: Box;
  readonly edges: readonly LaidEdge[];
  /** The type of the lengths' words, and the unit written after each. */
  readonly size: number;
  readonly unit: string | null;
  /**
   * What a tap on a side may do, the scene's operations among them where every band holds a
   * finger; a push only where the sides take no tap of a walk or a write.
   */
  readonly taps: ReadonlySet<Tapped>;
  /** Whether a side the picture leaves to the learner shows the place of its length. */
  readonly places: boolean;
  /** Half the ladybird's length where the scene plays walk; null where none stands there. */
  readonly ladybird: number | null;
  /** The outline, the ticks and the lengths the picture gives, which no state changes. */
  readonly figures: readonly Drawn[];
  /** The steps of each way: where each stands, and where a push lays it, on a side of the figure's box. */
  readonly pushed: Readonly<Record<Way, readonly PushedStep[]>>;
  /** The foot of the room the figure and its words take. */
  readonly bottom: number;
}

/** A step of a staircase: its path where it stands, and where a push lays it. */
export interface PushedStep {
  readonly was: string;
  readonly now: string;
  /** Whether the push moves it: a step on the side of the box it faces already stays. */
  readonly moved: boolean;
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);
const line = (a: Point, b: Point): string => `M${r(a.x)} ${r(a.y)} L${r(b.x)} ${r(b.y)}`;

/** The words of a length, with the scene's unit where it writes one: "9 cm", "?". */
export const lengthWords = (length: number | "?", unit: string | null): string =>
  length === "?" || unit === null ? String(length) : `${length} ${unit}`;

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
 * The room of each side's length: the words the picture gives; on a side it leaves to the learner,
 * the place of the widest length that may stand there — one the box holds, where the scene plays
 * write, and the one the goal's figure tells, which the tutor may show —; the "?" of a side asked
 * whose length may not; and none on a side where no length ever stands.
 */
function rooms(
  scene: Scene,
  plane: Plane,
  size: number,
): ({ readonly width: number; readonly height: number } | null)[] {
  const writes = scene.plays.has("write");
  const wide = (length: number | "?") => wordsWidth(lengthWords(length, plane.unit), size);
  return plane.sides.map((side, i) => {
    if (typeof side.length === "number") return { width: wide(side.length), height: size };
    const told = scene.lengths?.told[i] ?? null;
    const lengths = [
      ...(writes ? scene.box.filter((length) => length >= minLength) : []),
      ...(told === null ? [] : [told]),
    ];
    if (lengths.length === 0)
      return side.length === "?" ? { width: wide("?"), height: size } : null;
    return { width: Math.max(...lengths.map(wide)) + 2 * PLACE.x, height: size + 2 * PLACE.y };
  });
}

/** What stands on the figure along one way: a place of its own times the scale, and the room round it. */
interface Span {
  readonly at: number;
  readonly before: number;
  readonly after: number;
}

/** The greatest scale at which the spans of one way take no more than a room. */
const scaleWithin = (spans: readonly Span[], room: number): number =>
  Math.min(
    ...spans.flatMap((a) =>
      spans.flatMap((b) => (a.at > b.at ? [(room - a.after - b.before) / (a.at - b.at)] : [])),
    ),
  );

/**
 * The plane figure of a scene from a height down; null on any other scene. Its scale is the
 * greatest at which the figure takes no more than the device's room for it and the figure, its
 * bands, its lengths and the ladybird on any corner stand within the panel's width.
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
  const half = s.target / 2;
  const ladybird = scene.plays.has("walk") ? LADYBIRD[device] : null;
  const round = boxAround(plane.corners, 0);
  const turns = clockwise(plane.corners) ? 1 : -1;
  const room = rooms(scene, plane, size);
  // Each length's middle from its side's middle: outward, by the room it takes that way.
  const offs = plane.sides.map((side, i): Point => {
    const long = Math.hypot(side.to.x - side.from.x, side.to.y - side.from.y);
    // On a figure clockwise on the screen its inside lies to the right of a side walked forward.
    const out = {
      x: (turns * (side.to.y - side.from.y)) / long,
      y: (-turns * (side.to.x - side.from.x)) / long,
    };
    const { width: w, height: h } = room[i] ?? { width: 0, height: 0 };
    const off = LABEL_GAP + (Math.abs(out.x) * w) / 2 + (Math.abs(out.y) * h) / 2;
    return { x: out.x * off, y: out.y * off };
  });
  const pad = Math.max(half + 1, ladybird ?? 0);
  const spans = (way: "x" | "y"): Span[] => [
    ...plane.corners.map((corner) => ({ at: corner[way], before: pad, after: pad })),
    ...plane.sides.flatMap((side, i): Span[] => {
      const taken = room[i] ?? null;
      const off = (offs[i] as Point)[way];
      if (taken === null) return [];
      const reach = (way === "x" ? taken.width : taken.height) / 2;
      return [{ at: (side.from[way] + side.to[way]) / 2, before: reach - off, after: reach + off }];
    }),
  ];
  const [across, down] = [spans("x"), spans("y")];
  // A panel too narrow for any figure still lays one, a pixel wide, so that no side has no length.
  const scale = Math.max(
    1 / round.width,
    Math.min(
      FIGURE[device].width / round.width,
      FIGURE[device].height / round.height,
      scaleWithin(across, width - 2 * s.edge),
    ),
  );
  const first = (list: readonly Span[]) =>
    Math.min(...list.map((one) => one.at * scale - one.before));
  const last = (list: readonly Span[]) =>
    Math.max(...list.map((one) => one.at * scale + one.after));
  const left = (width - first(across) - last(across)) / 2;
  const under = top - first(down);
  const at = (p: Place): Point => ({ x: left + p.x * scale, y: under + p.y * scale });
  const corners = plane.corners.map(at);
  const insets = corners.map((corner, i) =>
    insetAt(
      corner,
      corners[(i + corners.length - 1) % corners.length] as Point,
      corners[(i + 1) % corners.length] as Point,
      half,
    ),
  );
  // The tutor shows the steps pushed on a staircase whose scene plays no push too.
  const steps = pushes(plane) ? stepsOf(plane) : plane.sides.map(() => null);
  const labels = labelled(
    plane.sides.map((side, i) => ({
      from: at(side.from),
      to: at(side.to),
      off: offs[i] as Point,
      room: room[i] ?? null,
    })),
    { x: s.edge, y: top, width: width - 2 * s.edge, height: last(down) - first(down) },
  );
  const edges = plane.sides.map((side, i): LaidEdge => {
    const from = at(side.from);
    const to = at(side.to);
    const long = Math.hypot(to.x - from.x, to.y - from.y);
    const along = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
    // A side too short for both insets keeps a sliver at its middle, which no finger taps.
    const [before, after] = [insets[i] as number, insets[(i + 1) % insets.length] as number];
    const kept = Math.max(long / 8, long - before - after);
    const start = Math.min(before, (long - kept) / 2);
    const strip = band(
      { x: from.x + along.x * start, y: from.y + along.y * start },
      { x: from.x + along.x * (start + kept), y: from.y + along.y * (start + kept) },
      s.target,
    );
    return {
      number: side.number,
      length: side.length,
      ticks: side.ticks,
      step: steps[i] ?? null,
      from,
      to,
      label: labels[i] as Box,
      band: strip,
      reach: kept,
      box: boxAround(strip, 0),
    };
  });
  const figures: Drawn[] = [
    path("plane", outlineOf(corners)),
    ...edges.flatMap((edge): Drawn[] => [
      ...(edge.ticks > 0 ? [path("tick", ticksOf(edge, edge.ticks))] : []),
      ...(typeof edge.length === "number"
        ? [lengthAt("length", edge, size, edge.length, plane.unit)]
        : []),
    ]),
  ];
  const facings = facingsOf(plane);
  const pushedOf = (way: Way): PushedStep[] =>
    edges
      .filter((edge) => facings !== null && edge.step === way)
      .map((edge) => {
        const side = plane.sides[edge.number - 1] as Plane["sides"][number];
        const [a, b] = pushedSide(
          plane,
          side,
          (facings as readonly Facing[])[edge.number - 1] as Facing,
        );
        const now = line(at(a), at(b));
        const was = line(edge.from, edge.to);
        return { was, now, moved: was !== now };
      });
  const holds = edges.every((edge) => edge.reach >= s.target);
  const plays = (["walk", "write"] as const).filter((name) => scene.plays.has(name));
  const taps: readonly Tapped[] = plays.length === 0 && scene.plays.has("push") ? ["push"] : plays;
  return {
    corners,
    box: boxAround(corners, 0),
    edges,
    size,
    unit: plane.unit,
    taps: new Set(holds ? taps : []),
    places: scene.plays.has("write"),
    ladybird,
    figures,
    pushed: { across: pushedOf("across"), down: pushedOf("down") },
    bottom: under + last(down),
  };
}

/** A side as its length is laid beside it: how far off its middle, and the room it takes, if any. */
interface Sided {
  readonly from: Point;
  readonly to: Point;
  readonly off: Point;
  readonly room: { readonly width: number; readonly height: number } | null;
}

/** Where a length is tried along its side, off its middle by these parts of the side. */
const ALONG = [0, 1 / 8, -1 / 8, 1 / 4, -1 / 4, 3 / 8, -3 / 8] as const;

/**
 * The room of each side's length: outward from its middle; where a ring along another side or a
 * length laid before it would cross it there, as in the notch of an inner corner, along the side as
 * far as it asks, then inside the figure; and at its middle where the figure is too small for any.
 */
function labelled(sides: readonly Sided[], within: Box): Box[] {
  const laid: Box[] = [];
  for (const { from, to, off, room } of sides) {
    const { width, height } = room ?? { width: 0, height: 0 };
    const tried = ([1, -1] as const).flatMap((way) =>
      ALONG.map((part): Box => {
        const x = (from.x + to.x) / 2 + (to.x - from.x) * part + way * off.x;
        const y = (from.y + to.y) / 2 + (to.y - from.y) * part + way * off.y;
        return { x: x - width / 2, y: y - height / 2, width, height };
      }),
    );
    const clear = (box: Box) =>
      holdsBox(within, box) &&
      sides.every((side) => clearOf(box, side)) &&
      laid.every((other) => other.width === 0 || !overlap(box, other));
    laid.push((room === null ? undefined : tried.find(clear)) ?? (tried[0] as Box));
  }
  return laid;
}

/** Whether a box lies within another, but for the arithmetic's last digits. */
const holdsBox = (outer: Box, box: Box): boolean =>
  box.x >= outer.x - 0.01 &&
  box.y >= outer.y - 0.01 &&
  box.x + box.width <= outer.x + outer.width + 0.01 &&
  box.y + box.height <= outer.y + outer.height + 0.01;

const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Whether a box stands off a side by a length's gap: it misses it, and no corner or end is nearer. */
function clearOf(box: Box, side: { readonly from: Point; readonly to: Point }): boolean {
  const { from, to } = side;
  const gap = LABEL_GAP - 0.01;
  const [right, foot] = [box.x + box.width, box.y + box.height];
  const run = { x: to.x - from.x, y: to.y - from.y };
  const fromSide = (x: number, y: number): number => {
    const part = ((x - from.x) * run.x + (y - from.y) * run.y) / (run.x ** 2 + run.y ** 2);
    const along = Math.max(0, Math.min(1, part));
    return Math.hypot(x - from.x - run.x * along, y - from.y - run.y * along);
  };
  const fromBox = ({ x, y }: Point): number =>
    Math.hypot(Math.max(box.x - x, 0, x - right), Math.max(box.y - y, 0, y - foot));
  const corners = [
    [box.x, box.y],
    [right, box.y],
    [right, foot],
    [box.x, foot],
  ] as const;
  // A side that crosses the box with no end near it has corners of the box on both its hands.
  const hands = corners.map(([x, y]) => run.x * (y - from.y) - run.y * (x - from.x) > 0);
  const aside = hands.every((hand) => hand === hands[0]) || !meets(box, from, to);
  return (
    aside &&
    corners.every(([x, y]) => fromSide(x, y) >= gap) &&
    Math.min(fromBox(from), fromBox(to)) >= gap
  );
}

/** Whether the box round a side meets a box. */
const meets = (box: Box, from: Point, to: Point): boolean =>
  Math.min(from.x, to.x) < box.x + box.width &&
  Math.max(from.x, to.x) > box.x &&
  Math.min(from.y, to.y) < box.y + box.height &&
  Math.max(from.y, to.y) > box.y;

/** The closed path round the figure's corners. */
const outlineOf = (corners: readonly Point[]): string =>
  `M${corners.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")} Z`;

/** The words of a length at the middle of its side's room for them. */
const lengthAt = (
  look: string,
  edge: LaidEdge,
  size: number,
  length: number | "?",
  unit: string | null,
): Drawn => {
  const { x, y, width, height } = edge.label;
  return words(look, x + width / 2, y + height / 2, size, lengthWords(length, unit));
};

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

/** What a state holds of the figure, and the side the learner chose for the next length. */
export interface PlaneHeld {
  readonly walked: readonly number[];
  readonly written: readonly (number | null)[];
  readonly pushed: readonly Way[];
  readonly chosen?: number | undefined;
}

/** The place of a length: dashed while it is empty, plain once one is written there. */
const placeAt = (look: string, { label }: LaidEdge): Drawn =>
  rect(look, label.x, label.y, label.width, label.height, 6);

/**
 * What a state lays on the figure: under its outline, the rectangle its steps make once both ways
 * are pushed, and the trail along the sides walked; over it, the steps of each way pushed out, a
 * ghost where each stood; on a side the picture asks or leaves blank, the length the learner wrote
 * there, the "?" while none is, and, on a scene that plays write, the length's place; and the
 * ladybird at the corner she has come to, turned to the side that leads on.
 */
export function planeLaid(
  laid: LaidPlane,
  held: PlaneHeld,
): { readonly under: readonly Drawn[]; readonly over: readonly Drawn[] } {
  const { box } = laid;
  const whole = ways.every((way) => held.pushed.includes(way));
  const walked = laid.edges.filter((edge) => held.walked.includes(edge.number));
  return {
    under: [
      ...(whole ? [rect("made", box.x, box.y, box.width, box.height)] : []),
      ...walked.map((edge) => path("trail", line(edge.from, edge.to))),
    ],
    over: [
      ...pushedFigures(laid, held.pushed),
      ...laid.edges.flatMap((edge, i): Drawn[] => {
        if (typeof edge.length === "number") return [];
        const length = held.written[i] ?? null;
        const place = length === null ? "place-length" : "place-length written-in";
        const chosen = held.chosen === edge.number ? " chosen" : "";
        return [
          ...(laid.places ? [placeAt(place + chosen, edge)] : []),
          ...(length !== null ? [lengthAt("written", edge, laid.size, length, laid.unit)] : []),
          ...(length === null && edge.length === "?"
            ? [lengthAt("length", edge, laid.size, "?", null)]
            : []),
        ];
      }),
      ...ladybirdFigures(laid, held.walked.length),
    ],
  };
}

/**
 * The steps of the ways pushed, each on the side of the figure's box it faces, over the ghosts of
 * all the steps they moved: a step's old line is covered, then dashed.
 */
function pushedFigures(laid: LaidPlane, pushed: readonly Way[], look = ""): Drawn[] {
  const steps = pushed.flatMap((way) => laid.pushed[way].map((step) => ({ ...step, way })));
  const moved = steps.filter((step) => step.moved);
  return [
    ...moved.map((step) => path("step-cover", step.was)),
    ...moved.map((step) => path("step-was", step.was)),
    ...steps.map((step) => path(`pushed ${step.way}${look}`, step.now)),
  ];
}

/**
 * The ladybird seen from above, at the corner that so many sides walked bring her to, her head to
 * the side that leads on, or, once she is back, to the first again; none where the scene plays no
 * walk.
 */
function ladybirdFigures(laid: LaidPlane, walked: number): Drawn[] {
  if (laid.ladybird === null) return [];
  const { from, to } = laid.edges[walked % laid.edges.length] as LaidEdge;
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const [ax, ay] = [(to.x - from.x) / long, (to.y - from.y) / long];
  const unit = laid.ladybird / 14;
  // A place of her own frame, ahead of her middle and to her right.
  const place = (ahead: number, right: number): Point => ({
    x: from.x + (ax * ahead - ay * right) * unit,
    y: from.y + (ay * ahead + ax * right) * unit,
  });
  const disc = (look: string, ahead: number, right: number, radius: number): Drawn => {
    const at = place(ahead, right);
    return circle(look, at.x, at.y, radius * unit);
  };
  return [
    disc("lady-head", 8.5, 0, 5.5),
    disc("lady-back", -2, 0, 9.5),
    path("lady-seam", line(place(7.5, 0), place(-11.5, 0))),
    ...(
      [
        [2.5, 4.5],
        [2.5, -4.5],
        [-5, 5],
        [-5, -5],
      ] as const
    ).map(([ahead, right]) => disc("lady-spot", ahead, right, 1.9)),
  ];
}

/**
 * What the tutor shows on the figure, in the solver's green: a length on its side, over a place that
 * covers what the learner wrote there; and the steps of the ways it pushes.
 */
export function planeShown(
  laid: LaidPlane,
  lengths: readonly { readonly side: number; readonly length: number }[],
  pushed: readonly Way[],
): Drawn[] {
  return [
    ...pushedFigures(laid, pushed, " shown"),
    ...lengths.flatMap(({ side, length }): Drawn[] => {
      const edge = laid.edges[side - 1];
      if (edge === undefined) return [];
      return [placeAt("told-room", edge), lengthAt("told", edge, laid.size, length, laid.unit)];
    }),
  ];
}
