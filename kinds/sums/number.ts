// A number laid of digits, the fifth figure of sums: two to four places side by side, the ones on
// the right. Either every place is empty and the row of options a pool of digit cards, each to go
// into one place; or the scene gives some of its digits and the box is the digits, each as often as
// asked. It may name one or two numbers it can be shared by, its tests, and have the sum of its
// digits written beside it. Its goals are the largest and the smallest number the box makes,
// perhaps an even or an odd one, and, of a number with digits given, the digit on its "?"; no
// number starts with 0. The number is found on the core of constraints, the first place first, as
// a child lays it: at each place the best digit of the box with which some digits still fill the
// places after it, so a condition on the ones changes the choice as late as it can. A test by 2, 5
// or 10 is read off the ones, by 4 or 25 off the last two digits, by 8 off the last three, by 3 or 9
// off the sum of the digits, a variable of its own, and by 11 off another, the sum of every second
// digit from the first less the sum of the others. The scene may have those two sums written.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  type Step,
  solve,
  tell,
} from "../../cores/constraints.js";
import { array, integer, object, pointer } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { numbersGiven } from "./equal.js";
import { type Holds, type Spot, toFill } from "./figure.js";
import { cardsOf, type Goal } from "./goals.js";

/** The fewest and the most places of a number. */
export const minPlaces = 2;
export const maxPlaces = 4;

/** The numbers a test asks whether the number can be shared by, and how many tests it has at most. */
export const testNumbers = [2, 3, 4, 5, 8, 9, 10, 11, 25] as const;
export type TestNumber = (typeof testNumbers)[number];
export const maxTests = 2;

/** A place's part, by its column from the right, the ones 1, as a column's cell is counted. */
export const placePart = (column: number): string => `place-${column}`;

/** The part of the sum of the digits, written under the number. */
export const DIGIT_SUM = "digit-sum";

/** The part of the sums of the digits taken by turns, written under the number with their gap. */
export const ALTERNATING = "alternating";

/** How many of the last digits a test reads as a number of its own; the others read it otherwise. */
const lastRead: { readonly [by: number]: number } = { 4: 2, 25: 2, 8: 3 };

/** What a test reads of the digits laid as a number of its own: the last two, or three; else null. */
export const readBy = (digits: readonly number[], by: number): string | null => {
  const count = lastRead[by];
  return count === undefined ? null : digits.slice(-count).join("");
};

/** The two sums of the digits taken by turns: of the first, the third and so on, and of the others. */
export const byTurns = <T>(digits: readonly T[]): readonly [readonly T[], readonly T[]] => [
  digits.filter((_, i) => i % 2 === 0),
  digits.filter((_, i) => i % 2 === 1),
];

/** A test's part, by the number the figure is to be shared by. */
export const testPart = (by: number): string => `test-${by}`;

/** The figure as the drawing and the moves read it. */
export interface DigitNumber {
  readonly places: number;
  /** Whether the scene writes its places, so that the box is no pool of cards. */
  readonly given: boolean;
  /** What it is to be shared by with none left over, in the scene's order. */
  readonly by: readonly TestNumber[];
  /** Whether the sum of its digits is written beside it. */
  readonly digitSum: boolean;
  /** Whether the sums of its digits taken by turns are written beside it, and their gap. */
  readonly alternating: boolean;
}

/** A place of a number: its part and its column from the right. */
export interface DigitPlace extends Spot {
  readonly column: number;
}

/** The goals of a number the box makes, by their names, and that of its "?". */
export const numberGoalNames = ["largest", "smallest"] as const;
export type Extreme = (typeof numberGoalNames)[number];
export const digitGoal = "value";

/** What a goal asks beside the largest or the smallest; true asks nothing more. */
export const parities = ["even", "odd"] as const;
export type Parity = (typeof parities)[number];

/** The goal of a number, with its key and the digits that make it. */
export interface NumberGoal {
  readonly asks: Extreme;
  readonly parity: Parity | null;
  /** The digit of each place to fill, by its index, the first place first. */
  readonly digits: ReadonlyMap<number, number>;
  readonly answer: number;
  readonly witness: { readonly [member: string]: Json };
}

/** A place as a scene writes it: a digit, nothing or the "?"; or undefined with its error added. */
function readPlace(value: unknown, path: string, errors: SceneError[]): Holds | undefined {
  if (value === null || value === "?") return value;
  if (typeof value === "number") return integer(value, path, errors, 0, 9);
  errors.push({ path, message: 'a digit from 0 to 9, null or "?"' });
  return undefined;
}

/** The places a scene writes, from the first; or undefined with its errors added. */
function readPlaces(value: unknown, errors: SceneError[]): Holds[] | undefined {
  const path = "/number/places";
  if (!Array.isArray(value)) {
    const count = integer(value, path, errors, minPlaces, maxPlaces);
    return count === undefined ? undefined : Array.from({ length: count }, () => null);
  }
  const before = errors.length;
  const items = array(value, path, errors, minPlaces, maxPlaces) ?? [];
  const places = items.map((item, i) => readPlace(item, pointer(path, i), errors) as Holds);
  if (places[0] === 0) {
    errors.push({ path: pointer(path, 0), message: "a digit from 1: no number starts with 0" });
  }
  const asked = places.flatMap((holds, i) => (holds === "?" ? [i] : []));
  for (const i of asked.slice(1)) {
    errors.push({ path: pointer(path, i), message: 'one "?" at most' });
  }
  return errors.length > before ? undefined : places;
}

/** The tests a scene names, each once; or undefined with its errors added. */
function readTests(value: unknown, errors: SceneError[]): TestNumber[] | undefined {
  if (value === undefined) return [];
  const items = array(value, "/number/by", errors, 1, maxTests);
  if (items === undefined) return undefined;
  const before = errors.length;
  for (const [i, item] of items.entries()) {
    const path = pointer("/number/by", i);
    if (!(testNumbers as readonly unknown[]).includes(item)) {
      errors.push({ path, message: `one of ${testNumbers.join(", ")}` });
    } else if (items.indexOf(item) < i) {
      errors.push({ path, message: "each test once" });
    }
  }
  return errors.length > before ? undefined : (items as TestNumber[]);
}

/** The number a scene gives and its places, from the first; or undefined with its errors added. */
export function readNumber(
  value: unknown,
  errors: SceneError[],
): { readonly number: DigitNumber; readonly places: readonly DigitPlace[] } | undefined {
  const members = object(value, "/number", errors, ["places"], ["by", "digit_sum", ALTERNATING]);
  if (members?.places === undefined) return undefined;
  const before = errors.length;
  const holds = readPlaces(members.places, errors);
  const by = readTests(members.by, errors);
  const digitSum = members.digit_sum ?? false;
  if (typeof digitSum !== "boolean") {
    errors.push({ path: "/number/digit_sum", message: "true or false" });
  }
  const alternating = members.alternating ?? false;
  if (typeof alternating !== "boolean") {
    errors.push({ path: "/number/alternating", message: "true or false" });
  }
  if (errors.length > before || holds === undefined || by === undefined) return undefined;
  const number = {
    places: holds.length,
    given: Array.isArray(members.places),
    by,
    digitSum: digitSum === true,
    alternating: alternating === true,
  };
  const places = holds.map((held, i): DigitPlace => {
    const column = holds.length - i;
    return { id: placePart(column), holds: held, column };
  });
  return { number, places };
}

/** The conditions a number keeps: no 0 first, the parity its ones have, and its tests. */
export interface Conditions {
  readonly first: boolean;
  readonly parity: Parity | null;
  readonly by: readonly TestNumber[];
}

/** Whether a digit in the ones makes a number of a parity. */
export const isOf = (parity: Parity, digit: number): boolean =>
  digit % 2 === (parity === "even" ? 0 : 1);

/** Whether a number of these digits can be shared with none left over. */
export const canShare = (digits: readonly number[], by: number): boolean =>
  digits.reduce((all, digit) => all * 10 + digit, 0) % by === 0;

const digits = Array.from({ length: 10 }, (_, n) => n);

/** A number's places as a problem of the core, and each constraint's clue. */
interface NumberProblem {
  readonly problem: Problem;
  readonly clues: readonly string[];
  /** The parts the variables after the places stand for, in their order. */
  readonly sums: readonly string[];
}

/** Every row of so many digits that make a number shared by a test with none left over. */
const lastRows = (count: number, by: number): readonly (readonly number[])[] =>
  Array.from({ length: Math.ceil(Number(`1${"0".repeat(count)}`) / by) }, (_, n) =>
    [...String(n * by).padStart(count, "0")].map(Number),
  );

/**
 * The places as a problem of the core, a variable for each, its values the digits it may hold; the
 * cards of a pool, where the box is one, kept to; and the conditions. A test by 3 or 9 brings one
 * variable more, the sum of the digits, and one by 11 another, what the first, the third and so on
 * come to less what the others do.
 */
function numberProblem(
  domains: readonly (readonly number[])[],
  pool: readonly number[] | null,
  { first, parity, by }: Conditions,
): NumberProblem {
  const constraints: Constraint[] = [];
  const clues: string[] = [];
  const add = (clue: string, constraint: Constraint) => {
    constraints.push(constraint);
    clues.push(clue);
  };
  const ones = domains.length - 1;
  const at = domains.map((_, place) => place);
  if (pool !== null) add("box", { kind: "pool", variables: at, values: pool });
  if (first) add(placePart(domains.length), { kind: "out", variable: 0, values: [0] });
  if (parity !== null) {
    const values = digits.filter((digit) => isOf(parity, digit));
    add(parity, { kind: "in", variable: ones, values });
  }
  const sums: string[] = [];
  const more: (readonly number[])[] = [];
  const sumOf = (part: string, values: readonly number[]): number => {
    if (!sums.includes(part)) {
      sums.push(part);
      more.push(values);
    }
    return domains.length + sums.indexOf(part);
  };
  const most = 9 * domains.length;
  const totals = Array.from({ length: most + 1 }, (_, n) => n);
  // The others are never one more than the first, the third and so on.
  const less = 9 * Math.floor(domains.length / 2);
  const gaps = Array.from({ length: most + 1 }, (_, n) => n - less);
  for (const n of by) {
    const count = Math.min(domains.length, lastRead[n] ?? 0);
    if (count > 0) {
      add(testPart(n), { kind: "together", variables: at.slice(-count), rows: lastRows(count, n) });
      continue;
    }
    const [variable, values] =
      n === 11
        ? [sumOf(ALTERNATING, gaps), gaps]
        : n % 3 === 0
          ? [sumOf(DIGIT_SUM, totals), totals]
          : [ones, digits];
    add(testPart(n), { kind: "in", variable, values: values.filter((value) => value % n === 0) });
  }
  for (const [i, part] of sums.entries()) {
    const turn = (place: number): number => (part === ALTERNATING && place % 2 === 1 ? -1 : 1);
    add(part, {
      kind: "linear",
      terms: [
        ...at.map((variable) => ({ variable, factor: turn(variable) })),
        { variable: domains.length + i, factor: -1 },
      ],
      relation: "equal",
      total: 0,
    });
  }
  return { problem: { domains: [...domains, ...more], constraints }, clues, sums };
}

/** A number laid: its digits from the first place, and what was tried before each and let go. */
interface LaidNumber {
  readonly digits: readonly number[];
  readonly lost: readonly (readonly number[])[];
}

/**
 * The largest or the smallest number that the box makes in so many places, each card once where it
 * is a pool, with the digits given or already laid, by their places' indexes, and the conditions;
 * null where it makes none.
 */
export function numberOf(
  places: number,
  { box, once }: { readonly box: readonly number[]; readonly once: boolean },
  to: Extreme,
  laid: ReadonlyMap<number, number>,
  keeps: Conditions,
): LaidNumber | null {
  const cards = cardsOf(box);
  const domains = Array.from({ length: places }, (_, place): readonly number[] => {
    const digit = laid.get(place);
    return digit === undefined ? cards : [digit];
  });
  const fills = (): boolean => {
    const { problem } = numberProblem(domains, once ? box : null, keeps);
    const solved = solve(problem, constraintsLimit);
    return !("undecided" in solved) && solved.outcome !== "none";
  };
  const lost: number[][] = [];
  for (let place = 0; place < places; place++) {
    const tried = [...(domains[place] as readonly number[])];
    if (to === "largest") tried.reverse();
    const best = tried.findIndex((digit) => {
      domains[place] = [digit];
      return fills();
    });
    if (best < 0) return null;
    lost.push(tried.slice(0, best));
  }
  return { digits: domains.map((domain) => domain[0] as number), lost };
}

/** What a number is to be, in the words of an error: "an even number shared by 2 and 9". */
const asked = (parity: Parity | null, by: readonly TestNumber[]): string =>
  `${parity === null ? "a" : `an ${parity}`} number${by.length === 0 ? "" : ` shared by ${by.join(" and ")}`}`;

/** A place to fill whose digit the tests settle, and the parts that tell it. */
export interface ToldDigit {
  readonly place: number;
  readonly digit: number;
  readonly by: readonly string[];
}

/**
 * Every place to fill that the digits given and the tests leave one digit, whatever the box holds,
 * in the order they are settled; each with the tests that tell it, and the sum of the digits, or
 * those taken by turns, where a test reads it.
 */
export function digitsTold(places: readonly Spot[], number: DigitNumber): readonly ToldDigit[] {
  const { problem, clues, sums } = placesProblem(places, number.by);
  const derived = derive(problem, constraintsLimit);
  if ("undecided" in derived) return [];
  const cluesOf = (variable: number, last: number): string[] =>
    derived.steps
      .slice(0, last + 1)
      .flatMap((step) => (step.variable === variable && "by" in step ? step.by : []))
      .map((index) => clues[index] as string);
  return derived.steps.flatMap(({ variable, left }, last): ToldDigit[] => {
    if (left.length !== 1 || variable >= places.length) return [];
    if (!toFill(places[variable] as Spot)) return [];
    const own = cluesOf(variable, last);
    const told = new Set([
      ...own,
      ...sums.flatMap((part, i) => (own.includes(part) ? cluesOf(places.length + i, last) : [])),
    ]);
    const parts = [
      ...number.by.map(testPart),
      ...(number.digitSum ? [DIGIT_SUM] : []),
      ...(number.alternating ? [ALTERNATING] : []),
    ];
    return [
      { place: variable, digit: left[0] as number, by: parts.filter((part) => told.has(part)) },
    ];
  });
}

/** The places as given and any digit on the rest, with a number's tests, as a problem of the core. */
const placesProblem = (places: readonly Spot[], by: readonly TestNumber[]): NumberProblem =>
  numberProblem(
    places.map(({ holds }) => (typeof holds === "number" ? [holds] : digits)),
    null,
    { first: true, parity: null, by },
  );

/**
 * The digit on the "?" by the core's tell, whatever other digits the box holds, and the steps that
 * tell it, the sum of the digits among them; or undefined with its error added.
 */
function readDigit(
  value: unknown,
  places: readonly Spot[],
  number: DigitNumber,
  box: readonly number[],
  errors: SceneError[],
): Goal | undefined {
  const path = `/goal/${digitGoal}`;
  const at = places.findIndex(({ holds }) => holds === "?");
  const id = places[at]?.id;
  if (id === undefined || value !== id) {
    const message =
      id === undefined
        ? 'a number with a "?", which the goal asks'
        : `the "?" of the number, ${id}`;
    errors.push({ path, message });
    return undefined;
  }
  const { problem, clues, sums } = placesProblem(places, number.by);
  const told = tell(problem, { variable: at }, constraintsLimit);
  if ("undecided" in told || told.outcome !== "told") {
    const none = !("undecided" in told) && told.outcome === "none";
    errors.push({
      path,
      message: none
        ? `${asked(null, number.by)} that some digit on "?" makes`
        : `${asked(null, number.by)} that one digit alone makes: two may stand on "?"`,
    });
    return undefined;
  }
  if (!box.includes(told.value)) {
    errors.push({ path: "/box", message: `a box that holds the answer, ${told.value}` });
    return undefined;
  }
  const stepJson = (step: Step): Json => ({
    place: places[step.variable]?.id ?? (sums[step.variable - places.length] as string),
    lost: [...step.lost],
    left: [...step.left],
    ...("by" in step
      ? { by: [...new Set(step.by.map((index) => clues[index] as string))] }
      : { tried: step.tried.map(stepJson) }),
  });
  return {
    asks: "value",
    at,
    answer: told.value,
    witness: { at: id, steps: told.steps.map(stepJson) },
  };
}

/**
 * The goal of a number: one of the largest and the smallest, true, "even" or "odd", or, where the
 * scene writes its places, the digit on its "?"; undefined with its error added, as where the box
 * makes no such number.
 */
export function readNumberGoal(
  value: unknown,
  places: readonly Spot[],
  number: DigitNumber,
  box: readonly number[] | null,
  errors: SceneError[],
): NumberGoal | Goal | undefined {
  const before = errors.length;
  const names = number.given ? ([digitGoal, ...numberGoalNames] as const) : numberGoalNames;
  const members = object(value, "/goal", errors, [], [...names]);
  if (members === undefined || errors.length > before) return undefined;
  const named = names.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path: "/goal", message: `one goal, ${names.join(" or ")}` });
    return undefined;
  }
  if (box === null) {
    errors.push({ path: "/goal", message: "a goal only beside the box, whose digits meet it" });
    return undefined;
  }
  if (asks === digitGoal) return readDigit(members.value, places, number, box, errors);
  const path = `/goal/${asks}`;
  const parity = parities.find((name) => name === members[asks]) ?? null;
  if (members[asks] !== true && parity === null) {
    errors.push({ path, message: `true, "${parities.join('" or "')}"` });
    return undefined;
  }
  const given = numbersGiven(places);
  const pool = { box, once: !number.given };
  const keeps = { first: true, parity, by: number.by };
  const laid =
    given.size === places.length ? null : numberOf(places.length, pool, asks, given, keeps);
  if (laid === null) {
    errors.push({
      path,
      message: `${asked(parity, number.by)} of ${places.length} places that the ${number.given ? "digits" : "cards"} of the box make, its first digit not 0`,
    });
    return undefined;
  }
  const open = places.flatMap((spot, place) => (toFill(spot) ? [{ id: spot.id, place }] : []));
  return {
    asks,
    parity,
    digits: new Map(open.map(({ place }) => [place, laid.digits[place] as number])),
    answer: laid.digits.reduce((all, digit) => all * 10 + digit, 0),
    witness: {
      steps: open.map(({ id, place }) => ({
        place: id,
        lost: [...(laid.lost[place] as readonly number[])],
        left: [laid.digits[place] as number],
      })),
    },
  };
}

/** What a digit supposed in a number lays beside it: the rest of the number, and what breaks. */
export interface NumberSupposed {
  readonly digits: ReadonlyMap<number, number>;
  /** The place whose digit breaks a condition, by its index; null where none does. */
  readonly breaks: number | null;
}

/** Every choice of a number's tests to let go, none first, then one, then both. */
const letGo = (by: readonly TestNumber[]): readonly (readonly TestNumber[])[] => [
  by,
  ...(by.length > 1 ? by.map((_, i) => by.filter((_, k) => k !== i)) : []),
  ...(by.length > 0 ? [[]] : []),
];

/**
 * What the digits laid in a number, those given and one supposed among them, leave of the goal: the
 * largest or the smallest number round them, its conditions kept where the box lets them; else the
 * number with the condition they break let go, a test first, and the place that breaks another, the
 * first before the ones. With no such goal nothing says which digits come next, so they lie alone
 * and only a 0 first breaks.
 */
export function supposedNumber(
  { places, given, by }: DigitNumber,
  box: readonly number[],
  goal: Pick<NumberGoal, "asks" | "parity"> | null,
  laid: ReadonlyMap<number, number>,
): NumberSupposed {
  if (goal === null) return { digits: laid, breaks: laid.get(0) === 0 ? 0 : null };
  const { asks, parity } = goal;
  const tries: {
    readonly first: boolean;
    readonly parity: Parity | null;
    breaks: number | null;
  }[] = [
    { first: true, parity, breaks: null },
    { first: false, parity, breaks: 0 },
    { first: true, parity: null, breaks: places - 1 },
    { first: false, parity: null, breaks: 0 },
  ];
  for (const { breaks, ...keeps } of tries) {
    for (const kept of letGo(by)) {
      const number = numberOf(places, { box, once: !given }, asks, laid, { ...keeps, by: kept });
      if (number !== null) {
        return { digits: new Map(number.digits.map((digit, place) => [place, digit])), breaks };
      }
    }
  }
  return { digits: laid, breaks: null };
}
