// What a picture of half circles is once it is laid, on a figure of squared paper or on a line, and
// the plane geometry both share: a half circle as the points of its arc, close enough to be round.
import type { Arcs, HalfCircle } from "../../kinds/dots/arcs.js";
import type { Arc, Halves, HalvesSide } from "../../kinds/dots/halves.js";
import type { RoundsGoal, RoundsSupposed, Turned } from "../../kinds/dots/rounds.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { SumLine } from "./under.js";

/** How many straight steps an arc of half a circle is drawn by. */
const STEPS = 32;

/** The least side of a target, and of one a finger lands in with ease. */
export const FINGER = 24;
export const EASE = 28;

/**
 * A half circle on a line: from the end the line comes from to the other, going out the way given,
 * both ways of one pixel's length.
 */
export function halfArc(middle: Point, radius: number, along: Point, out: Point): Point[] {
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const turn = (Math.PI * i) / STEPS;
    const [cos, sin] = [Math.cos(turn) * radius, Math.sin(turn) * radius];
    return {
      x: middle.x - along.x * cos + out.x * sin,
      y: middle.y - along.y * cos + out.y * sin,
    };
  });
}

/** Words in the middle of a box. */
export const wordsIn = (look: string, box: Box, size: number, said: string): Drawn =>
  words(look, box.x + box.width / 2, box.y + box.height / 2, size, said);

/** The box words take round a point. */
export const wordsBox = (at: Point, size: number, said: string): Box => {
  const width = wordsWidth(said, size);
  return { x: at.x - width / 2, y: at.y - size / 2, width, height: size };
};

/** What a state holds of the picture, with an option's reading of it and the part chosen. */
export interface RoundsHeld {
  readonly turned: Turned;
  readonly supposed: RoundsSupposed | null;
  readonly chosen: string | undefined;
}

/** A half circle on a side of the figure: the disc's half, and where a finger taps it. */
export interface LaidHalf {
  readonly id: string;
  readonly one: HalfCircle;
  readonly middle: Point;
  /** The way the sheet's side runs, clockwise, and the way the half circle goes. */
  readonly along: Point;
  readonly out: Point;
  readonly radius: number;
  readonly points: readonly Point[];
  readonly target: Box;
}

export interface LaidArcs {
  readonly of: "arcs";
  readonly arcs: Arcs;
  readonly goal: RoundsGoal | null;
  /** The length of a square's side, or of one unit of a triangle's. */
  readonly cell: number;
  /** The figure without its half circles, and the lines of the paper behind it. */
  readonly corners: readonly Point[];
  readonly grid: readonly (readonly [Point, Point])[];
  readonly bulges: readonly LaidHalf[];
  readonly hollows: readonly LaidHalf[];
  readonly type: number;
  /** The lengths of a triangle's legs, each in its place. */
  readonly lengths: readonly { readonly box: Box; readonly words: string }[];
  readonly sum: SumLine | null;
  readonly taps: ReadonlySet<"fit" | "shift" | "arc">;
  readonly bottom: number;
}

/** Where the length of a half circle is written past its top, and the room of it. */
export interface LaidLabel {
  readonly part: string;
  readonly box: Box;
}

export interface LaidBar {
  readonly side: HalvesSide;
  /** The way straightened, as long as the half circles are, and the line of its sum under it. */
  readonly bar: Box;
  readonly sum: SumLine;
  readonly box: Box;
}

export interface LaidHalves {
  readonly of: "halves";
  readonly halves: Halves;
  readonly goal: RoundsGoal | null;
  /** One unit of the line in pixels, its left end and its height. */
  readonly unit: number;
  readonly left: number;
  readonly line: number;
  /** How far over the line and under it anything may stand. */
  readonly room: Readonly<Record<HalvesSide, number>>;
  readonly type: number;
  readonly labels: readonly LaidLabel[];
  readonly bars: readonly LaidBar[];
  readonly buttons: readonly { readonly id: string; readonly by: -1 | 1; readonly box: Box }[];
  readonly sum: SumLine | null;
  readonly taps: ReadonlySet<"fit" | "shift" | "arc">;
  readonly bottom: number;
}

export type LaidRounds = LaidArcs | LaidHalves;

/** Which way a side's half circles go on the screen: up, or down. */
export const wayOf = (side: HalvesSide): -1 | 1 => (side === "above" ? -1 : 1);

/** The points of a half circle on its piece of the line. */
export function arcLaid(laid: Pick<LaidHalves, "unit" | "left" | "line">, arc: Arc): Point[] {
  const middle = { x: laid.left + ((arc.from + arc.to) / 2) * laid.unit, y: laid.line };
  const radius = ((arc.to - arc.from) / 2) * laid.unit;
  return halfArc(middle, radius, { x: 1, y: 0 }, { x: 0, y: wayOf(arc.side) });
}
