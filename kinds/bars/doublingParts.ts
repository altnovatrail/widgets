// The parts of a scene of pieces that double, each with its ID: the helper in front, "helper", or its
// empty place; a piece by its place from the first, "piece-3", the last closed into it once some are,
// so that the pieces before it and the helper are then parts the panel lays none of; the button that
// closes the two that meet before a piece, "close-1"; the place of the number the goal asks, "asked";
// a helper to pick, "help-5"; an option, "option-315". They follow the scene alone. A step may hide
// the number asked, a button and an option.
import type { DoublingScene } from "./doubling.js";
import { lessHidden, optionParts } from "./modeParts.js";
import { ASKED_PART } from "./ratioParts.js";

export type DoublingPart =
  | { readonly id: string; readonly of: "helper" }
  | { readonly id: string; readonly of: "piece"; readonly n: number }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

export const HELPER_PART = "helper";
/** The part of a piece by its place from 1, of the button before it, and of a helper to pick. */
export const doublePart = (n: number): string => `piece-${n}`;
export const closePart = (n: number): string => `close-${n}`;
export const helpPart = (n: number): string => `help-${n}`;

/** Every part of pieces that double, in the order the panel reports them, less what a step hides. */
export function doublingParts(scene: DoublingScene, hidden: readonly string[]): DoublingPart[] {
  const places = scene.doubles.map((_, i) => i + 1);
  const all: DoublingPart[] = [
    ...(scene.helpers === null && !scene.suppose
      ? []
      : [{ id: HELPER_PART, of: "helper" } as const]),
    ...places.map((n): DoublingPart => ({ id: doublePart(n), of: "piece", n })),
    ...(scene.closes ? places.map((n): DoublingPart => ({ id: closePart(n), of: "button" })) : []),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...(scene.helpers ?? []).map((n): DoublingPart => ({ id: helpPart(n), of: "button" })),
    ...optionParts(scene),
  ];
  return lessHidden(all, hidden);
}
