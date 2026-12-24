// The new row beside the rows of a box: where no row tells a shape alone, the learner adds rows into
// it, takes half of it and takes a row off it, as a solution does — three pairs added hold every
// shape twice, half of that is one of each, and a row without the shape asked, taken off, leaves it.
// The scene's own rows never change: the state says which rows are in the new one, how many times it
// was halved and which rows are off the half, and what it holds, its shapes gathered by kind and
// their number, follows from that, so one new row is one state whatever the order of the taps. The
// same reading, with no move, tells a shape's number where the rows alone tell none.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { paramsOf } from "./chain.js";
import type { Item, Scene } from "./scene.js";

/** The rows in the new row, counted from 1, how many times it was halved, and the rows off the half. */
export type Joined = {
  readonly rows: readonly number[];
  readonly halves: number;
  readonly off: readonly number[];
};

/** The state of a scene that joins its rows: the number chosen, or null, and the new row. */
export type Joining = { readonly chosen: number | null; readonly joined: Joined };

/** A move on the new row: a row of the scene into it or out of it, or its half taken or given back. */
export type JoinMove = { readonly join: number } | { readonly halve: true };

/** What the new row holds: its shapes in the scene's order, so many of each, and their number. */
export interface Holds {
  readonly things: readonly Item[];
  readonly number: number;
}

/** A new row with nothing in it. */
const NONE: Joined = { rows: [], halves: 0, off: [] };

/** The state a scene that joins its rows starts in: no number chosen and the new row empty. */
export const joinStart: Joining = { chosen: null, joined: NONE };

/** Shapes, so many of each, and the number they come to: a row, or rows added or halved. */
interface Sum {
  readonly counts: ReadonlyMap<string, number>;
  readonly number: number;
}

const even = (n: number): boolean => n % 2 === 0;

/** One sum and another so many times over, a shape of which none is left dropped. */
function plus(a: Sum, b: Sum, times: number): Sum {
  const counts = new Map(a.counts);
  for (const [thing, n] of b.counts) counts.set(thing, (counts.get(thing) ?? 0) + times * n);
  return {
    counts: new Map([...counts].filter(([, n]) => n !== 0)),
    number: a.number + times * b.number,
  };
}

const NOTHING: Sum = { counts: new Map(), number: 0 };

const added = (sums: readonly Sum[]): Sum => sums.reduce((all, s) => plus(all, s, 1), NOTHING);

/** Half of a sum whose every count and number is even, and undefined for any other, or for nothing. */
function half(s: Sum): Sum | undefined {
  if (s.counts.size === 0 || !even(s.number) || ![...s.counts.values()].every(even)) {
    return undefined;
  }
  return {
    counts: new Map([...s.counts].map(([thing, n]) => [thing, n / 2])),
    number: s.number / 2,
  };
}

/** The scene's row n, from 1, as a sum: a scene that joins rows lays shapes left and numbers right. */
function rowSum(scene: Scene, n: number): Sum {
  const b = scene.balances[n - 1];
  return {
    counts: new Map(b?.left.map((item) => [item.thing, item.count])),
    number: (b?.numbers.right ?? []).reduce((sum, x) => sum + x, 0),
  };
}

/** What a new row holds, or undefined where a half or a row off it cannot be. */
function sumOf(scene: Scene, joined: Joined): Sum | undefined {
  let sum = added(joined.rows.map((n) => rowSum(scene, n)));
  for (let i = 0; i < joined.halves; i += 1) {
    const next = half(sum);
    if (next === undefined) return undefined;
    sum = next;
  }
  for (const n of joined.off) {
    sum = plus(sum, rowSum(scene, n), -1);
    if (sum.counts.size === 0 || [...sum.counts.values()].some((count) => count < 0)) {
      return undefined;
    }
  }
  return sum;
}

/** What a new row of the scene's own holds. */
export function heldIn(scene: Scene, joined: Joined): Holds {
  const sum = sumOf(scene, joined) ?? NOTHING;
  return {
    things: [...scene.things.keys()].flatMap((thing) => {
      const count = sum.counts.get(thing) ?? 0;
      return count > 0 ? [{ thing, count }] : [];
    }),
    number: sum.number,
  };
}

/** What the new row holds with every row of the scene added, the most its place is laid for. */
export const heldInAll = (scene: Scene): Holds =>
  heldIn(scene, { ...NONE, rows: scene.balances.map((_, i) => i + 1) });

/** The rows a state's list names, each once, in the scene's order. */
const rowsIn = (scene: Scene, list: unknown): number[] =>
  scene.balances.flatMap((_, i) => (Array.isArray(list) && list.includes(i + 1) ? [i + 1] : []));

/**
 * The new row a state holds, as a state writes it; what no moves leave — a half of odd counts, a row
 * off a row that was never halved or that does not hold it — counts as an empty one.
 */
export function joinedOf(scene: Scene, state: unknown): Joined {
  const given = isObject(state) && isObject(state.joined) ? state.joined : {};
  const halves = given.halves;
  if (!Number.isSafeInteger(halves) || (halves as number) < 0) return NONE;
  const joined = {
    rows: rowsIn(scene, given.rows),
    halves: halves as number,
    off: rowsIn(scene, given.off),
  };
  if (joined.halves === 0 && joined.off.length > 0) return NONE;
  return sumOf(scene, joined) === undefined ? NONE : joined;
}

/** Whether the new row can be halved as it stands: every count and its number even, and no row off it. */
const halvable = (scene: Scene, joined: Joined): boolean =>
  joined.off.length === 0 && sumOf(scene, { ...joined, halves: joined.halves + 1 }) !== undefined;

/** Whether a tap on "Half" does something now: takes a half, or gives back those taken. */
export const canHalve = (scene: Scene, joined: Joined): boolean =>
  joined.off.length === 0 && (joined.halves > 0 || halvable(scene, joined));

const flipped = (rows: readonly number[], n: number): number[] =>
  (rows.includes(n) ? rows.filter((x) => x !== n) : [...rows, n]).sort((a, b) => a - b);

/**
 * A move on the new row. A row joins it, and joined already comes out of it; once it is halved, a
 * row comes off the half, and off already goes back. Half of it is taken where every count and its
 * number are even, once more where they still are, and where they are not every half is given back.
 * Refused: a row the scene lacks, no-row; a half of a new row with nothing in it, nothing-joined, of
 * one with an odd count or number, not-even, or with a row off it, row-off; a row the half does not
 * hold, or that is all of it, not-held. Anything else is not-a-move.
 */
export function joinPlay(scene: Scene, state: unknown, move: unknown): Played<Joined> {
  const joined = joinedOf(scene, state);
  const n = paramsOf(move, ["join"])?.join;
  if (n !== undefined) {
    if (!Number.isSafeInteger(n) || scene.balances[(n as number) - 1] === undefined) {
      return { ok: false, reason: "no-row" };
    }
    const row = n as number;
    if (joined.halves === 0) {
      return { ok: true, state: { ...joined, rows: flipped(joined.rows, row) } };
    }
    const next = { ...joined, off: flipped(joined.off, row) };
    return sumOf(scene, next) === undefined
      ? { ok: false, reason: "not-held" }
      : { ok: true, state: next };
  }
  if (paramsOf(move, ["halve"])?.halve !== true) return { ok: false, reason: "not-a-move" };
  if (joined.off.length > 0) return { ok: false, reason: "row-off" };
  if (halvable(scene, joined)) {
    return { ok: true, state: { ...joined, halves: joined.halves + 1 } };
  }
  if (joined.halves > 0) return { ok: true, state: { ...joined, halves: 0 } };
  return { ok: false, reason: joined.rows.length === 0 ? "nothing-joined" : "not-even" };
}

/** Every move on the new row worth trying from a state: each row in the scene's order, then its half. */
export function joinMoves(scene: Scene, state: unknown): JoinMove[] {
  const all: JoinMove[] = [...scene.balances.map((_, i) => ({ join: i + 1 })), { halve: true }];
  return all.filter((move) => joinPlay(scene, state, move).ok);
}

/** Whether the new row a state holds is the shapes a goal asks, so many of each and no other. */
export function holdsAsked(scene: Scene, state: unknown, asked: readonly Item[]): boolean {
  const { things } = heldIn(scene, joinedOf(scene, state));
  return (
    things.length === asked.length &&
    things.every(({ thing, count }) =>
      asked.some((item) => item.thing === thing && item.count === count),
    )
  );
}

/**
 * How rows joined tell a shape's number: the rows added, into how many equal parts the sum is
 * shared, and the row then taken off one part, or the row that part is taken off, if any.
 */
export type ToldJoined = {
  readonly joined: readonly number[];
  readonly shared: number;
  readonly off?: number;
  readonly from?: number;
  readonly thing: string;
  readonly number: number;
};

/**
 * A row as the numbers found leave it: its number from 1, the factor of each shape still untold, and
 * the number they come to.
 */
export interface Open extends Sum {
  readonly row: number;
}

/** The one shape a sum holds, with its number; undefined where it holds two, or takes one away. */
function shapeIn(s: Sum): { readonly thing: string; readonly number: number } | undefined {
  const [only] = s.counts;
  if (s.counts.size !== 1 || only === undefined || only[1] < 1) return undefined;
  return { thing: only[0], number: s.number / only[1] };
}

/** Each way to share a sum into equal parts, from the whole of it up: a number every count and its number hold. */
function shares(s: Sum): { readonly shared: number; readonly part: Sum }[] {
  const amounts = [...s.counts.values(), s.number];
  const most = Math.max(0, ...[...s.counts.values()].map(Math.abs));
  return Array.from({ length: most }, (_, i) => i + 1)
    .filter((n) => amounts.every((amount) => amount % n === 0))
    .map((shared) => ({
      shared,
      part: {
        counts: new Map([...s.counts].map(([thing, n]) => [thing, n / shared])),
        number: s.number / shared,
      },
    }));
}

/**
 * The first shape that rows joined tell where no row tells one alone: the fewest rows added, the
 * first in the scene's order; their sum alone, then each equal part of it, alone, with one row taken
 * off it, or taken off one row; of those that tell a shape a shape asked first, as a solution goes.
 * Undefined where none tells a shape. Only a part is worth taking a row off: one row less another,
 * with nothing shared, stays untold.
 */
export function toldByJoining(
  open: readonly Open[],
  asked: readonly Item[],
): ToldJoined | undefined {
  const sets: Open[][] = [[]];
  for (const row of open) sets.push(...sets.map((rows) => [...rows, row]));
  sets.sort((a, b) => a.length - b.length);
  for (const rows of sets.filter((set) => set.length > 1)) {
    const joined = rows.map(({ row }) => row);
    const told: ToldJoined[] = [];
    for (const { shared, part } of shares(added(rows))) {
      const alone = shapeIn(part);
      if (alone !== undefined) told.push({ joined, shared, ...alone });
      for (const row of shared === 1 ? [] : open) {
        const off = shapeIn(plus(part, row, -1));
        if (off !== undefined) told.push({ joined, shared, off: row.row, ...off });
        const from = shapeIn(plus(row, part, -1));
        if (from !== undefined) told.push({ joined, shared, from: row.row, ...from });
      }
    }
    const first = told.find((t) => asked.some((item) => item.thing === t.thing)) ?? told[0];
    if (first !== undefined) return first;
  }
  return undefined;
}
