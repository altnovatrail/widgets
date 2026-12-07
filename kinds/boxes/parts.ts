// The parts of a scene of boxes, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name: the bag; a colour's row in it and each of its balls
// from the left; a colour's box on the table and each of its slots; the button; each option. They
// follow the scene alone, never the layout, so a part keeps its ID on an iPad and on a phone.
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

/**
 * Every part of the scene, in its order: the bag, each row with its balls, each box with its
 * slots, a slot for each ball of its colour, the colours in the scene's order; the button, where
 * the scene plays draw; then the options.
 */
export function parts(scene: Pick<Scene, "balls" | "draw" | "options">): Part[] {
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
  for (const option of scene.options ?? []) {
    all.push({ id: optionPart(option.id), of: "option", option: option.id });
  }
  return all;
}
