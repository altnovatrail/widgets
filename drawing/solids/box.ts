// The row of options of solids laid in CSS pixels, under a hairline across the panel: its things in one
// line of cells split by hairlines, each cell a thing's target — a picture from a side or from
// above drawn as a view given at a small square, a side by its words, a building in depth at a
// small cube with an arrow at its front where the task's picture marks one, a card by its number, a
// square of the net by its picture or its colour, a shape of six squares flat, a cube by its three
// colours. A thing but a card, a side and a square of the net whose ID is one letter has the letter upper-cased in its cell's top
// left corner, as the answers name it, and is drawn clear of it, smaller where it
// would reach it. The cells are the brief's: up to three things at the larger size, four or more
// at the smaller, number cards lower; narrower where the line would pass the panel. A thing a
// lesson's step hides is not laid and its cell stays empty, with no hairline of its own, so no
// thing shown moves; the box hidden whole, or every thing of it, is not laid and takes no room.
// Nothing here names the DOM.

import { boxHidden } from "../../kinds/solids/parts.js";
import type { Scene, Thing } from "../../kinds/solids/scene.js";
import { boxPart } from "../../kinds/solids/scene.js";
import { LEADING, reckon, wrap } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { optionLetter } from "../panel.js";
import { layBuilding } from "./building.js";
import { layGrid, type Squares, sideSquares, topSquares } from "./grid.js";
import {
  type Figure,
  looked,
  PAINTED_UNIT,
  paintedEdge,
  paintedFigures,
  shapeFigures,
} from "./net.js";
import type { Cell, Sizes } from "./sizes.js";
import {
  boxLabel,
  buildingLabel,
  columnsLabel,
  type Language,
  lettered,
  paintedLabel,
  shapeLabel,
  squareName,
  topLabel,
} from "./text.js";

/** The width of a hairline between two cells, and how far it keeps from the cells' top and bottom. */
export const HAIR = 1;
const HAIR_INSET = 6;

/** A thing of the box as laid: its part, its cell, its figures and its label. */
export interface LaidThing {
  readonly id: string;
  readonly thing: string;
  readonly label: string;
  readonly box: Box;
  readonly figures: readonly Figure[];
  /** Round its letter, where it has one. */
  readonly letter: Box | null;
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

/** How wide the longest number of a row's cards is, in its type's size, so that all are alike. */
const numberWidth = (box: readonly Thing[]): number =>
  Math.max(0, ...box.map((thing) => ("number" in thing ? reckon(String(thing.number)) : 0)));

/** The cell the box's things take: number cards', up to three things', or more things'. */
export function cellOf(box: readonly Thing[], s: Sizes): Cell {
  if (box.every((thing) => "number" in thing)) {
    const width = Math.max(s.card.width, numberWidth(box) * s.cardNumber + 3 * s.pad);
    return { width, height: s.card.height };
  }
  return box.length <= 3 ? s.few : s.many;
}

/** A thing's words: a side's label, else the scene's caption of the side. */
const sideWords = (scene: Scene, thing: Thing & { side: string; label: string | null }) =>
  thing.label ?? scene.words[thing.side as keyof Scene["words"]] ?? thing.side;

/** The letter of a thing: its ID upper-cased where it is one letter, but on what names itself. */
export function letterOf(thing: Thing): string | null {
  if ("number" in thing || "side" in thing || "face" in thing) return null;
  return optionLetter(thing.id);
}

/** The box round a letter in its cell's top left corner, as wide as its type is reckoned. */
export function letterBox(letter: string, cell: Box, s: Pick<Sizes, "letter">): Box {
  const { size, x, y } = s.letter;
  const width = reckon(letter) * size;
  return { x: cell.x + x - width / 2, y: cell.y + y - size / 2, width, height: size };
}

/**
 * How large a figure is drawn centred in a cell, by its size at a scale of 1: as large as fits
 * within the cell's room, at most `most`; where it would reach the letter, smaller, so that it
 * starts right of the letter or under it, whichever leaves it larger.
 */
export function fitted(
  unit: { readonly width: number; readonly height: number },
  most: number,
  cell: Box,
  pad: number,
  letter: Box | null,
): number {
  const room = (width: number, height: number) =>
    Math.max(0, Math.min(width / unit.width, height / unit.height));
  const k = Math.min(most, room(cell.width - 2 * pad, cell.height - 2 * pad));
  if (letter === null) return k;
  const x = cell.x + (cell.width - k * unit.width) / 2;
  const y = cell.y + (cell.height - k * unit.height) / 2;
  const right = letter.x + letter.width;
  const bottom = letter.y + letter.height;
  if (x >= right || y >= bottom) return k;
  const past = room(cell.width - 2 * (right - cell.x), cell.height - 2 * pad);
  const under = room(cell.width - 2 * pad, cell.height - 2 * (bottom - cell.y));
  return Math.min(k, Math.max(past, under));
}

/** A picture's squares drawn as large as fit the cell, at most the box's square, clear of its letter. */
function picture(squares: Squares, cell: Box, s: Sizes, letter: Box | null): Drawn[] {
  const unit = { width: squares.columns, height: squares.levels };
  const side = fitted(unit, s.boxSquare, cell, s.pad, letter);
  return [...layGrid(squares, side, s, centred(unit, side, cell), "", true).figures];
}

/** The top left corner of a figure centred in its cell, by its size at a scale of 1. */
const centred = (
  unit: { readonly width: number; readonly height: number },
  k: number,
  cell: Box,
): Point => ({
  x: cell.x + (cell.width - k * unit.width) / 2,
  y: cell.y + (cell.height - k * unit.height) / 2,
});

/** A thing drawn in its cell, with its label in the text language. */
function thingIn(scene: Scene, thing: Thing, cell: Box, s: Sizes, lang: Language) {
  const letter = letterOf(thing);
  const corner = letter === null ? null : letterBox(letter, cell, s);
  const drawn = ownIn(scene, thing, cell, s, lang, corner);
  if (letter === null || corner === null) return { ...drawn, letter: null };
  const { size } = s.letter;
  return {
    label: lettered(letter, drawn.label),
    figures: [
      ...drawn.figures,
      words("box-letter", corner.x + corner.width / 2, corner.y + size / 2, size, letter),
    ],
    letter: corner,
  };
}

/** What a thing draws of its own in its cell, clear of its letter's box where it has one. */
function ownIn(
  scene: Scene,
  thing: Thing,
  cell: Box,
  s: Sizes,
  lang: Language,
  letter: Box | null,
): { readonly label: string; readonly figures: readonly Figure[] } {
  if ("face" in thing) {
    const at = scene.net?.squares.findIndex((q) => q.id === thing.face) ?? -1;
    const look = scene.net?.squares[at]?.look ?? null;
    return { label: squareName(look, at + 1, lang), figures: looked(look, cell, s.pad) };
  }
  if ("net" in thing) {
    const unit = { width: thing.net.columns, height: thing.net.rows };
    const side = fitted(unit, s.boxSquare, cell, s.pad, letter);
    return {
      label: shapeLabel(thing.net, lang),
      figures: shapeFigures(thing.net, side, centred(unit, side, cell)),
    };
  }
  if ("cube" in thing) {
    const edge = paintedEdge(s.cube, cell, s.pad, letter);
    return {
      label: paintedLabel(thing.cube, lang),
      figures: paintedFigures(thing.cube, edge, centred(PAINTED_UNIT, edge, cell)),
    };
  }
  if ("shows" in thing) {
    return {
      label: columnsLabel(thing.shows, lang),
      figures: picture(sideSquares(thing.shows), cell, s, letter),
    };
  }
  if ("top" in thing) {
    return {
      label: topLabel(thing.top, lang),
      figures: picture(topSquares(thing.top), cell, s, letter),
    };
  }
  if ("number" in thing) {
    const inset = s.pad / 2;
    const size = Math.min(s.cardNumber, (cell.width - 3 * s.pad) / numberWidth(scene.box));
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
          size,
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
    figures: building(thing, cell, s, letter),
  };
}

/**
 * A building of the box in depth, its cube as large as fits the cell clear of its letter, at most
 * the box's cube: an arrow with no word at its front, as the task's pictures mark it; or, where
 * the task says its front is at the left, drawn as seen from its right, its front row the column
 * at the left, and no arrow, as the task draws none.
 */
function building(
  thing: Thing & { rows: readonly (readonly number[])[] },
  cell: Box,
  s: Sizes,
  letter: Box | null,
) {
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
  const cube = fitted(unit, s.boxCube, cell, s.pad, letter);
  const size = layBuilding(thing.rows, options(cube), { x: 0, y: 0 }).box;
  const at: Point = {
    x: cell.x + (cell.width - size.width) / 2,
    y: cell.y + (cell.height - size.height) / 2,
  };
  return [...layBuilding(thing.rows, options(cube), at).figures];
}

/**
 * The row of options laid at a width from a top: a hairline across the panel, then its cells in one centred
 * line, each as the brief's cell or narrower where the line would pass the width. A thing the
 * step's hidden parts name keeps its cell empty; none where the box or every thing is hidden.
 */
export function layBox(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  lang: Language,
  hidden: readonly string[] = [],
): LaidBox | null {
  const n = scene.box.length;
  const off = boxHidden(scene, hidden);
  if (n === 0 || off.whole) return null;
  const shown = (i: number) => !off.members.has(boxPart(scene.box[i]?.id ?? ""));
  const cell = cellOf(scene.box, s);
  // Cards widened for a long number keep off the panel's edges.
  const edge = cell.width > s.card.width && cell.height === s.card.height ? 2 * s.pad : 0;
  const cellWidth = Math.min(cell.width, (width - edge - (n - 1) * HAIR) / n);
  const total = n * cellWidth + (n - 1) * HAIR;
  const x0 = (width - total) / 2;
  const y = top + HAIR + s.boxGap;
  const figures: Drawn[] = [rect("hair", 0, top, width, HAIR)];
  const things = scene.box.flatMap((thing, i): LaidThing[] => {
    const box = { x: x0 + i * (cellWidth + HAIR), y, width: cellWidth, height: cell.height };
    if (i > 0 && shown(i - 1) && shown(i)) {
      figures.push(rect("hair", box.x - HAIR, y + HAIR_INSET, HAIR, cell.height - 2 * HAIR_INSET));
    }
    if (!shown(i)) return [];
    const drawn = thingIn(scene, thing, box, s, lang);
    return [
      {
        id: boxPart(thing.id),
        thing: thing.id,
        label: drawn.label,
        box,
        figures: drawn.figures,
        letter: drawn.letter,
      },
    ];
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
