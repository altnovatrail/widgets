// The parts of a scene of sums, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: each brick, by its row from the bottom and its place
// from the left; or each circle of a magic figure, by its place, each line, the band along its
// circles, and each line's tag, where the scene gives each line its sum; Pip's box and each of its
// cards, a second card of one number by its count; or each board of a target, its rings from the
// centre, its darts and its total, and the options. They follow the scene alone, never the layout,
// so a part keeps its ID on an iPad and on a phone.
import type { Scene } from "./scene.js";
import { boardPart, dartPart, optionPart, ringPart, totalPart } from "./targets.js";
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
  | { readonly id: string; readonly of: "card"; readonly number: number; readonly copy: number }
  | { readonly id: string; readonly of: "board"; readonly board: string }
  | { readonly id: string; readonly of: "ring"; readonly board: string; readonly ring: number }
  | { readonly id: string; readonly of: "dart"; readonly board: string; readonly dart: number }
  | { readonly id: string; readonly of: "total"; readonly board: string }
  | { readonly id: string; readonly of: "option"; readonly number: number };

/** Pip's box's part. */
export const BOX = "box";

/** A card's part: `box-5`, a second card of 5 `box-5-2`. */
export const cardPart = (number: number, copy: number): string =>
  copy === 1 ? `box-${number}` : `box-${number}-${copy}`;

/**
 * Each board of a target in its order — the board, its rings from the centre, its darts, those
 * given or, on the board the darts are thrown at, those the scene throws, in the order a state
 * holds them, and its total —; then the options in the order the scene shows them.
 */
function targetParts(scene: Pick<Scene, "targets" | "options" | "throws">): Part[] {
  const all: Part[] = [];
  for (const { id: board, rings, hits } of scene.targets ?? []) {
    all.push({ id: boardPart(board), of: "board", board });
    for (const [r] of rings.entries()) {
      all.push({ id: ringPart(board, r + 1), of: "ring", board, ring: r + 1 });
    }
    const darts = hits.length > 0 ? hits.length : scene.throws;
    for (let dart = 1; dart <= darts; dart++) {
      all.push({ id: dartPart(board, dart), of: "dart", board, dart });
    }
    all.push({ id: totalPart(board), of: "total", board });
  }
  for (const number of scene.options ?? []) {
    all.push({ id: optionPart(number), of: "option", number });
  }
  return all;
}

/**
 * Every part of the scene, in its order: the bricks from the bottom row up, each row from the left;
 * or the circles, then the lines in the shape's order and their tags; then, where it has one, Pip's
 * box and its cards in the order it shows them. A target's are its boards' and its options'.
 */
export function parts(
  scene: Pick<Scene, "places" | "magic" | "box" | "targets" | "options" | "throws">,
): Part[] {
  if (scene.targets !== null) return targetParts(scene);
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
