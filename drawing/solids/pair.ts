// Two blocks of small cubes beside each other in depth, in CSS pixels, both at one size of cube, so
// that one is seen to be as large as it is beside the other, and on one table. A block taken apart
// lies as its layers seen from above, beside one another in the room it had whole; a second block
// that copies of the first are laid in is a glass box, the copies in two shades by turns so that
// each is told from its neighbours. Nothing here names the DOM.
import type { Block } from "../../kinds/solids/block.js";
import type { State } from "../../kinds/solids/kind.js";
import {
  fitOf,
  type Pair,
  type PairName,
  pairNames,
  pairPart,
  type Solid,
} from "../../kinds/solids/pair.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, rect } from "../line/shapes.js";
import { layBlock } from "./block.js";
import { DEPTH, type Projector, polygon, projector } from "./building.js";
import { captionUnder } from "./grid.js";
import type { Sizes } from "./sizes.js";
import { type Language, solidLabel, solidLook } from "./text.js";

export interface LaidSolid {
  readonly id: string;
  readonly name: PairName;
  readonly label: string;
  readonly look: string;
  /** The room of the block, whole or apart. */
  readonly box: Box;
}

export interface LaidPair {
  readonly box: Box;
  readonly solids: readonly LaidSolid[];
  readonly figures: readonly Drawn[];
}

/** How large a block is drawn, in cubes' edges. */
const units = ({ long, wide, high }: Solid) => ({
  width: long + DEPTH * wide,
  height: high + DEPTH * wide,
});

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** A block as the drawing of a block reads one: every cube of it, or an empty box of glass. */
const blockOf = ({ long, wide, high, label }: Solid, glass: boolean): Block => ({
  long,
  wide,
  high,
  label,
  cubes: glass
    ? []
    : range(high).flatMap((z) => range(wide).flatMap((y) => range(long).map((x) => ({ x, y, z })))),
  cuts: [],
  lifts: [],
  glass,
  given: false,
  paint: [],
  color: "blue",
  saw: false,
  bare: null,
});

/** The width a block takes at a cube's edge, its caption under it where that is wider. */
const slotOf = (solid: Solid, edge: number, s: Sizes): number => {
  const { width, height } = units(solid);
  const room = { x: 0, y: 0, width: width * edge, height: height * edge };
  return captionUnder(room, solid.label, s).box.width;
};

/** The cube's edge both blocks are drawn at within a width, smaller where their captions ask it. */
export function pairEdge({ first, second }: Pair, s: Sizes, width: number): number {
  const both = [first, second];
  let edge = Math.min(
    s.pairCube,
    s.blockHeight / Math.max(...both.map((solid) => units(solid).height)),
  );
  const across = () => both.reduce((sum, solid) => sum + slotOf(solid, edge, s), s.pairGap);
  while (edge > 1 && across() > width) edge -= 0.25;
  return edge;
}

/** So many copies of the first in the second, from its floor up, each row from the left at the back. */
function copiesIn({ first, second }: Pair, n: number, at: Projector): Drawn[] {
  const [along, across] = fitOf({ first, second, brick: false }) ?? [1, 1, 1];
  const { long, wide, high } = first;
  // Placed so, each copy is drawn over those behind it, at its left and under it.
  return range(n).flatMap((i) => {
    const [a, b, c] = [i % along, Math.floor(i / along) % across, Math.floor(i / (along * across))];
    const [x, y, z] = [a * long, b * wide, c * high];
    const [X, Y, Z] = [x + long, y + wide, z + high];
    const shade = (a + b + c) % 2 === 0 ? "copy" : "copy other";
    return [
      polygon(`${shade} copy-top`, [at(x, y, Z), at(X, y, Z), at(X, Y, Z), at(x, Y, Z)]),
      polygon(`${shade} copy-front`, [at(x, Y, Z), at(X, Y, Z), at(X, Y, z), at(x, Y, z)]),
      polygon(`${shade} copy-right`, [at(X, Y, Z), at(X, y, Z), at(X, y, z), at(X, Y, z)]),
    ];
  });
}

/** The layers of a block as squares from above, as large as its room holds them. */
function layersIn({ long, wide, high }: Solid, room: Box, gap: number): Drawn[] {
  let best = { columns: 1, side: 0 };
  for (let columns = 1; columns <= high; columns++) {
    const lines = Math.ceil(high / columns);
    const across = (room.width - (columns - 1) * gap) / (columns * long);
    const down = (room.height - (lines - 1) * gap) / (lines * wide);
    const side = Math.min(across, down);
    if (side > best.side) best = { columns, side };
  }
  const { columns, side } = best;
  const lines = Math.ceil(high / columns);
  const width = columns * long * side + (columns - 1) * gap;
  const height = lines * wide * side + (lines - 1) * gap;
  const x0 = room.x + (room.width - width) / 2;
  const y0 = room.y + (room.height - height) / 2;
  return range(high).flatMap((layer) => {
    const x = x0 + (layer % columns) * (long * side + gap);
    const y = y0 + Math.floor(layer / columns) * (wide * side + gap);
    return range(wide * long).map((i) =>
      rect("layer-square", x + (i % long) * side, y + Math.floor(i / long) * side, side, side),
    );
  });
}

/** The two blocks as the state has them, from their figure's top left corner. */
export function layPair(
  pair: Pair,
  state: Pick<State, "apart" | "laid" | "supposed">,
  s: Sizes,
  width: number,
  at: Point,
  lang: Language,
): LaidPair {
  const edge = pairEdge(pair, s, width);
  const { supposed = null } = state;
  const [along, across] = fitOf(pair) ?? [0, 0, 0];
  const laid = pair.brick ? (state.laid ?? 0) * along * across : null;
  const copies = supposed !== null && "copies" in supposed ? supposed.copies : laid;
  const table = at.y + edge * Math.max(units(pair.first).height, units(pair.second).height);
  const figures: Drawn[] = [];
  const solids: LaidSolid[] = [];
  let x = at.x;
  let foot = table;
  for (const name of pairNames) {
    const solid = pair[name];
    const own = units(solid);
    const slot = slotOf(solid, edge, s);
    const room = {
      x: x + (slot - own.width * edge) / 2,
      y: table - own.height * edge,
      width: own.width * edge,
      height: own.height * edge,
    };
    const filled = name === "second" ? copies : null;
    const apart = filled === null && (state.apart ?? []).includes(name);
    if (apart) figures.push(...layersIn(solid, room, s.pairGap / 4));
    else {
      const block = layBlock(
        blockOf(solid, filled !== null),
        { taken: [], lifted: [] },
        { cube: edge, arrow: null },
        room,
      );
      if (filled === null) figures.push(...block.figures);
      else {
        // The copies stand between the box's floor and walls and the glass before them.
        const before = block.figures.filter((f) => f.look !== "glass");
        const ox = room.x + DEPTH * solid.wide * edge;
        const oy = room.y + solid.high * edge;
        figures.push(
          ...before,
          ...copiesIn(pair, filled, projector(edge, ox, oy)),
          ...block.figures.filter((f) => f.look === "glass"),
        );
      }
    }
    const caption = captionUnder(room, solid.label, s);
    figures.push(...caption.figures);
    foot = Math.max(foot, caption.box.y + caption.box.height);
    solids.push({
      id: pairPart(name),
      name,
      label: solidLabel(solid, name, lang),
      look: solidLook(solid, { apart, copies: filled }, lang),
      box: room,
    });
    x += slot + s.pairGap;
  }
  return {
    box: { ...at, width: x - s.pairGap - at.x, height: foot - at.y },
    solids,
    figures,
  };
}
