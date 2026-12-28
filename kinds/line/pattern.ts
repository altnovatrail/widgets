// The goal of the topic of patterns: a row of things follows a rule read off the things the scene
// gives — a part of 1 to 6 things that repeats, shown whole at least twice, or cards or figures of
// squares whose number grows or falls by one step, shown at least twice, or by a step that itself
// changes by one number, or that are each so many times the one before, four of them given in a row
// — and the goal asks what the rule says: the
// row continued to its last place, the thing at its "?" or at a place past the row, the number on
// the card there, how many of a thing the row holds once continued — to its last place or to a
// length past it —, the place of the nth of a thing or of a number, or how many places a ring holds
// where it continues to so many of a thing, or what the numbers of a row that keeps a step, or of two
// such rows by turns, come to together, each with its sign where the cards stand with signs, or the
// step after a place, or the first place whose number passes a bound. Where the statement tells that
// two things take turns, the part is those two, each given on some place, whole twice or not. The
// rule and the answer are read off the scene with no search; a state meets the goal where it holds
// that answer. A row that follows no rule, or two that disagree on a place to fill, is refused: a
// child could not tell which is meant either.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, map, object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { chosenOf, thingAt, toFill } from "./box.js";
import { squaresOf } from "./figure.js";
import { type Line, lastPlace, maxPlaces, readBoolean, type State } from "./line.js";
import { omitted } from "./lines.js";
import type { Goal } from "./operation.js";
import { allPaired, takenAway } from "./pairs.js";
import { allWritten } from "./steps.js";
import { ASKED, maxDots, maxLineCard, type Thing } from "./things.js";

/** The most things of a part that repeats. */
export const maxPart = 6;

/**
 * The farthest place a goal asks about past the drawn row, the longest row it counts on to, and the
 * most of a thing whose place it asks: as far as the numbers a lesson tells go.
 */
export const maxFar = 10_000;

/** What shows the numbers of a row that keeps a step: cards in figures, cards in dots, or figures of squares. */
export type NumberForm = "card" | "dots" | "figure";

/**
 * The rule of a row: the part that repeats, as its first whole copy reads it, with the place each
 * whole copy starts at; or the step from the first number to the next, by how much each next step
 * is more, 0 where every step is one, and what shows the numbers; or how many times each number is
 * the one before it; or the steps of two rows that stand by turns, the first place's row first.
 */
export type Rule =
  | { readonly part: readonly string[]; readonly copies: readonly number[] }
  | { readonly step: number; readonly grows: number; readonly form: NumberForm }
  | { readonly times: number; readonly form: NumberForm }
  | { readonly turns: readonly [StepRule, StepRule] };

/** The rule of a row whose numbers go by steps. */
interface StepRule {
  readonly step: number;
  readonly grows: number;
  readonly form: NumberForm;
}

/** The rule of a row of numbers: a step, or how many times. */
type NumberRule = Extract<Rule, { readonly form: NumberForm }>;

/** A row's rule, and what it puts on each place, the first place's first: an ID, or a number. */
export interface Pattern {
  readonly rule: Rule;
  readonly row: readonly (string | number)[];
}

/** What the goal asks: the row continued, the thing or the number at its "?", or a count. */
export const asks = ["row", "thing", "number"] as const;

export interface PatternOptions {
  readonly ask:
    | (typeof asks)[number]
    | "count"
    | "places"
    | "nth"
    | "stage"
    | "total"
    | "step"
    | "past";
  readonly pattern: Pattern;
  /** The place the goal asks what is on: the "?", or a place past the row. */
  readonly at: number | null;
  /** The thing's ID the goal asks for, its part in the box, or the first place that gives it where there is none. */
  readonly thing: string | null;
  /** The number the goal asks for: on the card it asks about, the count, the ring's places, the place of the nth, of a stage or of the first number past a bound, the row's sum, the step after a place. */
  readonly value: number | null;
  /** The thing whose places the goal counts, where it asks a count, the ring's places or the nth's place. */
  readonly counted: string | null;
  /** The number whose place the goal asks, as a stage of so many squares; null where it asks no stage. */
  readonly stage: number | null;
  /** The length a count or a sum goes to past the drawn row, where the goal gives one; null where it is the row's. */
  readonly length: number | null;
  /** The place the goal asks the step after; null where it asks none. */
  readonly after: number | null;
}

/**
 * What the rule puts on a place of the row continued past its last, by its index from the row's
 * first place: the part's thing, or the step's number.
 */
export function ruleAt(pattern: Pattern, index: number): string | number {
  const rule = pattern.rule;
  if ("part" in rule) return pattern.row[index % rule.part.length] as string;
  if ("turns" in rule) {
    const { quotient, remainder } = divideWithRemainder(index, 2);
    const own = rule.turns[remainder === 0 ? 0 : 1];
    return numberAt(pattern.row[remainder] as number, own, quotient);
  }
  return numberAt(pattern.row[0] as number, rule, index);
}

/**
 * The number so many places on from one, by the step to the next and by how much each next step is
 * more: the steps between are the first one's so many, and 1 + 2 + … of what each adds; or by how
 * many times each is the one before it, the first past the greatest card where the place lies past it.
 */
const numberAt = (from: number, rule: NumberRule, index: number): number => {
  if ("step" in rule) {
    const more = divideWithRemainder(index * (index - 1), 2).quotient;
    return from + rule.step * index + rule.grows * more;
  }
  // A row that multiplies is past every number a card shows in a few places, where it stops.
  let number = from;
  for (let i = 0; i < index && number <= maxLineCard; i++) number *= rule.times;
  return number;
};

/** What the scene gives each place, a thing's ID, or null where it gives a "?" or nothing. */
function givenRow(line: Line): (string | null)[] {
  return Array.from({ length: line.places }, (_, i) => {
    const held = line.holds?.[i] ?? null;
    return held === ASKED ? null : held;
  });
}

/**
 * What each place of a part of p things holds, by its place in the part counted from the row's
 * first place, null for one the scene gives on no place; or null where two places p apart hold two
 * things, or a ring's places do not come round in whole parts.
 */
function eachOf(
  line: Line,
  given: readonly (string | null)[],
  p: number,
): (string | null)[] | null {
  if (line.closed && line.places % p !== 0) return null;
  const each: (string | null)[] = Array.from({ length: p }, () => null);
  for (let i = 0; i < line.places; i++) {
    const thing = given[i] ?? null;
    if (thing === null) continue;
    if (each[i % p] === null) each[i % p] = thing;
    else if (each[i % p] !== thing) return null;
  }
  return each;
}

/** The places the whole copies of a part of p things start at, from a place of the part on. */
function copiesFrom(line: Line, given: readonly (string | null)[], p: number, start: number) {
  const n = line.places;
  const copies: number[] = [];
  for (let i = start; line.closed ? i < n : i + p <= n; i += p) {
    let whole = true;
    for (let j = 0; j < p && whole; j++) whole = given[(i + j) % n] !== null;
    if (whole) copies.push(line.first + i);
  }
  return copies;
}

/** The rule of a part each place of which holds a thing, read from a place of it on. */
const ruleOf = (
  given: readonly (string | null)[],
  each: readonly string[],
  start: number,
  copies: readonly number[],
): Pattern => ({
  rule: { part: each.map((_, j) => each[(start + j) % each.length] as string), copies },
  row: given.map((_, i) => each[i % each.length] as string),
});

/**
 * The part of p things the row repeats, or null: every two places p apart, round the ring too,
 * hold one thing where the scene gives both, a ring's places come round in whole parts, and at
 * least two copies are given whole, each a whole number of parts from the other — neighbours or
 * with places to fill between them.
 */
function partOf(line: Line, given: readonly (string | null)[], p: number): Pattern | null {
  const each = eachOf(line, given, p);
  if (each === null) return null;
  for (let start = 0; start < p; start++) {
    const copies = copiesFrom(line, given, p, start);
    // Two whole copies give every place of the part a thing.
    if (copies.length >= 2) return ruleOf(given, each as string[], start, copies);
  }
  return null;
}

/**
 * The part of two things that the statement tells take turns, or why the row has none: every two
 * places two apart hold one thing where the scene gives both, a ring's places are even, and each
 * of the two is given on some place, the two apart. The words tell the part, so no copy need be
 * given whole twice: the part is read from its first whole copy, or from the row's first place.
 */
function turnsOf(line: Line, given: readonly (string | null)[]): Pattern | string {
  const each = eachOf(line, given, 2);
  const [a, b] = each ?? [];
  if (typeof a !== "string" || typeof b !== "string" || a === b) {
    return "two things by turns, each given on a place, and on a ring an even count of places";
  }
  const [even, odd] = [0, 1].map((start) => copiesFrom(line, given, 2, start));
  const start =
    (odd?.[0] ?? Number.POSITIVE_INFINITY) < (even?.[0] ?? Number.POSITIVE_INFINITY) ? 1 : 0;
  return ruleOf(given, [a, b], start, (start === 1 ? odd : even) ?? []);
}

/** The number a thing shows and what shows it, or undefined where it shows none. */
export function numberOf(
  thing: Thing | undefined,
): { readonly form: NumberForm; readonly number: number } | undefined {
  if (thing === undefined) return undefined;
  if ("figure" in thing) return { form: "figure", number: squaresOf(thing).length };
  if ("card" in thing) return { form: thing.dots ? "dots" : "card", number: thing.card };
  return undefined;
}

/** The least and the greatest number a form shows. */
const least = (form: NumberForm) => (form === "figure" ? 1 : 0);
const greatest = (form: NumberForm) => (form === "dots" ? maxDots : maxLineCard);

/** What a rule puts on a place, in the words of a refusal. */
const puts = (form: NumberForm) =>
  `${form === "figure" ? "figure of" : "card from"} ${least(form)} to ${greatest(form)}${form === "figure" ? " squares" : ""}`;

/**
 * The first step of a row and by how much each next one is more, read off its numbers, or null: a
 * step kept, where two pairs of neighbours are given at least; else, where four numbers stand in
 * a row, a step that changes by one number — of three, any three fit some such step.
 */
function stepsOf(
  numbers: readonly (number | null)[],
): { readonly at: number; readonly step: number; readonly grows: number } | null {
  const steps = numbers.slice(1).map((v, i) => {
    const before = numbers[i] as number | null;
    return v === null || before === null ? null : v - before;
  });
  const known = steps.flatMap((step, i) => (step === null ? [] : [i]));
  const [at] = known;
  if (known.length < 2 || at === undefined) return null;
  const step = steps[at] as number;
  if (known.every((i) => steps[i] === step)) return { at, step, grows: 0 };
  const run = steps.findIndex(
    (one, i) => one !== null && (steps[i + 1] ?? null) !== null && (steps[i + 2] ?? null) !== null,
  );
  if (run === -1) return null;
  const [first, second] = [steps[run] as number, steps[run + 1] as number];
  return { at: run, step: first, grows: second - first };
}

/**
 * How many times each number of a row is the one before it, with the first place's number, or null:
 * read off four in a row, since 1, 2, 4 goes on by 7 as well as by 8, twice at least, every number
 * given the one it puts on its place.
 */
function timesOf(
  numbers: readonly (number | null)[],
): { readonly times: number; readonly from: number } | null {
  const run = numbers.findIndex((_, i) => [0, 1, 2, 3].every((k) => (numbers[i + k] ?? 0) > 0));
  if (run === -1) return null;
  const { quotient: times, remainder } = divideWithRemainder(
    numbers[run + 1] as number,
    numbers[run] as number,
  );
  if (remainder !== 0 || times < 2) return null;
  let from = numbers[run] as number;
  for (let i = 0; i < run; i++) {
    const back = divideWithRemainder(from, times);
    if (back.remainder !== 0) return null;
    from = back.quotient;
  }
  const rule = { times, form: "card" } as const;
  return numbers.every((v, i) => v === null || v === numberAt(from, rule, i))
    ? { times, from }
    : null;
}

/** What a rule puts on each place of a line, or why it puts there what its form does not show. */
function rowBy(line: Line, rule: NumberRule, from: number): Pattern | string {
  const row = Array.from({ length: line.places }, (_, i) => numberAt(from, rule, i));
  const off = row.findIndex((v) => !shows(rule.form, v));
  if (off !== -1) return `the step puts no ${puts(rule.form)} on place ${line.first + off}`;
  return { rule, row };
}

/**
 * The step of a row of cards or of figures, or null where it keeps none, or why its numbers leave
 * what shows them: on an open line, every thing given of one form, the steps of `stepsOf`, and each
 * thing the number they put on its place. Steps that grow are read from the row's first place on,
 * and one that is also each number the two before it together is refused: a child may tell either.
 * A row that keeps no step, and whose numbers are each so many times the one before, goes on so.
 */
function stepOf(line: Line, given: readonly (string | null)[]): Pattern | string | null {
  if (line.closed) return null;
  let form: NumberForm | null = null;
  const numbers: (number | null)[] = [];
  for (const id of given) {
    const shown = id === null ? undefined : numberOf(line.things.get(id));
    if (id !== null && (shown === undefined || (form !== null && shown.form !== form))) return null;
    if (shown !== undefined) form = shown.form;
    numbers.push(shown?.number ?? null);
  }
  if (form === null) return null;
  const many = timesOf(numbers);
  if (many !== null) return rowBy(line, { times: many.times, form }, many.from);
  const steps = stepsOf(numbers);
  if (steps === null) return null;
  // A step of 0 keeps every number one, a part of one thing the row already repeats.
  const { at, grows } = steps;
  const step = steps.step - grows * at;
  // Back from the pair the steps are read at to the row's first place, each step less by what one
  // adds.
  let from = numbers[at] as number;
  for (let i = at - 1; i >= 0; i--) from -= step + grows * i;
  const rule = { step, grows, form };
  const row = numbers.map((_, i) => numberAt(from, rule, i));
  if (numbers.some((v, i) => v !== null && v !== row[i])) return null;
  if (grows !== 0) {
    const together = numbers.every(
      (v, i) => i < 2 || v === null || row[i] === (row[i - 1] as number) + (row[i - 2] as number),
    );
    if (together)
      return "steps that grow by one number, not each number the two before it together";
    if (turnsBack(rule, line.places - 1)) {
      return "steps that grow by one number and never come to nothing or turn back on the row";
    }
  }
  return rowBy(line, rule, from);
}

/**
 * Two rows by turns, as 12, 78, 16, 74, 20, 70: every second number from the first place and every
 * second from the next keep a step each, one form in both, told by two pairs of neighbours of its
 * own; or null where they do not. A sum alone asks it: its cards are joined in no pairs.
 */
function byTurns(line: Line): Pattern | null {
  if (line.pairs) return null;
  const given = givenRow(line);
  const halves = [0, 1].map((from) => {
    const own = given.filter((_, i) => i % 2 === from);
    const read = stepOf({ ...line, places: own.length }, own);
    if (read === null || typeof read === "string") return null;
    return "grows" in read.rule && read.rule.grows === 0
      ? { rule: read.rule, row: read.row }
      : null;
  });
  const [first, second] = halves;
  if (!first || !second || first.rule.form !== second.rule.form) return null;
  return {
    rule: { turns: [first.rule, second.rule] },
    row: given.map((_, i) => (i % 2 === 0 ? first : second).row[(i - (i % 2)) / 2] as number),
  };
}

/** Whether a form shows a number: dots to twelve, squares from one. */
const shows = (form: NumberForm, number: number) =>
  number >= least(form) && number <= greatest(form);

/**
 * Whether steps that change come to nothing or turn back among the first so many: a row that grew
 * and then fell would be another rule to a child, and a number would stand on two places.
 */
function turnsBack(rule: NumberRule, steps: number) {
  if (!("step" in rule) || rule.grows === 0 || steps < 1) return false;
  const last = rule.step + rule.grows * (steps - 1);
  return rule.step === 0 || last === 0 || rule.step > 0 !== last > 0;
}

/**
 * The rule of a line's row and what it puts on each place, or why the row has none: the two things
 * by turns, where the statement tells it; else the shortest part that fits, unless a part that
 * fits too puts another thing on a place to fill; else the step of its numbers. A part and a step
 * never both fit: a step never brings a number back.
 */
export function patternOf(line: Line, turns = false): Pattern | string {
  const given = givenRow(line);
  if (turns) return turnsOf(line, given);
  const fits: Pattern[] = [];
  for (let p = 1; p <= maxPart; p++) {
    const part = partOf(line, given, p);
    if (part !== null) fits.push(part);
  }
  const [first, ...others] = fits;
  if (first !== undefined) {
    for (const other of others) {
      if (given.some((g, i) => g === null && other.row[i] !== first.row[i])) {
        return "one part that repeats, where two fit the row and put different things on a place";
      }
    }
    return first;
  }
  return (
    stepOf(line, given) ??
    `a part of 1 to ${maxPart} things shown whole at least twice, or cards or figures whose numbers keep one step, shown at least twice, or a step that changes by one number, or each so many times the one before, four in a row`
  );
}

/** Whether a place's thing is what the rule puts there: the same ID, or its number in its form. */
export function holdsWhat(
  line: Line,
  pattern: Pattern,
  held: string | null,
  wanted: string | number,
): boolean {
  if (held === null || held === ASKED) return false;
  if (typeof wanted === "string") return held === wanted;
  const shown = numberOf(line.things.get(held));
  return shown?.number === wanted && "form" in pattern.rule && shown.form === pattern.rule.form;
}

/**
 * The thing of the line the rule puts on a place, by its index, by its ID: the part's, or the first
 * that shows the step's number as the row does; null where no thing shows it.
 */
export function thingOn(line: Line, pattern: Pattern, index: number): string | null {
  const wanted = ruleAt(pattern, index);
  if (typeof wanted === "string") return wanted;
  return [...line.things.keys()].find((id) => holdsWhat(line, pattern, id, wanted)) ?? null;
}

/**
 * Whether a thing, by its ID, shows the number, on a card in figures or in dots or by its squares:
 * the goal asks the number, which any form says, where a row continued keeps the form it shows.
 */
const showsNumber = (line: Line, held: string | null, value: number | null) =>
  held !== null && value !== null && numberOf(line.things.get(held))?.number === value;

/**
 * The thing that answers the "?" a goal asks about in a state: the thing put on it, else, where
 * nothing is, the thing of the box chosen, or null. A fill speaks for the row, so a wrong thing on
 * the "?" is no answer whatever the box has chosen.
 */
export function answerAt(line: Line, at: number, state: State): string | null {
  const put = thingAt(line, state, at);
  return put !== null && put !== ASKED ? put : chosenOf(line, state);
}

/**
 * The part that names the thing a goal asks: its option in the box, or, on a line with no box, whose
 * answer is told beside the panel, the first place that gives it.
 */
export function thingPart(line: Line, thing: string): string {
  return line.box.length > 0 ? `box-${thing}` : String(firstGiven(line, thing));
}

/** The number of the first place drawn that gives a thing, or undefined where none is. */
export function firstGiven(line: Line, thing: string): number | undefined {
  const index = (line.holds ?? []).findIndex(
    (held, i) => held === thing && !omitted(line.lines, line.first + i),
  );
  return index === -1 ? undefined : line.first + index;
}

/** Whether the thing that answers the "?" is the one a goal of the thing or the number asks. */
export function answers(line: Line, goal: PatternOptions, held: string | null): boolean {
  return goal.thing !== null ? held === goal.thing : showsNumber(line, held, goal.value);
}

/** The thing and its count of a goal of a ring's places, or undefined with its error added. */
function readTold(
  value: unknown,
  line: Line,
  path: string,
  errors: SceneError[],
): readonly [string, number] | undefined {
  const at = pointer(path, "places");
  const members = map(value, at, errors);
  if (members === undefined) return undefined;
  const entries = Object.entries(members);
  const [entry] = entries;
  if (entry === undefined || entries.length > 1) {
    errors.push({ path: at, message: "one thing, with its count" });
    return undefined;
  }
  const [thing, count] = entry;
  const known = line.things.has(thing);
  if (!known) {
    errors.push({ path: pointer(at, thing), message: "the ID of a thing of the line's things" });
  }
  const told = integer(count, pointer(at, thing), errors, 1, maxPlaces);
  return told === undefined || !known ? undefined : [thing, told];
}

/** The goal's witness: the rule, and what it puts on each place. */
function witness(pattern: Pattern): { readonly [member: string]: Json } {
  const rule = pattern.rule;
  return {
    rule:
      "part" in rule
        ? { part: [...rule.part], copies: [...rule.copies] }
        : "turns" in rule
          ? { turns: rule.turns.map(({ step }) => step) }
          : "times" in rule
            ? { times: rule.times }
            : { step: rule.step, ...(rule.grows === 0 ? {} : { grows: rule.grows }) },
    row: [...pattern.row],
  };
}

/** A whole number past the drawn row, to `maxFar`, or undefined with its error added. */
function readFar(
  value: unknown,
  least: number,
  path: string,
  errors: SceneError[],
  what: string,
): number | undefined {
  if (least > maxFar) {
    errors.push({ path, message: `${what} past the row, at most ${maxFar}: the row reaches it` });
    return undefined;
  }
  return integer(value, path, errors, least, maxFar);
}

/** What the goal reads besides the rule: the members past the drawn row, each where it is given. */
interface Far {
  readonly at?: number;
  readonly length?: number;
  readonly nth?: readonly [string, number];
}

/**
 * The members of a goal that reach past the drawn row, or undefined with their errors added: the
 * place it asks about, the length it counts to, the nth of a thing; each on an open line alone, and
 * each with the question it serves.
 */
function readFarMembers(
  o: { readonly [member: string]: unknown },
  line: Line,
  path: string,
  errors: SceneError[],
): Far | undefined {
  const before = errors.length;
  const far: { at?: number; length?: number; nth?: readonly [string, number] } = {};
  const given = (["at", "length", "nth"] as const).filter((member) => o[member] !== undefined);
  if (given.length > 0 && line.closed) {
    errors.push({ path, message: `${given.join(", ")} only on an open row, never a ring` });
    return undefined;
  }
  if (o.at !== undefined) {
    const at = pointer(path, "at");
    if (o.ask !== "thing" && o.ask !== "number") {
      errors.push({
        path: at,
        message: 'a place past the row only where the goal asks "thing" or "number"',
      });
    } else if ((line.holds ?? []).includes(ASKED)) {
      errors.push({ path: at, message: 'a place past the row where the row holds no "?"' });
    } else {
      far.at = readFar(o.at, lastPlace(line) + 1, at, errors, "a place");
    }
  }
  if (o.length !== undefined) {
    const at = pointer(path, "length");
    if (o.count === undefined && o.total === undefined) {
      errors.push({ path: at, message: 'a length only where the goal asks "count" or "total"' });
    } else {
      far.length = readFar(o.length, line.places + 1, at, errors, "a length");
    }
  }
  if (o.nth !== undefined) {
    const at = pointer(path, "nth");
    const members = map(o.nth, at, errors);
    const entries = Object.entries(members ?? {});
    const [entry] = entries;
    if (members !== undefined && (entry === undefined || entries.length > 1)) {
      errors.push({ path: at, message: "one thing, with which of it the goal asks the place of" });
    } else if (entry !== undefined) {
      const [thing, n] = entry;
      if (!line.things.has(thing)) {
        errors.push({
          path: pointer(at, thing),
          message: "the ID of a thing of the line's things",
        });
      }
      const which = integer(n, pointer(at, thing), errors, 1, maxFar);
      if (which !== undefined && line.things.has(thing)) far.nth = [thing, which];
    }
  }
  return errors.length > before ? undefined : far;
}

/** How many places hold a thing once the part continues the row to a length, from its first place. */
function countTo(pattern: Pattern, counted: string, length: number): number {
  let count = 0;
  for (let i = 0; i < length; i++) if (ruleAt(pattern, i) === counted) count++;
  return count;
}

/**
 * The place the step puts a number on, by its number, or why there is none to ask: the row's part
 * repeats, the number is given on the row, or the step puts it on no place, or on one too far.
 */
function stageOf(line: Line, pattern: Pattern, number: number): number | string {
  const rule = pattern.rule;
  if (line.closed || !("form" in rule)) return "a number of a row that keeps a step";
  const given = (i: number) => numberOf(line.things.get(line.holds?.[i] ?? ""))?.number;
  for (let i = 0; line.first + i <= maxFar && !turnsBack(rule, i); i++) {
    const put = ruleAt(pattern, i) as number;
    // A row that multiplies never comes back to a number it has passed.
    if ("times" in rule && put > number) break;
    if (put !== number) continue;
    return given(i) === number ? "a number the row does not give" : line.first + i;
  }
  return `a number the step puts on a place, at most place ${maxFar}`;
}

/**
 * The first place whose number is more than a bound, by its number, or why there is none to ask: the
 * row's part repeats, its numbers do not grow, the row gives such a number, or no place shows one.
 */
function passes(line: Line, pattern: Pattern, bound: number): number | string {
  const rule = pattern.rule;
  if (line.closed || !("form" in rule)) return "a bound of a row that keeps a step";
  const row = pattern.row as readonly number[];
  if ((row[1] as number) <= (row[0] as number)) return "a bound of a row whose numbers grow";
  const given = (i: number) => numberOf(line.things.get(line.holds?.[i] ?? "")) !== undefined;
  for (let i = 0; line.first + i <= maxFar; i++) {
    const number = ruleAt(pattern, i) as number;
    if (number <= bound) continue;
    if (given(i)) return "a bound no number the row gives has passed";
    if (!shows(rule.form, number)) break;
    return line.first + i;
  }
  return `a bound the step passes by a ${puts(rule.form)}, at most on place ${maxFar}`;
}

/** How much the number after a place is more or less than the one on it, or why it has no such step. */
function stepFrom(line: Line, pattern: Pattern, place: number): number | string {
  const rule = pattern.rule;
  if (line.closed || !("form" in rule)) return "the step of a row that keeps one";
  const index = place - line.first;
  const [on, next] = [index, index + 1].map((i) => ruleAt(pattern, i) as number);
  if (
    turnsBack(rule, index + 1) ||
    !shows(rule.form, on as number) ||
    !shows(rule.form, next as number)
  ) {
    return `a place on which and after which the step puts a ${puts(rule.form)}`;
  }
  return Math.abs((next as number) - (on as number));
}

/** The index of the place of the nth of a thing as the part continues the row, from its first place. */
function nthIndex(pattern: Pattern, thing: string, n: number): number {
  let seen = 0;
  for (let i = 0; ; i++) {
    if (ruleAt(pattern, i) === thing) seen++;
    if (seen === n) return i;
  }
}

/**
 * Whether what the goal asks lies past the drawn row: a place past the last, a count to a length
 * past it, the place of a thing's nth, of a number or of the first past a bound that lies past it, or
 * the step after its last place or one farther on.
 */
export function pastRow(line: Line, goal: PatternOptions): boolean {
  const { ask, at, length, value, after } = goal;
  const last = lastPlace(line);
  const placed = ask === "nth" || ask === "stage" || ask === "past";
  if (after !== null && after >= last) return true;
  return (at ?? last) > last || length !== null || (placed && (value ?? last) > last);
}

/**
 * What the numbers of a row that keeps a step, or of two by turns, come to together, to its last
 * place or to a length past it, each with its sign where they stand with signs, or why it has no such
 * sum: the row's part repeats, the step puts a number on some place that no card and no figure shows,
 * or the signs take away more than they add.
 */
function totalOf(line: Line, pattern: Pattern, places: number): number | string {
  const { rule } = pattern;
  if ("part" in rule) return "the sum of a row that keeps a step";
  // Two rows by turns keep a step each, and a step kept never turns back.
  const steps = "turns" in rule ? rule.turns[0] : rule;
  let sum = 0;
  for (let i = 0; i < places; i++) {
    const number = ruleAt(pattern, i) as number;
    if (("form" in rule && turnsBack(rule, i)) || !shows(steps.form, number)) {
      return `a length to whose end the step puts a ${puts(steps.form)}, not ${number}`;
    }
    sum += takenAway(line, line.first + i) ? -number : number;
  }
  return sum < 0 ? `a sum of at least 0 by the signs of the row, not ${sum}` : sum;
}

export const pattern: Goal<PatternOptions> = {
  name: "pattern",
  schema: {
    description: `The row follows a rule the things the scene gives show: a part of 1 to ${maxPart} things that repeats, shown whole at least twice, or cards or figures of squares, all of one form, whose number grows or falls by one step, shown at least twice, or by a step that changes by one number each time, or that are each the same number of times the one before it, four of them given in a row, or, where "turns" is true, two things by turns; a figure's number is its count of squares; the kind refuses a row that follows none, or two that put different things on a place to fill. It asks one of: "ask" row, the row continued, every place to fill holding what the rule puts there, the fewest moves; "ask" thing, the thing the rule puts on the one "?", or with "at" on a place past the row, the key its part of the row of options, or, on a line with none, the first place that gives it; "ask" number, the number on the card the rule puts there; "count", how many places hold the thing named once the part continues the row to its last place, or with "length" to a length past it; "nth", the number of the place the part continued puts the nth of a thing on; "stage", the number of the place the step puts a number on; "places", how many places a ring holds, where the part continued round it puts the count given of the thing named; "total", what the numbers of a row that keeps a step come to together, each with its sign where they stand with signs, or of two rows by turns that keep a step each, three numbers of each at least, to its last place or with "length" to a length past it: a state meets it by a card of the sum chosen among the options, or, on a row joined in pairs with no options, by every pair from its ends joined and a middle card left alone, or with signs by every two neighbours from its left, but to a length past a row joined in pairs by none, its answer told beside the panel; "step", how much the number after a place is more or less than the one on it, met by its card among the options, or, on a row whose steps are written with no options, by every step between two cards given written; "past", the number of the first place whose number is more than a bound, met by its card among the options, or with "ask" number the number there.`,
    type: "object",
    properties: {
      ask: {
        description:
          'What the goal asks of the row: row, the row continued; thing, the thing on its "?" or on the place "at"; number, the number on the card there.',
        enum: [...asks],
      },
      at: {
        description: `A place past the drawn row of an open line, by its number, at most ${maxFar}, that the goal asks the thing or the number on, as the rule continues the row: the 39th bead of a long string. The row then holds no "?". Where left out, the goal asks about the "?".`,
        type: "integer",
        minimum: 0,
        maximum: maxFar,
      },
      count: {
        description:
          "The thing whose places the goal counts once the part that repeats continues the row to its last place, or to its length.",
        $ref: "#/$defs/thing-id",
      },
      total: {
        description:
          "Whether the goal asks what the row's numbers come to together: cards in figures or in dots, or figures by their squares, that keep a step, or two such rows by turns.",
        const: true,
      },
      length: {
        description: `How many places the row has that a count or a sum takes, from its first place, where it goes on past the places drawn, at most ${maxFar}: a scarf of 77 stripes, of which the line draws the first. An open line's; the drawn row's own where left out.`,
        type: "integer",
        minimum: 3,
        maximum: maxFar,
      },
      nth: {
        description: `One thing by its ID, with which of it, 1 to ${maxFar}, counted from the row's first place: the key is the number of the place the part continued puts it on, as "at which place is the 9th cloud?". An open line's, of a thing of the part.`,
        type: "object",
        propertyNames: { $ref: "#/$defs/thing-id" },
        additionalProperties: {
          description: "Which of the thing, counted from the row's first place.",
          type: "integer",
          minimum: 1,
          maximum: maxFar,
        },
        minProperties: 1,
        maxProperties: 1,
      },
      stage: {
        description: `The number whose place the goal asks, as "which stage has 28 squares?": the key is the number of the place the step puts it on, past the numbers the row gives, at most place ${maxFar}. An open line's, of cards or figures that keep a step.`,
        type: "integer",
        minimum: 0,
        maximum: maxLineCard,
      },
      step: {
        description: `The place the goal asks the step after, by its number, at most ${maxFar}: how much the next number is more or less, as "what is added next?" after 4, 7, 12, 19. An open line's, of cards or figures that keep a step or a number of times.`,
        type: "integer",
        minimum: 0,
        maximum: maxFar,
      },
      past: {
        description:
          'A bound that no number the row gives has passed: the key is the number of the first place whose number is more than it, as "at which place is the first number above 100?", or with "ask" number that number itself. An open line\'s, of cards or figures whose numbers grow.',
        type: "integer",
        minimum: 0,
        maximum: maxLineCard,
      },
      places: {
        description:
          "One thing by its ID, with how many of it the ring holds, as the statement tells: the key is the ring's count of places, which the kind refuses where the part continued round it puts another count of the thing there.",
        type: "object",
        propertyNames: { $ref: "#/$defs/thing-id" },
        additionalProperties: {
          description: "How many of the thing the ring holds.",
          type: "integer",
          minimum: 1,
          maximum: maxPlaces,
        },
        minProperties: 1,
        maxProperties: 1,
      },
      turns: {
        description:
          "Whether the statement tells that two things take turns: the part is those two, each given on some place, with no copy needed whole twice; false where left out.",
        type: "boolean",
      },
    },
    oneOf: [
      ...(["ask", "count", "places", "nth", "stage", "total", "step"] as const).map((member) => ({
        description: `What the goal asks, by ${member}.`,
        properties: { [member]: { description: `The goal's ${member}.` } },
        required: [member],
      })),
      {
        description: "What the goal asks, by past alone: the place.",
        properties: {
          past: { description: "The goal's past." },
          ask: { description: "No number asked.", not: {} },
        },
        required: ["past"],
      },
    ],
    dependentRequired: { at: ["ask"] },
    allOf: [
      {
        description: "A length beside a count or a sum alone.",
        not: {
          properties: {
            length: { description: "A length." },
            count: { description: "No count.", not: {} },
            total: { description: "No sum.", not: {} },
          },
          required: ["length"],
        },
      },
      {
        description: "The first number past a bound asked as a number, on no place the goal names.",
        not: {
          properties: {
            past: { description: "A bound." },
            ask: {
              description: "Another question.",
              not: { description: "Number.", const: "number" },
            },
          },
          required: ["past", "ask"],
        },
      },
      {
        not: {
          properties: { past: { description: "A bound." }, at: { description: "A place." } },
          required: ["past", "at"],
        },
      },
      ...(["count", "places", "nth", "stage", "total", "step"] as const).map((member) => ({
        description: "A bound beside no other question.",
        not: {
          properties: {
            past: { description: "A bound." },
            [member]: { description: `The goal's ${member}.` },
          },
          required: ["past", member],
        },
      })),
    ],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): PatternOptions | undefined {
    const before = errors.length;
    const o = object(
      value,
      path,
      errors,
      [],
      [
        ...["ask", "count", "places", "nth", "stage", "total", "turns", "at", "length"],
        ...["step", "past"],
      ],
    );
    if (o === undefined) return undefined;
    // A bound asks the first place past it, or, beside "ask", the number there.
    const placed = o.ask === undefined ? o.past : undefined;
    const asked = [o.ask, o.count, o.places, o.nth, o.stage, o.total, o.step, placed];
    if (asked.filter((member) => member !== undefined).length !== 1) {
      errors.push({
        path,
        message:
          'what the goal asks: "ask", "count" a thing, "nth" of a thing, "stage" of a number, "total" of the row, "step" after a place, "past" a bound, or "places" by a thing\'s count',
      });
      return undefined;
    }
    if (o.past !== undefined && o.ask !== undefined && (o.ask !== "number" || o.at !== undefined)) {
      errors.push({
        path: pointer(path, "past"),
        message: 'a bound alone, or where the goal asks "number" of no place it names',
      });
      return undefined;
    }
    const ask =
      o.ask === undefined
        ? o.count !== undefined
          ? "count"
          : o.nth !== undefined
            ? "nth"
            : o.stage !== undefined
              ? "stage"
              : o.total !== undefined
                ? "total"
                : o.step !== undefined
                  ? "step"
                  : o.past !== undefined
                    ? "past"
                    : "places"
        : (string(o.ask, pointer(path, "ask"), errors, asks, "row, thing or number") as
            | (typeof asks)[number]
            | undefined);
    if (o.total !== undefined && o.total !== true) {
      errors.push({ path: pointer(path, "total"), message: "true" });
    }
    if (o.count !== undefined && (typeof o.count !== "string" || !line.things.has(o.count))) {
      errors.push({
        path: pointer(path, "count"),
        message: "the ID of a thing of the line's things",
      });
    }
    const told = o.places === undefined ? undefined : readTold(o.places, line, path, errors);
    const turns =
      o.turns === undefined ? false : readBoolean(o.turns, pointer(path, "turns"), errors);
    const far = readFarMembers(o, line, path, errors);
    const stage =
      o.stage === undefined
        ? null
        : integer(o.stage, pointer(path, "stage"), errors, 0, maxLineCard);
    const after =
      o.step === undefined
        ? null
        : integer(o.step, pointer(path, "step"), errors, line.first, maxFar);
    const bound =
      o.past === undefined ? null : integer(o.past, pointer(path, "past"), errors, 0, maxLineCard);
    if (stage === undefined || after === undefined || bound === undefined) return undefined;
    if (ask === undefined || turns === undefined || far === undefined || errors.length > before) {
      return undefined;
    }

    const own = patternOf(line, turns);
    const summed = typeof own === "string" && ask === "total" && !turns;
    const pattern = summed ? (byTurns(line) ?? own) : own;
    if (typeof pattern === "string") {
      const also = summed && !line.pairs ? ", or two rows by turns that keep a step each" : "";
      errors.push({ path, message: `${pattern}${also}` });
      return undefined;
    }
    const options: PatternOptions = {
      ask,
      pattern,
      at: null,
      thing: null,
      value: null,
      counted: null,
      stage: null,
      length: null,
      after: null,
    };
    if (after !== null) {
      const step = stepFrom(line, pattern, after);
      if (typeof step === "string") {
        errors.push({ path: pointer(path, "step"), message: step });
        return undefined;
      }
      return { ...options, value: step, after };
    }
    if (bound !== null) {
      const place = passes(line, pattern, bound);
      if (typeof place === "string") {
        errors.push({ path: pointer(path, "past"), message: place });
        return undefined;
      }
      if (ask === "past") return { ...options, value: place };
      if (place <= lastPlace(line)) {
        // A place drawn is asked by its "?", or named by none: the goal's own place lies past the row.
        errors.push({
          path: pointer(path, "past"),
          message: "a number past the row, of a bound the row drawn does not pass",
        });
        return undefined;
      }
      return { ...options, at: place, value: ruleAt(pattern, place - line.first) as number };
    }
    if (stage !== null) {
      const place = stageOf(line, pattern, stage);
      if (typeof place === "string") {
        errors.push({ path: pointer(path, "stage"), message: place });
        return undefined;
      }
      return { ...options, value: place, stage };
    }
    if (ask === "total") {
      const total = totalOf(line, pattern, far.length ?? line.places);
      if (typeof total === "string") {
        errors.push({ path, message: total });
        return undefined;
      }
      return { ...options, value: total, length: far.length ?? null };
    }
    if (ask === "row") {
      if (!(line.holds ?? []).some((held) => held === null || held === ASKED)) {
        errors.push({ path, message: "a place to fill, on which the rule continues the row" });
        return undefined;
      }
      return options;
    }
    if (ask === "count" || ask === "nth" || told !== undefined) {
      const counted = told?.[0] ?? far.nth?.[0] ?? (o.count as string);
      if (!("part" in pattern.rule)) {
        errors.push({
          path,
          message: `a ${ask === "nth" ? "place" : "count"} of a thing, in a row whose part repeats`,
        });
        return undefined;
      }
      if (far.nth !== undefined) {
        if (!pattern.rule.part.includes(counted)) {
          errors.push({ path: pointer(path, "nth"), message: "a thing of the part that repeats" });
          return undefined;
        }
        const place = line.first + nthIndex(pattern, counted, far.nth[1]);
        return { ...options, value: place, counted };
      }
      const count = countTo(pattern, counted, far.length ?? line.places);
      if (told === undefined)
        return { ...options, value: count, counted, length: far.length ?? null };
      // A ring's places come round in whole parts, so the count of a thing tells how many they are.
      if (!line.closed || count !== told[1]) {
        errors.push({
          path: pointer(path, "places"),
          message: line.closed
            ? `a ring whose part, continued round it, puts the count given of the thing there, not ${count}`
            : "a ring, whose places the count of a thing tells: a row's may be one more or fewer",
        });
        return undefined;
      }
      return { ...options, value: line.places, counted };
    }

    let at: number;
    let wanted: string | number;
    if (far.at !== undefined) {
      at = far.at;
      wanted = ruleAt(pattern, at - line.first);
      const rule = pattern.rule;
      if (typeof wanted === "number" && "form" in rule) {
        if (turnsBack(rule, at - line.first) || !shows(rule.form, wanted)) {
          errors.push({
            path: pointer(path, "at"),
            message: `a place the step puts a ${puts(rule.form)} on, not ${wanted}`,
          });
          return undefined;
        }
      }
    } else {
      const asked = (line.holds ?? []).flatMap((held, i) => (held === ASKED ? [i] : []));
      const [i] = asked;
      if (asked.length !== 1 || i === undefined) {
        errors.push({ path, message: 'one "?" on the row, the place the goal asks about' });
        return undefined;
      }
      at = line.first + i;
      wanted = pattern.row[i] as string | number;
    }
    if (ask === "number") {
      const number =
        typeof wanted === "number" ? wanted : numberOf(line.things.get(wanted))?.number;
      if (number === undefined) {
        const on = far.at === undefined ? 'the "?"' : `place ${at}`;
        errors.push({ path, message: `a card or a figure on ${on}, whose number the goal asks` });
        return undefined;
      }
      return { ...options, at, value: number };
    }
    // A thing of the part stands on the row, which names it where the panel offers no options; a "?"
    // on the row is there to be answered.
    if (far.at !== undefined && line.box.length === 0 && typeof wanted === "string") {
      if (firstGiven(line, wanted) !== undefined) return { ...options, at, thing: wanted };
      errors.push({ path, message: "a thing on a place drawn, or the row of options holding it" });
      return undefined;
    }
    // The next figure may answer as itself or by its number, a card, as a stage too large to draw.
    const inBox = line.box.filter(
      (id) =>
        holdsWhat(line, pattern, id, wanted) ||
        ("form" in pattern.rule &&
          pattern.rule.form === "figure" &&
          typeof wanted === "number" &&
          showsNumber(line, id, wanted)),
    );
    const [thing] = inBox;
    if (inBox.length !== 1 || thing === undefined) {
      errors.push({
        path,
        message: `the row of options, holding the one thing the rule puts on ${far.at === undefined ? 'the "?"' : `place ${at}`}`,
      });
      return undefined;
    }
    return { ...options, at, thing };
  },

  meets(line: Line, goal: PatternOptions, state: State): boolean {
    const { ask } = goal;
    if ((ask === "total" || ask === "step" || ask === "past") && line.box.length > 0) {
      return showsNumber(line, chosenOf(line, state), goal.value);
    }
    // Past the row its pairs are not all drawn: the sum is told beside the panel.
    if (ask === "total" && line.pairs) return goal.length === null && allPaired(line, state);
    if (ask === "step" && line.steps !== null) return allWritten(line, state);
    // With no option to choose, a step or a place past a bound is told beside the panel.
    if (ask === "step" || ask === "past") return false;
    if (goal.at === null) {
      return goal.pattern.row.every((wanted, i) => {
        const place = line.first + i;
        return (
          !toFill(line, place) || holdsWhat(line, goal.pattern, thingAt(line, state, place), wanted)
        );
      });
    }
    return answers(line, goal, answerAt(line, goal.at, state));
  },

  asks(line: Line, goal: PatternOptions): Ask<State> {
    if (goal.thing !== null) {
      return { key: "parts", parts: [thingPart(line, goal.thing)], witness: witness(goal.pattern) };
    }
    if (goal.value !== null) {
      return { key: "value", value: goal.value, witness: witness(goal.pattern) };
    }
    return { key: "fewest" };
  },
};
