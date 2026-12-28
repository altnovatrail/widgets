// The goal of lists of numbers: the first number that stands in every one of them, within bounds
// where the statement tells some, as fewer than 40 apples, or the next time two boats leave
// together after the time both left at 0; of lists of divisors, which go down, the greatest they share. Its key is the number, read off the lists; a state meets
// it by the number chosen among the options, or, where the scene offers none, once every list has
// laid it.
import { integer, object, pointer } from "../../cores/json.js";
import type { Ask, SceneError } from "../../cores/kind.js";
import { chosenOf } from "./box.js";
import type { Line, State } from "./line.js";
import { firstCommon, indexIn, lengthsOf, numberIn, roomOf } from "./lists.js";
import type { Goal } from "./operation.js";
import { numberOf } from "./pattern.js";
import { maxLineCard } from "./things.js";

/** The most numbers of a list up to the one shared: a key's witness gives them all. */
export const maxListed = 100;

export interface CommonOptions {
  readonly number: number;
}

const bound = (description: string) => ({
  description,
  type: "integer",
  minimum: 0,
  maximum: maxLineCard,
});

export const common: Goal<CommonOptions> = {
  name: "common",
  schema: {
    description: `The first number that stands in every list of the line, the least, or of lists of divisors the greatest, among the first ${maxListed} of each, the key. A state meets it by a card of the number chosen among the options, or, on a line with none, where every list has laid the number, for which each has room.`,
    type: "object",
    properties: {
      from: bound("The least number that may answer, 0 where left out."),
      to: bound(`The greatest number that may answer, ${maxLineCard} where left out.`),
    },
    unevaluatedProperties: false,
  },

  read(value: unknown, line: Line, path: string, errors: SceneError[]) {
    const o = object(value, path, errors, [], ["from", "to"]);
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
    const room = roomOf(line, line.lists);
    if (line.box.length === 0 && line.lists.some((l) => (indexIn(l, number) ?? 0) >= room)) {
      errors.push({
        path,
        message: `room in every list for ${number}, where no option answers`,
      });
      return undefined;
    }
    return { number };
  },

  meets(line: Line, { number }: CommonOptions, state: State): boolean {
    const chosen = chosenOf(line, state);
    if (line.box.length > 0) {
      return chosen !== null && numberOf(line.things.get(chosen))?.number === number;
    }
    const lists = line.lists ?? [];
    return lengthsOf(line, lists, state).every(
      (length, i) => length > (indexIn(lists[i] as (typeof lists)[number], number) ?? length),
    );
  },

  asks: (line: Line, { number }: CommonOptions): Ask<State> => ({
    key: "value",
    value: number,
    // Every list as far as the number.
    witness: {
      lists: (line.lists ?? []).map((list) =>
        Array.from({ length: (indexIn(list, number) ?? 0) + 1 }, (_, i) => numberIn(list, i)),
      ),
    },
  }),
};
