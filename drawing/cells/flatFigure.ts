// The walkers of the flat panel of cells, worked out with no DOM: the figure of the strip a scene
// plays, on the cell the state's walk gives; the piece that steps, on the cell the state puts it
// on; and the figure of the strips of a task's options, on the cell they start from, which no
// state moves. A walker is drawn as the look the scene gives it — a thing's, in the middle of a
// cell that holds none and in the corner of one that holds a thing, so that the thing still shows —,
// and with none as the finger, the strip's, or as a disc with the table's glyph, the piece's.
// Its part is "figure"; where a scene has more than one walker, each has a part of its own. The finger's
// way, the operation path, is the finger on its last cell over a band from the middle of each cell
// to the next and a dot on its first, which the state draws under the things; the trail the piece
// that steps leaves is drawn the same.
import type { Scene } from "../../kinds/cells/kind.js";
import { FIGURE_PART, optionFigurePart, STEP_PART } from "../../kinds/cells/parts.js";
import { type PathOptions, pathOf } from "../../kinds/cells/path.js";
import type { Start } from "../../kinds/cells/piece.js";
import { cellAt, cellName, isStone, type Sheet, type State } from "../../kinds/cells/sheet.js";
import type { StripOptions } from "../../kinds/cells/strip.js";
import type { CellThing } from "../../kinds/cells/things.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { optionStrips } from "./flatOptions.js";
import { stripAt, stripOf } from "./flatStrip.js";
import { cellThingFigures, inMiddle, type Stamp } from "./flatThings.js";
import { flatThingName, flatWords, type Language, pieceName } from "./text.js";

export { FIGURE_PART, optionFigurePart, STEP_PART };

/** The share of its cell's side a walker takes in the cell's corner, over a thing or as the finger. */
export const FINGER_SHARE = 0.55;

/** The piece a scene steps by its own operation, or undefined where it plays none. */
export const stepOf = (scene: Scene): Start | undefined =>
  scene.operations.find(({ op }) => op.name === "step")?.options as Start | undefined;

/** The path a scene draws its way by, where it allows one. */
export const pathOptionsOf = (scene: Scene): PathOptions | undefined =>
  scene.operations.find(({ op }) => op.name === "path")?.options as PathOptions | undefined;

/**
 * The cells of the finger's way in a state, by index, from its first: undefined where the scene allows no
 * path; the first cell alone where the state holds a way the rules never draw.
 */
export function pathWayOf(scene: Scene, state: State): readonly number[] | undefined {
  const options = pathOptionsOf(scene);
  if (options === undefined) return undefined;
  return pathOf(scene.sheet, options, state) ?? [options.from];
}

/** The trail of the piece that steps in a state, by index, where the scene keeps one; see wayOf. */
function trailOn(scene: Scene, state: State): readonly number[] | undefined {
  const step = stepOf(scene);
  if (step?.trail !== true) return undefined;
  const held = state.step_trail;
  const cells = Array.isArray(held)
    ? held.map((name) => (typeof name === "string" ? cellAt(scene.sheet, name) : undefined))
    : [];
  return cells.length > 0 && cells.every((cell) => cell !== undefined)
    ? (cells as number[])
    : [step.cell];
}

/**
 * The cells of the way a state lays on the cells, by index, from its first: the finger's way, or the
 * trail the piece that steps leaves; undefined where the scene keeps neither.
 */
export const wayOf = (scene: Scene, state: State): readonly number[] | undefined =>
  pathWayOf(scene, state) ?? trailOn(scene, state);

/**
 * The member of the state that keeps the way a tap's move walks, and the cell it walks onto: the finger's
 * way for a step of the path, the trail for a step of the piece that keeps one; undefined for any
 * other move.
 */
function walkOf(
  scene: Scene,
  move: { readonly [name: string]: unknown },
): { readonly member: string; readonly to: unknown } | undefined {
  const to = (named: string) => (move[named] as { readonly to?: unknown } | undefined)?.to;
  if (move.path !== undefined && pathOptionsOf(scene) !== undefined) {
    return { member: "path", to: to("path") };
  }
  if (move.step !== undefined && stepOf(scene)?.trail === true) {
    return { member: "step_trail", to: to("step") };
  }
  return undefined;
}

/**
 * Whether a tap's move would take the finger's way or the piece's trail back past the way the lesson's
 * step laid, the floor of the step: a step never undoes an earlier one. Never outside a lesson,
 * and never for a move but the path's or the step's.
 */
export function belowFloor(
  scene: Scene,
  state: State,
  laid: State | undefined,
  move: { readonly [name: string]: unknown },
): boolean {
  const walk = walkOf(scene, move);
  if (walk === undefined || typeof walk.to !== "string") return false;
  const trail = state[walk.member];
  const floor = laid?.[walk.member];
  if (!Array.isArray(trail) || !Array.isArray(floor)) return false;
  // Only while the way is the one the view laid: one walked otherwise after a reset is the learner's own.
  const laidOn = trail.length === floor.length && floor.every((cell, i) => trail[i] === cell);
  return laidOn && trail[trail.length - 2] === walk.to;
}

/**
 * Whether the piece that steps is the one walker beside a strip only shown from its cell, which
 * then lays no figure of its own, so that one square never holds two.
 */
export function stepAlone(scene: Scene): boolean {
  const strip = stripOf(scene);
  const step = stepOf(scene);
  return strip?.shown === true && step !== undefined && strip.from === step.cell;
}

/** The width of the way's band and the radius of its first cell's dot, as shares of a cell. */
export const WAY = { band: 0.16, dot: 0.12 } as const;

/**
 * What a state lays of the finger's way, under the things: the band from the middle of each cell to the
 * next, where the way has a step, and a dot on its first cell.
 */
export function wayFigures(scene: Scene, state: State, cells: readonly Box[]): readonly Drawn[] {
  const way = wayOf(scene, state);
  const boxes = (way ?? []).flatMap((cell) => {
    const box = cells[cell];
    return box === undefined ? [] : [box];
  });
  const [first] = boxes;
  if (first === undefined) return [];
  const mid = (box: Box) => [box.x + box.width / 2, box.y + box.height / 2] as const;
  const band = boxes
    .map((box, i) => {
      const [x, y] = mid(box);
      return `${i === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");
  const [x, y] = mid(first);
  return [
    ...(boxes.length > 1 ? [path("flat-way", band)] : []),
    circle("flat-way-start", x, y, Math.round(first.width * WAY.dot)),
  ];
}

/** A walker where it stands. */
export interface Walker {
  readonly part: string;
  /** The cell it stands on, by its index. */
  readonly cell: number;
  /** How the scene draws it, where it says. */
  readonly look?: CellThing;
  /** What it is with no look: the finger on a strip, the disc of a piece that steps. */
  readonly bare: "finger" | "piece";
}

const withLook = (look: CellThing | undefined): { readonly look?: CellThing } =>
  look === undefined ? {} : { look };

/**
 * The figures of the strips of a task's options, each on the cell its strips start from, in the
 * options' order: one figure for the options that start from one cell, as a task's do, with the
 * look of the first of them; the part "figure" where every option starts there and the scene has
 * no walker of its own, else a part by the first option that does.
 */
function optionWalkers(scene: Scene, alone: boolean): readonly Walker[] {
  const strips = optionStrips(scene) ?? [];
  const starts = new Map<number, { readonly id: string; readonly strip: StripOptions }>();
  for (const { id, strip } of strips)
    if (!starts.has(strip.from)) starts.set(strip.from, { id, strip });
  return [...starts.values()].map(({ id, strip }) => ({
    part: alone && starts.size === 1 ? FIGURE_PART : optionFigurePart(id),
    cell: strip.from,
    ...withLook(strip.figure),
    bare: "finger",
  }));
}

/**
 * The walkers of a scene in a state, in the order they are laid: the strip's figure, the finger
 * at the end of his way, the piece that steps — none where the state puts it on no cell a piece stands on —, then the figures of the
 * options' strips, but one on a cell where a walker of the scene's own stands, which would lie
 * under it in the same square. The piece's part is "figure", and "step", its operation's name,
 * beside a strip but one only shown from its cell, which lays no figure then.
 */
export function walkersOf(scene: Scene, state: State): readonly Walker[] {
  const { sheet } = scene;
  const strip = stripOf(scene);
  const step = stepOf(scene);
  const alone = stepAlone(scene);
  const found: Walker[] = [];
  if (strip !== undefined && !alone) {
    found.push({
      part: FIGURE_PART,
      cell: stripAt(sheet, strip, state).cell,
      ...withLook(strip.figure),
      bare: "finger",
    });
  }
  const way = pathWayOf(scene, state);
  const last = way?.[way.length - 1];
  if (last !== undefined) found.push({ part: FIGURE_PART, cell: last, bare: "finger" });
  const held = state.step_at;
  const on = step === undefined || typeof held !== "string" ? undefined : cellAt(sheet, held);
  if (step !== undefined && on !== undefined && !sheet.holes.has(on) && !isStone(sheet, on)) {
    found.push({
      part: strip === undefined || alone ? FIGURE_PART : STEP_PART,
      cell: on,
      ...withLook(step.figure),
      bare: "piece",
    });
  }
  const taken = new Set(found.map((walker) => walker.cell));
  return [
    ...found,
    ...optionWalkers(scene, found.length === 0).filter((walker) => !taken.has(walker.cell)),
  ];
}

// The finger in the square of 100 by 100: a hand that points up, one outline, and two knuckles.
const FINGER: readonly Drawn[] = [
  path(
    "finger",
    "M40 17 A11 11 0 0 1 62 17 L62 44 L66 44 Q78 44 78 56 L78 80 Q78 94 64 94 L40 94 Q26 94 26 80 L26 68 L19 60 Q13 52 21 48 Q28 45 34 52 L40 58 Z",
  ),
  path("finger-line", "M62 46 L62 60 M51 62 L51 70"),
];

// The piece that steps in the square of 100 by 100, as the table draws it: a disc with its glyph, a
// dot a fifth of the disc across.
const PIECE: readonly Drawn[] = [circle("piece", 50, 50, 40), circle("piece-glyph", 50, 50, 16)];

/**
 * The square a walker takes in its cell: a thing's, in the middle, where the scene gives it a look
 * and the cell holds no thing, and the disc of a piece there too; else the cell's bottom right
 * corner, so that the thing shows.
 */
export function walkerBox(sheet: Sheet, walker: Walker, cell: Box, thing: number): Box {
  const free = !sheet.holds?.has(walker.cell);
  if (free && (walker.look !== undefined || walker.bare === "piece")) return inMiddle(cell, thing);
  const side = Math.round(cell.width * FINGER_SHARE);
  return {
    x: cell.x + cell.width - side - 1,
    y: cell.y + cell.height - side - 1,
    width: side,
    height: side,
  };
}

const bare = (walker: Walker): readonly Drawn[] => (walker.bare === "finger" ? FINGER : PIECE);

/** The stamp of each walker in its cell, at a thing's side, in the order given. */
export function walkerStamps(
  sheet: Sheet,
  walkers: readonly Walker[],
  cells: readonly Box[],
  thing: number,
): readonly Stamp[] {
  return walkers.flatMap((walker) => {
    const cell = cells[walker.cell];
    if (cell === undefined) return [];
    return [
      {
        look: walker.look === undefined ? "flat-figure" : "thing flat-figure",
        box: walkerBox(sheet, walker, cell, thing),
        figures: walker.look === undefined ? bare(walker) : cellThingFigures(walker.look),
      },
    ];
  });
}

/**
 * The walkers' parts: each by its part, its label the name of its look, or of what it is with
 * none, its look the cell it stands on, its box the square it takes there.
 */
export function walkerParts(
  sheet: Sheet,
  walkers: readonly Walker[],
  cells: readonly Box[],
  thing: number,
  lang: Language,
): readonly StagePart[] {
  const w = flatWords(lang);
  return walkers.flatMap((walker): StagePart[] => {
    const cell = cells[walker.cell];
    if (cell === undefined) return [];
    const named = walker.bare === "finger" ? w.finger : pieceName(STEP_PART, lang);
    return [
      {
        id: walker.part,
        label: walker.look === undefined ? named : flatThingName(walker.look, lang),
        look: cellName(sheet, walker.cell),
        box: walkerBox(sheet, walker, cell, thing),
      },
    ];
  });
}
