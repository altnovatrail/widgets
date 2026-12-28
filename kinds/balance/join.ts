// The new row beside the rows of a box: where no row tells a shape alone, the learner adds rows into
// it, takes half of it and takes a row off it, as a solution does — three pairs added hold every
// shape twice, half of that is one of each, and a row without the shape asked, taken off, leaves it.
// The scene's own rows never change: the state says which rows are in the new one, how many times it
// was halved and which rows are off the half, and what it holds, its shapes gathered by kind and
// their number, follows from that, so one new row is one state whatever the order of the taps. Where
// the scene shares the sum of its rows, "join": "share", the new row takes no half: it is shared by
// how often each shape stands in it, one of each left, and then a row comes off the share. Where
// the scene takes a row off a row, "join": "less", the new row begins as one row of the scene; each
// row it holds whole comes off it, with no half before, and one shape left is shared among its
// copies: two rows that hold the same shapes are worth their difference by what one has more. The
// same reading, with no move, tells a shape's number where the rows alone tell none.
import { isObject } from "../../cores/json.js";
import type { Played } from "../../cores/kind.js";
import { paramsOf } from "./chain.js";
import { type Item, maxShared, minShared, type Scene, timesEach } from "./scene.js";

/** The rows in the new row, counted from 1, how many times it was halved, and the rows off the half. */
type Halved = {
  readonly rows: readonly number[];
  readonly halves: number;
  readonly off: readonly number[];
};

/**
 * The row the new row began as, counted from 1, or none, the rows off it, and into how many equal
 * parts what is left is shared, 1 for the whole; or, where a sum of rows is shared, the rows in it,
 * the parts it is shared into, and the rows off one part.
 */
type Shared = {
  readonly rows: readonly number[];
  readonly off: readonly number[];
  readonly shared: number;
};

/** What the learner's taps made of the new row: rows added and halved, or a row less others or a sum, shared. */
export type Joined = Halved | Shared;

/** Whether half of a new row was taken, or what is left of it shared. */
export const isShared = (joined: Joined): boolean =>
  "shared" in joined ? joined.shared > 1 : joined.halves > 0;

/** What one of each thing is supposed to come to together, a number of the box. */
export type Together = { readonly together: number };

/**
 * The state of a scene that joins its rows: the number chosen, or null, the new row, and where the
 * scene lays a supposition of one of each together, the one supposed or null.
 */
export type Joining = {
  readonly chosen: number | null;
  readonly joined: Joined;
  readonly supposed?: Together | null;
};

/**
 * A move on the new row: a row of the scene into it, off it or out of it, or its half, or a share of
 * the one shape left or of as many of each, taken or given back.
 */
export type JoinMove =
  { readonly join: number } | { readonly halve: true } | { readonly share: true };

/** What the new row holds: its shapes in the scene's order, so many of each, and their number. */
export interface Holds {
  readonly things: readonly Item[];
  readonly number: number;
}

/** A new row with nothing in it, where rows are added and halved and where what it holds is shared. */
const NONE: Halved = { rows: [], halves: 0, off: [] };
const NONE_SHARED: Shared = { rows: [], off: [], shared: 1 };

/** Whether the button under the new row shares it, in place of halving it. */
export const sharesSum = (scene: Pick<Scene, "joinLess" | "joinShare">): boolean =>
  scene.joinLess || scene.joinShare;

/** The state a scene that joins its rows starts in: no number chosen and the new row empty. */
export const joinStart = (scene: Scene): Joining => ({
  chosen: null,
  joined: sharesSum(scene) ? NONE_SHARED : NONE,
  ...(scene.supposeTogether ? { supposed: null } : {}),
});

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

/** One of the only shape a sum holds, two of it at least, and its number; undefined for any other sum. */
function oneOf(s: Sum): Sum | undefined {
  const [only] = s.counts;
  if (s.counts.size !== 1 || only === undefined) return undefined;
  const [thing, count] = only;
  if (count < 2 || s.number % count !== 0) return undefined;
  return { counts: new Map([[thing, 1]]), number: s.number / count };
}

/** One of each shape of a sum that holds so many of every one, and their number; undefined for any other. */
function oneOfEach(s: Sum, times: number): Sum | undefined {
  const alike = s.counts.size > 0 && [...s.counts.values()].every((n) => n === times);
  if (!alike || s.number % times !== 0) return undefined;
  return {
    counts: new Map([...s.counts.keys()].map((thing) => [thing, 1])),
    number: s.number / times,
  };
}

/** By how many a sum of rows is shared, as many as each of its shapes stands there, or 0 for none. */
function sharedBy(s: Sum): number {
  const [times = 0] = s.counts.values();
  const shares = times >= minShared && times <= maxShared && oneOfEach(s, times) !== undefined;
  return shares ? times : 0;
}

/** The scene's row n, from 1, as a sum: a scene that joins rows lays shapes left and numbers right. */
function rowSum(scene: Scene, n: number): Sum {
  const b = scene.balances[n - 1];
  return {
    counts: new Map(b?.left.map((item) => [item.thing, item.count])),
    number: (b?.numbers.right ?? []).reduce((sum, x) => sum + x, 0),
  };
}

/** What a new row holds, or undefined where a half, a row off it or a share cannot be. */
function sumOf(scene: Scene, joined: Joined): Sum | undefined {
  let sum = added(joined.rows.map((n) => rowSum(scene, n)));
  if (scene.joinShare && "shared" in joined && joined.shared > 1) {
    const part = joined.shared === sharedBy(sum) ? oneOfEach(sum, joined.shared) : undefined;
    if (part === undefined) return undefined;
    sum = part;
  }
  for (let i = 0; "halves" in joined && i < joined.halves; i += 1) {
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
  if (scene.joinLess && "shared" in joined && joined.shared > 1) {
    return [...sum.counts.values()][0] === joined.shared ? oneOf(sum) : undefined;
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

const shapesIn = (holds: Holds): number => holds.things.reduce((n, { count }) => n + count, 0);

/**
 * The most the place of the new row is laid for: every row of the scene added; where a row comes off
 * a row, the row of the most shapes, with the greatest number of any.
 */
export function heldInAll(scene: Scene): Holds {
  const rows = scene.balances.map((_, i) => i + 1);
  if (!scene.joinLess) return heldIn(scene, { ...NONE, rows });
  const each = rows.map((n) => heldIn(scene, { ...NONE_SHARED, rows: [n] }));
  const most = Math.max(...each.map(shapesIn));
  const widest = each.find((holds) => shapesIn(holds) === most) as Holds;
  return { things: widest.things, number: Math.max(...each.map(({ number }) => number)) };
}

/** The rows a state's list names, each once, in the scene's order. */
const rowsIn = (scene: Scene, list: unknown): number[] =>
  scene.balances.flatMap((_, i) => (Array.isArray(list) && list.includes(i + 1) ? [i + 1] : []));

/**
 * The new row a state holds, as a state writes it; what no moves leave — a half of odd counts, a row
 * off a row that was never halved or that does not hold it, two rows where a row comes off a row, a
 * share by any number but that of the one shape left, or of each shape of the sum — counts as an
 * empty one.
 */
export const joinedOf = (scene: Scene, state: unknown): Joined => {
  const given = isObject(state) && isObject(state.joined) ? state.joined : {};
  return sharesSum(scene) ? sharedOf(scene, given) : halvedOf(scene, given);
};

function sharedOf(scene: Scene, given: Readonly<Record<string, unknown>>): Shared {
  const { shared } = given;
  const [rows, off] = [rowsIn(scene, given.rows), rowsIn(scene, given.off)];
  // A row comes off a sum only once it is shared.
  const fits = scene.joinLess ? rows.length === 1 : off.length === 0 || (shared as number) > 1;
  if (!fits || !Number.isSafeInteger(shared) || (shared as number) < 1) return NONE_SHARED;
  const joined = { rows, off, shared: shared as number };
  return sumOf(scene, joined) === undefined ? NONE_SHARED : joined;
}

function halvedOf(scene: Scene, given: Readonly<Record<string, unknown>>): Halved {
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
const halvable = (scene: Scene, joined: Halved): boolean =>
  joined.off.length === 0 && sumOf(scene, { ...joined, halves: joined.halves + 1 }) !== undefined;

/**
 * Whether a tap on the new row's button does something now: takes a half, or gives back those taken;
 * shares the one shape left, or as many of each, or gives the share back.
 */
export function canShare(scene: Scene, joined: Joined): boolean {
  if (!("shared" in joined)) {
    return joined.off.length === 0 && (joined.halves > 0 || halvable(scene, joined));
  }
  const sum = sumOf(scene, joined) ?? NOTHING;
  if (scene.joinShare) return joined.off.length === 0 && (joined.shared > 1 || sharedBy(sum) > 0);
  return joined.shared > 1 || oneOf(sum) !== undefined;
}

const flipped = (rows: readonly number[], n: number): number[] =>
  (rows.includes(n) ? rows.filter((x) => x !== n) : [...rows, n]).sort((a, b) => a - b);

/**
 * A move on the new row. A row joins it, and joined already comes out of it; once it is halved, a
 * row comes off the half, and off already goes back. Half of it is taken where every count and its
 * number are even, once more where they still are, and where they are not every half is given back.
 * Refused: a row the scene lacks, no-row; a half of a new row with nothing in it, nothing-joined, of
 * one with an odd count or number, not-even, or with a row off it, row-off; a row the half does not
 * hold, or that is all of it, not-held. A share is no move of such a scene, op-not-in-scene.
 * Anything else is not-a-move. Where a row comes off a row, the moves are those of lessPlay, and
 * where the sum of rows is shared those of sharePlay.
 */
export function joinPlay(scene: Scene, state: unknown, move: unknown): Played<Joined> {
  const joined = joinedOf(scene, state);
  const n = paramsOf(move, ["join"])?.join;
  if (n !== undefined && !scene.balances.some((_, i) => i + 1 === n)) {
    return { ok: false, reason: "no-row" };
  }
  const row = n as number | undefined;
  if ("shared" in joined) {
    return scene.joinShare
      ? sharePlay(scene, joined, row, move)
      : lessPlay(scene, joined, row, move);
  }
  if (row !== undefined) {
    if (joined.halves === 0) {
      return { ok: true, state: { ...joined, rows: flipped(joined.rows, row) } };
    }
    const next = { ...joined, off: flipped(joined.off, row) };
    return sumOf(scene, next) === undefined
      ? { ok: false, reason: "not-held" }
      : { ok: true, state: next };
  }
  if (paramsOf(move, ["share"])?.share === true) return { ok: false, reason: "op-not-in-scene" };
  if (paramsOf(move, ["halve"])?.halve !== true) return { ok: false, reason: "not-a-move" };
  if (joined.off.length > 0) return { ok: false, reason: "row-off" };
  if (halvable(scene, joined)) {
    return { ok: true, state: { ...joined, halves: joined.halves + 1 } };
  }
  if (joined.halves > 0) return { ok: true, state: { ...joined, halves: 0 } };
  return { ok: false, reason: joined.rows.length === 0 ? "nothing-joined" : "not-even" };
}

/**
 * A move on the new row where a row comes off a row. The first row tapped is the one it begins as, and
 * tapped again leaves it empty, whatever is off it; any other row comes off it, and off already goes
 * back. A share leaves one of the one shape left, with its number, and once more gives the share
 * back. Refused: a row the new one does not hold, or that is all of it, not-held; any row while the
 * new one is shared, row-shared; a share of a new row with nothing in it, nothing-joined, of one with
 * two shapes, two-shapes, or with one of its shape, one-left. A half is no move of such a scene,
 * op-not-in-scene. Anything else is not-a-move.
 */
function lessPlay(
  scene: Scene,
  joined: Shared,
  row: number | undefined,
  move: unknown,
): Played<Joined> {
  if (row !== undefined) {
    if (joined.shared > 1) return { ok: false, reason: "row-shared" };
    if (joined.rows.length === 0) return { ok: true, state: { ...joined, rows: [row] } };
    if (joined.rows.includes(row)) return { ok: true, state: NONE_SHARED };
    const next = { ...joined, off: flipped(joined.off, row) };
    return sumOf(scene, next) === undefined
      ? { ok: false, reason: "not-held" }
      : { ok: true, state: next };
  }
  if (paramsOf(move, ["halve"])?.halve === true) return { ok: false, reason: "op-not-in-scene" };
  if (paramsOf(move, ["share"])?.share !== true) return { ok: false, reason: "not-a-move" };
  if (joined.shared > 1) return { ok: true, state: { ...joined, shared: 1 } };
  const counts = [...(sumOf(scene, joined) ?? NOTHING).counts.values()];
  const [count = 0] = counts;
  if (count === 0) return { ok: false, reason: "nothing-joined" };
  if (counts.length > 1) return { ok: false, reason: "two-shapes" };
  if (count === 1) return { ok: false, reason: "one-left" };
  return { ok: true, state: { ...joined, shared: count } };
}

/**
 * A move on the new row where the sum of rows is shared. A row joins it, and joined already comes out
 * of it; once it is shared, a row comes off the one of each left, and off already goes back. A share
 * is by how often each shape stands in the new row, and once more gives it back. Refused: a row the
 * share does not hold, or that is all of it, not-held; a share of a new row with nothing in it,
 * nothing-joined, with a row off it, row-off, with more of one shape than of another, unlike-counts,
 * or with one of each, one-of-each. A half is no move of such a scene, op-not-in-scene. Anything else
 * is not-a-move.
 */
function sharePlay(
  scene: Scene,
  joined: Shared,
  row: number | undefined,
  move: unknown,
): Played<Joined> {
  if (row !== undefined) {
    if (joined.shared === 1) {
      return { ok: true, state: { ...joined, rows: flipped(joined.rows, row) } };
    }
    const next = { ...joined, off: flipped(joined.off, row) };
    return sumOf(scene, next) === undefined
      ? { ok: false, reason: "not-held" }
      : { ok: true, state: next };
  }
  if (paramsOf(move, ["halve"])?.halve === true) return { ok: false, reason: "op-not-in-scene" };
  if (paramsOf(move, ["share"])?.share !== true) return { ok: false, reason: "not-a-move" };
  if (joined.off.length > 0) return { ok: false, reason: "row-off" };
  if (joined.shared > 1) return { ok: true, state: { ...joined, shared: 1 } };
  if (joined.rows.length === 0) return { ok: false, reason: "nothing-joined" };
  const sum = sumOf(scene, joined) ?? NOTHING;
  const shared = sharedBy(sum);
  if (shared > 0) return { ok: true, state: { ...joined, shared } };
  return { ok: false, reason: oneOfEach(sum, 1) === undefined ? "unlike-counts" : "one-of-each" };
}

/**
 * What a supposition of one of each together makes of the new row: how many of each it holds, what
 * they come to with it, and whether that is its number; undefined while it holds unlike counts.
 */
export function supposedSum(
  scene: Scene,
  joined: Joined,
  { together }: Together,
): { readonly times: number; readonly number: number; readonly fits: boolean } | undefined {
  const { things, number } = heldIn(scene, joined);
  const [times = 0] = things.map(({ count }) => count);
  const each = things.length === scene.things.size && things.every(({ count }) => count === times);
  if (!each) return undefined;
  return { times, number: times * together, fits: times * together === number };
}

/** How the sum of every row tells what one of each thing comes to: into how many parts it is shared. */
export type ToldTogether = {
  readonly joined: readonly number[];
  readonly shared: number;
  readonly number: number;
};

/** What one of each thing comes to, by every row added and shared; undefined where unlike counts stand. */
export function toldTogether(scene: Scene): ToldTogether | undefined {
  const joined = scene.balances.map((_, i) => i + 1);
  const shared = timesEach(scene.things, scene.balances);
  if (shared === undefined) return undefined;
  const part = oneOfEach(added(joined.map((n) => rowSum(scene, n))), shared);
  return part === undefined ? undefined : { joined, shared, number: part.number };
}

/**
 * Every move on the new row worth trying from a state: each row in the scene's order, then its half,
 * or its share.
 */
export function joinMoves(scene: Scene, state: unknown): JoinMove[] {
  const all: JoinMove[] = [
    ...scene.balances.map((_, i) => ({ join: i + 1 })),
    sharesSum(scene) ? { share: true } : { halve: true },
  ];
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
 * How rows joined tell a shape's number: the rows added, or one row, taken so many times where that
 * is more than once, and the row taken off it, less; into how many equal parts that is shared, and
 * the row then taken off one part, or the row that part is taken off, if any.
 */
export type ToldJoined = {
  readonly joined: readonly number[];
  readonly times?: number;
  readonly less?: number;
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

/** Of the ways to tell a shape the first that tells a shape asked, else the first; undefined for none. */
const askedFirst = (told: readonly ToldJoined[], asked: readonly Item[]): ToldJoined | undefined =>
  told.find((t) => asked.some((item) => item.thing === t.thing)) ?? told[0];

/**
 * The first shape that rows joined tell where no row tells one alone. One row less another it holds
 * whole, where that leaves one shape. Else the fewest rows added, the first in the scene's order: their
 * sum alone, then each equal part of it, alone, with one row taken off it, or taken off one row; of a
 * sum only a part is worth taking a row off. Else one row less another, or an equal part of that, with
 * one row taken off it, or taken off one row. Last, one row taken two or three times less another.
 * Of each a shape asked first, as a solution goes. Undefined where none tells a shape.
 */
export function toldByJoining(
  open: readonly Open[],
  asked: readonly Item[],
): ToldJoined | undefined {
  const less = toldByLess(open);
  const alone = askedFirst(less.alone, asked);
  if (alone !== undefined) return alone;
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
    const first = askedFirst(told, asked);
    if (first !== undefined) return first;
  }
  return askedFirst(less.beside, asked) ?? askedFirst(toldByTimes(open), asked);
}

/**
 * What one row, taken so many times, has more than another; undefined where it does not hold the
 * other whole or nothing is left. A row that takes a shape away is no part of another, though the two
 * may differ by one shape.
 */
function moreIn(whole: Open, times: number, taken: Open): Sum | undefined {
  const left = plus(plus(NOTHING, whole, times), taken, -1);
  const counts = [...left.counts.values()];
  const adds = [...taken.counts.values()].every((n) => n > 0);
  return whole === taken || !adds || counts.length === 0 || counts.some((n) => n < 0)
    ? undefined
    : left;
}

/** The most times the telling takes a row to take another off it. */
const maxTimes = 3;

/**
 * The shapes that one row taken two times, then three, less another tells alone: a square and three
 * circles, twice, hold two squares and a circle whole, and five circles are left. In the scene's
 * order of the rows.
 */
function toldByTimes(open: readonly Open[]): readonly ToldJoined[] {
  const told: ToldJoined[] = [];
  for (let times = 2; times <= maxTimes; times += 1) {
    for (const whole of open) {
      for (const taken of open) {
        const left = moreIn(whole, times, taken);
        const only = left === undefined ? undefined : shapeIn(left);
        if (left === undefined || only === undefined) continue;
        const [shared] = left.counts.values();
        const rows = { joined: [whole.row], times, less: taken.row };
        told.push({ ...rows, shared: shared as number, ...only });
      }
    }
  }
  return told;
}

/**
 * The shapes that one row less another, which it holds whole, tells: alone, the one shape left, shared
 * among its copies; beside, what is left, or an equal part of it, with one row taken off it, or taken
 * off one row, as two triangles and a circle less what three triangles and two circles have more
 * leave a triangle. Each in the scene's order of the rows.
 */
function toldByLess(open: readonly Open[]): {
  readonly alone: readonly ToldJoined[];
  readonly beside: readonly ToldJoined[];
} {
  const alone: ToldJoined[] = [];
  const beside: ToldJoined[] = [];
  for (const whole of open) {
    for (const taken of open) {
      const left = moreIn(whole, 1, taken);
      if (left === undefined) continue;
      const rows = { joined: [whole.row], less: taken.row };
      const only = shapeIn(left);
      const [shared] = left.counts.values();
      if (only !== undefined) alone.push({ ...rows, shared: shared as number, ...only });
      for (const { shared, part } of shares(left)) {
        for (const row of open) {
          const off = shapeIn(plus(part, row, -1));
          if (off !== undefined) beside.push({ ...rows, shared, off: row.row, ...off });
          const from = shapeIn(plus(row, part, -1));
          if (from !== undefined) beside.push({ ...rows, shared, from: row.row, ...from });
        }
      }
    }
  }
  return { alone, beside };
}
