// A block of cubes drawn in depth, in CSS pixels, as a building is: its cubes that stand, the cubes
// of a cut not yet taken in a tint of their own, the layers lifted raised off the ones below, on
// the block's floor, the faces of a block that have paint in its colour and the cubes a supposition
// counts tinted; or the cubes given in a glass box, its floor and the two walls behind them ruled
// in squares, so that the places left empty can be counted, and its edges in front. Which face of
// which cube is in sight is worked out by the small triangles the kind's rules read, a raised layer
// at half edges too.
//
// A cut is a part and a target where its cubes show, and, once it is taken, where they would show
// were it put back, so that a tap on the hole puts it back; a layer is the rest of its cubes in
// sight. The room holds the block with every layer lifted, and the layer on the table never moves.
//
// Of a cube told by its small cubes without paint, those alone are drawn, in the middle of the room
// the whole takes and on no floor, which would tell the whole's size; the painted layer laid round
// them is drawn see-through, the cubes over it. Nothing here names the DOM.

import {
  type Block,
  blockCube,
  type Cut,
  cubesAtStart,
  cutPart,
  layerPart,
  liftOf,
  raised,
  standing,
} from "../../kinds/solids/block.js";
import {
  type PaintColor,
  paintedOf,
  plainPaint,
  supposesCube,
  type Tint,
} from "../../kinds/solids/paint.js";
import {
  type Cube,
  depth,
  FACES,
  type Face,
  sight,
  type Triangle,
} from "../../kinds/solids/sight.js";
import type { Box, Point } from "../frame.js";
import type { Drawn } from "../line/shapes.js";
import {
  arrowAt,
  boxOf,
  corners,
  DEPTH,
  merged,
  type Projector,
  polygon,
  projector,
  shadeOf,
} from "./building.js";
import type { Arrow, Sizes } from "./sizes.js";

/** A part of a block as laid: round what of it is in sight, and the polygons of it. */
export interface LaidRegion {
  readonly id: string;
  readonly box: Box;
  readonly faces: readonly (readonly Point[])[];
}

export interface LaidLayer extends LaidRegion {
  readonly level: number;
  /** How many of its cubes stand. */
  readonly cubes: number;
  readonly lifted: boolean;
}

export interface LaidCut extends LaidRegion {
  readonly cut: string;
  readonly label: string | null;
  readonly taken: boolean;
}

export interface LaidBlockCube extends LaidRegion {
  readonly cube: Cube;
}

export interface LaidBlock {
  /** The room the block takes, the same whatever is taken or lifted. */
  readonly box: Box;
  readonly figures: readonly Drawn[];
  readonly layers: readonly LaidLayer[];
  readonly cubes: readonly LaidBlockCube[];
  readonly cuts: readonly LaidCut[];
  readonly arrow: Box | null;
}

/**
 * What of a block the state changes: the cuts taken, the layers lifted, the cubes a supposition
 * counts, and whether the painted layer is laid round the cubes without paint.
 */
export interface BlockNow {
  readonly taken: readonly string[];
  readonly lifted: readonly number[];
  readonly supposed?: Tint | null;
  readonly wrapped?: boolean;
}

export interface BlockOptions {
  readonly cube: number;
  readonly arrow: { readonly sizes: Arrow; readonly word: string | null } | null;
}

/** The look of a painted face: the kind's blue, or the colour the scene names. */
export const paintLook = (color: PaintColor): string =>
  color === plainPaint ? "painted" : `painted paint-${color}`;

/** How large the block is drawn, in cubes' edges, with every layer lifted that lifts. */
export function blockUnits(block: Block): { readonly width: number; readonly height: number } {
  const lifts = block.lifts.length * liftOf(block);
  return {
    width: block.long + DEPTH * block.wide,
    height: block.high + lifts + DEPTH * block.wide,
  };
}

/** A cube's edge: the panel's, or smaller where the block would pass the panel's height for it, or a width. */
export function blockEdge(block: Block, s: Sizes, width: number): number {
  const { width: across, height } = blockUnits(block);
  return Math.min(s.cube, s.blockHeight / height, width / across);
}

/**
 * The polygons round small triangles, none with a hole in it: where the triangles go round one, as
 * the top of a layer round a well, they are parted at the hole's middle.
 */
export function outlined(list: readonly Triangle[]): [number, number][][] {
  const loops = merged(list);
  const turn = (loop: readonly (readonly [number, number])[]) =>
    loop.reduce((sum, [x, y], i) => {
      const [nx, ny] = loop[(i + 1) % loop.length] as [number, number];
      return sum + x * ny - y * nx;
    }, 0);
  const hole = loops.find((loop) => turn(loop) < 0);
  if (hole === undefined) return loops;
  const across = hole.map(([x]) => x);
  const middle = Math.floor((Math.min(...across) + Math.max(...across)) / 2);
  return [
    ...outlined(list.filter(([i]) => i < middle)),
    ...outlined(list.filter(([i]) => i >= middle)),
  ];
}

const readTriangle = (key: string) => key.split(",").map(Number) as unknown as Triangle;

/** The squares of a wall or of the floor, each its four corners by the grid. */
function ruled(
  across: number,
  up: number,
  corner: (a: number, b: number) => Point,
  look: string,
): Drawn[] {
  const figures: Drawn[] = [];
  for (let b = 0; b < up; b++)
    for (let a = 0; a < across; a++)
      figures.push(
        polygon(look, [corner(a, b), corner(a + 1, b), corner(a + 1, b + 1), corner(a, b + 1)]),
      );
  return figures;
}

/** The glass box round a block: its top, its front and its right, in front of what stands in it. */
function glass({ long, wide, high }: Block, at: Projector): Drawn[] {
  const top = [at(0, 0, high), at(long, 0, high), at(long, wide, high), at(0, wide, high)];
  const front = [at(0, wide, high), at(long, wide, high), at(long, wide, 0), at(0, wide, 0)];
  const right = [at(long, wide, high), at(long, 0, high), at(long, 0, 0), at(long, wide, 0)];
  return [top, front, right].map((face) => polygon("glass", face));
}

/** Cubes without paint, each by its faces in sight among them, the farthest first. */
function plainCubes(cubes: readonly Cube[], at: Projector): Drawn[] {
  const seen = new Set([...sight(cubes).values()].map(({ face, cube }) => `${cube} ${face}`));
  return cubes
    .map((cube, i) => ({ cube, i }))
    .sort((a, b) => depth(a.cube) - depth(b.cube))
    .flatMap(({ cube, i }) =>
      FACES.filter((face) => seen.has(`${i} ${face}`)).map((face) =>
        polygon(`cube-${face}`, corners(cube, face, at)),
      ),
    );
}

const holdsCube = (cut: Cut, c: Cube) =>
  cut.cubes.some((g) => g.x === c.x && g.y === c.y && g.z === c.z);

/** The block laid from its room's top left corner, as the state has it. */
export function layBlock(block: Block, now: BlockNow, o: BlockOptions, at: Point): LaidBlock {
  const s = o.cube;
  const { long, wide, high } = block;
  const units = blockUnits(block);
  const ox = at.x + DEPTH * wide * s;
  const oy = at.y + (units.height - DEPTH * wide) * s;
  const project = projector(s, ox, oy);
  const px = ([a, b]: readonly [number, number]): Point => ({
    x: ox + a * DEPTH * s,
    y: oy + b * DEPTH * s,
  });
  const region = (list: readonly Triangle[]) => {
    const faces = outlined(list).map((loop) => loop.map(px));
    return { box: boxOf(faces.flat()), faces };
  };
  const inside = block.bare !== null;
  const figures = inside ? [] : ruled(long, wide, (x, y) => project(x, y, 0), "floor");
  if (block.glass) {
    figures.push(
      ...ruled(long, high, (x, z) => project(x, 0, z), "floor glass-wall"),
      ...ruled(wide, high, (y, z) => project(0, y, z), "floor glass-wall"),
    );
  }

  const bare = inside && now.wrapped !== true;
  const cubes = bare ? cubesAtStart(block) : standing(block, now.taken);
  const clear = inside && !bare ? " clear" : "";
  const drawn = raised(block, cubes, now.lifted);
  const seen = sight(drawn);
  const own = cubes.map((): { faces: Set<Face>; triangles: Triangle[] } => ({
    faces: new Set(),
    triangles: [],
  }));
  for (const [key, { face, cube }] of seen) {
    own[cube]?.faces.add(face);
    own[cube]?.triangles.push(readTriangle(key));
  }
  const cutOf = (c: Cube) =>
    block.cuts.find((cut) => !now.taken.includes(cut.id) && holdsCube(cut, c));
  const order = drawn
    .map((_, i) => i)
    .sort((a, b) => depth(drawn[a] as Cube) - depth(drawn[b] as Cube));
  for (const i of order) {
    const cube = cubes[i] as Cube;
    const toCut = cutOf(cube) === undefined ? "" : " to-cut";
    const painted = paintedOf(block, block.paint, cube);
    const { supposed = null } = now;
    const tinted = supposed !== null && supposesCube(block, block.paint, supposed, cube);
    for (const face of FACES) {
      if (!own[i]?.faces.has(face)) continue;
      const outline = corners(drawn[i] as Cube, face, project);
      const coloured = !tinted && painted.includes(face);
      const paint = tinted ? " tinted" : coloured ? ` ${paintLook(block.color)}` : "";
      figures.push(polygon(`cube-${face}${toCut}${paint}${clear}`, outline));
      // A thing's colour is one for every side: a face turned from the light is shaded.
      if (coloured && block.color !== plainPaint && face !== "top") {
        figures.push(polygon(shadeOf(face), outline));
      }
    }
  }
  if (block.glass) figures.push(...glass(block, project));
  // Over the clear layer, whose lines across the bare cubes would part them into more than there are.
  if (inside && !bare) figures.push(...plainCubes(cubesAtStart(block), project));

  // A cut taken holds what it showed before any was taken, so that its hole is its own whatever
  // stands behind it; one not yet taken holds what shows of it now beside those holes.
  const claimed = new Map<string, string>();
  for (const [key, { cube }] of sight(raised(block, block.cubes, now.lifted))) {
    const its = block.cuts.find(
      (cut) => now.taken.includes(cut.id) && holdsCube(cut, block.cubes[cube] as Cube),
    );
    if (its !== undefined) claimed.set(key, its.id);
  }
  for (const [key, { cube }] of seen) {
    const its = cutOf(cubes[cube] as Cube);
    if (its !== undefined && !claimed.has(key)) claimed.set(key, its.id);
  }
  const cuts = block.cuts.flatMap((cut): LaidCut[] => {
    const list = [...claimed].flatMap(([key, id]) => (id === cut.id ? [readTriangle(key)] : []));
    if (list.length === 0) return [];
    const { box, faces } = region(list);
    const taken = now.taken.includes(cut.id);
    return [{ id: cutPart(cut.id), cut: cut.id, label: cut.label, taken, box, faces }];
  });
  // What a cut taken left lies in shade, so that a hole is no cube's face.
  for (const cut of cuts) {
    if (cut.taken) figures.push(...cut.faces.map((face) => polygon("hollow", face)));
  }
  const layers = Array.from({ length: high }, (_, z) => z + 1).flatMap((level): LaidLayer[] => {
    const list = [...seen].flatMap(([key, { cube }]) =>
      cubes[cube]?.z === level - 1 && !claimed.has(key) ? [readTriangle(key)] : [],
    );
    // The cubes without paint tell no layer of the whole.
    if (list.length === 0 || bare) return [];
    return [
      {
        id: layerPart(level),
        level,
        cubes: cubes.filter((c) => c.z === level - 1).length,
        lifted: now.lifted.includes(level),
        ...region(list),
      },
    ];
  });

  let arrow: Box | null = null;
  if (o.arrow !== null) {
    const middle = project(long / 2, wide, 0);
    const laid = arrowAt(o.arrow.sizes, o.arrow.word, middle, { x: 0, y: 1 });
    figures.push(...laid.figures);
    arrow = boxOf(laid.points);
  }
  const room = [
    { x: at.x, y: at.y },
    { x: at.x + units.width * s, y: at.y + units.height * s },
  ];
  if (arrow !== null) {
    room.push({ x: arrow.x, y: arrow.y }, { x: arrow.x + arrow.width, y: arrow.y + arrow.height });
  }
  return {
    box: boxOf(room),
    figures,
    layers,
    cubes: cubes.flatMap((cube, i) => {
      const list = own[i]?.triangles ?? [];
      return list.length === 0 ? [] : [{ id: blockCube(cube), cube, ...region(list) }];
    }),
    cuts,
    arrow,
  };
}
