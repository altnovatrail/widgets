// The parts of a scene of a beam at the mean: the two groups and how many are in each, the beam, its
// pivot with the mean of all, the distance and the turning of each side where the scene lays them, how
// many are in all, the buttons that move the groups or the pivot, and the numbers a distance is
// written from. A lesson's step may hide how many are in a group, which the panel then writes as "?"
// and the beam stands level; a distance; what a side turns the beam by; a button; and a number.
import { type End, ends, type Lever } from "./lever.js";
import { stepsOf } from "./leverKind.js";

export type LeverPart =
  | {
      readonly id: string;
      readonly of: "group" | "size" | "distance" | "turning";
      readonly end: End;
    }
  | { readonly id: string; readonly of: "beam" | "pivot" | "total" }
  | { readonly id: string; readonly of: "step"; readonly to: End; readonly by: number }
  | { readonly id: string; readonly of: "number"; readonly number: number };

export const BEAM = "beam";
export const PIVOT = "pivot";
export const TOTAL = "total";
export const groupPart = (end: End): string => `group-${end}`;
/** How many are in a group. */
export const sizePart = (end: End): string => `size-${end}`;
export const distancePart = (end: End): string => `distance-${end}`;
/** What a side turns the beam by: how many times how far. */
export const turningPart = (end: End): string => `turning-${end}`;
/** The button that moves so many, or the pivot by so many, to a side. */
export const stepPart = (to: End, by: number): string => `to-${to}-${by}`;
const numberPart = (n: number): string => `number-${n}`;

/** Whether the panel lays the distances, told or written. */
export const laysDistances = ({ tells, plays }: Pick<Lever, "tells" | "plays">): boolean =>
  tells || plays.has("distance");

/**
 * The buttons of a beam from the left: the longest step to the left first. Where one group alone
 * grows they shrink it on the left and let it grow on the right, whichever end it is at.
 */
export function stepParts(l: Lever): readonly (LeverPart & { readonly of: "step" })[] {
  if (!l.plays.has("shift") && !l.plays.has("place")) return [];
  const steps = stepsOf(l);
  const button = (to: End, by: number) => ({ id: stepPart(to, by), of: "step", to, by }) as const;
  return [
    ...[...steps].reverse().map((n) => button("left", n)),
    ...steps.map((n) => button("right", n)),
  ];
}

/** Every part but those the step hides; any other ID hides nothing. */
export function leverParts(l: Lever, hidden: readonly string[]): LeverPart[] {
  const lays = laysDistances(l);
  const of = (kind: "group" | "size" | "distance" | "turning", id: (end: End) => string) =>
    ends.map((end): LeverPart => ({ id: id(end), of: kind, end }));
  const all: LeverPart[] = [
    ...of("group", groupPart),
    ...of("size", sizePart),
    { id: BEAM, of: "beam" },
    { id: PIVOT, of: "pivot" },
    ...(lays ? of("distance", distancePart) : []),
    ...(lays ? of("turning", turningPart) : []),
    ...(l.total === null ? [] : [{ id: TOTAL, of: "total" } as const]),
    ...stepParts(l),
    ...l.numbers.map((number): LeverPart => ({ id: numberPart(number), of: "number", number })),
  ];
  const kept = new Set(["group", "beam", "pivot", "total"]);
  return all.filter((part) => kept.has(part.of) || !hidden.includes(part.id));
}
