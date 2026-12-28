// The pairs of a row of number cards, as a child adds a long row up: the first card and the last,
// the second and the one before the last, each pair the same sum. The line says by "pairs" that its
// cards are joined so, which keeps the room of the arcs over the row from the start; the state keeps
// the pairs joined, each by its two places. This module reads both, with the sum of a pair, the
// pairs from the ends inward, and what a count of them supposed gives. A row whose cards stand with
// signs, + and − in turn, "signs", is joined otherwise: two neighbours at a time, from the left, each
// card with its own sign, so that a pair leaves their difference; an odd row's last card is left
// alone in place of the middle one. Nothing here plays a move.
import { divideWithRemainder } from "../../cores/arith.js";
import type { SceneError } from "../../cores/kind.js";
import { type Line, lastPlace, type State } from "./line.js";
import type { Schema } from "./operation.js";
import { type Held, idPattern, type Thing } from "./things.js";

/** The most cards of a row joined in pairs: a phone's sheet gives each a finger's width. */
export const maxPaired = 10;
/** The fewest and the most cards of a row with signs, which a narrow stage lays in two lines. */
export const leastSigned = 4;
export const maxSigned = 12;

/** Two places joined, by their numbers, the first before the second. */
export type Pair = readonly [number, number];

/** The members of a line beside which its cards are joined in no pairs, whatever they hold. */
const besidePairs = [
  ...["posts", "clues", "story", "gears", "lines", "each", "braces", "body", "room", "unit"],
  ...["notebook"],
] as const;
/** The members that take the row's ends away, or the room of its arcs, where they are true. */
const notPaired = ["closed", "vertical", "end_words", "squares"] as const;

/** The number a card in figures shows, or undefined for any other thing. */
export const cardOf = (held: Held, things: ReadonlyMap<string, Thing>): number | undefined => {
  const thing = things.get(held ?? "");
  return thing !== undefined && "card" in thing && !thing.dots ? thing.card : undefined;
};

/**
 * Adds the error of a row whose cards are joined in pairs that is no open row lying flat of at most
 * `maxPaired` cards in figures, each given, or that lays something else over or under them. With
 * `signs` the row is of `leastSigned` to `maxSigned` cards and may go on past its last place, whose
 * end no pair of it takes, but writes no number of a place, which would stand as one more card.
 */
export function pairsTaken(
  o: { readonly [member: string]: unknown },
  line: Pick<Line, "places" | "holds" | "things">,
  signs: boolean,
  path: string,
  errors: SceneError[],
): void {
  const beside =
    besidePairs.some((m) => o[m] !== undefined) ||
    notPaired.some((m) => o[m] === true) ||
    (signs ? o.numbers !== undefined && o.numbers !== "none" : o.goes_on === true);
  const cards = (line.holds ?? []).filter((held) => cardOf(held, line.things) !== undefined);
  const [least, most] = signs ? [leastSigned, maxSigned] : [2, maxPaired];
  const fits = line.places >= least && line.places <= most;
  if (!beside && fits && cards.length === line.places) return;
  errors.push({
    path,
    message: `${signs ? "pairs of a row with signs" : "pairs"} only of an open row lying flat of ${least} to ${most} cards in figures, each given, with none of ${besidePairs.join(", ")}, end_words, squares or ${signs ? "numbers of its places" : "goes_on"}`,
  });
}

/** Whether the cards of a row stand with signs, or undefined with its error added. */
export function readSigns(
  o: { readonly [member: string]: unknown },
  path: string,
  errors: SceneError[],
): boolean | undefined {
  if (o.signs === undefined) return false;
  if (typeof o.signs === "boolean" && (!o.signs || o.pairs === true)) return o.signs;
  errors.push({
    path,
    message: "true or false, and true only of a row whose cards are joined in pairs, by its pairs",
  });
  return undefined;
}

/** The member of the line's schema this module reads. */
export const pairsSchema: Schema = {
  description: `Whether the cards of the row are joined in pairs, as a long row is added up from its ends: the panel keeps the room of the arcs over the row, one within the other, each with its pair's sum. An open row lying flat of 2 to ${maxPaired} cards in figures, with signs to ${maxSigned}, each place given one, with no posts, clues, story, gears, lines, each, braces, body, room, unit, notebook, words under its ends, squares as parts or, but with signs, sign that it goes on. The operations pair, choose and suppose alone are played on it. False where left out.`,
  type: "boolean",
};

/** The member of the line's schema that gives the cards their signs. */
export const signsSchema: Schema = {
  description: `Whether the cards of a row joined in pairs stand with signs, + and − in turn, the first with none, as 21 − 19 + 17 − 15: the panel writes each before its card, two neighbours alone are joined, each card with its own sign, and the arc says what they leave. Of ${leastSigned} to ${maxSigned} cards, with no number of a place written; the row may go on past its last card. A narrow stage lays it in two lines, none of which parts the first card from the second, the third from the fourth and so on. False where left out.`,
  type: "boolean",
};

/** The scenes the reading refuses that the schema can say too. */
export const pairsRules = (): Schema[] => {
  const signed = { description: "With signs.", const: true };
  const unsigned = {
    signs: { description: "No signs.", not: { description: "Signs.", const: true } },
  };
  const beside = [
    ...besidePairs.map((member) => [member, { description: "Given." }] as const),
    ...notPaired.map((member) => [member, { description: "True.", const: true }] as const),
    ["places", { description: "Too many.", minimum: maxSigned + 1 }] as const,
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
  const paired = { description: "Joined in pairs.", const: true };
  return [
    ...beside.map(([member, given]) => ({
      description: "Pairs of an open row of a few cards lying flat, each given.",
      not: { properties: { [member]: given, pairs: paired }, required: [member, "pairs"] },
    })),
    ...(
      [
        ["places", { description: "Too many.", minimum: maxPaired + 1 }],
        ["goes_on", { description: "True.", const: true }],
      ] as const
    ).map(([member, given]) => ({
      description: "Pairs from the ends of a row of a few cards that has them.",
      not: {
        properties: { [member]: given, pairs: paired, ...unsigned },
        required: [member, "pairs"],
      },
    })),
    ...(
      [
        ["places", { description: "Too few.", maximum: leastSigned - 1 }],
        ["numbers", { description: "Written.", not: { description: "None.", const: "none" } }],
      ] as const
    ).map(([member, given]) => ({
      description: "Signs of a row of cards long enough, with no number of a place.",
      not: { properties: { [member]: given, signs: signed }, required: [member, "signs"] },
    })),
    {
      description: "Signs of a row joined in pairs alone.",
      not: {
        properties: {
          signs: signed,
          pairs: { description: "Joined in none.", not: paired },
        },
        required: ["signs"],
      },
    },
  ];
};

/** The number of the card on a place of a row joined in pairs. */
export const cardAt = (line: Line, place: number): number =>
  cardOf(line.holds?.[place - line.first] ?? null, line.things) ?? 0;

/** Whether a card is taken away: of a row with signs every second one, from the second on. */
export const takenAway = (line: Pick<Line, "first" | "signs">, place: number): boolean =>
  line.signs && divideWithRemainder(place - line.first, 2).remainder === 1;

/** The number of the card on a place with its sign, below nothing where it is taken away. */
export const signedAt = (line: Line, place: number): number =>
  takenAway(line, place) ? -cardAt(line, place) : cardAt(line, place);

/** What a pair's two cards come to together, each with its sign. */
export const sumOf = (line: Line, [a, b]: Pair): number => signedAt(line, a) + signedAt(line, b);

/** The pairs from the ends of a row inward, the outermost first; a middle card is in none. */
export const pairsOfEnds = (line: Pick<Line, "first" | "places">): readonly Pair[] =>
  Array.from({ length: Math.floor(line.places / 2) }, (_, i) => [
    line.first + i,
    line.first + line.places - 1 - i,
  ]);

/**
 * The pairs that make a row's sum: from its ends inward, the outermost first, or, of a row with
 * signs, two neighbours at a time from its left end.
 */
export const pairsAsked = (line: Pick<Line, "first" | "places" | "signs">): readonly Pair[] =>
  line.signs
    ? pairsOfEnds(line).map((_, i) => [line.first + 2 * i, line.first + 2 * i + 1])
    : pairsOfEnds(line);

/** The place those pairs leave alone, of a row of an odd count: the middle one, or with signs the last. */
export const loneOf = (line: Pick<Line, "first" | "places" | "signs">): number | null =>
  line.places % 2 === 0
    ? null
    : line.first + (line.signs ? line.places - 1 : (line.places - 1) / 2);

/**
 * Whether two values name the places of a pair of the line, the first before the second, and of a
 * row with signs two neighbours.
 */
function isPair(line: Line, value: unknown): value is Pair {
  if (!Array.isArray(value) || value.length !== 2) return false;
  const [a, b] = value as readonly unknown[];
  return (
    Number.isInteger(a) &&
    Number.isInteger(b) &&
    (a as number) >= line.first &&
    (a as number) < (b as number) &&
    (b as number) <= lastPlace(line) &&
    (!line.signs || (b as number) === (a as number) + 1)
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

/** Whether a state joins every pair that makes the row's sum, and no other. */
export const allPaired = (line: Line, state: State): boolean =>
  JSON.stringify(pairsOf(line, state)) === JSON.stringify(pairsAsked(line));

/**
 * So many pairs supposed, and whether the one card they leave is added alone, or of a row with signs
 * taken away in place of added.
 */
export interface PairsSupposed {
  readonly pairs: number;
  readonly alone: boolean;
  readonly off?: true;
}

/**
 * The pairs a move or a state supposes, or why it names none: from one to a pair for each card but
 * the last of an odd row's, whose middle is then joined with itself, which a row with signs, joined
 * by neighbours, never is; "alone" only where they leave one card, and "off" in its place on a row
 * with signs, whose odd card is an added one.
 */
export function pairsNamed(line: Line, value: unknown): PairsSupposed | "no-pairs" {
  if (typeof value !== "object" || value === null) return "no-pairs";
  const {
    pairs,
    alone = false,
    off = false,
    ...more
  } = value as {
    readonly [member: string]: unknown;
  };
  if (Object.keys(more).length > 0 || typeof alone !== "boolean" || typeof off !== "boolean")
    return "no-pairs";
  if (!Number.isInteger(pairs) || (pairs as number) < 1) return "no-pairs";
  const most = line.signs ? pairsAsked(line).length : Math.ceil(line.places / 2);
  if ((pairs as number) > most) return "no-pairs";
  if ((alone || off) && line.places - 2 * (pairs as number) !== 1) return "no-pairs";
  if (off && (alone || !line.signs)) return "no-pairs";
  return { pairs: pairs as number, alone, ...(off ? { off } : {}) };
}

/** The pairs supposed in a state, or null where it names none the line takes. */
export function supposedPairsOf(line: Line, state: State): PairsSupposed | null {
  const named = line.pairs ? pairsNamed(line, state.supposed) : "no-pairs";
  return typeof named === "string" ? null : named;
}

/** What a count of pairs supposed gives along the row. */
export interface PairsSupposition {
  /** The pairs, from the ends inward, or of a row with signs from the left. */
  readonly joined: readonly Pair[];
  /** The middle card where a pair more joins it with itself, or null. */
  readonly doubled: number | null;
  /** The card the pairs leave where it is added alone, or taken away, or null. */
  readonly alone: number | null;
  /** Whether that card is taken away, though its own sign adds it. */
  readonly off?: true;
  /** The places no pair takes in and none is added alone, in order. */
  readonly left: readonly number[];
}

/**
 * So many of the pairs that make the row's sum joined, the middle card twice in one pair more than
 * the row has.
 */
export function pairsSupposition(line: Line, supposed: PairsSupposed): PairsSupposition {
  const { pairs, off } = supposed;
  const alone = supposed.alone || off === true;
  const joined = pairsAsked(line).slice(0, pairs);
  const lone = loneOf(line);
  const doubled = pairs > joined.length ? lone : null;
  const taken = new Set([...joined.flat(), ...(doubled === null && !alone ? [] : [lone])]);
  const places = Array.from({ length: line.places }, (_, i) => line.first + i);
  return {
    joined,
    doubled,
    alone: alone ? lone : null,
    ...(off ? { off } : {}),
    left: places.filter((place) => !taken.has(place)),
  };
}
