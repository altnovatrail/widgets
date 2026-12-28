// How a member of logic is drawn, worked out from the scene alone: a thing by its picture as a line
// draws it; a card of a creature by the picture of cards, its shapes as figures in the same square
// of 100 by 100, with the words of the values the picture does not show; a name's picture; a card
// of a number among the options; a teller, a box, a door, a chest or a person; the tick of a pair in its cell of the table, and the cross of a pair a
// name has lost. Nothing here names the DOM: the drawing lays each in a group scaled to its box.

import type { Name, Scene, Thing, Worded } from "../../kinds/logic/scene.js";
import type { Teller, TellerLook } from "../../kinds/logic/truth.js";
import { creature, type Shape } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, ellipse, path, rect } from "../line/shapes.js";
import { MARKS, type Marks, thingFigures } from "../line/thing.js";

/** The line's marks of colours, but for blue's cross: over a table it reads as a "no" put there. */
export const TABLE_MARKS: Marks = { ...MARKS, blue: "triangle" };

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
 * A thing known by words alone has no picture.
 */
export function thingPictured(
  scene: Pick<Scene, "signs">,
  thing: Exclude<Thing, Worded>,
): Pictured & { readonly words: readonly string[] } {
  if (!("signs" in thing))
    return { look: "thing", figures: thingFigures(thing, TABLE_MARKS), words: [] };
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

/** A box, a door, a chest and a person of no picture, in the paints a thing of the line's set has. */
const TELLERS: Readonly<Record<TellerLook, readonly Drawn[]>> = {
  boxes: [
    path("p-brown", "M10 42 L24 26 L76 26 L90 42 Z"),
    rect("p-tan", 12, 42, 76, 48, 2),
    rect("p-brown", 44, 42, 12, 20),
    rect("p-shine", 18, 48, 20, 4, 2),
  ],
  doors: [
    rect("p-brown", 20, 6, 60, 88, 3),
    rect("p-tan", 27, 13, 46, 81),
    rect("p-brown", 34, 21, 32, 25, 2),
    rect("p-brown", 34, 55, 32, 30, 2),
    circle("p-yellow", 68, 51, 3.5),
  ],
  chests: [
    path("p-brown", "M10 50 L10 40 Q10 20 30 20 L70 20 Q90 20 90 40 L90 50 Z"),
    rect("p-brown", 10, 53, 80, 37, 3),
    rect("p-yellow", 10, 48, 80, 6),
    rect("p-yellow", 20, 20, 6, 70),
    rect("p-yellow", 74, 20, 6, 70),
    rect("p-yellow", 42, 44, 16, 18, 3),
    circle("p-dark", 50, 52, 3.5),
  ],
  people: [
    path("p-grey", "M26 94 Q26 60 50 60 Q74 60 74 94 Z"),
    circle("p-skin", 50, 38, 19),
    path("p-brown", "M31 34 Q30 16 50 16 Q70 16 69 34 Q60 26 50 26 Q40 26 31 34 Z"),
    circle("p-dark", 43, 39, 2.5),
    circle("p-dark", 57, 39, 2.5),
    path("p-dark", "M44 46 Q50 51 56 46 Q50 48.5 44 46 Z"),
  ],
};

/** A teller as it is drawn: a person by its picture, where it has one, and any other by its look. */
export const tellerPictured = (look: TellerLook, teller: Pick<Teller, "picture">): Pictured => ({
  look: "thing",
  figures: teller.picture === undefined ? TELLERS[look] : thingFigures({ picture: teller.picture }),
});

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

/** A row's head struck out, a case that breaks: one stroke across the cell, clear of its edges. */
export function strike(look: string, box: Box): Drawn {
  const [x, y] = [0.1 * box.width, 0.2 * box.height];
  return path(
    look,
    `M${r(box.x + x)} ${r(box.y + box.height - y)} L${r(box.x + box.width - x)} ${r(box.y + y)}`,
  );
}
