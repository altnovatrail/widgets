// The floor a learner builds on, in CSS pixels: the building that stands drawn in depth, and beside
// it its floor seen from above, the back row at the top, each place with how many cubes stand on it,
// a target; the front of both marked by a thick edge and its word. The views told lie over them,
// and on each square the building that stands shows a small square is laid: within a square told
// where it comes right, ringed where the view told has none, so that a square told and empty is
// still to come; a view that comes right whole is framed and ticked. A building supposed stands in
// place of the learner's, in the look of cubes put on. Nothing here names the DOM.
import {
  type Build,
  givesView,
  placePart,
  standsOf,
  standsPart,
} from "../../kinds/solids/build.js";
import { cubesOf } from "../../kinds/solids/count.js";
import type { State } from "../../kinds/solids/kind.js";
import type { Scene } from "../../kinds/solids/scene.js";
import { type Rows, sideView, topView } from "../../kinds/solids/views.js";
import type { Box, Point } from "../frame.js";
import { bar, circle, type Drawn, path, rect } from "../line/shapes.js";
import { layBuilding } from "./building.js";
import { captionUnder, type LaidSquare, type LaidView } from "./grid.js";
import { type LaidPlanSquare, planFigures } from "./plan.js";
import type { Sizes } from "./sizes.js";
import { cubesWords, type Language, placeLabel, said } from "./text.js";

/** The building that stands on a scene's floor, and whether it is one supposed. */
export interface Standing {
  readonly stands: Rows;
  readonly supposed: boolean;
}

/** The building that stands and the plan of its floor, as laid from the site's top left corner. */
export interface LaidSite {
  readonly box: Box;
  /** The room of the building in depth, the same whatever stands. */
  readonly stands: { readonly id: typeof standsPart; readonly box: Box };
  /** The places of the floor, each its own part, rows from the back. */
  readonly places: readonly LaidPlanSquare[];
  readonly figures: readonly Drawn[];
}

/** The building that stands and its floor from above, their fronts and their captions on one line. */
export function laySite(
  { rows, places, high }: Build,
  { stands, supposed }: Standing,
  s: Sizes,
  gap: number,
  at: Point,
  lang: Language,
): LaidSite {
  const every = (n: number): Rows => stands.map((row) => row.map(() => n));
  const options = {
    cube: s.cube,
    eye: "front" as const,
    arrow: null,
    most: every(high),
    ...(supposed ? { base: every(0) } : {}),
  };
  const sized = layBuilding(stands, options, { x: 0, y: 0 }).box;
  const side = s.planSquare;
  const plan = { width: places * side, height: rows * side };
  const height = Math.max(sized.height, plan.height);
  const building = layBuilding(stands, options, { x: at.x, y: at.y + height - sized.height });
  const x0 = at.x + sized.width + gap;
  const y0 = at.y + height - plan.height;
  const squares = stands.flatMap((row, r) =>
    row.map((n, p): LaidPlanSquare => {
      const id = placePart(p, r);
      return {
        id,
        square: id,
        box: { x: x0 + p * side, y: y0 + r * side, width: side, height: side },
        ground: true,
        number: n === 0 ? null : n,
        label: placeLabel(p + 1, r + 1, lang),
      };
    }),
  );
  const foot = at.y + height;
  // One line each, or a count of more digits would grow the caption under what stands.
  const caption = (box: Box, text: string) =>
    captionUnder(box, text, { ...s, captionLeast: sized.width + plan.width });
  const own = caption(building.box, cubesWords(cubesOf(stands), lang));
  const floor = caption({ x: x0, y: y0, ...plan }, said(lang).frontWord);
  return {
    box: {
      ...at,
      width: x0 + plan.width - at.x,
      height: Math.max(own.box.y + own.box.height, floor.box.y + floor.box.height) - at.y,
    },
    stands: { id: standsPart, box: building.box },
    places: squares,
    figures: [
      ...building.figures,
      ...planFigures(squares, null, s),
      bar("ground", at.x, foot, at.x + places * s.cube, foot, s.ground),
      bar("ground", x0, foot, x0 + plan.width, foot, s.ground),
      ...own.figures,
      ...floor.figures,
    ],
  };
}

/** Whether the building shows a square of a view told, from the view's side or from above. */
function stood(told: Scene["views"][number], stands: Rows) {
  if ("top" in told) {
    const top = topView(stands);
    return ({ column, level }: LaidSquare) => (top[top.length - level]?.[column - 1] ?? 0) > 0;
  }
  const shows = told.from === null || told.from === "top" ? [] : sideView(stands, told.from);
  return ({ column, level }: LaidSquare) => (shows[column - 1] ?? 0) >= level;
}

/** What the building that stands shows of a view told, laid over it. */
export interface LaidStood {
  readonly figures: readonly Drawn[];
  /** Whether the building gives the view. */
  readonly right: boolean;
  /** The squares it shows, by their parts. */
  readonly squares: ReadonlySet<string>;
}

export function layStood(
  view: LaidView,
  told: Scene["views"][number],
  stands: Rows,
  s: Pick<Sizes, "square" | "caption">,
): LaidStood {
  const shows = view.squares.filter(stood(told, stands));
  const right = givesView(stands, told);
  const side = s.square;
  const inset = side * 0.25;
  const figures: Drawn[] = shows.flatMap(({ box, filled }) => {
    const { x, y } = box;
    const own = rect("stood", x + inset, y + inset, side - 2 * inset, side - 2 * inset);
    const over = side * 0.1;
    return filled
      ? [own]
      : [own, rect("ring", x + over, y + over, side - 2 * over, side - 2 * over, side * 0.15)];
  });
  if (right) {
    const { x, y, width, height } = view.grid;
    const r = s.caption / 2;
    const [cx, cy] = [x + width, y + r / 3];
    figures.push(
      rect("view-right", x, y, width, height),
      circle("tick-disc", cx, cy, r),
      path(
        "tick",
        `M${cx - r * 0.5} ${cy} L${cx - r * 0.1} ${cy + r * 0.4} L${cx + r * 0.5} ${cy - r * 0.4}`,
      ),
    );
  }
  return { figures, right, squares: new Set(shows.map((q) => q.id)) };
}

/** The building that stands on a scene's floor in a state. */
export const standing = (scene: Scene, state: Pick<State, "stands" | "supposed">): Standing => ({
  stands: standsOf(scene, state),
  supposed: state.supposed != null && "stands" in state.supposed,
});
