// The paint on a block of cubes, and the block sawn apart: the faces of the whole block that have
// paint, all six or fewer, so that a cube has as many painted faces as faces of the block it lies
// on that are painted. A side is two cubes long at least, so no cube lies on two faces across from
// each other and none has more than three painted faces. The faces a drawing in depth hides are
// told by the block's caption where one of them has no paint. A goal asks how many cubes have
// exactly so many painted faces, and its witness sorts them by their place in the block: a corner,
// an edge, the middle of a face, or inside. The paint has the colour the scene names, blue where it
// names none.
import { array, isObject, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Color, colors } from "../line/things.js";
import { type Card, cardOf } from "./count.js";
import type { Cube } from "./sight.js";

/** The faces of a block, in the order a scene names those with paint. */
export const blockFaces = ["top", "bottom", "front", "back", "left", "right"] as const;
export type BlockFace = (typeof blockFaces)[number];

/** The faces a drawing in depth hides. */
const hiddenFaces: readonly BlockFace[] = ["bottom", "back", "left"];

/** The colours of paint: a thing's but white, which bare wood has, and green, the solver's outline. */
export type PaintColor = Exclude<Color, "white" | "green">;
export const paintColors = colors.filter(
  (color): color is PaintColor => color !== "white" && color !== "green",
);
export const plainPaint: PaintColor = "blue";

/** The colours a supposition's amber tint would read as paint beside. */
export const nearTint: readonly PaintColor[] = ["orange", "yellow"];

/** The most painted faces a cube has, and the fewest cubes along a side of a painted block. */
export const maxPainted = 3;
export const leastPainted = 2;

/** The part of the button that saws a painted block apart and puts it together again. */
export const sawPart = "saw";

/** The size of a block, in cubes. */
export interface BlockSize {
  readonly long: number;
  readonly wide: number;
  readonly high: number;
}

/** The faces of the whole block a cube lies on. */
export function facesOf({ long, wide, high }: BlockSize, c: Cube): BlockFace[] {
  const on: Readonly<Record<BlockFace, boolean>> = {
    top: c.z === high - 1,
    bottom: c.z === 0,
    front: c.y === wide - 1,
    back: c.y === 0,
    left: c.x === 0,
    right: c.x === long - 1,
  };
  return blockFaces.filter((face) => on[face]);
}

/** The painted faces of a cube, of the faces of the block that have paint. */
export const paintedOf = (size: BlockSize, paint: readonly BlockFace[], c: Cube): BlockFace[] =>
  facesOf(size, c).filter((face) => paint.includes(face));

/** The faces with paint, each once and in order; or undefined with every error it names. */
export function readPaint(
  value: unknown,
  errors: SceneError[],
  { long, wide, high }: BlockSize,
  label: string | null,
): readonly BlockFace[] | undefined {
  const path = "/block/paint";
  const before = errors.length;
  const read = (array(value, path, errors, 1, blockFaces.length) ?? []).map((item, i) =>
    string(item, pointer(path, i), errors, blockFaces, "a face of the block"),
  );
  if (errors.length > before) return undefined;
  const paint = blockFaces.filter((face) => read.includes(face));
  if (JSON.stringify(paint) !== JSON.stringify(read)) {
    errors.push({ path, message: `faces each once, in the order ${blockFaces.join(", ")}` });
  }
  if (Math.min(long, wide, high) < leastPainted) {
    errors.push({ path, message: `a block ${leastPainted} cubes at least along each side` });
  }
  if (label === null && hiddenFaces.some((face) => !paint.includes(face))) {
    errors.push({
      path: "/block",
      message: 'the member "label" is missing: a face out of sight has no paint, which it tells',
    });
  }
  return errors.length > before ? undefined : paint;
}

/** The colour of the paint, plain where the scene names none; or undefined with its error. */
export function readPaintColor(value: unknown, errors: SceneError[]): PaintColor | undefined {
  if (value === undefined) return plainPaint;
  const what = `a colour of paint: ${paintColors.join(", ")}`;
  return string(value, "/block/color", errors, paintColors, what) as PaintColor | undefined;
}

/**
 * Cubes a fork's option counts, supposed: those with so many painted faces, where `all` says so as
 * if every face of the block had paint.
 */
export type PaintSupposed = { readonly painted: readonly number[]; readonly all?: true };

/**
 * The cubes along the edges of a painted block, supposed, each edge counted with its two corners,
 * so that a corner counts once for each of its three.
 */
export type EdgesSupposed = { readonly edges: true };
export const isEdgesSuppose = (value: unknown): value is EdgesSupposed =>
  isObject(value) && Object.keys(value).length === 1 && value.edges === true;

/** What a supposition tints on a painted block. */
export type Tint = PaintSupposed | EdgesSupposed;

/** How many edges of the whole block a cube lies on: three at a corner. */
export const edgesOf = (size: BlockSize, c: Cube): number =>
  [0, 0, 1, 3][facesOf(size, c).length] ?? 0;

/** Whether a move's value supposes cubes by their painted faces: {painted}, or {painted, all}. */
export const isPaintSuppose = (value: unknown): value is PaintSupposed =>
  isObject(value) &&
  Array.isArray(value.painted) &&
  value.painted.every((n) => Number.isSafeInteger(n)) &&
  Object.keys(value).length === (value.all === undefined ? 1 : 2) &&
  (value.all === undefined || value.all === true);

/** A supposition as the state keeps it: `all` only where a face has no paint; or why it is none. */
export function paintSupposed(
  paint: readonly BlockFace[],
  { painted, all }: PaintSupposed,
): PaintSupposed | "not-a-count" {
  const counts = countsOfPaint.filter((n) => painted.includes(n));
  if (counts.length === 0 || JSON.stringify(counts) !== JSON.stringify(painted)) {
    return "not-a-count";
  }
  return all === true && paint.length < blockFaces.length
    ? { painted: counts, all }
    : { painted: counts };
}

/** How many painted faces a cube may have: 0 to 3. */
export const countsOfPaint: readonly number[] = Array.from({ length: maxPainted + 1 }, (_, n) => n);

/** Whether a supposition counts a cube. */
export const supposesCube = (
  size: BlockSize,
  paint: readonly BlockFace[],
  tint: Tint,
  c: Cube,
): boolean =>
  "edges" in tint
    ? edgesOf(size, c) > 0
    : tint.painted.includes(paintedOf(size, tint.all === true ? blockFaces : paint, c).length);

/** The places a cube of a block has, by how many of the block's faces it lies on: 0 to 3. */
export const placeNames = ["inside", "middles", "edges", "corners"] as const;
export type PlaceName = (typeof placeNames)[number];

/** How many cubes have exactly so many painted faces; and, for a step, the block sawn apart. */
export type PaintedGoal = { readonly painted: number };
export type SawnGoal = { readonly sawn: true };

/** What shows how many cubes there are with so many painted faces. */
export interface PaintedCount {
  readonly thing: string;
  readonly value: number;
  readonly witness: {
    readonly whole: number;
    /** How many cubes have 0, 1, 2 and 3 painted faces: together the whole block. */
    readonly painted: readonly number[];
    /** The same four counts among the corners, the edges, the middles of faces and inside. */
    readonly places: Readonly<Record<PlaceName, readonly number[]>>;
  };
}

/** The card of how many cubes have exactly so many painted faces, sorted by their places. */
export function paintedCount(
  { painted }: PaintedGoal,
  size: BlockSize,
  cubes: readonly Cube[],
  paint: readonly BlockFace[],
  cards: readonly Card[],
): PaintedCount | SceneError {
  const counts = (among: readonly Cube[]) =>
    countsOfPaint.map((n) => among.filter((c) => paintedOf(size, paint, c).length === n).length);
  const all = counts(cubes);
  const value = all[painted] ?? 0;
  const card = cardOf(cards, value, `the cubes with ${painted} painted faces`);
  if ("path" in card) return card;
  const at = (faces: number) => counts(cubes.filter((c) => facesOf(size, c).length === faces));
  const [inside, middles, edges, corners] = countsOfPaint.map(at) as [
    number[],
    number[],
    number[],
    number[],
  ];
  return {
    thing: card.id,
    value,
    witness: { whole: cubes.length, painted: all, places: { corners, edges, middles, inside } },
  };
}
