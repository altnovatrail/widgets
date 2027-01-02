// Where the panel of dots lays a drawing of lines, in CSS pixels, from the scene and the width
// alone, top to bottom: the drawing, its points and lines scaled alike into the room the device
// gives it and centred, a sheet of squared paper the same drawing, a lattice of bands lattice.ts's
// lattice, a lattice of sticks sticks.ts's, a text of digits and signs symbols.ts's, a plane figure
// plane.ts's, a figure on squared paper squares.ts's, a sheet cut apart sheet.ts's, a triangle in
// its rectangle triangle.ts's, a ring of points ring.ts's, lines with angles
// marked angles.ts's, a picture of areas regionsLay.ts's, and over a figure to draw in one stroke its
// points stroke.ts's; past a hairline, the row of options of numbers, laid as line's box is, or of
// sums, each in a cell as wide as its words; and under it the room of the line of copies, where the
// scene keeps them. A lesson's step may hide the box or its things: a thing hidden leaves its cell
// empty, and the box hidden whole, or its lines hidden whole at the bottom, take no room unless the
// copies lie under them. Each piece the lines cut is laid with its shape, a polygon, the largest
// upright square it holds, where a finger taps it, and its outline as the widget protocol takes
// one; each stretch of a line with the band a mark is read against; each point with a square about
// it. The state changes nothing here: what it shades and chooses is showing.ts's, and the copies it
// keeps copies.ts's. Nothing here names the DOM.

import { fraction } from "../../cores/arith.js";
import { bandPart, sidePart } from "../../kinds/dots/bands.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { BOX_PART, boxHidden, pointPart, stretchPart } from "../../kinds/dots/parts.js";
import { piText } from "../../kinds/dots/pi.js";
import { cornersOf, type Point as Named } from "../../kinds/dots/pieces.js";
import { edgePart, innerPart, PLANE_PART, runPart } from "../../kinds/dots/plane.js";
import { PART_PART } from "../../kinds/dots/scaled.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { figurePart, JOINED_PART } from "../../kinds/dots/squares.js";
import { type Device, device } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import { type Box, boxAround, type Point } from "../frame.js";
import {
  BOX_EDGE,
  BOX_GAP,
  type BoxLaid,
  boxHairs,
  boxLayout,
  cellCentre,
  shownBox,
  thingCentre,
} from "../line/box.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { wordsWidth } from "../line/words.js";
import { layAngles } from "./angles.js";
import type { LaidAngles } from "./anglesForm.js";
import { band, innerSquare, pathOf, withinCorners } from "./geometry.js";
import { CHECK_SIZES, type LaidLattice, layLattice } from "./lattice.js";
import { type LaidPlane, layPlane } from "./plane.js";
import type { LaidRegions } from "./regionsForm.js";
import { layRegions } from "./regionsLay.js";
import { type LaidRing, layRing } from "./ring.js";
import { layRounds } from "./rounds.js";
import type { LaidRounds } from "./roundsForm.js";
import { type LaidSheet, laySheet } from "./sheet.js";
import { type LaidSquares, laySquares } from "./squares.js";
import { type LaidSticks, laySticks, laysOn, placeFigures, STICK_SIZES } from "./sticks.js";
import { type LaidStroke, layStroke, NODE, spacing } from "./stroke.js";
import { type LaidText, layText, movesOn, TEXT_MOST } from "./symbols.js";
import {
  bandLabel,
  cellLabel,
  edgeLabel,
  innerLabel,
  insideLabel,
  itemLabel,
  type Language,
  painted,
  pieceLabel,
  placeLabel,
  pointLabel,
  runLabel,
  said,
  sideLabel,
  spotLabel,
  stretchLabel,
  stripLabel,
  symbolLabel,
} from "./text.js";
import { type LaidTriangles, layTriangles } from "./triangle.js";
import type { LaidWithin } from "./withinPlane.js";

export { pathOf } from "./geometry.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The panel's room above the drawing and under its last section, and between two sections. */
  readonly top: number;
  readonly gap: number;
  /** The room the drawing is scaled into. */
  readonly room: { readonly width: number; readonly height: number };
  /**
   * The most height of a drawing of lines or of a sheet with a thing to tap under it: over the row
   * of options, and over the line of copies, where a tap on a piece is followed by one on a copy.
   */
  readonly over: { readonly options: number; readonly copies: number };
  /** A copy, and the most room between two of a line. */
  readonly copy: { readonly width: number; readonly height: number };
  readonly between: number;
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, the drawing
 * within 260 by 220 and a copy 44 by 36, six in a line; on an iPad the drawing within 480 by 400
 * and a copy 72 by 60. Over a thing to tap a drawing of large pieces is lower, so that both stand
 * in sight at once in the sheet of `app`, which shows about 230 under a statement on a phone and
 * 460 on an iPad.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 6,
    gap: 8,
    room: { width: 260, height: 220 },
    over: { options: 150, copies: 110 },
    copy: { width: 44, height: 36 },
    between: 8,
  },
  ipad: {
    top: 12,
    gap: 12,
    room: { width: 480, height: 400 },
    over: { options: 300, copies: 300 },
    copy: { width: 72, height: 60 },
    between: 12,
  },
};

/** The width of the band along a stretch that a mark is read against, and the side of a point's square. */
export const BAND = 12;
/** The least side of the square a piece holds for a finger to tap it. */
export const TARGET = 24;
/** The side of that square every piece keeps where a drawing is laid lower for the things under it. */
export const EASY = 44;
/** How far the panel keeps a part from its sides, and a line of copies from them. */
export const EDGE = 4;
/** The least room between two copies of a line, and the room between two lines of them. */
const LEAST_BETWEEN = 4;
const BETWEEN_LINES = 4;

/** A piece as it is laid. */
export interface LaidPiece {
  readonly number: number;
  /** Its corners, from the topmost, the leftmost of those, clockwise on the screen. */
  readonly shape: readonly Point[];
  readonly box: Box;
  /** Its shape as the widget protocol takes it: polygons of no more corners than it allows. */
  readonly outline: readonly (readonly Point[])[];
  /** The largest upright square it holds: where a finger taps it. */
  readonly square: Box;
}

/** A point of the drawing, with the square about it. */
export interface LaidPoint {
  readonly name: string;
  readonly at: Point;
  readonly box: Box;
}

/** A stretch of a line between two neighbouring points, with the band along it. */
export interface LaidStretch {
  readonly from: string;
  readonly to: string;
  readonly box: Box;
  readonly outline: readonly (readonly Point[])[];
}

/** A thing of the row of options in its cell: a number, or a sum by its ID. */
export interface LaidItem {
  readonly thing: number | string;
  readonly box: Box;
}

/** A sum of the row of options: its words, and the room its cell gives them, which they are squeezed into. */
export interface LaidSum {
  readonly words: Drawn;
  readonly room: number;
}

/** The type of a sum of the row of options, and the room each side of its words in its cell. */
export const SUM = { size: 16, pad: 8 } as const;

/**
 * The room of the line of copies: where its first place stands, a place's size, how far apart two
 * places and two lines stand, and how many places a line holds.
 */
export interface CopiesRoom {
  readonly x: number;
  readonly y: number;
  readonly size: { readonly width: number; readonly height: number };
  readonly pitch: number;
  readonly line: number;
  readonly across: number;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  /** The panel's height with one line of copies, where the scene keeps them. */
  readonly height: number;
  /**
   * That height as the scene lays it, which a layout grown to a state's copies or to a showing
   * keeps, so that it is grown again from the scene's own.
   */
  readonly base: number;
  /** The box round the drawing; null where the scene draws no point. */
  readonly drawn: Box | null;
  /** Each line through its points, as it is drawn. */
  readonly lines: readonly (readonly Point[])[];
  readonly pieces: readonly LaidPiece[];
  readonly points: readonly LaidPoint[];
  readonly stretches: readonly LaidStretch[];
  /**
   * Whether a tap shades a piece: the scene plays pick, and every piece holds a square a finger
   * taps at this width. Where one does not, none is a target, and the scene is solved with the pen.
   */
  readonly picks: boolean;
  /** The lattice of a scene of bands, its pegs and its bands; null on any other scene. */
  readonly lattice: LaidLattice | null;
  /**
   * Whether a tap checks a band: the scene plays check, and every band holds a square a finger
   * taps at this width. Where one does not, none is a target, as pieces are not.
   */
  readonly checks: boolean;
  /** The lattice of a scene of sticks, its places and its cells; null on any other scene. */
  readonly sticks: LaidSticks | null;
  /**
   * Whether a tap lays a stick: the scene plays lay, and every place's band holds a finger's
   * length at this width. Where one does not, none is a target, as pieces are not.
   */
  readonly lays: boolean;
  /** The text of a scene of digits, its symbols and their places; null on any other scene. */
  readonly text: LaidText | null;
  /**
   * Whether a tap lifts and moves a stick of the text: the scene plays move, and every place's
   * band holds a finger's length at this width. Where one does not, none is a target.
   */
  readonly moves: boolean;
  /** The plane figure of a scene of lengths, its sides and their words; null on any other scene. */
  readonly plane: LaidPlane | null;
  /** The figure on squared paper, its cells and the tray of the squares made; null on any other scene. */
  readonly squares: LaidSquares | null;
  /** The points and lines of a figure to draw in one stroke; null on any other scene. */
  readonly stroke: LaidStroke | null;
  /** The sheet cut apart, the triangles in their rectangles and the ring of points; null on others. */
  readonly sheet: LaidSheet | null;
  readonly triangles: LaidTriangles | null;
  readonly ring: LaidRing | null;
  /** The points and lines of a picture of angles, its arcs and its words; null on any other scene. */
  readonly angles: LaidAngles | null;
  /** The points, the lines and the areas of a picture of areas; null on any other scene. */
  readonly regions: LaidRegions | null;
  /** The figure or the line with half circles; null on any other scene. */
  readonly rounds: LaidRounds | null;
  /**
   * The row of options laid as line's is, and its things: numbers, or sums each in a cell as wide as its
   * words; null where the scene has none.
   */
  readonly box: BoxLaid | null;
  readonly items: readonly LaidItem[];
  /** The words of each sum of the box, or of each number with its π. */
  readonly sums: readonly LaidSum[];
  /** The room of the line of copies; null where the scene keeps none. */
  readonly copies: CopiesRoom | null;
  /**
   * What no state changes, in the order it is laid: the lines, or the pegs and the bands, or the
   * sticks the scene gives, and the hairlines.
   */
  readonly figures: readonly Drawn[];
  /** The numbers of the row of options, each a card in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
}

/** The box round polygons. */
const boxOf = (polygons: readonly (readonly Point[])[]): Box => boxAround(polygons.flat(), 0);

/** What the drawing lays: its box, and each of its points, lines, stretches and pieces. */
type Drawing = Pick<Layout, "drawn" | "lines" | "pieces" | "points" | "stretches">;

/**
 * The drawing from a height down, in the device's room; lower where a thing to tap lies under it,
 * as low as that asks, but only where its least piece, or the least room between two points of a
 * figure to draw, stays easy to tap and to tell from another. The discs of such a figure's points
 * stand within the room too.
 */
function layDrawing(scene: Scene, s: Sizes, width: number, top: number, disc: number): Drawing {
  const whole = drawingWithin(scene, s.room, width, top, disc);
  const keeps = scene.plays.has("keep");
  if (whole.drawn === null || (!keeps && scene.box.length === 0)) return whole;
  const height = keeps ? s.over.copies : s.over.options;
  if (height >= whole.drawn.height) return whole;
  const low = drawingWithin(scene, { ...s.room, height }, width, top, disc);
  const easy =
    low.pieces.every((piece) => piece.square.width >= EASY) &&
    (!scene.stroke || spacing(low.points) >= EASY);
  return easy ? low : whole;
}

/**
 * The drawing from a height down: the box round its points scaled into a room, no wider than the
 * panel leaves beside the bands of its outer lines, or the discs of its points, by how far one goes
 * from its middle, and centred; nothing where the scene draws no point.
 */
function drawingWithin(
  scene: Scene,
  room: Sizes["room"],
  width: number,
  top: number,
  disc: number,
): Drawing {
  const { points, byName, lines, stretches, pieces } = scene.drawing;
  if (points.length === 0) return { drawn: null, lines: [], pieces: [], points: [], stretches: [] };
  const round = boxAround(points, 0);
  // A panel too narrow for any drawing still lays one, a pixel wide, so that no stretch has no length.
  const wide = Math.max(
    1,
    Math.min(room.width - 2 * disc, width - 2 * EDGE - Math.max(BAND, 2 * disc)),
  );
  const high = room.height - 2 * disc;
  // A drawing of one line across or down has no height or no width, and is scaled by the other.
  const scale = Math.min(
    round.width === 0 ? Number.POSITIVE_INFINITY : wide / round.width,
    round.height === 0 ? Number.POSITIVE_INFINITY : high / round.height,
  );
  const left = (width - round.width * scale) / 2;
  const at = (p: Point): Point => ({
    x: left + (p.x - round.x) * scale,
    y: top + disc + (p.y - round.y) * scale,
  });
  const named = (name: string): Point => at(byName.get(name) as Named);
  return {
    drawn: {
      x: left - disc,
      y: top,
      width: round.width * scale + 2 * disc,
      height: round.height * scale + 2 * disc,
    },
    lines: lines.map((line) => line.map(named)),
    pieces: pieces.map((piece) => {
      const corners = cornersOf(piece.outline.map((name) => byName.get(name) as Named));
      const shape = corners.map(at);
      // The ears are cut in the scene's whole numbers, where a corner on a side is told exactly.
      const outline = withinCorners(corners).map((polygon) => polygon.map(at));
      return {
        number: piece.number,
        shape,
        box: boxOf([shape]),
        outline,
        square: innerSquare(shape),
      };
    }),
    points: points.map((p) => {
      const middle = at(p);
      return { name: p.name, at: middle, box: boxAround([middle], BAND / 2) };
    }),
    stretches: stretches.map((stretch) => {
      const outline = [band(named(stretch.from), named(stretch.to), BAND)];
      return { from: stretch.from, to: stretch.to, box: boxOf(outline), outline };
    }),
  };
}

/**
 * The room of a line of copies from a height down: as many places to a line as the panel holds
 * with the least room between them, spread over the line up to the most room between two, the
 * line centred.
 */
export function copiesRoom(s: Sizes, width: number, top: number): CopiesRoom {
  const room = Math.max(s.copy.width, width - 2 * BOX_EDGE);
  const across = Math.max(1, Math.floor((room + LEAST_BETWEEN) / (s.copy.width + LEAST_BETWEEN)));
  const between =
    across === 1 ? 0 : Math.min(s.between, (room - across * s.copy.width) / (across - 1));
  const line = across * s.copy.width + (across - 1) * between;
  return {
    x: (width - line) / 2,
    y: top,
    size: s.copy,
    pitch: s.copy.width + between,
    line: s.copy.height + BETWEEN_LINES,
    across,
  };
}

/**
 * The panel laid for the scene at a width, without the box or the things of it that a lesson's
 * step hides by their parts: each part shown lies where it would with nothing hidden. `hosted`, on a
 * child's task whose touches the host takes, no button that makes a move is laid, nor its room.
 */
export function layout(
  scene: Scene,
  width: number,
  hidden: readonly string[] = [],
  hosted = false,
): Layout {
  const on = device(width);
  const s = SIZES[on];
  const drawing = layDrawing(scene, s, width, s.top, scene.stroke ? NODE[on].radius : 0);
  const stroke = layStroke(scene, on, drawing.points);
  const figures: Drawn[] = drawing.lines.map((line) => path("line", pathOf(line, false)));
  const stamps: Stamp[] = [];
  const { drawn } = drawing;
  const lattice = layLattice(
    scene,
    { room: s.room, edge: EDGE, band: BAND, check: CHECK_SIZES[on] },
    width,
    s.top,
  );
  if (lattice !== null) {
    const { peg, dot } = CHECK_SIZES[on];
    const look = lattice.look === "pegs" ? "peg" : "dot";
    figures.push(
      ...lattice.pegs.map((p) => circle(look, p.x, p.y, look === "peg" ? peg : dot)),
      ...lattice.bands.map((b) => path(`band ${b.color}`, pathOf(b.corners, true))),
    );
  }
  const sticks = laySticks(
    scene,
    { room: s.room, edge: EDGE, sizes: STICK_SIZES[on] },
    width,
    s.top,
  );
  if (sticks !== null) {
    figures.push(
      ...sticks.places.filter((p) => p.given).flatMap((p) => placeFigures(sticks, p, true)),
    );
  }
  const text = layText(
    scene,
    { room: s.room, edge: EDGE, most: TEXT_MOST[on], thick: STICK_SIZES[on].thick },
    width,
    s.top,
  );
  const plane = layPlane(scene, on, { edge: EDGE, target: TARGET }, width, s.top);
  if (plane !== null) figures.push(...plane.figures);
  const squares = laySquares(scene, on, { room: s.room, edge: EDGE, target: TARGET }, width, s.top);
  if (squares !== null) figures.push(...squares.figures);
  const sheet = laySheet(scene, on, EDGE, width, s.top, hosted);
  const triangles = layTriangles(scene, on, EDGE, width, s.top, hosted);
  const ring = layRing(scene, on, EDGE, width, s.top);
  // A scene has one picture: the drawing of its lines, or one of the others.
  const angles = layAngles(scene, on, EDGE, width, s.top);
  const regions = layRegions(scene, on, EDGE, width, s.top);
  const rounds = layRounds(scene, on, EDGE, width, s.top, hosted);
  const figured = [sheet, triangles, ring, angles, regions, rounds];
  const picture = [lattice, sticks, text, plane, squares, ...figured].find((one) => one !== null);
  let bottom = picture?.bottom ?? (drawn === null ? 0 : drawn.y + drawn.height);
  // The room between the drawing and what lies under it, and under the last section: the box
  // keeps its own.
  const under = drawn !== null || picture ? s.gap : 0;
  let after = s.top;
  let box: BoxLaid | null = null;
  const items: LaidItem[] = [];
  const sums: LaidSum[] = [];
  // Copies are of a drawing's pieces: the kind refuses keep on a scene that draws no point.
  const keeps = drawn !== null && scene.plays.has("keep");
  const things = thingsShown(scene);
  // So many π is short: the answer's frame within its cell still goes round it.
  const pad = scene.rounds === null ? SUM.pad : SUM.pad + 5;
  const worded = things.some((thing) => typeof thing === "string");
  const veiled = boxHidden(scene, hidden);
  const shows = (i: number) => !veiled.whole && !veiled.members.has(boxPart(thingOf(scene, i)));
  if (things.length > 0) {
    const laid = boxLayout(
      things.length,
      width,
      bottom + under,
      !worded
        ? undefined
        : things.map((shown, index) => ({
            index,
            width: Math.ceil(wordsWidth(String(shown), SUM.size) + 2 * pad),
          })),
    );
    // The copies under the box keep their place, so the box keeps its room whole above them.
    box = keeps ? (veiled.whole ? null : laid) : shownBox(laid, shows);
    if (box !== null) {
      figures.push(...boxHairs(box, "hair", shows));
      bottom = box.bottom;
      after = 0;
    } else if (keeps) {
      // The box hidden whole keeps its room above the copies, parted from the drawing by their
      // own hairline where the box's would lie.
      figures.push(copiesRule(laid.rule.y, width));
      bottom = laid.bottom;
      after = 0;
    }
    for (const [i, shown] of things.entries()) {
      if (!shows(i)) continue;
      const cell = laid.cells[i] as Box;
      items.push({ thing: thingOf(scene, i), box: cell });
      if (worded) {
        const at = cellCentre(cell);
        sums.push({
          words: words("sum", at.x, at.y, SUM.size, String(shown)),
          room: cell.width - 2 * SUM.pad,
        });
      } else {
        stamps.push({
          look: "thing",
          box: boxAround([thingCentre(laid, i)], laid.size / 2),
          figures: thingFigures({ card: shown as number, dots: false }),
        });
      }
    }
  }
  let copies: CopiesRoom | null = null;
  if (keeps) {
    if (things.length === 0) {
      // No box parts the copies from the drawing, so a hairline of their own does, where the
      // box's would lie.
      const rule = bottom + under + BOX_GAP;
      figures.push(copiesRule(rule, width));
      bottom = rule + BOX_GAP;
    }
    copies = copiesRoom(s, width, bottom);
    bottom += s.copy.height;
    after = s.top;
  }
  return {
    device: on,
    width,
    height: bottom + after,
    base: bottom + after,
    ...drawing,
    picks: scene.plays.has("pick") && drawing.pieces.every((piece) => piece.square.width >= TARGET),
    lattice,
    checks:
      lattice !== null &&
      scene.plays.has("check") &&
      lattice.bands.every((b) => b.square.width >= TARGET),
    sticks,
    lays: sticks !== null && scene.plays.has("lay") && laysOn(sticks),
    text,
    moves: movesOn(scene, text),
    plane,
    squares,
    stroke,
    sheet,
    triangles,
    ring,
    angles,
    regions,
    rounds,
    box,
    items,
    sums,
    copies,
    figures,
    stamps,
  };
}

/**
 * The things of the row of options as its cells show them: sums in words, a number, or so many π on
 * a line of half circles.
 */
function thingsShown({ sums, box, rounds }: Scene): readonly (number | string)[] {
  if (sums.length > 0) return sums.map(({ sum }) => shownSum(sum));
  return rounds?.of === "halves" ? box.map((number) => piText(fraction(number))) : box;
}

/** The thing of the row of options at an index: a sum by its ID, or a number. */
const thingOf = (scene: Scene, i: number): number | string =>
  scene.sums[i]?.id ?? (scene.box[i] as number);

/** The hairline that parts the line of copies from the drawing where no box shown does. */
const copiesRule = (y: number, width: number): Drawn =>
  rect("hair", BOX_EDGE + 7, y - 0.5, width - 2 * (BOX_EDGE + 7), 1);

/**
 * How a thing of the box is said: a number as it is, a sum, or so many π, as its cell writes it.
 */
function itemShown(l: Pick<Layout, "items" | "sums">, thing: number | string): number | string {
  const i = l.items.findIndex((item) => item.thing === thing);
  const sum = l.sums[i];
  return sum?.words.el === "text" ? sum.words.text : thing;
}

/** A sum as its cell writes it: its minus the sign of arithmetic, not the hyphen the text holds. */
export const shownSum = (sum: string): string => sum.replaceAll("-", "−");

/** A part as the panel reports it before a state: its ID, its label, its box and its outline. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
  readonly outline?: readonly (readonly Point[])[];
}

/**
 * The parts within a plane figure: the part of it named, each rectangle inside and each strip of
 * the path.
 */
const withinParts = (within: LaidWithin, lang: Language): PanelPart[] => [
  ...(within.part === null
    ? []
    : [
        {
          id: PART_PART,
          label: said(lang).planePart,
          box: boxOf([within.part]),
          outline: [within.part],
        },
      ]),
  ...within.inside.map((one) => ({
    id: one.id,
    label: insideLabel(one.number, lang),
    box: one.box,
  })),
  ...(within.path?.strips ?? []).map(({ id, strip, box }) => ({
    id,
    label: stripLabel(strip, lang),
    box,
  })),
];

/**
 * Every part no state adds, in its order, with its label in the text language: the pieces, each
 * with its outline; the points; the stretches of the lines, each with its band; each band with its
 * shape as its outline, and its sides, each with its band; each stick and empty place by its name,
 * with its band as its outline, and each cell of the lattice; each symbol of a text, and each of
 * its places with its band; the plane figure with its shape as its outline, and each of its sides,
 * those of the edge and then those inside it, with the band a finger taps it in, and each run of
 * sides with its length, the part of it the scene names, the rectangles inside it and the strips of
 * the path; each figure on squared paper with its shape, each cell of its sheet, one the figure
 * takes half of with that half as its outline, and the tray of the squares made; the row of options
 * and its things. The line of copies and its places are copies.ts's; the parts of a sheet, a triangle,
 * a ring and a picture of angles, of areas or of half circles, which move or say more with the
 * state, come between the picture's and the row's, by showing.ts.
 */
export const panelParts = (l: Layout, lang: Language): PanelPart[] => [
  ...pictureParts(l, lang),
  ...boxParts(l, lang),
];

/** Those of them the picture lays. */
export function pictureParts(l: Layout, lang: Language): PanelPart[] {
  const look = l.lattice?.look ?? "pegs";
  return [
    ...l.pieces.map((piece) => ({
      id: piecePart(piece.number),
      label: pieceLabel(piece.number, lang),
      box: piece.box,
      outline: piece.outline,
    })),
    ...(l.stroke?.nodes ?? l.points).map((point) => ({
      id: pointPart(point.name),
      label: pointLabel(point.name, lang),
      box: point.box,
    })),
    ...l.stretches.map((stretch) => ({
      id: stretchPart(stretch.from, stretch.to),
      label: stretchLabel(stretch.from, stretch.to, lang),
      box: stretch.box,
      outline: stretch.outline,
    })),
    ...(l.lattice?.bands ?? []).flatMap((b) => {
      const label = bandLabel(b.color, look, lang);
      return [
        { id: bandPart(b.id), label, box: b.box, outline: [b.corners] },
        ...b.sides.map((side) => ({
          id: sidePart(b.id, side.number),
          label: sideLabel(label, side.number, lang),
          box: side.box,
          outline: side.outline,
        })),
      ];
    }),
    ...(l.sticks?.places ?? []).map((place) => ({
      id: place.name,
      label: placeLabel(place.name, place.given, lang),
      box: place.box,
      outline: [place.band],
    })),
    ...(l.sticks?.cells ?? []).map((cell) => ({
      id: cell.id,
      label: cellLabel(cell.id, lang),
      box: cell.box,
    })),
    ...(l.text?.symbols ?? []).flatMap((symbol) => [
      {
        id: symbol.id,
        label: symbolLabel(symbol.id, symbol.number !== null, lang),
        box: symbol.box,
      },
      ...symbol.spots.map((spot) => ({
        id: spot.part,
        label: spotLabel(spot.part, spot.given, lang),
        box: spot.box,
        outline: spot.outline,
      })),
    ]),
    ...(l.plane === null
      ? []
      : [
          {
            id: PLANE_PART,
            label: said(lang).figure,
            box: l.plane.box,
            outline: [l.plane.corners],
          },
          ...l.plane.edges.map((edge) => ({
            id: edgePart(edge.number),
            label: edgeLabel(edge.number, lang),
            box: edge.box,
            outline: [edge.band],
          })),
          ...l.plane.inner.map((side) => ({
            id: innerPart(side.number),
            label: innerLabel(side.number, lang),
            box: side.box,
            outline: [side.band],
          })),
          ...l.plane.runs.map((run) => ({
            id: runPart(run.number),
            label: runLabel(run.sides, lang),
            box: run.box,
          })),
          ...withinParts(l.plane.within, lang),
        ]),
    ...(l.squares === null
      ? []
      : [
          ...l.squares.shapes.map((shape) => ({
            id: figurePart(shape.number),
            label: painted(`${said(lang).figure} ${shape.number}`, shape.color, lang),
            box: shape.box,
            outline: [shape.corners],
          })),
          ...l.squares.cells.map((cell) => ({
            id: cell.id,
            label: cellLabel(cell.id, lang),
            box: cell.box,
            ...(cell.half === undefined ? {} : { outline: [cell.half] }),
          })),
          ...(l.squares.tray === null
            ? []
            : [{ id: JOINED_PART, label: said(lang).tray, box: l.squares.tray.box }]),
        ]),
  ];
}

/** The row of options and its things, the last of the parts no state adds. */
export function boxParts(l: Pick<Layout, "box" | "items" | "sums">, lang: Language): PanelPart[] {
  return [
    ...(l.box === null ? [] : [{ id: BOX_PART, label: said(lang).options, box: l.box.box }]),
    ...l.items.map((item) => ({
      id: boxPart(item.thing),
      label: itemLabel(itemShown(l, item.thing), lang),
      box: item.box,
    })),
  ];
}
