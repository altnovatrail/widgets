// Where the panel of dots lays a plane figure, in CSS pixels, from the scene and the width alone:
// its corners scaled alike, as large as the panel's width and the device's room let the figure, its
// bands and its lengths' words stand, and centred; its outline; each side's ticks across its
// middle; and the length the picture gives it, written outward from its middle, clear of the band
// and of the ring a lesson's step lays along it. The figure is no drawing to scale, unless the
// scene says so: its lengths are the words, so a side drawn longer than another may be told
// shorter. Each side is a part with a band along its middle, shortened at each end as far as the
// corner's angle asks for two sides that meet there to share no area, which a finger taps, where
// every band is a finger's length: to walk along the side, to choose it for a length, whose place
// stands dashed beside it, or to push a staircase's steps of its way. A side inside a figure made
// of several is drawn as those of the edge are, so that the picture does not tell the one from the
// other, and is a part with such a band too; what else lies within the figure — a part of it, a
// place for a side's number, a rectangle, a path — is withinPlane.ts's. What a state lays on the
// figure — the trail and the ladybird, the lengths written, the steps pushed to the sides of the
// figure's box they face, with a ghost where each stood, the sides an option counts — is worked out
// here too, and so is what the tutor shows on it. Nothing here names the DOM.

import type { Scene } from "../../kinds/dots/kind.js";
import type { Place } from "../../kinds/dots/pieces.js";
import {
  edgePart,
  type Facing,
  facingsOf,
  innerPart,
  minLength,
  type Plane,
  pushedSide,
  pushes,
  stepsOf,
  type Way,
  type Written,
  wayOf,
  ways,
} from "../../kinds/dots/plane.js";
import { drawnLength } from "../../kinds/dots/scaled.js";
import { outerEnds } from "../../kinds/dots/suppose.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import { band } from "./geometry.js";
import {
  insideFits,
  insideShown,
  type LaidWithin,
  layWithin,
  measureFigures,
  measuresApart,
  outerOf,
} from "./withinPlane.js";

/** The type of a length's words, by the device. */
export const LENGTH_SIZE: Readonly<Record<Device, number>> = { phone: 15, ipad: 18 };
/** The most the figure takes, without the words round it, by the device. */
const FIGURE: Readonly<Record<Device, { readonly width: number; readonly height: number }>> = {
  phone: { width: 240, height: 180 },
  ipad: { width: 400, height: 260 },
};
/** That height on a phone over the row of options, so that the figure and the row stand in sight at once. */
const OVER_OPTIONS = 130;
/** Half the ladybird's length from her middle to the tip of her head, by the device. */
const LADYBIRD: Readonly<Record<Device, number>> = { phone: 14, ipad: 17 };
/**
 * How far a length's words stand off their side: past the band's half width and half the widest
 * ring the sheet lays along it, the verdict's, so that no ring crosses them.
 */
const LABEL_GAP = 18;
/** The room round a length's words in the dashed place a learner writes one in. */
const PLACE = { x: 6, y: 5 } as const;
/** How far a run's words stand off its line, and how long the stroke at each end of the line is. */
const RUN = { words: 6, end: 10 } as const;
/**
 * The least a strip of a path is drawn over a row of options, as a lesson's step may ask a tap on
 * it: a finger's. Long lengths beside a wide figure may leave the panel's width less.
 */
const STRIP = 24;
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

/** A side inside the figure as it is laid. */
export interface LaidInner {
  readonly number: number;
  readonly from: Point;
  readonly to: Point;
  /** Its band, how long that runs along the side, and the box round it, as an edge's are. */
  readonly band: readonly Point[];
  readonly reach: number;
  readonly box: Box;
}

/** A run of sides told one length together: the line beside it from end to end, and its words' room. */
export interface LaidRun {
  readonly number: number;
  readonly sides: readonly number[];
  readonly length: number;
  readonly from: Point;
  readonly to: Point;
  readonly label: Box;
  /** The box round the line and its words. */
  readonly box: Box;
}

/**
 * What a tap on a side does: she walks along it, it is chosen for a length or for a number, its
 * way's steps go out.
 */
export type Tapped = "walk" | "write" | "measure" | "push";

export interface LaidPlane {
  readonly corners: readonly Point[];
  /** The box round the figure's corners. */
  readonly box: Box;
  readonly edges: readonly LaidEdge[];
  readonly inner: readonly LaidInner[];
  readonly runs: readonly LaidRun[];
  /** What lies within it: a part, the places of the sides' numbers, the rectangles and a path. */
  readonly within: LaidWithin;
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
  /** Whether a length found no place clear of the sides and of the others, and lies over one. */
  readonly crowded: boolean;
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
 * Whether a blank side is the one of its length that says it, where the tutor writes the lengths
 * told: the "?" of a side always; on a figure drawn to scale the first side of a length no other
 * says, and on one with a rectangle inside the first told that length of its way, since the others
 * would crowd the picture; on any other figure, and where the learner writes them, every side.
 */
export function saysLength(scene: Scene, side: number): boolean {
  const { plane } = scene;
  if (plane === null || scene.plays.has("write")) return true;
  if (!plane.scaled && plane.inside.length === 0) return true;
  const one = plane.sides[side - 1] as Plane["sides"][number];
  if (one.length === "?") return true;
  const told = ({ number }: { readonly number: number }) => scene.lengths?.told[number - 1] ?? null;
  return !plane.sides.some(
    (other) =>
      other !== one &&
      (plane.scaled
        ? drawnLength(other) === drawnLength(one)
        : wayOf(other) === wayOf(one) && told(other) === told(one)) &&
      (other.length !== null || other.number < side),
  );
}

/**
 * The outer lengths an option may reckon with beside those told: the inside's with the path at
 * none, one or both of its ends.
 */
function outerLengths(scene: Scene, plane: Plane, way: Way | null): number[] {
  const inner = way === null ? null : (plane.inside[0]?.[way] ?? null);
  return !scene.plays.has("suppose") || plane.path === null || inner === null
    ? []
    : [inner, inner + plane.path, inner + 2 * plane.path];
}

/**
 * The room of each side's length: the words the picture gives; on a side it leaves to the learner,
 * the place of the widest length that may stand there — one the box holds, where the scene plays
 * write, and the one the goal's figure tells, which the tutor may show —; the "?" of a side asked
 * whose length may not; and none on a side where no length ever stands. Beside a path a length the
 * picture gives keeps the room of its place too: a lesson writes it there once it is found, and the
 * figure stays where it was while it was asked.
 */
function rooms(
  scene: Scene,
  plane: Plane,
  size: number,
): ({ readonly width: number; readonly height: number } | null)[] {
  const writes = scene.plays.has("write");
  const wide = (length: number | "?") => wordsWidth(lengthWords(length, plane.unit), size);
  return plane.sides.map((side, i) => {
    const given = typeof side.length === "number" ? side.length : null;
    if (given !== null && plane.path === null) return { width: wide(given), height: size };
    const told = given ?? scene.lengths?.told[i] ?? null;
    if (given === null && !saysLength(scene, side.number)) return null;
    const lengths = [
      ...outerLengths(scene, plane, wayOf(side)),
      ...(writes ? scene.box.filter((length) => length >= minLength) : []),
      ...(told === null ? [] : [told]),
    ];
    if (lengths.length === 0)
      return side.length === "?" ? { width: wide("?"), height: size } : null;
    return { width: Math.max(...lengths.map(wide)) + 2 * PLACE.x, height: size + 2 * PLACE.y };
  });
}

type Size = { readonly width: number; readonly height: number };

/**
 * The height the figure takes on a phone over the row of options: more where a path would else be
 * drawn thinner than a finger.
 */
function overOptions(plane: Plane, height: number): number {
  const [bed] = plane.inside;
  if (plane.path === null || bed === undefined) return OVER_OPTIONS;
  const drawn = bed.from.x - Math.min(...plane.corners.map((corner) => corner.x));
  return Math.min(FIGURE.phone.height, Math.max(OVER_OPTIONS, (STRIP * height) / drawn));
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
 * The plane figure of a scene from a height down; null on any other scene. On a phone it is lower
 * over the row of options, and there equal sides the picture gives no length keep no room for one
 * outside the figure, but only where every side's band still holds a finger and no length lies over
 * a side or over another.
 */
export function layPlane(
  scene: Scene,
  device: Device,
  s: PlaneSizes,
  width: number,
  top: number,
): LaidPlane | null {
  if (scene.plane === null) return null;
  if (device === "phone" && scene.box.length > 0) {
    const low = planeWithin(scene, scene.plane, device, s, width, top, true);
    if (keepsEasy(scene, low, s.target) && !low.crowded) return low;
  }
  return planeWithin(scene, scene.plane, device, s, width, top, false);
}

/**
 * Whether a side's length may go unwritten: equal sides say one length, so of those the picture
 * gives none the tutor shows what fits.
 */
export const isSpare = (scene: Scene, side: { readonly length: Written }): boolean =>
  scene.plane?.equal === true && side.length === null && !scene.plays.has("write");

/** Whether the picture gives the length of a side that shares a blank one's ticks. */
const isTwinGiven = (plane: Plane, side: Plane["sides"][number]): boolean =>
  side.length === null &&
  side.ticks > 0 &&
  plane.sides.some((one) => one.ticks === side.ticks && typeof one.length === "number");

/**
 * Whether a figure laid lower is still easy to read and to tap: the band of every side a finger's
 * length, or, on one drawn to scale whose sides no tap walks, writes or pushes, the places of their
 * numbers clear of one another; the lengths of a rectangle inside within it, and the way round
 * a part within that; and a path wide enough for a finger.
 */
const keepsEasy = (scene: Scene, laid: LaidPlane, target: number): boolean =>
  (untapped(scene) ? measuresApart(laid.within.measures) : isEasy(laid, target)) &&
  insideFits(laid.within) &&
  (laid.within.told?.fits ?? true) &&
  (laid.within.path?.strips.every(({ box }) => Math.min(box.width, box.height) >= STRIP - 0.01) ??
    true);

/** Whether no band of a figure drawn to scale is tapped but beside its number's place. */
const untapped = ({ plane, plays }: Scene): boolean =>
  plane?.scaled === true && !(["walk", "write", "push"] as const).some((name) => plays.has(name));

/** Whether the band of every side, the inner ones too, is a finger's length. */
const isEasy = (laid: Pick<LaidPlane, "edges" | "inner">, target: number): boolean =>
  [...laid.edges, ...laid.inner].every((side) => side.reach >= target);

/**
 * The plane figure at the greatest scale at which it takes no more than the room given and the
 * figure, its bands, the lengths that keep a room and the ladybird on any corner stand within the
 * panel's width.
 */
function planeWithin(
  scene: Scene,
  plane: Plane,
  device: Device,
  s: PlaneSizes,
  width: number,
  top: number,
  low: boolean,
): LaidPlane {
  const size = LENGTH_SIZE[device];
  const half = s.target / 2;
  const ladybird = scene.plays.has("walk") ? LADYBIRD[device] : null;
  const round = boxAround(plane.corners, 0);
  const turns = clockwise(plane.corners) ? 1 : -1;
  const room = rooms(scene, plane, size);
  // On a figure clockwise on the screen its inside lies to the right of a side walked forward.
  const outOf = (side: { readonly from: Place; readonly to: Place }): Point => {
    const long = Math.hypot(side.to.x - side.from.x, side.to.y - side.from.y);
    return {
      x: (turns * (side.to.y - side.from.y)) / long,
      y: (-turns * (side.to.x - side.from.x)) / long,
    };
  };
  const offBy = (out: Point, gap: number, taken: Size): Point => {
    const off = gap + (Math.abs(out.x) * taken.width) / 2 + (Math.abs(out.y) * taken.height) / 2;
    return { x: out.x * off, y: out.y * off };
  };
  // Each length's middle from its side's middle: outward, by the room it takes that way.
  const offs = plane.sides.map((side, i) =>
    offBy(outOf(side), LABEL_GAP, room[i] ?? { width: 0, height: 0 }),
  );
  // A run's length stands past its line, so farther out than a side's.
  const runs = plane.runs.map((run) => {
    const from = (plane.sides[(run.sides[0] as number) - 1] as Plane["sides"][number]).from;
    const last = run.sides[run.sides.length - 1] as number;
    const to = (plane.sides[last - 1] as Plane["sides"][number]).to;
    const out = outOf({ from, to });
    const taken = {
      width: wordsWidth(lengthWords(run.length, plane.unit), size),
      height: size,
    };
    // Where its sides have lengths of their own, the line stands past them.
    const own = run.sides.map((side) => {
      const { width, height } = room[side - 1] ?? { width: 0, height: 0 };
      return Math.abs(out.x) * width + Math.abs(out.y) * height;
    });
    const line =
      LABEL_GAP + Math.max(...own.map((deep) => (deep > 0 ? deep + RUN.words + RUN.end / 2 : 0)));
    return { run, from, to, out, taken, line, off: offBy(out, line + RUN.words, taken) };
  });
  const pad = Math.max(half + 1, ladybird ?? 0);
  const spans = (way: "x" | "y"): Span[] => [
    ...plane.corners.map((corner) => ({ at: corner[way], before: pad, after: pad })),
    ...plane.sides.flatMap((side, i): Span[] => {
      const taken = room[i] ?? null;
      const off = (offs[i] as Point)[way];
      if (taken === null || (low && isSpare(scene, side))) return [];
      const reach = (way === "x" ? taken.width : taken.height) / 2;
      return [{ at: (side.from[way] + side.to[way]) / 2, before: reach - off, after: reach + off }];
    }),
    ...runs.map(({ from, to, taken, off }): Span => {
      const reach = (way === "x" ? taken.width : taken.height) / 2;
      const at = (from[way] + to[way]) / 2;
      return { at, before: reach - off[way], after: reach + off[way] };
    }),
    // The line beside a run ends past its corners, on a slanting side past the words too.
    ...runs.flatMap(({ from, to, out, line }) =>
      [from, to].map(
        (end): Span => ({
          at: end[way],
          before: RUN.end / 2 + 1 - out[way] * line,
          after: RUN.end / 2 + 1 + out[way] * line,
        }),
      ),
    ),
  ];
  const [across, down] = [spans("x"), spans("y")];
  // A panel too narrow for any figure still lays one, a pixel wide, so that no side has no length.
  const scale = Math.max(
    1 / round.width,
    Math.min(
      FIGURE[device].width / round.width,
      (low ? overOptions(plane, round.height) : FIGURE[device].height) / round.height,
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
  // Every side, the inner ones too, by its two ends: those that meet at an end share no area there.
  const all = [...plane.sides, ...plane.inner];
  const inset = (end: Place, far: Place): number =>
    Math.max(
      ...all.flatMap((side) => {
        const other = isAt(side.from, end) ? side.to : isAt(side.to, end) ? side.from : null;
        return other === null || isAt(other, far)
          ? []
          : [insetAt(at(end), at(far), at(other), half)];
      }),
    );
  const strip = (side: { readonly from: Place; readonly to: Place }) =>
    stripOf(
      at(side.from),
      at(side.to),
      inset(side.from, side.to),
      inset(side.to, side.from),
      s.target,
    );
  // The tutor shows the steps pushed on a staircase whose scene plays no push too.
  const steps = pushes(plane) ? stepsOf(plane) : plane.sides.map(() => null);
  const laidRuns = runs.map(({ run, from, to, out, taken, line, off }): LaidRun => {
    const [a, b] = [at(from), at(to)];
    const beside = (p: Point) => ({ x: p.x + out.x * line, y: p.y + out.y * line });
    const middle = { x: (a.x + b.x) / 2 + off.x, y: (a.y + b.y) / 2 + off.y };
    const label = boxAround([middle], 0);
    const words: Box = {
      x: label.x - taken.width / 2,
      y: label.y - taken.height / 2,
      ...taken,
    };
    const corners = [
      beside(a),
      beside(b),
      { x: words.x, y: words.y },
      { x: words.x + words.width, y: words.y + words.height },
    ];
    return {
      number: run.number,
      sides: run.sides,
      length: run.length,
      from: beside(a),
      to: beside(b),
      label: words,
      box: boxAround(corners, RUN.end / 2),
    };
  });
  const within = layWithin(scene, plane, at, size, device);
  const { labels, crowded } = labelled(
    plane.sides.map((side, i) => ({
      from: at(side.from),
      to: at(side.to),
      off: offs[i] as Point,
      room: room[i] ?? null,
      spare: isSpare(scene, side),
      twin: !scene.plays.has("write") && isTwinGiven(plane, side),
    })),
    plane.inner.map((side) => ({ from: at(side.from), to: at(side.to) })),
    [...laidRuns.map((run) => run.box), ...(within.told === null ? [] : [within.told.box])],
    { x: s.edge, y: top, width: width - 2 * s.edge, height: last(down) - first(down) },
  );
  const edges = plane.sides.map(
    (side, i): LaidEdge => ({
      number: side.number,
      length: side.length,
      ticks: side.ticks,
      step: steps[i] ?? null,
      from: at(side.from),
      to: at(side.to),
      label: labels[i] as Box,
      ...strip(side),
    }),
  );
  const inner = plane.inner.map(
    (side): LaidInner => ({
      number: side.number,
      from: at(side.from),
      to: at(side.to),
      ...strip(side),
    }),
  );
  const figures: Drawn[] = [
    ...within.under,
    path("plane", outlineOf(corners)),
    ...within.over,
    ...inner.map((side) => path("line", line(side.from, side.to))),
    ...laidRuns.flatMap((run) => runFigures(run, size, plane.unit)),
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
  const holds = isEasy({ edges, inner }, s.target);
  const plays = (["walk", "write"] as const).filter((name) => scene.plays.has(name));
  const taps: readonly Tapped[] = plays.length === 0 && scene.plays.has("push") ? ["push"] : plays;
  // A side said by the short ones is tapped at its number's place, however short its band is.
  const measures = scene.plays.has("measure") && measuresApart(within.measures);
  return {
    corners,
    box: boxAround(corners, 0),
    edges,
    inner,
    runs: laidRuns,
    within,
    size,
    unit: plane.unit,
    taps: new Set(measures ? ["measure"] : holds ? taps : []),
    places: scene.plays.has("write"),
    ladybird,
    figures,
    pushed: { across: pushedOf("across"), down: pushedOf("down") },
    bottom: under + last(down),
    crowded,
  };
}

const isAt = (a: Place, b: Place): boolean => a.x === b.x && a.y === b.y;

/**
 * The band along the middle of a side, as far from each of its ends as the insets there ask, with
 * how long it runs and the box round it. A side too short for both insets keeps a sliver at its
 * middle, which no finger taps.
 */
function stripOf(
  from: Point,
  to: Point,
  before: number,
  after: number,
  width: number,
): Pick<LaidEdge, "band" | "reach" | "box"> {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const along = { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
  const kept = Math.max(long / 8, long - before - after);
  const start = Math.min(before, (long - kept) / 2);
  const strip = band(
    { x: from.x + along.x * start, y: from.y + along.y * start },
    { x: from.x + along.x * (start + kept), y: from.y + along.y * (start + kept) },
    width,
  );
  return { band: strip, reach: kept, box: boxAround(strip, 0) };
}

/** A side as its length is laid beside it: how far off its middle, and the room it takes, if any. */
interface Sided {
  readonly from: Point;
  readonly to: Point;
  readonly off: Point;
  readonly room: { readonly width: number; readonly height: number } | null;
  /** Whether its length may go unwritten, where no place of it is clear. */
  readonly spare: boolean;
  /** Whether an equal side's length stands in the picture, which one with no clear place would cover. */
  readonly twin: boolean;
}

/** Where a length is tried along its side, off its middle by these parts of the side. */
const ALONG = [0, 1 / 8, -1 / 8, 1 / 4, -1 / 4, 3 / 8, -3 / 8] as const;

/**
 * The room of each side's length: outward from its middle; where a ring along another side or a
 * length laid before it would cross it there, as in the notch of an inner corner, along the side as
 * far as it asks, then inside the figure; and at its middle where the figure is too small for any,
 * or, for a length that may go unwritten or that an equal side says, no room; and whether one lies
 * there over a side or a length. A length an equal side says is laid after the rest, so that it
 * takes no place of theirs.
 */
function labelled(
  sides: readonly Sided[],
  inner: readonly { readonly from: Point; readonly to: Point }[],
  taken: readonly Box[],
  within: Box,
): { readonly labels: readonly Box[]; readonly crowded: boolean } {
  const laid = new Map<Sided, Box>();
  let crowded = false;
  const order = [...sides.filter((side) => !side.twin), ...sides.filter((side) => side.twin)];
  for (const sided of order) {
    const { from, to, off, room, spare, twin } = sided;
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
      [...sides, ...inner].every((side) => clearOf(box, side)) &&
      [...taken, ...laid.values()].every(
        (other) => other.width === 0 || !overlap(spaced(box), other),
      );
    const [first] = tried as [Box];
    const none = spare || twin ? { ...first, width: 0, height: 0 } : first;
    const place = room === null ? undefined : tried.find(clear);
    crowded ||= room !== null && !spare && place === undefined;
    laid.set(sided, place ?? none);
  }
  return { labels: sides.map((side) => laid.get(side) as Box), crowded };
}

/** A box with a word's space on every side, so that two lengths side by side read as two. */
const spaced = (box: Box): Box => ({
  x: box.x - 5,
  y: box.y - 2,
  width: box.width + 10,
  height: box.height + 4,
});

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

/** A run's length beside its sides: a line from end to end with a stroke across each, and the words. */
function runFigures(run: LaidRun, size: number, unit: string | null): Drawn[] {
  const { from, to, label } = run;
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const half = {
    x: ((to.x - from.x) / long) * (RUN.end / 2),
    y: ((to.y - from.y) / long) * (RUN.end / 2),
  };
  const end = (p: Point) =>
    line({ x: p.x - half.y, y: p.y + half.x }, { x: p.x + half.y, y: p.y - half.x });
  const at = { x: label.x + label.width / 2, y: label.y + label.height / 2 };
  return [
    path("run", [line(from, to), end(from), end(to)].join(" ")),
    words("length", at.x, at.y, size, lengthWords(run.length, unit)),
  ];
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

/** What a state holds of the figure, and the side the learner chose for the next length. */
export interface PlaneHeld {
  readonly walked: readonly number[];
  readonly written: readonly (number | null)[];
  readonly pushed: readonly Way[];
  /** How many short sides each side round the part, or the figure, is said to be. */
  readonly measured?: readonly (number | null)[];
  /** The sides an option counts, by their parts; none where none is supposed. */
  readonly counted?: readonly string[];
  /**
   * The outer rectangle an option reckons with, its lengths and how many ends of the path it takes
   * in.
   */
  readonly outer?: Outer | null;
  /** The side chosen for the next length, by its number, or for the next number, by its part. */
  readonly chosen?: number | undefined;
  readonly said?: string | undefined;
}

/** An outer rectangle an option reckons with. */
export interface Outer {
  readonly lengths: readonly [number, number];
  readonly ends: Readonly<Record<Way, number>>;
}

/**
 * The outer rectangle of a supposition on a figure, as the panel lays it; null where the scene
 * holds none such.
 */
export function outerSupposed(scene: Scene, lengths: readonly [number, number]): Outer | null {
  const ends = scene.plane === null ? undefined : outerEnds(scene.plane, lengths);
  return ends === undefined ? null : { lengths, ends };
}

/**
 * The outer rectangle over the figure, and its two lengths where the outer ones stand, each beside
 * the first side of its way.
 */
function outerFigures(laid: LaidPlane, outer: Outer | null | undefined): Drawn[] {
  const box = outer ? outerOf(laid.within, outer.ends) : null;
  if (!outer || box === null) return [];
  const said = (length: number, across: boolean): Drawn[] => {
    const edge = laid.edges.find(
      (one) => (one.from.y === one.to.y) === across && one.label.width > 0,
    );
    return edge === undefined
      ? []
      : [
          placeAt("place-length written-in", edge),
          lengthAt("written", edge, laid.size, length, laid.unit),
        ];
  };
  const [across, down] = outer.lengths;
  return [
    rect("outer", box.x, box.y, box.width, box.height),
    ...said(across, true),
    ...said(down, false),
  ];
}

/** The place of a length: dashed while it is empty, plain once one is written there. */
const placeAt = (look: string, { label }: LaidEdge): Drawn =>
  rect(look, label.x, label.y, label.width, label.height, 6);

/**
 * What a state lays on the figure: under its outline, the rectangle its steps make once both ways
 * are pushed, the trail along the sides walked and the sides an option counts; over it, the steps
 * of each way pushed out, a ghost where each stood; on each side a learner says by the short ones,
 * its number; the outer rectangle an option reckons with; on a side the picture asks or leaves
 * blank, the length the learner wrote there, the "?" while none is, and, on a scene that plays
 * write, the length's place; and the ladybird at the corner she has come to, turned to the side
 * that leads on.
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
      ...[
        ...laid.edges.map((edge) => ({ ...edge, id: edgePart(edge.number) })),
        ...laid.inner.map((side) => ({ ...side, id: innerPart(side.number) })),
      ]
        .filter((side) => held.counted?.includes(side.id))
        .map((side) => path("side-counted", line(side.from, side.to))),
    ],
    over: [
      ...pushedFigures(laid, held.pushed),
      // The tutor alone lays the numbers where the scene plays no measure, so no place waits for
      // one.
      ...((held.measured ?? []).length === 0
        ? []
        : measureFigures(
            laid.within.measures,
            held.measured ?? [],
            laid.size,
            held.said,
            "learner",
          )),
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
      ...outerFigures(laid, held.outer),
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
 * covers what the learner wrote there; the steps of the ways it pushes; how many short sides each
 * side is; and the lengths of the rectangles inside the picture leaves blank.
 */
export function planeShown(
  laid: LaidPlane,
  lengths: readonly { readonly side: number; readonly length: number }[],
  pushed: readonly Way[],
  shorts: readonly number[] = [],
  inside = false,
): Drawn[] {
  return [
    ...pushedFigures(laid, pushed, " shown"),
    ...(shorts.length === 0
      ? []
      : measureFigures(laid.within.measures, shorts, laid.size, undefined, "told")),
    ...(inside ? insideShown(laid.within, laid.size, laid.unit) : []),
    ...lengths.flatMap(({ side, length }): Drawn[] => {
      const edge = laid.edges[side - 1];
      if (edge === undefined || edge.label.width === 0) return [];
      return [placeAt("told-room", edge), lengthAt("told", edge, laid.size, length, laid.unit)];
    }),
  ];
}
