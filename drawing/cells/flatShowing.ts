// What the tutor's handles and a lesson's step show on the flat panel of cells, worked out with no
// DOM: the showings of a goal read off the scene — the cells of its way, numbered in turn, and the
// cells of its answer, ringed, of a goal of things and of a strip's end; of a task's options of
// strips the way of the one named, tried off the goal's witness and never played, and the row of
// the one that is the answer —, the parts a move acts on, by which the solver's best
// path is numbered and each move's outcome marked, the tutor's highlights and a lesson's parts,
// outlined, a run of cells in a row or a column as one, a square's row or column round its run, a
// piece round its slot, a leaf of a pile round what of it is in sight, a square of clear cards on
// each card laid as drawn, the cells' names, the pieces and the leaf of the answer ringed and a piece laid faded
// over the hole, and the solver's lines under the panel. Every mark lies inside its part or on its sides, and none changes a box.
import { isObject } from "../../cores/json.js";
import { CARD, type Lie } from "../../kinds/cells/card.js";
import { FACTORS } from "../../kinds/cells/factors.js";
import { linesOf } from "../../kinds/cells/fill.js";
import { graphState, type Move, type Scene } from "../../kinds/cells/kind.js";
import { LINES } from "../../kinds/cells/lines.js";
import { OPTION, type Options, optionPart } from "../../kinds/cells/options.js";
import { OVERLAY } from "../../kinds/cells/overlay.js";
import {
  cardPart,
  leafPart,
  MIRROR_PART,
  TURN_PART,
  UNFOLD_PART,
  UNTOLD_PART,
} from "../../kinds/cells/parts.js";
import { PILE, type PileOptions, UNTOLD } from "../../kinds/cells/pile.js";
import { cellAt, cellName, type Sheet, type State } from "../../kinds/cells/sheet.js";
import {
  cellsGone,
  type StripDoneOptions,
  type StripEndOptions,
  type StripFacesOptions,
} from "../../kinds/cells/strip.js";
import { thingPart } from "../../kinds/cells/things.js";
import { WALK_OPTION } from "../../kinds/cells/walk.js";
import type { Answers, Lesson, Stage } from "../../shell/widget.js";
import { type Box, boxRound } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { allMarks, barLines, type Mark, type Shown, type Tutor } from "../solver.js";
import { FLAT_SIZES, type FlatLayout, resultAt } from "./flat.js";
import { pictureMoveParts } from "./flatAlone.js";
import { resultFigures } from "./flatCard.js";
import { cornerPill, pillFigures, pillHolds } from "./flatCount.js";
import { coverFigures, slotBox } from "./flatCover.js";
import { type CutsTold, optionCuts, tintFigures } from "./flatCuts.js";
import { factorsMoveParts, type TreeHeld, treeHeld, treeOf } from "./flatFactors.js";
import { linesMoveParts } from "./flatLines.js";
import { optionStrips, ROW_PAD } from "./flatOptions.js";
import { onlyShown, unfolds } from "./flatPaper.js";
import { optionPictures, type SheetDrawn } from "./flatPictures.js";
import { type PiecesTold, piecesOf } from "./flatPieces.js";
import { LEAF_CHOSEN, leafEdges, leafRings } from "./flatPile.js";
import { clearest } from "./flatSight.js";
import { boxThingPart, fillOf, type SquareTold } from "./flatSquare.js";
import { arrowPart, BOX_PART, boxArrowPart, PLAY_PART, stripOf } from "./flatStrip.js";
import { type Language, text } from "./text.js";

/** A showing of a goal of things: its way or its answer. */
export type Placed = "way" | "answer";

/**
 * An option's strip tried: the option, the cell its figure ends on — where it lands, or where it
 * stops short of its last arrow —, and whether the strip leads to the goal there.
 */
export interface Tried {
  readonly option: string;
  readonly at: number;
  readonly fits: boolean;
}

/**
 * What the flat panel keeps of the tutor's showings at a version: the cells of the way of a goal,
 * numbered in turn from 1, and, where the way is that of an option's strip, the option tried; the
 * cells of the goal's answer, or the option that is the answer, by its ID, or the leaf of a pile or
 * "It cannot be told", by its part; the pieces of the answer, by their
 * parts, and the pieces laid faded over the hole; the parts of the sheet, tinted; the card as the
 * goal asks it to lie, laid faded beside it; what the tutor shows of a square, the cell of its
 * answer among the cells of the goal's answer; and the solver's answers with the showings asked of
 * them.
 */
export interface FlatShowing extends PiecesTold, CutsTold, SquareTold {
  readonly way?: readonly number[];
  readonly tried?: Tried;
  readonly answer?: readonly number[];
  readonly key?: string;
  readonly result?: Lie;
  readonly solver?: Tutor<State, Move>;
}

/** The goals read off a sheet, by their names, with the cells each shows as its way and as its answer. */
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
  // Each cell the figure reaches, a step each, the cell it starts on no step and a turn none; the
  // answer is the cell it lands on.
  strip_end: (options) => {
    const way = cellsGone((options as StripEndOptions).strip?.way ?? []);
    return { way: way.slice(1), answer: way.slice(-1) };
  },
  // The same way as far as the arrows asked go; the answer is the cell the figure then stands on, and
  // none where a turn ends it, since the figure stands on that cell a command too early.
  strip_done: (options) => {
    const { strip, arrows } = options as StripDoneOptions;
    const way = strip?.way.slice(0, arrows + 1) ?? [];
    const turned = way[arrows] === way[arrows - 1];
    return { way: cellsGone(way).slice(1), answer: turned ? [] : way.slice(-1) };
  },
  // The way to its end, and the answer the cell of the thing ahead of the figure there.
  strip_faces: (options) => {
    const { strip, ahead } = options as StripFacesOptions & { readonly ahead?: number };
    return {
      way: cellsGone(strip?.way ?? []).slice(1),
      answer: ahead === undefined ? [] : [ahead],
    };
  },
};

/**
 * The way or the answer of a task's options of strips, off the witness the goal told the options
 * apart by. The way is that of the option named, or of the one that leads to the goal where none
 * is: each cell its figure reaches, with the cell it ends on and whether it leads to the goal
 * there — an option tried, which no move plays. The answer is the option that leads to the goal.
 * It refuses options the panel lays no rows of, whichever is named, and a witness that tells no
 * way, `no-position`, and an ID no option has, `not-an-option`.
 */
function optionShown(
  scene: Scene,
  options: Options,
  shown: Placed,
  option: unknown,
): FlatShowing | string {
  const { answer } = options;
  if (answer === undefined) return "no-goal";
  // The answer among the copies of the options' cuts, or among the pictures of the card, is the
  // copy or the picture ringed; neither has a way.
  const copied = optionCuts(scene) !== undefined || optionPictures(scene) !== undefined;
  if (shown === "answer" && copied) return { key: answer.id };
  if (optionStrips(scene) === undefined) return "no-position";
  const id = option ?? answer.id;
  if (typeof id !== "string" || !options.ids.includes(id)) return "not-an-option";
  if (shown === "answer") return { key: answer.id };
  const told: readonly unknown[] = Array.isArray(answer.witness.options)
    ? answer.witness.options
    : [];
  const witness = told.filter(isObject).find((entry) => entry.option === id);
  const cell = (name: unknown): number | undefined =>
    typeof name === "string" ? cellAt(scene.sheet, name) : undefined;
  const at = cell(witness?.at);
  const left = Array.isArray(witness?.way) ? witness.way.map(cell) : undefined;
  if (at === undefined || left === undefined) return "no-position";
  const reached = [...left, at].filter((to) => to !== undefined);
  if (reached.length <= left.length) return "no-position";
  return { way: reached.slice(1), tried: { option: id, at, fits: witness?.fits === true } };
}

/**
 * The cells given with every other cell that holds the thing one of them holds: a thing that lies
 * on several cells is one place, and a tap on any of them chooses it.
 */
function wholeThings(sheet: Sheet, cells: readonly number[]): readonly number[] {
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

/** What of a pile's goal the panel reads: its module, even its type, would bring the solver here. */
interface PileGoal {
  readonly pile: PileOptions;
  readonly answer: { readonly leaf: number } | { readonly untold: unknown };
}

/**
 * The way or the answer of the scene's goal, read off the scene with no search, or why there is
 * none to show: the scene lies on the table, where no thing is drawn, `not-seen-flat`; it has no
 * goal, `no-goal`; its goal asks no thing by where it lies and no strip's end, `no-position`; or
 * the goal names no cell to mark — a way of no step, a count of none —, `nothing-to-show`. A pile's
 * goal has an answer, the leaf on the place or "It cannot be told", and no way, `no-position`. An
 * option named, whose strip's way is asked, is one of the scene's options, else `not-an-option`.
 */
export function placeShown(scene: Scene, shown: Placed, option?: unknown): FlatShowing | string {
  if (scene.view !== "flat") return "not-seen-flat";
  if (scene.goal === null) return "no-goal";
  if (scene.options !== undefined) return optionShown(scene, scene.options, shown, option);
  if (option !== undefined) return "not-an-option";
  if (scene.goal.goal.name === "pile_at" && shown === "answer") {
    const { pile, answer } = scene.goal.options as PileGoal;
    return { key: "leaf" in answer ? leafPart(pile.leaves[answer.leaf]?.id ?? "") : UNTOLD_PART };
  }
  const read = PLACES[scene.goal.goal.name];
  if (read === undefined) return "no-position";
  const cells = read(scene.goal.options)[shown];
  if (cells.length === 0) return "nothing-to-show";
  return { [shown]: shown === "answer" ? wholeThings(scene.sheet, cells) : cells };
}

/**
 * The showings of one version together: a way beside an answer, the later of two of a kind in the
 * earlier's place — an option tried going with its way —, and every showing asked of the solver's
 * answers.
 */
export function joined(earlier: FlatShowing, showing: FlatShowing): FlatShowing {
  const { tried: _, ...untried } = earlier;
  const before = showing.way === undefined ? earlier : untried;
  const [a, b] = [before.solver, showing.solver];
  const solver =
    a === undefined || b === undefined
      ? (b ?? a)
      : { answers: b.answers, shows: new Set<Shown>([...a.shows, ...b.shows]) };
  return { ...before, ...showing, ...(solver === undefined ? {} : { solver }) };
}

const members = (value: unknown): Readonly<Record<string, unknown>> =>
  isObject(value) ? value : {};

/**
 * The parts a move acts on, on the flat panel: the cell chosen or stepped to, ▶ for the strip's
 * next arrow, for an arrow put its place on the strip and the arrow among the options, the row of the
 * option tapped or walked, the cells a figure is laid on or the cell it is lifted from, and the piece laid
 * over another and that piece, or of a part of the sheet laid over another the letter of each, ⟳
 * for a turn of the card and the mirror for a mirror; the leaf of a pile chosen, lifted off, laid
 * back or put in its row, or "It cannot be told", and the clear card laid; the line, the cell or
 * the button of paper that opens fold by fold; the prime of the row a tree is split by, or the leaf
 * put in a tray, with the tray, or taken back, by what the panel keeps of the tree before the move,
 * and the line chosen, by its end; a count from an end acts on no part.
 */
export function moveParts(scene: Scene, move: Move, tree?: TreeHeld): readonly string[] {
  const [name] = Object.keys(move);
  const held = (move as Record<string, unknown>)[name as string];
  if (name === OPTION) return typeof held === "string" ? [optionPart(held)] : [];
  const inner = (held ?? {}) as Record<string, unknown>;
  if (name === WALK_OPTION) {
    return typeof inner.option === "string" ? [optionPart(inner.option)] : [];
  }
  if (name === PILE) {
    const id = inner.leaf ?? inner.lift ?? inner.row;
    if (typeof id !== "string") return [];
    return [inner.leaf === UNTOLD ? UNTOLD_PART : leafPart(id)];
  }
  const pictured = pictureMoveParts(name as string, held);
  if (pictured !== undefined) return pictured;
  if (name === FACTORS) return factorsMoveParts(scene.sheet, inner, tree);
  if (name === LINES) return linesMoveParts(scene.sheet, inner);
  if (name === OVERLAY) return typeof inner.card === "number" ? [cardPart(inner.card)] : [];
  if (name === CARD) return [inner.mirror === undefined ? TURN_PART : MIRROR_PART];
  if (name === "lay_on" && inner.part !== undefined) {
    const things = scene.sheet.things;
    return [inner.part, inner.on].flatMap((id) =>
      typeof id === "string" && things?.has(id) === true ? [thingPart(id)] : [],
    );
  }
  if (name === "lay_on") {
    const pieces = piecesOf(scene)?.pieces ?? [];
    return [inner.piece, inner.on].flatMap((id) =>
      pieces.flatMap((piece) => (piece.id !== undefined && piece.id === id ? [piece.part] : [])),
    );
  }
  if (name === "strip") {
    const fill = inner.fill as { readonly at?: unknown; readonly arrow?: unknown } | undefined;
    if (fill === undefined) return [PLAY_PART];
    const arrow = stripOf(scene)?.box?.find((boxed) => boxed === fill.arrow);
    return typeof fill.at === "number" && arrow !== undefined
      ? [arrowPart(fill.at), boxArrowPart(arrow)]
      : [];
  }
  // Paper that opens fold by fold is played on parts of its own: a line, a cell and the button.
  if (name === "paper" && unfolds(scene)) {
    if (inner.suppose !== undefined) return [];
    if (inner.unfold !== undefined) return onlyShown(scene) ? [] : [UNFOLD_PART];
    const { line, cell } = { ...members(inner.fold), ...members(inner.punch) };
    return [line, cell].filter((part) => typeof part === "string");
  }
  const onSheet = (cell: unknown): cell is string =>
    typeof cell === "string" && cellAt(scene.sheet, cell) !== undefined;
  const laid = (inner.lay as { readonly cells?: unknown } | undefined)?.cells;
  if (Array.isArray(laid)) return laid.filter(onSheet);
  const lifted = (inner.lift as { readonly cell?: unknown } | undefined)?.cell;
  return [inner.cell, inner.to, lifted].filter(onSheet).slice(0, 1);
}

/**
 * How far inside its part a ring lies — of a goal's way and answer, and, further in, of the solver,
 * so that the two read beside each other on one cell —, and its corners; and how far inside an
 * option's row the ring of an option tried or of the answer lies: between the ring of the option
 * chosen and the frames of the row's arrows.
 */
export const SHOWN = { inset: 5, solver: 9, r: 4, row: ROW_PAD } as const;
/** The corners of an outline round cells, and how far out of the row of options its outline stands. */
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
 * The steps of a way that reach one cell as its pill writes them: each, a run by its ends, and,
 * where they would pass what the pill holds, the first and the last alone.
 */
export function stepsSaid(steps: readonly number[], holds: number): string {
  const said = placesSaid(steps.join(" "));
  return said.length > holds ? `${steps[0]}…${steps[steps.length - 1]}` : said;
}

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
  /** The part of the leaf of a pile the state holds chosen, whose ring its marks leave in sight. */
  readonly chosen?: string;
  /** What the panel keeps of a tree of factors, by which a move's leaf is told from its copies. */
  readonly tree?: TreeHeld | undefined;
  /** The cells a walker that faces a way stands on, whose thing gave way to the upper left corner. */
  readonly given?: ReadonlySet<number>;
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
 * What the panel lays for the tutor and a lesson's step, in three layers, each back to front. The
 * parts of the sheet the tutor tints, each cell's square in its part's tone, and the row and the
 * column of a square's "?" shaded, over the squares and under all else the panel draws, the walls
 * and the things among it. Under
 * what the state lays — the finger, a count's number, the ring of the cell chosen, none of which
 * a mark may hide —, all that lies on the sheet: each cell's name in its bottom left corner, where
 * the names are asked; a lesson's parts, dashed, and the tutor's highlights, a cell an outline on
 * its sides, a run of cells in a row or a column one outline, a square's row or column one round
 * its own run, whatever else is marked; a lesson's next move and the solver's
 * outcomes and best path, each a ring inside its cell, the path's with the places of its moves on a
 * pill, under the way's number where the cell carries one, a pill going to the upper right corner of
 * a cell whose thing gave way to its walker's in the upper left; the way of a goal, a ring inside each
 * cell with the numbers of the steps that reach it, the cell an option's strip ends on off the
 * goal in the ring of a stop, and the goal's answer, a ring inside its cells. Over what the state
 * lays, a piece the tutor lays faded over the hole, over the figures laid there; and the same marks
 * on the strip's parts, ▶, the row of options, the options' rows and the pieces, whose own figures would hide them: an outline on the
 * part's box, a leaf's round what of it is in sight, a square of clear cards on each card still to lay as drawn too, the row of options a little out, a piece's on its slot and its letter, the solver's rings, the
 * row of the option tried and of the option that is the answer, ringed as the way and the answer
 * are, the leaf that is the answer, ringed as it lies, a piece of the answer, ringed round its slot and its letter, and the thing among the options that
 * goes on a square's "?", ringed inside its cell. Apart from them, the card
 * as the goal asks it to lie, faded beside the card, where nothing else lies.
 */
export function shownFigures(
  scene: Scene,
  l: FlatLayout,
  parts: readonly StagePart[],
  asked: FlatAsked,
): {
  readonly tints: readonly Drawn[];
  readonly under: readonly Drawn[];
  readonly over: readonly Drawn[];
  readonly result: SheetDrawn;
} {
  const { sheet } = scene;
  const size = FLAT_SIZES[l.device].number;
  const boxes = new Map(parts.map((p) => [p.id, p.box] as const));
  // A leaf lying on the table is marked round what of it is in sight, not round its box, which
  // takes in the leaves over it and beside it; its marks are drawn together, each seen round the next.
  const lying = l.pile === null ? new Map<string, never>() : leafEdges(l.pile, parts);
  const leafMarks = new Map<string, string[]>();
  const round = (look: string, id: string, box: Box, r: number): readonly Drawn[] => {
    if (lying.has(id)) {
      leafMarks.set(id, [...(leafMarks.get(id) ?? []), look]);
      return [];
    }
    // "It cannot be told" is a button round at its ends.
    return [outline(look, box, id === UNTOLD_PART ? box.height / 2 : r)];
  };
  // A card's cell lies where the card lies now, the box of its part; any other cell, in its place.
  const card = l.card !== null;
  const cellBox = (i: number): Box | undefined =>
    card ? boxes.get(cellName(sheet, i)) : l.cells[i];
  const names = asked.names
    ? l.cells.flatMap((_, i) => {
        const box = cellBox(i);
        if (sheet.holes.has(i) || box === undefined) return [];
        const name = cellName(sheet, i);
        const half = (name.length * size * 0.62) / 2;
        return [
          words("flat-name", box.x + 3 + half, box.y + box.height - 3 - size / 2, size, name),
        ];
      })
    : [];
  const tree = treeOf(scene);
  // A move further on the best path acts on the tree as the moves before it leave it.
  const treeAt = (before: State | undefined): TreeHeld | undefined =>
    tree === undefined || before === undefined ? asked.tree : treeHeld(tree, before, asked.tree);
  const marks = allMarks<State, Move>(
    (stage: Stage<State, Move>, before?: State) => moveParts(scene, stage.move, treeAt(before)),
    asked.lesson,
    asked.showing?.solver,
    asked.highlights,
    undefined,
  );
  const outlines: Drawn[] = [];
  const rings: Drawn[] = [];
  const over: Drawn[] = [];
  // A square's row or column is outlined round its own run, so that a row and a column marked
  // together cross on their common cell, each whole, as the cells they share would not be.
  const lines = new Set(fillOf(scene) === undefined ? [] : linesOf(sheet).map(({ id }) => id));
  for (const kind of OUTLINED) {
    const ids = marks.filter((mark) => mark.kind === kind).map((mark) => mark.id);
    const cells = new Set(ids.flatMap((id) => cellsOf(scene, id)));
    // A card's cells, turned, are each outlined alone: a run of the sheet may lie down the card.
    const runs = card ? [...cells].map((c) => [c, c] as const) : runsOf(cells, sheet.cols);
    for (const [from, to] of runs) {
      const [a, b] = [cellBox(from), cellBox(to)];
      if (a !== undefined && b !== undefined) {
        outlines.push(outline(`mark ${kind}`, boxRound(a, b), OUTLINE.r));
      }
    }
    // A square names one place of every clear card: it is marked on those still to lay as drawn.
    for (const { of, cells: own } of l.cards?.copies ?? []) {
      const laid = parts.find(({ id }) => id === cardPart(of.n))?.look !== "";
      if (laid || of.lie.mirrored || of.lie.turn > 0) continue;
      for (const at of cells) {
        const box = own[at];
        if (box !== undefined) over.push(outline(`mark ${kind}`, box, OUTLINE.r));
      }
    }
    for (const id of ids) {
      // A piece is marked round its slot and its letter, which a turn does not move.
      const box = slotBox(l, id) ?? boxes.get(id);
      if (box === undefined || cellsOf(scene, id).length > 0) continue;
      if (lines.has(id)) {
        outlines.push(outline(`mark ${kind}`, box, OUTLINE.r));
        continue;
      }
      const at = grown(box, id === BOX_PART ? OUTLINE.box : 0, l);
      over.push(...round(`mark ${kind}`, id, at, OUTLINE.r));
    }
  }
  const way = asked.showing?.way ?? [];
  const leafPills: Drawn[] = [];
  const pill = (
    look: string,
    box: Box,
    label: string,
    at: number | undefined,
    lower = false,
  ): readonly Drawn[] => {
    const given =
      at !== undefined && asked.given?.has(at) === true && sheet.holds?.has(at) === true;
    const top = cornerPill(box, label, size, given ? "right" : "left");
    const lies = lower ? { ...top, y: top.y + top.height + 1 } : top;
    return pillFigures(look, lies, label, size);
  };
  const ring = (mark: Mark): void => {
    const box = boxes.get(mark.id);
    if (box === undefined) return;
    const at = cellAt(sheet, mark.id);
    const to = at === undefined ? over : rings;
    to.push(...round(`mark ${mark.kind}`, mark.id, inside(box, SHOWN.solver), SHOWN.r));
    const clear = clearest(parts.find((p) => p.id === mark.id && lying.has(p.id))?.outline ?? []);
    if (mark.label !== undefined && clear !== undefined) {
      // On a leaf the number stands clear of the leaves over it and of the rings, and over them.
      const label = placesSaid(mark.label);
      const own = cornerPill(box, label, size, "left");
      const at = { ...own, x: clear.x - own.width / 2, y: clear.y - own.height / 2 };
      leafPills.push(...pillFigures("step", at, label, size));
    } else if (mark.label !== undefined) {
      const lower = at !== undefined && way.includes(at);
      to.push(...pill("step", box, placesSaid(mark.label), at, lower));
    }
  };
  for (const mark of marks) if (!OUTLINED.has(mark.kind)) ring(mark);
  const cell = (at: number): Box | undefined => (sheet.holes.has(at) ? undefined : cellBox(at));
  const tried = asked.showing?.tried;
  const stop = tried === undefined || tried.fits ? undefined : tried.at;
  // A cell the way reaches more than once carries each of its steps on one pill.
  const steps = new Map<number, number[]>();
  way.forEach((at, i) => {
    steps.set(at, [...(steps.get(at) ?? []), i + 1]);
  });
  for (const [at, reached] of steps) {
    const box = cell(at);
    if (box === undefined) continue;
    if (at !== stop) rings.push(outline("mark way", inside(box, SHOWN.inset), SHOWN.r));
    rings.push(...pill("way", box, stepsSaid(reached, pillHolds(box, size)), at));
  }
  const stopped = stop === undefined ? undefined : cell(stop);
  if (stopped !== undefined) {
    rings.push(outline("mark stop", inside(stopped, SHOWN.inset), SHOWN.r));
  }
  for (const at of asked.showing?.answer ?? []) {
    const box = cell(at);
    if (box !== undefined) rings.push(outline("mark answer", inside(box, SHOWN.inset), SHOWN.r));
  }
  for (const [look, id] of [
    ["mark way", tried?.option],
    ["mark answer", asked.showing?.key],
  ] as const) {
    const row = id === undefined ? undefined : boxes.get(optionPart(id));
    if (row !== undefined) over.push(outline(look, inside(row, SHOWN.row), SHOWN.r));
  }
  // The leaf that is the answer, on the table or in its place of the row, or "It cannot be told".
  const told = l.pile === null ? undefined : asked.showing?.key;
  const answered = told === undefined ? undefined : boxes.get(told);
  if (told !== undefined && answered !== undefined) {
    over.push(...round("mark answer", told, inside(answered, SHOWN.row), SHOWN.r));
  }
  for (const [id, looks] of leafMarks) {
    const chosen = id === asked.chosen ? [LEAF_CHOSEN] : [];
    over.push(...leafRings([...chosen, ...looks], lying.get(id) ?? []));
  }
  over.push(...leafPills);
  // The thing of the row of options that goes on the "?", ringed as the answer's cells are.
  const boxed = asked.showing?.boxed;
  const inBox = boxed === undefined ? undefined : boxes.get(boxThingPart(boxed));
  if (inBox !== undefined) {
    over.push(outline("mark answer", inside(inBox, SHOWN.inset), SHOWN.r));
  }
  for (const part of asked.showing?.pieces ?? []) {
    const slot = slotBox(l, part);
    if (slot !== undefined) over.push(outline("mark answer", inside(slot, SHOWN.row), SHOWN.r));
  }
  // A piece laid faded over the hole lies over the figures the learner laid there.
  const cover = coverFigures(asked.showing?.cover ?? [], l);
  // The row and the column of a square's "?" are shaded in the solver's green, as the tints lie.
  const shaded = (asked.showing?.lines ?? []).flatMap((at) => {
    const box = cell(at);
    return box === undefined ? [] : [rect("flat-tint lines", box.x, box.y, box.width, box.height)];
  });
  const tints = [...tintFigures(asked.showing?.tints ?? [], l.cells), ...shaded];
  const lie = asked.showing?.result;
  const beside = lie === undefined ? undefined : resultAt(scene, l);
  const result =
    lie === undefined || beside === undefined
      ? { figures: [], stamps: [] }
      : resultFigures(sheet, beside, lie);
  return { tints, under: [...names, ...outlines, ...rings], over: [...cover, ...over], result };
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
