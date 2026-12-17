// How a line of gears is drawn, worked out with no DOM: where each gear stands on the stage — a row
// whose pitch fills the stage up to a most, or a column from the bottom, a gear apart after a gap
// of its own —, the size of its teeth and hub, the teeth by its pitch, meshing with the next; what
// each gear shows — its colour, its letter or the "?" a goal asks, the way marked on its hub, the
// driver's arrow round its rim or its knob —; and the panel of ways under the gears, its cells and
// their signs, a way a lesson's step hides left out of its cell, the panel hidden whole taking no
// room. Figures are given in the stage's pixels, each naming the class of the look that
// paints it.
import { type Driven, type Way, wayPart } from "../../kinds/line/gears.js";
import type { Line } from "../../kinds/line/line.js";
import type { Color } from "../../kinds/line/things.js";
import type { Box, Point } from "../frame.js";
import type { Layout } from "./layout.js";
import type { GearsShown } from "./picture.js";
import { circle, type Drawn, path, rect, words } from "./shapes.js";
import { wordsWidth } from "./words.js";

/**
 * The gears' sizes: the greatest pitch, the room kept from the stage's sides for the end gears' rings, the teeth's reach past
 * the pitch circle and the room under them, as shares of the pitch, the room a gear apart keeps from
 * the next, the hub as a share of the pitch, and the room above and under the gears for the marks'
 * rings, the driver's arrow, the numbers and a path's numbers under them.
 */
export const GEAR = {
  most: 56,
  edge: 12,
  addendum: 0.07,
  clearance: 1,
  apart: 12,
  hub: 0.3,
  above: 18,
  under: 32,
} as const;

/** A cell of the panel of ways, its sign's side, and the room above, between and under the panel. */
export const WAY = { width: 46, height: 40, sign: 32, gap: 8, bottom: 10, edge: 5 } as const;

/** The ways in the panel's order, left to right. */
export const PANEL: readonly Way[] = ["clockwise", "anticlockwise", "still"];

/** A gear's sizes at a pitch: the radius of its teeth's tips, of their roots and of its hub, and its count of teeth. */
export interface GearSize {
  readonly pitch: number;
  readonly outer: number;
  readonly root: number;
  readonly hub: number;
  readonly teeth: number;
}

/**
 * The count of teeth of a gear at a pitch: a tooth about 10 CSS px along the pitch circle, a
 * multiple of four, so that a gear's tooth that points to a neighbour in a row or a column points
 * to a gap of it once every other gear is turned half a tooth; at least eight.
 */
export const teethOf = (pitch: number): number =>
  4 * Math.max(2, Math.round((Math.PI * pitch) / 40));

/** A gear's sizes at a pitch: the tips reach past half the pitch, the roots clear the next's tips. */
export function gearSize(pitch: number): GearSize {
  const reach = GEAR.addendum * pitch;
  return {
    pitch,
    outer: pitch / 2 + reach,
    root: pitch / 2 - reach - GEAR.clearance,
    hub: GEAR.hub * pitch,
    teeth: teethOf(pitch),
  };
}

/**
 * The panel of ways under the gears: the hairline above it, the ways it lays and their cells, each
 * where it lies with all three laid, and the box round the three.
 */
export interface WaysLaid {
  readonly rule: { readonly y: number; readonly from: number; readonly to: number };
  /** The ways laid, in the panel's order, each in the cell of the same index. */
  readonly ways: readonly Way[];
  readonly cells: readonly Box[];
  readonly box: Box;
  readonly bottom: number;
}

/** The panel of ways on a stage of a width, from a height down: the cells side by side, centred. */
export function waysLayout(width: number, top: number): WaysLaid {
  const ruleY = top + WAY.gap;
  const y = ruleY + WAY.gap;
  const whole = PANEL.length * WAY.width;
  const x = (width - whole) / 2;
  const cells = PANEL.map((_, i) => ({
    x: x + i * WAY.width,
    y,
    width: WAY.width,
    height: WAY.height,
  }));
  return {
    rule: { y: ruleY, from: WAY.edge + 7, to: width - WAY.edge - 7 },
    ways: PANEL,
    cells,
    box: { x, y, width: whole, height: WAY.height },
    bottom: y + WAY.height + WAY.bottom,
  };
}

/**
 * The panel of ways with only the ways a lesson's step shows: each in its own cell, the others'
 * left empty; none where it shows no way.
 */
export function shownWays(laid: WaysLaid, shown: readonly Way[]): WaysLaid | undefined {
  const kept = laid.ways.flatMap((way, i) =>
    shown.includes(way) ? [{ way, cell: laid.cells[i] as Box }] : [],
  );
  if (kept.length === 0) return undefined;
  return { ...laid, ways: kept.map((k) => k.way), cells: kept.map((k) => k.cell) };
}

/** The panel of ways as a part. */
export const WAYS = "ways";

/** The part of a way of the panel, by the way's index in it. */
export const panelPart = (index: number): string => wayPart(PANEL[index] as Way);

/**
 * The gears of a line where they stand: each gear's centre, their size, the stage's height, where
 * the gears' room ends above the panel, and the panel.
 */
export interface GearsLaid {
  readonly centres: readonly Point[];
  readonly size: GearSize;
  readonly height: number;
  readonly above: number;
  readonly ways: WaysLaid;
}

/**
 * Where a line's gears stand on a stage of a width: a row whose pitch fills the stage, less its
 * edges and the gaps of gears apart, up to `GEAR.most`, the row centred; or a column at the most
 * pitch, its first gear at the bottom, in the stage's middle. A gear apart from the next keeps
 * `GEAR.apart` more from it, so their teeth do not meet. The panel of ways lies under the gears.
 */
export function gearsLayout(line: Line, width: number): GearsLaid {
  const n = line.places;
  const apart = new Set(line.gears?.apart ?? []);
  const gaps = apart.size;
  const upright = line.vertical;
  const spare = upright
    ? GEAR.most
    : (width - 2 * GEAR.edge - gaps * GEAR.apart) / (n + 2 * GEAR.addendum);
  const size = gearSize(Math.max(0, Math.min(GEAR.most, spare)));
  // Each gear's distance from the first along the row or up the column.
  const offsets: number[] = [];
  let along = 0;
  for (let i = 0; i < n; i++) {
    offsets.push(along);
    along += size.pitch + (apart.has(line.first + i) ? GEAR.apart : 0);
  }
  const span = offsets.at(-1) ?? 0;
  let centres: Point[];
  let bottom: number;
  if (upright) {
    const y0 = GEAR.above + size.outer + span;
    centres = offsets.map((off) => ({ x: width / 2, y: y0 - off }));
    bottom = y0 + size.outer + GEAR.under;
  } else {
    const y = GEAR.above + size.outer;
    const x0 = (width - span) / 2;
    centres = offsets.map((off) => ({ x: x0 + off, y }));
    bottom = y + size.outer + GEAR.under;
  }
  const ways = waysLayout(width, bottom);
  return { centres, size, height: ways.bottom, above: bottom, ways };
}

const round = (v: number): number => Math.round(v * 100) / 100;
const at = (c: Point, r: number, a: number): Point => ({
  x: c.x + r * Math.cos(a),
  y: c.y + r * Math.sin(a),
});
const pt = (p: Point): string => `${round(p.x)} ${round(p.y)}`;

/**
 * A gear's outline as an SVG path's data: its teeth round a centre, each a trapezium from the roots
 * to the tips, the first centred on the angle `phase`, the roots joined by arcs.
 */
export function gearOutline(
  centre: Point,
  outer: number,
  root: number,
  teeth: number,
  phase: number,
): string {
  const tau = (2 * Math.PI) / teeth;
  const base = 0.27 * tau;
  const tip = 0.14 * tau;
  const [R, r] = [round(outer), round(root)];
  const parts: string[] = [`M ${pt(at(centre, root, phase - base))}`];
  for (let k = 0; k < teeth; k++) {
    const a = phase + k * tau;
    parts.push(
      `L ${pt(at(centre, outer, a - tip))}`,
      `A ${R} ${R} 0 0 1 ${pt(at(centre, outer, a + tip))}`,
      `L ${pt(at(centre, root, a + base))}`,
      `A ${r} ${r} 0 0 1 ${pt(at(centre, root, a + tau - base))}`,
    );
  }
  parts.push("Z");
  return parts.join(" ");
}

/**
 * The angle a gear's first tooth points to, by its index along the line: every other gear is
 * turned half a tooth, so that a tooth meets a gap of its neighbour, along a row as up a column.
 */
export const phaseOf = (index: number, teeth: number): number => (index % 2) * (Math.PI / teeth);

/**
 * A curved arrow round a centre at a radius, from one angle to another, the way it turns — on the
 * screen, an angle growing turns clockwise —, its head at the end: the arc's stroke in the look,
 * the head filled in `<look>-head`.
 */
export function arrow(
  look: string,
  centre: Point,
  r: number,
  from: number,
  to: number,
  head: number,
): Drawn[] {
  const sign = to >= from ? 1 : -1;
  // The head's base stands on the arc a head's length before its tip, square to the arc, so that a
  // head on a small arc still points along it; the arc ends under the head.
  const base = to - (sign * head) / r;
  const large = Math.abs(base - from) > Math.PI ? 1 : 0;
  const R = round(r);
  const arc = `M ${pt(at(centre, r, from))} A ${R} ${R} 0 ${large} ${sign > 0 ? 1 : 0} ${pt(at(centre, r, base + (sign * head * 0.3) / r))}`;
  const half = head * 0.5;
  const tipD = `M ${pt(at(centre, r, to))} L ${pt(at(centre, r + half, base))} L ${pt(at(centre, r - half, base))} Z`;
  return [path(look, arc), path(`${look}-head`, tipD)];
}

/**
 * The sign of a way about a point, as large as a box of a side: a curved arrow round three
 * quarters of a circle, its head at the top's left for clockwise and mirrored for anticlockwise;
 * still, a pause's two bars, about the middle or, where `flank` is given, that far out to either
 * side, leaving the middle to a letter.
 */
export function waySign(
  look: string,
  way: Way,
  centre: Point,
  side: number,
  flank?: number,
): Drawn[] {
  if (way === "still") {
    const height = side * 0.56;
    const width = Math.max(2.2, side * 0.13);
    const off = flank ?? side * 0.15;
    return [-1, 1].map((s) =>
      rect(
        `${look}-head`,
        centre.x + s * off - width / 2,
        centre.y - height / 2,
        width,
        height,
        width / 2,
      ),
    );
  }
  const r = side * 0.34;
  // The gap at the top, a little past it the way the arrow turns, the head coming up to it.
  const top = -Math.PI / 2;
  const [from, to] =
    way === "clockwise"
      ? [top + 0.45, top - 0.35 + 2 * Math.PI]
      : [top - 0.45, top + 0.35 - 2 * Math.PI];
  return arrow(look, centre, r, from, to, Math.max(5, side * 0.26));
}

/** The panel's sign of still: a small gear in outline with a pause's bars on it. */
export function stillSign(centre: Point, side: number): Drawn[] {
  const outer = side * 0.46;
  return [
    path("way-gear", gearOutline(centre, outer, outer * 0.74, 8, 0)),
    ...waySign("way-sign", "still", centre, side * 0.62),
  ];
}

/** The sign of a way in its cell of the panel, in the ink. */
export const panelSign = (way: Way, centre: Point): Drawn[] =>
  way === "still" ? stillSign(centre, WAY.sign) : waySign("way-sign", way, centre, WAY.sign);

/** What a gear shows beside its place. */
export interface GearShown {
  readonly at: Point;
  readonly size: GearSize;
  /** Its index along the line, by which it is turned to mesh. */
  readonly index: number;
  /** The side its post would stand out to, where the driver's arrow and knob go. */
  readonly free: Point;
  readonly color?: Color;
  /** Its letter, or the "?" of a goal that asks its way, on its hub; none where it has neither. */
  readonly glyph?: string;
  /** The way marked on it, in the marks' violet on its hub. */
  readonly mark?: Way;
  /** The way a supposition gives it, faded on its hub where no way is marked. */
  readonly supposed?: Way;
  /** The way the solver's answer lays on its hub, faded in the solver's green, over either. */
  readonly answer?: Way;
  /** Where it is the driver: its way, or null where the scene does not tell it. */
  readonly driver?: Driven | null;
}

/** The size a gear's letter or "?" is written at on its hub, smaller where a mark round it leaves less room. */
export function glyphSize(glyph: string, hub: number, marked: Way | undefined): number {
  const most = Math.min(18, Math.round(hub * 1.1));
  const room =
    marked === undefined
      ? 2 * hub - 6
      : marked === "still"
        ? 2 * (hub * 0.7 - 3)
        : 2 * (hub * 0.72 - 3);
  const width = wordsWidth(glyph, 1);
  return Math.max(8, Math.min(most, Math.floor(room / (width || 1))));
}

/**
 * A gear's figures, back to front: its toothed body in its colour, or the gears' own paint; its hub;
 * the driver's knob on the hub's edge, where its way is not told; the way marked, round the hub's
 * middle in the marks' violet, or still as a pause's bars — or, where none is marked, the way
 * supposed there, faded; the solver's answer in place of either, faded in its green; its letter or
 * "?" in the hub's middle; and the driver's arrow round its rim on its free side, in the ink, the
 * way it turns.
 */
export function gearFigures(gear: GearShown): Drawn[] {
  const { at: c, size } = gear;
  const body = gear.color === undefined ? "gear-body" : `gear-body p-${gear.color}`;
  const out: Drawn[] = [
    path(body, gearOutline(c, size.outer, size.root, size.teeth, phaseOf(gear.index, size.teeth))),
    circle("gear-hub", c.x, c.y, round(size.hub)),
  ];
  const free = Math.atan2(gear.free.y, gear.free.x);
  if (gear.driver === null) {
    const knob = at(c, size.hub, free);
    out.push(
      circle("gear-knob", round(knob.x), round(knob.y), round(Math.max(3.5, size.pitch * 0.1))),
    );
  }
  const shows = gear.answer ?? gear.mark ?? gear.supposed;
  if (shows !== undefined) {
    const flank = gear.glyph === undefined ? undefined : size.hub * 0.7;
    out.push(
      ...waySign(
        gear.answer !== undefined
          ? "turn-answer"
          : gear.mark === undefined
            ? "turn-supposed"
            : "turn-mark",
        shows,
        c,
        2 * size.hub * (shows === "still" ? 1 : 1.06),
        flank,
      ),
    );
  }
  if (gear.glyph !== undefined) {
    out.push(
      words(
        "gear-letter",
        round(c.x),
        round(c.y),
        glyphSize(gear.glyph, size.hub, shows),
        gear.glyph,
      ),
    );
  }
  if (gear.driver !== undefined && gear.driver !== null) {
    const span = (40 * Math.PI) / 180;
    const [from, to] =
      gear.driver === "clockwise" ? [free - span, free + span] : [free + span, free - span];
    out.push(...arrow("driver", c, size.outer + 5, from, to, 7));
  }
  return out;
}

/**
 * What each gear of a line shows at a state, by the layout: its place, colour and letter, the "?"
 * in place of the letter on the gear a goal asks the way of — the statement names that gear by it —,
 * the way marked and the way supposed, the way the solver's answer lays, and the driver's way or
 * its knob. None on a line with no gears.
 */
export function shownGears(
  shown: GearsShown | null,
  l: Layout,
  answered: ReadonlyMap<number, Way> = new Map(),
): GearShown[] {
  const size = l.gear;
  if (shown === null || size === undefined) return [];
  const { gears, marks, asked } = shown;
  return l.spots.map((spot, index) => {
    const look = gears.looks?.[index];
    const glyph = asked === spot.number ? "?" : look?.letter;
    const mark = marks.get(spot.number);
    const supposed = shown.supposed?.laid[index]?.way;
    const answer = answered.get(spot.number);
    return {
      at: spot.at,
      size,
      index,
      free: spot.normal,
      ...(look?.color === undefined ? {} : { color: look.color }),
      ...(glyph === undefined ? {} : { glyph }),
      ...(mark === undefined ? {} : { mark }),
      ...(supposed === undefined ? {} : { supposed }),
      ...(answer === undefined ? {} : { answer }),
      ...(gears.driver === spot.number ? { driver: gears.way } : {}),
    };
  });
}
