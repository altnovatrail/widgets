// The parts of the pictures that take the whole panel, by the names a handle, a mark and a lesson's
// step give them. Of a row through zero: each number, "minus-3", "0", "3", of a long row those its
// picture draws; "sum"; the buttons "more", "less" and "pairs". Of steps on two lines: the lines
// "across" and "up", each step, "step-4", the "way" on the squares; the buttons "more" and "less",
// or, where the steps are sorted, "lay-across", "lay-up" and "take". Of a strip cut in a stack:
// "strip" and "counts"; the button "cut" or "ask", or, where the learner says the place, "cut-1" and
// on. Of cards with a rule for neighbours: each card, "card-8", each line that may join two,
// "line-1-3"; the button "all"; where the row is laid, its places, "place-1" and on. They are every
// part a state may lay, so a number the row is not led on to yet is among them. No lesson's step
// hides one of them.
import { type AloneName, aloneNames } from "./alone.js";
import { AXES, type AxesOptions } from "./axes.js";
import { BESIDE, type BesideOptions, type Pair, pairsOf } from "./beside.js";
import type { Scene } from "./kind.js";
import type { Part } from "./parts.js";
import { mostPlaced, STACK, type StackOptions } from "./stack.js";
import { isLong, numbersOf, partners, ZERO, type ZeroOptions } from "./zero.js";

const pictures = (...ids: readonly string[]): readonly Part[] =>
  ids.map((id) => ({ id, of: "picture" }));
const buttons = (...ids: readonly string[]): readonly Part[] =>
  ids.map((id) => ({ id, of: "button" }));
const upTo = (count: number): readonly number[] => Array.from({ length: count }, (_, i) => i + 1);

/** The part of a number of a row through zero. */
export const numberPart = (n: number): string => (n < 0 ? `minus-${-n}` : String(n));
/** The part of a step, by its number from 1. */
export const stepPart = (step: number): string => `step-${step}`;
/** The button that cuts the stack after so many squares. */
export const cutPart = (at: number): string => `cut-${at}`;
/** The part of a number card, and of the line between two. */
export const cardPart = (card: number): string => `card-${card}`;
export const joinPart = ([a, b]: Pair): string => `line-${a}-${b}`;
/** The part of a place of the row laid of cards, from 1. */
export const slotPart = (place: number): string => `place-${place}`;

/**
 * The numbers the picture draws of a row of so many places, in runs: one run of a short row; of a
 * long one its first two, those about zero, and the partners of the first two with what is past them.
 */
export function runsOf(options: ZeroOptions, places: number): readonly (readonly number[])[] {
  const all = numbersOf(options, places);
  if (!isLong(options)) return [all];
  const nearest = partners(options)[0] as number;
  const second = -options.first - options.by;
  return [
    all.slice(0, 2),
    all.filter((n) => n >= -nearest && n <= nearest),
    all.filter((n) => n >= second),
  ];
}

/** How many places the learner's buttons may cut a stack at, one button for each. */
export const placesToCut = ({ length, place }: StackOptions): number =>
  place ? Math.floor(Math.min(length, mostPlaced) / 2) : 0;

const table: Readonly<Record<AloneName, (options: unknown) => readonly Part[]>> = {
  [ZERO]: (given) => {
    const options = given as ZeroOptions;
    return [
      ...pictures(...runsOf(options, options.room).flat().map(numberPart), "sum"),
      ...buttons(...(options.room > options.places ? ["less", "more"] : [])),
      ...buttons(...(isLong(options) ? ["pairs"] : [])),
    ];
  },
  [AXES]: (given) => {
    const { sort, steps, walked } = given as AxesOptions;
    const all = upTo(steps.length).map(stepPart);
    return sort
      ? [...pictures("across", "up", ...all), ...buttons("lay-across", "lay-up", "take")]
      : [
          ...pictures("across", "up", ...all, "way"),
          ...buttons(...(walked < steps.length ? ["less", "more"] : [])),
        ];
  },
  [STACK]: (given) => {
    const options = given as StackOptions;
    const places = upTo(placesToCut(options)).map(cutPart);
    const one = options.ask ? "ask" : "cut";
    return [...pictures("strip", "counts"), ...buttons(...(options.place ? places : [one]))];
  },
  [BESIDE]: (given) => {
    const options = given as BesideOptions;
    const lines = options.play === "link" || options.drawn ? pairsOf(options).map(joinPart) : [];
    return [
      ...pictures(...options.cards.map(cardPart), ...lines),
      ...(options.play === "lay"
        ? pictures(...upTo(options.cards.length).map(slotPart))
        : buttons(...(options.all ? ["all"] : []))),
    ];
  },
};

/** The operation of a scene with a picture of its own and its parameters, or undefined where it has none. */
export function aloneOf({ operations }: Scene): { name: AloneName; options: unknown } | undefined {
  for (const { op, options } of operations) {
    const name = aloneNames.find((one) => one === op.name);
    if (name !== undefined) return { name, options };
  }
  return undefined;
}

/** The parts of a scene with a picture of its own, or undefined where it has none. */
export function aloneParts(scene: Scene): readonly Part[] | undefined {
  const alone = aloneOf(scene);
  return alone === undefined ? undefined : table[alone.name](alone.options);
}
