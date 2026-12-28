// A tank of water drawn in depth, in CSS pixels: a glass box with no lid, its two lengths along the
// bottom's edges and the height of the water at its left; and in a column right of it the stone,
// until it is let down, and the layer of water lifted out with how many small cubes it holds. The
// stone in the tank raises the water, whose height before is left as a dashed line. The sides keep
// their proportions but where one would be too short to be seen, and the stone is as large as reads:
// it is no measure of what it displaces. The scene's caption stands under it. Nothing here names the
// DOM.
import type { State } from "../../kinds/solids/kind.js";
import type { Scene } from "../../kinds/solids/scene.js";
import { stonePart, type Tank, tankPart, waterLayerPart } from "../../kinds/solids/tank.js";
import { LEADING, reckon } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { bar, type Drawn, words } from "../line/shapes.js";
import { boxOf, DEPTH, polygon } from "./building.js";
import { captionUnder } from "./grid.js";
import type { Sizes } from "./sizes.js";
import {
  type Language,
  layerWords,
  lengthWords,
  said,
  tankLabel,
  waterLayerLabel,
  waterWords,
} from "./text.js";

/** The boulder's outline in a square of 1, from its left foot round. */
const BOULDER = [
  [0, 1],
  [0.02, 0.62],
  [0.22, 0.3],
  [0.52, 0.12],
  [0.82, 0.34],
  [1, 0.7],
  [0.96, 1],
] as const;
/** The lit side of it. */
const LIT = [
  [0.22, 0.3],
  [0.52, 0.12],
  [0.6, 0.45],
  [0.34, 0.6],
] as const;

/** A box in depth: its length and height, and how far its back stands to the right and up. */
interface Solid {
  readonly long: number;
  readonly high: number;
  readonly deep: number;
}

/** A part of the tank's figure as laid. */
export interface LaidTankPart {
  readonly id: string;
  readonly label: string;
  readonly look: string;
  readonly box: Box;
}

export interface LaidTank {
  readonly box: Box;
  readonly figures: readonly Drawn[];
  /** The tank, its stone where it has one, and the layer lifted out where it is. */
  readonly parts: readonly LaidTankPart[];
}

/** A side drawn at a scale, no shorter than is seen. */
const drawnAs = (side: number, k: number, least: number): number => Math.max(least, side * k);

/** The four corners of a face of a box whose front's foot at the left is at a point. */
function faces({ long, high, deep }: Solid, { x, y }: Point) {
  const at = (a: number, b: number, back: boolean): Point =>
    back ? { x: x + a + deep, y: y - b - deep } : { x: x + a, y: y - b };
  return {
    top: [at(0, high, true), at(long, high, true), at(long, high, false), at(0, high, false)],
    front: [at(0, high, false), at(long, high, false), at(long, 0, false), at(0, 0, false)],
    right: [at(long, high, false), at(long, high, true), at(long, 0, true), at(long, 0, false)],
    /** The hidden edges, from the corner at the back's foot at the left. */
    back: [at(0, high, true), at(0, 0, true), at(long, 0, true), at(0, 0, false)],
  };
}

/** The tank's sides in pixels, as large as its room holds with the words of its width beside it. */
function tankSolid({ long, wide, high }: Tank, s: Sizes, beside: number): Solid {
  const { width, height, least, gap } = s.tank;
  const k = Math.min(
    width / (long + DEPTH * wide),
    (width - beside - gap / 2 - least / 2) / (long + (DEPTH * wide) / 2),
    height / (high + DEPTH * wide),
  );
  return {
    long: drawnAs(long, k, 3 * least),
    high: drawnAs(high, k, 4 * least),
    deep: drawnAs(DEPTH * wide, k, least),
  };
}

/** One layer's sides in the column's width: the tank's bottom, and as thick as is seen. */
function layerSolid({ long, wide }: Tank, s: Sizes): Solid {
  const { column, least } = s.tank;
  const k = Math.min(column / (long + DEPTH * wide), (2 * least) / (DEPTH * wide));
  return {
    long: drawnAs(long, k, 2 * least),
    high: least / 2,
    deep: drawnAs(DEPTH * wide, k, least / 2),
  };
}

const stoneFigures = (box: Box): Drawn[] => {
  const at = ([a, b]: readonly [number, number]): Point => ({
    x: box.x + a * box.width,
    y: box.y + b * box.height,
  });
  return [polygon("stone", BOULDER.map(at)), polygon("stone lit", LIT.map(at))];
};

/** The tank as the state has it, from its figure's top left corner. */
export function layTank(
  tank: Tank,
  goal: Scene["goal"],
  { sunk, out }: Pick<State, "sunk" | "out">,
  s: Sizes,
  at: Point,
  lang: Language,
): LaidTank {
  const { column, gap } = s.tank;
  const size = s.caption;
  const heights = tank.after === null ? [tank.water] : [tank.water, tank.after];
  const margin = Math.max(...heights.map((n) => reckon(lengthWords(n, lang)) * size)) + gap / 2;
  const across = lengthWords(tank.long, lang);
  const along = lengthWords(tank.wide, lang);
  const alongWide = reckon(along) * size;
  const solid = tankSolid(tank, s, alongWide);
  const front = { x: at.x + margin, y: at.y + solid.deep + solid.high };
  const right = Math.max(
    solid.long + solid.deep,
    solid.long + solid.deep / 2 + gap / 2 + alongWide,
  );
  const columnAt = front.x + right + gap;
  const up = (n: number) => (n / tank.high) * solid.high;
  const now = sunk === true && tank.after !== null ? tank.after : tank.water;
  const level = up(now);

  const figures: Drawn[] = [];
  const glass = faces(solid, front);
  const [topBack, foot, rightBack, left] = glass.back as [Point, Point, Point, Point];
  for (const end of [topBack, rightBack, left]) {
    figures.push(bar("tank-back", foot.x, foot.y, end.x, end.y, 1));
  }

  // The stone stands on the tank's floor once let down, under the water, whose layers lie over it.
  const most = s.tank.stone;
  const stone =
    tank.after === null
      ? null
      : sunk === true
        ? Math.min(most, level + solid.deep / 2 - 1, solid.long * 0.6)
        : most;
  const layer = layerSolid(tank, s);
  const stoneBox =
    stone === null
      ? null
      : sunk === true
        ? {
            x: front.x + (solid.long + solid.deep / 2 - stone) / 2,
            y: front.y - solid.deep / 4 - stone,
            width: stone,
            height: stone,
          }
        : { x: columnAt + (column - stone) / 2, y: at.y, width: stone, height: stone };
  if (stoneBox !== null) figures.push(...stoneFigures(stoneBox));

  const water = faces({ ...solid, high: level }, front);
  figures.push(
    polygon("water", water.front),
    polygon("water side", water.right),
    polygon("water top", water.top),
  );
  const one = up(1);
  if (out === true) {
    // The layer lifted out is the water's topmost: the place it leaves is dashed.
    const gone = faces({ ...solid, high: one }, { x: front.x, y: front.y - level + one });
    figures.push(polygon("water-gone", gone.front), polygon("water-gone", gone.right));
  }
  figures.push(polygon("glass", glass.front), polygon("glass", glass.right));

  // The height now at the water's edge; the one before beside it, moved off it where the two meet.
  const lead = size * LEADING;
  const label = (n: number, y: number, look: string) => {
    const text = lengthWords(n, lang);
    const wide = reckon(text) * size;
    figures.push(words(look, front.x - gap / 2 - wide / 2, y, size, text));
  };
  const nowAt = Math.min(front.y - level, front.y - size / 2);
  if (now !== tank.water) {
    const was = front.y - up(tank.water);
    figures.push(
      polygon("water-was", [
        { x: front.x, y: was },
        { x: front.x + solid.long, y: was },
      ]),
    );
    label(tank.water, Math.min(Math.max(was, nowAt + lead), front.y), "caption quiet");
  }
  label(now, nowAt, "caption");
  figures.push(
    words("caption", front.x + solid.long / 2, front.y + gap / 2 + lead / 2, size, across),
    words(
      "caption",
      front.x + solid.long + solid.deep / 2 + gap / 2 + alongWide / 2,
      front.y - solid.deep / 2 + size / 2 + gap / 4,
      size,
      along,
    ),
  );

  const parts: LaidTankPart[] = [
    {
      id: tankPart,
      label: tankLabel(tank, lang),
      look: waterWords(now, lang),
      box: boxOf([...glass.front, ...glass.right, ...glass.back]),
    },
  ];
  if (stoneBox !== null) {
    const look = sunk === true ? said(lang).inWater : "";
    parts.push({ id: stonePart, label: said(lang).stone, look, box: stoneBox });
  }
  const layerTop = at.y + (tank.after === null ? 0 : most + gap);
  const lines = layerWords(tank, goal !== null && "layer" in goal, lang);
  const under = lines.length * lead;
  if (out === true) {
    const x = columnAt + (column - layer.long - layer.deep) / 2;
    const shape = faces(layer, { x, y: layerTop + layer.deep + layer.high });
    figures.push(
      polygon("water-layer", shape.front),
      polygon("water-layer side", shape.right),
      polygon("water-layer top", shape.top),
    );
    const drawn = boxOf([...shape.front, ...shape.right, ...shape.top]);
    const first = drawn.y + drawn.height + gap / 2 + lead / 2;
    lines.forEach((text, i) => {
      figures.push(words("caption", columnAt + column / 2, first + i * lead, size, text));
    });
    const box = {
      x: columnAt,
      y: drawn.y,
      width: column,
      height: first + under - lead / 2 - drawn.y,
    };
    parts.push({ id: waterLayerPart, label: waterLayerLabel(lines), look: "", box });
  }
  const columnFoot = layerTop + layer.deep + layer.high + gap / 2 + under;
  const foots = Math.max(front.y + gap / 2 + lead, columnFoot);
  // The caption stands under the tank, lower than the column's words and never left of the figure.
  const own = { x: front.x, y: at.y, width: solid.long + solid.deep, height: foots - at.y };
  const middled = captionUnder(own, tank.label, s).box;
  const moved = Math.max(0, at.x - middled.x);
  const caption = captionUnder({ ...own, x: own.x + moved }, tank.label, s);
  figures.push(...caption.figures);
  const ends = Math.max(columnAt + column, caption.box.x + caption.box.width);
  return {
    box: { ...at, width: ends - at.x, height: caption.box.height },
    figures,
    parts,
  };
}
