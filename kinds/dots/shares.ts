// Areas by shares, a scene of dots: a triangle's corners, and points that divide its lines in parts,
// so that two triangles of one tip whose bases lie on one line hold areas as their bases are. No
// length is told. One area told gives every other, whichever way the picture is drawn, and an area
// is passed on from a triangle that is known to its neighbour.
import { divide, type Fraction, fraction } from "../../cores/arith.js";
import { object, pointer } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { turn } from "./pieces.js";
import {
  alongLine,
  crossing,
  isOutlined,
  madeOf,
  type OfPoints,
  piecesCut,
  pointOf,
  type Regions,
  sideOf,
  type ToldArea,
  threesOf,
  twiceOfFigure,
} from "./regions.js";
import {
  checkTold,
  gridOf,
  pointsOn,
  readLines,
  readPoints,
  readTold,
  readUnit,
  unitsOf,
} from "./regionsRead.js";

/** The greatest coordinate of the three corners, which say only how the picture is drawn. */
export const maxDrawn = 1_000;
/** The corners that have a place; every other point is told by the parts of a line, or a crossing. */
const CORNERS = 3;

export interface Shares {
  /** The pieces the lines drawn from the start cut, in the order of the picture. */
  readonly pieces: readonly string[];
  /** Every triangle whose sides are drawn, the smallest first, with the pieces that make it. */
  readonly triangles: readonly { readonly figure: string; readonly pieces: readonly string[] }[];
}

/** The triangles some stretches outline, made of the pieces they cut. */
function trianglesOf(
  on: OfPoints,
  stretches: readonly string[],
  pieces: readonly string[],
): Shares["triangles"] {
  return threesOf(on)
    .filter((figure) => isOutlined(on, stretches, figure))
    .flatMap((figure) => {
      const made = madeOf(on, pieces, figure);
      return made === undefined ? [] : [{ figure, pieces: made }];
    })
    .sort((a, b) => twiceOfFigure(on, a.figure) - twiceOfFigure(on, b.figure));
}

/** Why lines cut no pieces the kind reads; undefined where they do. */
export function uncut(on: OfPoints, stretches: readonly string[]): string | undefined {
  const crossed = crossing(on, stretches);
  if (crossed !== undefined) {
    return `lines that cross at points of the scene alone: ${crossed.join(" and ")} cross at none`;
  }
  const lone = on.points.find(({ name }) => !stretches.some((one) => one.includes(name)));
  if (lone !== undefined) return `a line to every point: none leads to ${lone.name}`;
  return typeof piecesCut(on, stretches) === "string"
    ? "one picture, no part of which lies loose inside a piece"
    : undefined;
}

/** The picture of a scene whose areas are told by shares; undefined with its errors added where it is none. */
export function readShares(value: unknown, errors: SceneError[]): Regions | undefined {
  const path = "/shares";
  const root = object(value, path, errors, ["points", "told"], ["figures", "lines", "unit"]);
  if (root === undefined) return undefined;
  const at = (name: string) => pointer(path, name);
  const read = readPoints(root.points, at("points"), maxDrawn, CORNERS, errors);
  if (read === undefined) return undefined;
  const points = pointsOn(read, gridOf([...read.exact.values()]), at("points"), errors);
  if (points === undefined) return undefined;
  const on = { points };
  const [a, b, c] = points.filter(({ name }) => isPlaced(root.points, name));
  if (a && b && c && turn(drawnAt(a), drawnAt(b), drawnAt(c)) === 0) {
    errors.push({ path: at("points"), message: "three places that lie on no one line" });
    return undefined;
  }
  const before = errors.length;
  const lines = readLines(root, path, on, errors);
  const unit = readUnit(root, path, errors);
  const told = readTold(root.told, at("told"), on, errors);
  const divided = unitsOf(read.divided, on, at("points"), errors);
  if (errors.length > before || !lines || !told || !divided) return undefined;
  const loose = uncut(on, lines.stretches);
  if (loose !== undefined) {
    errors.push({ path: at("lines"), message: loose });
    return undefined;
  }
  const [first] = told as [ToldArea];
  const half = fraction(first.area, twiceOfFigure(on, first.figure));
  if (!checkTold(told, { points, stretches: lines.stretches, half }, at("told"), errors)) {
    return undefined;
  }
  const pieces = piecesCut(on, lines.stretches) as string[];
  return {
    points,
    ...lines,
    divided,
    told,
    lengths: [],
    unit: unit ?? null,
    half,
    slide: null,
    shares: { pieces, triangles: trianglesOf(on, lines.stretches, pieces) },
  };
}

const isPlaced = (points: unknown, name: string): boolean =>
  Array.isArray((points as Readonly<Record<string, unknown>>)[name]);

const drawnAt = ({ left, top }: { readonly left: number; readonly top: number }) => ({
  x: left,
  y: top,
});

/** Two triangles of one tip whose bases lie on one line: the tip, and each one's base. */
export interface Neighbours {
  readonly tip: string;
  readonly bases: readonly [string, string];
}

/** How two triangles lie beside one another, where one line holds a side of both across from a tip of both. */
export function neighbours(on: OfPoints, a: string, b: string): Neighbours | undefined {
  if (a.length !== 3 || b.length !== 3) return undefined;
  for (const tip of [...a].filter((name) => b.includes(name))) {
    const [one, other] = [a, b].map((each) => [...each].filter((name) => name !== tip)) as [
      [string, string],
      [string, string],
    ];
    const [p, q] = one.map((name) => pointOf(on, name)) as [
      ReturnType<typeof pointOf>,
      ReturnType<typeof pointOf>,
    ];
    if (other.every((name) => turn(p, q, pointOf(on, name)) === 0)) {
      return { tip, bases: [sideOf(...one), sideOf(...other)] };
    }
  }
  return undefined;
}

/** How many times the base of the first of two neighbours the base of the second is. */
export const shareOf = (on: OfPoints, a: string, b: string): Fraction =>
  divide(fraction(twiceOfFigure(on, b)), fraction(twiceOfFigure(on, a)));

/** Whether the parts a base's ratio is told by are marked: both bases lie on one line divided. */
export const isMarked = (
  regions: Pick<Regions, "points" | "divided">,
  { bases }: Neighbours,
): boolean =>
  regions.divided.some(({ ends }) => {
    const line = alongLine(regions, ends);
    return bases.every((base) => [...base].every((name) => line.includes(name)));
  });
