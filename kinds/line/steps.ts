// The steps of a row of number cards, as a child finds the rule of a row that grows by more each
// time: how much each card is more than the one before it, written between the two, so that the
// steps make a row of their own. The line says by "steps" that they are written, which keeps their
// room over the row from the start, and how many of them the scene gives; the state keeps how many
// are written, from the left. Only a step between two cards the scene gives is written: one the
// rule alone tells is the learner's to find. This module reads both, with the numbers of a row a
// number is held against. Nothing here plays a move.
import { integer, object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Line, State } from "./line.js";
import type { Schema } from "./operation.js";
import { cardAt, cardOf } from "./pairs.js";
import type { Pattern } from "./pattern.js";

/** The most places of a row whose steps are written: a phone's sheet gives each a finger's width. */
export const maxStepped = 11;

/** The steps of a row, by how many of them the scene gives. */
export interface Steps {
  readonly given: number;
}

/** The members of a line beside which no steps are written, whatever they hold. */
const besideSteps = [
  ...["posts", "clues", "story", "gears", "lines", "each", "braces", "body", "room", "unit"],
  ...["notebook"],
] as const;
/** The members that take the row's ends away, or the room over it, where they are true. */
const notStepped = ["closed", "vertical", "end_words", "squares", "pairs"] as const;

/** The gaps of a row whose two cards the scene gives, each by its first place, in order. */
export const stepGaps = (line: Pick<Line, "first" | "holds" | "things">): readonly number[] => {
  const cards = (line.holds ?? []).map((held) => cardOf(held, line.things));
  return cards.flatMap((card, i) =>
    card !== undefined && cards[i + 1] !== undefined ? [line.first + i] : [],
  );
};

/** How much the card after a place is more than the card on it, below nothing where it is less. */
export const stepAfter = (line: Line, place: number): number =>
  cardAt(line, place + 1) - cardAt(line, place);

/** The steps of a line, or undefined with their errors added: `o` is the line's object. */
export function readSteps(
  o: { readonly [member: string]: unknown },
  line: Pick<Line, "places" | "first" | "holds" | "things">,
  path: string,
  errors: SceneError[],
): Steps | undefined {
  const read = object(o.steps, path, errors, [], ["given"]);
  const beside =
    besideSteps.some((m) => o[m] !== undefined) || notStepped.some((m) => o[m] === true);
  const gaps = stepGaps(line);
  const others = (line.holds ?? []).some(
    (held) => line.things.has(held ?? "") && cardOf(held, line.things) === undefined,
  );
  if (beside || others || gaps.length === 0 || line.places > maxStepped) {
    errors.push({
      path,
      message: `steps only of an open row lying flat of 2 to ${maxStepped} places whose things are cards in figures, two neighbours given at least, with none of ${besideSteps.join(", ")}, end_words, squares or pairs`,
    });
    return undefined;
  }
  if (read === undefined) return undefined;
  const given =
    read.given === undefined
      ? 0
      : integer(read.given, pointer(path, "given"), errors, 0, gaps.length);
  return given === undefined ? undefined : { given };
}

/** The member of the line's schema this module reads. */
export const stepsSchema: Schema = {
  description: `Whether the steps of the row are written between its cards, how much each is more than the one before it or less: a second row over the first, whose room the panel keeps from the start. An open row lying flat of 2 to ${maxStepped} places whose things are cards in figures, two neighbours given at least, with no posts, clues, story, gears, lines, each, braces, body, room, unit, notebook, words under its ends, squares as parts or pairs. The operations step, choose and suppose alone are played on it. A step stands on the gap's own part, "3-4".`,
  type: "object",
  properties: {
    given: {
      description:
        "How many of the steps the scene writes from the start, from the left, none where left out: no more than its gaps between two cards given.",
      type: "integer",
      minimum: 0,
      maximum: maxStepped - 1,
    },
  },
  unevaluatedProperties: false,
};

/** The scenes the reading refuses that the schema can say too. */
export const stepsRules = (): Schema[] =>
  [
    ...besideSteps.map((member) => [member, { description: "Given." }] as const),
    ...notStepped.map((member) => [member, { description: "True.", const: true }] as const),
    ["places", { description: "Too many.", minimum: maxStepped + 1 }] as const,
  ].map(([member, given]) => ({
    description: "Steps of an open row of a few cards lying flat.",
    not: {
      properties: { [member]: given, steps: { description: "Steps." } },
      required: [member, "steps"],
    },
  }));

/**
 * How many steps a state has written: those the scene gives where the state holds no count the row
 * can have, as one reported from outside the kind may not.
 */
export function stepsWritten(line: Line, state: State): number {
  const given = line.steps?.given ?? 0;
  const kept = state.steps;
  return Number.isInteger(kept) &&
    (kept as number) >= given &&
    (kept as number) <= stepGaps(line).length
    ? (kept as number)
    : given;
}

/** Whether a state has every step between two cards given written. */
export const allWritten = (line: Line, state: State): boolean =>
  stepsWritten(line, state) === stepGaps(line).length;

/** What a number held against a row gives along it: the row gone on by its rule as far as it. */
export interface RowTried {
  readonly number: number;
  /** The place it stands on, or null where the rule steps over it. */
  readonly at: number | null;
  /** The first of the two places it falls between, or null where it stands on one. */
  readonly out: number | null;
  /** Each place as far as it, or as far as the next past it, that the scene gives no card, with the rule's number. */
  readonly laid: readonly { readonly place: number; readonly number: number }[];
}

/**
 * A number held against a row by its rule, or null where the row drawn does not come to it: it lies
 * before the first card or past the last place, or the row keeps no step.
 */
export function rowTried(line: Line, pattern: Pattern | string, number: number): RowTried | null {
  if (typeof pattern === "string" || !("form" in pattern.rule)) return null;
  const row = pattern.row as readonly number[];
  const [first, last] = [row[0] as number, row.at(-1) as number];
  const falls = last < first;
  const reached = row.findIndex((one) => (falls ? one <= number : one >= number));
  if (reached < 0 || (reached === 0 && first !== number)) return null;
  const stands = row[reached] === number;
  const laid = row.slice(0, reached + 1).flatMap((one, i) => {
    const place = line.first + i;
    return cardOf(line.holds?.[i] ?? null, line.things) === undefined
      ? [{ place, number: one }]
      : [];
  });
  return {
    number,
    at: stands ? line.first + reached : null,
    out: stands ? null : line.first + reached - 1,
    laid,
  };
}
