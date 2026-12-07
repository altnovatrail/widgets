// Where the panel of dots lays a scene of sticks, in CSS pixels, from the scene and the width alone:
// the lattice's points a step apart alike across and down, none of them drawn, as wide as the
// device's room for a drawing lets them up to the device's most, and centred; each place a stick
// or an empty place names, with the stick drawn on it — a stick with a head at one end, or the
// dashed outline of one — and the band a tap and a mark are read against, 24 CSS px across and as
// long as the stick less 4 px at each end, its corners cut where it meets a band across it, so a
// touch in two goes to the nearer stick; each cell of the lattice by its top left point, its box
// the cell inset by half a band, so no cell's box overlaps a band; and, where the scene asks the
// tally, the room under the lattice for its numbers. Which places hold a stick at a state, and
// what the tally writes, is a state's: `placeFigures` and `tallyWords` lay them. Nothing here names
// the DOM.

import type { Scene } from "../../kinds/dots/scene.js";
import { cellPart, type Place, placeOf, type Tallied } from "../../kinds/dots/sticks.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";

/** The sizes of a lattice of sticks on a phone and on an iPad, in CSS px. */
export interface StickSizes {
  /** The most a step of the lattice may be, a stick 8 shorter. */
  readonly most: number;
  /** A stick's thickness, and the type of the tally's numbers. */
  readonly thick: number;
  readonly tally: number;
}

/**
 * The sizes of the lesson's brief: on a phone a step of 64 for a row of four squares, sticks 56
 * long and 6 thick, the riddle's big square at a step of 96; on an iPad a step of 112.
 */
export const STICK_SIZES: Readonly<Record<Device, StickSizes>> = {
  phone: { most: 96, thick: 6, tally: 13 },
  ipad: { most: 112, thick: 8, tally: 16 },
};

/**
 * At a step of 40 and more: half a band's width across its stick, how far a band's end keeps from
 * its point and a stick's end from its point. A shorter step shrinks each in proportion, so bands
 * that meet at a point still meet only at their cut corners.
 */
export const HALF = 12;
export const BAND_END = 8;
export const STICK_END = 4;
const FULL = 40;

/** The share of the sizes at a step of 40 that a step keeps: all of them at 40 and more. */
export const shareOf = (step: number): number => Math.min(1, step / FULL);

/** The least length of a band a finger taps: every band is a target, or none is. */
export const PLACE_TARGET = 24;

/** A place of the lattice as it is laid. */
export interface LaidPlace {
  /** Its name, `2.0-3.0`, which is its part's ID. */
  readonly name: string;
  /** Whether a stick lies there as the scene is given; else it is an empty place. */
  readonly given: boolean;
  readonly across: boolean;
  /** Its two points. */
  readonly from: Point;
  readonly to: Point;
  /** The band a tap and a mark are read against, its corners cut, and the box round it. */
  readonly band: readonly Point[];
  readonly box: Box;
}

/** A cell of the lattice: its part, its top left point and the box inset by half a band. */
export interface LaidCell {
  readonly id: string;
  readonly at: Point;
  readonly box: Box;
}

export interface LaidSticks {
  /** How far apart two neighbouring points are, across and down alike. */
  readonly pitch: number;
  /** Half a band's width, a stick's thickness and its end's gap from its point. */
  readonly half: number;
  readonly thick: number;
  readonly end: number;
  /** The box round the points. */
  readonly box: Box;
  /** Every place a stick or an empty place names, top to bottom, then left to right. */
  readonly places: readonly LaidPlace[];
  /** Every cell of the lattice, in rows from the top. */
  readonly cells: readonly LaidCell[];
  /** The type of the tally's numbers; null where the scene asks no tally. */
  readonly tally: number | null;
  /** Where the lattice's room ends, the tally's numbers within it. */
  readonly bottom: number;
}

/** What the panel gives a lattice of sticks: the room for a drawing and its edge. */
export interface SticksRoom {
  readonly room: { readonly width: number; readonly height: number };
  readonly edge: number;
  readonly sizes: StickSizes;
}

/** A step of the lattice: whole fours where it is four or more, so the brief's 64 and 96 come out exact. */
export const stepOf = (raw: number): number =>
  Math.max(1, raw >= 4 ? Math.floor(raw / 4) * 4 : raw);

/** A point given by its offsets along a place and across it, from its first point. */
const along = (from: Point, across: boolean, a: number, n: number): Point =>
  across ? { x: from.x + a, y: from.y + n } : { x: from.x + n, y: from.y + a };

/**
 * The band of a place from its first point a step long: from `end` past each point, `half` either
 * side, its four corners cut along the diagonals through the points, where a band across it would
 * reach in, so that of two bands that meet at a point each holds what is nearer its own stick.
 */
export function bandOf(
  from: Point,
  across: boolean,
  length: number,
  half: number,
  end: number,
): Point[] {
  const corners: [number, number][] = [
    [end, -end],
    [half, -half],
    [length - half, -half],
    [length - end, -end],
    [length - end, end],
    [length - half, half],
    [half, half],
    [end, end],
  ];
  return corners.map(([a, n]) => along(from, across, a, n));
}

/** The box a place's band and a cell are read in, never of a negative size. */
const boxOf = (x: number, y: number, width: number, height: number): Box => ({
  x,
  y,
  width: Math.max(0, width),
  height: Math.max(0, height),
});

/**
 * The lattice of a scene of sticks laid from a height down within a panel of a width; null on a
 * scene with none.
 */
export function laySticks(
  scene: Pick<Scene, "sticks" | "tally">,
  r: SticksRoom,
  width: number,
  top: number,
): LaidSticks | null {
  const { sticks } = scene;
  if (sticks === null) return null;
  const { room, edge, sizes } = r;
  const [across, down] = [sticks.across - 1, sticks.down - 1];
  const wide = Math.min(room.width, width - 2 * edge - 2 * HALF);
  const pitch = stepOf(Math.min(sizes.most, wide / across, room.height / down));
  const share = shareOf(pitch);
  const half = HALF * share;
  const bandEnd = BAND_END * share;
  const end = STICK_END * share;
  const thick = Math.min(sizes.thick, pitch * 0.15);
  const left = (width - across * pitch) / 2;
  const first = top + half;
  const at = (x: number, y: number): Point => ({ x: left + x * pitch, y: first + y * pitch });
  const given = new Set(sticks.lying);
  const places = [...sticks.lying, ...sticks.empty]
    .map((name): LaidPlace => {
      // Every name the kind read holds a place of the lattice.
      const place = placeOf(name) as Place;
      const from = at(place.x, place.y);
      const to = place.across ? at(place.x + 1, place.y) : at(place.x, place.y + 1);
      const band = bandOf(from, place.across, pitch, half, bandEnd);
      return {
        name,
        given: given.has(name),
        across: place.across,
        from,
        to,
        band,
        box: boxAround(band, 0),
      };
    })
    .sort((a, b) => {
      const [ya, yb] = [a.box.y + a.box.height / 2, b.box.y + b.box.height / 2];
      return ya - yb || a.box.x - b.box.x;
    });
  const cells: LaidCell[] = [];
  for (let y = 0; y < down; y++) {
    for (let x = 0; x < across; x++) {
      const corner = at(x, y);
      cells.push({
        id: cellPart(x, y),
        at: corner,
        box: boxOf(corner.x + half, corner.y + half, pitch - 2 * half, pitch - 2 * half),
      });
    }
  }
  const last = first + down * pitch;
  const tally = scene.tally ? sizes.tally : null;
  return {
    pitch,
    half,
    thick,
    end,
    box: { x: left, y: first, width: across * pitch, height: down * pitch },
    places,
    cells,
    tally,
    bottom: last + half + (tally === null ? 0 : tally * 1.2),
  };
}

/** Whether the bands of a step hold a finger's length: the step makes them all alike. */
export const tapsAt = (step: number): boolean =>
  step - 2 * BAND_END * shareOf(step) >= PLACE_TARGET;

/** Whether a tap lays a stick: every band holds a finger's length, as the step makes them all alike. */
export const laysOn = (s: LaidSticks): boolean => tapsAt(s.pitch);

/** Where a stick lies: its two points, and whether it lies across. */
export type Span = Pick<LaidPlace, "from" | "to" | "across">;

/**
 * The figures of a place at a state, of a lattice or of a symbol of a text: where a stick lies, a
 * stick from a gap past its first point to one before its second, its ends round, with its head, a
 * round a little thicker than the stick, at its right end or, standing, at its top; where none
 * lies, the dashed outline of one.
 */
export function placeFigures(
  s: Pick<LaidSticks, "thick" | "end">,
  place: Span,
  lying: boolean,
): Drawn[] {
  const { from, to, across } = place;
  const t = s.thick;
  const x = across ? from.x + s.end : from.x - t / 2;
  const y = across ? from.y - t / 2 : from.y + s.end;
  const long = (across ? to.x - from.x : to.y - from.y) - 2 * s.end;
  const body = rect(
    lying ? "stick" : "empty-place",
    x,
    y,
    across ? long : t,
    across ? t : long,
    t / 2,
  );
  if (!lying) return [body];
  const r = t * 0.8;
  const head = across
    ? circle("stick-head", to.x - s.end - r, to.y, r)
    : circle("stick-head", from.x, from.y + s.end + r, r);
  return [body, head];
}

/**
 * The tally's numbers, each small under the square of its cell, past the band of the square's
 * bottom side; nothing where the scene asks no tally or a cell is the lattice's none. The room the
 * lattice keeps under it serves a row on its last line; a row above it has its numbers within the
 * cells under it, clear of their bands, so neither moves a part.
 */
export function tallyWords(s: LaidSticks, tally: readonly Tallied[]): Drawn[] {
  const size = s.tally;
  if (size === null) return [];
  const cells = new Map(s.cells.map((cell) => [cell.id, cell] as const));
  return tally.flatMap(({ cell, sticks }) => {
    const c = cells.get(cell);
    if (c === undefined) return [];
    return [
      words(
        "tally",
        c.at.x + s.pitch / 2,
        c.at.y + s.pitch + s.half + size * 0.6,
        size,
        String(sticks),
      ),
    ];
  });
}
