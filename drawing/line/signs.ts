// A row of cards with signs, + and − in turn, worked out with no DOM: each card with its sign before
// it, in one line where a finger's width is left for each, else in two, the first the longer and of
// an even count, so that no two cards that make a pair are parted by the turn; over each line the
// room of the arcs that join two neighbours. The second line starts under the first, its first card
// with its sign, so that the row reads on as a long sum written in a notebook does.
import type { Line } from "../../kinds/line/line.js";
import { maxSigned, takenAway } from "../../kinds/line/pairs.js";
import type { Point } from "../frame.js";
import type { Layout } from "./layout.js";
import { ARC } from "./pairs.js";
import { thingSize } from "./thing.js";

/**
 * A row with signs on a stage: the least slot a line of it keeps its cards in, a card with its sign,
 * and the widest; the share of a slot its sign takes, and the size the sign is written at, a share
 * of the slot; the room under a line, and what the stage keeps at its sides.
 */
export const SIGNS = {
  ...{ least: 46, widest: 62, share: 0.3, size: 0.38 },
  ...{ under: 9, edge: 5, onward: 0.6 },
} as const;

/** Where a row with signs lies. */
export interface SignsLaid {
  readonly slot: number;
  readonly thing: number;
  /** How wide a card takes a touch: its own share of the slot and what the stage keeps at its sides. */
  readonly touch: number;
  readonly spots: readonly Point[];
  /** The lines, each by the indices of its first place and its last. */
  readonly rows: readonly (readonly [number, number])[];
  /** The middle of the sign that the row goes on past its last card, where it does. */
  readonly onward?: Point;
  readonly height: number;
}

/** How many cards the first of two lines takes: half of them or more, and an even count. */
export const firstLine = (places: number): number => 2 * Math.ceil(places / 4);

/** A row with signs laid on a stage of a width. */
export function signsLayout(line: Pick<Line, "places">, width: number, goesOn: boolean): SignsLaid {
  const { least, widest, share, under, edge } = SIGNS;
  const n = line.places;
  const more = goesOn ? SIGNS.onward : 0;
  const room = Math.max(0, width - 2 * edge);
  const one = (n + more) * least <= room;
  const first = one ? n : firstLine(n);
  const longest = Math.max(first + (one ? more : 0), n - first + (one ? 0 : more));
  // Two lines keep the slots of the longest row there is on this stage, so that a row of a lesson's
  // next step, a card or two shorter, does not grow under the finger.
  const slot = Math.min(widest, room / (one ? longest : Math.max(longest, maxSigned / 2)));
  const thing = thingSize(slot * (1 - share));
  const x0 = (width - longest * slot) / 2;
  const each = ARC.first + ARC.top + thing + under;
  const y = (k: number) => k * each + ARC.first + ARC.top + thing / 2;
  const spots = Array.from({ length: n }, (_, i) => {
    const second = i >= first;
    const along = second ? i - first : i;
    return { x: x0 + (along + (1 + share) / 2) * slot, y: y(second ? 1 : 0) };
  });
  const last = spots.at(-1) as Point;
  return {
    slot,
    thing,
    touch: slot * (1 - share) + 2 * edge,
    spots,
    rows: one
      ? [[0, n - 1]]
      : [
          [0, first - 1],
          [first, n - 1],
        ],
    ...(goesOn ? { onward: { x: last.x + (0.5 + SIGNS.onward / 2) * slot, y: last.y } } : {}),
    height: (one ? 1 : 2) * each,
  };
}

/** A card's sign where it is written, half a slot before the middle of its card. */
export function signsLaid(
  line: Line,
  l: Layout,
): readonly { readonly at: Point; readonly text: string; readonly size: number }[] {
  if (!line.signs) return [];
  return l.spots.slice(1).map(({ at, number }) => ({
    at: { x: at.x - l.pitch / 2, y: at.y },
    text: takenAway(line, number) ? "−" : "+",
    size: Math.round(l.pitch * SIGNS.size),
  }));
}
