// The largest and the smallest sum that lines of one untold sum can make, laid with a pool that has
// a card for every place: found as a child finds it, by the cards that stand on more lines than the
// rest. All the lines together count every place as often as the least counted one, and the places
// on more lines once more; so what those hold tells the sum of a line, where the whole shares out
// evenly among the lines. The sums so told are tried from the largest down, or the smallest up, and
// the first that some laying of the cards reaches is the key, its laying the example. The core of
// constraints lists what the places counted more can hold and finds each laying, within its one
// limit of work together.
import { type Constraint, constraintsLimit, solve } from "../../cores/constraints.js";
import { isObject, object } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { numbersGiven } from "./equal.js";
import { type Spot, toFill } from "./figure.js";
import {
  cardsOf,
  equalGoal,
  type Figure,
  type Goal,
  goalNames,
  readGoal,
  valueFault,
} from "./goals.js";
import type { Line } from "./magic.js";
import { type Extreme, numberGoalNames } from "./number.js";

/** A place of a laying, by its index, and the line that tells its number, or null where it is chosen. */
interface Laid {
  readonly at: number;
  readonly by: string | null;
}

/** The goal of the largest or the smallest sum of a line, with the laying that reaches it. */
export interface LineSumGoal {
  readonly asks: "line-sum";
  readonly to: Extreme;
  readonly lines: readonly Line[];
  /** The number of each place to fill, by its index: those of the most lines first. */
  readonly example: ReadonlyMap<number, number>;
  /** The places to fill in the order a child lays the example, each with the line that tells it. */
  readonly laying: readonly Laid[];
  readonly answer: number;
  readonly witness: { readonly [member: string]: Json };
}

/** The largest or the smallest sum of a line and how it was found, with the work it took. */
export type LineSum =
  | {
      readonly sum: number;
      readonly example: ReadonlyMap<number, number>;
      /** What the places on more lines hold at most, or at least, each as often as it is over. */
      readonly bound: number;
      /** The sums tried before it, that share out evenly and that no laying of the cards reaches. */
      readonly lost: readonly number[];
      readonly work: number;
    }
  | { readonly end: "none" | "undecided"; readonly work: number };

/** On how many lines each place stands. */
const linesOf = (figure: Figure, lines: readonly Line[]): readonly number[] =>
  figure.places.map((_, at) => lines.filter(({ slots }) => slots.includes(at)).length);

const total = (numbers: readonly number[]): number => numbers.reduce((all, n) => all + n, 0);

/**
 * The largest or the smallest sum every line can make, each card of the pool laid once, a card for
 * every place to fill; none where no laying makes the lines equal.
 */
export function extremeSum(
  figure: Pick<Figure, "places"> & {
    readonly box: readonly number[];
    readonly equal: readonly Line[];
  },
  to: Extreme,
  workLimit = constraintsLimit,
): LineSum {
  const { places, box, equal: lines } = figure;
  const given = numbersGiven(places);
  const counts = linesOf(figure as Figure, lines);
  const least = Math.min(...counts);
  const over = (at: number): number => (counts[at] as number) - least;
  const open = places.flatMap((spot, at) => (toFill(spot) ? [at] : []));
  // The places on more lines first: what they hold is chosen first, and the rest follows.
  const order = [...open.filter((at) => over(at) > 0), ...open.filter((at) => over(at) === 0)];
  const more = order.filter((at) => over(at) > 0);
  const domains = order.map(() => cardsOf(box));
  const pool = (count: number): Constraint => ({
    kind: "pool",
    variables: Array.from({ length: count }, (_, v) => v),
    values: box,
  });
  const extra = (numbers: readonly number[]): number =>
    total(more.map((at, v) => over(at) * (numbers[v] as number)));
  let work = 0;
  let extras: readonly number[] = [0];
  if (more.length > 0) {
    const problem = { domains: domains.slice(0, more.length), constraints: [pool(more.length)] };
    const listed = solve(problem, workLimit, true);
    work += listed.work;
    if ("undecided" in listed) return { end: "undecided", work };
    extras = [...new Set(listed.solutions.map(extra))].sort((a, b) =>
      to === "largest" ? b - a : a - b,
    );
  }
  // Every place as often as the least counted, and the numbers given on more lines once more.
  const counted =
    least * (total([...given.values()]) + total(box)) +
    total([...given].map(([at, number]) => over(at) * number));
  const lost: number[] = [];
  for (const held of extras) {
    if ((counted + held) % lines.length !== 0) continue;
    const sum = (counted + held) / lines.length;
    const constraints: Constraint[] = [pool(order.length)];
    if (more.length > 0) {
      const terms = more.map((at, variable) => ({ variable, factor: over(at) }));
      constraints.push({ kind: "linear", terms, relation: "equal", total: held });
    }
    let keeps = true;
    for (const { slots } of lines) {
      const variables = slots.filter((at) => !given.has(at)).map((at) => order.indexOf(at));
      const left = sum - total(slots.map((at) => given.get(at) ?? 0));
      if (variables.length > 0) constraints.push({ kind: "sum", variables, total: left });
      else keeps &&= left === 0;
    }
    if (!keeps) continue;
    const solved = solve({ domains, constraints }, workLimit - work);
    work += solved.work;
    if ("undecided" in solved) return { end: "undecided", work };
    const [laid] = solved.solutions;
    if (laid !== undefined) {
      const example = new Map(order.map((at, v) => [at, laid[v] as number]));
      return { sum, example, bound: extras[0] as number, lost, work };
    }
    lost.push(sum);
  }
  return { end: "none", work };
}

/** Whether lines with no place in common cover the whole figure, as a grid's rows: its numbers tell the sum. */
function covered(lines: readonly Line[]): boolean {
  const taken = new Set<number>();
  for (const { slots } of lines) {
    if (slots.every((at) => !taken.has(at))) for (const at of slots) taken.add(at);
  }
  return lines.every(({ slots }) => slots.every((at) => taken.has(at)));
}

/**
 * The order a child fills places in: first those on more lines, for with them laid the whole tells
 * the sum of a line; then a place that a line leaves alone open, told by that line, before the next
 * of the order, which is chosen. A line whole already tells the sum too, and on a grid all the
 * numbers do, shared among its rows, before any is laid; before the sum is known no
 * line tells a place.
 */
function layingOf(
  lines: readonly Line[],
  order: readonly number[],
  shared: ReadonlySet<number>,
): readonly Laid[] {
  const open = new Set(order);
  const laying: Laid[] = [];
  const told = covered(lines);
  const openOf = ({ slots }: Line): readonly number[] => slots.filter((at) => open.has(at));
  for (;;) {
    const known =
      told ||
      order.every((at) => !shared.has(at) || !open.has(at)) ||
      lines.some((line) => openOf(line).length === 0);
    const line = known ? lines.find((one) => openOf(one).length === 1) : undefined;
    const [next] = line === undefined ? open : openOf(line);
    if (next === undefined) return laying;
    open.delete(next);
    laying.push({ at: next, by: line?.id ?? null });
  }
}

/** The goal of the largest or the smallest sum, or undefined with its error added. */
function readLineSum(
  to: Extreme,
  value: unknown,
  figure: Figure,
  errors: SceneError[],
): LineSumGoal | undefined {
  const path = `/goal/${to}`;
  const { places, box, once, equal: lines } = figure;
  const open = places.filter(toFill).length;
  if (
    value !== true ||
    lines === null ||
    box === null ||
    !once ||
    box.length !== open ||
    open === 0
  ) {
    errors.push({
      path,
      message: `true, beside a pool of cards, "once": true, with one for each of the ${open} places to fill`,
    });
    return undefined;
  }
  const found = extremeSum({ places, box, equal: lines }, to);
  if ("end" in found) {
    errors.push({ path, message: valueFault(figure, found.end) });
    return undefined;
  }
  const id = (at: number): string => (places[at] as Spot).id;
  const counts = linesOf(figure, lines);
  const least = Math.min(...counts);
  const more = places.flatMap((_, at) => ((counts[at] as number) > least ? [at] : []));
  return {
    asks: "line-sum",
    to,
    lines,
    example: found.example,
    laying: layingOf(lines, [...found.example.keys()], new Set(more)),
    answer: found.sum,
    witness: {
      all: total([...numbersGiven(places).values(), ...box]),
      shared: more.map(id),
      bound: found.bound,
      lost: [...found.lost],
      places: [...found.example.keys()].map(id),
      example: [...found.example.values()],
    },
  };
}

/**
 * The goal of a figure whose lines are equal, their sum untold: the figure's own, or the largest or
 * the smallest sum its cards make; undefined with its errors added.
 */
export function readEqualGoal(
  value: unknown,
  figure: Figure,
  errors: SceneError[],
): Goal | LineSumGoal | undefined {
  const to = numberGoalNames.find((name) => isObject(value) && Object.hasOwn(value, name));
  if (to === undefined) return readGoal(value, figure, errors);
  const names = [...goalNames, equalGoal, ...numberGoalNames];
  const before = errors.length;
  const members = object(value, "/goal", errors, [], names);
  if (members === undefined || errors.length > before) return undefined;
  if (Object.keys(members).length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${names.join(" or ")}` });
    return undefined;
  }
  return readLineSum(to, members[to], figure, errors);
}

/** Whether numbers, by their places' indexes, fill every place and make every line its sum. */
export const reachesSum = (
  { lines, example, answer }: LineSumGoal,
  numbers: ReadonlyMap<number, number>,
): boolean =>
  [...example.keys()].every((at) => numbers.has(at)) &&
  lines.every(({ slots }) => total(slots.map((at) => numbers.get(at) ?? 0)) === answer);
