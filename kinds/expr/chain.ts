// The arithmetic of a number machine: a chain of tiles and boxes, each box adding or taking away a
// number, every tile's number told by the numbers the scene gives and the boxes between them. It
// computes in safe integers, the numbers of a chain being whole and small, and reads nothing but
// the chain.

/** The least and the greatest number a tile holds: every number in or out of a box. */
export const minNumber = 0;
export const maxNumber = 20;

/** The most a box adds or takes away; a box never does nothing. */
export const maxStep = 10;

/** An operation's text, "+5" or "-3", the sign always written. */
export const opPattern = /^[+-]([1-9]|10)$/;

/** The asked "?", on a tile or a box. */
export const ASKED = "?";

/** What a scene gives a tile: a number, the asked "?", or null, empty. */
export type Tile = number | typeof ASKED | null;

/** What a scene gives a box: what it adds, a signed whole number, or null where it is asked. */
export type Box = number | null;

/** The signed number of an operation's text, "-3" to -3; undefined for no operation's text. */
export function opOf(text: unknown): number | undefined {
  return typeof text === "string" && opPattern.test(text) ? Number(text) : undefined;
}

/** An operation's text, the sign always written: 5 to "+5", -3 to "-3". */
export const opText = (op: number): string => (op > 0 ? `+${op}` : String(op));

/** Whether a number is one a tile holds. */
export const isNumber = (n: number): boolean =>
  Number.isSafeInteger(n) && n >= minNumber && n <= maxNumber;

/** Every tile's number and every box's operation, as the chain tells them. */
export interface Told {
  readonly tiles: readonly number[];
  readonly ops: readonly number[];
}

/** Why a chain is refused, and where: the tiles or the boxes. */
export interface Untold {
  readonly at: "tiles" | "ops";
  readonly message: string;
}

/**
 * The tiles of a run of known boxes from one given number: the given tile at index at, each tile
 * before it the one after less its box, each after it the one before with its box; undefined
 * where a number leaves 0 to 20.
 */
function runFrom(ops: readonly number[], at: number, n: number): number[] | undefined {
  const tiles = new Array<number>(ops.length + 1);
  tiles[at] = n;
  for (let i = at - 1; i >= 0; i--) tiles[i] = (tiles[i + 1] as number) - (ops[i] as number);
  for (let i = at + 1; i <= ops.length; i++) {
    tiles[i] = (tiles[i - 1] as number) + (ops[i - 1] as number);
  }
  return tiles.every(isNumber) ? tiles : undefined;
}

/**
 * The tiles of a stretch of the chain between two boxes asked or its ends, told by the first
 * number given on it; a message where none is given, where another given number differs, or where
 * a number leaves 0 to 20.
 */
function stretch(ops: readonly number[], tiles: readonly Tile[]): number[] | Untold {
  const at = tiles.findIndex((tile) => typeof tile === "number");
  if (at < 0) {
    return { at: "tiles", message: "a number given on each side of a box asked, or on the chain" };
  }
  const told = runFrom(ops, at, tiles[at] as number);
  if (told === undefined) {
    return {
      at: "tiles",
      message: `boxes that keep every number from ${minNumber} to ${maxNumber}`,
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
 * each side of it, the box what takes the one before to the one after. Refused where nothing tells
 * a tile, where the given numbers disagree, where a number leaves 0 to 20, or where an asked box
 * would do nothing or more than its step.
 */
export function tell(ops: readonly Box[], tiles: readonly Tile[]): Told | Untold {
  const asked = ops.indexOf(null);
  if (asked < 0) {
    const told = stretch(ops as readonly number[], tiles);
    return Array.isArray(told) ? { tiles: told, ops: ops as readonly number[] } : told;
  }
  const before = stretch(ops.slice(0, asked) as readonly number[], tiles.slice(0, asked + 1));
  if (!Array.isArray(before)) return before;
  const after = stretch(ops.slice(asked + 1) as readonly number[], tiles.slice(asked + 1));
  if (!Array.isArray(after)) return after;
  const op = (after[0] as number) - (before[asked] as number);
  if (op === 0 || Math.abs(op) > maxStep) {
    return { at: "ops", message: `a box asked that adds or takes away 1 to ${maxStep}` };
  }
  return { tiles: [...before, ...after], ops: ops.map((box) => box ?? op) };
}

/** A number laid in the tile in and run through the boxes, as a fork's option shows it. */
export interface Run {
  /** Each tile's number as the run makes it, null past a box that would leave 0 to 20. */
  readonly tiles: readonly (number | null)[];
  /**
   * The part the run breaks at: the first box that would leave 0 to 20, or the first tile the scene
   * gives a number that the run's differs from, whichever comes first along the chain; null where
   * none does.
   */
  readonly ring: string | null;
}

/** A number laid in the tile in and run forward through known boxes against the tiles given. */
export function runOf(ops: readonly number[], given: readonly Tile[], n: number): Run {
  const tiles: (number | null)[] = [n];
  let ring: string | null = null;
  for (let i = 0; i < ops.length; i++) {
    const before = tiles[i];
    const next = before === null || before === undefined ? null : before + (ops[i] as number);
    if (next !== null && !isNumber(next)) {
      ring ??= opPart(i + 1);
      tiles.push(null);
      continue;
    }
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

/** A card's part: "box-15" for a number, "box-add-3" and "box-take-3" for "+3" and "-3". */
export function cardPart(card: Card): string {
  if (typeof card === "number") return `box-${card}`;
  const op = opOf(card) as number;
  return `box-${op > 0 ? "add" : "take"}-${Math.abs(op)}`;
}
