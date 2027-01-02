// What the pictures of small boards share — small triangles, a board of shots and pots —: a set of
// places as a state lists them, and the one way the search goes where a board has more states than
// it holds. The learner's own way is any, and the goal reads the state, never the way.
import { canonicalKey } from "../../cores/key.js";
import type { Json, Played } from "../../cores/kind.js";
import type { Schema } from "./operation.js";
import { cellName, type Sheet, type State } from "./sheet.js";

/** A step of a lesson takes at most so many right states, so a proof lists no more. */
export const maxRight = 64;

/** A board of cells alone, which names them as the kind names a sheet's. */
export const boardOf = (rows: number, cols: number): Sheet => ({
  rows,
  cols,
  holes: new Set(),
  walls: new Set(),
  marks: new Map(),
});

/** Whole numbers in their order. */
export const ordered = (cells: Iterable<number>): readonly number[] =>
  [...cells].sort((a, b) => a - b);

/** Lists of cells, each in its order, by their first cells. */
export const byFirst = (lists: Iterable<readonly number[]>): readonly (readonly number[])[] =>
  [...lists].sort((a, b) => (a[0] as number) - (b[0] as number));

export const namesOf = (board: Sheet, cells: readonly number[]): string[] =>
  cells.map((cell) => cellName(board, cell));

/** The first right answers a search gives, and how many there are where a step may list them all. */
export interface Right<Item> {
  readonly found: readonly Item[];
  /** Whether `found` is every one. */
  readonly every: boolean;
}

/** The first answers of a search, one more than a step lists at most. */
export function rightOf<Item>(search: Iterable<Item>): Right<Item> {
  const found: Item[] = [];
  for (const item of search) {
    if (found.length === maxRight) return { found, every: false };
    found.push(item);
  }
  return { found, every: true };
}

/** What a proof says of the right answers: how many, and each of them, where a step may list them. */
export const rightJson = <Item>(
  right: Right<Item>,
  json: (item: Item) => Json,
): { readonly [member: string]: Json } =>
  right.every ? { ways: right.found.length, right: right.found.map(json) } : {};

/** The states on the search's one way, each with the move that leads on; none at its end. */
export type Way = ReadonlyMap<string, Json>;

/** The way some moves make from the start of an operation's member, each played by its rules. */
export function wayOf(
  member: string,
  start: Json,
  moves: readonly Json[],
  play: (state: State, move: Json) => Played<State>,
): Way {
  const way = new Map<string, Json>();
  let state: State = { [member]: start };
  for (const move of moves) {
    way.set(canonicalKey(state[member] as Json), move);
    const played = play(state, move);
    if (played.ok) state = played.state;
  }
  return way;
}

/** The move that leads on from a state's member, in a list: none off the way or at its end. */
export function onWay(way: Way, at: Json): readonly Json[] {
  const move = way.get(canonicalKey(at));
  return move === undefined ? [] : [move];
}

export const cellSchema = (description: string): Schema => ({ description, $ref: "#/$defs/cell" });

export const cellsSchema = (
  description: string,
  item: string,
  [minItems, maxItems]: readonly [number, number],
): Schema => ({
  description,
  type: "array",
  items: cellSchema(item),
  minItems,
  maxItems,
  uniqueItems: true,
});

/**
 * Whether what a state holds is exactly this JSON. A state from outside the kind may hold what no
 * key takes, as a number that is not whole, and is then no such JSON.
 */
export function isJson(value: unknown, json: Json): boolean {
  try {
    return canonicalKey(value as Json) === canonicalKey(json);
  } catch {
    return false;
  }
}
