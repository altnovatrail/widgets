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
// Paper that opens fold by fold stays folded once it is punched: a button under the sheet opens
// its last fold, the holes copied across the line, until the sheet lies open, and each hole shows
// its shape at every step as its layer lies, wherever the learner punched. Such paper folds aslant
// too: a line from corner to corner takes a tap along it, the triangle folded shows half of each
// cell on the fold, and the fold stays drawn, an edge while it is closed and a crease once opened.
// On paper only shown an option of a fork may lay the open sheet with its holes where it supposes
// them, each where none comes ringed. How many layers lie on a
// cell it does not say, since such a scene asks the learner to count them. An arrow beside the button
// takes the learner's last move back, as far as the scene's start or a lesson's step laid the paper.
// Paper only shown lays neither, keeps no room for them and takes no tap.

import { punchedOf } from "../../kinds/cells/holes.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import type { PaperOptions } from "../../kinds/cells/paper.js";
import { UNDO_PART, UNFOLD_PART } from "../../kinds/cells/parts.js";
import { type PaperAs, shapeAt } from "../../kinds/cells/punch.js";
import { type SignMark, type State, signLies } from "../../kinds/cells/sheet.js";
import { isOpen, type Kept, keptOf, keptSteps } from "../../kinds/cells/unfold.js";
import type { Device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type Drawn, path, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { holeStamp } from "./flatSigns.js";
import type { Stamp } from "./flatThings.js";
import { foldMove, tabSide } from "./fold.js";
import { type GridLine, gridLine } from "./geometry.js";
import { type Extent, type Picture, type Place, paperExtent, picture } from "./picture.js";
import { type Crease, creaseBand, creaseBox, creasePath, creasesOf, openedPath } from "./slants.js";
import { flatWords, type Language, lineLabel, signLiesSaid, text } from "./text.js";

/** Whether the scene allows paper. */
export const papers = (scene: Scene): boolean =>
  scene.operations.some(({ op }) => op.name === "paper");

const paperOf = (scene: Scene): PaperOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "paper")?.options as PaperOptions | undefined;

/** The most punches of the scene's paper where it opens fold by fold; undefined on any other. */
const mostPunches = (scene: Scene): number | undefined => paperOf(scene)?.unfold;

/** Whether the scene's paper opens fold by fold. */
export const unfolds = (scene: Scene): boolean => mostPunches(scene) !== undefined;

/** Whether the scene's paper is only shown: no tap folds, punches or opens it. */
export const onlyShown = (scene: Scene): boolean => paperOf(scene)?.shown === true;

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

/** How wide a slanting line's band is across it, on cells of a size. */
const reachOf = (cells: readonly Box[]): number =>
  Math.min(LINE_REACH, Math.floor((cells[0]?.width ?? 0) * LINE_SHARE));

/**
 * The slanting lines a tap folds the paper along, each with its band and its fold: the part the
 * statement lays over there, or the upper one.
 */
export const slantTaps = (
  scene: Scene,
  state: State,
  cells: readonly Box[],
): readonly {
  readonly id: string;
  readonly box: Box;
  readonly shape: readonly Point[];
  readonly plays: Move;
}[] =>
  creasesOf(scene, state)
    .filter(({ lies }) => lies === "ready")
    .map((crease) => ({
      id: crease.line,
      ...creaseBand(crease, cells, reachOf(cells)),
      plays: {
        paper: {
          fold: { line: crease.line, lay: statedPaper(scene)?.lays.get(crease.line) ?? "top" },
        },
      },
    }));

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

/**
 * The cells a tap punches through: each the paper lies on while it is folded; none once open, nor,
 * on paper that opens fold by fold, once it takes no punch more or a fold of it is opened.
 */
export function punchable(scene: Scene, state: State, shown: Picture): readonly number[] {
  const most = mostPunches(scene);
  const kept = most === undefined ? undefined : keptOf(scene.sheet, state);
  const closed = kept !== undefined && (kept.opened > 0 || kept.punches.length >= (most ?? 0));
  return shown.opened || closed ? [] : shown.places.filter((p) => p.layers > 0).map((p) => p.index);
}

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
  const kept = keptOf(scene.sheet, state);
  if (kept !== undefined) return keptShapes(scene, kept);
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

/**
 * The shape of each hole of paper that keeps its folds, by the place it shows on now: the shape the
 * statement cuts at the place punched, or its first where it punches elsewhere, as the layer lies;
 * a hole supposed where none comes, the first upright.
 */
function keptShapes(scene: Scene, kept: Kept): ReadonlyMap<number, SignMark> {
  const cuts = statedPaper(scene)?.cuts;
  const [first = {}] = cuts?.values() ?? [];
  const { folds, laid, opened, packed, places, punches, supposed } = kept;
  const shapes = new Map<number, SignMark>();
  packed.forEach((place, cell) => {
    if (!punches.includes(place)) return;
    const cut = cuts?.get(place) ?? first;
    const shape = shapeAt(folds, laid.stages, cell, folds.length - opened, cut);
    shapes.set(places[cell] as number, shape);
  });
  return supposed === undefined
    ? new Map([...shapes].sort(([a], [b]) => a - b))
    : new Map([...supposed].map((cell) => [cell, shapes.get(cell) ?? first]));
}

/** The corners of a cell the side of each quarter runs between, from the left as it is seen. */
const quarterCorners = {
  top: [0, 1],
  right: [1, 2],
  bottom: [2, 3],
  left: [3, 0],
} as const;

/** The part of a cell the paper covers where a slanting fold runs through it: a triangle or a quarter. */
function halfFigure(half: NonNullable<Place["half"]>, { x, y, width: s }: Box): Drawn {
  const corners = [
    [x, y],
    [x + s, y],
    [x + s, y + s],
    [x, y + s],
  ] as const;
  const quarters = half.map((side) => {
    const [a, b] = quarterCorners[side];
    return `M${corners[a].join(" ")}L${corners[b].join(" ")}L${x + s / 2} ${y + s / 2}Z`;
  });
  return path("flat-paper-half", quarters.join(""));
}

/** A slanting line as the paper lies: dashed to fold along, an edge while closed, a crease opened. */
const creaseFigure = (crease: Crease, cells: readonly Box[]): Drawn =>
  crease.lies === "opened"
    ? path("flat-crease opened", openedPath(crease, cells))
    : path(crease.lies === "ready" ? "flat-fold-line" : "flat-crease", creasePath(crease, cells));

/** How far inside its cell the ring of a hole supposed where none comes lies, and its corners. */
const WRONG = { inset: 2, r: 4 } as const;

/** The size of a count of layers, as a share of a cell's side. */
export const LAYERS_TYPE = 0.28;

/**
 * What the paper lays at a state over the sheet: each cell it is folded off, the stage under a
 * dashed outline; each a part is folded over, the part's back; a pill with the count of layers
 * where more than one lie, but on paper that opens fold by fold; each line it folds along, dashed
 * across it, a slanting one as its fold lies; each hole, once it shows; and a ring on each hole
 * supposed where none comes.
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
  const counts = !unfolds(scene);
  const figures = shown.places.flatMap((place): Drawn[] => {
    const box = cells[place.index];
    if (box === undefined || place.hole) return [];
    const bare = rect("flat-paper-off", box.x, box.y, side, side);
    if (place.paper === "none") return [bare];
    if (place.half !== undefined) return [bare, halfFigure(place.half, box)];
    const back = place.paper === "back" ? [rect("flat-paper-back", box.x, box.y, side, side)] : [];
    if (place.layers < 2 || !counts) return back;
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
  const creases = creasesOf(scene, state).map((crease) => creaseFigure(crease, cells));
  const wrong = shown.places.flatMap(({ index, wrong: ringed }): Drawn[] => {
    const box = cells[index];
    const width = side - 2 * WRONG.inset;
    return ringed !== true || box === undefined
      ? []
      : [rect("flat-stop", box.x + WRONG.inset, box.y + WRONG.inset, width, width, WRONG.r)];
  });
  return { figures: [...figures, ...lines, ...creases, ...wrong], stamps };
}

/** The shape of a hole in words, as it lies; none of a round one. */
function shapeSaid(mark: SignMark, lang: Language): readonly string[] {
  const { turned, mirrored } = signLies(mark);
  return mark.sign === undefined
    ? []
    : [flatWords(lang).signs[mark.sign], ...signLiesSaid(turned, mirrored, lang)];
}

/**
 * What a cell of the paper says of it: folded over, no paper, its layers where asked, punched, and
 * the shape of a hole that is not round, as it lies there.
 */
export function paperLook(
  shown: Picture | undefined,
  cell: number,
  lang: Language,
  counts = true,
  shape: SignMark = {},
): string[] {
  const place = shown?.places[cell];
  if (place === undefined || place.hole) return [];
  const said = text(lang);
  return [
    ...(place.paper === "none" ? [said.off] : place.paper === "back" ? [said.folded] : []),
    ...(counts && place.layers > 1 ? [said.layers(place.layers)] : []),
    ...(place.half === undefined ? [] : [said.half]),
    ...(place.wrong === true ? [said.wrongHole] : place.punched ? [said.punched] : []),
    ...(place.punched ? shapeSaid(shape, lang) : []),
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

/** The parts of the slanting lines the paper shows at a state, each its look how its fold lies. */
export const creaseParts = (
  scene: Scene,
  state: State,
  cells: readonly Box[],
  lang: Language,
): readonly StagePart[] =>
  creasesOf(scene, state).map((crease) => {
    const said = text(lang);
    return {
      id: crease.line,
      label: said.slant[crease.line],
      look: said.crease[crease.lies],
      box: creaseBox(crease, cells),
    };
  });

/** The button that opens a fold, in CSS px, as wide and as tall as the panel's other button of words. */
export const UNFOLD_SIZES: Readonly<
  Record<Device, { readonly wide: number; readonly tall: number; readonly type: number }>
> = { phone: { wide: 200, tall: 40, type: 15 }, ipad: { wide: 240, tall: 48, type: 17 } };

/** The gap between the button and the arrow back beside it, a square as tall as the button. */
const BACK_GAP = 8;

/** The button that opens a fold, and the arrow back beside it, where the panel lays them. */
export interface UnfoldLaid {
  readonly box: Box;
  readonly back: Box;
  readonly type: number;
  readonly bottom: number;
}

/**
 * The button and the arrow back laid in the middle of a panel of a width from a height down, where
 * the scene's paper opens fold by fold and is not only shown: their room is kept whatever the state,
 * so that no fold and no punch moves them.
 */
export function unfoldLayout(
  scene: Scene,
  width: number,
  top: number,
  on: Device,
): UnfoldLaid | null {
  if (!unfolds(scene) || onlyShown(scene)) return null;
  const { wide, tall, type } = UNFOLD_SIZES[on];
  const x = Math.floor((width - wide - BACK_GAP - tall) / 2);
  const box = { x, y: top, width: wide, height: tall };
  const back = { x: x + wide + BACK_GAP, y: top, width: tall, height: tall };
  return { box, back, type, bottom: top + tall };
}

/** The move the button makes. */
export const unfoldMove: Move = { paper: { unfold: {} } };

/** Whether the state has a fold to open: the paper is punched and not open. */
const toUnfold = (scene: Scene, state: State): boolean => {
  const kept = keptOf(scene.sheet, state);
  return kept !== undefined && kept.punches.length > 0 && !isOpen(kept);
};

/**
 * Whether the paper has a move the arrow takes back: it is folded, punched or opened further than
 * the state given, which a lesson's step laid, or than the open sheet the scene starts with.
 */
export const toUndo = (scene: Scene, state: State, laid?: State): boolean => {
  const steps = (at: State | undefined): number => {
    const kept = at === undefined ? undefined : keptOf(scene.sheet, at);
    return kept === undefined ? 0 : keptSteps(kept);
  };
  return steps(state) > steps(laid);
};

/** An arrow that turns back to the left, its middle given: its head, then its bend. */
const backArrow = (off: string, x: number, y: number): Drawn =>
  path(
    `flat-undo-arrow${off}`,
    `M${x - 3} ${y - 8}L${x - 8} ${y - 3}L${x - 3} ${y + 2}M${x - 8} ${y - 3}L${x + 3} ${y - 3}A5 5 0 0 1 ${x + 3} ${y + 7}L${x - 3} ${y + 7}`,
  );

/**
 * The button with its words in a language, faded while there is no fold to open, and the arrow back,
 * faded while the paper lies as the state given, or the scene, laid it.
 */
export function unfoldFigures(
  scene: Scene,
  state: State,
  laid: UnfoldLaid | null,
  lang: Language,
  from?: State,
): readonly Drawn[] {
  if (laid === null) return [];
  const { box, back, type } = laid;
  const off = toUnfold(scene, state) ? "" : " off";
  const start = toUndo(scene, state, from) ? "" : " off";
  return [
    rect(`flat-unfold${off}`, box.x, box.y, box.width, box.height, box.height / 2),
    words(
      `flat-unfold-words${off}`,
      box.x + box.width / 2,
      box.y + box.height / 2,
      type,
      flatWords(lang).unfold,
    ),
    rect(`flat-undo${start}`, back.x, back.y, back.width, back.height, back.height / 2),
    backArrow(start, back.x + back.width / 2, back.y + back.height / 2),
  ];
}

/** The parts of the button and the arrow, each its look that there is no fold to open, or no move back. */
export const unfoldParts = (
  scene: Scene,
  state: State,
  laid: UnfoldLaid | null,
  lang: Language,
  from?: State,
): readonly StagePart[] => {
  const w = flatWords(lang);
  return laid === null
    ? []
    : [
        {
          id: UNFOLD_PART,
          label: w.unfold,
          look: toUnfold(scene, state) ? "" : w.noUnfold,
          box: laid.box,
        },
        {
          id: UNDO_PART,
          label: w.undo,
          look: toUndo(scene, state, from) ? "" : w.noUndo,
          box: laid.back,
        },
      ];
};
