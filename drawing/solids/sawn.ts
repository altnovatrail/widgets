// A painted block sawn apart, in CSS pixels: its layers laid side by side as seen from above, the
// top layer first, under each its name, in as many to a line as leaves the cubes largest; each
// cube a square seen from above, its four sides bent out round its middle, a side with paint in the
// paint's colour, and its middle so where its top or, on the lowest layer, its bottom has paint.
// No cube has both, a painted block being two cubes high at least. So as many regions of a square
// are painted as faces of the cube, and none lies hidden as a face does in depth. Where a
// supposition counts the cubes along the edges, a corner says that it is counted three times.
// Nothing here names the DOM.
import { type Block, blockCube, layerPart, maxBlock } from "../../kinds/solids/block.js";
import {
  type BlockFace,
  edgesOf,
  paintedOf,
  supposesCube,
  type Tint,
} from "../../kinds/solids/paint.js";
import type { Cube } from "../../kinds/solids/sight.js";
import { LEADING, reckon } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { type LaidBlockCube, type LaidLayer, paintLook } from "./block.js";
import { polygon } from "./building.js";
import type { Sizes } from "./sizes.js";
import { type Language, layerName } from "./text.js";

/** The width of a painted side's band, and the room between two cubes, of a square of 1. */
const BAND = 0.24;
const APART = 0.12;

/**
 * The least a cube is wide where a block has more cubes than one that is lifted or cut takes: its
 * layers then stand on one line of an iPad's panel, which is held to its height.
 */
const MANY_LEAST = 30;

export interface LaidSawn {
  readonly box: Box;
  readonly figures: readonly Drawn[];
  /** The layers from the table up, and the cubes in the order the block names them. */
  readonly layers: readonly LaidLayer[];
  readonly cubes: readonly (LaidBlockCube & { readonly painted: readonly BlockFace[] })[];
}

const around = ({ x, y, width, height }: Box): Point[] => [
  { x, y },
  { x: x + width, y },
  { x: x + width, y: y + height },
  { x, y: y + height },
];

/** A cube seen from above in its box: its middle and its four sides, those with paint so. */
function cubeFigures(
  box: Box,
  painted: readonly BlockFace[],
  paint: string,
  tinted: boolean,
): Drawn[] {
  const band = box.width * BAND;
  const inner = {
    x: box.x + band,
    y: box.y + band,
    width: box.width - 2 * band,
    height: box.height - 2 * band,
  };
  const [a, b, c, d] = around(box) as [Point, Point, Point, Point];
  const [e, f, g, h] = around(inner) as [Point, Point, Point, Point];
  const tint = tinted ? " tinted" : "";
  const look = (...faces: readonly BlockFace[]) =>
    `sawn-face${faces.some((face) => painted.includes(face)) ? ` ${paint}` : ""}${tint}`;
  return [
    polygon(look("back"), [a, b, f, e]),
    polygon(look("right"), [b, c, g, f]),
    polygon(look("front"), [c, d, h, g]),
    polygon(look("left"), [d, a, e, h]),
    polygon(look("top", "bottom"), [e, f, g, h]),
    ...(tinted ? [rect("tint-edge", box.x, box.y, box.width, box.height)] : []),
  ];
}

/** How the layers stand: so many to a line, each in a room of its own with its cubes at a side. */
interface Rows {
  readonly columns: number;
  readonly side: number;
  /**
   * The room of a layer across, which its name passes by no more than a quarter of the gap at each
   * side.
   */
  readonly slot: number;
}

/** The rows whose cubes are the largest within a width and the panel's height for a block. */
function rowsOf(
  { long, wide, high }: Block,
  names: readonly string[],
  s: Sizes,
  width: number,
): Rows {
  const { most } = s.sawnSquare;
  const many = long * wide * high > maxBlock;
  const least = many ? Math.min(MANY_LEAST, s.sawnSquare.least) : s.sawnSquare.least;
  const name = Math.max(...names.map((text) => reckon(text) * s.caption)) - s.sawnGap / 2;
  const under = s.captionGap + s.caption * LEADING;
  let best: Rows = { columns: 1, side: 0, slot: 0 };
  for (let columns = 1; columns <= high; columns++) {
    const across = (width - (columns - 1) * s.sawnGap) / columns;
    if (columns > 1 && across < name) break;
    const lines = Math.ceil(high / columns);
    const down = s.blockHeight - lines * under - ((lines - 1) * s.sawnGap) / 2;
    const fits = Math.max(least, down / (lines * wide));
    const side = Math.min(most, across / long, fits);
    // Of two ways alike in size the lower stands: a larger block, which would else pass the panel.
    if (side > best.side || (many && side === best.side))
      best = { columns, side, slot: Math.max(long * side, name) };
  }
  return best;
}

/** The block sawn apart from its top left corner, no wider than a width, the supposition tinted. */
export function laySawn(
  block: Block,
  supposed: Tint | null,
  s: Sizes,
  width: number,
  at: Point,
  lang: Language,
): LaidSawn {
  const { long, wide, high } = block;
  const levels = Array.from({ length: high }, (_, i) => high - i);
  const names = levels.map((level) => layerName(level, high, lang));
  const { columns, side, slot } = rowsOf(block, names, s, width);
  const plan = { width: long * side, height: wide * side };
  const paint = paintLook(block.color);
  const figures: Drawn[] = [];
  const layers: LaidLayer[] = [];
  const cubes: (LaidBlockCube & { readonly painted: readonly BlockFace[] })[] = [];
  let y = at.y;
  let bottom = at.y;
  for (const [i, level] of levels.entries()) {
    const column = i % columns;
    if (column === 0 && i > 0) y = bottom + s.sawnGap / 2;
    // A last line of fewer layers stands in the middle under the lines above it.
    const inLine = Math.min(columns, high - (i - column));
    const inset = ((columns - inLine) * (slot + s.sawnGap)) / 2;
    const x = at.x + inset + column * (slot + s.sawnGap) + (slot - plan.width) / 2;
    const room = { x, y, ...plan };
    const lead = s.caption * LEADING;
    const under = y + plan.height + s.captionGap;
    const middle = x + plan.width / 2;
    figures.push(words("caption", middle, under + lead / 2, s.caption, names[i] as string));
    bottom = under + lead;
    const own = block.cubes.filter((c) => c.z === level - 1);
    const boxOfCube = (c: Cube): Box => ({
      x: x + (c.x + APART / 2) * side,
      y: y + (c.y + APART / 2) * side,
      width: (1 - APART) * side,
      height: (1 - APART) * side,
    });
    for (const cube of own) {
      const painted = paintedOf(block, block.paint, cube);
      const box = boxOfCube(cube);
      const tinted = supposed !== null && supposesCube(block, block.paint, supposed, cube);
      figures.push(...cubeFigures(box, painted, paint, tinted));
      const times = supposed !== null && "edges" in supposed ? edgesOf(block, cube) : 0;
      if (times > 1) {
        const [cx, cy] = [box.x + box.width / 2, box.y + box.height / 2];
        const size = box.width * 0.62;
        figures.push(
          rect("times-ground", cx - size / 2, cy - size / 2, size, size),
          words("times", cx, cy, size, String(times)),
        );
      }
      cubes.push({ id: blockCube(cube), cube, painted, box, faces: [around(box)] });
    }
    layers.unshift({
      id: layerPart(level),
      level,
      cubes: own.length,
      lifted: false,
      box: room,
      faces: [around(room)],
    });
  }
  const order = new Map(block.cubes.map((c, i) => [blockCube(c), i]));
  cubes.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const across = columns * slot + (columns - 1) * s.sawnGap;
  return { box: { ...at, width: across, height: bottom - at.y }, figures, layers, cubes };
}
