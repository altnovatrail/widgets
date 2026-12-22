// Paper on the flat panel of cells, worked out with no DOM: "fold the sheet, punch it, open it". The
// sheet is seen from straight above as it lies: a cell the paper is folded off shows the stage under
// a dashed outline, a cell a part is folded over shows that part's back, and a cell with more layers
// than one says how many in a pill in its corner. Each line the paper may fold along is drawn dashed
// across it, and a tap near it folds over the part the statement folds there, so that a learner who
// follows the statement lays the paper as it does, or the paper's narrower part, as a tap on a
// line's tab does on the table; a tap on a cell punches through every layer there and opens the
// sheet. The open sheet shows each hole in the shape the statement's punch cuts: where the holes are
// the statement's, each as the goal lays its layer, mirrored by its folds, and elsewhere the shape
// upright, since the state keeps no fold to lay a layer by.

import { punchedOf } from "../../kinds/cells/holes.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { PaperAs } from "../../kinds/cells/punch.js";
import type { SignMark, State } from "../../kinds/cells/sheet.js";
import type { Box } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { holeStamp } from "./flatSigns.js";
import type { Stamp } from "./flatThings.js";
import { foldMove, tabSide } from "./fold.js";
import { type GridLine, gridLine } from "./geometry.js";
import { type Extent, type Picture, paperExtent, picture } from "./picture.js";
import { type Language, lineLabel, text } from "./text.js";

/** Whether the scene allows paper. */
export const papers = (scene: Scene): boolean =>
  scene.operations.some(({ op }) => op.name === "paper");

/** The picture of the paper at a state, where the scene allows paper; none else. */
export const paperAt = (scene: Scene, state: State): Picture | undefined =>
  papers(scene) ? picture(scene, state) : undefined;

/** How wide a line's target is across it, at most, and as a share of a cell below that. */
export const LINE_REACH = 24;
export const LINE_SHARE = 0.6;

/** A line the paper folds along, with the band across it that takes a tap. */
export interface LineAt {
  readonly line: GridLine;
  readonly box: Box;
  /** The line drawn across the paper, from one edge of it to the other. */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
}

/** The lines the paper may fold along as it lies now, each with its band; none once it is open. */
export function linesAt(shown: Picture, cells: readonly Box[]): readonly LineAt[] {
  const laid = shown.places.filter((place) => place.layers > 0);
  if (shown.opened || laid.length === 0) return [];
  const first = cells[0];
  const side = first?.width ?? 0;
  const reach = Math.min(LINE_REACH, Math.floor(side * LINE_SHARE));
  const [r0, r1] = [Math.min(...laid.map((p) => p.row)), Math.max(...laid.map((p) => p.row))];
  const [c0, c1] = [Math.min(...laid.map((p) => p.col)), Math.max(...laid.map((p) => p.col))];
  const [x0, y0] = [first?.x ?? 0, first?.y ?? 0];
  return shown.lines.map((line): LineAt => {
    if (line.vertical) {
      const x = x0 + line.k * side;
      const [top, bottom] = [y0 + r0 * side, y0 + (r1 + 1) * side];
      return {
        line,
        box: { x: x - reach / 2, y: top, width: reach, height: bottom - top },
        from: [x, top],
        to: [x, bottom],
      };
    }
    const y = y0 + line.k * side;
    const [left, right] = [x0 + c0 * side, x0 + (c1 + 1) * side];
    return {
      line,
      box: { x: left, y: y - reach / 2, width: right - left, height: reach },
      from: [left, y],
      to: [right, y],
    };
  });
}

/** What the scene's statement folds and punches, where its goal is paper as it leaves it. */
const statedPaper = (scene: Scene): PaperAs | undefined =>
  scene.goal?.goal.name === "paper_as" ? (scene.goal.options as PaperAs) : undefined;

/** Whether a line halves the paper as it lies now. */
const halved = (e: Extent, line: GridLine): boolean => {
  const [first, last] = line.vertical ? [e.c0, e.c1] : [e.r0, e.r1];
  return line.k - first === last + 1 - line.k;
};

/**
 * The fold a tap on a line makes: the part the statement lays over along the line where it is no
 * wider than the other as the paper lies now, so that the lines tapped in another order fold too,
 * else its narrower part, the left or the top on a tie.
 */
export const foldTapped = (scene: Scene, shown: Picture, name: string): Move | undefined => {
  const line = gridLine(name);
  if (line === undefined) return undefined;
  const near = tabSide(shown, line);
  const stated = statedPaper(scene)?.lays.get(name);
  // On a tie the narrower part is the left or the top, so only there may the statement ask the other.
  const tie = halved(paperExtent(shown), line);
  return foldMove(shown, line, tie && (stated === "right" || stated === "bottom") ? "b" : near);
};

/** The cells a tap punches through: each the paper lies on while it is folded; none once open. */
export const punchable = (shown: Picture): readonly number[] =>
  shown.opened ? [] : shown.places.filter((p) => p.layers > 0).map((p) => p.index);

/** The punch a tap on a cell makes. */
export const punchTapped = (shown: Picture, cell: number): Move => ({
  paper: { punch: { cell: shown.places[cell]?.name ?? "" } },
});

/**
 * The shape of each hole the state punched, by its cell: as the goal of a statement folded and
 * punched lays it where the cells punched are the statement's holes, else its first hole's sign
 * upright, else round.
 */
export function holeShapes(scene: Scene, state: State): ReadonlyMap<number, SignMark> {
  const punched = punchedOf(scene.sheet, state);
  if (punched === undefined) return new Map();
  const goal = statedPaper(scene)?.holes;
  if (goal !== undefined && goal.size === punched.size && [...punched].every((c) => goal.has(c))) {
    return goal;
  }
  const [first] = [...(goal ?? new Map<number, SignMark>())].sort(([a], [b]) => a - b);
  const sign = first?.[1].sign;
  const shape: SignMark = sign === undefined ? {} : { sign };
  return new Map([...punched].map((cell) => [cell, shape]));
}

/** The size of a count of layers, as a share of a cell's side. */
export const LAYERS_TYPE = 0.28;

/**
 * What the paper lays at a state over the sheet: each cell it is folded off, the stage under a
 * dashed outline; each a part is folded over, the part's back; a pill with the count of layers
 * where more than one lie; each line it folds along, dashed across it; and once open, each hole.
 */
export function paperShown(
  scene: Scene,
  state: State,
  cells: readonly Box[],
): { readonly figures: readonly Drawn[]; readonly stamps: readonly Stamp[] } {
  const shown = paperAt(scene, state);
  if (shown === undefined) return { figures: [], stamps: [] };
  const side = cells[0]?.width ?? 0;
  const size = Math.max(9, Math.round(side * LAYERS_TYPE));
  const figures = shown.places.flatMap((place): Drawn[] => {
    const box = cells[place.index];
    if (box === undefined || place.hole) return [];
    if (place.paper === "none") return [rect("flat-paper-off", box.x, box.y, side, side)];
    const back = place.paper === "back" ? [rect("flat-paper-back", box.x, box.y, side, side)] : [];
    if (place.layers < 2) return back;
    const text = `×${place.layers}`;
    const [w, h] = [size * 0.62 * text.length + 6, size + 4];
    const [x, y] = [box.x + side - w - 2, box.y + 2];
    return [
      ...back,
      rect("count-pill", x, y, w, h, h / 2),
      words("count-number", x + w / 2, y + h / 2, size, text),
    ];
  });
  const lines = linesAt(shown, cells).map(({ from, to }) =>
    path("flat-fold-line", `M${from[0]} ${from[1]}L${to[0]} ${to[1]}`),
  );
  const stamps = [...holeShapes(scene, state)].flatMap(([cell, mark]) => {
    const box = cells[cell];
    return box === undefined ? [] : [holeStamp(mark, box)];
  });
  return { figures: [...figures, ...lines], stamps };
}

/** What a cell of the paper says of it: folded over, no paper, its layers, punched. */
export function paperLook(shown: Picture | undefined, cell: number, lang: Language): string[] {
  const place = shown?.places[cell];
  if (place === undefined || place.hole) return [];
  const said = text(lang);
  return [
    ...(place.paper === "none" ? [said.off] : place.paper === "back" ? [said.folded] : []),
    ...(place.layers > 1 ? [said.layers(place.layers)] : []),
    ...(place.punched ? [said.punched] : []),
  ];
}

/** The parts of the lines the paper folds along, by their names, each its band. */
export const linesParts = (
  shown: Picture | undefined,
  cells: readonly Box[],
  lang: Language,
): readonly StagePart[] =>
  shown === undefined
    ? []
    : linesAt(shown, cells).map(({ line, box }) => ({
        id: line.name,
        label: lineLabel(line.vertical, line.k, lang),
        look: "",
        box,
      }));
