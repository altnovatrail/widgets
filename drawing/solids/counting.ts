// What the solver's showings of the count lay, read off the building with no search, worked out
// with no DOM: the cubes a drawing in depth hides, brought out at the building's left, level with
// their places, each whole in the solver's green with a dashed line to its place, which a dashed
// outline marks over the cubes that hide it; and every cube counted from 1, tower by tower in the
// order of the floor — the back row from the left, then the front — and each tower from its top
// cube down to the table, a disc with its number on the cube's face most in sight, a hidden cube's
// on the cube brought out. They read the building as the eye sees it, so a cube a look hides is
// brought out too and the rows counted are those the eye meets, and take the buildings beside it,
// counted on from the building's last number.
// Nothing here names the DOM.

import { cubePart } from "../../kinds/solids/count.js";
import type { Scene, Side } from "../../kinds/solids/scene.js";
import type { Rows } from "../../kinds/solids/views.js";
import type { Point } from "../frame.js";
import { circle, type Drawn, path, words } from "../line/shapes.js";
import { none, type Showing } from "./answer.js";
import {
  FACES,
  hiddenFrom,
  type LaidBuilding,
  type LaidCube,
  polygon,
  turned,
  wholeFaces,
} from "./building.js";
import type { Sizes } from "./sizes.js";

/** A building of towers as a count reads it: its rows, the eye on it and its parts' prefix. */
interface Counted {
  readonly rows: Rows;
  readonly eye: Side;
  readonly prefix: string;
}

/**
 * The buildings drawn in depth as towers, the scene's from the eye and each beside it from the
 * front; null where none is — dice, a wall, the plan given in its place, the goal of a building,
 * whose views stand for one.
 */
function buildings(scene: Scene, eye: Side): readonly Counted[] | null {
  if (scene.rows === null || scene.wall !== null || scene.planGiven) return null;
  return [
    { rows: scene.rows, eye, prefix: "" },
    ...scene.beside.map((b) => ({ rows: b.rows, eye: "front" as const, prefix: `${b.id}-` })),
  ];
}

const hiddenIn = (all: readonly Counted[]): string[] =>
  all.flatMap((b) => hiddenFrom(b.rows, b.eye, b.prefix));

/**
 * The cubes the drawing hides, brought out. Refused where no building of towers is drawn in depth,
 * and where the drawing hides no cube.
 */
export function hiddenShown(scene: Scene, eye: Side): Showing | "no-building" | "no-hidden" {
  const all = buildings(scene, eye);
  if (all === null) return "no-building";
  const out = hiddenIn(all);
  return out.length === 0 ? "no-hidden" : { ...none, out };
}

/**
 * Every cube counted from 1: building by building, tower by tower in the order of the floor as the
 * eye meets it, each tower from its top cube down; the cubes the drawing hides brought out, since
 * a hidden cube's number has no face to stand on. Refused where no building of towers is drawn in
 * depth.
 */
export function countShown(scene: Scene, eye: Side): Showing | "no-building" {
  const all = buildings(scene, eye);
  if (all === null) return "no-building";
  const counted: Record<string, number> = {};
  let n = 0;
  for (const b of all) {
    const seen = turned(b.rows, b.eye);
    seen.rows.forEach((row, r) => {
      row.forEach((cubes, p) => {
        const written = seen.at(r, p);
        for (let level = cubes; level >= 1; level--) {
          n += 1;
          counted[b.prefix + cubePart(b.rows, written.row, written.place, level)] = n;
        }
      });
    });
  }
  return { ...none, out: hiddenIn(all), counted };
}

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const tenth = (value: number): number => Math.round(value * 10) / 10;

const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});

/** How far the cubes reach across, drawn whole: from the leftmost corner to the rightmost. */
function across(cubes: readonly LaidCube[]): { readonly left: number; readonly right: number } {
  const xs = cubes.flatMap((c) => c.outline.map((p) => p.x));
  return { left: Math.min(...xs), right: Math.max(...xs) };
}

const cubesOf = (laid: LaidBuilding, parts: readonly string[]): LaidCube[] =>
  laid.towers.flatMap((t) => t.cubes.filter((c) => parts.includes(c.id)));

/**
 * The room a building keeps at its left for the cubes a showing brings out: as wide as the cubes
 * its drawing hides reach across, and the gap off the building; none where it hides none.
 */
export function outRoom(laid: LaidBuilding, s: Pick<Sizes, "outGap">): number {
  const cubes = cubesOf(laid, laid.hidden);
  if (cubes.length === 0) return 0;
  const { left, right } = across(cubes);
  return right - left + s.outGap;
}

/**
 * What a showing lays over a building as laid: over each place of a cube brought out its outline,
 * dashed; a dashed line from the place to the cube; the cubes brought out, slid to the left as one
 * so that they keep their places to each other and the rightmost stands the gap off the
 * building's room, yet none past the least x, the panel's side; and a disc with its number on each
 * cube counted, on a cube brought out the middle of its front.
 */
export function countFigures(
  laid: LaidBuilding,
  showing: Pick<Showing, "out" | "counted">,
  s: Pick<Sizes, "outGap" | "countDisc" | "countNumber">,
  least: number,
): Drawn[] {
  // From the farthest, the order a drawing in depth lays its cubes over each other.
  const out = cubesOf(laid, showing.out).sort((a, b) => a.near - b.near);
  const figures: Drawn[] = [];
  const spots = new Map<string, Point>();
  if (out.length > 0) {
    const { left, right } = across(out);
    const dx = Math.max(least - left, laid.box.x - s.outGap - right);
    const moved = out.map((c) => ({
      id: c.id,
      from: middleOf(c.outline),
      faces: wholeFaces(c.outline.map((p) => ({ x: p.x + dx, y: p.y }))),
    }));
    for (const c of out) figures.push(polygon("hidden-place", c.outline));
    for (const c of moved) {
      const y = tenth(c.from.y);
      figures.push(path("hidden-line", `M${tenth(c.from.x + dx)} ${y} L${tenth(c.from.x)} ${y}`));
    }
    for (const c of moved) {
      for (const face of FACES) figures.push(polygon(`cube-${face} out`, c.faces[face]));
      spots.set(c.id, middleOf(c.faces.front));
    }
  }
  for (const cube of laid.towers.flatMap((t) => t.cubes)) {
    const n = showing.counted[cube.id];
    const spot = spots.get(cube.id) ?? cube.spot;
    if (n === undefined || spot === null) continue;
    figures.push(
      circle("count-disc", spot.x, spot.y, s.countDisc),
      words("count-number", spot.x, spot.y, s.countNumber, String(n)),
    );
  }
  return figures;
}
