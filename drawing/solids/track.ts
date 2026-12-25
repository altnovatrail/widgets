// A die on its track, in CSS pixels: the squares of the track on the table in the depth the kind's
// cubes are drawn in, each with its number in its middle, and the die on the square it has come to;
// where the scene says so, on each square it has left the dots of the face that lay there, in place
// of the number, and under the track the die as it stood on every square so far, small, the room of
// them all kept. A supposition lays another die on the next square, over the scene's own, faded,
// and rings each of its faces that the roll gives otherwise. The room holds the die on every
// square, so that a roll moves the die alone. Nothing here names the DOM.
import type { Die, InSight } from "../../kinds/solids/dice.js";
import {
  type DieSupposed,
  dieOn,
  printOn,
  type Square,
  supposedDie,
  type Track,
  trackPart,
  trackSquare,
} from "../../kinds/solids/track.js";
import { LEADING } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, words } from "../line/shapes.js";
import { boxOf, DEPTH, polygon, projector } from "./building.js";
import { dotsOn, type FaceMap, faceMap, type LaidDie, layDie, outset } from "./die.js";
import type { Sizes } from "./sizes.js";
import type { Language } from "./text.js";

/** How far a ring stands off a face, of the die's edge: the room kept round the track holds it. */
const OFF = 0.08;

/**
 * The room of a print on its square: toward the front and the left, as a die that stands on the
 * next square to the right hides the corner at the back and the right.
 */
const PRINT = { left: 3, back: 20, size: 0.74 };

/** The points of a square's print, its corners from the back left round. */
function printMap(outline: readonly Point[]): FaceMap {
  const map = faceMap(outline);
  const { left, back, size } = PRINT;
  return (u, v) => map(left + size * u, back + size * v);
}

/**
 * The track's reach in the die's edges: the squares in depth, and a die on the one furthest back.
 */
function units({ squares }: Track): { readonly width: number; readonly height: number } {
  const across = squares.map(({ x, y }) => x - DEPTH * y);
  const down = squares.map(({ y }) => DEPTH * y);
  return {
    width: Math.max(...across) - Math.min(...across) + 1 + DEPTH + 2 * OFF,
    height: Math.max(...down) - Math.min(...down) + 1 + DEPTH + 2 * OFF,
  };
}

/**
 * The die's edge on a track: the panel's, or smaller where the track would pass a width or the
 * height for a block.
 */
export function trackEdge(track: Track, s: Sizes, width: number): number {
  const u = units(track);
  return Math.min(s.trackEdge, width / u.width, s.blockHeight / u.height);
}

/** The room a track takes at a die's edge. */
export function trackSize(track: Track, edge: number): { width: number; height: number } {
  const { width, height } = units(track);
  return { width: width * edge, height: height * edge };
}

export interface LaidSquare {
  readonly id: string;
  /** Its number from 1. */
  readonly square: number;
  readonly box: Box;
  readonly outline: readonly Point[];
  /** The dots of the print on it, or none. */
  readonly print: number | null;
}

export interface LaidTrack {
  readonly id: string;
  readonly box: Box;
  readonly squares: readonly LaidSquare[];
  readonly die: LaidDie;
  /**
   * The square a die is supposed on, and its faces the roll gives otherwise; none with no
   * supposition.
   */
  readonly supposed: { readonly square: number; readonly breaks: readonly InSight[] } | null;
  readonly figures: readonly Drawn[];
}

/** What of a track the state changes: the die's square and the die supposed on the next. */
export interface TrackNow {
  readonly square: number;
  readonly supposed: DieSupposed | null;
}

/** A die at an edge from its top left corner, its caption left to the track's. */
const dieAt = (die: Die, s: Sizes, edge: number, at: Point, lang: Language): LaidDie =>
  layDie({ ...die, label: null }, { ...s, die: edge * (1 + DEPTH) }, at, lang);

/** The track from its room's top left corner at a die's edge, as the state has it. */
export function layTrack(
  die: Die,
  track: Track,
  now: TrackNow,
  s: Sizes,
  edge: number,
  at: Point,
  lang: Language,
): LaidTrack {
  const { squares } = track;
  const left = Math.min(...squares.map(({ x, y }) => x - DEPTH * (y + 1)));
  const project = projector(edge, at.x + (OFF - left) * edge, at.y + (1 + OFF) * edge);
  const corner = ({ x, y }: Square): Point[] => [
    project(x, y, 0),
    project(x + 1, y, 0),
    project(x + 1, y + 1, 0),
    project(x, y + 1, 0),
  ];
  const figures: Drawn[] = [];
  const laid = squares.map((q, i): LaidSquare => {
    const square = i + 1;
    const outline = corner(q);
    const print = track.prints && square < now.square ? printOn(track, square) : null;
    figures.push(polygon("track-square", outline));
    const middle = project(q.x + 0.5, q.y + 0.5, 0);
    if (print !== null) figures.push(...dotsOn("print-dot", printMap(outline), print));
    else if (square !== now.square) {
      figures.push(words("track-number", middle.x, middle.y, s.trackNumber, String(square)));
    }
    return { id: trackSquare(square), square, box: boxOf(outline), outline, print };
  });
  // A die stands from its square's front edge up, and reaches back over the square's depth.
  const stand = (on: Die, square: number): LaidDie => {
    const q = squares[square - 1] as Square;
    const { x } = project(q.x, q.y + 1, 0);
    const { y } = project(q.x, q.y, 1);
    return dieAt(on, s, edge, { x, y }, lang);
  };
  const own = stand(dieOn(die, track, now.square), now.square);
  const supposed = now.supposed === null ? null : supposedDie(track, now.square, now.supposed);
  figures.push(
    ...own.figures.map((f) => (supposed === null ? f : { ...f, look: `${f.look} faded` })),
  );
  if (supposed !== null) {
    const other = stand({ ...die, shows: supposed.stands }, supposed.square);
    figures.push(...other.figures);
    for (const face of other.faces) {
      if (supposed.breaks.includes(face.face)) {
        figures.push(polygon("ring", outset(face.outline, OFF * edge)));
      }
    }
  }
  return {
    id: trackPart,
    box: boxOf(laid.flatMap((q) => q.outline)),
    squares: laid,
    die: own,
    supposed,
    figures,
  };
}

/**
 * Whether a die on a square covers another, wholly or in part, its own with it: drawn in depth it
 * reaches back over two rows, over its own place and the one to the left.
 */
export function covers({ squares }: Track, on: number, square: number): boolean {
  const die = squares[on - 1] as Square;
  const q = squares[square - 1] as Square;
  return [0, -1, -2].includes(q.y - die.y) && [0, -1].includes(q.x - die.x);
}

/** The room between two dice of the row under a track, of their edge. */
const LOG_GAP = 0.35;

/** The dice of the row under a track, one for every square: their edge, and the row's room. */
export function logSize(
  track: Track,
  s: Sizes,
  width: number,
): { readonly edge: number; readonly width: number; readonly height: number } {
  const n = track.squares.length;
  const across = n * (1 + DEPTH) + (n - 1) * LOG_GAP;
  const edge = Math.min(s.logEdge, width / across);
  return {
    edge,
    width: across * edge,
    height: edge * (1 + DEPTH) + s.captionGap + s.caption * LEADING,
  };
}

/**
 * The die as it stood on every square so far, from the row's top left corner, each over its
 * square's number.
 */
export function layLog(
  die: Die,
  track: Track,
  square: number,
  s: Sizes,
  edge: number,
  at: Point,
  lang: Language,
): Drawn[] {
  const across = edge * (1 + DEPTH);
  return Array.from({ length: square }, (_, i) => {
    const x = at.x + i * (across + LOG_GAP * edge);
    const under = at.y + across + s.captionGap + (s.caption * LEADING) / 2;
    return [
      ...dieAt(dieOn(die, track, i + 1), s, edge, { x, y: at.y }, lang).figures,
      words("caption", x + across / 2, under, s.caption, String(i + 1)),
    ];
  }).flat();
}
