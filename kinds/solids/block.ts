// A block of cubes by its three sizes, in place of a building of towers: whole or with cubes gone
// from the start, with cuts the scene names — corners, tunnels, cubes — that a learner takes out,
// and layers, every one or those the scene names, lifted off the one below; or the cubes that stand
// in it so far, in a glass box where the scene says so; or a whole one painted on faces the scene
// names, which a learner saws apart. Cubes are told by their places from the left, rows from the
// back and levels from the table. A tunnel goes through the whole block, so what it takes inside is
// told by its mouth in sight; a cube two crossing tunnels share is taken once. The reading refuses
// what no learner could tell: a cut none of whose cubes is in sight, and, where the cubes that
// stand are given, a tower whose top is out of sight or room for a cube unseen with every layer
// lifted that lifts.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Card, cardOf } from "./count.js";
import {
  type BlockFace,
  blockFaces,
  type PaintColor,
  plainPaint,
  readPaint,
  readPaintColor,
} from "./paint.js";
import { readId, readWords } from "./read.js";
import { type Cube, sight } from "./sight.js";
import { isBare, readBare } from "./wrap.js";

/**
 * The most cubes along a block, across it and up, and the most in all; a painted block takes more:
 * one to saw, each cube of which is then in sight, and one neither to saw nor to lift, drawn only
 * whole, every size.
 */
export const maxLong = 6;
export const maxWide = 4;
export const maxHigh = 4;
export const maxBlock = 36;
export const maxSawn = 64;
export const maxWhole = maxLong * maxWide * maxHigh;

/** The most cuts a scene names, the most kinds of cubes gone from the start, and the most cubes named one by one in one. */
export const maxCuts = 4;
export const maxCutCubes = 8;

/** The sides a tunnel goes in from, through to the side across. */
export const tunnels = ["front", "right", "top"] as const;
export type TunnelFrom = (typeof tunnels)[number];

/** The corners a cut takes: the four at the top, or all eight. */
export const cornerNames = ["top", "all"] as const;

/** A cut a learner takes out by the move, with the cubes it takes. */
export interface Cut {
  readonly id: string;
  readonly label: string | null;
  readonly cubes: readonly Cube[];
}

export interface Block {
  readonly long: number;
  readonly wide: number;
  readonly high: number;
  readonly label: string | null;
  /** The cubes that stand at the start, layer by layer from the table, rows from the back. */
  readonly cubes: readonly Cube[];
  readonly cuts: readonly Cut[];
  /** The levels a learner lifts off the one below by the move, from the table up; none where none lifts. */
  readonly lifts: readonly number[];
  /** Whether the cubes given stand in the box drawn as glass, which the goal asks filled. */
  readonly glass: boolean;
  /** Whether the scene gives the cubes that stand, not what is gone from the whole block. */
  readonly given: boolean;
  /** The faces of the whole block with paint, in their order; none where it has none. */
  readonly paint: readonly BlockFace[];
  /** The colour of the paint. */
  readonly color: PaintColor;
  /** Whether a learner saws the block apart by the move, and puts it together again. */
  readonly saw: boolean;
  /**
   * The edge of the cube of small cubes without paint, where the scene gives them alone and a
   * learner lays the painted layer round them; null where it gives the block's size.
   */
  readonly bare: number | null;
}

/** The part of a cube of a block, "cube-<place>-<row>-<level>", each from 1. */
export const blockCube = (c: Cube) => `cube-${c.x + 1}-${c.y + 1}-${c.z + 1}`;
/** The part of a layer by its level from the table, and of a cut. */
export const layerPart = (level: number) => `layer-${level}`;
export const cutPart = (cut: string) => `cut-${cut}`;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const same = (a: Cube, b: Cube) => a.x === b.x && a.y === b.y && a.z === b.z;
const without = (cubes: readonly Cube[], gone: readonly Cube[]) =>
  cubes.filter((c) => !gone.some((g) => same(c, g)));

/** The indexes of the cubes that show a face. */
const seenOf = (cubes: readonly Cube[]) =>
  new Set([...sight(cubes).values()].map(({ cube }) => cube));

type Size = Pick<Block, "long" | "wide" | "high">;

const whole = ({ long, wide, high }: Size): Cube[] =>
  range(high).flatMap((z) => range(wide).flatMap((y) => range(long).map((x) => ({ x, y, z }))));

/** The cubes that stand once the cuts named are taken. */
export const standing = (block: Block, taken: readonly string[]): readonly Cube[] =>
  without(
    block.cubes,
    block.cuts.flatMap((cut) => (taken.includes(cut.id) ? cut.cubes : [])),
  );

/**
 * How far a layer is lifted, in cubes: the depth of the block as drawn, half a cube's edge a row,
 * and half a cube more, so that the whole top of the layer below is in sight under it.
 */
export const liftOf = (block: Size) => (block.wide + 1) / 2;

/** The cubes where they are drawn, each raised by every layer lifted at its level or under it. */
export const raised = (
  block: Size,
  cubes: readonly Cube[],
  lifted: readonly number[],
): readonly Cube[] =>
  cubes.map((c) => ({
    ...c,
    z: c.z + liftOf(block) * lifted.filter((level) => level <= c.z + 1).length,
  }));

function readSize(
  value: unknown,
  path: string,
  errors: SceneError[],
  most: number,
): Size | undefined {
  const items = array(value, path, errors, 3, 3);
  if (items === undefined) return undefined;
  const [long, wide, high] = [maxLong, maxWide, maxHigh].map((side, i) =>
    integer(items[i], pointer(path, i), errors, 1, side),
  );
  if (long === undefined || wide === undefined || high === undefined) return undefined;
  if (long * wide * high > most) {
    errors.push({ path, message: `${most} cubes at most` });
    return undefined;
  }
  return { long, wide, high };
}

/** The cubes a form of a cut takes from the whole block: corners, a tunnel, or cubes named. */
function readForm(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  size: Size,
): Cube[] | undefined {
  const { long, wide, high } = size;
  const all = whole(size);
  if (o.corners !== undefined) {
    const at = pointer(path, "corners");
    const which = string(o.corners, at, errors, cornerNames, "top or all");
    const end = (n: number, most: number) => n === 0 || n === most - 1;
    return which === undefined
      ? undefined
      : all.filter(
          (c) =>
            end(c.x, long) &&
            end(c.y, wide) &&
            (c.z === high - 1 || (which === "all" && c.z === 0)),
        );
  }
  if (o.tunnel !== undefined) {
    const from = string(
      o.tunnel,
      pointer(path, "tunnel"),
      errors,
      tunnels,
      "front, right or top",
    ) as TunnelFrom | undefined;
    const items = array(o.at, pointer(path, "at"), errors, 2, 2);
    if (from === undefined || items === undefined) return undefined;
    const most = { front: [long, high], right: [wide, high], top: [long, wide] }[from];
    const [a, b] = items.map((n, i) =>
      integer(n, pointer(pointer(path, "at"), i), errors, 1, most[i] as number),
    );
    if (a === undefined || b === undefined) return undefined;
    return all.filter((c) => {
      const mouth = { front: [c.x, c.z], right: [c.y, c.z], top: [c.x, c.y] }[from];
      return mouth[0] === a - 1 && mouth[1] === b - 1;
    });
  }
  const at = pointer(path, "cubes");
  const cubes: Cube[] = [];
  const before = errors.length;
  (array(o.cubes, at, errors, 1, maxCutCubes) ?? []).forEach((item, i) => {
    const one = pointer(at, i);
    const numbers = array(item, one, errors, 3, 3);
    const [x, y, z] = [long, wide, high].map((most, n) =>
      numbers === undefined ? undefined : integer(numbers[n], pointer(one, n), errors, 1, most),
    );
    if (x === undefined || y === undefined || z === undefined) return;
    const cube = { x: x - 1, y: y - 1, z: z - 1 };
    if (cubes.some((c) => same(c, cube))) {
      errors.push({ path: one, message: "this cube is given twice" });
    } else cubes.push(cube);
  });
  return errors.length > before ? undefined : all.filter((c) => cubes.some((g) => same(c, g)));
}

/** Levels of a block above the first, each once and from the table up. */
export function readLevels(
  value: unknown,
  path: string,
  errors: SceneError[],
  high: number,
): readonly number[] | undefined {
  const before = errors.length;
  const levels = (array(value, path, errors, 1, maxHigh - 1) ?? []).map((item, i) =>
    integer(item, pointer(path, i), errors, 2, high),
  );
  if (errors.length > before) return undefined;
  const read = levels as readonly number[];
  if (read.some((level, i) => i > 0 && level <= (read[i - 1] as number))) {
    errors.push({ path, message: "levels from the table up, each once" });
    return undefined;
  }
  return read;
}

/** The levels a scene lifts: every one above the first where it says so, or those it names. */
function readLifts(value: unknown, errors: SceneError[], high: number): readonly number[] {
  const path = "/block/lift";
  if (value === undefined) return [];
  if (high === 1) {
    errors.push({ path, message: "a layer above the first" });
    return [];
  }
  return value === true
    ? range(high - 1).map((n) => n + 2)
    : (readLevels(value, path, errors, high) ?? []);
}

/** The members of a form of a cut, by the one that names it. */
const formOf = (value: unknown): readonly string[] => {
  if (isObject(value) && Object.hasOwn(value, "corners")) return ["corners"];
  if (isObject(value) && Object.hasOwn(value, "tunnel")) return ["tunnel", "at"];
  return ["cubes"];
};

function readOut(value: unknown, errors: SceneError[], size: Size): Cube[] {
  const path = "/block/out";
  const all = whole(size);
  const seen = seenOf(all);
  return (array(value, path, errors, 1, maxCuts) ?? []).flatMap((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, formOf(item));
    const cubes = o === undefined ? undefined : readForm(o, at, errors, size);
    if (cubes === undefined) return [];
    if (!all.some((c, n) => seen.has(n) && cubes.some((g) => same(c, g)))) {
      errors.push({ path: at, message: "cubes gone that the whole block shows" });
    }
    return cubes;
  });
}

function readCuts(value: unknown, errors: SceneError[], size: Size, cubes: readonly Cube[]): Cut[] {
  const path = "/block/cuts";
  const taken = new Set<string>();
  const seen = seenOf(cubes);
  const shown = cubes.filter((_, i) => seen.has(i));
  const cuts: Cut[] = [];
  (array(value, path, errors, 1, maxCuts) ?? []).forEach((item, i) => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["id", ...formOf(item)], ["label"]);
    if (o === undefined) return;
    const before = errors.length;
    const id = readId(o.id, pointer(at, "id"), errors, taken);
    const label =
      o.label === undefined ? null : (readWords(o.label, pointer(at, "label"), errors) ?? null);
    const form = readForm(o, at, errors, size);
    if (errors.length > before || id === undefined || form === undefined) return;
    const takes = cubes.filter((c) => form.some((g) => same(c, g)));
    const mouth = shown.filter((c) => takes.some((g) => same(c, g)));
    if (mouth.length === 0) {
      errors.push({ path: at, message: "a cut with a cube in sight" });
      return;
    }
    const other = cuts.find((cut) => cut.cubes.some((c) => mouth.some((g) => same(c, g))));
    if (other !== undefined) {
      errors.push({ path: at, message: `no cube in sight that the cut "${other.id}" takes` });
      return;
    }
    cuts.push({ id, label, cubes: takes });
  });
  return cuts;
}

/** The cubes that stand in the block so far, by its towers, rows from the back. */
function readHolds(
  value: unknown,
  errors: SceneError[],
  { long, wide, high }: Size,
): Cube[] | undefined {
  const path = "/block/holds";
  const before = errors.length;
  const rows = (array(value, path, errors, wide, wide) ?? []).map((row, r) => {
    const at = pointer(path, r);
    return (array(row, at, errors, long, long) ?? []).map(
      (n, p) => integer(n, pointer(at, p), errors, 0, high) ?? 0,
    );
  });
  if (errors.length > before) return undefined;
  const cubes = whole({ long, wide, high }).filter((c) => c.z < (rows[c.y]?.[c.x] ?? 0));
  if (cubes.length === 0) {
    errors.push({ path, message: "a cube at least" });
    return undefined;
  }
  return cubes;
}

/**
 * What a learner could not tell of towers drawn, every layer lifted that lifts: a top cube of one
 * out of sight, or a place where a cube more would stand unseen.
 */
function untold(cubes: readonly Cube[], size: Size, lifts: readonly number[]): string | null {
  const unseen = (among: readonly Cube[], cube: Cube) =>
    !seenOf(raised(size, among, lifts)).has(among.findIndex((c) => same(c, cube)));
  const top = (c: Cube) => !cubes.some((o) => same(o, { ...c, z: c.z + 1 }));
  if (cubes.some((c) => top(c) && unseen(cubes, c))) {
    return "no tower whose top cube is out of sight";
  }
  const room = without(whole(size), cubes).filter(
    (c) => c.z === 0 || cubes.some((o) => same(o, { ...c, z: c.z - 1 })),
  );
  return room.some((c) => unseen([...cubes, c], c))
    ? "no place where a cube more would stand unseen"
    : null;
}

/** The size of the whole with the layer round so many cubes along an edge. */
const around = (bare: number): Size => ({ long: bare + 2, wide: bare + 2, high: bare + 2 });

/** The painted block round the cubes without paint a scene gives, or undefined with its errors. */
function readInside(value: unknown, errors: SceneError[]): Block | undefined {
  const path = "/block";
  const before = errors.length;
  const o = object(value, path, errors, ["bare"], ["label", "color", "saw"]);
  if (o === undefined) return undefined;
  const bare = readBare(o.bare, pointer(path, "bare"), errors);
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  const color = readPaintColor(o.color, errors) ?? plainPaint;
  if (o.saw !== undefined && o.saw !== true) {
    errors.push({ path: pointer(path, "saw"), message: "true" });
  }
  if (bare !== undefined && o.saw === true && whole(around(bare)).length > maxSawn) {
    const message = `none: the whole is ${maxSawn} cubes at most to saw`;
    errors.push({ path: pointer(path, "saw"), message });
  }
  if (bare === undefined || errors.length > before) return undefined;
  const size = around(bare);
  const none = { cuts: [], lifts: [], glass: false, given: false };
  const own = { paint: blockFaces, color, saw: o.saw === true, bare };
  return { ...size, label, cubes: whole(size), ...none, ...own };
}

/** The cubes a learner sees of a block as it starts: those without paint where it gives them alone. */
export const cubesAtStart = (block: Block): readonly Cube[] => {
  const { bare } = block;
  return bare === null ? block.cubes : block.cubes.filter((c) => isBare(bare, c));
};

/** A block of cubes, or undefined with every error it names. */
export function readBlock(value: unknown, errors: SceneError[]): Block | undefined {
  if (isObject(value) && Object.hasOwn(value, "bare")) return readInside(value, errors);
  const path = "/block";
  const members = ["label", "out", "cuts", "lift", "holds", "glass", "paint", "color", "saw"];
  const o = object(value, path, errors, ["size"], members);
  if (o === undefined) return undefined;
  const before = errors.length;
  const painted = o.paint !== undefined && o.lift === undefined;
  const most = !painted ? maxBlock : o.saw === undefined ? maxWhole : maxSawn;
  const size = readSize(o.size, pointer(path, "size"), errors, most);
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (o.glass !== undefined && o.glass !== true) {
    errors.push({ path: pointer(path, "glass"), message: "true" });
  }
  if (o.lift !== undefined && o.lift !== true && !Array.isArray(o.lift)) {
    errors.push({ path: pointer(path, "lift"), message: "true, or the levels that lift" });
  }
  const given = o.holds !== undefined;
  for (const member of ["out", "cuts"].filter((m) => given && m in o)) {
    errors.push({
      path: pointer(path, member),
      message: "none: the scene gives the cubes that stand",
    });
  }
  if (o.glass === true && !given) {
    errors.push({ path, message: 'the member "holds" is missing: the glass box holds its cubes' });
  }
  if (o.glass === true && o.lift !== undefined) {
    errors.push({ path: pointer(path, "lift"), message: "no layer lifted in a glass box" });
  }
  for (const member of ["out", "cuts", "holds"].filter((m) => o.paint !== undefined && m in o)) {
    errors.push({ path: pointer(path, member), message: "none: the block painted is whole" });
  }
  if (o.color !== undefined && o.paint === undefined) {
    errors.push({ path, message: 'the member "paint" is missing: the colour is the paint\'s' });
  }
  const color = readPaintColor(o.color, errors) ?? plainPaint;
  if (o.saw !== undefined && o.saw !== true) {
    errors.push({ path: pointer(path, "saw"), message: "true" });
  }
  if (o.saw === true && o.paint === undefined) {
    errors.push({ path, message: 'the member "paint" is missing: a painted block is sawn' });
  }
  if (o.saw === true && o.lift !== undefined) {
    errors.push({ path: pointer(path, "lift"), message: "no layer lifted off a block sawn apart" });
  }
  if (size === undefined || errors.length > before) return undefined;
  const paint = o.paint === undefined ? [] : readPaint(o.paint, errors, size, label);
  const lifts = readLifts(o.lift, errors, size.high);
  let cubes: readonly Cube[] | undefined;
  let cuts: Cut[] = [];
  if (given) {
    cubes = readHolds(o.holds, errors, size);
    const why = cubes === undefined ? null : untold(cubes, size, lifts);
    if (why !== null) errors.push({ path: pointer(path, "holds"), message: why });
  } else {
    cubes = without(whole(size), o.out === undefined ? [] : readOut(o.out, errors, size));
    if (o.cuts !== undefined && errors.length === before) {
      cuts = readCuts(o.cuts, errors, size, cubes);
    }
  }
  if (cubes === undefined || paint === undefined || errors.length > before) return undefined;
  const own = { label, cubes, cuts, lifts, glass: o.glass === true, given };
  const block = { ...size, ...own, paint, color, saw: o.saw === true, bare: null };
  const left = standing(
    block,
    cuts.map((cut) => cut.id),
  );
  if (left.length === 0) errors.push({ path, message: "a cube left once every cut is taken" });
  // A layer that stays may be empty, as the room over towers given, but not the one bared by a lift.
  const holds = (level: number) => left.some((c) => c.z === level - 1);
  if (!lifts.every((level) => holds(level) && holds(level - 1))) {
    errors.push({
      path: pointer(path, "lift"),
      message: "a cube in every layer to lift, and in the one below it",
    });
  }
  const seen = seenOf(cubes);
  const shows = (z: number) =>
    block.cubes.some(
      (c, i) => c.z === z && seen.has(i) && !cuts.some((cut) => cut.cubes.some((g) => same(g, c))),
    );
  if (errors.length === before && !lifts.every((level) => shows(level - 1))) {
    errors.push({
      path: pointer(path, "lift"),
      message: "a cube in sight, of no cut, in every layer to lift",
    });
  }
  return errors.length > before ? undefined : block;
}

/** What a goal of a block asks: the cubes left, the cubes that stand, or those missing to the box. */
export type BlockGoal =
  { readonly left: true } | { readonly count: true } | { readonly missing: true };

/** What a step of a lesson asks of a block's layers: these lifted off the ones below and no other. */
export type LiftedGoal = { readonly lifted: readonly number[] };

/** What a goal of layers lifted lacks in its block, or null: every level of it lifts. */
export const liftedError = ({ lifted }: LiftedGoal, block: Block): SceneError | null =>
  lifted.every((level) => block.lifts.includes(level))
    ? null
    : { path: "/goal/lifted", message: "levels of the block that lift" };

/** What shows how many cubes there are: the whole block, what each cut takes, and each layer. */
export interface Blocked {
  readonly thing: string;
  readonly value: number;
  readonly witness: {
    readonly whole: number;
    readonly takes?: Readonly<Record<string, number>>;
    readonly layers: readonly number[];
  };
}

/**
 * What answers a goal of a block, by its card: the cubes left once every cut is taken, a cube two
 * cuts share gone once; the cubes that stand; or how many more fill the glass box. Its witness has
 * the cubes of the whole block, how many each cut takes and how many each layer holds from the table.
 */
export function blockedOf(
  goal: BlockGoal,
  block: Block,
  cards: readonly Card[],
): Blocked | SceneError {
  if ("left" in goal ? block.given : !block.given) {
    const member = "left" in goal ? "no cubes given" : 'the member "holds"';
    return { path: "/block", message: `${member}, for the goal ${Object.keys(goal)[0]}` };
  }
  if ("missing" in goal && !block.glass) {
    return { path: "/block", message: 'the member "glass", for the goal missing' };
  }
  const left = standing(
    block,
    block.cuts.map((cut) => cut.id),
  );
  const all = block.long * block.wide * block.high;
  const value = "missing" in goal ? all - left.length : left.length;
  const what =
    "missing" in goal ? "the cubes missing" : "left" in goal ? "the cubes left" : "the count";
  const card = cardOf(cards, value, what);
  if ("path" in card) return card;
  const takes = Object.fromEntries(block.cuts.map((cut) => [cut.id, cut.cubes.length]));
  return {
    thing: card.id,
    value,
    witness: {
      whole: all,
      ...(block.cuts.length === 0 ? {} : { takes }),
      layers: range(block.high).map((z) => left.filter((c) => c.z === z).length),
    },
  };
}
