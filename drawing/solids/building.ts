// A building of cubes drawn in depth, in CSS pixels, seen from the front, the right and above as the
// module's pictures see it: white cubes with grey edges on a floor of faint squares, and an arrow at
// the building's front with the scene's word for it. Each cube's front is a square, so the building
// from the front reads straight off its fronts, and a row further back stands half a cube's edge
// to the right and half of it up, its tops and right sides in sight. The eye turns it: looked at
// from a side, it is drawn so that side faces the reader, its towers keeping their parts, and with
// no arrow, its front then away from the reader or aside.
//
// The faces in sight of each cube are worked out exactly, by the small triangles of the picture
// that the kind's rules read the hidden cubes off too: a tower's and a cube's box hold their faces
// in sight and their middle is the middle of those faces, which a loop is read against where the
// boxes of a building in depth overlap; a cube wholly hidden has neither. Nothing here names the DOM.

import { cubePart } from "../../kinds/solids/count.js";
import type { Side } from "../../kinds/solids/scene.js";
import {
  type Cube,
  cubesDrawn,
  depth,
  FACES,
  type Face,
  sight,
  type Triangle,
} from "../../kinds/solids/sight.js";
import { type Rows, towerPart } from "../../kinds/solids/views.js";
import { reckon } from "../cards/picture.js";
import { type Box, boxAround, type Point } from "../frame.js";
import { type Drawn, path, words } from "../line/shapes.js";
import type { Arrow } from "./sizes.js";
import { type InSight, middleOf, spotsOf } from "./spots.js";

export {
  type Cube,
  cubesDrawn,
  FACES,
  type Face,
  sight,
  type Triangle,
  triangles,
} from "../../kinds/solids/sight.js";

/** How far a row further back stands to the right and up, per cube's edge. */
export const DEPTH = 0.5;

/** A building as the eye sees it, and where each of its towers stands in the building as written. */
export interface Turned {
  /** The towers as drawn: rows from the back, places from the left, the eye's side to the front. */
  readonly rows: number[][];
  /** The row and place, as written, of the tower drawn at a row and a place. */
  readonly at: (row: number, place: number) => { readonly row: number; readonly place: number };
}

/**
 * The building turned so that the eye's side faces the reader: from behind its rows and places run
 * the other way; from the left its rows stand left to right from the back, its places from the
 * right at the back to the left at the front; from the right its rows from the front, its places
 * from the left at the back.
 */
export function turned(rows: Rows, eye: Side): Turned {
  const R = rows.length;
  const P = rows[0]?.length ?? 0;
  const at = (row: number, place: number) => {
    switch (eye) {
      case "front":
        return { row, place };
      case "back":
        return { row: R - 1 - row, place: P - 1 - place };
      case "left":
        return { row: place, place: P - 1 - row };
      case "right":
        return { row: R - 1 - place, place: row };
    }
  };
  const across = eye === "left" || eye === "right";
  const [rowsDrawn, places] = across ? [P, R] : [R, P];
  const drawn = Array.from({ length: rowsDrawn }, (_, r) =>
    Array.from({ length: places }, (_, p) => {
      const o = at(r, p);
      return rows[o.row]?.[o.place] ?? 0;
    }),
  );
  return { rows: drawn, at };
}

/** The projection of a corner of the grid at a cube's edge from an origin. */
export type Projector = (x: number, y: number, z: number) => Point;

export const projector =
  (s: number, ox: number, oy: number): Projector =>
  (x, y, z) => ({ x: ox + (x - DEPTH * y) * s, y: oy + (DEPTH * y - z) * s });

/**
 * The corners of a face of a cube, round it, from the one at the face's top left as the reader
 * sees it: the top's back left, the front's top left, the right side's front top.
 */
export function corners(c: Cube, face: Face, at: Projector): Point[] {
  const { x, y, z } = c;
  if (face === "top")
    return [at(x, y, z + 1), at(x + 1, y, z + 1), at(x + 1, y + 1, z + 1), at(x, y + 1, z + 1)];
  if (face === "front")
    return [at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1), at(x + 1, y + 1, z), at(x, y + 1, z)];
  return [at(x + 1, y + 1, z + 1), at(x + 1, y, z + 1), at(x + 1, y, z), at(x + 1, y + 1, z)];
}

/** A cube's outline as drawn whole: its six corners, as a showing lays a cube hidden. */
function hexagon(c: Cube, at: Projector): Point[] {
  const { x, y, z } = c;
  return [
    at(x, y + 1, z),
    at(x + 1, y + 1, z),
    at(x + 1, y, z),
    at(x + 1, y, z + 1),
    at(x, y, z + 1),
    at(x, y + 1, z + 1),
  ];
}

/**
 * The three faces of a cube drawn whole, from its six corners: each face's corners round it, as
 * `corners` gives them. The corner the three share is the one no side of the outline reaches.
 */
export function wholeFaces(outline: readonly Point[]): Record<Face, Point[]> {
  const [frontLeft, frontRight, backRight, backTopRight, backTopLeft, frontTopLeft] =
    outline as readonly [Point, Point, Point, Point, Point, Point];
  const shared = {
    x: frontRight.x + frontTopLeft.x - frontLeft.x,
    y: frontRight.y + frontTopLeft.y - frontLeft.y,
  };
  return {
    top: [backTopLeft, backTopRight, shared, frontTopLeft],
    front: [frontTopLeft, shared, frontRight, frontLeft],
    right: [shared, backTopRight, backRight, frontRight],
  };
}

/** The corners of a small triangle, in CSS px from the origin. */
function triangleCorners([i, j, half]: Triangle, s: number, ox: number, oy: number): Point[] {
  const p = (a: number, b: number) => ({ x: ox + a * DEPTH * s, y: oy + b * DEPTH * s });
  return half === 0
    ? [p(i, j), p(i + 1, j), p(i, j + 1)]
    : [p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)];
}

/** The corners of a small triangle in half edges, all turning the same way round. */
const triangleGrid = ([i, j, half]: Triangle): [number, number][] =>
  half === 0
    ? [
        [i, j],
        [i + 1, j],
        [i, j + 1],
      ]
    : [
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];

/**
 * Small triangles merged into the polygons round them, in half edges: a side two of them share
 * falls away, the sides left are walked into loops — at a corner where two loops touch, the turn
 * that keeps to the loop's own inside —, and a corner on a straight side is dropped. However a face
 * is covered, a part's outline is then a few polygons, within the protocol's count, where each
 * triangle would be one of its own. The corners are whole numbers, so shared sides match exactly.
 */
export function merged(list: readonly Triangle[]): [number, number][][] {
  const key = (a: readonly number[], b: readonly number[]) => `${a.join(",")}>${b.join(",")}`;
  const sides = new Map<string, [[number, number], [number, number]]>();
  for (const tri of list) {
    const c = triangleGrid(tri);
    for (const [k, a] of c.entries()) {
      const b = c[(k + 1) % 3] as [number, number];
      if (sides.has(key(b, a))) sides.delete(key(b, a));
      else sides.set(key(a, b), [a, b]);
    }
  }
  const from = new Map<string, [number, number][]>();
  for (const [a, b] of sides.values()) {
    const ends = from.get(a.join(",")) ?? [];
    ends.push(b);
    from.set(a.join(","), ends);
  }
  const loops: [number, number][][] = [];
  for (const [first, next] of sides.values()) {
    if (!(from.get(first.join(",")) ?? []).some((b) => b.join(",") === next.join(","))) continue;
    const loop: [number, number][] = [];
    let a = first;
    let b = next;
    for (;;) {
      loop.push(a);
      const ends = from.get(a.join(",")) as [number, number][];
      ends.splice(
        ends.findIndex((e) => e.join(",") === b.join(",")),
        1,
      );
      if (b[0] === first[0] && b[1] === first[1]) break;
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const at = b;
      // The sharpest turn the way the triangles turn keeps to this loop where two touch.
      const turn = ([x, y]: [number, number]) =>
        Math.atan2(dx * (y - at[1]) - dy * (x - at[0]), dx * (x - at[0]) + dy * (y - at[1]));
      const out = from.get(b.join(",")) as [number, number][];
      a = b;
      b = out.reduce((best, e) => (turn(e) > turn(best) ? e : best), out[0] as [number, number]);
    }
    loops.push(
      loop.filter((p, k) => {
        const q = loop[(k + loop.length - 1) % loop.length] as [number, number];
        const n = loop[(k + 1) % loop.length] as [number, number];
        return (p[0] - q[0]) * (n[1] - p[1]) !== (p[1] - q[1]) * (n[0] - p[0]);
      }),
    );
  }
  return loops;
}

// A tenth of a pixel is finer than the screen shows, and keeps a path short.
const r = (value: number): number => Math.round(value * 10) / 10;

/** A closed polygon through the points, in the look named. */
export const polygon = (look: string, points: readonly Point[]): Drawn =>
  path(look, `M${points.map((p) => `${r(p.x)} ${r(p.y)}`).join(" L")} Z`);

/** The look of the shade over a face that turns from the light: the right side darker than the front. */
export const shadeOf = (face: "front" | "right"): string =>
  face === "front" ? "shade" : "shade right";

/** The box round points, with no room past them. */
export const boxOf = (points: readonly Point[]): Box => boxAround(points, 0);

/** A cube of a tower as laid: its part, its level from the table, its faces in sight and their middle. */
export interface LaidCube {
  readonly id: string;
  readonly level: number;
  /** Round its faces in sight; null for a cube wholly hidden. */
  readonly box: Box | null;
  readonly middle: Point | null;
  /**
   * Where a showing's number stands on it: the middle of what is in sight of its face most in
   * sight, the front before the top and the top before the right where two are as much, or
   * another place of its faces where a disc there would lie over another cube's; null for a cube
   * wholly hidden.
   */
  readonly spot: Point | null;
  /** How near the eye it stands as drawn: of two cubes, the greater is drawn over the other. */
  readonly near: number;
  /** Its six corners as drawn whole, as a showing lays it. */
  readonly outline: readonly Point[];
  /**
   * Its faces in sight merged into the polygons round them, the part's outline the host reads a
   * mark against: a cube wholly in sight is its six corners; none for a cube wholly hidden.
   */
  readonly faces: readonly (readonly Point[])[];
  /** Whether it stands above its tower as the scene lays it: a cube a learner put on. */
  readonly added: boolean;
}

/** A tower that holds a cube, as laid. */
export interface LaidTower {
  readonly id: string;
  /** Its row and place, counted from 1, as the building is written. */
  readonly row: number;
  readonly place: number;
  readonly cubes: readonly LaidCube[];
  /** Round its cubes' faces in sight; null for a tower wholly hidden. */
  readonly box: Box | null;
  readonly middle: Point | null;
  /** Its cubes' faces in sight merged into the polygons round them. */
  readonly faces: readonly (readonly Point[])[];
}

export interface LaidBuilding {
  /** The room the building takes, the same for every side the eye may look from. */
  readonly box: Box;
  readonly eye: Side;
  /** The floor's squares, then the faces in sight from the farthest cube to the nearest, then the arrow. */
  readonly figures: readonly Drawn[];
  readonly towers: readonly LaidTower[];
  /** The cubes wholly hidden, by their parts. */
  readonly hidden: readonly string[];
  /** The arrow and its word; null where none is drawn. */
  readonly arrow: Box | null;
}

/** How a building is laid: at a cube's edge, from an eye, with its arrow or none. */
export interface BuildingOptions {
  readonly cube: number;
  readonly eye: Side;
  /** The arrow at the front, its word or null for none; no arrow at all where null. */
  readonly arrow: { readonly sizes: Arrow; readonly word: string | null } | null;
  /**
   * The sides the eye may look from, whose drawings the room holds every one of, so that a look
   * moves nothing round the building; the eye's alone where none is given.
   */
  readonly room?: readonly Side[];
  /** What a tower's part begins with: a building beside's ID and a dash. */
  readonly prefix?: string;
  /** A class added to every figure's look, so a building drawn small has thinner edges. */
  readonly small?: boolean;
  /**
   * The towers as the scene lays them, where cubes were put on them: a cube above its tower's
   * height here is drawn in the look of a cube added.
   */
  readonly base?: Rows;
  /**
   * The towers at their tallest on the same floor: the room holds their drawing and the floor
   * stands where theirs would, so that a cube put on moves nothing round the building.
   */
  readonly most?: Rows;
  /** The towers drawn faded, by their parts, as a showing lays the towers a view does not show. */
  readonly faded?: ReadonlySet<string>;
}

/** The arrow's shaft and head pointing at the middle of the front edge from outside it, and its word. */
export function arrowAt(
  a: Arrow,
  word: string | null,
  mid: Point,
  way: Point,
): { figures: Drawn[]; points: Point[] } {
  const tip = { x: mid.x + way.x * a.off, y: mid.y + way.y * a.off };
  const tail = { x: tip.x + way.x * a.length, y: tip.y + way.y * a.length };
  const back = { x: tip.x + way.x * a.head, y: tip.y + way.y * a.head };
  const n = { x: -way.y, y: way.x };
  const w = a.width / 2;
  const h = a.head * 0.6;
  const shaft = [
    { x: tail.x + n.x * w, y: tail.y + n.y * w },
    { x: back.x + n.x * w, y: back.y + n.y * w },
    { x: back.x - n.x * w, y: back.y - n.y * w },
    { x: tail.x - n.x * w, y: tail.y - n.y * w },
  ];
  const head = [
    tip,
    { x: back.x + n.x * h, y: back.y + n.y * h },
    { x: back.x - n.x * h, y: back.y - n.y * h },
  ];
  const figures = [polygon("arrow", shaft), polygon("arrow", head)];
  const points = [...shaft, ...head];
  if (word !== null) {
    const y = tail.y + a.below;
    const half = (reckon(word) * a.size) / 2;
    figures.push(words("arrow-words", tail.x, y, a.size, word));
    points.push({ x: tail.x - half, y: y - a.size / 2 }, { x: tail.x + half, y: y + a.size / 2 });
  }
  return { figures, points };
}

/** The building drawn from an eye, its corners first worked out from an origin. */
function drawn(rows: Rows, o: BuildingOptions, eye: Side, ox: number, oy: number) {
  const s = o.cube;
  const t = turned(rows, eye);
  const R = t.rows.length;
  const P = t.rows[0]?.length ?? 0;
  const at = projector(s, ox, oy);
  const more = o.small === true ? " small" : "";
  const base = o.base;
  const isAdded = (c: Cube): boolean => {
    if (base === undefined) return false;
    const w = t.at(c.y, c.x);
    return c.z >= (base[w.row]?.[w.place] ?? 0);
  };
  const faded = o.faded;
  const isFaded = (c: Cube): boolean => {
    if (faded === undefined || faded.size === 0) return false;
    const w = t.at(c.y, c.x);
    return faded.has((o.prefix ?? "") + towerPart(rows, w.row, w.place));
  };
  const figures: Drawn[] = [];
  const points: Point[] = [];
  for (let y = 0; y < R; y++)
    for (let x = 0; x < P; x++) {
      const square = [at(x, y, 0), at(x + 1, y, 0), at(x + 1, y + 1, 0), at(x, y + 1, 0)];
      figures.push(polygon(`floor${more}`, square));
      points.push(...square);
    }
  const cubes = cubesDrawn(t.rows);
  const seen = sight(cubes);
  const owned = cubes.map(() => ({ top: [], front: [], right: [] }) as Record<Face, Triangle[]>);
  const tris = cubes.map((): Triangle[] => []);
  for (const [key, { face, cube }] of seen) {
    const tri = key.split(",").map(Number) as unknown as Triangle;
    (owned[cube] as Record<Face, Triangle[]>)[face].push(tri);
    (tris[cube] as Triangle[]).push(tri);
  }
  const inPixels = (list: readonly Triangle[]): Point[][] =>
    merged(list).map((loop) =>
      loop.map(([a, b]) => ({ x: ox + a * DEPTH * s, y: oy + b * DEPTH * s })),
    );
  const order = cubes
    .map((_, i) => i)
    .sort((a, b) => depth(cubes[a] as Cube) - depth(cubes[b] as Cube));
  for (const i of order) {
    const c = cubes[i] as Cube;
    const look = `${more}${isAdded(c) ? " added" : ""}${isFaded(c) ? " faded" : ""}`;
    points.push(...hexagon(c, at));
    for (const face of FACES) {
      if ((owned[i] as Record<Face, Triangle[]>)[face].length > 0) {
        figures.push(polygon(`cube-${face}${look}`, corners(c, face, at)));
      }
    }
  }
  let arrow: Box | null = null;
  // The arrow marks the front where it faces the reader; a building turned shows none, as the
  // front of a building looked at from behind or a side is away from the reader or under its towers.
  if (o.arrow !== null && eye === "front") {
    const mid = at(P / 2, R, 0);
    const laid = arrowAt(o.arrow.sizes, o.arrow.word, mid, { x: 0, y: 1 });
    figures.push(
      ...laid.figures.map((f) => (more === "" ? f : { ...f, look: `${f.look}${more}` })),
    );
    points.push(...laid.points);
    arrow = boxOf(laid.points);
  }
  const prefix = o.prefix ?? "";
  const inPanel = (p: Point | null | undefined): Point | null =>
    p === null || p === undefined ? null : { x: ox + p.x * DEPTH * s, y: oy + p.y * DEPTH * s };
  const spots = spotsOf(owned as readonly InSight[]);
  const boxOfTris = (list: readonly Triangle[]): Box | null =>
    list.length === 0 ? null : boxOf(list.flatMap((tri) => triangleCorners(tri, s, ox, oy)));
  const towers: LaidTower[] = [];
  const hidden: string[] = [];
  rows.forEach((row, ro) => {
    row.forEach((count, po) => {
      if (count === 0) return;
      const laidCubes: LaidCube[] = [];
      const all: Triangle[] = [];
      for (let level = 1; level <= count; level++) {
        const i = cubes.findIndex((c) => {
          const w = t.at(c.y, c.x);
          return w.row === ro && w.place === po && c.z === level - 1;
        });
        const list = tris[i] as Triangle[];
        all.push(...list);
        const id = prefix + cubePart(rows, ro, po, level);
        if (list.length === 0) hidden.push(id);
        laidCubes.push({
          id,
          level,
          box: boxOfTris(list),
          middle: inPanel(middleOf(list)),
          spot: inPanel(spots[i]),
          near: depth(cubes[i] as Cube),
          outline: hexagon(cubes[i] as Cube, at),
          faces: inPixels(list),
          added: isAdded(cubes[i] as Cube),
        });
      }
      towers.push({
        id: prefix + towerPart(rows, ro, po),
        row: ro + 1,
        place: po + 1,
        cubes: laidCubes,
        box: boxOfTris(all),
        middle: inPanel(middleOf(all)),
        faces: inPixels(all),
      });
    });
  });
  return { figures, points, towers, hidden, arrow };
}

/**
 * The cubes of a building wholly hidden from an eye, by their parts, in the order the rows are
 * written and each tower's from the table up: what the drawing from that eye shows no face of.
 */
export const hiddenFrom = (rows: Rows, eye: Side, prefix = ""): readonly string[] =>
  drawn(rows, { cube: 1, eye, arrow: null, prefix }, eye, 0, 0).hidden;

/** The box a building takes from an eye, its arrow and its word in it, drawn from the origin. */
const extent = (rows: Rows, o: BuildingOptions, eye: Side) =>
  boxOf(drawn(rows, o, eye, 0, 0).points);

/**
 * A building laid at a point: the room it takes is the largest of its drawings from every side the
 * eye may look from, and the eye's drawing stands in the middle of it.
 */
export function layBuilding(rows: Rows, o: BuildingOptions, at: Point): LaidBuilding {
  const room = o.room ?? [o.eye];
  const sized = o.most ?? rows;
  const own = extent(sized, o, o.eye);
  // Each drawing is worked out once: an eye the room names again, the eye's own above all, is here.
  const others = [...new Set(room)].filter((eye) => eye !== o.eye);
  const extents = [own, ...others.map((eye) => extent(sized, o, eye))];
  const width = Math.max(...extents.map((e) => e.width));
  const height = Math.max(...extents.map((e) => e.height));
  const ox = at.x + (width - own.width) / 2 - own.x;
  const oy = at.y + (height - own.height) / 2 - own.y;
  const laid = drawn(rows, o, o.eye, ox, oy);
  return {
    box: { x: at.x, y: at.y, width, height },
    eye: o.eye,
    figures: laid.figures,
    towers: laid.towers,
    hidden: laid.hidden,
    arrow: laid.arrow,
  };
}
