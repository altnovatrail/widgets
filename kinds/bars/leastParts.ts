// The parts of a scene of the least there can be, each with its ID by the strip's place from 1: a
// strip, "row-2"; the least it can be as the one before it stands, "least-2"; how long it is,
// "length-2", between the buttons "shorter-2" and "longer-2"; how many units are laid in all, "sum";
// how many are still to place, or are too many, "left"; the place of the number the goal asks,
// "asked"; an option, "option-16". They follow the scene alone. A step may hide a number, a button
// and an option.
import type { LeastScene } from "./least.js";
import { lessHidden, optionParts } from "./modeParts.js";
import { ASKED_PART } from "./ratioParts.js";

export type LeastPart =
  | { readonly id: string; readonly of: "row"; readonly row: number }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The parts of a strip by its place from 1. */
export const rowPart = (row: number): string => `row-${row}`;
export const leastPart = (row: number): string => `least-${row}`;
export const lengthPart = (row: number): string => `length-${row}`;
export const shorterPart = (row: number): string => `shorter-${row}`;
export const longerPart = (row: number): string => `longer-${row}`;
export const SUM_PART = "sum";
export const LEFT_PART = "left";

/** Every part of the least there can be, in the order the panel reports them, less what a step hides. */
export function leastParts(scene: LeastScene, hidden: readonly string[]): LeastPart[] {
  const { lengthens } = scene;
  const all: LeastPart[] = [
    ...scene.lines.flatMap((_, i): LeastPart[] => [
      { id: rowPart(i + 1), of: "row", row: i + 1 },
      ...(lengthens
        ? ([
            { id: shorterPart(i + 1), of: "button" },
            { id: lengthPart(i + 1), of: "number" },
            { id: longerPart(i + 1), of: "button" },
            { id: leastPart(i + 1), of: "number" },
          ] as const)
        : []),
    ]),
    { id: SUM_PART, of: "number" },
    ...(lengthens ? [{ id: LEFT_PART, of: "number" } as const] : []),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...optionParts(scene),
  ];
  return lessHidden(all, hidden);
}
