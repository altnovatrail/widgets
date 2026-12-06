// A row of towers a learner makes into a wall, laid in CSS pixels: the building drawn in depth on a
// floor as long as the wall, the cubes a learner put on in the look of a cube added, and each
// place of the wall a target as tall as the wall stands, so that a tap on an empty place or above a
// low tower puts a cube there; the room is the whole wall's, so a cube put on moves nothing.
// Nothing here names the DOM.

import { type Wall, wallPart } from "../../kinds/solids/count.js";
import type { Rows } from "../../kinds/solids/views.js";
import type { Box, Point } from "../frame.js";
import { type BuildingOptions, type LaidBuilding, layBuilding } from "./building.js";

/** The row as the scene lays it, with the cubes put on it, and as the whole wall, each as long as the wall. */
export function wallRows(
  rows: Rows,
  wall: Wall,
  added: Readonly<Record<string, number>>,
): { readonly base: Rows; readonly now: Rows; readonly most: Rows } {
  const places = Array.from({ length: wall.length }, (_, p) => p);
  const base = [places.map((p) => rows[0]?.[p] ?? 0)];
  const now = [places.map((p) => (rows[0]?.[p] ?? 0) + (added[wallPart(p + 1)] ?? 0))];
  const most = [places.map(() => wall.height)];
  return { base, now, most };
}

/** A place of the wall: its tower's part, and the room its tower takes at the wall's height. */
export interface WallPlace {
  readonly id: string;
  readonly box: Box;
  readonly middle: Point;
}

export interface LaidWall extends LaidBuilding {
  /** Each place of the wall from the left, past the row's end too. */
  readonly places: readonly WallPlace[];
}

/** The row with the cubes put on it, from the front, its places as tall as the wall. */
export function layWall(
  rows: Rows,
  wall: Wall,
  added: Readonly<Record<string, number>>,
  o: Omit<BuildingOptions, "eye" | "room" | "base" | "most" | "prefix">,
  at: Point,
): LaidWall {
  const r = wallRows(rows, wall, added);
  const options = { ...o, eye: "front" as const, base: r.base, most: r.most };
  const laid = layBuilding(r.now, options, at);
  const whole = layBuilding(r.most, options, at);
  // A tower's top and right side reach half an edge over the next place's front, so each target
  // stops where the next front begins and a tap on a front puts the cube on its own tower; the
  // last keeps its right side.
  const places = whole.towers.map((t, i) => {
    const b = t.box as Box;
    const width = i === whole.towers.length - 1 ? b.width : o.cube;
    const box = { x: b.x, y: b.y, width, height: b.height };
    return { id: t.id, box, middle: { x: b.x + width / 2, y: b.y + b.height / 2 } };
  });
  return { ...laid, places };
}
