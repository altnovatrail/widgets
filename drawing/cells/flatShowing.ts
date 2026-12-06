// What the tutor's handles and a lesson's step show on the flat panel of cells, worked out with no
// DOM: the showings of a goal of things read off the scene — the cells of its way, numbered in
// turn, and the cells of its answer, ringed —, the parts a move acts on, by which the solver's best
// path is numbered and each move's outcome marked, the tutor's highlights and a lesson's parts,
// outlined, a run of cells in a row or a column as one, the cells' names, and the solver's lines
// under the panel. Every mark lies inside its part or on its sides, and none changes a box.
import { graphState, type Move, type Scene } from "../../kinds/cells/kind.js";
import { OPTION, optionPart } from "../../kinds/cells/options.js";
import { directions } from "../../kinds/cells/path.js";
import { cellAt, cellName, type State } from "../../kinds/cells/sheet.js";
import { thingPart } from "../../kinds/cells/things.js";
import type { Answers, Lesson, Stage } from "../../shell/widget.js";
import { type Box, boxRound } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { allMarks, barLines, type Mark, type Shown, type Tutor } from "../solver.js";
import { FLAT_SIZES, type FlatLayout } from "./flat.js";
import { cornerPill, pillFigures } from "./flatCount.js";
import { arrowPart, BOX_PART, boxArrowPart, PLAY_PART } from "./flatStrip.js";
import { type Language, text } from "./text.js";

/** A showing of a goal of things: its way or its answer. */
export type Placed = "way" | "answer";

/**
 * What the flat panel keeps of the tutor's showings at a version: the cells of the way of a goal of
 * things, numbered in turn from 1, the cells of its answer, and the solver's answers with the
 * showings asked of them.
 */
export interface FlatShowing {
  readonly way?: readonly number[];
  readonly answer?: readonly number[];
  readonly solver?: Tutor<State, Move>;
}

/** The goals of things, by their names, with the cells each shows as its way and as its answer. */
const PLACES: Readonly<
  Record<string, (options: unknown) => Readonly<Record<Placed, readonly number[]>>>
> = {
  // The thing started from and each cell a step leaves, the things lain between or counted before
  // it; the answer is the cell of the thing asked.
  thing_at: (options) => {
    const { at, way } = options as { readonly at: number; readonly way: readonly number[] };
    return { way, answer: [at] };
  },
  // The things counted, in the order the statement counts them: a finger on any of them answers.
  thing_count: (options) => {
    const { counted } = options as { readonly counted: readonly number[] };
    return { way: counted, answer: counted };
  },
};

/**
 * The cells given with every other cell that holds the thing one of them holds: a thing that lies
 * on several cells is one place, and a tap on any of them chooses it.
 */
function wholeThings(sheet: Scene["sheet"], cells: readonly number[]): readonly number[] {
  const { holds } = sheet;
  if (holds === undefined) return cells;
  const all = new Set<number>();
  for (const at of cells) {
    all.add(at);
    const id = holds.get(at);
    if (id === undefined) continue;
    for (const [cell, thing] of holds) if (thing === id) all.add(cell);
  }
  return [...all];
}

/**
 * The way or the answer of the scene's goal of things, read off the scene with no search, or why
 * there is none to show: the scene lies on the table, where no thing is drawn, `not-seen-flat`; it
 * has no goal, `no-goal`; its goal asks no thing by where it lies, `no-position`; or the goal
 * names no cell to mark — a way of no step, a count of none —, `nothing-to-show`.
 */
export function placeShown(scene: Scene, shown: Placed): FlatShowing | string {
  if (scene.view !== "flat") return "not-seen-flat";
  if (scene.goal === null) return "no-goal";
  const read = PLACES[scene.goal.goal.name];
  if (read === undefined) return "no-position";
  const cells = read(scene.goal.options)[shown];
  if (cells.length === 0) return "nothing-to-show";
  return { [shown]: shown === "answer" ? wholeThings(scene.sheet, cells) : cells };
}

/**
 * The showings of one version together: a way beside an answer, the later of two of a kind in the
 * earlier's place, and every showing asked of the solver's answers.
 */
export function joined(before: FlatShowing, showing: FlatShowing): FlatShowing {
  const [a, b] = [before.solver, showing.solver];
  const solver =
    a === undefined || b === undefined
      ? (b ?? a)
      : { answers: b.answers, shows: new Set<Shown>([...a.shows, ...b.shows]) };
  return { ...before, ...showing, ...(solver === undefined ? {} : { solver }) };
}

/**
 * The parts a move acts on, on the flat panel: the cell chosen or stepped to, ▶ for the strip's
 * next arrow, for an arrow put its place on the strip and the arrow of Pip's box, and the row of
 * the option tapped; a count from an end acts on no part.
 */
export function moveParts(scene: Scene, move: Move): readonly string[] {
  const [name] = Object.keys(move);
  const held = (move as Record<string, unknown>)[name as string];
  if (name === OPTION) return typeof held === "string" ? [optionPart(held)] : [];
  const inner = (held ?? {}) as Record<string, unknown>;
  if (name === "strip") {
    const fill = inner.fill as { readonly at?: unknown; readonly arrow?: unknown } | undefined;
    if (fill === undefined) return [PLAY_PART];
    const arrow = directions.find((direction) => direction === fill.arrow);
    return typeof fill.at === "number" && arrow !== undefined
      ? [arrowPart(fill.at), boxArrowPart(arrow)]
      : [];
  }
  const cell = [inner.cell, inner.to].find((value): value is string => typeof value === "string");
  return cell !== undefined && cellAt(scene.sheet, cell) !== undefined ? [cell] : [];
}

/**
 * How far inside its part a ring lies — of a goal's way and answer, and, further in, of the solver,
 * so that the two read beside each other on one cell —, and its corners.
 */
export const SHOWN = { inset: 5, solver: 9, r: 4 } as const;
/** The corners of an outline round cells, and how far out of Pip's box its outline stands. */
export const OUTLINE = { r: 4, box: 3 } as const;

/**
 * The kinds of mark laid as an outline on their parts' sides, a run of cells as one, in the order
 * they are laid: the tutor's over a lesson's.
 */
const OUTLINED: ReadonlySet<string> = new Set(["lesson", "highlight"]);

/**
 * The runs of the cells given, each by its first and last cell: the cells that neighbour along a
 * row as one run, then of those left the cells that neighbour down a column, a cell alone a run
 * of its own.
 */
export function runsOf(cells: ReadonlySet<number>, cols: number): readonly [number, number][] {
  const left = [...cells].sort((a, b) => a - b);
  const taken = new Set<number>();
  const runs: [number, number][] = [];
  const run = (from: number, step: number, joins: (at: number) => boolean): number => {
    let to = from;
    while (cells.has(to + step) && !taken.has(to + step) && joins(to)) to += step;
    return to;
  };
  for (const from of left) {
    if (taken.has(from)) continue;
    const to = run(from, 1, (at) => (at + 1) % cols !== 0);
    if (to === from) continue;
    for (let at = from; at <= to; at += 1) taken.add(at);
    runs.push([from, to]);
  }
  for (const from of left) {
    if (taken.has(from)) continue;
    const to = run(from, cols, () => true);
    for (let at = from; at <= to; at += cols) taken.add(at);
    runs.push([from, to]);
  }
  return runs.sort(([a], [b]) => a - b);
}

/**
 * A box shrunk by an inset on each side, by a quarter of its shorter side at most, so that a ring
 * keeps a size in the smallest cell a wide sheet leaves.
 */
function inside(box: Box, inset: number): Box {
  const by = Math.min(inset, Math.min(box.width, box.height) / 4);
  return { x: box.x + by, y: box.y + by, width: box.width - 2 * by, height: box.height - 2 * by };
}

/** A box grown by a margin, kept within the panel's sides. */
function grown(box: Box, by: number, l: FlatLayout): Box {
  const x0 = Math.max(1, box.x - by);
  const y0 = Math.max(1, box.y - by);
  const x1 = Math.min(l.width - 1, box.x + box.width + by);
  const y1 = Math.min(l.height - 1, box.y + box.height + by);
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

const outline = (look: string, box: Box, r: number): Drawn =>
  rect(look, box.x, box.y, box.width, box.height, r);

/**
 * The places of a part's moves along the path as its pill writes them: a run of three or more in
 * turn by its ends, as ▶ pressed for each arrow of a strip is, so that the pill keeps to its part.
 */
export function placesSaid(label: string): string {
  const places = label.split(" ").map(Number);
  const said: string[] = [];
  for (let from = 0; from < places.length; ) {
    let to = from;
    while (places[to + 1] === (places[to] as number) + 1) to += 1;
    const run = places.slice(from, to + 1);
    said.push(run.length > 2 ? `${run[0]}–${run.at(-1)}` : run.join(" "));
    from = to + 1;
  }
  return said.join(" ");
}

/** What the panel is asked to show beside the state: the marks, the showings and the names. */
export interface FlatAsked {
  readonly lesson: Lesson<State, Move> | undefined;
  readonly showing: FlatShowing | undefined;
  readonly highlights: readonly string[];
  /** Whether each cell's name is written in it. */
  readonly names: boolean;
}

/**
 * The cells a mark's part names, by their indices: a cell by its name, a thing by the cells that
 * hold it, since a thing and its cell are one place; none for any other part.
 */
function cellsOf(scene: Scene, id: string): readonly number[] {
  const { sheet } = scene;
  const cell = cellAt(sheet, id);
  if (cell !== undefined) return [cell];
  return [...(sheet.holds ?? [])].flatMap(([at, thing]) => (thingPart(thing) === id ? [at] : []));
}

/**
 * What the panel lays for the tutor and a lesson's step, in two layers, each back to front. Under
 * what the state lays — Pip's finger, a count's number, the ring of the cell chosen, none of which
 * a mark may hide —, all that lies on the sheet: each cell's name in its bottom left corner, where
 * the names are asked; a lesson's parts, dashed, and the tutor's highlights, a cell an outline on
 * its sides, a run of cells in a row or a column one outline; a lesson's next move and the solver's
 * outcomes and best path, each a ring inside its cell, the path's with the places of its moves on a
 * pill, under the way's number where the cell carries one; the way of a goal of things, a ring
 * inside each cell with its number, and its answer, a ring inside its cells. Over what the state
 * lays, the same marks on the strip's parts, ▶ and Pip's box, whose own figures would hide them: an
 * outline on the part's box, Pip's box a little out, and the solver's rings.
 */
export function shownFigures(
  scene: Scene,
  l: FlatLayout,
  parts: readonly StagePart[],
  asked: FlatAsked,
): { readonly under: readonly Drawn[]; readonly over: readonly Drawn[] } {
  const { sheet } = scene;
  const size = FLAT_SIZES[l.device].number;
  const boxes = new Map(parts.map((p) => [p.id, p.box] as const));
  const names = asked.names
    ? l.cells.flatMap((box, i) => {
        if (sheet.holes.has(i)) return [];
        const name = cellName(sheet, i);
        const half = (name.length * size * 0.62) / 2;
        return [
          words("flat-name", box.x + 3 + half, box.y + box.height - 3 - size / 2, size, name),
        ];
      })
    : [];
  const marks = allMarks<State, Move>(
    (stage: Stage<State, Move>) => moveParts(scene, stage.move),
    asked.lesson,
    asked.showing?.solver,
    asked.highlights,
    undefined,
  );
  const outlines: Drawn[] = [];
  const rings: Drawn[] = [];
  const over: Drawn[] = [];
  for (const kind of OUTLINED) {
    const ids = marks.filter((mark) => mark.kind === kind).map((mark) => mark.id);
    const cells = new Set(ids.flatMap((id) => cellsOf(scene, id)));
    for (const [from, to] of runsOf(cells, sheet.cols)) {
      const [a, b] = [l.cells[from], l.cells[to]];
      if (a !== undefined && b !== undefined) {
        outlines.push(outline(`mark ${kind}`, boxRound(a, b), OUTLINE.r));
      }
    }
    for (const id of ids) {
      const box = boxes.get(id);
      if (box === undefined || cellsOf(scene, id).length > 0) continue;
      over.push(
        outline(`mark ${kind}`, grown(box, id === BOX_PART ? OUTLINE.box : 0, l), OUTLINE.r),
      );
    }
  }
  const way = asked.showing?.way ?? [];
  const pill = (look: string, box: Box, label: string, lower: boolean): readonly Drawn[] => {
    const top = cornerPill(box, label, size, "left");
    const at = lower ? { ...top, y: top.y + top.height + 1 } : top;
    return pillFigures(look, at, label, size);
  };
  const ring = (mark: Mark): void => {
    const box = boxes.get(mark.id);
    if (box === undefined) return;
    const at = cellAt(sheet, mark.id);
    const to = at === undefined ? over : rings;
    to.push(outline(`mark ${mark.kind}`, inside(box, SHOWN.solver), SHOWN.r));
    if (mark.label !== undefined) {
      to.push(...pill("step", box, placesSaid(mark.label), at !== undefined && way.includes(at)));
    }
  };
  for (const mark of marks) if (!OUTLINED.has(mark.kind)) ring(mark);
  const cell = (at: number): Box | undefined => (sheet.holes.has(at) ? undefined : l.cells[at]);
  way.forEach((at, i) => {
    const box = cell(at);
    if (box === undefined) return;
    rings.push(outline("mark way", inside(box, SHOWN.inset), SHOWN.r));
    rings.push(...pill("way", box, String(i + 1), false));
  });
  for (const at of asked.showing?.answer ?? []) {
    const box = cell(at);
    if (box !== undefined) rings.push(outline("mark answer", inside(box, SHOWN.inset), SHOWN.r));
  }
  return { under: [...names, ...outlines, ...rings], over };
}

/**
 * The lines the panel says under itself of the solver, where a lesson's step or the tutor asks the
 * distance or the graph: the layer is that of the state the scene's graph holds, a count shown
 * from an end set back.
 */
export function shownLines(
  scene: Scene,
  state: State,
  asked: Pick<FlatAsked, "lesson" | "showing">,
  layer: (state: State, layers: Answers<State, Move>["layers"]) => number,
  lang: Language,
): readonly string[] {
  return barLines(text(lang), asked.lesson?.solver, asked.showing?.solver, (layers) =>
    layer(graphState(scene, state), layers),
  );
}
