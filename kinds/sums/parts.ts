// The parts of a scene of sums, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: each brick, by its row from the bottom and its place
// from the left; or each circle of a magic figure, by its place, each line, the band along its
// circles, and each line's tag, where the scene gives each line its sum; Pip's box and each of its
// cards, a second card of one number by its count. They follow the scene alone, never the layout,
// so a part keeps its ID on an iPad and on a phone.
import type { Scene } from "./scene.js";
import type { Place } from "./wall.js";

export type Part =
  | { readonly id: string; readonly of: "brick"; readonly row: number; readonly place: number }
  | { readonly id: string; readonly of: "slot"; readonly slot: number }
  | {
      readonly id: string;
      readonly of: "line";
      readonly line: string;
      readonly slots: readonly string[];
    }
  | { readonly id: string; readonly of: "tag"; readonly line: string }
  | { readonly id: string; readonly of: "box" }
  | { readonly id: string; readonly of: "card"; readonly number: number; readonly copy: number };

/** Pip's box's part. */
export const BOX = "box";

/** A card's part: `box-5`, a second card of 5 `box-5-2`. */
export const cardPart = (number: number, copy: number): string =>
  copy === 1 ? `box-${number}` : `box-${number}-${copy}`;

/**
 * Every part of the scene, in its order: the bricks from the bottom row up, each row from the left;
 * or the circles, then the lines in the shape's order and their tags; then, where it has one, Pip's
 * box and its cards in the order it shows them.
 */
export function parts(scene: Pick<Scene, "places" | "magic" | "box">): Part[] {
  const all: Part[] = [];
  const magic = scene.magic;
  if (magic === null) {
    for (const { id, row, place } of scene.places as readonly Place[]) {
      all.push({ id, of: "brick", row, place });
    }
  } else {
    for (const [i, { id }] of scene.places.entries()) all.push({ id, of: "slot", slot: i + 1 });
    for (const line of magic.lines) {
      const slots = line.slots.map((at) => (scene.places[at] as { id: string }).id);
      all.push({ id: line.id, of: "line", line: line.name, slots });
    }
    for (const line of magic.lines) {
      if (line.tag !== null) all.push({ id: line.tag, of: "tag", line: line.name });
    }
  }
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
