// What a picture of areas is once it is laid — its points, lines, figures, heights and the triangle
// whose tip slides, with the room of each —, and the plane geometry of a figure's pattern: lines of
// one way across it, cut by its sides, by which a phone tells two colours apart that an eye may not.
import type { Scene } from "../../kinds/dots/kind.js";
import type { Regions } from "../../kinds/dots/regions.js";
import type { RegionsGoal } from "../../kinds/dots/regionsPlay.js";
import type { Box, Point } from "../frame.js";
import type { SumLine } from "./under.js";

/** Words with the middle and the size of their room. */
export interface LaidWords {
  readonly at: Point;
  readonly size: Pick<Box, "width" | "height">;
  readonly words: string;
}

export interface LaidArea {
  /** The figure as the picture spells it, and its part. */
  readonly figure: string;
  readonly id: string;
  readonly corners: readonly Point[];
  /** What it comes to, where it is a whole number, and what the scene tells of it. */
  readonly value: number | null;
  readonly told: boolean;
  /** Where its number stands within it; null where its lines cut it, or are not all drawn. */
  readonly label: LaidWords | null;
  /** The colour and the pattern of its number, by the place of that among the picture's. */
  readonly look: number;
  /** The largest upright square it holds, which a finger taps. */
  readonly target: Box;
}

/** A side of the picture by its two points, with its part and the band a mark is read against. */
export interface LaidLine {
  readonly side: string;
  readonly id: string;
  readonly from: Point;
  readonly to: Point;
  readonly stretch: boolean;
  readonly outline: readonly Point[];
}

export interface LaidHeight extends LaidWords {
  readonly from: Point;
  readonly foot: Point;
  /** The square at its foot, and the line on from the side to it, where it stands past the side's end. */
  readonly corner: readonly Point[];
  readonly beyond: readonly [Point, Point] | null;
}

export interface LaidTip {
  readonly base: readonly [Point, Point];
  /** The places of the tip, each tapped by a finger where the room between them holds one. */
  readonly places: readonly {
    readonly at: Point;
    readonly box: Box;
    readonly target: Box | null;
  }[];
  readonly tips: readonly number[];
  readonly name: string | null;
  /** How far from a place the tip's letter stands. */
  readonly out: { readonly across: number; readonly down: number };
  /** The line of the tip, and the one through the base beside it. */
  readonly rails: readonly (readonly [Point, Point])[];
}

export interface LaidRegions {
  readonly regions: Regions;
  readonly goal: RegionsGoal | null;
  readonly type: number;
  readonly name: number;
  readonly points: readonly {
    readonly name: string;
    readonly at: Point;
    readonly label: Point;
    readonly box: Box;
    readonly target: Box;
  }[];
  readonly lines: readonly LaidLine[];
  /** The marks of the equal parts of a line, each where one part's middle is, and the ends of the parts. */
  readonly ticks: readonly { readonly at: Point; readonly way: number; readonly count: number }[];
  readonly dots: readonly Point[];
  readonly lengths: readonly LaidWords[];
  readonly heights: readonly LaidHeight[];
  readonly areas: readonly LaidArea[];
  /** The unit the areas are written in within their figures; null where one has no room for it. */
  readonly unit: string | null;
  readonly tip: LaidTip | null;
  /** What the scene plays, by a finger or by the tutor alone. */
  readonly plays: Scene["plays"];
  /** The line of the areas told of figures that are cut, and that of a sum. */
  readonly under: SumLine | null;
  readonly sum: SumLine | null;
  /** Which taps the picture takes, each where the scene plays it and a finger tells its targets. */
  readonly taps: ReadonlySet<"slide" | "link" | "pass">;
  readonly bottom: number;
}

/** The point of the picture of a name. */
export const pointLaid = ({ points }: Pick<LaidRegions, "points">, name: string): Point =>
  (points.find((one) => one.name === name) as LaidRegions["points"][number]).at;

/** The corners of a figure, each by its point. */
export const cornersLaid = (laid: Pick<LaidRegions, "points">, figure: string): Point[] =>
  [...figure].map((name) => pointLaid(laid, name));

/** The colours of the areas known, in order, and the ways of the lines of their patterns. */
export const COLOURS = ["blue", "yellow", "pink", "orange", "purple", "gray", "red"] as const;
const WAYS: readonly (readonly number[])[] = [[45], [135], [0], [90], [45, 135]];
/** How far apart the lines of a pattern lie. */
const GAP = 9;

/** The lines one way across a figure, each from where it comes in to where it goes out. */
function across(corners: readonly Point[], degrees: number): (readonly [Point, Point])[] {
  const turn = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  // The figure turned back, so that the lines run across.
  const turned = corners.map(({ x, y }) => ({ x: x * cos + y * sin, y: y * cos - x * sin }));
  const back = ({ x, y }: Point): Point => ({ x: x * cos - y * sin, y: x * sin + y * cos });
  const heights = turned.map(({ y }) => y);
  const lines: (readonly [Point, Point])[] = [];
  for (
    let y = (Math.floor(Math.min(...heights) / GAP) + 1) * GAP;
    y < Math.max(...heights);
    y += GAP
  ) {
    const met = turned
      .flatMap((a, i) => {
        const b = turned[(i + 1) % turned.length] as Point;
        return a.y > y === b.y > y ? [] : [a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < met.length; i += 2) {
      const [x, end] = [met[i] as number, met[i + 1] as number];
      if (end - x > 0.5) lines.push([back({ x, y }), back({ x: end, y })]);
    }
  }
  return lines;
}

/** The lines of a pattern by its place: no two colours side by side in the order share one. */
export const patternLines = (
  corners: readonly Point[],
  look: number,
): (readonly [Point, Point])[] =>
  (WAYS[look % WAYS.length] as readonly number[]).flatMap((way) => across(corners, way));
