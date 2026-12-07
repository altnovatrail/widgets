// The parts of a scene of sums, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: each brick, by its row from the bottom and its place
// from the left; Pip's box and each of its cards, a second card of one number by its count. They
// follow the scene alone, never the layout, so a part keeps its ID on an iPad and on a phone.
import type { Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "brick"; readonly row: number; readonly place: number }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "card"; readonly number: number; readonly copy: number };

/** Pip's box's part. */
export const BOX = "box";

/** A card's part: `box-5`, a second card of 5 `box-5-2`. */
export const cardPart = (number: number, copy: number): string =>
  copy === 1 ? `box-${number}` : `box-${number}-${copy}`;

/**
 * Every part of the scene, in its order: the bricks from the bottom row up, each row from the left;
 * then, where it has one, Pip's box and its cards in the order it shows them.
 */
export function parts(scene: Pick<Scene, "bricks" | "box">): Part[] {
  const all: Part[] = scene.bricks.map(({ id, row, place }) => ({ id, of: "brick", row, place }));
  if (scene.box === null) return all;
  all.push({ id: BOX, of: "box" });
  const seen = new Map<number, number>();
  for (const number of scene.box) {
    const copy = (seen.get(number) ?? 0) + 1;
    seen.set(number, copy);
    all.push({ id: cardPart(number, copy), of: "card", number, copy });
  }
  return all;
}
