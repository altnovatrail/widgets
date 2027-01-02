// The parts of a scene of a point moved, each with its ID: the short strip, "one"; the long one,
// "ten", and a piece of it from the left, "ten-3", two of them where the point moved two places; the
// number told, "told"; how many shares are painted, "marked"; the place of the number the goal asks,
// "asked"; a number to write, "number-34"; an option, "option-34". They follow the scene alone. A
// step may hide every number but those on the strips, and an option.
import { lessHidden, optionParts } from "./modeParts.js";
import { ASKED_PART } from "./ratioParts.js";
import { numberPart } from "./stripsParts.js";
import type { TenfoldScene } from "./tenfold.js";

export type TenfoldPart =
  | { readonly id: string; readonly of: "strip" }
  | { readonly id: string; readonly of: "share"; readonly n: number }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

export const ONE_PART = "one";
export const TEN_PART = "ten";
export const TOLD_PART = "told";
export const MARKED_PART = "marked";
/** The part of a piece of the long strip by its place from 1. */
export const tenthPart = (n: number): string => `${TEN_PART}-${n}`;

/** Every part of a point moved, in the order the panel reports them, less what a step hides. */
export function tenfoldParts(scene: TenfoldScene, hidden: readonly string[]): TenfoldPart[] {
  const all: TenfoldPart[] = [
    { id: ONE_PART, of: "strip" },
    { id: TEN_PART, of: "strip" },
    ...scene.bites.map((_, i): TenfoldPart => ({ id: tenthPart(i + 1), of: "share", n: i + 1 })),
    { id: TOLD_PART, of: "number" },
    ...(scene.marks ? [{ id: MARKED_PART, of: "number" } as const] : []),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...(scene.numbers ?? []).map((n): TenfoldPart => ({ id: numberPart(n), of: "button" })),
    ...optionParts(scene),
  ];
  return lessHidden(all, hidden);
}
