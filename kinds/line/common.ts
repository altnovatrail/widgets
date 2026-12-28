// The goal of lists of numbers: the first number that stands in every one of them, within bounds
// where the statement tells some, as fewer than 40 apples, or the next time two boats leave
// together after the time both left at 0; of lists of divisors, which go down, the greatest they
// share. Its key is the number, read off the lists; a state meets it by the number chosen among the
// options, or, where the scene offers none, once every list has laid it. A statement often asks one
// step more: planks of 72 and 48 sawn into pieces of 24 give 3 pieces and 2, 5 in all. The key is
// then a count, or the sum or the product of them all, which no list shows and an option alone meets.
import { divideWithRemainder } from "../../cores/arith.js";
import { integer, object, pointer } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { chosenOf } from "./box.js";
import type { Line, State } from "./line.js";
import {
  firstCommon,
  indexIn,
  type List,
  lengthsOf,
  mostLists,
  numberIn,
  roomOf,
} from "./lists.js";
import type { Goal } from "./operation.js";
import { numberOf } from "./pattern.js";
import { maxLineCard } from "./things.js";

/** The most numbers of a list up to the one shared: a key's witness gives them all. */
export const maxListed = 100;

/** What a goal may ask of the counts the number shared gives: a list's own, or all of them. */
const wants = ["one", "sum", "product"] as const;

export interface CommonOptions {
  /** The number that stands in every list. */
  readonly number: number;
  /** What answers: that number, or what the goal wants of its counts. */
  readonly answer: number;
  /** How many times each list's own number and the one shared go into each other, where a count is asked. */
  readonly counts: readonly number[] | null;
}

/**
 * How many times a list's step goes into the number shared, or the number shared into the one whose
 * divisors the list lays; null where the list does not count from 0, as 3, 8, 13 by fives.
 */
function countIn(list: List, number: number): number | null {
  if ("divisors" in list) return divideWithRemainder(list.divisors[0] ?? 0, number).quotient;
  const counted = number > 0 && (list.first === 0 || list.first === list.step);
  return counted ? divideWithRemainder(number, list.step).quotient : null;
}

const bound = (description: string) => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxLineCard,
});

/** What a goal that asks a count wants of the number shared, or undefined with its errors added. */
function wanted(
  lists: readonly List[],
  number: number,
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): Omit<CommonOptions, "number"> | undefined {
  const refuse = (member: "want" | "of", message: string) => {
    errors.push({ path: pointer(path, member), message });
    return undefined;
  };
  const want = wants.find((one) => one === o.want);
  if (want === undefined) return refuse("want", `one of ${wants.join(", ")}`);
  if (want !== "one" && o.of !== undefined)
    return refuse("of", "no list named but beside want one");
  const of = want === "one" ? integer(o.of, pointer(path, "of"), errors, 1, lists.length) : 1;
  if (of === undefined) return undefined;
  const counts = lists.flatMap((list) => countIn(list, number) ?? []);
  if (counts.length < lists.length) {
    return refuse(
      "want",
      "lists of divisors, or that each start at 0 or at their step, and a number past 0",
    );
  }
  let answer = want === "product" ? 1 : 0;
  counts.forEach((count, i) => {
    if (want === "product") answer *= count;
    else if (want === "sum" || i === of - 1) answer += count;
  });
  if (answer > maxLineCard) {
    return refuse("want", `an answer of at most ${maxLineCard}, not ${answer}`);
  }
  return { answer, counts };
}

export const common: Goal<CommonOptions> = {
  name: "common",
  schema: {
    description: `The first number that stands in every list of the line, the least, or of lists of divisors the greatest, among the first ${maxListed} of each, the key. A state meets it by a card of the number chosen among the options, or, on a line with none, where every list has laid the number, for which each has room. With "want" the key goes one step past that number, to how many times it goes into the number whose divisors a list lays, or a list's step into it: an option alone meets it, and on a line with none the answer is told beside the panel.`,
    type: "object",
    properties: {
      from: bound("The least number that may answer, 0 where left out."),
      to: bound(`The greatest number that may answer, ${maxLineCard} where left out.`),
      want: {
        description: `What the goal asks of the counts the number shared gives, at most ${maxLineCard}: one, the count of the list "of"; sum, all of them together, as 5 pieces of 24 from planks of 72 and 48; product, all of them multiplied, as 35 posters of 42 by 30 in a square of 210. Of lists of divisors, or lists that each start at 0 or at their step. The number shared itself where left out.`,
        enum: [...wants],
      },
      of: {
        description: 'The list whose count "want" one asks, by its number from 1.',
        type: "integer",
        minimum: 1,
        maximum: mostLists,
      },
    },
    oneOf: [
      {
        description: "The count of one list, which is named.",
        properties: {
          want: { description: "One.", const: "one" },
          of: { description: "The list." },
        },
        required: ["want", "of"],
      },
      {
        description: "No list named.",
        properties: {
          want: { description: "Not one.", not: { const: "one" } },
          of: { description: "None.", not: {} },
        },
      },
    ],
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    const o = object(value, path, errors, [], ["from", "to", "want", "of"]);
    if (o === undefined) return undefined;
    const of = (name: "from" | "to", otherwise: number) =>
      o[name] === undefined
        ? otherwise
        : integer(o[name], pointer(path, name), errors, 0, maxLineCard);
    const from = of("from", 0);
    const to = of("to", maxLineCard);
    if (from === undefined || to === undefined) return undefined;
    if (line.lists === null) {
      errors.push({ path, message: "a line of lists of numbers, by its member lists" });
      return undefined;
    }
    const number = firstCommon(line.lists, from, to);
    if (number === null) {
      errors.push({ path, message: `a number from ${from} to ${to} that stands in every list` });
      return undefined;
    }
    if (line.lists.some((list) => (indexIn(list, number) ?? 0) >= maxListed)) {
      errors.push({
        path,
        message: `a number among the first ${maxListed} of every list, not ${number}`,
      });
      return undefined;
    }
    if (o.want !== undefined || o.of !== undefined) {
      const counted = wanted(line.lists, number, o, path, errors);
      return counted === undefined ? undefined : { number, ...counted };
    }
    const room = roomOf(line, line.lists);
    if (line.box.length === 0 && line.lists.some((l) => (indexIn(l, number) ?? 0) >= room)) {
      errors.push({
        path,
        message: `room in every list for ${number}, where no option answers`,
      });
      return undefined;
    }
    return { number, answer: number, counts: null };
  },

  meets(line: Line, { number, answer, counts }: CommonOptions, state: State): boolean {
    const chosen = chosenOf(line, state);
    if (line.box.length > 0) {
      return chosen !== null && numberOf(line.things.get(chosen))?.number === answer;
    }
    if (counts !== null) return false;
    const lists = line.lists ?? [];
    return lengthsOf(line, lists, state).every(
      (length, i) => length > (indexIn(lists[i] as (typeof lists)[number], number) ?? length),
    );
  },

  asks: (line: Line, { number, answer, counts }: CommonOptions): Ask<State> => ({
    key: "value",
    value: answer,
    // Every list as far as the number.
    witness: {
      lists: (line.lists ?? []).map((list) =>
        Array.from({ length: (indexIn(list, number) ?? 0) + 1 }, (_, i) => numberIn(list, i)),
      ),
      ...(counts === null ? {} : { counts }),
    },
  }),
};
