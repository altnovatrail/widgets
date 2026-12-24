// A net drawn in CSS pixels: its six squares flat on the sheet, each with its picture or its colour
// and that colour's mark, and beside it the cube its squares fold into. The cube shows its top, its
// front and its right joined, and its bottom, its back and its left, which a cube hides, pulled off
// it along dashed lines; a face no square has come to yet is a dashed place. The square on the table
// is tinted, a square folded is faded on the sheet, and two squares that land on one face are ringed
// on the sheet and on the cube, as no net does. A picture stands upright on any face: it names its
// square, and which way it would turn is not shown. The shapes and the cubes of the row of options
// are drawn here too. Nothing here names the DOM.

import type { Color } from "../../kinds/line/things.js";
import {
  type CubeFace,
  cubeFaces,
  foldingOf,
  type Net,
  type NetSquare,
  netPart,
  type Painted,
  type Shape,
  type SquareLook,
} from "../../kinds/solids/net.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
import { colourMark, paint, thingFigures } from "../line/thing.js";
import { corners, polygon, projector } from "./building.js";
import type { Sizes } from "./sizes.js";

/** A thing's figures, scaled to their box, told from a figure drawn where it lies. */
export interface LaidStamp extends Stamp {
  readonly el: "stamp";
}

/** A figure of the panel: one drawn where it lies, or a thing's, scaled to its box. */
export type Figure = Drawn | LaidStamp;

/** Figures already in the panel's pixels, laid as a thing's, whose look paints its colours. */
const inPixels = (figures: readonly Drawn[], look = "thing"): LaidStamp => ({
  el: "stamp",
  look,
  box: { x: 0, y: 0, width: 100, height: 100 },
  figures,
});

const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

/**
 * What a square shows, on the sheet or on a face of the cube: its colour over the whole of it with
 * the colour's mark, or its picture upright in its middle, as large as the side given.
 */
function lookOf(
  look: SquareLook,
  points: readonly Point[],
  side: number,
  faded: boolean,
): LaidStamp[] {
  if (look === null) return [];
  const { x, y } = middleOf(points);
  const group = faded ? "thing folded" : "thing";
  if ("color" in look) {
    const { color } = look;
    return [
      inPixels([polygon(paint(color), points), ...colourMark(color, x, y, side / 100)], group),
    ];
  }
  const box = { x: x - side / 2, y: y - side / 2, width: side, height: side };
  return [{ el: "stamp", look: group, box, figures: thingFigures(look) }];
}

/** What a square of the net shows as a thing of the row of options, in its cell. */
export function looked(look: SquareLook, cell: Box, pad: number): Figure[] {
  const side = Math.min(cell.width, cell.height) - 2 * pad - 2;
  const at = { x: cell.x + (cell.width - side) / 2, y: cell.y + (cell.height - side) / 2 };
  const box = { ...at, width: side, height: side };
  return [
    rect("net-square", box.x, box.y, side, side),
    ...lookOf(look, quad(box), side * 0.78, false),
    rect("net-edge", box.x, box.y, side, side),
  ];
}

const quad = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

/** How far a ring lies within the square or the face it rings. */
const RING_IN = 2;

/** A square of the sheet as laid, with what it shows and where the state has put it. */
export interface LaidSquare {
  readonly id: string;
  readonly square: NetSquare;
  readonly box: Box;
  /** The face it stands on: its own once it is folded, and the bottom's; null while it lies flat. */
  readonly face: CubeFace | null;
  /** Whether it stands on a face another square stands on too. */
  readonly twice: boolean;
}

export interface LaidNet {
  readonly box: Box;
  readonly squares: readonly LaidSquare[];
  readonly figures: readonly Figure[];
}

/** The look of the shade over a face that turns from the light: the right side darker than the front. */
const shadeOf = (face: "front" | "right") => (face === "front" ? "shade" : "shade right");

/** The size a net takes on the sheet. */
export const netSize = (net: Shape, s: Sizes) => ({
  width: net.columns * s.netSquare,
  height: net.rows * s.netSquare,
});

/** The net on the sheet from its top left corner, with the squares folded. */
export function layNet(net: Net, folded: readonly string[], s: Sizes, at: Point): LaidNet {
  const side = s.netSquare;
  const faces = foldingOf(net)?.faces ?? [];
  const stands = (square: NetSquare) => square.id === net.bottom || folded.includes(square.id);
  const on = net.squares.flatMap((square, i) => (stands(square) ? [faces[i]] : []));
  const squares = net.squares.map((square, i): LaidSquare => {
    const face = stands(square) ? (faces[i] ?? null) : null;
    return {
      id: netPart(square.id),
      square,
      box: {
        x: at.x + square.column * side,
        y: at.y + square.row * side,
        width: side,
        height: side,
      },
      face,
      twice: face !== null && on.filter((f) => f === face).length > 1,
    };
  });
  const figures = squares.flatMap(({ square, box, face }): Figure[] => {
    const up = folded.includes(square.id);
    const look = square.id === net.bottom ? " on-table" : up ? " folded" : "";
    return [
      rect(`net-square${look}`, box.x, box.y, box.width, box.height),
      ...lookOf(square.look, quad(box), side * 0.78, up && face !== null),
      rect(`net-edge${look}`, box.x, box.y, box.width, box.height),
    ];
  });
  const rings = squares.flatMap(({ box, twice }) =>
    twice
      ? [
          rect(
            "ring",
            box.x + RING_IN,
            box.y + RING_IN,
            box.width - 2 * RING_IN,
            box.height - 2 * RING_IN,
          ),
        ]
      : [],
  );
  return { box: { ...at, ...netSize(net, s) }, squares, figures: [...figures, ...rings] };
}

/** How far the cube beside the sheet reaches back, across and up, per its edge. */
const BACK = 0.6;

/** The cube beside the sheet: its faces' corners from the top left of its room, and the room. */
function foldFaces(s: Sizes, at: Point) {
  const e = s.foldEdge;
  const d = BACK * e;
  const g = s.foldGap;
  // The front's top left corner: the left face stands off at its left, the back over it at its right.
  const x = at.x + d + g;
  const y = at.y + d + e + g;
  const left = d + g;
  const back = e + g;
  const move = (points: readonly Point[], dx: number, dy: number) =>
    points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  const front = quad({ x, y, width: e, height: e });
  const sheared = (from: Point, to: Point): Point[] => [
    from,
    { x: from.x + d, y: from.y - d },
    { x: to.x + d, y: to.y - d },
    to,
  ];
  const [tl, tr, br, bl] = front as [Point, Point, Point, Point];
  const faces: Record<CubeFace, Point[]> = {
    front,
    top: sheared(tl, tr),
    right: sheared(tr, br),
    left: move(sheared(tl, bl), -left, 0),
    bottom: move(sheared(bl, br), 0, left),
    back: move(move(front, d, -d), back, -back),
  };
  const from = (p: Point, dx: number, dy: number): [Point, Point] => [
    p,
    { x: p.x + dx, y: p.y + dy },
  ];
  // Each from a corner of the cube in sight to the same corner of the face pulled off it.
  const lines = [
    from(bl, -left, 0),
    from({ x: tl.x + d, y: tl.y - d }, -left, 0),
    from(bl, 0, left),
    from({ x: br.x + d, y: br.y - d }, 0, left),
    from({ x: tl.x + d, y: tl.y - d }, back, -back),
    from({ x: br.x + d, y: br.y - d }, back, -back),
  ];
  return { faces, lines, box: { ...at, ...foldSize(s) } };
}

/** The room the cube beside the sheet takes. */
export function foldSize(s: Sizes): { readonly width: number; readonly height: number } {
  const side = 2 * (s.foldEdge * (1 + BACK) + s.foldGap);
  return { width: side, height: side };
}

/** A face of the cube as laid: the squares that stand on it, none for one still open. */
export interface LaidFoldFace {
  readonly face: CubeFace;
  readonly squares: readonly NetSquare[];
}

export interface LaidFold {
  readonly box: Box;
  readonly faces: readonly LaidFoldFace[];
  readonly figures: readonly Figure[];
}

/** The cube the squares folded so far make, from its room's top left corner. */
export function layFold(net: LaidNet, s: Sizes, at: Point): LaidFold {
  const { faces, lines, box } = foldFaces(s, at);
  const on = cubeFaces.map((face) => ({
    face,
    squares: net.squares.flatMap((q) => (q.face === face ? [q.square] : [])),
  }));
  const d = BACK * s.foldEdge;
  const figures = on.flatMap(({ face, squares }): Figure[] => {
    const points = faces[face];
    const [first] = squares;
    if (first === undefined) return [polygon("fold-open", points)];
    const flat = face === "front" || face === "back";
    const shade = face === "front" || face === "right" ? [polygon(shadeOf(face), points)] : [];
    return [
      polygon("fold-face", points),
      ...lookOf(first.look, points, flat ? s.foldEdge * 0.78 : d * 0.84, false),
      ...shade,
      polygon("fold-edge", points),
      ...(squares.length > 1 ? [polygon("ring", points)] : []),
    ];
  });
  const guides = lines.map(([a, b]) => polygon("fold-line", [a, b]));
  return { box, faces: on, figures: [...guides, ...figures] };
}

/** A shape of the row of options, its squares at a side, from its top left corner. */
export const shapeFigures = (shape: Shape, side: number, at: Point): Drawn[] =>
  shape.squares.map(({ column, row }) =>
    rect("net-square shape", at.x + column * side, at.y + row * side, side, side),
  );

/** How large a cube of the row of options is, by its edge: as a cube of a building is drawn. */
export const PAINTED_UNIT = { width: 1.5, height: 1.5 };

/**
 * A cube's edge in its cell, at most the edge given: as large as fits, the letter in the corner its
 * top leaves empty, up and to the left of the slant from the front's corner to the back's.
 */
export function paintedEdge(most: number, cell: Box, pad: number, letter: Box | null): number {
  const room = Math.min(cell.width, cell.height) - 2 * pad;
  const edge = Math.min(most, room / PAINTED_UNIT.width);
  if (letter === null) return edge;
  const corner = letter.x + letter.width - cell.x + (letter.y + letter.height - cell.y);
  return Math.min(edge, (cell.width + cell.height) / 2 - corner);
}

/** A cube of the row of options by its three colours, each with its mark, at an edge. */
export function paintedFigures(painted: Painted, edge: number, at: Point): Figure[] {
  const project = projector(edge, at.x + edge / 2, at.y + edge);
  const cube = { x: 0, y: 0, z: 0 };
  return (["top", "front", "right"] as const).flatMap((face): Figure[] => {
    const points = corners(cube, face, project);
    const color: Color = painted[face];
    const side = face === "front" ? edge * 0.9 : edge * 0.5;
    return [
      ...lookOf({ color }, points, side, false),
      ...(face === "top" ? [] : [polygon(shadeOf(face), points)]),
      polygon("fold-edge", points),
    ];
  });
}
