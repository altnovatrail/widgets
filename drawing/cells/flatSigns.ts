// What a card or a sheet carries at its nodes and sides, and the holes a punch cuts, drawn with no
// DOM on the flat panel of cells: a dot, a colour of a node, a disc of that colour; a band of a
// side's colour along it; and a sign — a sun, a star, a heart, a diamond, or, cut by a punch alone,
// a square, a cross or a corner snipped off — in the square of 100 by 100 a thing is drawn in,
// mirrored, then turned by quarters the way clock hands go, as its mark says, so that a sign
// mirrored or turned in a picture reads apart from one upright; a letter of the scene's language is
// a sign written so. A hole of a shape is the shape cut through the paper to the stage, round where
// its punch names no sign.
import type { Sign, SignMark } from "../../kinds/cells/sheet.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, words } from "../line/shapes.js";
import { bareShape } from "../line/thing.js";
import type { Stamp } from "./flatThings.js";

/** A point of the square of 100 by 100, mirrored left and right where asked, then turned. */
export function turnedPoint(
  [x, y]: readonly [number, number],
  turn: number,
  mirrored: boolean,
): readonly [number, number] {
  let p: readonly [number, number] = mirrored ? [100 - x, y] : [x, y];
  for (let i = 0; i < turn % 4; i++) p = [100 - p[1], p[0]];
  return p;
}

/**
 * Every point of a path turned, the path written as the figures of this module and of a line's
 * shapes write it: words apart by single spaces, a command's letter on the point's first number.
 */
function turnedPath(d: string, turn: number, mirrored: boolean): string {
  const words = d.split(" ");
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i] as string;
    const letter = /^[A-Z]?/.exec(word)?.[0] ?? "";
    const x = word.slice(letter.length);
    const y = words[i + 1];
    if (x === "" || y === undefined) {
      out.push(word);
      continue;
    }
    const [tx, ty] = turnedPoint([Number(x), Number(y)], turn, mirrored);
    out.push(`${letter}${tx}`, String(ty));
    i++;
  }
  return out.join(" ");
}

/**
 * A figure of the square mirrored and turned: a circle's centre, and every point of a path, which
 * here are written with absolute commands of points alone — M, L, Q, Z —, each point a pair.
 */
export function turnedFigure(drawn: Drawn, turn: number, mirrored: boolean): Drawn {
  if (turn % 4 === 0 && !mirrored) return drawn;
  if (drawn.el === "circle") {
    const [cx, cy] = turnedPoint([drawn.cx, drawn.cy], turn, mirrored);
    return { ...drawn, cx, cy };
  }
  if (drawn.el !== "path") return drawn;
  return { ...drawn, d: turnedPath(drawn.d, turn, mirrored) };
}

/**
 * A sun as a child draws one, a disc with eight rays, its two eyes glancing to its right and up, so
 * that a mirror, a half turn and a quarter each lay it otherwise.
 */
function sun(): readonly Drawn[] {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const at = (r: number, da: number): string =>
      `${Math.round(50 + r * Math.cos(a + da))} ${Math.round(50 + r * Math.sin(a + da))}`;
    return `M${at(30, -0.22)} L${at(46, 0)} L${at(30, 0.22)} Z`;
  });
  return [
    path("sun-ray", rays.join(" ")),
    circle("sun", 50, 50, 27),
    circle("sun-eye", 55, 43, 4),
    circle("sun-eye", 69, 47, 4),
    path("sun-smile", "M50 62 Q62 70 72 58"),
  ];
}

// A corner of the cell snipped off, the top left one: the piece cut away with no edge of its own
// along the cell's sides, so that four round a node read as one hole, and the cut across.
const CORNER: readonly Drawn[] = [
  path("snip", "M0 0 L62 0 L0 62 Z"),
  path("snip-edge", "M62 0 L0 62"),
];

// A cross as a plus, its arms as wide as the gaps beside them, so that at a small picture's size it
// reads apart from a round hole, a square and a star.
const CROSS = path(
  "shape",
  "M36 10 L64 10 L64 36 L90 36 L90 64 L64 64 L64 90 L36 90 L36 64 L10 64 L10 36 L36 36 Z",
);

/** A sign's figures upright, in the square of 100 by 100, each under its class of the look. */
export function signFigures(sign: Sign): readonly Drawn[] {
  if (sign === "sun") return sun();
  if (sign === "corner") return CORNER;
  if (sign === "cross") return [CROSS];
  return [{ ...bareShape(sign, "red").figure, look: "shape" }];
}

/** A sign's figures as its mark lays it: mirrored, then turned by quarters clockwise. */
export function laidSign(mark: SignMark): readonly Drawn[] {
  if (mark.sign === undefined) return [];
  const turn = mark.turned ?? 0;
  const mirrored = mark.mirrored === true;
  return signFigures(mark.sign).map((drawn) => turnedFigure(drawn, turn, mirrored));
}

/** A hole's figures: its sign's shape as its mark lays it, or a round hole where it names none. */
export function holeFigures(mark: SignMark): readonly Drawn[] {
  return mark.sign === undefined ? [circle("shape", 50, 50, 34)] : laidSign(mark);
}

/** A stamp of a sign in its box, under the look of a sign; a letter's is the letter's. */
export const signStamp = (mark: SignMark, box: Box): Stamp =>
  mark.letter === undefined
    ? { look: `flat-sign ${mark.sign ?? ""}`.trim(), box, figures: laidSign(mark) }
    : letterStamp(mark, mark.letter, box);

/** How large a letter is written in the square of 100 by 100 of its sign. */
export const LETTER_SIZE = 75;

/**
 * The transform that lays the square of 100 by 100 as a mark lays its sign, mirrored and then
 * turned by quarters clockwise about its middle; none upright.
 */
export function signWithin(mark: SignMark): string | undefined {
  const turn = (mark.turned ?? 0) % 4;
  const mirrored = mark.mirrored === true;
  if (turn === 0 && !mirrored) return undefined;
  return [
    ...(turn === 0 ? [] : [`rotate(${90 * turn} 50 50)`]),
    ...(mirrored ? ["translate(100 0) scale(-1 1)"] : []),
  ].join(" ");
}

/** A stamp of a letter in its box, written in the middle, mirrored and turned as its mark lays it. */
export function letterStamp(mark: SignMark, letter: string, box: Box): Stamp {
  const within = signWithin(mark);
  return {
    look: "flat-letter",
    box,
    figures: [words("letter", 50, 50, LETTER_SIZE, letter)],
    ...(within === undefined ? {} : { within }),
  };
}

/**
 * A stamp of a hole in its cell's square, a little inside it, under the look of a hole; a corner
 * snipped off takes the whole square, whose own corner it is.
 */
export function holeStamp(mark: SignMark, cell: Box): Stamp {
  const inset = mark.sign === "corner" ? 0 : cell.width * HOLE_INSET;
  return {
    look: "flat-hole",
    box: {
      x: cell.x + inset,
      y: cell.y + inset,
      width: cell.width - 2 * inset,
      height: cell.height - 2 * inset,
    },
    figures: holeFigures(mark),
  };
}

/** How far a hole keeps from its cell's sides, as a share of the cell. */
export const HOLE_INSET = 0.08;

/**
 * The radius of a dot on a cell of a side: 12 CSS px across on the phone's card of cells of 56, as
 * the lesson measures it, so a fifth of the cell across, and at least 3 across; on a small
 * picture's cell more of it, up to 8 across, since a step of a lesson tells the pictures apart by
 * where the dot is alone.
 */
export function dotRadius(side: number): number {
  const half = (r: number): number => Math.round(r * 2) / 2;
  return Math.max(1.5, Math.min(4, half(side * 0.15)), half(side * 0.107));
}

/** A dot of a colour at a point of the stage, its radius by the cell's side. */
export const dotFigure = (color: string, x: number, y: number, side: number): Drawn =>
  circle(`flat-dot ${color}`, x, y, dotRadius(side));
