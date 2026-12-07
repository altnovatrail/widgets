// Pip's box of solids laid in CSS pixels, under a hairline across the panel: its things in one
// line of cells split by hairlines, each cell a thing's target — a picture from a side or from
// above drawn as a view given at a small square, a side by its words, a building in depth at a
// small cube with an arrow at its front where the task's picture marks one, a card by its number.
// The cells are the brief's: up to three things at the larger size, four or more at the smaller,
// number cards lower; narrower where the line would pass the panel. Nothing here names the DOM.

import type { Scene, Thing } from "../../kinds/solids/scene.js";
import { boxPart } from "../../kinds/solids/scene.js";
import { LEADING, wrap } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { layBuilding } from "./building.js";
import { layGrid, type Squares, sideSquares, topSquares } from "./grid.js";
import type { Cell, Sizes } from "./sizes.js";
import { boxLabel, buildingLabel, columnsLabel, type Language, topLabel } from "./text.js";

/** The width of a hairline between two cells, and how far it keeps from the cells' top and bottom. */
export const HAIR = 1;
const HAIR_INSET = 6;

/** A thing of the box as laid: its part, its cell, its figures and its label. */
export interface LaidThing {
  readonly id: string;
  readonly thing: string;
  readonly label: string;
  readonly box: Box;
  readonly figures: readonly Drawn[];
}

export interface LaidBox {
  /** The part `box`: round the cells. */
  readonly id: "box";
  readonly label: string;
  readonly box: Box;
  readonly things: readonly LaidThing[];
  /** The hairline above the box and those between its cells. */
  readonly figures: readonly Drawn[];
  /** Where the box's room ends, under its cells. */
  readonly bottom: number;
}

/** The cell the box's things take: number cards', up to three things', or more things'. */
export function cellOf(box: readonly Thing[], s: Sizes): Cell {
  if (box.every((thing) => "number" in thing)) return s.card;
  return box.length <= 3 ? s.few : s.many;
}

/** A thing's words: a side's label, else the scene's caption of the side. */
const sideWords = (scene: Scene, thing: Thing & { side: string; label: string | null }) =>
  thing.label ?? scene.words[thing.side as keyof Scene["words"]] ?? thing.side;

/** A picture's squares drawn as large as fit the cell, at most the box's square. */
function picture(squares: Squares, cell: Box, s: Sizes): Drawn[] {
  const room = { width: cell.width - 2 * s.pad, height: cell.height - 2 * s.pad };
  const side = Math.min(s.boxSquare, room.width / squares.columns, room.height / squares.levels);
  const width = squares.columns * side;
  const height = squares.levels * side;
  const at = { x: cell.x + (cell.width - width) / 2, y: cell.y + (cell.height - height) / 2 };
  return [...layGrid(squares, side, s, at, "", true).figures];
}

/** A thing drawn in its cell, with its label in the interface language. */
function thingIn(scene: Scene, thing: Thing, cell: Box, s: Sizes, lang: Language) {
  if ("shows" in thing) {
    return {
      label: columnsLabel(thing.shows, lang),
      figures: picture(sideSquares(thing.shows), cell, s),
    };
  }
  if ("top" in thing) {
    return { label: topLabel(thing.top, lang), figures: picture(topSquares(thing.top), cell, s) };
  }
  if ("number" in thing) {
    const inset = s.pad / 2;
    return {
      label: String(thing.number),
      figures: [
        rect(
          "card",
          cell.x + inset,
          cell.y + inset,
          cell.width - 2 * inset,
          cell.height - 2 * inset,
          s.pad,
        ),
        words(
          "card-number",
          cell.x + cell.width / 2,
          cell.y + cell.height / 2,
          s.cardNumber,
          String(thing.number),
        ),
      ],
    };
  }
  if ("side" in thing) {
    const text = sideWords(scene, thing);
    const lines = wrap(text, cell.width - 2 * s.pad, s.sideWords);
    const lead = s.sideWords * LEADING;
    const first = cell.y + cell.height / 2 - ((lines.length - 1) * lead) / 2;
    return {
      label: text,
      figures: lines.map((line, i) =>
        words("side-words", cell.x + cell.width / 2, first + i * lead, s.sideWords, line),
      ),
    };
  }
  return {
    label: buildingLabel(thing.rows, thing.front === "left", lang),
    figures: building(thing, cell, s),
  };
}

/**
 * A building of the box in depth, its cube as large as fits the cell, at most the box's cube: an
 * arrow with no word at its front, as the task's pictures mark it; or, where the task says its
 * front is at the left, drawn as seen from its right, its front row the column at the left, and
 * no arrow, as the task draws none.
 */
function building(thing: Thing & { rows: readonly (readonly number[])[] }, cell: Box, s: Sizes) {
  const front = "front" in thing && thing.front === "left";
  const options = (cube: number) => ({
    cube,
    eye: front ? ("right" as const) : ("front" as const),
    arrow: front
      ? null
      : {
          sizes: {
            off: cube / 4,
            length: cube,
            head: cube / 2.5,
            width: Math.max(1, cube / 8),
            size: 0,
            below: 0,
          },
          word: null,
        },
    small: true,
  });
  const unit = layBuilding(thing.rows, options(1), { x: 0, y: 0 }).box;
  const room = { width: cell.width - 2 * s.pad, height: cell.height - 2 * s.pad };
  const cube = Math.min(s.boxCube, room.width / unit.width, room.height / unit.height);
  const size = layBuilding(thing.rows, options(cube), { x: 0, y: 0 }).box;
  const at: Point = {
    x: cell.x + (cell.width - size.width) / 2,
    y: cell.y + (cell.height - size.height) / 2,
  };
  return [...layBuilding(thing.rows, options(cube), at).figures];
}

/**
 * Pip's box laid at a width from a top: a hairline across the panel, then its cells in one centred
 * line, each as the brief's cell or narrower where the line would pass the width.
 */
export function layBox(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  lang: Language,
): LaidBox | null {
  const n = scene.box.length;
  if (n === 0) return null;
  const cell = cellOf(scene.box, s);
  const cellWidth = Math.min(cell.width, (width - (n - 1) * HAIR) / n);
  const total = n * cellWidth + (n - 1) * HAIR;
  const x0 = (width - total) / 2;
  const y = top + HAIR + s.boxGap;
  const figures: Drawn[] = [rect("hair", 0, top, width, HAIR)];
  const things = scene.box.map((thing, i): LaidThing => {
    const box = { x: x0 + i * (cellWidth + HAIR), y, width: cellWidth, height: cell.height };
    if (i > 0) {
      figures.push(rect("hair", box.x - HAIR, y + HAIR_INSET, HAIR, cell.height - 2 * HAIR_INSET));
    }
    const drawn = thingIn(scene, thing, box, s, lang);
    return {
      id: boxPart(thing.id),
      thing: thing.id,
      label: drawn.label,
      box,
      figures: drawn.figures,
    };
  });
  return {
    id: "box",
    label: boxLabel(lang),
    box: { x: x0, y, width: total, height: cell.height },
    things,
    figures,
    bottom: y + cell.height + s.boxGap,
  };
}
