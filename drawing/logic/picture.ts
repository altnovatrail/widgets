// How a member of logic is drawn, worked out from the scene alone: a thing by its picture as a line
// draws it; a card of a creature by the picture of cards, its shapes as figures in the same square
// of 100 by 100, with the words of the values the picture does not show; a name's picture; a card
// of a number among the options; the tick of a pair in its cell of the table, and the cross of a pair a
// name has lost. Nothing here names the DOM: the drawing lays each in a group scaled to its box.

import type { Name, Scene, Thing } from "../../kinds/logic/scene.js";
import { creature, type Shape } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { type Drawn, ellipse, path, rect } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";

/** Figures of a square of 100 by 100, and the class of the look of the group that holds them. */
export interface Pictured {
  readonly look: string;
  readonly figures: readonly Drawn[];
}

/** A shape of a creature of cards as a figure, its look the class the shared look paints. */
function shapeDrawn(shape: Shape): Drawn {
  if (shape.shape === "ellipse") {
    return ellipse(shape.look, shape.cx, shape.cy, shape.rx, shape.ry);
  }
  if (shape.shape === "rect") {
    return rect(shape.look, shape.x, shape.y, shape.width, shape.height, shape.r);
  }
  return path(shape.look, shape.d);
}

/**
 * A thing of the group what as it is drawn: a card of a creature by the signs the picture of cards
 * knows, in a group of its colour's class, with the labels of the values it does not show, in the
 * scene's order of signs; any other thing, a place of a row among them, by its look, with no words.
 */
export function thingPictured(
  scene: Pick<Scene, "signs">,
  thing: Thing,
): Pictured & { readonly words: readonly string[] } {
  if (!("signs" in thing)) return { look: "thing", figures: thingFigures(thing), words: [] };
  const drawn = creature({ signs: scene.signs ?? [] }, thing);
  return {
    look: `creature ${drawn.colour}`,
    figures: drawn.shapes.map(shapeDrawn),
    words: drawn.words,
  };
}

/** A name's picture, or none where the scene gives the name its words alone. */
export function namePictured(name: Name): Pictured | undefined {
  return name.picture === undefined
    ? undefined
    : { look: "thing", figures: thingFigures({ picture: name.picture }) };
}

/** A card of a number among the options beside a row, as a line draws a card. */
export const cardPictured = (card: string): Pictured => ({
  look: "thing",
  figures: thingFigures({ card: Number(card), dots: false }),
});

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 10) / 10;

/**
 * The tick of a pair in a box, a cell of the table: two strokes about its middle, as wide as half
 * its shorter side, which the look draws as a line with round ends.
 */
export function tick(look: string, box: Box): Drawn {
  const s = Math.min(box.width, box.height);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return path(
    look,
    `M${r(cx - 0.24 * s)} ${r(cy + 0.02 * s)} L${r(cx - 0.07 * s)} ${r(cy + 0.18 * s)} L${r(cx + 0.25 * s)} ${r(cy - 0.18 * s)}`,
  );
}

/**
 * The cross of a pair a name has lost, in a box — a cell of the table, or a slot over the name
 * crossed there —: two strokes through its middle, as wide as the tick.
 */
export function cross(look: string, box: Box): Drawn {
  const d = 0.2 * Math.min(box.width, box.height);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return path(
    look,
    `M${r(cx - d)} ${r(cy - d)} L${r(cx + d)} ${r(cy + d)} M${r(cx - d)} ${r(cy + d)} L${r(cx + d)} ${r(cy - d)}`,
  );
}
