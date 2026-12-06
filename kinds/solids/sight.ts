// What a drawing in depth shows of a building of cubes, worked out exactly, with no drawing: the
// reader looks from the front, the right and above, each cube's front a square, and a row further
// back stands half a cube's edge to the right and half of it up. The picture is a grid of half a
// cube's edge, each square of it cut in two small triangles along the way a row goes back; a front
// covers eight of them, a top or a right side four. A triangle shows the face of the cube nearest
// the eye that covers it, the one whose x + 2y + z is greatest, as the eye looks along one place
// to the right, two rows forward and one level up. A cube none of whose triangles is in sight is
// hidden: the count holds it hidden, and the drawing gives it no box. Whole numbers alone.
import type { Rows } from "./views.js";

/** A cube's faces in sight from the front, the right and above. */
export const FACES = ["top", "front", "right"] as const;
export type Face = (typeof FACES)[number];

/** A cube as drawn: its place along a row, its row from the back, its level from the table, from 0. */
export interface Cube {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * A small triangle of the picture: the square of the grid it lies in, by its column and row in
 * half edges, and its half — 0 the upper left, 1 the lower right of the square's diagonal from its
 * lower left corner to its upper right.
 */
export type Triangle = readonly [number, number, 0 | 1];

/** The small triangles a face of a cube covers. */
export function triangles(c: Cube, face: Face): Triangle[] {
  const i = 2 * c.x - c.y;
  const j = c.y - 2 * c.z;
  if (face === "front")
    return [-1, 0].flatMap((di) =>
      [-1, 0].flatMap((dj): Triangle[] => [
        [i + di, j + dj, 0],
        [i + di, j + dj, 1],
      ]),
    );
  if (face === "top")
    return [
      [i - 1, j - 2, 1],
      [i, j - 2, 0],
      [i, j - 2, 1],
      [i + 1, j - 2, 0],
    ];
  return [
    [i + 1, j - 2, 1],
    [i + 1, j - 1, 0],
    [i + 1, j - 1, 1],
    [i + 1, j, 0],
  ];
}

/** The cubes of drawn towers, each tower's from the table up, in the order of the rows and places. */
export function cubesDrawn(rows: Rows): Cube[] {
  return rows.flatMap((row, y) =>
    row.flatMap((cubes, x) => Array.from({ length: cubes }, (_, z) => ({ x, y, z }))),
  );
}

/** How near the eye a cube stands: of two cubes that cover one triangle, the greater shows. */
export const depth = (c: Cube) => c.x + 2 * c.y + c.z;

/**
 * What the cubes show: each small triangle in sight, by its name, with the face it shows and the
 * index of its cube, the cube nearest the eye.
 */
export function sight(cubes: readonly Cube[]): Map<string, { face: Face; cube: number }> {
  const out = new Map<string, { face: Face; cube: number }>();
  cubes.forEach((c, i) => {
    for (const face of FACES)
      for (const t of triangles(c, face)) {
        const key = t.join(",");
        const was = out.get(key);
        if (was === undefined || depth(cubes[was.cube] as Cube) < depth(c)) {
          out.set(key, { face, cube: i });
        }
      }
  });
  return out;
}
