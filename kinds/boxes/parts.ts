// The parts of a scene of boxes, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: the bag; a colour's row in it and each of its balls
// from the left; a colour's box on the table and each of its slots; the button; each option. They
// follow the scene alone, never the layout, so a part keeps its ID on an iPad and on a phone. A
// lesson's step may hide an option, by its ID, and every option once each is named; nothing else
// of the kind hides.
import { hiddenSection } from "../hidden.js";
import { boxPart, type Color, DRAW, optionPart, placePart, rowPart, type Scene } from "./scene.js";

export type Part =
  | { readonly id: string; readonly of: "bag" | "draw" }
  | { readonly id: string; readonly of: "row" | "box"; readonly color: Color }
  | {
      readonly id: string;
      readonly of: "ball" | "slot";
      readonly color: Color;
      readonly place: number;
    }
  | { readonly id: string; readonly of: "option"; readonly option: string };

/** The bag's part. */
export const BAG = "bag";

/** The options a lesson's step hides, by their parts: each one named, every one where all are. */
export const hiddenOptions = (
  scene: Pick<Scene, "options">,
  hidden: readonly string[],
): ReadonlySet<string> =>
  hiddenSection(
    null,
    (scene.options ?? []).map((o) => optionPart(o.id)),
    hidden,
  ).members;

/**
 * Every part of the scene, in its order: the bag, each row with its balls, each box with its
 * slots, a slot for each ball of its colour, the colours in the scene's order; the button, where
 * the scene plays draw; then the options but those the step's hidden parts hide. Any other ID
 * hides nothing.
 */
export function parts(
  scene: Pick<Scene, "balls" | "draw" | "options">,
  hidden: readonly string[] = [],
): Part[] {
  const all: Part[] = [{ id: BAG, of: "bag" }];
  for (const of of ["row", "box"] as const) {
    for (const { color, count } of scene.balls) {
      const part = of === "row" ? rowPart(color) : boxPart(color);
      all.push({ id: part, of, color });
      for (let place = 1; place <= count; place++) {
        all.push({ id: placePart(part, place), of: of === "row" ? "ball" : "slot", color, place });
      }
    }
  }
  if (scene.draw !== null) all.push({ id: DRAW, of: "draw" });
  const gone = hiddenOptions(scene, hidden);
  for (const option of scene.options ?? []) {
    const id = optionPart(option.id);
    if (!gone.has(id)) all.push({ id, of: "option", option: option.id });
  }
  return all;
}

/** The options in words, that a task's own buttons say already, by their parts. */
export const offered = (scene: Pick<Scene, "options">): readonly string[] =>
  (scene.options ?? []).map((option) => optionPart(option.id));
