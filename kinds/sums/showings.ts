// What the solver's showings of sums lay, of the class solve, which a child's interface never
// offers and the tutor may call in a walkthrough: the order a child fills a figure in, each place
// with its number and the line, the pair of bricks, the column or the cell of its letter that gives
// it, show_steps; every place's number, the asked one framed, show_answer; and every total the
// darts thrown can score, small ones first, each with one line of darts, show_totals. Each is read off the scene as its
// goals are, on the core of constraints or, of thousands, by its rules, and none reads the state: a
// learner's fills change no answer. Each call of the core is held to the core's one limit of work.
import { constraintsLimit, force } from "../../cores/constraints.js";
import { columnOf } from "./column.js";
import { forcedEqual, numbersGiven } from "./equal.js";
import type { Rule, Spot } from "./figure.js";
import { figureProblem, workedOut } from "./goals.js";
import { togetherWith } from "./kind.js";
import type { LineSumGoal } from "./lineSum.js";
import { type DigitNumber, digitsTold } from "./number.js";
import { endings, factorPart, onesAt, type Product, RESULT } from "./product.js";
import { figureOf, type Scene } from "./scene.js";
import { madeBy, maxScore } from "./targets.js";
import { maxNumber } from "./wall.js";

/** A step of show_steps: a place, its number, and why. */
export interface SolvingStep {
  /** The place, by its part. */
  readonly at: string;
  readonly number: number;
  /**
   * The rule that gives the number, by its clue: the line, or the brick above whose sum it is — the
   * place itself where it is filled from the two under it; null for a try, the "?" where no line or
   * pair has one place unknown, its number the derivation's.
   */
  readonly by: string | null;
  /**
   * What the step rings: the line's or the column's part, the two bricks of the pair that give the
   * number, or the cell of the same letter it comes from.
   */
  readonly ring: readonly string[];
}

/** What show_answer lays: each place's number, by its part, in the places' order, and the "?". */
export interface Answer {
  readonly numbers: { readonly [place: string]: number };
  readonly asked: string | null;
}

/** A total of show_totals and the scores of one line of darts that makes it, ascending. */
export interface DartTotal {
  readonly total: number;
  readonly darts: readonly number[];
}

/**
 * The number of each place to fill that every filling gives it, by the place's index, as the
 * core's derivation of the figure leaves it; none where no filling holds, as on a scene with no
 * goal whose numbers given disagree; null past the core's limit of work.
 */
function settled(scene: Scene, workLimit: number): ReadonlyMap<number, number> | null {
  if (scene.goal?.asks === "line-sum") return scene.goal.example;
  const { end, numbers } = workedOut(figureOf(scene), null, workLimit);
  if (end === "contradiction") return new Map();
  return end === "undecided" && numbers.size === 0 ? null : numbers;
}

/**
 * The digits a showing lays in a number, the first laid first: of the largest or the smallest the
 * goal's, told by no part; where the "?" is asked, every place the tests settle and what tells it.
 */
function laidDigits(scene: Scene): ReturnType<typeof digitsTold> {
  const goal = scene.goal;
  if (goal?.asks === "value") return digitsTold(scene.places, scene.number as DigitNumber);
  if (goal === null || !("digits" in goal)) return [];
  return [...goal.digits].map(([place, digit]) => ({ place, digit, by: [] }));
}

/**
 * Whether a showing writes a place's number: a column's carry place with no ten carried holds
 * nothing, as the child writes none there.
 */
const written = (scene: Scene, place: number, number: number): boolean =>
  number !== 0 || (scene.places[place] as Spot).carry !== true;

/**
 * What the rules give of the numbers given and those laid, step by step, each by its rule; null past
 * the core's limit of work. Equal lines are held against each other two at a time, where the core
 * would try every number of thousands.
 */
function forcedNext(
  scene: Scene,
  laid: ReadonlyMap<number, number>,
  workLimit: number,
): readonly { readonly place: number; readonly value: number; readonly rule: Rule }[] | null {
  if (scene.magic?.equal === true && !scene.once) {
    const from = new Map([...numbersGiven(scene.places), ...laid]);
    const { steps } = forcedEqual(scene.rules, from, maxNumber);
    return steps.map(({ place, number, rule }) => ({ place, value: number, rule }));
  }
  const made = figureProblem(figureOf(scene), { fixed: laid });
  const forcing = force(made.problem, workLimit);
  if ("undecided" in forcing) return null;
  return forcing.steps.map(({ variable, value, by }) => ({
    place: made.places[variable] as number,
    value,
    // Only a rule gives a value: the pool's constraint says which values a place may take.
    rule: scene.rules.find(
      (r) => r.clue === made.clues[by] && r.against === made.against.get(by),
    ) as Rule,
  }));
}

/**
 * The steps of the largest or the smallest sum of equal lines: a place that a line leaves alone
 * open, told by that line, before any other; else the next of the laying, those of the most lines
 * first, chosen and so told by nothing.
 */
function lineSumSteps(scene: Scene, { lines, example }: LineSumGoal): readonly SolvingStep[] {
  const open = new Set(example.keys());
  const steps: SolvingStep[] = [];
  for (;;) {
    const line = lines.find(({ slots }) => slots.filter((at) => open.has(at)).length === 1);
    const [next] = open;
    const place = line?.slots.find((at) => open.has(at)) ?? next;
    if (place === undefined) return steps;
    open.delete(place);
    const by = steps.length > 0 ? (line?.id ?? null) : null;
    steps.push({
      at: (scene.places[place] as Spot).id,
      number: example.get(place) as number,
      by,
      ring: by === null ? [] : [by],
    });
  }
}

/**
 * The steps of a product in one line, as a child finds it: a ones' cell that the last digits alone
 * leave one digit, from the ones' cells; once a factor is laid whole, every cell of the other, from
 * that factor and the result, and then the result's, from both factors; else the "?" is tried, or the first cell from the ones that every filling
 * gives one digit.
 */
function productSteps(
  scene: Scene,
  product: Product,
  numbers: ReadonlyMap<number, number>,
): readonly SolvingStep[] {
  const { places } = scene;
  const id = (at: number): string => (places[at] as Spot).id;
  const laid = new Map(numbersGiven(places));
  const ones = onesAt(product);
  const steps: SolvingStep[] = [];
  const lay = (at: number, by: string | null, ring: readonly string[]): void => {
    for (const cell of [at, ...togetherWith(scene, at)]) {
      if (laid.has(cell)) continue;
      const number = numbers.get(cell) as number;
      laid.set(cell, number);
      steps.push({ at: id(cell), number, by, ring: cell === at ? ring : [id(at)] });
    }
  };
  const [a, b] = product.rows as [number, number, number];
  const rows = [
    { part: factorPart(1), cells: Array.from({ length: a }, (_, i) => i) },
    { part: factorPart(2), cells: Array.from({ length: b }, (_, i) => a + i) },
  ];
  for (;;) {
    const open = [...numbers.keys()]
      .filter((at) => !laid.has(at))
      .sort((x, y) => columnOf(places[x] as Spot) - columnOf(places[y] as Spot) || x - y);
    const [first] = open;
    if (first === undefined) return steps;
    const ends = endings(product, places, laid);
    const told = ones.findIndex(
      (at, i) => open.includes(at) && ends.every((digits) => digits[i] === ends[0]?.[i]),
    );
    const known = rows.find(({ cells }) => cells.every((at) => laid.has(at)));
    if (told >= 0) {
      const at = ones[told] as number;
      lay(at, RESULT, ones.filter((other) => other !== at).map(id));
    } else if (known !== undefined) {
      const other = open.find((at) => at < a + b);
      if (other !== undefined) lay(other, RESULT, [known.part, RESULT]);
      else lay(first, RESULT, [factorPart(1), factorPart(2)]);
    } else lay(open.includes(scene.asked ?? -1) ? (scene.asked as number) : first, null, []);
  }
}

/**
 * show_steps: each place to fill in the order a child fills it, a line, a pair of bricks or a
 * column with one place unknown first, as the core's forcing gives it from the numbers given and
 * those laid before; where no rule gives one, the "?" is tried with its number, else the first
 * place whose number every filling gives — on a column the first of the column nearest the ones,
 * as a child starts from the ones, else in the places' order. A place no filling settles is left
 * out, and so is every place past the core's limit of work; a carry of no ten is laid and not
 * shown. A number of digits is laid from its first place, each step of no rule; where its "?" is asked, each place the tests settle, in the order they do,
 * ringing what tells it. Null on a
 * target, which has no place to fill.
 */
export function solvingSteps(
  scene: Scene,
  workLimit = constraintsLimit,
): readonly SolvingStep[] | null {
  if (scene.targets !== null) return null;
  if (scene.number !== null) {
    return laidDigits(scene).map(({ place, digit, by }) => ({
      at: (scene.places[place] as Spot).id,
      number: digit,
      by: null,
      ring: by,
    }));
  }
  if (scene.goal?.asks === "line-sum") return lineSumSteps(scene, scene.goal);
  const numbers = settled(scene, workLimit);
  if (numbers === null) return [];
  if (scene.product !== null) return productSteps(scene, scene.product, numbers);
  const id = (index: number): string => (scene.places[index] as Spot).id;
  const laid = new Map<number, number>();
  const steps: SolvingStep[] = [];
  for (;;) {
    const forced = forcedNext(scene, laid, workLimit);
    if (forced === null) return steps;
    for (const { place, value, rule } of forced) {
      const clue = rule.clue;
      // A line or a column rings itself; a pair of bricks, or a letter's other cell, the place
      // the number comes from, since a letter's rule is named by a cell of its own.
      const ring =
        rule.head === null && !scene.places.some((spot) => spot.id === clue)
          ? [clue, ...(rule.against === undefined ? [] : [rule.against])]
          : rule.terms.filter((term) => term.at !== place).map((term) => id(term.at));
      laid.set(place, value);
      if (written(scene, place, value))
        steps.push({ at: id(place), number: value, by: clue, ring });
    }
    // A column's places by their columns from the ones, the sort keeping the places' order within
    // one; every other figure's places stand in column 0, in their order.
    const open = [...numbers.keys()]
      .filter((place) => !laid.has(place))
      .sort(
        (a, b) => columnOf(scene.places[a] as Spot) - columnOf(scene.places[b] as Spot) || a - b,
      );
    const next = open.includes(scene.asked ?? -1) ? (scene.asked as number) : open[0];
    if (next === undefined) return steps;
    const number = numbers.get(next) as number;
    laid.set(next, number);
    if (written(scene, next, number)) steps.push({ at: id(next), number, by: null, ring: [] });
  }
}

/**
 * show_answer: the number of every place to fill that every filling gives it, the "?" among them,
 * a carry of no ten left out, and the "?" to frame; none past the core's limit of work. Null on a
 * target.
 */
export function answer(scene: Scene, workLimit = constraintsLimit): Answer | null {
  if (scene.targets !== null) return null;
  const settledNumbers =
    scene.number === null
      ? (settled(scene, workLimit) ?? new Map<number, number>())
      : new Map(laidDigits(scene).map(({ place, digit }) => [place, digit]));
  const numbers: Record<string, number> = {};
  scene.places.forEach((spot, index) => {
    const number = settledNumbers.get(index);
    if (number !== undefined && written(scene, index, number)) numbers[spot.id] = number;
  });
  const asked = scene.asked === null ? null : (scene.places[scene.asked] as Spot).id;
  return { numbers, asked };
}

/**
 * show_totals: every total the darts thrown at the scene's one board can score together, two in
 * one ring allowed, ascending, each with the first line of darts the core's search finds for it,
 * its scores ascending; empty past the core's limit of work. Null where the scene throws no darts.
 */
export function dartTotals(
  scene: Scene,
  workLimit = constraintsLimit,
): readonly DartTotal[] | null {
  const board = scene.targets?.[0];
  if (board === undefined || scene.throws === 0) return null;
  const totals = Array.from({ length: maxScore + 1 }, (_, n) => n);
  const found = madeBy(board, scene.throws, totals, workLimit);
  if (found === undefined) return [];
  return totals.flatMap((total, i) => {
    const darts = found.made[i] as readonly number[] | null;
    return darts === null ? [] : [{ total, darts }];
  });
}
