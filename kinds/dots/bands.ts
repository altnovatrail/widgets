// The shapes on pegs or on dot paper of a scene of dots: a lattice of pegs, so many across and
// down, and the bands stretched on it, each a closed line of its colour round the pegs it turns
// at, in order round it. A band is a triangle, a square or a rectangle by its corners, a square on
// its corner too and a square a rectangle as well. What a band checked lays — each side's steps
// from peg to peg, the corners that are square and the first side or corner that breaks the shape
// counted — is worked out here, in whole numbers, for the panel to draw. The module finds no answer: what a goal counts is counted beside it.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { idPattern, colors as lineColors, maxIdLength } from "../line/things.js";
import {
  crosses,
  fits,
  inside,
  type Place,
  type Shape,
  shapeOf,
  turn,
  twiceArea,
} from "./pieces.js";

/**
 * The fewest and the most pegs of a lattice across or down: the most are the rows of points of
 * the largest sheet of squared paper.
 */
export const minPegs = 2;
export const maxPegs = 13;

/** How a lattice looks: pegs with rubber bands round them, or dot paper with shapes drawn on it. */
export const looks = ["pegs", "dots"] as const;
export type Look = (typeof looks)[number];

/** The most bands of a scene: each has a colour of its own. */
export const maxBands = 6;

/** The fewest and the most corners of a band: a house has five, an arrow seven. */
export const minCorners = 3;
export const maxCorners = 8;

/** The colours of a band: a bead's of a line but white, which no line on a sheet shows. */
export const bandColors = lineColors.filter(
  (color): color is Exclude<(typeof lineColors)[number], "white"> => color !== "white",
);
export type BandColor = (typeof bandColors)[number];

/** The colours a figure is painted in, which its statement names it by: a band's, and gray. */
export const figureColors = [...bandColors, "gray"] as const;
export type FigureColor = (typeof figureColors)[number];

/** The colour a scene paints a figure in, null where it names none; undefined with its error added where it is none of them. */
export const readFigureColor = (
  members: Readonly<Record<string, unknown>>,
  at: string,
  errors: SceneError[],
): FigureColor | null | undefined =>
  Object.hasOwn(members, "color")
    ? (string(
        members.color,
        pointer(at, "color"),
        errors,
        figureColors,
        `one of ${figureColors.join(", ")}`,
      ) as FigureColor | undefined)
    : null;

export interface Lattice {
  /** How many pegs across and down: a peg is `[x, y]`, from 0 at the left and at the top. */
  readonly across: number;
  readonly down: number;
  readonly look: Look;
}

/** A band: the pegs it turns at, in the scene's order round it, from its first corner. */
export interface Band {
  readonly id: string;
  readonly color: BandColor;
  readonly corners: readonly Place[];
}

/** The part of a band, and of its side by its number, from 1 at the band's first corner. */
export const bandPart = (id: string): string => `band-${id}`;
export const sidePart = (id: string, side: number): string => `${bandPart(id)}:${side}`;

/** Whether two stretches share a place: they cross, or an end of one lies on the other. */
export function meet(a: Place, b: Place, c: Place, d: Place): boolean {
  const on = (p: Place, from: Place, to: Place): boolean =>
    turn(from, to, p) === 0 &&
    (p.x - from.x) * (to.x - p.x) >= 0 &&
    (p.y - from.y) * (to.y - p.y) >= 0;
  return crosses(a, b, c, d) || on(c, a, b) || on(d, a, b) || on(a, c, d) || on(b, c, d);
}

/** The sides of a band or of any polygon, each from a corner to the next round it. */
export const sidesOf = (corners: readonly Place[]): (readonly [Place, Place])[] =>
  corners.map((from, i) => [from, corners[(i + 1) % corners.length] as Place] as const);

function readLattice(value: unknown, errors: SceneError[]): Lattice | undefined {
  const lattice = object(value, "/lattice", errors, ["across", "down", "look"]);
  if (lattice === undefined) return undefined;
  const across = integer(lattice.across, "/lattice/across", errors, minPegs, maxPegs);
  const down = integer(lattice.down, "/lattice/down", errors, minPegs, maxPegs);
  const look = string(lattice.look, "/lattice/look", errors, looks, `one of ${looks.join(", ")}`);
  return across === undefined || down === undefined || look === undefined
    ? undefined
    : { across, down, look: look as Look };
}

/** The corners of a band, each a peg of the lattice it turns at; a lattice not read holds any peg. */
function readCorners(
  value: unknown,
  path: string,
  lattice: Lattice | undefined,
  errors: SceneError[],
): Place[] | undefined {
  const before = errors.length;
  const items = array(value, path, errors, minCorners, maxCorners);
  if (items === undefined) return undefined;
  const corners: Place[] = [];
  items.forEach((item, i) => {
    const peg = pointer(path, i);
    const at = array(item, peg, errors, 2, 2);
    if (at === undefined) return;
    const x = integer(at[0], pointer(peg, 0), errors, 0, (lattice?.across ?? maxPegs) - 1);
    const y = integer(at[1], pointer(peg, 1), errors, 0, (lattice?.down ?? maxPegs) - 1);
    if (x !== undefined && y !== undefined) corners.push({ x, y });
  });
  if (errors.length > before) return undefined;
  corners.forEach((corner, i) => {
    const last = corners[(i + corners.length - 1) % corners.length] as Place;
    const next = corners[(i + 1) % corners.length] as Place;
    if (turn(last, corner, next) === 0) {
      errors.push({
        path: pointer(path, i),
        message: "a peg the band turns at: one on a straight side is no corner",
      });
    }
  });
  if (errors.length > before) return undefined;
  const sides = sidesOf(corners);
  // Two sides with one between them either way share no corner, and so may share no place.
  const touches = sides.some(([a, b], i) =>
    sides.some(([c, d], j) => j > i + 1 && (j + 1) % sides.length !== i && meet(a, b, c, d)),
  );
  if (touches) {
    errors.push({ path, message: "a band that touches itself nowhere" });
    return undefined;
  }
  return corners;
}

function readBand(
  value: unknown,
  path: string,
  lattice: Lattice | undefined,
  errors: SceneError[],
): Band | undefined {
  const band = object(value, path, errors, ["id", "color", "corners"]);
  if (band === undefined) return undefined;
  const id =
    typeof band.id === "string" && band.id.length <= maxIdLength && band.id.search(idPattern) !== -1
      ? band.id
      : undefined;
  if (id === undefined) {
    errors.push({
      path: pointer(path, "id"),
      message: `an ID in kebab-case, at most ${maxIdLength} characters`,
    });
  }
  const color = string(
    band.color,
    pointer(path, "color"),
    errors,
    bandColors,
    `one of ${bandColors.join(", ")}`,
  );
  const corners = readCorners(band.corners, pointer(path, "corners"), lattice, errors);
  return id === undefined || color === undefined || corners === undefined
    ? undefined
    : { id, color: color as BandColor, corners };
}

/** What keeps a band from standing apart from one before it, or undefined where it does. */
function together(band: Band, other: Band): string | undefined {
  const touch = sidesOf(band.corners).some(([a, b]) =>
    sidesOf(other.corners).some(([c, d]) => meet(a, b, c, d)),
  );
  if (touch) return `a band apart from "${other.id}": the two touch or cross`;
  // Bands whose sides share no place lie apart, or one wholly inside the other.
  const within =
    inside(band.corners[0] as Place, other.corners) ||
    inside(other.corners[0] as Place, band.corners);
  return within ? `a band apart from "${other.id}": one lies inside the other` : undefined;
}

/**
 * The lattice and its bands read from a scene; undefined with its errors added where the schema
 * refuses them or cannot say what is wrong: a corner the lattice lacks, a corner on a straight
 * side of its band, a band that touches or crosses itself, an ID or a colour of two bands, and a
 * band that touches, crosses, holds or lies inside another.
 */
export function readBands(
  latticeIn: unknown,
  bandsIn: unknown,
  errors: SceneError[],
): { readonly lattice: Lattice; readonly bands: readonly Band[] } | undefined {
  const before = errors.length;
  const lattice = readLattice(latticeIn, errors);
  const items = array(bandsIn, "/bands", errors, 1, maxBands);
  const bands: Band[] = [];
  items?.forEach((item, i) => {
    const path = pointer("/bands", i);
    const band = readBand(item, path, lattice, errors);
    if (band === undefined) return;
    if (bands.some((other) => other.id === band.id)) {
      errors.push({ path: pointer(path, "id"), message: "an ID one band has" });
    }
    if (bands.some((other) => other.color === band.color)) {
      errors.push({ path: pointer(path, "color"), message: "a colour one band has" });
    }
    for (const other of bands) {
      const message = together(band, other);
      if (message !== undefined) errors.push({ path, message });
    }
    bands.push(band);
  });
  return lattice === undefined || errors.length > before ? undefined : { lattice, bands };
}

/** The narrowest figure a band is by its corners: a triangle, a square, a rectangle, or none. */
export const bandShape = (band: Band): Shape | null => shapeOf(band.corners);

/** Whether a band is a figure of the shape asked: a square band is a rectangle too. */
export const bandIs = (band: Band, of: Shape): boolean => fits(band.corners, of);

/** A side of a band from peg to peg: its steps across and down, each from 0, never both 0. */
export interface Side {
  readonly across: number;
  readonly down: number;
}

/**
 * What a band checked lays: its sides from its first corner in order, each by its steps; its
 * corners that are square, by their numbers from 1, never one where the band bends inwards; and
 * what breaks a square — the first side, from the band's first corner, of another length than
 * the first, or with every side equal the first corner that is not square —, null where the band
 * is a square, and there alone: corners that all turn one way by a quarter are four. Beside a
 * count of rectangles the sides' lengths break nothing: what breaks one is the first corner that
 * is not square, null where the band is a rectangle: corners that are all
 * square are four.
 */
export interface Laid {
  readonly band: string;
  readonly sides: readonly Side[];
  readonly square: readonly number[];
  readonly breaks: { readonly side: number } | { readonly corner: number } | null;
}

export function laidOf(band: Band, of: Shape | null = null): Laid {
  const { corners } = band;
  const steps = sidesOf(corners).map(([from, to]) => ({ x: to.x - from.x, y: to.y - from.y }));
  const length = (step: Place): number => step.x * step.x + step.y * step.y;
  // A corner is square where its two sides are and the band turns there the way it goes round:
  // where it bends inwards the corner is three quarters of a turn, and no square fits in it.
  const round = twiceArea(corners);
  const square = steps.flatMap((leaves, i) => {
    const comes = steps[(i + steps.length - 1) % steps.length] as Place;
    const outwards = (comes.x * leaves.y - comes.y * leaves.x) * round > 0;
    return outwards && comes.x * leaves.x + comes.y * leaves.y === 0 ? [i + 1] : [];
  });
  const side = steps.findIndex((step) => length(step) !== length(steps[0] as Place));
  const corner = corners.findIndex((_, i) => !square.includes(i + 1));
  const sides = steps.map((step) => ({ across: Math.abs(step.x), down: Math.abs(step.y) }));
  if (of === "rectangle") {
    return { band: band.id, sides, square, breaks: corner !== -1 ? { corner: corner + 1 } : null };
  }
  return {
    band: band.id,
    sides,
    square,
    breaks: side !== -1 ? { side: side + 1 } : corner !== -1 ? { corner: corner + 1 } : null,
  };
}
