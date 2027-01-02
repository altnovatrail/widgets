// A supposition of a scene of dots: how an option of a fork reads the picture, laid over it for the
// learner to look at, which moves nothing and is no answer. On a plane figure it names the sides
// the option counts, those of the edge and the inner ones alike, or the outer rectangle it reckons
// with where a path goes round one inside, the path taken at one end or at none; on squared paper
// how it takes the halves; and on a text the sticks it moves, one after another, so that a sum two
// moves away shows both, or a stick it adds, which no move brings; and on a figure to draw in one
// stroke the stroke it draws, as far as it goes; on a sheet cut apart the length it takes a cut for;
// on a triangle the rectangle whose area it takes; on a ring of points the lines it draws, as
// where one point is left short; on angles marked those it lays into one of them, or the two
// sides it takes for equal; and on a picture of areas those it adds and takes away. No tap makes one: a handle does, or an option of a
// lesson's fork.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import type { Angles } from "./angles.js";
import { type AnglesSupposed, supposedAngles } from "./anglesPlay.js";
import { pathEnds } from "./areas.js";
import { endsOf, linksThrough, maxLinks, type Ring } from "./degrees.js";
import { type Digits, given, type Layout, layStick, moveStick } from "./digits.js";
import type { Drawing } from "./pieces.js";
import { isLength, type Plane, sideParts, told } from "./plane.js";
import type { Regions } from "./regions.js";
import { type RegionsSupposed, supposedRegions } from "./regionsPlay.js";
import { type Rounds, type RoundsSupposed, supposedRounds } from "./rounds.js";
import { cutSupposed, type Sheet } from "./sheet.js";
import { type HalvesAs, halvesAs, type Squares } from "./squares.js";
import { maxStrokeLines, strokeThrough } from "./stroke.js";
import type { Triangle } from "./triangle.js";

/** The most sticks a supposition moves: one more than the move a task asks, and one to spare. */
export const maxSupposed = 3;

/** A stick moved, by its two places. */
export type Moved = { readonly from: string; readonly to: string };

/** A stick a supposition moves, or, with no place it comes from, one it adds. */
export type SupposedStick = Moved | { readonly to: string };

export type Supposed =
  | { readonly sides: readonly string[] }
  | { readonly outer: readonly [number, number] }
  | { readonly halves: HalvesAs }
  | { readonly sticks: readonly SupposedStick[] }
  | { readonly stroke: readonly string[] }
  | { readonly cut: number }
  | { readonly area: "rectangle" }
  | { readonly links: readonly (readonly [string, string])[] }
  | AnglesSupposed
  | RegionsSupposed
  | RoundsSupposed;

type Ground = {
  readonly plane: Plane | null;
  readonly squares: Squares | null;
  readonly digits: Digits | null;
  readonly drawing: Drawing;
  /** Whether the drawing is a figure to draw in one stroke. */
  readonly stroke: boolean;
  readonly sheet: Sheet | null;
  readonly triangle: Triangle | null;
  readonly ring: Ring | null;
  readonly angles: Angles | null;
  readonly regions: Regions | null;
  readonly rounds: Rounds | null;
};

/** The two places of a stick moved, where a value names them and nothing else. */
export function movedOf(value: unknown): { from: unknown; to: unknown } | undefined {
  const named = isObject(value) ? Object.keys(value) : [];
  return isObject(value) && named.length === 2 && named.every((n) => n === "from" || n === "to")
    ? { from: value.from, to: value.to }
    : undefined;
}

/** The place of a stick added, where a value names it and nothing else. */
const addedOf = (value: unknown): { to: unknown } | undefined =>
  isObject(value) && Object.keys(value).join() === "to" ? { to: value.to } : undefined;

/**
 * The text's sticks after those moved and added, from the text as given; or the code of the first
 * refusal.
 */
export function supposedSticks(digits: Digits, sticks: readonly unknown[]): Layout | string {
  let layout = given(digits);
  for (const stick of sticks) {
    const [moved, added] = [movedOf(stick), addedOf(stick)];
    if (moved === undefined && added === undefined) return "not-a-move";
    const next =
      moved === undefined
        ? layStick(digits, layout, added?.to)
        : moveStick(digits, layout, moved.from, moved.to);
    if (!next.ok) return next.reason;
    layout = next.layout;
  }
  return layout;
}

/**
 * How many ends of the path an outer rectangle supposed takes in, across and down, by the lengths
 * the figure's own tell; undefined where it is none the path makes.
 */
export function outerEnds(
  plane: Plane,
  outer: readonly [number, number],
): ReturnType<typeof pathEnds> {
  const read = told(plane, null);
  return typeof read === "string" ? undefined : pathEnds(plane, read.lengths, outer);
}

/**
 * A supposition as a move gives it, or a state from outside the kind, its sides in the figure's
 * order; or the code of its refusal: of another form than the scene's ground takes, not-a-move, a
 * side the figure lacks, no-side, an outer rectangle the path makes at no end, at one or at both,
 * no-outer, a stick that cannot be moved so, the code of the move, and a stroke that cannot go so,
 * the code of its first tap refused; on angles marked, an angle the scene does not mark, no-corner,
 * and two sides of no triangle whose angles are settled, no-triangle; on a picture of areas, points
 * that bound no figure, no-figure, and areas of no whole number, or that take more away than they add,
 * no-whole; on half circles, one the picture has not, no-bulge, no-hollow or no-arc.
 */
export function supposition(ground: Ground, value: unknown): Supposed | string {
  if (!isObject(value) || Object.keys(value).length !== 1) return "not-a-move";
  if (ground.angles !== null) return supposedAngles(ground.angles, value);
  if (ground.regions !== null) return supposedRegions(ground.regions, value);
  if (ground.rounds !== null) return supposedRounds(ground.rounds, value);
  const { sides, outer, halves, sticks, stroke, cut, area, links } = value;
  if (ground.sheet !== null && cutSupposed(ground.sheet, cut)) return { cut };
  if (ground.triangle !== null && area === "rectangle") return { area };
  if (ground.ring !== null && Array.isArray(links)) {
    if (links.length === 0 || links.length > maxLinks) return "not-a-move";
    const drawn = linksThrough(ground.ring, links);
    return typeof drawn === "string" ? drawn : { links: drawn.map(endsOf) };
  }
  if (ground.plane !== null && Array.isArray(sides)) {
    if (sides.length === 0 || new Set(sides).size < sides.length) return "not-a-move";
    const named = sideParts(ground.plane).filter((part) => sides.includes(part));
    return named.length === sides.length ? { sides: named } : "no-side";
  }
  if (ground.plane !== null && ground.plane.path !== null && Array.isArray(outer)) {
    const [across, down, ...more] = outer as readonly unknown[];
    if (more.length > 0 || !isLength(across) || !isLength(down)) return "not-a-move";
    return outerEnds(ground.plane, [across, down]) === undefined
      ? "no-outer"
      : { outer: [across, down] };
  }
  if (ground.squares !== null && halvesAs.includes(halves as HalvesAs)) {
    return { halves: halves as HalvesAs };
  }
  if (ground.stroke && Array.isArray(stroke)) {
    if (stroke.length < 2 || stroke.length > maxStrokeLines + 1) return "not-a-move";
    const laid = strokeThrough(ground.drawing, stroke);
    return typeof laid === "string" ? laid : { stroke: [...(stroke as string[])] };
  }
  if (ground.digits !== null && Array.isArray(sticks)) {
    if (sticks.length === 0 || sticks.length > maxSupposed) return "not-a-move";
    const laid = supposedSticks(ground.digits, sticks);
    return typeof laid === "string"
      ? laid
      : {
          sticks: (sticks as SupposedStick[]).map((stick) =>
            "from" in stick ? { from: stick.from, to: stick.to } : { to: stick.to },
          ),
        };
  }
  return "not-a-move";
}

/** Whether two suppositions, each as the reading gives it, are one. */
export const sameSupposed = (a: Supposed | null, b: Supposed): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** A supposition as a state's JSON. */
export const supposedJson = (supposed: Supposed): Json => supposed as unknown as Json;
