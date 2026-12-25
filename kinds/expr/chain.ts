// The arithmetic of a number machine: a chain of tiles and boxes, each box adding or taking away a
// number, multiplying or dividing by one, doubling or halving, every tile's number told by the
// numbers the scene gives and the boxes between them. It computes in safe integers, the numbers of a chain being whole and small,
// and reads nothing but the chain.

/** The least and the greatest number a tile holds: every number in or out of a box. */
export const minNumber = 0;
export const maxNumber = 10_000;

/** The most a box adds or takes away; a box never does nothing. */
export const maxStep = 10_000;

/** An operation's text that adds or takes away, "+5" or "-3", the sign always written. */
export const opPattern = /^[+-]([1-9]\d{0,3}|10000)$/;

/** The signs of a box that multiplies and of one that divides, as a scene and the panel write them. */
export const TIMES = "×";
export const DIVIDE = "÷";

/** The least and the most a box multiplies or divides by: the times table to 12, but 1, which does nothing. */
export const minFactor = 2;
export const maxFactor = 12;

/** An operation's text that multiplies or divides, "×3" or "÷4". */
export const factorPattern = /^[×÷]([2-9]|1[0-2])$/;

/** A box that multiplies or divides, by its text: its sign and the number. */
export type Factor = `${typeof TIMES | typeof DIVIDE}${number}`;

/** The boxes that double and halve, by the words a scene writes them in. */
export const DOUBLE = "double";
export const HALVE = "halve";
export const opWords = [DOUBLE, HALVE] as const;
export type OpWord = (typeof opWords)[number];

/** The asked "?", on a tile or a box. */
export const ASKED = "?";

/** What a box does: adds a signed whole number, multiplies or divides by one, or doubles or halves. */
export type Op = number | Factor | OpWord;

/** What a scene gives a tile: a number, the asked "?", or null, empty. */
export type Tile = number | typeof ASKED | null;

/** What a scene gives a box: what it does, or null where it is asked. */
export type Box = Op | null;

/** Whether a value is a box's word, "double" or "halve". */
export const isWord = (value: unknown): value is OpWord =>
  (opWords as readonly unknown[]).includes(value);

/** Whether a value is the text of a box that multiplies or divides, "×3" or "÷4". */
export const isFactor = (value: unknown): value is Factor =>
  typeof value === "string" && factorPattern.test(value);

/** What a box that multiplies or divides does it by, the 3 of "×3". */
export const factorOf = (op: Factor): number => Number(op.slice(1));

/** What an operation's text does, "-3" to -3, "×3" and "double" to themselves; undefined for no operation's. */
export function opOf(text: unknown): Op | undefined {
  if (isWord(text) || isFactor(text)) return text;
  return typeof text === "string" && opPattern.test(text) ? Number(text) : undefined;
}

/** An operation's text, the sign always written: 5 to "+5", -3 to "-3", "×3" and "double" as they are. */
export const opText = (op: Op): string => {
  if (typeof op === "string") return op;
  return op > 0 ? `+${op}` : String(op);
};

/** The box that undoes a box: a take for an add, "÷3" for "×3", halve for double. */
export function opposite(op: Op): Op {
  if (op === DOUBLE) return HALVE;
  if (op === HALVE) return DOUBLE;
  if (typeof op === "number") return -op;
  return `${op.startsWith(TIMES) ? DIVIDE : TIMES}${factorOf(op)}`;
}

/** Whether a number is one a tile holds. */
export const isNumber = (n: number): boolean =>
  Number.isSafeInteger(n) && n >= minNumber && n <= maxNumber;

/** What a box multiplies a number by, and what it divides it by, one of them 1. */
function factors(op: Factor | OpWord): readonly [times: number, by: number] {
  if (op === DOUBLE) return [2, 1];
  if (op === HALVE) return [1, 2];
  return op.startsWith(TIMES) ? [factorOf(op), 1] : [1, factorOf(op)];
}

/**
 * A number through a box: added to, multiplied or divided; undefined where it leaves 0 to 10,000 or,
 * divided, leaves something over, as a machine of whole numbers never divides so.
 */
export function apply(op: Op, n: number): number | undefined {
  if (typeof op === "number") return isNumber(n + op) ? n + op : undefined;
  const [times, by] = factors(op);
  if (n % by !== 0) return undefined;
  const out = (n * times) / by;
  return isNumber(out) ? out : undefined;
}

/** Every tile's number and every box's operation, as the chain tells them. */
export interface Told {
  readonly tiles: readonly number[];
  readonly ops: readonly Op[];
}

/** Why a chain is refused, and where: the tiles or the boxes. */
export interface Untold {
  readonly at: "tiles" | "ops";
  readonly message: string;
}

/**
 * The tiles of a run of known boxes from one given number: the given tile at index at, each tile
 * before it the one after through the box's opposite, each after it the one before through its
 * box; undefined where a number leaves 0 to 10,000 or a division leaves something over — undone,
 * a box that multiplies divides the number after it, so one that does not divide never came out of it.
 */
function runFrom(ops: readonly Op[], at: number, n: number): number[] | undefined {
  const tiles = new Array<number | undefined>(ops.length + 1);
  tiles[at] = n;
  for (let i = at - 1; i >= 0; i--) {
    const after = tiles[i + 1];
    tiles[i] = after === undefined ? undefined : apply(opposite(ops[i] as Op), after);
  }
  for (let i = at + 1; i <= ops.length; i++) {
    const before = tiles[i - 1];
    tiles[i] = before === undefined ? undefined : apply(ops[i - 1] as Op, before);
  }
  return tiles.includes(undefined) ? undefined : (tiles as number[]);
}

/**
 * The tiles of a stretch of the chain between two boxes asked or its ends, told by the first
 * number given on it; a message where none is given, where another given number differs, or where
 * a number leaves 0 to 10,000 or a division leaves something over.
 */
function stretch(ops: readonly Op[], tiles: readonly Tile[]): number[] | Untold {
  const at = tiles.findIndex((tile) => typeof tile === "number");
  if (at < 0) {
    return { at: "tiles", message: "a number given on each side of a box asked, or on the chain" };
  }
  const told = runFrom(ops, at, tiles[at] as number);
  if (told === undefined) {
    return {
      at: "tiles",
      message: `boxes that keep every number whole and from ${minNumber} to ${maxNumber}`,
    };
  }
  if (tiles.some((tile, i) => typeof tile === "number" && tile !== told[i])) {
    return { at: "tiles", message: "given numbers the boxes make of one another" };
  }
  return told;
}

/**
 * Every tile's number and every box's operation, told by the numbers given and the known boxes:
 * with every box known, one number given tells the chain; with one box asked, a number given on
 * each side of it, the box what adds or takes the one before to the one after. Refused where
 * nothing tells a tile, where the given numbers disagree, where a number leaves 0 to 10,000 or a
 * division leaves something over, or where an asked box would do nothing.
 */
export function tell(ops: readonly Box[], tiles: readonly Tile[]): Told | Untold {
  const asked = ops.indexOf(null);
  if (asked < 0) {
    const told = stretch(ops as readonly Op[], tiles);
    return Array.isArray(told) ? { tiles: told, ops: ops as readonly Op[] } : told;
  }
  const before = stretch(ops.slice(0, asked) as readonly Op[], tiles.slice(0, asked + 1));
  if (!Array.isArray(before)) return before;
  const after = stretch(ops.slice(asked + 1) as readonly Op[], tiles.slice(asked + 1));
  if (!Array.isArray(after)) return after;
  const op = (after[0] as number) - (before[asked] as number);
  if (op === 0) {
    return { at: "ops", message: `a box asked that adds or takes away 1 to ${maxStep}` };
  }
  return { tiles: [...before, ...after], ops: ops.map((box) => box ?? op) };
}

/** A number laid in the tile in and run through the boxes, as a fork's option shows it. */
export interface Run {
  /** Each tile's number as the run makes it, null past a box that would leave 0 to 10,000. */
  readonly tiles: readonly (number | null)[];
  /**
   * The part the run breaks at: the first box that would leave 0 to 10,000 or divide with something
   * over, or the first tile the scene gives a number that the run's differs from, whichever comes first
   * along the chain; null where none does.
   */
  readonly ring: string | null;
}

/** A number laid in the tile in and run forward through known boxes against the tiles given. */
export function runOf(ops: readonly Op[], given: readonly Tile[], n: number): Run {
  const tiles: (number | null)[] = [n];
  let ring: string | null = null;
  for (let i = 0; i < ops.length; i++) {
    const before = tiles[i];
    const next =
      before === null || before === undefined ? null : (apply(ops[i] as Op, before) ?? null);
    if (next === null && before !== null) ring ??= opPart(i + 1);
    const tile = given[i + 1];
    if (next !== null && typeof tile === "number" && tile !== next) ring ??= tilePart(i + 2);
    tiles.push(next);
  }
  return { tiles, ring };
}

/** A tile's part by its order from the left, "tile-1". */
export const tilePart = (place: number): string => `tile-${place}`;

/** A box's part by its order from the left, "op-1". */
export const opPart = (place: number): string => `op-${place}`;

/** A turned box's part, under its box, "turn-op-1". */
export const turnedPart = (place: number): string => `turn-op-${place}`;

/** A card of the row of options: a number, or an operation by its text. */
export type Card = number | string;

/**
 * A card's part: "box-15" for a number, "box-add-3" and "box-take-3" for "+3" and "-3",
 * "box-times-3" and "box-divide-3" for "×3" and "÷3", "box-double" and "box-halve" for the boxes'
 * words.
 */
export function cardPart(card: Card): string {
  if (typeof card === "number") return `box-${card}`;
  const op = opOf(card) as Op;
  if (isWord(op)) return `box-${op}`;
  if (isFactor(op)) return `box-${op.startsWith(TIMES) ? "times" : "divide"}-${factorOf(op)}`;
  return `box-${op > 0 ? "add" : "take"}-${Math.abs(op)}`;
}
