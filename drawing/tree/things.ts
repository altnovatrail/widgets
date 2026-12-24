// How a thing of tree is drawn, in a square of 100 by 100 as a thing of line is: a picture of the
// line's set, a shape, a bead or a card with a number as line draws them, and a friend with no
// picture by a name tag — a white tag under a red band, its name in the middle, on two lines where
// it is long and has a space —, so a task that names its children draws them with no picture of a
// child. A friend with a picture is the picture: the drawing writes the name under it, as line
// writes a queue's names. Its looks are those of a thing, `drawing/things.css`. Nothing here names
// the DOM.

import type { Thing } from "../../kinds/tree/scene.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import { paint, thingFigures } from "../line/thing.js";

/** The longest line of a name tag that is kept whole, in characters. */
const WHOLE = 10;

/** The lines a name takes on its tag: one, or two split at the space nearest its middle. */
export function tagLines(name: string): readonly string[] {
  const chars = [...name.trim()];
  if (chars.length <= WHOLE) return [chars.join("")];
  const middle = chars.length / 2;
  let best = -1;
  chars.forEach((ch, i) => {
    if (ch === " " && (best < 0 || Math.abs(i - middle) < Math.abs(best - middle))) best = i;
  });
  if (best < 0) return [chars.join("")];
  return [
    chars.slice(0, best).join("").trim(),
    chars
      .slice(best + 1)
      .join("")
      .trim(),
  ];
}

/**
 * A name tag: a white tag with soft corners across the square's middle, a red band along its top,
 * and its name in the space under the band, as large as fits its width — 30 at most, 18 on two
 * lines.
 */
export function nameTagFigures(name: string): readonly Drawn[] {
  const lines = tagLines(name);
  const longest = Math.max(...lines.map((line) => [...line].length));
  const size = Math.floor(Math.min(30, 36 / lines.length, 88 / (0.6 * longest)) * 10) / 10;
  const top = 58 - (size * (lines.length - 1)) / 2;
  return [
    rect("card", 2, 22, 96, 56, 10),
    path(paint("red"), "M2 38 L2 32 Q2 22 12 22 L88 22 Q98 22 98 32 L98 38 Z"),
    ...lines.map((line, i) => words("figure", 50, top + i * size, size, line)),
  ];
}

/** A thing's figures: a name tag where it has a name and no picture, else as line draws it. */
export function treeThingFigures(thing: Thing): readonly Drawn[] {
  return "name" in thing && !("picture" in thing)
    ? nameTagFigures(thing.name)
    : thingFigures(thing);
}
