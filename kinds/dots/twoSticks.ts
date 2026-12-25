// Two sticks of a sum moved at once, each to a place of any symbol, that make it true: which sums
// they make, and which two sticks make each. Nothing is searched stick by stick: a symbol reads as
// ten digits or as a plus or a minus and no other way, so the sums two sticks make are the choices
// of a reading for each symbol by which two of the text's sticks in all leave their places and two
// places in all take one.
import {
  type Digits,
  given,
  type Layout,
  placePart,
  readingsOf,
  sumHolds,
  textAt,
} from "./digits.js";
import { type Moved, supposedSticks } from "./suppose.js";

/** The sticks the goal moves. */
export const twoMoved = 2;

/** A true sum two sticks moved make: its text, where its sticks lie, and the two sticks. */
export interface Mended {
  readonly text: string;
  readonly layout: Layout;
  readonly moves: readonly Moved[];
}

/** The places a layout holds and another does not, by their parts, from the left. */
function gone(digits: Digits, from: Layout, to: Layout): string[] {
  return digits.symbols.flatMap((symbol, i) =>
    symbol.places
      .filter(
        (place) =>
          (from[i] as readonly string[]).includes(place) &&
          !(to[i] as readonly string[]).includes(place),
      )
      .map((place) => placePart(symbol, place)),
  );
}

const symbolOf = (part: string | undefined): string | undefined => part?.split(":")[0];

/**
 * The sticks that lie elsewhere in one layout than in another, each by the place it left and the
 * place it took, for a pair of them: a stick that stays in its own symbol is paired so first, as a
 * child sees the digit itself change. Undefined where they are not two and two, or no order of the
 * two is one the rules of a move allow.
 */
export function pairOf(digits: Digits, from: Layout, to: Layout): readonly Moved[] | undefined {
  const [left, taken] = [gone(digits, from, to), gone(digits, to, from)];
  if (left.length !== twoMoved || taken.length !== twoMoved) return undefined;
  const [a, b] = left as [string, string];
  const [c, d] = taken as [string, string];
  const pairs = [
    [
      { from: a, to: c },
      { from: b, to: d },
    ],
    [
      { from: a, to: d },
      { from: b, to: c },
    ],
  ];
  const own = (pair: readonly Moved[]) =>
    pair.filter((move) => symbolOf(move.from) === symbolOf(move.to)).length;
  return pairs
    .sort((p, q) => own(q) - own(p))
    .flatMap((pair) => [pair, [...pair].reverse()])
    .find((pair) => typeof supposedSticks(digits, pair) !== "string");
}

/** Every true sum two sticks of the text as given make, the first symbol's readings first. */
export function twoMoves(digits: Digits): Mended[] {
  const start = given(digits);
  const made: Mended[] = [];
  const read = (layout: Layout, out: number, into: number): void => {
    const symbol = digits.symbols[layout.length];
    if (symbol === undefined) {
      const text = textAt(digits, layout);
      if (out !== twoMoved || into !== twoMoved || text === null || !sumHolds(text)) return;
      const moves = pairOf(digits, start, layout);
      if (moves !== undefined) made.push({ text, layout, moves });
      return;
    }
    const lying = start[layout.length] as readonly string[];
    for (const held of readingsOf(symbol)) {
      const left = out + lying.filter((place) => !held.includes(place)).length;
      const taken = into + held.filter((place) => !lying.includes(place)).length;
      if (left <= twoMoved && taken <= twoMoved) read([...layout, held], left, taken);
    }
  };
  read([], 0, 0);
  return made;
}
