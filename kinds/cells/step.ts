// The piece that steps across a side of its cell into the next one, as a beetle in a maze or a goat
// in a fenced field: a wall between the two cells stops it, as a hole does. It is the walker of a
// task, so a scene may say how it looks, may keep the trail it leaves, and the one piece a lesson
// lays on the flat panel.
import type { Operation } from "./operation.js";
import { piece, type Start } from "./piece.js";
import { type Sheet, sideBySide, wallKey } from "./sheet.js";
import type { StripOptions } from "./strip.js";

const parts = piece({
  name: "step",
  description:
    "A piece that steps across a side of its cell into the next cell, never into a hole or onto a stone or through a wall.",
  pictured: true,
  flat: true,
  trail: true,
  refusal(sheet: Sheet, from: number, to: number) {
    if (!sideBySide(sheet, from, to)) {
      return "not-its-move";
    }
    return sheet.walls.has(wallKey(from, to)) ? "wall" : undefined;
  },
});

/**
 * The piece that steps. Beside a strip only shown from the cell it starts on, it is the one walker
 * there, so that one square never holds two: such a strip gives no figure of its own.
 */
export const step: Operation<Start> = {
  ...parts.operation,
  checkBeside(options, scene, path, errors) {
    const strip = scene.operations.get("strip") as StripOptions | undefined;
    if (strip?.shown === true && strip.from === options.cell && strip.figure !== undefined) {
      errors.push({
        path,
        message:
          "the strip is only shown from the cell the piece starts on, so the piece is its one walker there: the strip gives no figure",
      });
    }
  },
};

export const { goal: stepOn, reach: stepReach, thing: stepReachThing } = parts;
