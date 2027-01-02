// The rules of water between jugs: a jug filled to the top at the tap, emptied into the sink, or
// poured into another until the first is empty or the other full, as no jug has a mark between. What
// each jug holds after every move is a line of whole litres, the same for one move played by a tap
// and for a way told by the scene.

import { along, type Played } from "./reading.js";

/** A jug: how much it takes and how much it holds as the scene is given, in whole litres. */
export interface Jug {
  readonly id: string;
  readonly capacity: number;
  readonly holds: number;
  /** The jug's name on the panel, in the lesson's language; its capacity names it where null. */
  readonly label: string | null;
}

/** A move of water: a jug filled at the tap, emptied into the sink, or poured into another. */
export type Water =
  | { readonly fill: string }
  | { readonly empty: string }
  | { readonly pour: { readonly from: string; readonly to: string } };

/** What each jug holds, in the scene's order of the jugs. */
export type Line = readonly number[];

/** The most letters of a jug's sign. */
const SHORT = 2;

/**
 * What names a jug in the log, where there is room for a sign alone: its label of a letter or two,
 * else its litres; where another jug has that sign too, the first letter or two of its label that
 * begin no other's. Two signs may still be one, which a scene refuses.
 */
export function signOf(jugs: readonly Jug[], jug: Jug): string {
  const plain = ({ label, capacity }: Jug): string =>
    label !== null && [...label].length <= SHORT ? label : String(capacity);
  const others = jugs.filter((other) => other !== jug);
  const own = plain(jug);
  if (jug.label === null || !others.some((other) => plain(other) === own)) return own;
  const letters = [...jug.label].slice(0, SHORT);
  const firsts = letters.map((_, i) => letters.slice(0, i + 1).join(""));
  const alone = (first: string) => !others.some(({ label }) => label?.startsWith(first));
  return firsts.find(alone) ?? own;
}

/** What each jug holds as the scene is given. */
export const startLine = (jugs: readonly Jug[]): Line => jugs.map((jug) => jug.holds);

/** Whether two lines hold the same litres in every jug. */
export const sameLine = (a: Line, b: Line): boolean => a.every((n, i) => n === b[i]);

/**
 * The line after a move, or why no water moves: no-jug, a jug the scene has not; same-jug, a jug
 * into itself; empty, nothing to pour or to empty out; full, no room for more.
 */
export function flow(jugs: readonly Jug[], line: Line, move: Water): Line | string {
  const at = (id: string): number => jugs.findIndex((jug) => jug.id === id);
  const held = (i: number): number => line[i] as number;
  const changed = (to: ReadonlyMap<number, number>): Line => line.map((n, i) => to.get(i) ?? n);
  if ("pour" in move) {
    const [from, to] = [at(move.pour.from), at(move.pour.to)];
    if (from < 0 || to < 0) return "no-jug";
    if (from === to) return "same-jug";
    if (held(from) === 0) return "empty";
    const room = (jugs[to] as Jug).capacity - held(to);
    if (room === 0) return "full";
    const flows = Math.min(held(from), room);
    return changed(
      new Map([
        [from, held(from) - flows],
        [to, held(to) + flows],
      ]),
    );
  }
  const i = at("fill" in move ? move.fill : move.empty);
  if (i < 0) return "no-jug";
  if ("fill" in move) {
    const { capacity } = jugs[i] as Jug;
    return held(i) === capacity ? "full" : changed(new Map([[i, capacity]]));
  }
  return held(i) === 0 ? "empty" : changed(new Map([[i, 0]]));
}

/** What is played on some jugs: the moves a scene names, or every one its vessels allow. */
export interface Plays {
  readonly tap: boolean;
  readonly moves: readonly string[];
}

/** Every move of water among some jugs by the moves played. */
function everyMove(jugs: readonly Jug[], { tap, moves }: Plays): readonly Water[] {
  const all: readonly Water[] = [
    ...(tap ? jugs.flatMap(({ id }): Water[] => [{ fill: id }, { empty: id }]) : []),
    ...jugs.flatMap(({ id: from }) =>
      jugs.filter(({ id }) => id !== from).map(({ id: to }): Water => ({ pour: { from, to } })),
    ),
  ];
  return moves.length === 0 ? all : all.filter((move) => moves.some((name) => name in move));
}

/**
 * The litres some jug can hold, more than none, each with the shortest way of moves to them: of the
 * moves a scene lets its learner make, so that a number told can come is one they can come to.
 */
export function litresFrom(
  jugs: readonly Jug[],
  played: Plays,
): ReadonlyMap<number, readonly Water[]> {
  type Way = { readonly line: Line; readonly before: Way | null; readonly move: Water | null };
  const first: Way = { line: startLine(jugs), before: null, move: null };
  const found = new Map<number, Way>();
  const seen = new Set([first.line.join(" ")]);
  const moves = everyMove(jugs, played);
  const now: Way[] = [first];
  // Each line met for the first time joins the end of the list, so they come by the moves they take.
  for (const way of now) {
    for (const n of way.line) if (n > 0 && !found.has(n)) found.set(n, way);
    for (const move of moves) {
      const line = flow(jugs, way.line, move);
      if (typeof line === "string" || seen.has(line.join(" "))) continue;
      seen.add(line.join(" "));
      now.push({ line, before: way, move });
    }
  }
  const back = (way: Way | null): readonly Water[] =>
    way === null || way.move === null ? [] : [...back(way.before), way.move];
  return new Map([...found].map(([n, way]) => [n, back(way)]));
}

/**
 * The lines a way leaves, the scene's own first and one after each of its moves; or the place of
 * the first move that moves no water, from 0, and why.
 */
export const linesOf = (jugs: readonly Jug[], moves: readonly Water[]): Played<Line> =>
  along(startLine(jugs), moves, (line, move) => flow(jugs, line, move));
