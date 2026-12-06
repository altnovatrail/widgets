// What the panel of cards lays for domino tiles, worked out from the scene and the width alone: the
// side of a half, one for every tile of the scene, so that a tile laid in a gap takes the gap's box
// exactly; a group of tiles apart in a row, flat or upright, end to end in a chain on one line, or
// end to end round the edge of a rectangle, a ring; the halves and the joints of each; and a
// half's figures — its dots as a die lays them, a "?" or a cloud. Nothing here names the DOM: the
// layout places the boxes, the drawing lays the figures.

import type { Card, Group, Half, Scene } from "../../kinds/cards/scene.js";
import { joinId, joints } from "../../kinds/cards/tiles.js";
import type { Box, Point } from "../frame.js";
import { frameBetween } from "../line/layout.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import { dotsOf } from "../line/thing.js";
import type { Device } from "./picture.js";

/** The sizes of tiles in CSS px, on one device. */
export interface TileSize {
  /** A half's side where every line of tiles takes it: a tile is two of them. */
  readonly half: number;
  /** The least a half shrinks to so that a line of tiles fits, past a finger's 24. */
  readonly least: number;
  /** Between two tiles that lie apart. */
  readonly apart: number;
}

/**
 * The lesson on dominoes lays a half of 28 on a phone and of 44 on an iPad, tiles that lie apart
 * 6 from each other on a phone; a chain of six takes halves of 24, the least.
 */
export const TILE_SIZES: Readonly<Record<Device, TileSize>> = {
  phone: { half: 28, least: 24, apart: 6 },
  ipad: { half: 44, least: 24, apart: 12 },
};

/** A dot's radius in a half's square of 100: on a half of 28, a dot 4 CSS px across. */
export const DOT = 7;

/** Whether a group is one of tiles: every card of it a tile. */
export const isTiles = (group: Group): boolean =>
  group.cards.length > 0 && group.cards.every((card) => card.tile !== null);

/** How a group lays its tiles: a row where it names none. */
const layoutOf = (group: Group) => group.layout ?? "row";

/**
 * The sides of the rectangle a ring of tiles goes round, in halves: as square as its count allows,
 * its edge as many halves as its tiles have, so three tiles go round 3 by 2 and six round 4 by 4.
 */
export function ringSides(count: number): { readonly across: number; readonly down: number } {
  const both = count + 2;
  return { across: Math.ceil(both / 2), down: Math.floor(both / 2) };
}

/** The squares of a ring's edge, by column and row, clockwise from the top-left corner. */
export function ringSquares(count: number): readonly Point[] {
  const { across, down } = ringSides(count);
  const squares: Point[] = [];
  for (let x = 0; x < across; x += 1) squares.push({ x, y: 0 });
  for (let y = 1; y < down; y += 1) squares.push({ x: across - 1, y });
  for (let x = across - 2; x >= 0; x -= 1) squares.push({ x, y: down - 1 });
  for (let y = down - 2; y >= 1; y -= 1) squares.push({ x: 0, y });
  return squares;
}

/** How wide a line of tiles of a group is at a half's side, all its tiles in the line. */
function lineWidth(group: Group, half: number, on: Device): number {
  const n = group.cards.length;
  const layout = layoutOf(group);
  if (layout === "chain") return 2 * n * half;
  if (layout === "ring") return ringSides(n).across * half;
  const tile = group.upright ? half : 2 * half;
  return n * tile + (n - 1) * TILE_SIZES[on].apart;
}

/**
 * The side of a half on a scene at a width: the device's where every line of tiles fits, else the
 * largest whole one at which every chain, ring and row fits in one line. A row shrinks it no lower
 * than the least, and one that passes the width even there shrinks it not at all, since it goes on
 * in lines whatever the side; a chain and a ring, which cannot break, shrink it as far as they need
 * to stay within the width, on a widget narrower than a phone's sheet below the least too.
 */
export function halfSide(scene: Scene, width: number, on: Device): number {
  const t = TILE_SIZES[on];
  let half = t.half;
  for (const group of scene.groups.filter(isTiles)) {
    const breaks = layoutOf(group) === "row";
    if (breaks && lineWidth(group, t.least, on) > width) continue;
    const least = breaks ? t.least : 1;
    while (half > least && lineWidth(group, half, on) > width) half -= 1;
  }
  return half;
}

/** A tile where it lies: its box and its two halves' boxes, its first half first. */
export interface TileLaid {
  readonly id: string;
  readonly box: Box;
  readonly halves: readonly [Box, Box];
}

/** A joint where two neighbours touch, by its part's ID, and its frame's box. */
export interface JointLaid {
  readonly id: string;
  readonly box: Box;
}

/** A group's tiles laid from a point, its top left corner, with its joints, and the room they take. */
export interface TilesLaid {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly TileLaid[];
  readonly joints: readonly JointLaid[];
}

const square = (x: number, y: number, side: number): Box => ({ x, y, width: side, height: side });

const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
};

const middle = (b: Box): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

/**
 * A chain's or a ring's tiles, from the top left corner at the origin: a chain end to end on one
 * line, a ring round its rectangle's edge, each tile's first half the one met first, so its bottom
 * side reads right to left; and each joint's frame, centred on the edges that touch, as high as a
 * half and at least 12 CSS px across, as the gaps of a line of things are framed.
 */
export function endToEnd(group: Group, half: number): TilesLaid {
  const n = group.cards.length;
  const ring = group.layout === "ring";
  const squares = ring
    ? ringSquares(n)
    : Array.from({ length: 2 * n }, (_, i): Point => ({ x: i, y: 0 }));
  const tiles = group.cards.map((card, i): TileLaid => {
    const a = squares[2 * i] as Point;
    const b = squares[2 * i + 1] as Point;
    const halves = [
      square(a.x * half, a.y * half, half),
      square(b.x * half, b.y * half, half),
    ] as const;
    return { id: card.id, box: union(halves[0], halves[1]), halves };
  });
  const byId = new Map(tiles.map((t) => [t.id, t] as const));
  const laid = joints(group).map(([a, b]): JointLaid => {
    const from = byId.get(a.id) as TileLaid;
    const to = byId.get(b.id) as TileLaid;
    return {
      id: joinId(a.id, b.id),
      box: frameBetween(middle(from.halves[1]), middle(to.halves[0]), half).box,
    };
  });
  const { across, down } = ring ? ringSides(n) : { across: 2 * n, down: 1 };
  return { width: across * half, height: down * half, tiles, joints: laid };
}

/** A row's tile at the origin: its halves side by side, or one over the other where it stands up. */
export function apart(card: Card, half: number, upright: boolean): TileLaid {
  const halves = [
    square(0, 0, half),
    upright ? square(0, half, half) : square(half, 0, half),
  ] as const;
  return { id: card.id, box: union(halves[0], halves[1]), halves };
}

/** A tile's box and halves moved by an offset. */
export function moved(tile: TileLaid, by: Point): TileLaid {
  const move = (b: Box): Box => ({ ...b, x: b.x + by.x, y: b.y + by.y });
  return {
    id: tile.id,
    box: move(tile.box),
    halves: [move(tile.halves[0]), move(tile.halves[1])],
  };
}

/** The hairline across a tile between its halves, from one end of the edge they share to the other. */
export function split(halves: readonly [Box, Box]): { readonly from: Point; readonly to: Point } {
  const [a, b] = halves;
  if (a.y === b.y) {
    const x = a.x < b.x ? a.x + a.width : b.x + b.width;
    return { from: { x, y: a.y }, to: { x, y: a.y + a.height } };
  }
  const y = a.y < b.y ? a.y + a.height : b.y + b.height;
  return { from: { x: a.x, y }, to: { x: a.x + a.width, y } };
}

/** A tile's corners, by the side of its half. */
export const tileCorner = (half: number): number => Math.round(half * 0.18);

/**
 * A half's figures in stage pixels within its square: its dots as a die lays them, none for a
 * blank; a "?" on a dashed square; or a cloud. Their classes are the look's: `pip`, `ask-half`,
 * `ask` and `cloud`.
 */
export function halfFigures(half: Half, box: Box): readonly Drawn[] {
  const s = box.width;
  const at = (x: number, y: number): Point => ({
    x: box.x + (x * s) / 100,
    y: box.y + (y * s) / 100,
  });
  if (typeof half === "number") {
    return dotsOf(half).map(([x, y]) => {
      const p = at(x, y);
      return circle("pip", p.x, p.y, (DOT * s) / 100);
    });
  }
  if (half === "?") {
    const inset = s * 0.14;
    const mid = at(50, 52);
    return [
      rect("ask-half", box.x + inset, box.y + inset, s - 2 * inset, s - 2 * inset, s * 0.12),
      words("ask", mid.x, mid.y, s * 0.55, "?"),
    ];
  }
  // A cloud of three puffs on a flat base, covering the dots it hides.
  const puff = (x: number, y: number, r: number) => {
    const p = at(x, y);
    return circle("cloud", p.x, p.y, (r * s) / 100);
  };
  const base = at(30, 56);
  return [
    puff(32, 58, 16),
    puff(52, 44, 21),
    puff(70, 57, 16),
    rect("cloud", base.x, base.y, (44 * s) / 100, (18 * s) / 100, (8 * s) / 100),
  ];
}
