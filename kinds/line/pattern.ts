// The goal of the topic of patterns: a row of things follows a rule read off the things the scene
// gives — a part of 1 to 4 things that repeats, shown whole at least twice, or cards whose number
// grows or falls by one step, shown at least twice — and the goal asks what the rule says: the row
// continued to its last place, the thing at its "?", the number on the card there, or how many of
// a thing the row holds once continued. The rule and the answer are read off the scene with no
// search; a state meets the goal where it holds that answer. A row that follows no rule, or two
// that disagree on a place to fill, is refused: a child could not tell which is meant either.
import { object, pointer, string } from "../../cores/json.js";
import type { Ask, Json, SceneError } from "../../cores/kind.js";
import { chosenOf, thingAt, toFill } from "./box.js";
import type { Line, State } from "./line.js";
import type { Goal } from "./operation.js";
import { ASKED, maxCard, maxDots, type Thing } from "./things.js";

/** The most things of a part that repeats. */
export const maxPart = 4;

/**
 * The rule of a row: the part that repeats, as its first whole copy reads it, with the place each
 * whole copy starts at; or the step from a card to the next, and whether the cards show their
 * numbers in dots.
 */
export type Rule =
  | { readonly part: readonly string[]; readonly copies: readonly number[] }
  | { readonly step: number; readonly dots: boolean };

/** A row's rule, and what it puts on each place, the first place's first: an ID, or a number. */
export interface Pattern {
  readonly rule: Rule;
  readonly row: readonly (string | number)[];
}

/** What the goal asks: the row continued, the thing or the number at its "?", or a count. */
export const asks = ["row", "thing", "number"] as const;

export interface PatternOptions {
  readonly ask: (typeof asks)[number] | "count";
  readonly pattern: Pattern;
  /** The place of the "?", where the goal asks what is there. */
  readonly at: number | null;
  /** The thing's ID the goal asks for, its part in the box. */
  readonly thing: string | null;
  /** The number the goal asks for: on the card at the "?", or the count. */
  readonly value: number | null;
  /** The thing whose places the goal counts, where it asks a count. */
  readonly counted: string | null;
}

/** What the scene gives each place, a thing's ID, or null where it gives a "?" or nothing. */
function givenRow(line: Line): (string | null)[] {
  return Array.from({ length: line.places }, (_, i) => {
    const held = line.holds?.[i] ?? null;
    return held === ASKED ? null : held;
  });
}

/**
 * The part of p things the row repeats, or null: every two places p apart, round the ring too,
 * hold one thing where the scene gives both, a ring's places come round in whole parts, and at
 * least two copies are given whole, each a whole number of parts from the other — neighbours or
 * with places to fill between them.
 */
function partOf(line: Line, given: readonly (string | null)[], p: number): Pattern | null {
  const n = line.places;
  if (line.closed && n % p !== 0) return null;
  const each: (string | null)[] = Array.from({ length: p }, () => null);
  for (let i = 0; i < n; i++) {
    const thing = given[i] ?? null;
    if (thing === null) continue;
    if (each[i % p] === null) each[i % p] = thing;
    else if (each[i % p] !== thing) return null;
  }
  for (let start = 0; start < p; start++) {
    const copies: number[] = [];
    for (let i = start; line.closed ? i < n : i + p <= n; i += p) {
      let whole = true;
      for (let j = 0; j < p && whole; j++) whole = given[(i + j) % n] !== null;
      if (whole) copies.push(line.first + i);
    }
    // Two whole copies give every place of the part a thing.
    if (copies.length >= 2) {
      return {
        rule: { part: each.map((_, j) => each[(start + j) % p] as string), copies },
        row: given.map((_, i) => each[i % p] as string),
      };
    }
  }
  return null;
}

const cardOf = (thing: Thing | undefined) =>
  thing !== undefined && "card" in thing ? thing : undefined;

/**
 * The step of a row of cards, or null where it keeps none, or why its numbers leave the cards': on
 * an open line, every thing given a card of one form, two pairs of neighbouring places given at
 * least, and each card the first one's number and the step times the places between them.
 */
function stepOf(line: Line, given: readonly (string | null)[]): Pattern | string | null {
  if (line.closed) return null;
  const numbers: (number | null)[] = [];
  let dots: boolean | null = null;
  for (const id of given) {
    const card = id === null ? undefined : cardOf(line.things.get(id));
    if (id !== null && (card === undefined || (dots !== null && card.dots !== dots))) return null;
    if (card !== undefined) dots = card.dots;
    numbers.push(card?.card ?? null);
  }
  const pairs = numbers.flatMap((v, i) =>
    v !== null && (numbers[i + 1] ?? null) !== null ? [i] : [],
  );
  const [i0] = pairs;
  if (pairs.length < 2 || i0 === undefined) return null;
  const v0 = numbers[i0] as number;
  const step = (numbers[i0 + 1] as number) - v0;
  const row = numbers.map((_, i) => v0 + step * (i - i0));
  // A step of 0 keeps every card one number, a part of one thing the row already repeats.
  if (numbers.some((v, i) => v !== null && v !== row[i])) return null;
  const most = dots ? maxDots : maxCard;
  const off = row.findIndex((v) => v < 0 || v > most);
  if (off !== -1) {
    return `the step puts no card from 0 to ${most} on place ${line.first + off}`;
  }
  return { rule: { step, dots: dots as boolean }, row };
}

/**
 * The rule of a line's row and what it puts on each place, or why the row has none: the shortest
 * part that fits, unless a part that fits too puts another thing on a place to fill; else the step
 * of its cards. A part and a step never both fit: a step never brings a number back.
 */
export function patternOf(line: Line): Pattern | string {
  const given = givenRow(line);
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
    "a part of 1 to 4 things shown whole at least twice, or cards whose numbers keep one step, shown at least twice"
  );
}

/** Whether a place's thing is what the rule puts there: the same ID, or a card of its number. */
export function holdsWhat(
  line: Line,
  pattern: Pattern,
  held: string | null,
  wanted: string | number,
): boolean {
  if (held === null || held === ASKED) return false;
  if (typeof wanted === "string") return held === wanted;
  const card = cardOf(line.things.get(held));
  return card?.card === wanted && "dots" in pattern.rule && card.dots === pattern.rule.dots;
}

/**
 * Whether a thing, by its ID, is a card of the number, in figures or in dots: the goal asks the
 * number, which a card of either form says, where a row continued keeps the form its cards show.
 */
const showsNumber = (line: Line, held: string | null, value: number | null) =>
  held !== null && cardOf(line.things.get(held))?.card === value;

/**
 * The thing that answers the "?" a goal asks about in a state: the thing put on it, else, where
 * nothing is, the thing of the box chosen, or null. A fill speaks for the row, so a wrong thing on
 * the "?" is no answer whatever the box has chosen.
 */
export function answerAt(line: Line, at: number, state: State): string | null {
  const put = thingAt(line, state, at);
  return put !== null && put !== ASKED ? put : chosenOf(line, state);
}

/** Whether the thing that answers the "?" is the one a goal of the thing or the number asks. */
export function answers(line: Line, goal: PatternOptions, held: string | null): boolean {
  return goal.thing !== null ? held === goal.thing : showsNumber(line, held, goal.value);
}

/** The goal's witness: the rule, and what it puts on each place. */
function witness(pattern: Pattern): { readonly [member: string]: Json } {
  const rule = pattern.rule;
  return {
    rule: "part" in rule ? { part: [...rule.part], copies: [...rule.copies] } : { step: rule.step },
    row: [...pattern.row],
  };
}

export const pattern: Goal<PatternOptions> = {
  name: "pattern",
  schema: {
    description:
      'The row follows a rule the things the scene gives show: a part of 1 to 4 things that repeats, shown whole at least twice, or cards whose number grows or falls by one step, shown at least twice; the kind refuses a row that follows none, or two that put different things on a place to fill. It asks one of: "ask" row, the row continued, every place to fill holding what the rule puts there, the fewest moves; "ask" thing, the thing the rule puts on the one "?", its part of Pip\'s box the key; "ask" number, the number on the card the rule puts there; "count", how many places hold the thing named once the part continues the row.',
    type: "object",
    properties: {
      ask: {
        description:
          'What the goal asks of the row: row, the row continued; thing, the thing on its "?"; number, the number on the card on its "?".',
        enum: [...asks],
      },
      count: {
        description:
          "The thing whose places the goal counts once the part that repeats continues the row to its last place.",
        $ref: "#/$defs/thing-id",
      },
    },
    minProperties: 1,
    maxProperties: 1,
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]): PatternOptions | undefined {
    const before = errors.length;
    const o = object(value, path, errors, [], ["ask", "count"]);
    if (o === undefined) return undefined;
    if ((o.ask === undefined) === (o.count === undefined)) {
      errors.push({ path, message: 'what the goal asks: "ask", or "count" a thing' });
      return undefined;
    }
    const ask =
      o.ask === undefined
        ? "count"
        : (string(o.ask, pointer(path, "ask"), errors, asks, "row, thing or number") as
            | (typeof asks)[number]
            | undefined);
    if (o.count !== undefined && (typeof o.count !== "string" || !line.things.has(o.count))) {
      errors.push({
        path: pointer(path, "count"),
        message: "the ID of a thing of the line's things",
      });
    }
    if (ask === undefined || errors.length > before) return undefined;

    const pattern = patternOf(line);
    if (typeof pattern === "string") {
      errors.push({ path, message: pattern });
      return undefined;
    }
    const options: PatternOptions = {
      ask,
      pattern,
      at: null,
      thing: null,
      value: null,
      counted: null,
    };
    if (ask === "row") {
      if (!(line.holds ?? []).some((held) => held === null || held === ASKED)) {
        errors.push({ path, message: "a place to fill, on which the rule continues the row" });
        return undefined;
      }
      return options;
    }
    if (ask === "count") {
      const counted = o.count as string;
      if (!("part" in pattern.rule)) {
        errors.push({ path, message: "a count of a thing, in a row whose part repeats" });
        return undefined;
      }
      return {
        ...options,
        value: pattern.row.filter((id) => id === counted).length,
        counted,
      };
    }

    const asked = (line.holds ?? []).flatMap((held, i) => (held === ASKED ? [i] : []));
    const [i] = asked;
    if (asked.length !== 1 || i === undefined) {
      errors.push({ path, message: 'one "?" on the row, the place the goal asks about' });
      return undefined;
    }
    const at = line.first + i;
    const wanted = pattern.row[i] as string | number;
    if (ask === "number") {
      const number = typeof wanted === "number" ? wanted : cardOf(line.things.get(wanted))?.card;
      if (number === undefined) {
        errors.push({ path, message: 'a card on the "?", whose number the goal asks' });
        return undefined;
      }
      return { ...options, at, value: number };
    }
    const inBox = line.box.filter((id) => holdsWhat(line, pattern, id, wanted));
    const [thing] = inBox;
    if (inBox.length !== 1 || thing === undefined) {
      errors.push({ path, message: 'Pip\'s box, holding the one thing the rule puts on the "?"' });
      return undefined;
    }
    return { ...options, at, thing };
  },

  meets(line: Line, goal: PatternOptions, state: State): boolean {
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

  asks(_line: Line, goal: PatternOptions): Ask<State> {
    if (goal.thing !== null) {
      return { key: "parts", parts: [`box-${goal.thing}`], witness: witness(goal.pattern) };
    }
    if (goal.value !== null) {
      return { key: "value", value: goal.value, witness: witness(goal.pattern) };
    }
    return { key: "fewest" };
  },
};
