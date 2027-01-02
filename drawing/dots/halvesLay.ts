// A line with half circles on its pieces, laid on the panel of dots: one unit of it as long as the
// room allows for the highest half circle any place of its dividing points may make, and for each
// side's way straightened under it, which is longer than the line by half a π, so that no point
// moved moves the line; with the places of the lengths written and the buttons that move a point.
import { fraction, multiply } from "../../cores/arith.js";
import {
  type Arc,
  allArcs,
  arcsOf,
  type Dots,
  type Halves,
  type HalvesSide,
  halvesSides,
  sidesOf,
} from "../../kinds/dots/halves.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { piText } from "../../kinds/dots/pi.js";
import { LEFT_BUTTON, RIGHT_BUTTON } from "../../kinds/dots/roundsParts.js";
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { nameSize, wordsWidth } from "../line/words.js";
import { boxAt, Clear, TIGHT } from "./clear.js";
import { LENGTH_SIZE, lengthWords } from "./plane.js";
import {
  arcLaid,
  FINGER,
  type LaidBar,
  type LaidHalves,
  type LaidLabel,
  wayOf,
} from "./roundsForm.js";
import { laySum, sumRoom } from "./under.js";

/**
 * The room of the half circles, over a row of options and with nothing under them; lower beside the
 * ways straightened.
 */
const ROOM: Readonly<
  Record<Device, { readonly height: number; readonly over: number; readonly ways: number }>
> = {
  phone: { height: 220, over: 156, ways: 156 },
  ipad: { height: 320, over: 256, ways: 220 },
};
const WIDE: Readonly<Record<Device, number>> = { phone: 272, ipad: 520 };
const BUTTON: Readonly<Record<Device, Pick<Box, "width" | "height">>> = {
  phone: { width: 64, height: 36 },
  ipad: { width: 84, height: 44 },
};
const BETWEEN_BUTTONS = 20;
/** The way straightened: its thickness, and the room round it and under its sum. */
const BAR = 8;
const BAR_GAP = 6;
/**
 * The room round a length's words in their place, and how far past the top of its half circle it
 * stands.
 */
const PAD = { across: 4, down: 3 } as const;
const PAST = 3;
/** The room under a line with half circles above alone: its pieces' lengths, and its own. */
const rowsUnder = (type: number): number => 2 * type + 14;

/**
 * The longest a piece of a side may be: with points that move, all the line but one unit for each.
 */
function longest(halves: Halves, side: HalvesSide, shifts: boolean): number {
  const dots = halves.dots[side];
  if (dots === null) return 0;
  return shifts && dots.length > 0
    ? halves.length - dots.length
    : Math.max(...arcsOf(halves, halves.dots, side).map(({ from, to }) => to - from));
}

/**
 * The half circles whose lengths have a place by them: told, to be written, or taken by an option.
 */
function labelled(halves: Halves, plays: Scene["plays"]): Arc[] {
  return allArcs(halves, halves.dots).filter(
    ({ part, pi }) =>
      plays.has("suppose") || halves.told.includes(part) || (plays.has("arc") && pi.den === 1),
  );
}

type Placed = Pick<LaidHalves, "unit" | "left" | "line">;

/** The places of the lengths, each past the top of its half circle and clear of the others. */
function layLabels(
  halves: Halves,
  scene: Scene,
  at: Placed,
  type: number,
  width: number,
): LaidLabel[] {
  const clear = new Clear();
  for (const arc of allArcs(halves, halves.dots)) clear.line(arcLaid(at, arc));
  const boxed = scene.plays.has("arc") ? scene.box.map((pi) => fraction(pi)) : [];
  return labelled(halves, scene.plays).map((arc) => {
    // An option may take twice the length, or a whole piece of an odd one.
    const taken = scene.plays.has("suppose")
      ? [multiply(arc.pi, fraction(2)), fraction(11, 2)]
      : [];
    const said = [arc.pi, ...boxed, ...taken].map((pi) => wordsWidth(piText(pi), type));
    // A length to write is tapped in its place too, the one target of a half circle too small for
    // one.
    const least = scene.plays.has("arc") && !halves.told.includes(arc.part) ? FINGER : 0;
    const size = {
      width: Math.max(least, Math.ceil(Math.max(...said)) + 2 * PAD.across),
      height: Math.max(least, type + 2 * PAD.down),
    };
    const half = size.width / 2 + 1;
    const own = at.left + ((arc.from + arc.to) / 2) * at.unit;
    const middle = Math.min(width - half, Math.max(half, own));
    const top = ((arc.to - arc.from) / 2) * at.unit + PAST + size.height / 2;
    const places = Array.from({ length: 80 }, (_, i): Point => {
      return { x: middle, y: at.line + wayOf(arc.side) * (top + 3 * i) };
    });
    return { part: arc.part, box: boxAt(clear.take(places, size, TIGHT) as Point, size) };
  });
}

/** A piece's length as it is written. */
export interface LaidNumber {
  readonly at: Point;
  readonly size: number;
  readonly said: string;
}

/**
 * The pieces' lengths of a line with points on both sides: each in its half circle, or past the top
 * of one too low for it, and past the length in π that stands there, within a room.
 */
export function numbersLaid(
  halves: Halves,
  laid: Placed & Pick<LaidHalves, "room" | "labels" | "type">,
  dots: Dots,
): (LaidNumber & { readonly side: HalvesSide })[] {
  const { room, labels, type, unit } = laid;
  const clear = new Clear();
  for (const arc of allArcs(halves, dots)) clear.line(arcLaid(laid, arc));
  for (const { box } of labels) clear.box(box);
  return allArcs(halves, dots).map(({ side, from, to }) => {
    const said = String(to - from);
    const size = nameSize(said, (to - from) * unit - 1, type);
    const radius = ((to - from) * unit) / 2;
    const past = Array.from({ length: 80 }, (_, i) => radius + size / 2 + PAST + 3 * i);
    const places = [radius / 2 + 2, ...past.filter((by) => by + size / 2 <= room[side])];
    const x = laid.left + ((from + to) / 2) * unit;
    const at = clear.take(
      places.map((by) => ({ x, y: laid.line + wayOf(side) * by })),
      { width: wordsWidth(said, size), height: size },
    ) as Point;
    return { side, at, size, said };
  });
}

/**
 * How far from the line the pieces' lengths may stand on each side of a line with points on both:
 * as far as those of points that stand still do, and, where points move, as far as the lowest half
 * circle that holds no number of its own may push one.
 */
function numbersRoom(
  halves: Halves,
  plays: Scene["plays"],
  at: Placed,
  labels: readonly LaidLabel[],
  type: number,
): Record<HalvesSide, number> {
  const room = { above: Number.POSITIVE_INFINITY, below: Number.POSITIVE_INFINITY };
  const numbers = numbersLaid(halves, { ...at, room, labels, type }, halves.dots);
  const reach = (side: HalvesSide) => {
    const still = numbers
      .filter((one) => one.side === side)
      .map(({ at: { y }, size }) => Math.abs(y - at.line) + size / 2);
    const low = Math.min((longest(halves, side, true) / 2) * at.unit, 2 * type);
    return Math.max(...still, plays.has("shift") ? low + PAST + type + 6 : 0) + 1;
  };
  return { above: reach("above"), below: reach("below") };
}

/** Each side's way straightened under the picture, from one left end, with the line of its sum. */
function layBars(
  halves: Halves,
  unit: number,
  type: number,
  edge: number,
  width: number,
  top: number,
): LaidBar[] {
  const long = (halves.length * unit * Math.PI) / 2;
  const row = BAR_GAP + BAR + sumRoom(type) + 1;
  return sidesOf(halves.dots).map((side, i) => {
    const y = top + i * row + BAR_GAP;
    const bar = { x: (width - long) / 2, y, width: long, height: BAR };
    const sum = laySum(type, edge, width, y + BAR + 1);
    return {
      side,
      bar,
      sum,
      box: { x: edge, y, width: width - 2 * edge, height: BAR + sumRoom(type) + 1 },
    };
  });
}

export function layHalves(
  halves: Halves,
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
  hosted: boolean,
): LaidHalves {
  const { length, dots } = halves;
  const { plays } = scene;
  const shifts = plays.has("shift");
  const type = LENGTH_SIZE[on];
  const both = halvesSides.every((side) => (dots[side] ?? []).length > 0);
  const beside = both ? Math.ceil(wordsWidth(lengthWords(length, halves.unit), type)) + 10 : 0;
  const wide = Math.min(WIDE[on], width - 2 * (edge + 4));
  const high = halves.sum ? ROOM[on].ways : scene.box.length > 0 ? ROOM[on].over : ROOM[on].height;
  const [above, below] = halvesSides.map((side) => longest(halves, side, shifts) / 2) as [
    number,
    number,
  ];
  const unit = Math.min(
    (halves.sum ? (2 * wide) / Math.PI : wide) / length,
    (wide - beside) / length,
    high / (above + below),
  );
  const left = (width - length * unit - beside) / 2;
  const own = layLabels(halves, scene, { unit, left, line: 0 }, type, width);
  const numbers = both
    ? numbersRoom(halves, plays, { unit, left, line: 0 }, own, type)
    : { above: 0, below: 0 };
  // A side with no half circles has the pieces' lengths of the other by the line, and the line's
  // own.
  const rise = Math.max(
    dots.above === null ? rowsUnder(type) : above * unit + 2,
    numbers.above,
    ...own.map(({ box }) => 1 - box.y),
  );
  const fall = Math.max(
    dots.below === null ? rowsUnder(type) : below * unit + 2,
    numbers.below,
    ...own.map(({ box }) => box.y + box.height + 1),
  );
  const line = top + rise;
  const bars = halves.sum ? layBars(halves, unit, type, edge, width, line + fall) : [];
  const last = bars[bars.length - 1];
  const foot = last === undefined ? line + fall : last.box.y + last.box.height;
  const goal = scene.goal !== null && "rounds" in scene.goal ? scene.goal.rounds : null;
  const sums = plays.has("suppose") || (goal !== null && ("way" in goal || "compare" in goal));
  const under = foot + (sums ? sumRoom(type) : 0);
  const size = BUTTON[on];
  const shown = shifts && !hosted;
  const button = (by: -1 | 1, id: string) => ({
    id,
    by,
    box: {
      x: width / 2 + (by === -1 ? -size.width - BETWEEN_BUTTONS / 2 : BETWEEN_BUTTONS / 2),
      y: under + 8,
      ...size,
    },
  });
  return {
    of: "halves",
    halves,
    goal,
    unit,
    left,
    line,
    room: { above: rise, below: fall },
    type,
    labels: own.map(({ part, box }) => ({ part, box: { ...box, y: box.y + line } })),
    bars,
    buttons: shown ? [button(-1, LEFT_BUTTON), button(1, RIGHT_BUTTON)] : [],
    sum: sums ? laySum(type, edge, width, foot) : null,
    taps: new Set((["shift", "arc"] as const).filter((one) => plays.has(one))),
    bottom: shown ? under + 8 + size.height : under,
  };
}
