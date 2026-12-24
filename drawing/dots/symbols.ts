// Where the panel of dots lays a text of digits and signs, in CSS pixels, from the scene and the
// width alone: the symbols side by side in one line, centred, each digit the seven places of a
// digital clock on a block one step wide and two high, each sign narrower, its sticks shorter, on
// the digits' middle line, a minus as a plus with no upright stick where a stick goes across the
// text; every place with its stick and the band a tap and a mark are read
// against — a digit's bands as a lattice's, their corners cut where two meet, a sign's sharing its
// square or its line —; the step the largest whole four the panel's room holds, and the device's
// most. Which places hold a stick at a state, which stick is lifted and which empty places are then
// drawn dashed, what a tap means and over which texts the learner's undo and reset stand are
// worked out here too. Nothing here names the DOM.

import {
  given,
  type Layout as Lying,
  placePart,
  type TextSymbol,
} from "../../kinds/dots/digits.js";
import type { Move } from "../../kinds/dots/kind.js";
import type { Scene } from "../../kinds/dots/scene.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn } from "../line/shapes.js";
import {
  BAND_END,
  bandOf,
  HALF,
  placeFigures,
  type Span,
  STICK_END,
  shareOf,
  stepOf,
  tapsAt,
} from "./sticks.js";

/**
 * The most a digit's step may be, its sticks 8 shorter: on a phone one digit 88 across and 176
 * high, its sticks 80 long, which leaves the box under it on a phone's screen; on an iPad 144 and
 * 288.
 */
export const TEXT_MOST: Readonly<Record<Device, number>> = { phone: 88, ipad: 144 };

/** A sign's width, and the room between two symbols, as shares of a digit's step. */
const SIGN = 0.8;
const GAP = 0.1;

/** A place of a symbol as it is laid. */
export interface LaidSpot extends Span {
  /** Its part, `s1:top`. */
  readonly part: string;
  /** Its symbol, by its index in the text, and its name there. */
  readonly symbol: number;
  readonly place: string;
  /** Whether a stick lies there as the text gives it. */
  readonly given: boolean;
  /** What a tap and a mark are read against: a band, or a sign's share of its square. */
  readonly outline: readonly (readonly Point[])[];
  readonly box: Box;
}

/** A symbol as it is laid: its part, its digit or sign, its number, its box and its places. */
export interface LaidSymbol {
  readonly id: string;
  readonly char: string;
  readonly number: number | null;
  readonly box: Box;
  readonly spots: readonly LaidSpot[];
}

export interface LaidText {
  /** A digit's step: its width between its sticks, half its height. */
  readonly step: number;
  /** A stick's thickness and its end's gap from its point. */
  readonly thick: number;
  readonly end: number;
  /** The box round every symbol's places and bands. */
  readonly box: Box;
  readonly symbols: readonly LaidSymbol[];
  /** Every place, symbol by symbol, each digit's top to bottom, the left first. */
  readonly spots: readonly LaidSpot[];
  /** Whether a stick goes from any symbol to any other. */
  readonly across: boolean;
  /** Where the text's room ends. */
  readonly bottom: number;
}

/** What the panel gives a text: the room for a drawing, its edge, and the device's sizes. */
export interface TextRoom {
  readonly room: { readonly width: number; readonly height: number };
  readonly edge: number;
  readonly most: number;
  readonly thick: number;
}

/**
 * The largest step at which a text of so many digits and signs lies within a width, bands and all:
 * a digit takes its step and a band's width, a sign `SIGN` of the step, and the room between two
 * symbols `GAP` of it; below a step of 40 the bands narrow with it. Not past a height two steps
 * fill, nor the device's most.
 */
export function stepFor(
  counts: { readonly digits: number; readonly signs: number },
  wide: number,
  high: number,
  most: number,
): number {
  const { digits, signs } = counts;
  const gaps = Math.max(0, digits + signs - 1) * GAP;
  const full = (wide - 2 * HALF * digits) / (digits + SIGN * signs + gaps);
  const raw = full >= 40 ? full : wide / (digits * (1 + (2 * HALF) / 40) + SIGN * signs + gaps);
  return stepOf(Math.max(1, Math.min(most, high / 2, raw)));
}

/** A digit's places, each by its two points: steps across and down from its top left. */
const DIGIT: Readonly<Record<string, readonly [number, number, number, number]>> = {
  top: [0, 0, 1, 0],
  "upper-left": [0, 0, 0, 1],
  "upper-right": [1, 0, 1, 1],
  middle: [0, 1, 1, 1],
  "lower-left": [0, 1, 0, 2],
  "lower-right": [1, 1, 1, 2],
  bottom: [0, 2, 1, 2],
};

/** A spot from its span and the polygons it is read in. */
function spotOf(
  symbol: TextSymbol,
  index: number,
  place: string,
  given: readonly string[],
  span: Span,
  outline: readonly (readonly Point[])[],
): LaidSpot {
  return {
    ...span,
    part: placePart(symbol, place),
    symbol: index,
    place,
    given: given.includes(place),
    outline,
    box: boxAround(outline.flat(), 0),
  };
}

/**
 * The places of a sign within its square of `t` about a centre: a plus's two sticks cross there,
 * its square cut along its diagonals, the left and right triangles the stick across, the top and
 * bottom the upright, and so does a minus with a place for that stick; any other minus's stick
 * across holds a band's width; an equals's two sticks lie a
 * quarter of the square from the middle, each band reaching from the middle line out.
 */
function signSpans(
  { char, places }: Pick<TextSymbol, "char" | "places">,
  c: Point,
  t: number,
  half: number,
): { place: string; span: Span; outline: Point[][] }[] {
  const h = t / 2;
  const across = (y: number): Span => ({
    from: { x: c.x - h, y },
    to: { x: c.x + h, y },
    across: true,
  });
  const rect = (y0: number, y1: number): Point[] => [
    { x: c.x - h, y: y0 },
    { x: c.x + h, y: y0 },
    { x: c.x + h, y: y1 },
    { x: c.x - h, y: y1 },
  ];
  if (places.includes("upright")) {
    const [l, r, top, bottom] = [c.x - h, c.x + h, c.y - h, c.y + h];
    return [
      {
        place: "across",
        span: across(c.y),
        outline: [
          [{ x: l, y: top }, c, { x: l, y: bottom }],
          [{ x: r, y: top }, { x: r, y: bottom }, c],
        ],
      },
      {
        place: "upright",
        span: { from: { x: c.x, y: top }, to: { x: c.x, y: bottom }, across: false },
        outline: [
          [{ x: l, y: top }, { x: r, y: top }, c],
          [{ x: l, y: bottom }, c, { x: r, y: bottom }],
        ],
      },
    ];
  }
  if (char === "-") {
    return [{ place: "across", span: across(c.y), outline: [rect(c.y - half, c.y + half)] }];
  }
  const d = t / 4;
  return [
    { place: "upper", span: across(c.y - d), outline: [rect(c.y - d - half, c.y)] },
    { place: "lower", span: across(c.y + d), outline: [rect(c.y, c.y + d + half)] },
  ];
}

/**
 * The text of a scene laid from a height down within a panel of a width, centred; null on a scene
 * with none.
 */
export function layText(
  scene: Pick<Scene, "digits">,
  r: TextRoom,
  width: number,
  top: number,
): LaidText | null {
  const { digits } = scene;
  if (digits === null) return null;
  // The table of digits is the kind's: the sticks as the text gives them come from it.
  const sticks = given(digits);
  const signs = digits.symbols.filter((symbol) => symbol.number === null).length;
  const counts = { digits: digits.symbols.length - signs, signs };
  const wide = Math.min(r.room.width + 2 * HALF, width - 2 * r.edge);
  const step = stepFor(counts, wide, r.room.height, r.most);
  const share = shareOf(step);
  const half = HALF * share;
  const bandEnd = BAND_END * share;
  const gap = GAP * step;
  const t = SIGN * step;
  const widthOf = (symbol: TextSymbol) => (symbol.number === null ? t : step + 2 * half);
  const span =
    digits.symbols.reduce((sum, symbol) => sum + widthOf(symbol), 0) +
    gap * (digits.symbols.length - 1);
  const y0 = top + half;
  let x = (width - span) / 2;
  const symbols = digits.symbols.map((symbol, index): LaidSymbol => {
    const left = x;
    x += widthOf(symbol) + gap;
    const held = sticks[index] ?? [];
    const spots =
      symbol.number === null
        ? signSpans(symbol, { x: left + t / 2, y: y0 + step }, t, half).map((s) =>
            spotOf(symbol, index, s.place, held, s.span, s.outline),
          )
        : symbol.places.map((place) => {
            const [ax, ay, bx, by] = DIGIT[place] as readonly [number, number, number, number];
            const at = (i: number, j: number): Point => ({
              x: left + half + i * step,
              y: y0 + j * step,
            });
            const from = at(ax, ay);
            const across = ay === by;
            const band = bandOf(from, across, step, half, bandEnd);
            return spotOf(symbol, index, place, held, { from, to: at(bx, by), across }, [band]);
          });
    const box =
      symbol.number === null
        ? boxAround(
            spots.flatMap((s) => s.outline.flat()),
            0,
          )
        : { x: left, y: top, width: step + 2 * half, height: 2 * step + 2 * half };
    return { id: symbol.id, char: symbol.char, number: symbol.number, box, spots };
  });
  const height = 2 * step + 2 * half;
  return {
    step,
    thick: Math.min(r.thick, step * 0.15),
    end: STICK_END * share,
    box: { x: (width - span) / 2, y: top, width: span, height },
    symbols,
    spots: symbols.flatMap((symbol) => symbol.spots),
    across: digits.across,
    bottom: top + height,
  };
}

/** Whether a tap moves a stick of a text: the scene plays move, and every band holds a finger. */
export const movesOn = (scene: Pick<Scene, "plays">, t: LaidText | null): boolean =>
  t !== null && scene.plays.has("move") && tapsAt(t.step);

/**
 * Whether the panel lays the learner's undo and reset over a scene: a text whose sticks the
 * learner moves, by the scene alone, so that the bar neither comes nor goes with the width. A text
 * whose sticks only the tutor lays takes none: its undo would take back the tutor's stick.
 */
export const undoes = (scene: Pick<Scene, "digits" | "plays">): boolean =>
  scene.digits !== null && scene.plays.has("move");

/** Whether a stick lies on a place at a state. */
const lies = (lying: Lying, spot: LaidSpot): boolean =>
  (lying[spot.symbol] ?? []).includes(spot.place);

/**
 * Whether a stick lifted may go to a place, by the symbols of the two: of one number, or, where a
 * stick goes across the text, of any but an equals; to none while none is lifted.
 */
function goesTo(t: LaidText, lifted: string | undefined, spot: LaidSpot): boolean {
  const from = t.spots.find((s) => s.part === lifted);
  if (from === undefined) return false;
  const to = t.symbols[spot.symbol] as LaidSymbol;
  if (t.across) return to.char !== "=";
  const number = t.symbols[from.symbol]?.number ?? null;
  return number !== null && to.number === number;
}

/**
 * The figures of a text at a state: the stick lifted on a violet disc; a stick on each place that
 * holds one; and, while a stick is lifted, every empty place it may go to dashed. Where an option's
 * sticks are supposed moved, those lie in the look of a supposition, and a ghost where each lay.
 */
export function textFigures(
  t: LaidText,
  lying: Lying,
  lifted: string | undefined,
  supposed = false,
): Drawn[] {
  const disc = t.spots
    .filter((spot) => spot.part === lifted && lies(lying, spot))
    .map((spot) =>
      circle(
        "lifted",
        (spot.from.x + spot.to.x) / 2,
        (spot.from.y + spot.to.y) / 2,
        (t.step - 2 * t.end) / 2 + t.thick,
      ),
    );
  const sticks = t.spots.flatMap((spot) => {
    const holds = lies(lying, spot);
    const figures = placeFigures(t, spot, holds);
    if (supposed && holds !== spot.given) {
      return figures.map((one) => ({ ...one, look: `${one.look} supposed` }));
    }
    return holds || goesTo(t, lifted, spot) ? figures : [];
  });
  return [...disc, ...sticks];
}

/** What a tap on a text lands on: a stick it lifts or puts back, or an empty place it moves one to. */
export interface TextTarget {
  readonly id: string;
  readonly box: Box;
  readonly shape: readonly Point[];
  readonly move?: Move;
  readonly lift?: string;
  readonly refused?: string;
}

/**
 * What a tap on a plus or a minus does where a stick goes across the text. The sign is one target,
 * its whole square: a plus gives its upright stick, which leaves a minus, as the stick across alone
 * would leave no sign; a minus takes the stick lifted, which makes a plus, and gives none, since its
 * stick is its last.
 */
function signTarget(t: LaidText, symbol: LaidSymbol, lying: Lying, lifted: string | undefined) {
  const [across, upright] = symbol.spots as readonly [LaidSpot, LaidSpot];
  const square = { box: symbol.box, shape: cornersOf(symbol.box) };
  const empty = [upright, across].find((spot) => !lies(lying, spot));
  if (empty === undefined) return { id: upright.part, ...square, lift: upright.part };
  return lifted !== undefined && goesTo(t, lifted, empty)
    ? { id: empty.part, ...square, move: { move: { from: lifted, to: empty.part } } }
    : { id: symbol.id, ...square, refused: "last-stick" };
}

const cornersOf = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

/**
 * What a tap may land on in a text, in the keys' order: every stick of a digit, symbol by symbol,
 * each digit's top to bottom, which a tap lifts, or puts back where it is the one lifted, a tap on
 * another lifting that one instead; then, while a stick is lifted, every empty place of its number
 * in the same order, a tap on which moves the stick there. The empty places come after every
 * stick, so a stick lifted or put back leaves each stick at its place in the keys' order, and the
 * cursor on the stick it lifted. A sign's sticks take no tap: none of them moves. Where a stick goes
 * across the text the empty places are every digit's, and each sign is a target after them: a plus
 * or a minus as signTarget says, an equals saying that its sticks stay. None where the scene plays
 * no move, or a band is shorter than a finger.
 */
export function textTargets(
  scene: Pick<Scene, "plays">,
  t: LaidText | null,
  lying: Lying,
  lifted: string | undefined,
): TextTarget[] {
  if (t === null || !movesOn(scene, t)) return [];
  const digits = t.spots.filter((spot) => (t.symbols[spot.symbol]?.number ?? null) !== null);
  const at = (spot: LaidSpot) => ({
    id: spot.part,
    box: spot.box,
    shape: spot.outline[0] as readonly Point[],
  });
  const sticks = digits.filter((spot) => lies(lying, spot));
  const empty = digits.filter((spot) => !lies(lying, spot) && goesTo(t, lifted, spot));
  const signs = t.across ? t.symbols.filter((symbol) => symbol.number === null) : [];
  return [
    ...sticks.map((spot) => ({ ...at(spot), lift: spot.part })),
    ...empty.map((spot) => ({
      ...at(spot),
      move: { move: { from: lifted as string, to: spot.part } },
    })),
    ...signs.map((symbol) =>
      symbol.char === "="
        ? { id: symbol.id, box: symbol.box, shape: cornersOf(symbol.box), refused: "equals-stays" }
        : signTarget(t, symbol, lying, lifted),
    ),
  ];
}
