// The parts of a picture of half circles, a scene of dots: of a figure on squared paper, the
// figure, its bulges and its hollows; of a line, the line, its half circles and its dividing
// points, those above first, each side's sum, and the two buttons that move the point chosen by
// one.
import { bulgePart, hollowPart, SHAPE_PART } from "./arcs.js";
import { allArcs, dotPart, halvesSides, LINE_PART, sidesOf, sumPart } from "./halves.js";
import type { Rounds } from "./rounds.js";

/** The buttons that move the dividing point chosen to the left and to the right. */
export const LEFT_BUTTON = "button-left";
export const RIGHT_BUTTON = "button-right";

export type RoundPart = {
  readonly id: string;
  readonly of: "figure" | "arc" | "stretch" | "point" | "sum" | "button";
};

export function roundParts(rounds: Rounds, shifts: boolean): RoundPart[] {
  if (rounds.of === "arcs") {
    return [
      { id: SHAPE_PART, of: "figure" },
      ...rounds.bulges.map((_, i): RoundPart => ({ id: bulgePart(i + 1), of: "arc" })),
      ...rounds.hollows.map((_, i): RoundPart => ({ id: hollowPart(i + 1), of: "arc" })),
    ];
  }
  const { dots, sum } = rounds;
  return [
    { id: LINE_PART, of: "stretch" },
    ...allArcs(rounds, dots).map(({ part }): RoundPart => ({ id: part, of: "arc" })),
    ...halvesSides.flatMap((side) =>
      (dots[side] ?? []).map((_, i): RoundPart => ({ id: dotPart(side, i + 1), of: "point" })),
    ),
    ...(sum ? sidesOf(dots) : []).map((side): RoundPart => ({ id: sumPart(side), of: "sum" })),
    ...(shifts ? [LEFT_BUTTON, RIGHT_BUTTON] : []).map((id): RoundPart => ({ id, of: "button" })),
  ];
}
