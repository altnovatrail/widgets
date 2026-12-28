// What a supposition of sums lays on the figure, the move of a fork's option: the number supposed,
// faded; what the rules then force, step by step, each place a line or a brick gives its one number
// while a card of the box is left for it, faded too; and the ring of the first line or brick whose
// sum breaks, or else of the first place no card can fill. Of a grid whose lines are equal it is the
// two lines that then differ, and what each comes to is written out; of a number with tests, each
// test's yes or no. Of a triangle, a cross or a star whose lines are equal and take a pool's cards,
// the cards left are laid too, as the core finds them, or the number itself is ringed where none
// can be; of a product in one line, the last digits that miss, or the result shared by the factor
// laid. The core of constraints forces it from
// the figure's numbers given, the state's fills and the number supposed; a learner makes no
// supposition by a tap: the lesson's fork plays it by its option.
import { constraintsLimit, force, solve } from "../../cores/constraints.js";
import { type Against, forcedEqual, heldAgainst, numbersGiven } from "./equal.js";
import { type Spot, toFill } from "./figure.js";
import { figureProblem, POOL, workedOut } from "./goals.js";
import { filledOf, type State, supposedOf, togetherWith } from "./kind.js";
import type { Line } from "./magic.js";
import { canShare, type DigitNumber, supposedNumber, type TestNumber, testPart } from "./number.js";
import {
  type Division,
  onesAt,
  type Product,
  RESULT,
  SMALLER,
  supposedProduct,
  WORKING,
} from "./product.js";
import { figureOf, type Scene } from "./scene.js";
import { maxNumber } from "./wall.js";

/** A number a rule gives a place: the place's part, the number and the rule's clue. */
export interface Forced {
  readonly at: string;
  readonly number: number;
  /** The line or the brick above, by its part, whose sum gives it. */
  readonly by: string;
}

/** What a supposition lays. */
export interface Supposition {
  /** The place supposed, by its part, and the number. */
  readonly at: string;
  readonly number: number;
  /** What the rules force from it, in the order a child fills the figure. */
  readonly forced: readonly Forced[];
  /**
   * The part the panel rings: the first line or brick above, in the figure's order, whose sum
   * breaks once its places all hold a number; else the first place a rule leaves no card for;
   * null where nothing breaks.
   */
  readonly ring: string | null;
  /** What breaks with the part ringed, ringed too: the other of two equal lines, a second test. */
  readonly also?: readonly string[];
  /** The two equal lines the number is read against, written out; absent where neither tells. */
  readonly against?: Against;
  /** Whether the number laid can be shared by each of its tests; absent where a place is open. */
  readonly tests?: readonly { readonly by: TestNumber; readonly holds: boolean }[];
  /** A product's result shared by the factor laid; absent where neither factor is laid whole. */
  readonly division?: Division;
}

/**
 * What the state's supposition lays, or null where it holds none. A forcing past the core's limit of
 * work forces nothing and rings nothing.
 */
export function supposition(
  scene: Scene,
  state: State,
  workLimit = constraintsLimit,
): Supposition | null {
  const supposed = supposedOf(scene, state);
  if (supposed === null) return null;
  const fixed = new Map(filledOf(scene, state));
  // A letter's other cells take the digit supposed in one, whatever the state put there.
  for (const index of togetherWith(scene, supposed.index)) fixed.delete(index);
  fixed.set(supposed.index, supposed.number);
  if (scene.number !== null) return supposedDigit(scene, supposed, fixed);
  if (scene.magic?.equal === true && !scene.once) {
    return supposedEqual(scene, scene.magic.lines, supposed, fixed);
  }
  const laid =
    scene.product === null
      ? forcedFrom(scene, supposed, fixed, workLimit)
      : supposedFactor(scene, scene.product, supposed, fixed);
  return inEveryCell(scene, supposed, laid);
}

/** What a digit supposed in a product gives its cells, or where it breaks, and the division read. */
function supposedFactor(
  scene: Scene,
  product: Product,
  { index, number }: { readonly index: number; readonly number: number },
  fixed: ReadonlyMap<number, number>,
): Supposition {
  const laid = new Map([...numbersGiven(scene.places), ...fixed]);
  const cells = [index, ...togetherWith(scene, index)];
  for (const cell of cells) laid.set(cell, number);
  const { forced, breaks, division } = supposedProduct(product, scene.places, laid, cells);
  const id = (place: number): string => (scene.places[place] as Spot).id;
  const rings = {
    ends: id(onesAt(product)[2]),
    division: WORKING,
    order: SMALLER,
    cell: id(index),
  };
  return {
    at: id(index),
    number,
    forced: [...forced].map(([place, digit]) => ({ at: id(place), number: digit, by: RESULT })),
    ring: breaks === null ? null : rings[breaks],
    ...(division === null ? {} : { division }),
  };
}

/** What the rules force from a number supposed, and the ring where one breaks. */
function forcedFrom(
  scene: Scene,
  supposed: { readonly index: number; readonly number: number },
  fixed: ReadonlyMap<number, number>,
  workLimit: number,
): Supposition {
  const made = figureProblem(figureOf(scene), { fixed, cards: true });
  const at = (scene.places[supposed.index] as Spot).id;
  const forcing = force(made.problem, workLimit);
  if ("undecided" in forcing) return { at, number: supposed.number, forced: [], ring: null };
  const place = (variable: number): string =>
    (scene.places[made.places[variable] as number] as Spot).id;
  const forced = forcing.steps.map((step) => ({
    at: place(step.variable),
    number: step.value,
    by: made.clues[step.by] as string,
  }));
  const other = forcing.end === "broken" ? made.against.get(forcing.constraint) : undefined;
  // Equal lines of which no two tell the number wrong may still leave it no filling by the cards.
  const solved =
    scene.magic?.equal === true && forcing.end !== "broken" && forcing.end !== "stuck"
      ? solve(made.problem, workLimit)
      : null;
  const lost = (): boolean =>
    solved !== null && !("undecided" in solved) && solved.outcome === "none";
  // Off a grid the cards left are laid too: a child sees the number work, or fail, on the whole.
  const filling =
    scene.magic?.shape === "grid" || solved === null || "undecided" in solved
      ? undefined
      : solved.solutions[0];
  const told = new Set(forcing.steps.map((step) => step.variable));
  const rest = (filling ?? []).flatMap((number, variable) =>
    told.has(variable) || fixed.has(made.places[variable] as number)
      ? []
      : [{ at: place(variable), number, by: POOL }],
  );
  const ring =
    forcing.end === "broken"
      ? (made.clues[forcing.constraint] as string)
      : forcing.end === "stuck"
        ? place(forcing.variable)
        : lost()
          ? at
          : null;
  const against =
    scene.magic?.equal === true && (scene.magic.shape === "grid" || other !== undefined)
      ? heldAgainst(
          { ...scene, lines: scene.magic.lines },
          new Map([
            ...numbersGiven(scene.places),
            ...fixed,
            ...forcing.steps.map((s) => [made.places[s.variable] as number, s.value] as const),
          ]),
          other === undefined
            ? null
            : (scene.rules.find((r) => r.clue === ring && r.against === other) ?? null),
          supposed.index,
        )
      : null;
  return {
    at,
    number: supposed.number,
    forced: [...forced, ...rest],
    ring,
    ...(other === undefined ? {} : { also: [other] }),
    ...(against === null ? {} : { against }),
  };
}

/**
 * What a number supposed in a grid of equal lines gives the rest, two lines at a time, whatever the
 * box holds, for the box is what the task offers for its "?", not what fills the grid; the two lines
 * that then differ, ringed, and what each comes to; or the number itself, ringed, where only all the
 * lines together leave it no filling.
 */
function supposedEqual(
  scene: Scene,
  lines: readonly Line[],
  { index, number }: { readonly index: number; readonly number: number },
  fixed: ReadonlyMap<number, number>,
): Supposition {
  const { places, rules } = scene;
  const id = (place: number): string => (places[place] as Spot).id;
  const laid = new Map([...numbersGiven(places), ...fixed]);
  const { steps, differ } = forcedEqual(rules, laid, maxNumber);
  for (const step of steps) laid.set(step.place, step.number);
  const against = heldAgainst({ places, rules, lines }, laid, differ, index);
  // Where no two lines differ yet, all of them together may still leave the number no filling.
  const held = places.map((spot, place) => ({ ...spot, holds: laid.get(place) ?? spot.holds }));
  const lost =
    differ === null && workedOut({ ...figureOf(scene), places: held }).end === "contradiction";
  return {
    at: id(index),
    number,
    forced: steps.map(({ place, number, rule }) => ({ at: id(place), number, by: rule.clue })),
    ring: differ?.clue ?? (lost ? id(index) : null),
    ...(differ === null ? {} : { also: [differ.against as string] }),
    ...(against === null ? {} : { against }),
  };
}

/**
 * A supposition with the digit supposed in every cell of its letter: a cell the rules did not force
 * it into, a first cell under a 0 or one past where a rule broke, takes it too, so that no letter
 * shows two digits; the first cell that may not hold it is what breaks.
 */
function inEveryCell(
  scene: Scene,
  { index, number }: { readonly index: number; readonly number: number },
  laid: Supposition,
): Supposition {
  const cells = togetherWith(scene, index).map((i) => scene.places[i] as Spot);
  const without = cells.filter(
    ({ id }) => id !== laid.at && !laid.forced.some((step) => step.at === id),
  );
  const barred =
    cells.length > 1 ? cells.find(({ values }) => values?.includes(number) === false) : undefined;
  return {
    ...laid,
    forced: [...without.map(({ id }) => ({ at: id, number, by: id })), ...laid.forced],
    ring: barred?.id ?? laid.ring,
  };
}

/**
 * What a digit supposed in a number lays: the rest of the largest or the smallest number that the
 * goal asks, round it and the digits put there, and the ring of the place that breaks a condition,
 * a 0 first or ones of the other parity, and of the tests it fails. Of a number with no such goal
 * the digit lies alone.
 */
function supposedDigit(
  scene: Scene,
  { index, number }: { readonly index: number; readonly number: number },
  fixed: ReadonlyMap<number, number>,
): Supposition {
  const goal = scene.goal;
  const figure = scene.number as DigitNumber;
  const id = (place: number): string => (scene.places[place] as Spot).id;
  const { digits, breaks } = supposedNumber(
    figure,
    scene.box ?? [],
    goal?.asks === "largest" || goal?.asks === "smallest" ? goal : null,
    new Map([...numbersGiven(scene.places), ...fixed]),
  );
  const forced = [...digits]
    .filter(([place]) => !fixed.has(place) && toFill(scene.places[place] as Spot))
    .map(([place, digit]) => ({ at: id(place), number: digit, by: POOL }));
  const laid = scene.places.flatMap((_, place) => digits.get(place) ?? []);
  const whole = figure.by.length > 0 && laid.length === scene.places.length;
  const tests = figure.by.map((by) => ({ by, holds: canShare(laid, by) }));
  const fails = whole ? tests.filter(({ holds }) => !holds).map(({ by }) => testPart(by)) : [];
  const [ring, ...also] = [...(breaks === null ? [] : [id(breaks)]), ...fails];
  return {
    at: id(index),
    number,
    forced,
    ring: ring ?? null,
    ...(also.length > 0 ? { also } : {}),
    ...(whole ? { tests } : {}),
  };
}
