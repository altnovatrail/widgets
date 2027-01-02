// Digits with their weights: one to four numbers written with letters, as ABC, AB and A, and what
// they come to. A letter's weight is what one of its digit is worth in all the numbers together,
// 111 for that A. The learner writes the weights, each picked among those the scene offers, or lays
// a digit for each letter; the digits are the ten, each as often as asked, or cards, each once. The
// key is found by the weights, the heaviest letter first. Two letters may stand for one digit.
import { integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Json, Played, SceneError } from "../../cores/kind.js";
import {
  closed,
  exactly,
  isWhole,
  oneMember,
  oneOfMoves,
  type Picture,
  type PictureGoal,
  readTray,
  refuse,
  rightOf,
  type Schema,
  sumOf,
  traySchema,
  wholeSchema,
} from "./alone.js";
import { maxNumber } from "./wall.js";

export const WEIGHTS = "weights";

/** The most numbers, the most letters of one, and the most letters in all, more of them over cards alone. */
export const mostNumbers = 4;
export const mostLong = 4;
export const mostLetters = { free: 3, cards: 5 } as const;
/** The most letters written in all the numbers together, which a phone lays in one line. */
export const mostWritten = 10;
/** The weights a scene offers. */
const offers = { least: 2, most: 6, largest: maxNumber } as const;
const cardsHeld = { least: 2, most: 5, largest: 9 } as const;

const DIGITS = Array.from({ length: 10 }, (_, digit) => digit);

export interface WeightsOptions {
  /** The numbers, each its letters. */
  readonly numbers: readonly string[];
  /** The letters in the order they first stand, each with its weight. */
  readonly letters: readonly string[];
  readonly weights: readonly number[];
  /** What the numbers come to, where the scene tells it. */
  readonly sum: number | null;
  /** Whether the panel writes the weights, or what the learner writes them from; null for neither. */
  readonly worth: "told" | readonly number[] | null;
  /** The digit cards, each to lay once; null where any digit may stand for any letter. */
  readonly cards: readonly number[] | null;
}

/** A digit for each letter, in the letters' order; undefined for one that has none yet. */
type Digits = readonly (number | undefined)[];

export interface WeightsGoal extends PictureGoal {
  readonly asks: "letter" | "number" | "hidden-sum" | "worth" | "largest" | "smallest";
  /** Every right laying, in the letters' order. */
  readonly fillings: readonly (readonly number[])[];
}

/** What a state holds: the digits laid, the weights written and a fork's digits. */
export interface Weighed {
  readonly laid: Digits;
  readonly worth: readonly (number | undefined)[];
  readonly supposed: readonly number[] | null;
}

export const letterPart = (letter: string): string => `digit-${letter}`;
export const worthPart = (letter: string): string => `worth-${letter}`;
export const madePart = (n: number): string => `number-${n}`;

/** What a place is worth: 1, 10, 100 or 1000, by how many letters stand after it. */
const placeWorth = (after: number): number => [1, 10, 100, 1000][after] as number;

/** How much one of each letter's digit is worth in all the numbers. */
function weightsOf(numbers: readonly string[], letters: readonly string[]): number[] {
  return letters.map((letter) =>
    sumOf(
      numbers.flatMap((number) =>
        [...number].map((at, i) => (at === letter ? placeWorth(number.length - 1 - i) : 0)),
      ),
    ),
  );
}

/** Whether a letter begins a number of two digits or more, so that it is no 0. */
export const leads = ({ numbers }: Pick<WeightsOptions, "numbers">, letter: string): boolean =>
  numbers.some((number) => number.length > 1 && number[0] === letter);

/** A number of the scene read with digits for its letters; undefined while one of them has none. */
export function numberMade(
  { letters, numbers }: WeightsOptions,
  digits: Digits,
  n: number,
): number | undefined {
  let made = 0;
  for (const letter of numbers[n] as string) {
    const digit = digits[letters.indexOf(letter)];
    if (digit === undefined) return undefined;
    made = made * 10 + digit;
  }
  return made;
}

/** What the digits laid come to by their weights, a letter with none counted as nothing. */
export const comesTo = ({ weights }: WeightsOptions, digits: Digits): number =>
  sumOf(weights.map((weight, i) => weight * (digits[i] ?? 0)));

/** The letters by their weight, the heaviest first, by their index. */
const heaviest = ({ weights }: WeightsOptions): readonly number[] =>
  weights.map((_, i) => i).sort((a, b) => (weights[b] as number) - (weights[a] as number) || a - b);

/**
 * Every laying of a digit for each letter that the scene takes, found from the heaviest letter on: a
 * digit too heavy for what is left of the sum ends its way.
 */
function layings(options: WeightsOptions): readonly (readonly number[])[] {
  const { letters, weights, sum, cards } = options;
  const order = heaviest(options);
  const found: number[][] = [];
  const digits: number[] = letters.map(() => 0);
  const used = new Set<number>();
  const lay = (depth: number, left: number): void => {
    const at = order[depth];
    if (at === undefined) {
      if (sum === null || left === 0) found.push([...digits]);
      return;
    }
    const letter = letters[at] as string;
    for (const digit of cards ?? DIGITS) {
      const rest = left - digit * (weights[at] as number);
      if ((cards !== null && used.has(digit)) || (sum !== null && rest < 0)) continue;
      if (digit === 0 && leads(options, letter)) continue;
      digits[at] = digit;
      used.add(digit);
      lay(depth + 1, rest);
      used.delete(digit);
    }
  };
  lay(0, sum ?? 0);
  // In the letters' order, not in that of the search, so that a witness reads as the row does.
  return found.sort((a, b) => {
    const at = a.findIndex((digit, i) => digit !== b[i]);
    return (a[at] ?? 0) - (b[at] ?? 0);
  });
}

const named = (letters: readonly string[], digits: Digits): { [letter: string]: number } =>
  Object.fromEntries(
    letters.flatMap((letter, i) => {
      const digit = digits[i];
      return digit === undefined ? [] : [[letter, digit]];
    }),
  );

/** What a state holds of a picture of weights, each value no move could write left out. */
export function weighedOf(options: WeightsOptions, state: Json): Weighed {
  const o = isObject(state) ? state : {};
  const { letters, cards, worth } = options;
  const all = cards ?? DIGITS;
  const digitsIn = isObject(o.laid) ? o.laid : {};
  const spent = new Set<number>();
  const laid = letters.map((letter) => {
    const digit = digitsIn[letter];
    if (typeof digit !== "number" || !all.includes(digit)) return undefined;
    if ((digit === 0 && leads(options, letter)) || (cards !== null && spent.has(digit))) {
      return undefined;
    }
    spent.add(digit);
    return digit;
  });
  const worthIn = isObject(o.worth) ? o.worth : {};
  const written = letters.map((letter) => {
    const weight = worthIn[letter];
    const offered = Array.isArray(worth) && typeof weight === "number" && worth.includes(weight);
    return offered ? weight : undefined;
  });
  return { laid, worth: written, supposed: digitsOf(options, o.supposed) };
}

/** The digits a number supposes for the letters, as many as they are; null where it cannot. */
function digitsOf(options: WeightsOptions, supposed: unknown): readonly number[] | null {
  const count = options.letters.length;
  const all = options.cards ?? DIGITS;
  if (!isWhole(supposed, 0, Number("9".repeat(count)))) return null;
  const digits = [...String(supposed).padStart(count, "0")].map(Number);
  const once = options.cards === null || new Set(digits).size === count;
  const begins = options.letters.every((letter, i) => digits[i] !== 0 || !leads(options, letter));
  return once && begins && digits.every((digit) => all.includes(digit)) ? digits : null;
}

/** Whether the learner writes the weights of a scene, and lays no digits. */
export const weighs = ({ worth }: WeightsOptions): boolean => Array.isArray(worth);

const stateOf = (options: WeightsOptions, { laid, worth, supposed }: Weighed): Json => ({
  ...(weighs(options)
    ? { worth: named(options.letters, worth) }
    : { laid: named(options.letters, laid) }),
  ...(supposed === null ? {} : { supposed: Number(supposed.join("")) }),
});

const letterSchema = (description: string): Schema => ({
  description,
  type: "string",
  pattern: "^[A-Z]$",
});

const byLetter = (description: string, each: Schema): Schema => ({
  description,
  type: "object",
  propertyNames: letterSchema("A letter."),
  additionalProperties: each,
});

const schema = {
  options: closed(
    `Digits with their weights: 1 to ${mostNumbers} numbers written with letters, each letter one digit wherever it stands, two letters perhaps the same, and no number of two digits or more beginning with 0. A letter's weight is what one of its digit is worth in all the numbers together. At most ${mostLetters.free} letters, and ${mostLetters.cards} where the digits are cards; at most ${mostLong} where the learner writes the weights; at most ${mostWritten} letters are written in all.`,
    {
      numbers: {
        description: 'The numbers, each its letters, as "ABC", "AB" and "A".',
        type: "array",
        items: {
          description: "A number.",
          type: "string",
          pattern: `^[A-Z]{1,${mostLong}}$`,
        },
        minItems: 1,
        maxItems: mostNumbers,
      },
      sum: wholeSchema(
        "What the numbers come to, where the scene tells it; left out where the cards make the largest sum or the smallest.",
        0,
        maxNumber,
      ),
      worth: {
        description:
          "true where the panel writes each letter's weight over it and what its digit makes of it; or the weights offered, each letter's own among them, which the learner writes in place of laying digits. Left out, the panel writes none.",
        anyOf: [
          { description: "The panel writes them.", const: true },
          traySchema("The weights offered.", offers),
        ],
      },
      cards: traySchema(
        "The digit cards, one for each letter at least, each to lay once; any digit for any letter where left out.",
        cardsHeld,
      ),
    },
    ["sum", "worth", "cards"],
  ),
  move: oneOfMoves(
    "One of four: a digit laid for a letter, in place of the one there, a card from the letter that held it; a weight written over a letter; the digit or the weight of a letter taken away; or the digits a fork's option supposes, as one number.",
    {
      lay: closed("The letter and its digit.", {
        letter: letterSchema("The letter."),
        digit: wholeSchema("The digit.", 0, 9),
      }),
      weigh: closed("The letter and its weight.", {
        letter: letterSchema("The letter."),
        worth: wholeSchema("A weight the scene offers.", 0, maxNumber),
      }),
      take: letterSchema("The letter whose digit or weight goes."),
      suppose: wholeSchema(
        "A digit for each letter in their order, written as one number.",
        0,
        99999,
      ),
    },
  ),
  state: closed(
    "The digits laid, or, where the learner writes the weights, the weights.",
    {
      laid: byLetter(
        "The digit laid for each letter that has one.",
        wholeSchema("Its digit.", 0, 9),
      ),
      worth: byLetter(
        "The weight written over each letter that has one.",
        wholeSchema("Its weight.", 0, maxNumber),
      ),
      supposed: wholeSchema("The digits a fork's option supposes, as one number.", 0, 99999),
    },
    ["laid", "worth", "supposed"],
  ),
};

function readNumbers(value: unknown, path: string, errors: SceneError[]): string[] | undefined {
  const ok =
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= mostNumbers &&
    value.every((n) => typeof n === "string" && /^[A-Z]{1,4}$/.test(n));
  if (ok) return value as string[];
  errors.push({
    path,
    message: `1 to ${mostNumbers} numbers, each of 1 to ${mostLong} capital letters`,
  });
  return undefined;
}

/** The weights offered, or that the panel writes them, or null; undefined with its error added. */
function readWorth(
  value: unknown,
  path: string,
  errors: SceneError[],
): WeightsOptions["worth"] | undefined {
  if (value === undefined) return null;
  return value === true ? "told" : readTray(value, path, errors, offers);
}

/** The one answer every right laying gives, or undefined with the error that two differ. */
function agreed(
  fillings: readonly (readonly number[])[],
  of: (digits: readonly number[]) => number,
  path: string,
  errors: SceneError[],
): number | undefined {
  const answers = [...new Set(fillings.map(of))];
  if (answers.length === 1) return answers[0];
  errors.push({
    path,
    message:
      answers.length === 0
        ? "digits that make the sum"
        : `one answer, not ${answers.length}: the digits that make the sum leave it ${answers.slice(0, 2).join(" or ")}`,
  });
  return undefined;
}

export const weights: Picture<WeightsOptions, WeightsGoal> = {
  schema,
  goals: ["letter", "number", "hidden-sum", "worth", "largest", "smallest"],

  read(value, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["numbers"], ["sum", "worth", "cards"]);
    if (o === undefined) return undefined;
    const numbers = readNumbers(o.numbers, pointer(path, "numbers"), errors);
    const sum =
      o.sum === undefined ? null : integer(o.sum, pointer(path, "sum"), errors, 0, maxNumber);
    const worth = readWorth(o.worth, pointer(path, "worth"), errors);
    const cards =
      o.cards === undefined ? null : readTray(o.cards, pointer(path, "cards"), errors, cardsHeld);
    if (errors.length > before || numbers === undefined) return undefined;
    const letters = [...new Set(numbers.join(""))];
    if (numbers.join("").length > mostWritten) {
      errors.push({
        path: pointer(path, "numbers"),
        message: `at most ${mostWritten} letters written in all`,
      });
    }
    const own = weightsOf(numbers, letters);
    const laid = cards === null ? mostLetters.free : mostLetters.cards;
    const most = Array.isArray(worth) ? mostLong : laid;
    if (letters.length > most) {
      errors.push({ path: pointer(path, "numbers"), message: `at most ${most} letters here` });
    }
    if (Array.isArray(worth)) {
      const lacks = own.find((weight) => !worth.includes(weight));
      if (lacks !== undefined) {
        errors.push({ path: pointer(path, "worth"), message: `the weight ${lacks} among them` });
      }
    }
    if (cards != null && cards.length < letters.length) {
      errors.push({
        path: pointer(path, "cards"),
        message: `a card for each of the ${letters.length} letters`,
      });
    }
    if (errors.length > before) return undefined;
    return {
      numbers,
      letters,
      weights: own,
      sum: sum ?? null,
      worth: worth ?? null,
      cards: cards ?? null,
    };
  },

  readGoal(name, value, options, errors) {
    const path = `/goal/${name}`;
    const { letters, sum, cards } = options;
    const own = Object.fromEntries(
      letters.map((letter, i) => [letter, options.weights[i] as number]),
    );
    if (name === "worth") return readWorthGoal(value, options, path, errors);
    if (weighs(options)) {
      errors.push({ path, message: "the goal worth alone where the learner writes the weights" });
      return undefined;
    }
    if (name === "largest" || name === "smallest") {
      if (value !== true || cards === null || sum !== null) {
        errors.push({ path, message: "true, over cards whose sum the scene does not tell" });
        return undefined;
      }
      const all = layings(options);
      const sums = all.map((digits) => comesTo(options, digits));
      const best = name === "largest" ? Math.max(...sums) : Math.min(...sums);
      const fillings = all.filter((_, i) => sums[i] === best);
      if (fillings.length === 0 || best > maxNumber) {
        errors.push({ path, message: `cards that make a sum of ${maxNumber} at most` });
        return undefined;
      }
      const first = fillings[0] as readonly number[];
      return {
        asks: name,
        of: null,
        ask: {
          key: "value",
          value: best,
          witness: { weights: own, ...rightOf(fillings.map((digits) => named(letters, digits))) },
        },
        steps: heaviest(options).map((i) => ({
          at: letterPart(letters[i] as string),
          number: first[i] as number,
        })),
        asked: null,
        fillings,
      };
    }
    if (sum === null) {
      errors.push({ path, message: "a scene that tells the sum" });
      return undefined;
    }
    const before = errors.length;
    const letter =
      name === "letter"
        ? string(value, path, errors, letters, `one of the letters ${letters.join(", ")}`)
        : undefined;
    const n =
      name === "number" ? integer(value, path, errors, 1, options.numbers.length) : undefined;
    if (name === "hidden-sum" && value !== true) errors.push({ path, message: "true" });
    if (errors.length > before) return undefined;
    const fillings = layings(options);
    const of = (digits: readonly number[]): number => {
      if (letter !== undefined) return digits[letters.indexOf(letter)] as number;
      return n === undefined ? sumOf(digits) : (numberMade(options, digits, n - 1) as number);
    };
    const answer = agreed(fillings, of, path, errors);
    if (answer === undefined) return undefined;
    const only = fillings.length === 1 ? (fillings[0] as readonly number[]) : undefined;
    let left = sum;
    const steps = heaviest(options).map((i) => {
      const makes = (only?.[i] ?? 0) * (options.weights[i] as number);
      left -= makes;
      return { letter: letters[i] as string, digit: only?.[i] ?? 0, makes, left };
    });
    return {
      asks: name as WeightsGoal["asks"],
      of: letter ?? n ?? null,
      ask: {
        key: "value",
        value: answer,
        witness: {
          weights: own,
          ...rightOf(fillings.map((digits) => named(letters, digits))),
          ...(only === undefined ? {} : { steps }),
        },
      },
      // Of several right layings, the letters whose digit is one in them all.
      steps: heaviest(options).flatMap((i) => {
        const [digit, ...others] = new Set(fillings.map((digits) => digits[i] as number));
        return digit === undefined || others.length > 0
          ? []
          : [{ at: letterPart(letters[i] as string), number: digit }];
      }),
      asked: letter === undefined ? (n === undefined ? null : madePart(n)) : letterPart(letter),
      fillings,
    };
  },

  start: (options) =>
    stateOf(options, {
      laid: options.letters.map(() => undefined),
      worth: options.letters.map(() => undefined),
      supposed: null,
    }),

  play(options, _goal, state, move): Played<Json> {
    const [name, held] = oneMember(move) ?? [];
    const { letters, cards, worth } = options;
    const now = weighedOf(options, state);
    const writes = weighs(options);
    const keep = (next: Partial<Weighed>): Played<Json> => ({
      ok: true,
      state: stateOf(options, { ...now, supposed: null, ...next }),
    });
    const set = (all: Digits, at: number, number: number | undefined): Digits =>
      all.map((one, i) => (i === at ? number : one));
    if (name === "take" && typeof held === "string") {
      const at = letters.indexOf(held);
      if (at < 0) return refuse("no-letter");
      const all = writes ? now.worth : now.laid;
      if (all[at] === undefined) return refuse("not-there");
      const without = set(all, at, undefined);
      return keep(writes ? { worth: without } : { laid: without });
    }
    if (name === "lay" || name === "weigh") {
      const member = name === "lay" ? "digit" : "worth";
      const o = exactly(held, ["letter", member]);
      const number = o?.[member];
      if (typeof o?.letter !== "string" || typeof number !== "number") return refuse("not-a-move");
      if (writes !== (name === "weigh")) return refuse("op-not-in-scene");
      const at = letters.indexOf(o.letter);
      if (at < 0) return refuse("no-letter");
      const all = Array.isArray(worth) ? worth : (cards ?? DIGITS);
      if (!all.includes(number)) return refuse("not-in-box");
      if (writes) return keep({ worth: set(now.worth, at, number) });
      if (number === 0 && leads(options, o.letter)) return refuse("first-zero");
      // A card laid for another letter leaves it.
      const rest = now.laid.map((digit) =>
        cards !== null && digit === number ? undefined : digit,
      );
      return keep({ laid: set(rest, at, number) });
    }
    if (name === "suppose" && typeof held === "number") {
      if (writes) return refuse("op-not-in-scene");
      const supposed = digitsOf(options, held);
      return supposed === null ? refuse("no-such-digits") : keep({ supposed });
    }
    return refuse("not-a-move");
  },

  // A supposition is a fork's, no step of the learner's own way, so the search tries none.
  moves(options, _goal, state) {
    const { letters, cards, worth } = options;
    const now = weighedOf(options, state);
    if (Array.isArray(worth)) {
      return letters.flatMap((letter, i) =>
        worth
          .filter((weight: number) => weight !== now.worth[i])
          .map((weight: number): Json => ({ weigh: { letter, worth: weight } })),
      );
    }
    return letters.flatMap((letter, i) =>
      (cards ?? DIGITS)
        .filter((digit) => digit !== now.laid[i] && (digit !== 0 || !leads(options, letter)))
        .map((digit): Json => ({ lay: { letter, digit } })),
    );
  },

  meets(options, goal, state) {
    const { letters } = options;
    const { laid, worth } = weighedOf(options, state);
    if (goal.asks === "worth") {
      return letters.every(
        (letter, i) => (goal.of !== null && goal.of !== letter) || worth[i] === options.weights[i],
      );
    }
    const first = goal.fillings[0] as readonly number[];
    if (goal.asks === "letter") {
      const at = letters.indexOf(goal.of as string);
      return laid[at] === first[at];
    }
    if (goal.asks === "number") {
      const n = (goal.of as number) - 1;
      return numberMade(options, laid, n) === numberMade(options, first, n);
    }
    return goal.fillings.some((digits) => digits.every((digit, i) => laid[i] === digit));
  },

  graph: (options, _goal, state) =>
    stateOf(options, { ...weighedOf(options, state), supposed: null }),

  parts: (options) =>
    [
      ...options.numbers.map((_, i) => madePart(i + 1)),
      "sum",
      ...(options.worth === null ? [] : options.letters.map(worthPart)),
      ...(weighs(options) ? [] : options.letters.map(letterPart)),
    ].map((id) => ({ id, of: "picture" })),

  tray: ({ worth, cards }) => (Array.isArray(worth) ? worth : (cards ?? DIGITS)),

  // Cards of the puzzle's own stay; digits and weights on offer are the learner's tools.
  offered: ({ cards, worth }) => (cards === null || Array.isArray(worth) ? ["box"] : []),
};

/** The goal worth: one letter's weight, or every letter's. */
function readWorthGoal(
  value: unknown,
  options: WeightsOptions,
  path: string,
  errors: SceneError[],
): WeightsGoal | undefined {
  const { letters } = options;
  const at = letters.indexOf(value as string);
  if (!weighs(options) || (at < 0 && value !== true)) {
    errors.push({
      path,
      message: `true, or one of the letters ${letters.join(", ")}, where the scene offers weights`,
    });
    return undefined;
  }
  const witness = {
    weights: Object.fromEntries(letters.map((letter, i) => [letter, options.weights[i] as number])),
  };
  const asked = at < 0 ? letters : [letters[at] as string];
  return {
    asks: "worth",
    of: at < 0 ? null : (letters[at] as string),
    ask:
      at < 0
        ? { key: "values", values: [...options.weights], witness }
        : { key: "value", value: options.weights[at] as number, witness },
    steps: asked.map((letter) => ({
      at: worthPart(letter),
      number: options.weights[letters.indexOf(letter)] as number,
    })),
    asked: at < 0 ? null : worthPart(letters[at] as string),
    fillings: [],
  };
}
