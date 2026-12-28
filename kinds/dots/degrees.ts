// Points in a ring, each with how many lines it is to have, a scene of dots: a line joins two of
// them, none itself and none another twice. Each line has two ends, so the numbers add up to twice
// the lines, and an odd sum is met by none. An even one may be met by none too, where a few points
// ask more ends than the others have to give; so many the points of the greatest numbers, taken one
// after another, are held to, and where each holds the lines can be drawn (P. Erdős, T. Gallai).
// Whether they can is told by those sums alone; a way to draw them is then found by joining the
// point that wants the most to those that want the most after it, which never fails from the start.
import { array, integer, object } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { pointPart, stretchPart } from "./pieces.js";

/** The fewest and the most points of a ring, and the most lines a point may want. */
export const minRing = 3;
export const maxRing = 12;
export const maxDegree = maxRing - 1;

/**
 * The most points of a ring whose lines are drawn, by the learner or by an option: more would stand
 * too near one another for a finger on a phone, and their lines hide which point each comes to.
 */
export const maxJoined = 9;

const everyLine = (points: number): number => (points * (points - 1)) / 2;

/** The most lines drawn, and the most a goal tells of: every point joined to every other. */
export const maxLinks = everyLine(maxJoined);
export const maxTold = everyLine(maxRing);

/** The points' names, in the ring's order. */
export const ringNames = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"] as const;

export interface Ring {
  /** How many lines each point is to have, in the ring's order; null for the one asked. */
  readonly wants: readonly (number | null)[];
  /** A way to draw the lines, by their parts; null where there is none, or a number is asked. */
  readonly drawn: readonly string[] | null;
}

/** What a goal asks of a ring: how many lines, whether they can be drawn, or the number asked. */
export type RingGoal = "lines" | "possible" | { readonly lines: number };

/** The line between two points, by their places in the ring. */
const lineOf = (a: number, b: number): string =>
  stretchPart(ringNames[Math.min(a, b)] as string, ringNames[Math.max(a, b)] as string);

/** Every line there may be, in the order a state holds them. */
export const linesOf = (count: number): string[] =>
  ringNames
    .slice(0, count)
    .flatMap((_, a) =>
      ringNames.slice(a + 1, count).map((_name, after) => lineOf(a, a + 1 + after)),
    );

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/**
 * The fewest points that ask more line ends than there are for them: their numbers, the greatest of
 * the ring; and the ends there are, those of the lines between themselves first, then what each
 * other point has to give them. Null where every point finds enough others.
 */
export function askTooMuch(
  wants: readonly number[],
): { readonly asked: readonly number[]; readonly given: readonly number[] } | null {
  const down = [...wants].sort((a, b) => b - a);
  for (let taken = 1; taken <= down.length; taken++) {
    const asked = down.slice(0, taken);
    const others = down.slice(taken).map((want) => Math.min(want, taken));
    const given = [taken * (taken - 1), ...others];
    if (sum(asked) > sum(given)) return { asked, given: given.filter((ends) => ends > 0) };
  }
  return null;
}

/** Whether lines can give each point its number, told by the sums of the numbers. */
export const canDraw = (wants: readonly number[]): boolean =>
  sum(wants) % 2 === 0 && askTooMuch(wants) === null;

/** How many of the lines meet at each point, in the ring's order. */
export const countsOf = (count: number, links: readonly string[]): number[] =>
  ringNames
    .slice(0, count)
    .map(
      (_, a) =>
        ringNames.slice(0, count).filter((_name, b) => b !== a && links.includes(lineOf(a, b)))
          .length,
    );

/** The ways to take so many of a list, those of its first members first. */
function* chosen(list: readonly number[], count: number): Generator<number[]> {
  if (count === 0) {
    yield [];
    return;
  }
  for (let i = 0; i + count <= list.length; i++) {
    for (const rest of chosen(list.slice(i + 1), count - 1)) yield [list[i] as number, ...rest];
  }
}

/** The most tries at the lines a drawing begun is finished by, past which it counts as stuck. */
const tries = 2_000;

/**
 * The lines that finish a drawing begun, every line there kept; undefined where a point has more
 * than it wants or none finish it, and where none was found within the tries. From nothing drawn
 * the first try at each point is the one that never fails.
 */
export function completion(
  wants: readonly number[],
  links: readonly string[],
): string[] | undefined {
  let left = tries;
  const finish = (open: readonly number[], held: readonly string[]): string[] | undefined => {
    if (left-- <= 0) return undefined;
    const order = open
      .map((want, at) => ({ want, at }))
      .filter(({ want }) => want > 0)
      .sort((a, b) => b.want - a.want || a.at - b.at);
    const [most, ...others] = order;
    if (most === undefined) return [];
    const free = others.map(({ at }) => at).filter((at) => !held.includes(lineOf(most.at, at)));
    for (const ends of chosen(free, most.want)) {
      const more = ends.map((at) => lineOf(most.at, at));
      const rest = finish(
        open.map((want, at) => (at === most.at ? 0 : ends.includes(at) ? want - 1 : want)),
        // The point is done, so no line of its own is met again.
        held,
      );
      if (rest !== undefined) return [...more, ...rest];
      if (left <= 0) return undefined;
    }
    return undefined;
  };
  const counts = countsOf(wants.length, links);
  const open = wants.map((want, i) => want - (counts[i] as number));
  return open.some((want) => want < 0) ? undefined : finish(open, links);
}

/** A ring read from a scene; undefined with its errors added where it is none. */
export function readRing(value: unknown, errors: SceneError[]): Ring | undefined {
  const items = array(value, "/degrees", errors, minRing, maxRing);
  if (items === undefined) return undefined;
  const wants: (number | null)[] = [];
  for (const [i, item] of items.entries()) {
    if (item === "?") {
      if (wants.includes(null)) {
        errors.push({ path: `/degrees/${i}`, message: 'one "?" at most' });
        return undefined;
      }
      wants.push(null);
      continue;
    }
    const want = integer(item, `/degrees/${i}`, errors, 0, items.length - 1);
    if (want === undefined) return undefined;
    wants.push(want);
  }
  const known = wantsOf(wants);
  const drawn = known !== null && canDraw(known) ? (completion(known, []) ?? null) : null;
  return { wants, drawn };
}

/** The numbers, where none of them is asked. */
export const wantsOf = (wants: Ring["wants"]): readonly number[] | null =>
  wants.includes(null) ? null : (wants as readonly number[]);

/** A goal of a ring, by its one member's name. */
export function readRingGoal(
  name: "lines" | "possible" | "wanted",
  value: unknown,
  errors: SceneError[],
): RingGoal | undefined {
  const members = object(value, `/goal/${name}`, errors, name === "wanted" ? ["lines"] : []);
  if (members === undefined) return undefined;
  if (name !== "wanted") return name;
  const lines = integer(members.lines, "/goal/wanted/lines", errors, 1, maxTold);
  return lines === undefined ? undefined : { lines };
}

/**
 * The number a goal of a ring asks, of its lines or of the point asked, with its witness; null for
 * the goal of a drawing, whose key is the lines drawn. Undefined with its error added where the
 * goal and the numbers do not go together, or no lines give each point its number.
 */
export function ringAnswer(
  ring: Ring,
  goal: RingGoal,
  errors: SceneError[],
):
  | { readonly value: number; readonly witness: Readonly<Record<string, number>> }
  | null
  | undefined {
  const refused = (path: string, message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  const known = wantsOf(ring.wants);
  if (typeof goal === "string") {
    if (known === null) return refused(`/goal/${goal}`, 'every point\'s number, and no "?"');
    if (goal === "possible") return null;
    if (ring.drawn === null) return refused("/goal/lines", "numbers that lines give the points");
    const ends = sum(known);
    return { value: ends / 2, witness: { ends } };
  }
  if (known !== null) return refused("/goal/wanted", 'a point whose number is "?"');
  const told = sum(ring.wants.map((want) => want ?? 0));
  const value = 2 * goal.lines - told;
  const all = ring.wants.map((want) => want ?? value);
  if (value < 0 || value > all.length - 1 || !canDraw(all)) {
    return refused(
      "/goal/wanted/lines",
      `lines that the points told can have: the one asked would have ${value}`,
    );
  }
  return { value, witness: { ends: 2 * goal.lines, told } };
}

/** The lines a state holds, in order; from outside what is no line of the ring counts as none. */
export const linksOf = (ring: Ring, value: unknown): string[] =>
  Array.isArray(value) ? linesOf(ring.wants.length).filter((line) => value.includes(line)) : [];

/** Whether each point has as many lines as it wants. */
export function allDrawn(ring: Ring, links: readonly string[]): boolean {
  const counts = countsOf(ring.wants.length, links);
  return ring.wants.every((want, i) => want === counts[i]);
}

/**
 * The lines after two points are tapped: the line between them drawn, or taken off where it is; or
 * the code of the refusal: no list of two, not-a-move, no point of the ring, no-point, one point
 * twice, itself.
 */
export function link(
  ring: Ring,
  links: readonly string[],
  value: unknown,
): readonly string[] | string {
  if (!Array.isArray(value) || value.length !== 2) return "not-a-move";
  const names: readonly unknown[] = ringNames.slice(0, ring.wants.length);
  const [a, b] = value.map((name) => names.indexOf(name)) as [number, number];
  if (a === -1 || b === -1) return "no-point";
  if (a === b) return "itself";
  const line = lineOf(a, b);
  return links.includes(line)
    ? links.filter((one) => one !== line)
    : linesOf(names.length).filter((one) => one === line || links.includes(one));
}

/**
 * The lines an option reads a ring by, each by its two points and once, in the ring's order; or the
 * code of the refusal, as link tells it, or taken, where one is named twice.
 */
export function linksThrough(ring: Ring, value: readonly unknown[]): readonly string[] | string {
  let links: readonly string[] = [];
  for (const ends of value) {
    const more = link(ring, links, ends);
    if (typeof more === "string") return more;
    if (more.length < links.length) return "taken";
    links = more;
  }
  return links;
}

/** The two points of a line, by its part. */
export const endsOf = (line: string): [string, string] => {
  const [from, to] = line.slice("seg:".length).split("-") as [string, string];
  return [from, to];
};

/** The next line of the one way the solver draws, where the lines drawn are its first; else none. */
export function nextLink(ring: Ring, links: readonly string[]): string | undefined {
  const first = ring.drawn?.slice(0, links.length) ?? [];
  return first.every((line) => links.includes(line)) ? ring.drawn?.[links.length] : undefined;
}

/** The part of a point of the ring. */
export const ringPart = (at: number): string => pointPart(ringNames[at] as string);
