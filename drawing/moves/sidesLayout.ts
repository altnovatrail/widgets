// Where the panel of moves lays a river and a row of things turned over, in CSS pixels, from the
// scene and the width. The river has a bank on its left and one on its right, and on each every
// rider has a place of its own, so that nobody moves but those who cross; the boat lies at the one
// bank or the other with its seats side by side, and the pairs who may not be left together stand
// in a line under the river. The things stand in a row, in two where a phone is
// too narrow for one. Under either is the button that makes the move of those chosen, the undo and
// reset beside it.
import { type Bank, inMinutes } from "../../kinds/moves/boat.js";
import { ridersOf } from "../../kinds/moves/parts.js";
import type { BoatScene, ThingsScene } from "../../kinds/moves/scene.js";
import type { Box, Point } from "../frame.js";
import type { SidesScene } from "./sides.js";

/** The sizes of a river and of a row of things, in CSS px. */
export interface SidesSizes {
  /** The river with its banks: the widest it is laid and the least height; the largest rider. */
  readonly widest: number;
  readonly least: number;
  readonly face: number;
  /** The line of a rider's weight and of the seats it takes, and its type. */
  readonly tag: number;
  readonly tagSize: number;
  /** The widest seat, the height of the hull and the type of the load written on it. */
  readonly seat: number;
  readonly hull: number;
  readonly loadSize: number;
  /** The picture of each of two who may not be left together, and the sign between them. */
  readonly apart: number;
  /** The largest cell of a thing of the row, and the most things in one line. */
  readonly cell: number;
  readonly line: number;
  /** The room between the picture and the button under it. */
  readonly above: number;
}

/** The button of a move and what stands beside it. */
export interface LaidButton {
  readonly button: Box | null;
  readonly undo: Point | null;
}

export interface LaidRiver {
  readonly mode: "boat";
  readonly banks: Readonly<Record<Bank, Box>>;
  readonly river: Box;
  /** Every rider's place on each bank, its picture over its lines, and the picture's side. */
  readonly places: Readonly<Record<Bank, readonly Box[]>>;
  readonly face: number;
  /** The hull at each bank, and the width of a seat of it. */
  readonly hulls: Readonly<Record<Bank, Box>>;
  readonly seat: number;
  /** The pairs who may not be left together, each a picture, the sign and a picture, in one line. */
  readonly apart: readonly Box[];
}

export interface LaidThings {
  readonly mode: "things";
  readonly cells: readonly Box[];
}

export type LaidSides = (LaidRiver | LaidThings) & LaidButton;

/** The share of the river between its banks, and of it the most the boat takes. */
const RIVER = 0.42;
const BOAT = 0.72;
/** The room at the hull's two ends, and between it and a bank. */
const ENDS = 12;
const SHORE = 3;
/** The room round a pair under the river, and how much smaller the sign between the two is. */
const PAIR = 6;
export const SIGN = 0.7;
/** The least hull a load is written on. */
const LOADED = 78;

/**
 * How many lines a rider has under its picture: its weight, its minutes, and its seats where some
 * take more than one.
 */
export const tagsOf = ({ boat }: BoatScene): number =>
  [boat.carries !== null, inMinutes(boat), boat.riders.some(({ takes }) => takes > 1)].filter(
    Boolean,
  ).length;

/**
 * The pairs who may not be left together in one line in the middle, from a top, each picture as
 * large as given, or smaller where the panel is too narrow for them.
 */
function layPairs(
  { boat }: BoatScene,
  width: number,
  top: number,
  edge: number,
  most: number,
): readonly Box[] {
  const count = boat.apart.length;
  if (count === 0) return [];
  const room = (width - 2 * edge - (count - 1) * PAIR) / count;
  const side = Math.min(most, (room - 2 * PAIR) / (2 + SIGN));
  const wide = side * (2 + SIGN) + 2 * PAIR;
  const all = count * wide + (count - 1) * PAIR;
  return boat.apart.map((_, i) => ({
    x: (width - all) / 2 + i * (wide + PAIR),
    y: top,
    width: wide,
    height: side + 4,
  }));
}

function layRiver(
  scene: BoatScene,
  width: number,
  top: number,
  edge: number,
  s: SidesSizes,
): { laid: LaidRiver; bottom: number } {
  const all = Math.min(width - 2 * edge, s.widest);
  const left = (width - all) / 2;
  const middle = all * RIVER;
  const bank = (all - middle) / 2;
  const riders = ridersOf(scene);
  const columns = Math.min(2, riders.length);
  const lines = Math.ceil(riders.length / columns);
  const under = tagsOf(scene) * s.tag;
  // Two ways told by the minutes are to be seen whole with the river, every crossing in its line.
  const high = scene.ways !== null && inMinutes(scene.boat);
  const most = lines > 2 || high ? s.face * (high ? 0.78 : 0.9) : s.face;
  const face = Math.min(most, bank / 2 - 6);
  const cell = { width: bank / columns, height: face + under + 8 };
  const height = Math.max(s.least, lines * cell.height + 4);
  const box = (x: number, wide: number): Box => ({ x, y: top, width: wide, height });
  const banks = { near: box(left, bank), far: box(left + all - bank, bank) };
  const river = box(left + bank, middle);
  const first = top + (height - lines * cell.height) / 2;
  const placesOn = (x: number): Box[] =>
    riders.map((_, i) => ({
      x: x + (i % columns) * cell.width + 1,
      y: first + Math.floor(i / columns) * cell.height + 1,
      width: cell.width - 2,
      height: cell.height - 2,
    }));
  const { seats, carries } = scene.boat;
  const seat = Math.min(s.seat, (middle * BOAT - ENDS) / seats);
  const long = Math.max(seats * seat + ENDS, carries === null ? 0 : LOADED);
  const hull = (x: number): Box => ({
    x,
    y: top + (height + Math.max(face, seat) + s.hull) / 2 - s.hull,
    width: long,
    height: s.hull,
  });
  const shore = top + height;
  const apart = layPairs(scene, width, shore + PAIR, edge, s.apart);
  return {
    laid: {
      mode: "boat",
      banks,
      river,
      places: { near: placesOn(banks.near.x), far: placesOn(banks.far.x) },
      face,
      hulls: {
        near: hull(river.x + SHORE),
        far: hull(river.x + river.width - long - SHORE),
      },
      seat,
      apart,
    },
    bottom: apart[0] === undefined ? shore : apart[0].y + apart[0].height,
  };
}

function layThings(
  scene: ThingsScene,
  width: number,
  top: number,
  edge: number,
  s: SidesSizes,
): { laid: LaidThings; bottom: number } {
  const { count } = scene.things;
  const lines = Math.ceil(count / s.line);
  const across = Math.ceil(count / lines);
  const side = Math.min(s.cell, (width - 2 * edge) / across);
  const cells = Array.from({ length: count }, (_, i): Box => {
    const line = Math.floor(i / across);
    const there = Math.min(across, count - line * across);
    return {
      x: (width - there * side) / 2 + (i % across) * side,
      y: top + line * side,
      width: side,
      height: side,
    };
  });
  return { laid: { mode: "things", cells }, bottom: top + lines * side };
}

/**
 * The picture of a scene from a top and, under it, the button where a tap makes the move, laid by
 * `button` from the top it is given.
 */
export function laySides(
  scene: SidesScene,
  width: number,
  top: number,
  edge: number,
  s: SidesSizes,
  button: ((y: number) => LaidButton & { readonly bottom: number }) | null,
): { laid: LaidSides; bottom: number } {
  const { laid, bottom } =
    scene.mode === "boat"
      ? layRiver(scene, width, top, edge, s)
      : layThings(scene, width, top, edge, s);
  if (button === null) return { laid: { ...laid, button: null, undo: null }, bottom };
  const under = button(bottom + s.above);
  return { laid: { ...laid, button: under.button, undo: under.undo }, bottom: under.bottom };
}

/** Where each of those aboard sits in a hull, by the seats each takes, side by side from the left. */
export function seated(l: LaidRiver, hull: Box, takes: readonly number[]): readonly Box[] {
  const all = takes.reduce((sum, n) => sum + n, 0) * l.seat;
  let x = hull.x + (hull.width - all) / 2;
  return takes.map((n) => {
    const wide = n * l.seat;
    const side = Math.min(l.face, wide - 2);
    const box = { x: x + (wide - side) / 2, y: hull.y - side + 4, width: side, height: side };
    x += wide;
    return box;
  });
}

/** A rider's picture at its place on a bank, over the lines under it. */
export const faceAt = (place: Box, face: number): Box => ({
  x: place.x + (place.width - face) / 2,
  y: place.y + 2,
  width: face,
  height: face,
});
