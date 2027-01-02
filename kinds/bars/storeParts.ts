// The parts of a scene of a store that is refilled, each with its ID: a story told by its place,
// "story-1", with its strip; how many pieces it takes, "taken-1"; what is left of its strip for the
// store, "store-1"; the last story, "last", with its takers and what they take; the pieces that come
// in a day, "growth", between the buttons "growth-less" and "growth-more"; the takers set apart,
// "apart", between "apart-less" and "apart-more"; the place of the number the goal asks, "asked"; an
// option, "option-3". They follow the scene alone. A step may hide a number, a button and an option.
import { lessHidden, optionParts } from "./modeParts.js";
import { ASKED_PART } from "./ratioParts.js";
import type { StoreScene } from "./store.js";

export type StorePart =
  | { readonly id: string; readonly of: "story"; readonly story: number | null }
  | { readonly id: string; readonly of: "number" }
  | { readonly id: string; readonly of: "button" }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The parts of a story told by its place from 1. */
export const storyPart = (n: number): string => `story-${n}`;
export const takenPart = (n: number): string => `taken-${n}`;
export const storePart = (n: number): string => `store-${n}`;
export const LAST_PART = "last";
/** A count's part between its two buttons: one less, the count, one more. */
export const GROWTH_PARTS = ["growth-less", "growth", "growth-more"] as const;
export const APART_PARTS = ["apart-less", "apart", "apart-more"] as const;

const counter = ([less, count, more]: readonly [string, string, string]): StorePart[] => [
  { id: less, of: "button" },
  { id: count, of: "number" },
  { id: more, of: "button" },
];

/** Every part of a store that is refilled, in the order the panel reports them, less what a step hides. */
export function storeParts(scene: StoreScene, hidden: readonly string[]): StorePart[] {
  const all: StorePart[] = [
    ...scene.stories.flatMap((_, i): StorePart[] => [
      { id: storyPart(i + 1), of: "story", story: i + 1 },
      { id: takenPart(i + 1), of: "number" },
      { id: storePart(i + 1), of: "number" },
    ]),
    ...(scene.who === null ? [] : [{ id: LAST_PART, of: "story", story: null } as const]),
    ...(scene.grows ? counter(GROWTH_PARTS) : []),
    ...(scene.sets ? counter(APART_PARTS) : []),
    ...(scene.goal === null ? [] : [{ id: ASKED_PART, of: "number" } as const]),
    ...optionParts(scene),
  ];
  return lessHidden(all, hidden);
}
