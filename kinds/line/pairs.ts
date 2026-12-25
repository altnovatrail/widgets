// The pairs of a row of number cards, as a child adds a long row up: the first card and the last,
// the second and the one before the last, each pair the same sum. The line says by "pairs" that its
// cards are joined so, which keeps the room of the arcs over the row from the start; the state keeps
// the pairs joined, each by its two places. This module reads both, with the sum of a pair, the
// pairs from the ends inward, and what a count of them supposed gives. Nothing here plays a move.
import type { SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, type State } from "./line.js";
import type { Schema } from "./operation.js";
import { type Held, idPattern, type Thing } from "./things.js";

/** The most cards of a row joined in pairs: a phone's sheet gives each a finger's width. */
export const maxPaired = 10;

/** Two places joined, by their numbers, the first before the second. */
export type Pair = readonly [number, number];

/** The members of a line beside which its cards are joined in no pairs, whatever they hold. */
const besidePairs = [
  ...["posts", "clues", "story", "gears", "lines", "each", "braces", "body", "room", "unit"],
  ...["notebook"],
] as const;
/** The members that take the row's ends away, or the room of its arcs, where they are true. */
const notPaired = ["closed", "vertical", "end_words", "squares", "goes_on"] as const;

/** The number a card in figures shows, or undefined for any other thing. */
const cardOf = (held: Held, things: ReadonlyMap<string, Thing>): number | undefined => {
  const thing = things.get(held ?? "");
  return thing !== undefined && "card" in thing && !thing.dots ? thing.card : undefined;
};

/**
 * Adds the error of a row whose cards are joined in pairs that is no open row lying flat of at most
 * `maxPaired` cards in figures, each given, or that lays something else over or under them.
 */
export function pairsTaken(
  o: { readonly [member: string]: unknown },
  line: Pick<Line, "places" | "holds" | "things">,
  path: string,
  errors: SceneError[],
): void {
  const beside =
    besidePairs.some((m) => o[m] !== undefined) || notPaired.some((m) => o[m] === true);
  const cards = (line.holds ?? []).filter((held) => cardOf(held, line.things) !== undefined);
  if (!beside && line.places <= maxPaired && cards.length === line.places) return;
  errors.push({
    path,
    message: `pairs only of an open row lying flat of 2 to ${maxPaired} cards in figures, each given, with none of ${besidePairs.join(", ")}, end_words, squares or goes_on`,
  });
}

/** The member of the line's schema this module reads. */
export const pairsSchema: Schema = {
  description: `Whether the cards of the row are joined in pairs, as a long row is added up from its ends: the panel keeps the room of the arcs over the row, one within the other, each with its pair's sum. An open row lying flat of 2 to ${maxPaired} cards in figures, each place given one, with no posts, clues, story, gears, lines, each, braces, body, room, unit, notebook, words under its ends, squares as parts or sign that it goes on. The operations pair, choose and suppose alone are played on it. False where left out.`,
  type: "boolean",
};

/** The scenes the reading refuses that the schema can say too. */
export const pairsRules = (): Schema[] => {
  const beside = [
    ...besidePairs.map((member) => [member, { description: "Given." }] as const),
    ...notPaired.map((member) => [member, { description: "True.", const: true }] as const),
    ["places", { description: "Too many.", minimum: maxPaired + 1 }] as const,
    [
      "holds",
      {
        description: "A place left to fill.",
        not: {
          description: "Things alone.",
          items: { description: "A thing.", type: "string", pattern: idPattern.source },
        },
      },
    ] as const,
  ];
  return beside.map(([member, given]) => ({
    description: "Pairs of an open row of a few cards lying flat, each given.",
    not: {
      properties: { [member]: given, pairs: { description: "Joined in pairs.", const: true } },
      required: [member, "pairs"],
    },
  }));
};

/** The number of the card on a place of a row joined in pairs. */
export const cardAt = (line: Line, place: number): number =>
  cardOf(line.holds?.[place - line.first] ?? null, line.things) ?? 0;

/** What a pair's two cards come to together. */
export const sumOf = (line: Line, [a, b]: Pair): number => cardAt(line, a) + cardAt(line, b);

/** The pairs from the ends of a row inward, the outermost first; a middle card is in none. */
export const pairsOfEnds = (line: Pick<Line, "first" | "places">): readonly Pair[] =>
  Array.from({ length: Math.floor(line.places / 2) }, (_, i) => [
    line.first + i,
    line.first + line.places - 1 - i,
  ]);

/** The middle place of a row of an odd count, which the pairs from its ends leave alone, or null. */
export const middleOf = (line: Pick<Line, "first" | "places">): number | null =>
  line.places % 2 === 0 ? null : line.first + (line.places - 1) / 2;

/** Whether two values name the places of a pair of the line, the first before the second. */
function isPair(line: Line, value: unknown): value is Pair {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [a, b] = value as readonly unknown[];
  return (
    Number.isInteger(a) &&
    Number.isInteger(b) &&
    (a as number) >= line.first &&
    (a as number) < (b as number) &&
    (b as number) <= lastPlace(line)
  );
}

/**
 * The pairs joined in a state, by their first places. A state reported from outside the kind may
 * hold anything under "pairs": what names no pair of the line, and a pair of a place joined
 * already, count as none.
 */
export function pairsOf(line: Line, state: State): readonly Pair[] {
  if (!line.pairs || !Array.isArray(state.pairs)) return [];
  const taken = new Set<number>();
  const pairs: Pair[] = [];
  for (const pair of state.pairs as readonly unknown[]) {
    if (!isPair(line, pair) || pair.some((place) => taken.has(place))) continue;
    for (const place of pair) taken.add(place);
    pairs.push(pair);
  }
  return pairs.sort(([a], [b]) => a - b);
}

/** Whether a state joins every pair from the ends inward, and no other. */
export const allPaired = (line: Line, state: State): boolean =>
  JSON.stringify(pairsOf(line, state)) === JSON.stringify(pairsOfEnds(line));

/** So many pairs supposed, and whether the one card they leave is added alone. */
export interface PairsSupposed {
  readonly pairs: number;
  readonly alone: boolean;
}

/**
 * The pairs a move or a state supposes, or why it names none: from one to a pair for each card but
 * the last of an odd row's, whose middle is then joined with itself; "alone" only where they leave
 * one card.
 */
export function pairsNamed(line: Line, value: unknown): PairsSupposed | "no-pairs" {
  if (typeof value !== "object" || value === null) return "no-pairs";
  const { pairs, alone = false, ...more } = value as { readonly [member: string]: unknown };
  if (Object.keys(more).length > 0 || typeof alone !== "boolean") return "no-pairs";
  if (!Number.isInteger(pairs) || (pairs as number) < 1) return "no-pairs";
  if ((pairs as number) > Math.ceil(line.places / 2)) return "no-pairs";
  if (alone && line.places - 2 * (pairs as number) !== 1) return "no-pairs";
  return { pairs: pairs as number, alone };
}

/** The pairs supposed in a state, or null where it names none the line takes. */
export function supposedPairsOf(line: Line, state: State): PairsSupposed | null {
  const named = line.pairs ? pairsNamed(line, state.supposed) : "no-pairs";
  return typeof named === "string" ? null : named;
}

/** What a count of pairs supposed gives along the row. */
export interface PairsSupposition {
  /** The pairs, from the ends inward. */
  readonly joined: readonly Pair[];
  /** The middle card where a pair more joins it with itself, or null. */
  readonly doubled: number | null;
  /** The middle card where it is added alone, or null. */
  readonly alone: number | null;
  /** The places no pair takes in and none is added alone, in order. */
  readonly left: readonly number[];
}

/** So many pairs joined from the ends inward, the middle card twice in one pair more than the row has. */
export function pairsSupposition(line: Line, { pairs, alone }: PairsSupposed): PairsSupposition {
  const joined = pairsOfEnds(line).slice(0, pairs);
  const middle = middleOf(line);
  const doubled = pairs > joined.length ? middle : null;
  const taken = new Set([...joined.flat(), ...(doubled === null && !alone ? [] : [middle])]);
  const places = Array.from({ length: line.places }, (_, i) => line.first + i);
  return {
    joined,
    doubled,
    alone: alone ? middle : null,
    left: places.filter((place) => !taken.has(place)),
  };
}
