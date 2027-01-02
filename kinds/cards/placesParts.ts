// The parts of a scene of digits laid in places, each with its ID: a card where it stands at the
// start, "digit-1", the next of the same digit "digit-1-2"; a pair, "pair-day", and a place of it,
// "day-1"; the button that writes what stands down, "keep"; the list, "list", and what it holds,
// "kept-23.01". A step may hide the list whole, with the button.
import { KEEP_PART, keptPart, LIST_PART, type ModePart, without } from "./modeForms.js";
import { type Pair, type PlacesScene, pairsOf, slotsIn } from "./places.js";

export type PlacesPart = ModePart & {
  readonly of: "digit" | "pair" | "place" | "keep" | "list" | "kept";
};

/** The part of a card, by how many of its digit stand before it. */
export const cardPart = (digit: number, before: number): string =>
  `digit-${digit}${before === 0 ? "" : `-${before + 1}`}`;
/** The parts of the cards in the scene's order. */
export const cardParts = ({ digits }: Pick<PlacesScene, "digits">): readonly string[] =>
  digits.map((d, i) => cardPart(d, digits.slice(0, i).filter((other) => other === d).length));
export const pairPart = (pair: Pair): string => `pair-${pair}`;

/** Every part of a scene of places, in the order the panel reports them, less what a step hides. */
export function placesParts(scene: PlacesScene, hidden: readonly string[]): PlacesPart[] {
  const all: PlacesPart[] = [
    ...cardParts(scene).map((id) => ({ id, of: "digit" }) as const),
    ...pairsOf[scene.of].flatMap((pair): PlacesPart[] => [
      { id: pairPart(pair), of: "pair" },
      ...slotsIn(pair).map((id) => ({ id, of: "place" }) as const),
    ]),
    ...(scene.keeps
      ? [
          { id: KEEP_PART, of: "keep" } as const,
          { id: LIST_PART, of: "list" } as const,
          ...scene.found.map((text) => ({ id: keptPart(text), of: "kept" }) as const),
        ]
      : []),
  ];
  return without(all, hidden, [LIST_PART], ({ of }) =>
    of === "kept" || of === "keep" ? LIST_PART : null,
  );
}
