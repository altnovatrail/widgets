// Where the panel of dots lays a scene of bands, in CSS pixels, from the scene and the width alone:
// the pegs of the lattice, or the dots of dot paper, a peg apart alike across and down, as wide as
// the device's room for a drawing lets them and centred; each band a closed line of its colour
// through its corners, with its shape, the largest upright square it holds, where a finger taps
// it, and each of its sides with the band a mark is read against. Where the scene plays check,
// each side's steps have their place outside the band beside it, and each corner room for a ring,
// all of them kept within the panel however many bands are checked, so that a check moves no part:
// which of them a state lays is checked.ts's. Nothing here names the DOM.

import type { Band, BandColor, Look, Side } from "../../kinds/dots/bands.js";
import { type Place, twiceArea } from "../../kinds/dots/pieces.js";
import type { Scene } from "../../kinds/dots/scene.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { band as bandAlong, innerSquare } from "./geometry.js";

/** The sizes of what a check lays, on a phone and on an iPad, in CSS px. */
export interface CheckSizes {
  /** The type of a side's steps. */
  readonly type: number;
  /** The radius of the ring round a corner that breaks a square, and round a side that does. */
  readonly ring: number;
  readonly sideRing: number;
  /** The side of the small square in a square corner. */
  readonly corner: number;
  /** The radius of a peg and of a dot of dot paper. */
  readonly peg: number;
  readonly dot: number;
}

export const CHECK_SIZES: Readonly<Record<Device, CheckSizes>> = {
  phone: { type: 11, ring: 9, sideRing: 5, corner: 7, peg: 3.5, dot: 2 },
  ipad: { type: 14, ring: 12, sideRing: 7, corner: 10, peg: 4.5, dot: 2.5 },
};

/**
 * How far a side's steps keep past the ring round the side that breaks a square, so neither hides
 * the other; the room round their words within their pill; and how far apart their lines stand,
 * by their size.
 */
const LABEL_GAP = 2;
const PILL_ACROSS = 3;
const PILL_DOWN = 2;
export const LEADING = 1.1;

/** The marks of a slanted side's steps: across, and down. */
export const ACROSS = "↔";
export const DOWN = "↕";

/**
 * A side's steps as the panel writes them, signs and numbers in no language, a line each: a side
 * across or down by its count, "3"; a slanted one by its steps across over its steps down, "1↔"
 * and "1↕", which keeps the pill narrow enough that the lesson's fork, a band on its corner at the
 * lattice's right side, keeps its pegs near 28 CSS px apart on a phone's panel of 298, where the brief has 29.
 */
export function stepsText(side: Side): readonly string[] {
  if (side.down === 0) return [String(side.across)];
  if (side.across === 0) return [String(side.down)];
  return [`${side.across}${ACROSS}`, `${side.down}${DOWN}`];
}

/** The width a line of words takes at a size: a digit 0.6 of it, an arrow the whole. */
export const wordsWidth = (text: string, size: number): number =>
  [...text].reduce((sum, ch) => sum + (ch === ACROSS || ch === DOWN ? 1 : 0.6), 0) * size;

/** Where a side's steps lie: the pill under them and the point their lines are centred on. */
export interface StepsLaid {
  readonly lines: readonly string[];
  readonly size: number;
  readonly at: Point;
  readonly pill: Box;
}

/** A side of a band as it is laid, from a corner to the next. */
export interface LaidSide {
  readonly number: number;
  readonly from: Point;
  readonly to: Point;
  readonly box: Box;
  readonly outline: readonly (readonly Point[])[];
  /** Its steps beside it, outside the band; null where the scene plays no check. */
  readonly steps: StepsLaid | null;
}

/** A band as it is laid. */
export interface LaidBand {
  readonly id: string;
  readonly color: BandColor;
  /** Its corners in the scene's order. */
  readonly corners: readonly Point[];
  readonly box: Box;
  /** The largest upright square it holds: where a finger taps it. */
  readonly square: Box;
  readonly sides: readonly LaidSide[];
}

export interface LaidLattice {
  readonly look: Look;
  /** How far apart two pegs are, across and down alike. */
  readonly pitch: number;
  /** The box round the pegs. */
  readonly box: Box;
  readonly pegs: readonly Point[];
  readonly bands: readonly LaidBand[];
  /** Where the lattice's room ends, its steps and rings within it. */
  readonly bottom: number;
}

/** A thing laid about a place of the lattice, in pegs: its middle, and its half size each way in px. */
interface Reach {
  readonly at: Place;
  readonly half: { readonly x: number; readonly y: number };
  /** Its offset from the place in px, out from a side. */
  readonly out: Point;
}

/** A side's steps about the side's middle, by the unit normal out of the band. */
function stepsReach(from: Place, to: Place, out: Point, side: Side, c: CheckSizes): Reach {
  const size = c.type;
  const lines = stepsText(side);
  const half = {
    x: Math.max(...lines.map((line) => wordsWidth(line, size))) / 2 + PILL_ACROSS,
    y: (lines.length * size * LEADING) / 2 + PILL_DOWN,
  };
  // Far enough along the normal that the pill's nearest corner keeps its gap from the side.
  const away = c.sideRing + LABEL_GAP + Math.abs(out.x) * half.x + Math.abs(out.y) * half.y;
  return {
    at: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
    half,
    out: { x: out.x * away, y: out.y * away },
  };
}

/** The unit normal of a side out of its band, the band's corners turning one way round. */
function outward(from: Place, to: Place, round: number): Point {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const sign = round > 0 ? 1 : -1;
  return { x: (sign * (to.y - from.y)) / length, y: (sign * -(to.x - from.x)) / length };
}

/** The sides of a band, each with its steps, from its first corner. */
const sidesOf = (corners: readonly Place[]): { from: Place; to: Place; side: Side }[] =>
  corners.map((from, i) => {
    const to = corners[(i + 1) % corners.length] as Place;
    return { from, to, side: { across: Math.abs(to.x - from.x), down: Math.abs(to.y - from.y) } };
  });

/** What a check may lay round every band, each about its place: the steps of each side, a ring round each corner. */
function reaches(bands: readonly Band[], c: CheckSizes): Reach[] {
  return bands.flatMap((band) => {
    const round = twiceArea(band.corners);
    return [
      ...sidesOf(band.corners).map(({ from, to, side }) =>
        stepsReach(from, to, outward(from, to, round), side, c),
      ),
      ...band.corners.map((at) => ({ at, half: { x: c.ring, y: c.ring }, out: { x: 0, y: 0 } })),
    ];
  });
}

/**
 * The largest pitch that keeps everything a check may lay within the panel's width less its edge,
 * the lattice centred: what lies right of the middle by k pegs and reaches c px past its place
 * needs k times the pitch and c within half the width.
 */
function widest(list: readonly Reach[], across: number, inner: number, most: number): number {
  let pitch = most;
  const middle = across / 2;
  for (const { at, out, half } of list) {
    const right = out.x + half.x;
    const left = -out.x + half.x;
    if (at.x > middle) pitch = Math.min(pitch, (inner / 2 - right) / (at.x - middle));
    if (at.x < middle) pitch = Math.min(pitch, (inner / 2 - left) / (middle - at.x));
  }
  return pitch;
}

/** What the panel gives a lattice: the room for a drawing, its edge, the width of a side's band and the sizes of a check. */
export interface LatticeRoom {
  readonly room: { readonly width: number; readonly height: number };
  readonly edge: number;
  readonly band: number;
  readonly check: CheckSizes;
}

/**
 * The lattice of a scene of bands laid from a height down within a panel of a width: the pegs a
 * pitch apart, as wide as the room for a drawing and the panel's width less its edge let them, the
 * lattice centred; a pitch of a pixel at least on a panel too narrow for any. Null on a scene with
 * no lattice.
 */
export function layLattice(
  scene: Pick<Scene, "lattice" | "bands" | "plays">,
  r: LatticeRoom,
  width: number,
  top: number,
): LaidLattice | null {
  const { lattice, bands } = scene;
  if (lattice === null) return null;
  const { room, edge, check: c } = r;
  const [across, down] = [lattice.across - 1, lattice.down - 1];
  const checks = scene.plays.has("check");
  // A peg, and where the scene checks, the steps and the rings a check may lay.
  const pegReach: Reach = {
    at: { x: 0, y: 0 },
    half: lattice.look === "pegs" ? { x: c.peg, y: c.peg } : { x: c.dot, y: c.dot },
    out: { x: 0, y: 0 },
  };
  const ends: Reach[] = [pegReach, { ...pegReach, at: { x: across, y: down } }];
  const list = [...ends, ...(checks ? reaches(bands, c) : [])];
  const inner = width - 2 * edge;
  const pitch = Math.max(
    1,
    widest(list, across, inner, Math.min(room.width / across, room.height / down, inner / across)),
  );
  // The room above the pegs and under them that what lies there takes.
  const above = Math.max(0, ...list.map((x) => x.half.y - x.out.y - x.at.y * pitch));
  const below = Math.max(0, ...list.map((x) => x.at.y * pitch + x.out.y + x.half.y - down * pitch));
  const left = (width - across * pitch) / 2;
  const first = top + above;
  const at = (p: Place): Point => ({ x: left + p.x * pitch, y: first + p.y * pitch });
  const pegs: Point[] = [];
  for (let y = 0; y <= down; y++) for (let x = 0; x <= across; x++) pegs.push(at({ x, y }));
  const laid = bands.map((band): LaidBand => {
    const shape = band.corners.map(at);
    const round = twiceArea(band.corners);
    return {
      id: band.id,
      color: band.color,
      corners: shape,
      box: boxAround(shape, 0),
      square: innerSquare(shape),
      sides: sidesOf(band.corners).map(({ from, to, side }, i) => {
        const [a, b] = [at(from), at(to)];
        const outline = [bandAlong(a, b, r.band)];
        let steps: StepsLaid | null = null;
        if (checks) {
          const reach = stepsReach(from, to, outward(from, to, round), side, c);
          const middle = at(reach.at);
          const centre = { x: middle.x + reach.out.x, y: middle.y + reach.out.y };
          steps = {
            lines: stepsText(side),
            size: c.type,
            at: centre,
            pill: {
              x: centre.x - reach.half.x,
              y: centre.y - reach.half.y,
              width: 2 * reach.half.x,
              height: 2 * reach.half.y,
            },
          };
        }
        return {
          number: i + 1,
          from: a,
          to: b,
          box: boxAround(outline[0] ?? [], 0),
          outline,
          steps,
        };
      }),
    };
  });
  return {
    look: lattice.look,
    pitch,
    box: { x: left, y: first, width: across * pitch, height: down * pitch },
    pegs,
    bands: laid,
    bottom: first + down * pitch + below,
  };
}
