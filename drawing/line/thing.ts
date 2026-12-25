// How a place of line or the row of options shows what it holds, worked out from the thing's data alone: a
// bead of a colour, a shape of a colour, a card with a number in figures or in dots, a picture of
// the set, a figure of squares, as figure.ts lays it, the asked "?" and an empty place, each as
// figures in a square of 100 by 100 whose looks are classes of the style; and the size a thing is
// drawn at. A bead and a shape carry the mark of their colour, so that two colours differ by more
// than their hue; a ball of boxes is a bead, its marks among these. Nothing here names the DOM.

import { type Color, colors, type Held, type Shape, type Thing } from "../../kinds/line/things.js";
import { figureFigures } from "./figure.js";
import { PICTURES } from "./pictures.js";
import { bar, circle, type Drawn, ellipse, path, rect, ring, star, VIEW, words } from "./shapes.js";

/**
 * The paints of a thing's figures, each the class `p-<paint>` of the style and its token
 * `--thing-<paint>` in either theme: the colours of beads and shapes, and those the pictures add.
 */
export const PAINTS = [
  ...colors,
  "brown",
  "tan",
  "grey",
  "dark",
  "skin",
  "glass",
  "shine",
] as const;
export type Paint = (typeof PAINTS)[number];

/** The class of the look that paints a figure. */
export const paint = (p: Paint): string => `p-${p}`;

/**
 * The marks a colour carries on a bead, a shape or a ball: each must be told from every other by
 * its figure alone, without the hue, at the smallest size a bead is drawn.
 */
export type Mark =
  | "dot"
  | "bar across"
  | "bar upright"
  | "plus"
  | "cross"
  | "two dots"
  | "ring"
  | "slash"
  | "three dots"
  | "triangle"
  | "none";

/** The mark of each colour. */
export type Marks = Readonly<Record<Color, Mark>>;

/** The mark each colour of the line carries, in the colour's own mark's paint, `m-<colour>`. */
export const MARKS: Marks = {
  red: "dot",
  orange: "bar across",
  yellow: "bar upright",
  green: "plus",
  blue: "cross",
  purple: "two dots",
  pink: "ring",
  white: "none",
};

/** The figures of a colour's mark about a point, at a scale of a bead's. */
export const colourMark = (
  color: Color,
  cx: number,
  cy: number,
  k: number,
  marks: Marks = MARKS,
): Drawn[] => markFigures(marks[color], `m-${color}`, cx, cy, k);

/** The figures of a mark about a point, at a scale of a bead's, in a look. */
export function markFigures(mark: Mark, look: string, cx: number, cy: number, k: number): Drawn[] {
  const at = (x: number, y: number) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
  switch (mark) {
    case "dot":
      return [circle(look, cx, cy, 10 * k)];
    case "bar across":
      return [rect(look, cx - 17 * k, cy - 5 * k, 34 * k, 10 * k, 5 * k)];
    case "bar upright":
      return [rect(look, cx - 5 * k, cy - 17 * k, 10 * k, 34 * k, 5 * k)];
    case "plus":
      return [
        rect(look, cx - 17 * k, cy - 5 * k, 34 * k, 10 * k, 2 * k),
        rect(look, cx - 5 * k, cy - 17 * k, 10 * k, 34 * k, 2 * k),
      ];
    case "cross":
      return [
        bar(look, cx - 12 * k, cy - 12 * k, cx + 12 * k, cy + 12 * k, 9 * k),
        bar(look, cx + 12 * k, cy - 12 * k, cx - 12 * k, cy + 12 * k, 9 * k),
      ];
    case "two dots":
      return [circle(look, cx - 10 * k, cy, 7 * k), circle(look, cx + 10 * k, cy, 7 * k)];
    case "ring":
      return [ring(look, cx, cy, 14 * k, 7 * k)];
    case "slash":
      return [bar(look, cx - 15 * k, cy + 15 * k, cx + 15 * k, cy - 15 * k, 10 * k)];
    case "three dots":
      return [
        circle(look, cx, cy - 11 * k, 7 * k),
        circle(look, cx - 11 * k, cy + 8 * k, 7 * k),
        circle(look, cx + 11 * k, cy + 8 * k, 7 * k),
      ];
    case "triangle":
      return [
        path(
          look,
          `M${at(cx, cy - 17 * k)} L${at(cx + 16 * k, cy + 11 * k)} L${at(cx - 16 * k, cy + 11 * k)} Z`,
        ),
      ];
    case "none":
      return [];
  }
}

/** A bead's figures in a paint, with its shine and a mark's figures over them. */
export const beadFigures = (body: Paint, mark: readonly Drawn[]): Drawn[] => [
  circle(paint(body), 50, 50, 44),
  ellipse(paint("shine"), 34, 28, 11, 7),
  ...mark,
];

/** A bead: a ball of its colour with a shine, and its colour's mark. */
const bead = (color: Color, marks: Marks): Drawn[] =>
  beadFigures(color, colourMark(color, 50, 50, 1, marks));

/** Each shape's figure, and where its colour's mark lies on it and at what scale. */
const SHAPES: Readonly<
  Record<Shape, { readonly figure: (look: string) => Drawn; readonly mark: readonly number[] }>
> = {
  circle: { figure: (look) => circle(look, 50, 50, 42), mark: [50, 50, 0.8] },
  square: { figure: (look) => rect(look, 12, 12, 76, 76, 6), mark: [50, 50, 0.8] },
  triangle: { figure: (look) => path(look, "M50 8 L93 86 L7 86 Z"), mark: [50, 60, 0.65] },
  diamond: { figure: (look) => path(look, "M50 5 L88 50 L50 95 L12 50 Z"), mark: [50, 50, 0.6] },
  star: { figure: (look) => star(look, 50, 54, 47, 20), mark: [50, 56, 0.45] },
  moon: {
    figure: (look) => path(look, "M71 8 A42 42 0 0 0 71 92 A56 56 0 0 1 71 8 Z"),
    mark: [41, 50, 0.45],
  },
  heart: {
    figure: (look) =>
      path(
        look,
        "M50 90 L14 54 Q2 40 12 25 Q24 10 40 15 Q46 17 50 26 Q54 17 60 15 Q76 10 88 25 Q98 40 86 54 Z",
      ),
    mark: [50, 46, 0.65],
  },
};

/** A shape: its figure in its colour, and its colour's mark on it. */
function shape(kind: Shape, color: Color, marks: Marks): Drawn[] {
  const { figure, mark } = SHAPES[kind];
  const [cx, cy, k] = mark as [number, number, number];
  return [figure(paint(color)), ...colourMark(color, cx, cy, k, marks)];
}

/**
 * A shape's figure in its colour with no mark, and the point its mark lies at, low in a triangle's
 * middle: what is written in the shape goes there, in the mark's place.
 */
export function bareShape(
  kind: Shape,
  color: Color,
): { readonly figure: Drawn; readonly at: readonly [number, number] } {
  const { figure, mark } = SHAPES[kind];
  return { figure: figure(paint(color)), at: [mark[0] as number, mark[1] as number] };
}

/**
 * Where a card's dots lie, by their count: up to six as a die has them, and from seven in three
 * columns, the outer of three or four and the middle one between them, its dots as far apart as
 * theirs and centred, so a child counts them by rows.
 */
export function dotsOf(count: number): readonly (readonly [number, number])[] {
  const column = (x: number, n: number, step = 24): [number, number][] =>
    Array.from({ length: n }, (_, i): [number, number] => [x, 50 + (i - (n - 1) / 2) * step]);
  const die: Record<number, [number, number][]> = {
    0: [],
    1: [[50, 50]],
    2: [
      [30, 26],
      [70, 74],
    ],
    3: [
      [30, 26],
      [50, 50],
      [70, 74],
    ],
    4: [
      [30, 26],
      [70, 26],
      [30, 74],
      [70, 74],
    ],
    5: [
      [30, 26],
      [70, 26],
      [50, 50],
      [30, 74],
      [70, 74],
    ],
    6: [...column(30, 3), ...column(70, 3)],
  };
  const known = die[count];
  if (known !== undefined) return known;
  const outer = count <= 8 ? 3 : 4;
  const step = 56 / (outer - 1);
  return [
    ...column(26, outer, step),
    ...column(50, count - 2 * outer, step),
    ...column(74, outer, step),
  ];
}

/**
 * A card: a face with its number in figures, sized to its digits, or its dots. A number of four
 * digits and more takes a face as wide as the square, or a phone would write it too small to read.
 */
function card(number: number, dots: boolean): Drawn[] {
  const digits = String(number).length;
  const face = digits > 3 ? rect("card", 1, 4, 98, 92, 12) : rect("card", 10, 4, 80, 92, 12);
  if (!dots) {
    const size = [60, 50, 36, 35, 28][digits - 1] ?? 28;
    return [face, words("figure", 50, 52, size, String(number))];
  }
  const r = number <= 6 ? 9 : 7;
  return [face, ...dotsOf(number).map(([x, y]) => circle("pip", x, y, r))];
}

/** The figures of what a place holds: a thing of the scene's, the asked "?", or nothing, empty. */
export function heldFigures(held: Held, things: ReadonlyMap<string, Thing>): Drawn[] {
  if (held === null) return [circle("empty", 50, 50, 40)];
  const thing = things.get(held);
  if (thing === undefined)
    return [circle("asked", 50, 50, 42), words("asked-sign", 50, 53, 56, "?")];
  return thingFigures(thing);
}

/** The figures of a thing, its colour carrying the line's mark or another a kind gives it. */
export function thingFigures(thing: Thing, marks: Marks = MARKS): Drawn[] {
  if ("bead" in thing) return bead(thing.bead, marks);
  if ("shape" in thing) return shape(thing.shape, thing.color, marks);
  if ("card" in thing) return card(thing.card, thing.dots);
  if ("figure" in thing) return figureFigures(thing);
  return [...PICTURES[thing.picture]];
}

/** The side of a thing among the options, in CSS px, on an iPad and on a phone alike. */
export const BOX_THING = 32;

/** The largest a thing is drawn on a place, in CSS px. */
export const MOST_THING = 48;

/**
 * A row of figures of squares: its widest slot, and the room between two figures. A figure takes
 * the room a thing leaves empty, so that a child counts its squares, and at the widest a square of
 * five to a side takes a finger where it is a part.
 */
export const FIGURE = { slot: 140, apart: 6 } as const;

/** The side of a figure of squares in a slot of a row. */
export const figureSize = (slot: number): number => Math.max(0, Math.floor(slot - FIGURE.apart));

/**
 * The side of a thing on a place whose neighbours lie a pitch apart, in CSS px: 2 px less than the
 * pitch up to 32, so that a row of 9 at 32 apart, as on a phone's sheet, takes things of 30 and a
 * row of 12 at 24 apart things of 22; beyond 32 the gap grows by half the pitch's rest, up to 48.
 */
export function thingSize(pitch: number): number {
  const size = pitch - 2 - Math.max(0, pitch - 32) / 2;
  return Math.max(0, Math.min(MOST_THING, Math.floor(size)));
}

/** How far a place's number lies from its place where a thing of a size stands on it, in CSS px. */
export function labelOff(size: number, least: number): number {
  return Math.max(least, size / 2 + 9);
}

/** The transform that lays the square of a thing at a size, centred on a point. */
export function placed(at: { readonly x: number; readonly y: number }, size: number): string {
  const k = size / VIEW;
  return `translate(${at.x - size / 2} ${at.y - size / 2}) scale(${k})`;
}
