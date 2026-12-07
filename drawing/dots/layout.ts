// Where the panel of dots lays a drawing of lines, in CSS pixels, from the scene and the width
// alone, top to bottom: the drawing, its points and lines scaled alike into the room the device
// gives it and centred, a sheet of squared paper the same drawing, a lattice of bands lattice.ts's
// lattice, a lattice of sticks sticks.ts's; past a hairline, Pip's box of
// numbers, laid as line's box is; and under it the room of the line of copies, where the scene
// keeps them. Each piece the lines cut is laid with its shape, a polygon, the largest upright
// square it holds, where a finger taps it, and its outline as the widget protocol takes one; each
// stretch of a line with the band a mark is read against; each point with a square about it. The
// state changes nothing here: what it shades and chooses is showing.ts's, and the copies it keeps
// copies.ts's. Nothing here names the DOM.

import { bandPart, sidePart } from "../../kinds/dots/bands.js";
import type { Scene } from "../../kinds/dots/kind.js";
import { cornersOf, type Point as Named } from "../../kinds/dots/pieces.js";
import { boxPart, piecePart } from "../../kinds/dots/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { BOX_EDGE, BOX_GAP, type BoxLaid, boxHairs, boxLayout, thingCentre } from "../line/box.js";
import { circle, type Drawn, path, rect } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { band, innerSquare, withinCorners } from "./geometry.js";
import { CHECK_SIZES, type LaidLattice, layLattice } from "./lattice.js";
import { type LaidSticks, laySticks, laysOn, placeFigures, STICK_SIZES } from "./sticks.js";
import {
  bandLabel,
  cellLabel,
  itemLabel,
  type Language,
  pieceLabel,
  placeLabel,
  pointLabel,
  said,
  sideLabel,
  stretchLabel,
} from "./text.js";

/** The parts of the panel beside a piece, a number of the box and the copies, which the kind names. */
export const pointPart = (name: string): string => `point:${name}`;
export const stretchPart = (from: string, to: string): string => `seg:${from}-${to}`;
export const BOX_PART = "box";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** The panel's room above the drawing and under its last section, and between two sections. */
  readonly top: number;
  readonly gap: number;
  /** The room the drawing is scaled into. */
  readonly room: { readonly width: number; readonly height: number };
  /** A copy, and the most room between two of a line. */
  readonly copy: { readonly width: number; readonly height: number };
  readonly between: number;
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, the drawing
 * within 260 by 220 and a copy 44 by 36, six in a line; on an iPad the drawing within 480 by 400
 * and a copy 72 by 60.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    top: 6,
    gap: 8,
    room: { width: 260, height: 220 },
    copy: { width: 44, height: 36 },
    between: 8,
  },
  ipad: {
    top: 12,
    gap: 12,
    room: { width: 480, height: 400 },
    copy: { width: 72, height: 60 },
    between: 12,
  },
};

/** The width of the band along a stretch that a mark is read against, and the side of a point's square. */
export const BAND = 12;
/** The least side of the square a piece holds for a finger to tap it. */
export const TARGET = 24;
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

/** A number of Pip's box in its cell. */
export interface LaidItem {
  readonly number: number;
  readonly box: Box;
}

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
  /**
   * Pip's box of numbers laid as line's is, and its numbers; null where the scene has none, and
   * where its box holds sums, which stand beside digits laid with sticks and are not laid here.
   */
  readonly box: BoxLaid | null;
  readonly items: readonly LaidItem[];
  /** The room of the line of copies; null where the scene keeps none. */
  readonly copies: CopiesRoom | null;
  /**
   * What no state changes, in the order it is laid: the lines, or the pegs and the bands, or the
   * sticks the scene gives, and the hairlines.
   */
  readonly figures: readonly Drawn[];
  /** The numbers of Pip's box, each a card in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
}

// A hundredth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): string => String(Math.round(value * 100) / 100);

/** The path through points, closed where it is a shape. */
export const pathOf = (points: readonly Point[], closed: boolean): string =>
  `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")}${closed ? " Z" : ""}`;

/** The box round polygons. */
const boxOf = (polygons: readonly (readonly Point[])[]): Box => boxAround(polygons.flat(), 0);

/** What the drawing lays: its box, and each of its points, lines, stretches and pieces. */
type Drawing = Pick<Layout, "drawn" | "lines" | "pieces" | "points" | "stretches">;

/**
 * The drawing from a height down: the box round its points scaled into the device's room, no wider
 * than the panel leaves beside the bands of its outer lines, and centred; nothing where the scene
 * draws no point.
 */
function layDrawing(scene: Scene, s: Sizes, width: number, top: number): Drawing {
  const { points, byName, lines, stretches, pieces } = scene.drawing;
  if (points.length === 0) return { drawn: null, lines: [], pieces: [], points: [], stretches: [] };
  const round = boxAround(points, 0);
  // A panel too narrow for any drawing still lays one, a pixel wide, so that no stretch has no length.
  const wide = Math.max(1, Math.min(s.room.width, width - 2 * EDGE - BAND));
  // A drawing of one line across or down has no height or no width, and is scaled by the other.
  const scale = Math.min(
    round.width === 0 ? Number.POSITIVE_INFINITY : wide / round.width,
    round.height === 0 ? Number.POSITIVE_INFINITY : s.room.height / round.height,
  );
  const left = (width - round.width * scale) / 2;
  const at = (p: Point): Point => ({
    x: left + (p.x - round.x) * scale,
    y: top + (p.y - round.y) * scale,
  });
  const named = (name: string): Point => at(byName.get(name) as Named);
  return {
    drawn: { x: left, y: top, width: round.width * scale, height: round.height * scale },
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

/** The panel laid for the scene at a width. */
export function layout(scene: Scene, width: number): Layout {
  const on = device(width);
  const s = SIZES[on];
  const drawing = layDrawing(scene, s, width, s.top);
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
  let bottom = lattice?.bottom ?? sticks?.bottom ?? (drawn === null ? 0 : drawn.y + drawn.height);
  // The room between the drawing and what lies under it, and under the last section: the box
  // keeps its own.
  const under = drawn === null && lattice === null && sticks === null ? 0 : s.gap;
  let after = s.top;
  let box: BoxLaid | null = null;
  let items: LaidItem[] = [];
  if (scene.box.length > 0) {
    box = boxLayout(scene.box.length, width, bottom + under);
    figures.push(...boxHairs(box, "hair"));
    const laid = box;
    items = scene.box.map((number, i) => {
      const middle = thingCentre(laid, i);
      stamps.push({
        look: "thing",
        box: boxAround([middle], laid.size / 2),
        figures: thingFigures({ card: number, dots: false }),
      });
      return { number, box: laid.cells[i] as Box };
    });
    bottom = box.bottom;
    after = 0;
  }
  let copies: CopiesRoom | null = null;
  // Copies are of a drawing's pieces: the kind refuses keep on a scene that draws no point.
  if (drawn !== null && scene.plays.has("keep")) {
    if (box === null) {
      // No box parts the copies from the drawing, so a hairline of their own does, where the
      // box's would lie.
      const rule = bottom + under + BOX_GAP;
      figures.push(rect("hair", BOX_EDGE + 7, rule - 0.5, width - 2 * (BOX_EDGE + 7), 1));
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
    box,
    items,
    copies,
    figures,
    stamps,
  };
}

/** A part as the panel reports it before a state: its ID, its label, its box and its outline. */
export interface PanelPart {
  readonly id: string;
  readonly label: string;
  readonly box: Box;
  readonly outline?: readonly (readonly Point[])[];
}

/**
 * Every part no state adds, in its order, with its label in the interface language: the pieces,
 * each with its outline; the points; the stretches of the lines, each with its band; each band
 * with its shape as its outline, and its sides, each with its band; each stick and empty place by
 * its name, with its band as its outline, and each cell of the lattice; Pip's box and its numbers. The
 * line of copies and its places are copies.ts's.
 */
export function panelParts(l: Layout, lang: Language): PanelPart[] {
  const look = l.lattice?.look ?? "pegs";
  return [
    ...l.pieces.map((piece) => ({
      id: piecePart(piece.number),
      label: pieceLabel(piece.number, lang),
      box: piece.box,
      outline: piece.outline,
    })),
    ...l.points.map((point) => ({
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
    ...(l.box === null ? [] : [{ id: BOX_PART, label: said(lang).pip, box: l.box.box }]),
    ...l.items.map((item) => ({
      id: boxPart(item.number),
      label: itemLabel(item.number, lang),
      box: item.box,
    })),
  ];
}
