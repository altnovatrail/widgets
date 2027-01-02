// How often a number stands in the sums told. Three to five numbers nobody tells stand in a ring,
// every two neighbours added, or on cards, every two or every three of them added. Each number then
// stands in as many sums as any other, so all the sums together are the numbers' own sum that many
// times over: where the sums cannot be shared so, no whole numbers make them. The learner counts the
// sums one by one, each putting a mark under the numbers it adds; puts numbers of the tray in the
// places; or says whether the sums can be.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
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
  sumOf,
  traySchema,
  wholeSchema,
} from "./alone.js";
import { type Added, setsByTwos, toldBy } from "./lines.js";
import { maxNumber } from "./wall.js";

export const TALLY = "tally";

export const fewestPlaces = 3;
export const mostPlaces = 5;
const trayHeld = { least: 1, most: 10, largest: 999 } as const;
/** How many equal parts a fork's option shares the sums' total in. */
const shares = { least: 2, most: 9 } as const;

/** How the numbers are added: neighbours in a ring, every two of the cards, or every three. */
export type AddedBy = "ring" | "twos" | "threes";
const ways = ["ring", "twos", "threes"] as const;

export interface TallyOptions {
  readonly places: number;
  readonly by: AddedBy;
  /** The numbers each sum adds, by their places from 0. */
  readonly lines: readonly (readonly number[])[];
  /** What each sum comes to, or null where the scene only draws it. */
  readonly sums: readonly (number | null)[];
  /** What all the sums come to together. */
  readonly total: number;
  /** Whether the total is the scene's to tell, as some sums are not. */
  readonly told: boolean;
  /** How many sums each number stands in. */
  readonly often: number;
  /** Whether the panel writes what the sums counted come to so far. */
  readonly write: boolean;
  readonly numbers: readonly number[] | null;
}

export interface TallyGoal extends PictureGoal {
  readonly asks: "total" | "possible" | "card" | "fill";
  /** The numbers the sums tell, by their places. */
  readonly holds: readonly (number | undefined)[];
  /** Whether the sums can be, where that is asked. */
  readonly can: boolean;
}

export type Said = "can" | "never";

/** What a state holds: the sums counted, the numbers laid, the answer said and a fork's share. */
export interface Counted {
  /** The sums counted, by their places from 1, in order. */
  readonly counted: readonly number[];
  readonly laid: readonly (number | undefined)[];
  readonly said: Said | null;
  readonly shared: number | null;
}

export const placePart = (place: number): string => `card-${place}`;
export const sumPart = (sum: number): string => `sum-${sum}`;

/** The places each sum adds, in the sums' order. */
export function linesOf(places: number, by: AddedBy): readonly (readonly number[])[] {
  const all = Array.from({ length: places }, (_, i) => i);
  if (by === "ring") return all.map((i) => [i, (i + 1) % places]);
  const twos = all.flatMap((a) => all.slice(a + 1).map((b) => [a, b]));
  if (by === "twos") return twos;
  return twos.flatMap(([a, b]) =>
    all.slice((b as number) + 1).map((c) => [a as number, b as number, c]),
  );
}

/** How many of the sums counted each number stands in. */
export const marksOf = (
  { places, lines }: TallyOptions,
  { counted }: Pick<Counted, "counted">,
): readonly number[] =>
  Array.from(
    { length: places },
    (_, place) => counted.filter((sum) => lines[sum - 1]?.includes(place)).length,
  );

/** What the sums counted come to, or undefined where one of them is not told. */
export function countedSum({ sums }: TallyOptions, counted: readonly number[]): number | undefined {
  const all = counted.map((sum) => sums[sum - 1]);
  return all.every((sum) => typeof sum === "number") ? sumOf(all as number[]) : undefined;
}

export function countedOf(options: TallyOptions, state: Json): Counted {
  const o = isObject(state) ? state : {};
  const countedIn = Array.isArray(o.counted) ? o.counted : [];
  const laidIn = isObject(o.laid) ? o.laid : {};
  const shared = exactly(o.supposed, ["share"])?.share;
  return {
    counted: options.sums.flatMap((_, i) => (countedIn.includes(i + 1) ? [i + 1] : [])),
    laid: Array.from({ length: options.places }, (_, i) => {
      const number = laidIn[placePart(i + 1)];
      return typeof number === "number" && options.numbers?.includes(number) ? number : undefined;
    }),
    said: o.said === "can" || o.said === "never" ? o.said : null,
    shared: isWhole(shared, shares.least, shares.most) ? shared : null,
  };
}

const stateOf = ({ counted, laid, said, shared }: Counted): Json => ({
  counted: [...counted],
  laid: Object.fromEntries(
    laid.flatMap((number, i) => (number === undefined ? [] : [[placePart(i + 1), number]])),
  ),
  ...(said === null ? {} : { said }),
  ...(shared === null ? {} : { supposed: { share: shared } }),
});

const placeNumber = wholeSchema("The number's place, from 1.", 1, mostPlaces);

const schema = {
  options: closed(
    `Numbers nobody tells and the sums they make, for counting how often each stands in the sums: ${fewestPlaces} to ${mostPlaces} whole numbers from 0, perhaps equal.`,
    {
      places: wholeSchema("How many numbers there are; 4 by threes.", fewestPlaces, mostPlaces),
      by: {
        description:
          "ring: the numbers stand in a ring, every two neighbours added, the first sum the first number and the second, the last sum the last number and the first. twos: every two cards added, the first with each after it, then the second. threes: every three of four cards, by the same order.",
        enum: [...ways],
      },
      sums: {
        description:
          "What each sum comes to, in that order, or null for one the scene does not tell. Left out, none is told.",
        type: "array",
        items: {
          description: "A sum.",
          anyOf: [
            wholeSchema("What it comes to.", 0, maxNumber),
            { description: "A sum not told.", type: "null" },
          ],
        },
        minItems: 3,
        maxItems: 10,
      },
      total: wholeSchema(
        "What all the sums come to together, where one of them is not told, and only there.",
        0,
        maxNumber,
      ),
      write: {
        description: "true where the panel writes what the sums counted come to so far.",
        const: true,
      },
      numbers: traySchema("The numbers the learner may put in the places.", trayHeld),
    },
    ["sums", "total", "write", "numbers"],
  ),
  move: oneOfMoves(
    "One of five: a sum counted, or no longer, where it was; a number of the tray put in a place; the number there taken away; the answer said; or the sums' total shared as a fork's option supposes.",
    {
      count: wholeSchema("The sum, by its place from 1.", 1, 10),
      lay: closed("The place and the number put there.", {
        at: placeNumber,
        number: wholeSchema("A number of the tray.", 0, trayHeld.largest),
      }),
      take: placeNumber,
      say: {
        description: "Whether whole numbers can make these sums: can, or never.",
        type: "string",
        enum: ["can", "never"],
      },
      suppose: closed("The sums' total shared in equal parts.", {
        share: wholeSchema("How many parts.", shares.least, shares.most),
      }),
    },
  ),
  state: closed(
    "The sums counted and the numbers put in the places.",
    {
      counted: {
        description: "The sums counted, by their places from 1, in order.",
        type: "array",
        items: wholeSchema("A sum.", 1, 10),
        uniqueItems: true,
        maxItems: 10,
      },
      laid: {
        description: "The number put in each place that has one, by the place's part.",
        type: "object",
        propertyNames: { description: "A place's part.", type: "string", pattern: "^card-[1-5]$" },
        additionalProperties: wholeSchema("Its number.", 0, trayHeld.largest),
      },
      said: { description: "The answer said.", enum: ["can", "never"] },
      supposed: closed("The sharing a fork's option supposes.", {
        share: wholeSchema("How many parts.", shares.least, shares.most),
      }),
    },
    ["said", "supposed"],
  ),
};

/** The sums of a scene and what they come to, or undefined with its errors added. */
function readSums(
  o: Readonly<Record<string, unknown>>,
  count: number,
  path: string,
  errors: SceneError[],
): Pick<TallyOptions, "sums" | "total" | "told"> | undefined {
  const before = errors.length;
  const given =
    o.sums === undefined
      ? Array.from({ length: count }, () => null)
      : array(o.sums, pointer(path, "sums"), errors, count, count);
  const sums = given?.map((sum, i) =>
    sum === null
      ? null
      : (integer(sum, pointer(pointer(path, "sums"), i), errors, 0, maxNumber) ?? null),
  );
  const at = pointer(path, "total");
  const total = o.total === undefined ? undefined : integer(o.total, at, errors, 0, maxNumber);
  if (errors.length > before || sums === undefined) return undefined;
  const told = sums.every((sum) => sum !== null);
  if (told !== (total === undefined)) {
    errors.push({
      path: at,
      message: told ? "no total where every sum is told" : "the total, where a sum is not told",
    });
    return undefined;
  }
  return { sums, total: total ?? sumOf(sums as number[]), told: !told };
}

/** What the numbers are told to add up to, the lines that are told and, shared, the whole. */
function saidOf({ places, lines, sums, total, often }: TallyOptions): readonly Added[] {
  const all = Array.from({ length: places }, (_, i) => i);
  return [
    ...lines.flatMap((of, i) => {
      const makes = sums[i];
      return typeof makes === "number" ? [{ of, makes }] : [];
    }),
    ...(total % often === 0 ? [{ of: all, makes: total / often }] : []),
  ];
}

/** Whether whole numbers can make the sums, those by two in whatever order the scene gives them. */
function canBe(options: TallyOptions): boolean {
  const { places, by, sums, total, told, often } = options;
  if (total % often !== 0) return false;
  return by === "twos" && !told
    ? setsByTwos(places, sums as readonly number[]).length > 0
    : toldBy(places, saidOf(options)) !== null;
}

export const tally: Picture<TallyOptions, TallyGoal> = {
  schema,
  goals: ["total", "possible", "card", "fill"],

  read(value, path, errors) {
    const before = errors.length;
    const o = object(value, path, errors, ["places", "by"], ["sums", "total", "write", "numbers"]);
    if (o === undefined) return undefined;
    const by = string(o.by, pointer(path, "by"), errors, ways, `one of ${ways.join(", ")}`) as
      | AddedBy
      | undefined;
    const [fewest, most] = by === "threes" ? [4, 4] : [fewestPlaces, mostPlaces];
    const places = integer(o.places, pointer(path, "places"), errors, fewest, most);
    if (o.write !== undefined && o.write !== true) {
      errors.push({ path: pointer(path, "write"), message: "true, or left out" });
    }
    const numbers =
      o.numbers === undefined
        ? null
        : readTray(o.numbers, pointer(path, "numbers"), errors, trayHeld);
    if (places === undefined || by === undefined) return undefined;
    const lines = linesOf(places, by);
    const sums = readSums(o, lines.length, path, errors);
    if (errors.length > before || sums === undefined) return undefined;
    const often = lines.filter((of) => of.includes(0)).length;
    const options = {
      places,
      by,
      lines,
      ...sums,
      often,
      write: o.write === true,
      numbers: numbers ?? null,
    };
    if (canBe(options) && toldBy(places, saidOf(options)) === null) {
      errors.push({
        path: pointer(path, "sums"),
        message: "the sums in the order of numbers that make them, as some do",
      });
      return undefined;
    }
    return options;
  },

  readGoal(name, value, options, errors) {
    const path = `/goal/${name}`;
    const { places, numbers, total, often, sums } = options;
    const place = name === "card" ? integer(value, path, errors, 1, places) : undefined;
    if (name !== "card" && value !== true) errors.push({ path, message: "true" });
    if (name === "card" ? place === undefined : value !== true) return undefined;
    const can = canBe(options);
    const told = can ? toldBy(places, saidOf(options)) : null;
    const holds = told ?? Array.from({ length: places }, () => undefined);
    const shared = {
      often,
      total,
      ...(total % often === 0 ? { share: total / often } : { left: total % often }),
    };
    const goal = (ask: TallyGoal["ask"], rest: Partial<TallyGoal> = {}): TallyGoal => ({
      asks: name as TallyGoal["asks"],
      of: null,
      ask,
      steps: [],
      asked: null,
      holds,
      can,
      ...rest,
    });
    if (name === "possible") {
      if (numbers !== null) {
        errors.push({ path: "/tally/numbers", message: "no numbers to lay beside goal.possible" });
        return undefined;
      }
      if (sums.some((sum) => sum !== null) && options.told) {
        errors.push({ path: "/tally/sums", message: "every sum told here, or none of them" });
        return undefined;
      }
      const reason = total % often === 0 ? "numbers" : "share";
      const numbersHeld = holds.every((number) => number !== undefined);
      return goal({
        key: "parts",
        parts: [can ? "can" : "never"],
        witness: {
          ...shared,
          ...(can ? {} : { reason }),
          ...(can && numbersHeld ? { numbers: holds as readonly number[] } : {}),
        },
      });
    }
    if (!can) {
      errors.push({ path, message: "sums that whole numbers can make" });
      return undefined;
    }
    if (name === "total") return goal({ key: "value", value: total / often, witness: shared });
    const wanted = place === undefined ? holds : [holds[place - 1]];
    if (wanted.some((number) => number === undefined)) {
      errors.push({ path, message: "sums that leave one number for what is asked" });
      return undefined;
    }
    const lacks = (wanted as readonly number[]).find((number) => !(numbers ?? []).includes(number));
    if (lacks !== undefined && (numbers !== null || place === undefined)) {
      errors.push({ path: "/tally/numbers", message: `the number ${lacks} among them` });
      return undefined;
    }
    const steps = holds.flatMap((number, i) =>
      number === undefined || (place !== undefined && place !== i + 1)
        ? []
        : [{ at: placePart(i + 1), number }],
    );
    const witness = { ...shared, steps: steps.map(({ at, number }): Json => ({ at, number })) };
    return place === undefined
      ? goal({ key: "values", values: wanted as readonly number[], witness }, { steps })
      : goal(
          { key: "value", value: wanted[0] as number, witness },
          { steps, of: place, asked: placePart(place) },
        );
  },

  start: ({ places }) =>
    stateOf({
      counted: [],
      laid: Array.from({ length: places }, () => undefined),
      said: null,
      shared: null,
    }),

  play(options, goal, state, move): Played<Json> {
    const [name, held] = oneMember(move) ?? [];
    const now = countedOf(options, state);
    const { places, numbers, sums } = options;
    const keep = (next: Partial<Counted>): Played<Json> => ({
      ok: true,
      state: stateOf({ ...now, shared: null, ...next }),
    });
    const put = (at: number, number: number | undefined): Played<Json> =>
      keep({ laid: now.laid.map((one, i) => (i === at - 1 ? number : one)) });
    if (name === "count" && Number.isSafeInteger(held)) {
      if (!isWhole(held, 1, sums.length)) return refuse("no-sum");
      const counted = now.counted.includes(held)
        ? now.counted.filter((sum) => sum !== held)
        : [...now.counted, held].sort((a, b) => a - b);
      return keep({ counted });
    }
    if (name === "lay") {
      const o = exactly(held, ["at", "number"]);
      if (!isWhole(o?.at, 1, places) || typeof o?.number !== "number") return refuse("not-a-move");
      if (numbers === null) return refuse("op-not-in-scene");
      return numbers.includes(o.number) ? put(o.at, o.number) : refuse("not-in-box");
    }
    if (name === "take" && isWhole(held, 1, places)) {
      return now.laid[held - 1] === undefined ? refuse("not-there") : put(held, undefined);
    }
    if (name === "say" && (held === "can" || held === "never")) {
      return goal?.asks === "possible" ? keep({ said: held }) : refuse("op-not-in-scene");
    }
    if (name === "suppose") {
      const share = exactly(held, ["share"])?.share;
      return isWhole(share, shares.least, shares.most)
        ? keep({ shared: share })
        : refuse("not-a-move");
    }
    return refuse("not-a-move");
  },

  moves(options, goal, state) {
    const { counted, laid, said } = countedOf(options, state);
    if (goal?.asks === "total") {
      return options.sums.flatMap((_, i) => (counted.includes(i + 1) ? [] : [{ count: i + 1 }]));
    }
    if (goal?.asks === "possible") {
      return (["can", "never"] as const).filter((say) => say !== said).map((say) => ({ say }));
    }
    // The next number of the solver's own way: every laying of the tray would pass the limit.
    const next = (goal?.steps ?? []).find(
      ({ at, number }) => laid[Number(at.slice("card-".length)) - 1] !== number,
    );
    return next === undefined || options.numbers === null
      ? []
      : [{ lay: { at: Number(next.at.slice("card-".length)), number: next.number } }];
  },

  meets(options, goal, state) {
    const { counted, laid, said } = countedOf(options, state);
    if (goal.asks === "total") return counted.length === options.sums.length;
    if (goal.asks === "possible") return said === (goal.can ? "can" : "never");
    return goal.steps.every(
      ({ at, number }) => laid[Number(at.slice("card-".length)) - 1] === number,
    );
  },

  graph(options, goal, state) {
    const { counted, laid, said } = countedOf(options, state);
    return stateOf({
      counted: goal?.asks === "total" ? counted : [],
      laid: goal?.asks === "card" || goal?.asks === "fill" ? laid : laid.map(() => undefined),
      said: goal?.asks === "possible" ? said : null,
      shared: null,
    });
  },

  parts: ({ places, sums, write, told }, goal) => [
    ...sums.map((_, i) => ({ id: sumPart(i + 1), of: "picture" as const })),
    ...Array.from({ length: places }, (_, i) => ({
      id: placePart(i + 1),
      of: "picture" as const,
    })),
    ...(write || told ? [{ id: "total", of: "picture" as const }] : []),
    ...(goal?.asks === "possible"
      ? ["can", "never"].map((id) => ({ id, of: "button" as const }))
      : []),
  ],

  tray: ({ numbers }) => numbers,

  offered: ({ numbers }, goal) => [
    ...(numbers === null ? [] : ["box"]),
    ...(goal?.asks === "possible" ? ["can", "never"] : []),
  ],
};
