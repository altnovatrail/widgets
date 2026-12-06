// The piece that steps across a side of its cell into the next one, as a beetle in a maze or a goat
// in a fenced field: a wall between the two cells stops it, as a hole does. It is the walker of a
// task, so a scene may say how it looks, and the one piece a lesson lays on the flat panel.
import { piece } from "./piece.js";
import { type Sheet, sideBySide, wallKey } from "./sheet.js";

export const {
  operation: step,
  goal: stepOn,
  reach: stepReach,
  thing: stepReachThing,
} = piece({
  name: "step",
  description:
    "A piece that steps across a side of its cell into the next cell, never into a hole or onto a stone or through a wall.",
  pictured: true,
  flat: true,
  refusal(sheet: Sheet, from: number, to: number) {
    if (!sideBySide(sheet, from, to)) {
      return "not-its-move";
    }
    return sheet.walls.has(wallKey(from, to)) ? "wall" : undefined;
  },
});
