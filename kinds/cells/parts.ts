// The parts of a scene of cells seen flat that every state of it lays on the panel, each with its
// ID, which the widget's parts carry and a handle, a mark and a lesson's step name: each cell by
// its name, "B3", where the panel lays a board, but none under a pile, whose sheet is a bare table; each thing a cell holds, "thing-<id>"; each side a
// cut may part, "v2:B"; the frames of a square to fill, "frame-<id>", its rows from the top,
// "row-A", and its columns from the left, "column-1", as the goal's derivation names its lines,
// and the row of options of things, "box" and "box-<id>"; the strip's items, "arrow-3", the arrows of a
// frame, "arrow-3-2", the runs of a frame where the strip lays them, "run-3-1", ▶, "strip-play", and the row of options of arrows, "box" and "box-<arrow>"; a
// card's dots, bands, signs and letters, "sign-<n>", the scene's mirror, "mirror", and ⟳, "turn"; the
// leaves of a pile, "leaf-<id>", the places of its row from the bottom, "place-1", and "It cannot
// be told", "pile-untold"; the clear cards laid on the sheet, "card-2" the first; the button that
// opens a fold of paper which opens fold by fold, "unfold", and the arrow back beside it, "undo", and
// before them the slanting lines it folds along, "d1" and "d2", where it has no other; a task's
// options, "option-<id>"; the walkers, "figure", and "step" for the piece that steps beside a
// strip's figure; and the pieces of a polyomino, "figure-<id>" of a set and "shape-<n>" of the shapes. Of a number split into
// primes: the number at the top, "number", each leaf that is prime, "factor-3", and "factor-3-2" for the
// second 3, what is left to split, "factor-rest", the primes to split by, "split-3", and the trays, by the
// names of their cells. Of the lines of a grid: each line by its name, "v0", "h2", and the tables of pairs,
// "pairs-upright" and "pairs-level". Of a picture that takes the whole panel: aloneParts.ts. The leaves of a tree and some parts of such a picture follow the state; every other part follows the scene
// alone, never the layout: a card's parts lie where the card lies now, but which they are the
// scene says. The straight lines paper folds along come and go with the state, and are the drawing's
// alone, as are the slanting ones that wait for a straight one to be folded.
//
// A lesson's step may hide the row of options whole, of things or of arrows, by "box", or a thing of it by its
// own name; an option by its own; a piece by its own; and "It cannot be told" beside a pile, so
// that they come on one scene from a later step with every other part where it stood. A box whose every thing is hidden goes whole. No
// other part of cells hides.
import { type HiddenSection, hiddenSection } from "../hidden.js";
import { aloneParts } from "./aloneParts.js";
import { CARD, type CardOptions, laidPlace, upright } from "./card.js";
import { cut } from "./cut.js";
import { FACTORS, type FactorsOptions, grownOf, openLeaf, splitPrimes } from "./factors.js";
import { linesOf } from "./fill.js";
import type { Scene } from "./kind.js";
import { LAY_ON } from "./lay.js";
import { LINES, type LinesOptions, linesOfGrid } from "./lines.js";
import { optionPart } from "./options.js";
import { OVERLAY, type OverlayOptions } from "./overlay.js";
import type { PaperOptions } from "./paper.js";
import type { PathOptions } from "./path.js";
import type { Start } from "./piece.js";
import { PILE, type PileOptions } from "./pile.js";
import { bareCells, formKey, forms, type PolyominoOptions, type Square } from "./polyomino.js";
import { figurePart } from "./set.js";
import { cellName, type PlaceMark, type Sheet, type State, wallKey } from "./sheet.js";
import { gridSides, sideCells, sideName } from "./side.js";
import { framePart } from "./square.js";
import type { StripOptions } from "./strip.js";
import { thingPart } from "./things.js";

export type Part =
  | { readonly id: string; readonly of: "cell" | "thing" | "side" | "frame" | "option" }
  | { readonly id: string; readonly of: "row" | "column" }
  | { readonly id: string; readonly of: "arrow" | "run" | "play" | "box" | "walker" | "piece" }
  | { readonly id: string; readonly of: "sign" | "mirror" | "turn" }
  | {
      readonly id: string;
      readonly of: "leaf" | "place" | "untold" | "card" | "crease" | "unfold";
    }
  | { readonly id: string; readonly of: "number" | "factor" | "split" | "tray" }
  | { readonly id: string; readonly of: "line" | "pairs" }
  | { readonly id: string; readonly of: "picture" | "button" };

/**
 * The part of a dot, a band, a sign or a letter of the card, by its place from 1: every mark but a
 * letter's, of the sheet's nodes and then its sides, in the scene's order, a mark of a number alone
 * taking its place as no part; then the letters, as they read on the card upright, row by row from
 * the top, each from the left.
 */
export const signPart = (n: number): string => `sign-${n}`;

/** A mark of a node or a side and its place among the card's signs, from 1. */
export interface SignAt {
  readonly name: string;
  readonly mark: PlaceMark;
  readonly n: number;
}

/** Every mark of a sheet's nodes and sides with its place among the signs, as signPart counts. */
export function signMarks(sheet: Sheet): readonly SignAt[] {
  const all = [...(sheet.nodeMarks ?? []), ...(sheet.sideMarks ?? [])];
  const others = all.filter(([, mark]) => mark.letter === undefined);
  const point = (name: string) => laidPlace(sheet.cols, upright, name);
  const lettered = all
    .filter(([, mark]) => mark.letter !== undefined)
    .sort(([a], [b]) => point(a)[1] - point(b)[1] || point(a)[0] - point(b)[0]);
  return [...others, ...lettered].map(([name, mark], i) => ({ name, mark, n: i + 1 }));
}

/** The part of the scene's mirror, and of ⟳, by the names a lesson's hints give them. */
export const MIRROR_PART = "mirror";
export const TURN_PART = "turn";

/** The card's parts after its squares: its dots, bands and signs, the scene's mirror and ⟳. */
function cardParts(scene: Scene): Part[] {
  const card = optionsOf(scene, CARD) as CardOptions | undefined;
  if (card === undefined) return [];
  return [
    ...signMarks(scene.sheet).flatMap(({ mark, n }): Part[] =>
      mark.color === undefined && mark.sign === undefined && mark.letter === undefined
        ? []
        : [{ id: signPart(n), of: "sign" }],
    ),
    ...(card.mirror === undefined ? [] : [{ id: MIRROR_PART, of: "mirror" } as const]),
    { id: TURN_PART, of: "turn" },
  ];
}

/** The parts of the strip: an item by its place from 1, an arrow of a frame by both, ▶, the box. */
export const arrowPart = (at: number): string => `arrow-${at}`;
export const framedPart = (at: number, own: number): string => `arrow-${at}-${own}`;
/** The part of a run of a frame, by the frame's place on the strip and the run, from 1. */
export const runPart = (at: number, run: number): string => `run-${at}-${run}`;
export const PLAY_PART = "strip-play";
export const BOX_PART = "box";

/** The part of a thing among the options, an arrow's or a thing's, by its name or ID. */
export const boxPart = (item: string): string => `box-${item}`;

/** The part of a leaf on the widget, which the key names. */
export const leafPart = (id: string): string => `leaf-${id}`;

/** The part of a place of the row, by its number from 1, the bottom. */
export const placePart = (at: number): string => `place-${at}`;

/** The part of "It cannot be told". */
export const UNTOLD_PART = "pile-untold";

/** The part of the button that opens the last fold of paper which opens fold by fold. */
export const UNFOLD_PART = "unfold";

/** The part of the arrow beside it, which takes the learner's last move back. */
export const UNDO_PART = "undo";

/** The part of a clear card laid on the sheet, by its number: 2 the first, the sheet card 1. */
export const cardPart = (n: number): string => `card-${n}`;

/**
 * The parts of a pile, its leaves in the scene's order, the places of its row and "It cannot be
 * told", of the clear cards laid on the sheet, each card, and, of paper which opens fold by fold,
 * the slanting lines of paper folded along no straight one or laid folded from the start, and the
 * button that opens a fold and the arrow back, but where the paper is only shown.
 */
function layerParts(scene: Scene): Part[] {
  const pile = optionsOf(scene, PILE) as PileOptions | undefined;
  const cards = optionsOf(scene, OVERLAY) as OverlayOptions | undefined;
  const paper = optionsOf(scene, "paper") as PaperOptions | undefined;
  return [
    ...(pile?.leaves ?? []).map((leaf): Part => ({ id: leafPart(leaf.id), of: "leaf" })),
    ...(pile?.row === true
      ? pile.leaves.map((_, i): Part => ({ id: placePart(i + 1), of: "place" }))
      : []),
    ...(pile?.untold === true ? [{ id: UNTOLD_PART, of: "untold" } as const] : []),
    ...(cards?.cards ?? []).map((_, i): Part => ({ id: cardPart(i + 2), of: "card" })),
    ...(paper?.drawn?.length === 0 || paper?.laid !== undefined ? (paper.slants ?? []) : []).map(
      (id): Part => ({ id, of: "crease" }),
    ),
    ...(paper?.unfold === undefined || paper.shown === true
      ? []
      : [UNFOLD_PART, UNDO_PART].map((id): Part => ({ id, of: "unfold" }))),
  ];
}

/** The part of the number at the top of a tree, and of what is left on it to split. */
export const NUMBER_PART = "number";
export const REST_PART = "factor-rest";

/** The part of a prime on a tree, and of its second and later copies by their number from the top. */
export const factorPart = (prime: number, copy: number): string =>
  copy === 1 ? `factor-${prime}` : `factor-${prime}-${copy}`;

/** The part of the button that splits a prime off. */
export const splitPart = (prime: number): string => `split-${prime}`;

/** The parts of the two tables of pairs of lines. */
export const PAIRS_PARTS = { upright: "pairs-upright", level: "pairs-level" } as const;

/**
 * The parts of a number split into primes, at a state: the leaves are named by their primes, the
 * least first, since the state tells no order of the splits; at the start there is none.
 */
function factorsParts({ sheet }: Scene, tree: FactorsOptions, state: State): Part[] {
  const grown = grownOf(tree, state);
  const leaves = grown === undefined || grown.leaves.length === 1 ? [] : grown.leaves;
  const open = grown === undefined ? undefined : openLeaf(tree, grown);
  const primes = leaves.filter((leaf) => leaf !== open);
  return [
    { id: NUMBER_PART, of: "number" },
    ...primes.map((prime, i): Part => {
      const copy = primes.slice(0, i).filter((other) => other === prime).length + 1;
      return { id: factorPart(prime, copy), of: "factor" };
    }),
    ...(leaves.length > 0 && open !== undefined ? [{ id: REST_PART, of: "factor" } as const] : []),
    ...splitPrimes.map((prime): Part => ({ id: splitPart(prime), of: "split" })),
    ...Array.from({ length: tree.trays }, (_, i): Part => ({ id: cellName(sheet, i), of: "tray" })),
  ];
}

/** The parts of the lines of a grid to choose, after its cells: each line, and the tables of pairs. */
function lineParts(scene: Scene): Part[] {
  const options = optionsOf(scene, LINES) as LinesOptions | undefined;
  if (options === undefined) return [];
  return [
    ...linesOfGrid(scene.sheet).map((id): Part => ({ id, of: "line" })),
    ...(options.table === true
      ? [PAIRS_PARTS.upright, PAIRS_PARTS.level].map((id): Part => ({ id, of: "pairs" }))
      : []),
  ];
}

/** The part of the scene's one walker, and of the piece that steps beside a strip's figure. */
export const FIGURE_PART = "figure";
export const STEP_PART = "step";

/** The part of the figure of an option's strip, where the options start from more than one cell. */
export const optionFigurePart = (id: string): string => `figure-${id}`;

/** The part of a shape of a polyomino that names none, by its place from 1. */
export const shapePart = (at: number): string => `shape-${at}`;

const optionsOf = (scene: Scene, name: string) =>
  scene.operations.find(({ op }) => op.name === name)?.options;

/** The forms dealt into shapes, in the order they first come, by what turns one into another. */
function dealt(
  all: readonly (readonly Square[])[],
  turn: boolean,
  flip: boolean,
): (readonly Square[])[][] {
  const left = new Map(all.map((form) => [formKey(form), form]));
  const shapes: (readonly Square[])[][] = [];
  for (const form of all) {
    if (!left.has(formKey(form))) continue;
    shapes.push(forms(form, turn, flip).filter((way) => left.delete(formKey(way))));
  }
  return shapes;
}

/**
 * The forms of a polyomino dealt into its shapes: a form and every other it turns or turns over
 * into are the ways one shape lies. Where the scene counts its shapes, they are dealt by the most
 * turning that gives as many, so two shapes the scene does not turn into one another stay two
 * pieces; forms that no turning deals into that count are each a piece.
 */
export function shapesOf(
  all: readonly (readonly Square[])[],
  count: number | undefined,
): (readonly Square[])[][] {
  const turnings = [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ] as const;
  return (
    turnings
      .map(([turn, flip]) => dealt(all, turn, flip))
      .find((shapes) => count === undefined || shapes.length === count) ?? all.map((form) => [form])
  );
}

/**
 * The parts of the pieces a scene lays apart, and whether a tap lays them on the board: the
 * figures of the set of its polyomino; the shapes of a polyomino with no set; or, where it allows
 * no polyomino, its options, where each gives the polyomino one shape and nothing else. Undefined
 * where the scene has none of them.
 */
export function pieceParts(
  scene: Scene,
): { readonly parts: readonly string[]; readonly lays: boolean } | undefined {
  const own = optionsOf(scene, "polyomino") as PolyominoOptions | undefined;
  if (own?.set !== undefined) return { parts: own.set.map(({ id }) => figurePart(id)), lays: true };
  if (own !== undefined) {
    return { parts: shapesOf(own.forms, own.shapes).map((_, i) => shapePart(i + 1)), lays: true };
  }
  const options = scene.options;
  if (options === undefined) return undefined;
  const each = options.ids.every((id) => {
    const set = options.sets.get(id);
    return (set?.get("polyomino") as PolyominoOptions | undefined)?.shapes === 1 && set?.size === 1;
  });
  return each ? { parts: options.ids.map(optionPart), lays: false } : undefined;
}

/**
 * Whether the panel lays the scene's board under its pieces. It does not where the pieces are a
 * task's options and the sheet is only the paper their shapes were written on: no hole, no paint,
 * no thing, no wall, no operation of the scene's own but a piece laid over, and no goal that reads
 * its cells.
 */
export function laysBoard(scene: Scene, pieces: { readonly lays: boolean } | undefined): boolean {
  if (pieces === undefined || pieces.lays) return true;
  const { sheet } = scene;
  const blank =
    bareCells(sheet).size === sheet.rows * sheet.cols &&
    sheet.walls.size === 0 &&
    (sheet.holds?.size ?? 0) === 0;
  return (
    !blank ||
    ["shape_fills", "shape_left"].includes(scene.goal?.goal.name ?? "") ||
    scene.operations.some(({ op }) => op.name !== LAY_ON)
  );
}

/**
 * The strips of a scene's options, by the option's ID, where every option sets a strip and nothing
 * else; undefined where one does not.
 */
export function optionStripsOf(
  scene: Scene,
): readonly { readonly id: string; readonly strip: StripOptions }[] | undefined {
  const options = scene.options;
  if (options === undefined) return undefined;
  const strips = options.ids.flatMap((id) => {
    const set = options.sets.get(id);
    const strip = set?.get("strip") as StripOptions | undefined;
    return strip === undefined || set?.size !== 1 ? [] : [{ id, strip }];
  });
  return strips.length === options.ids.length ? strips : undefined;
}

/** Whether every option of a scene sets one operation of the name and nothing else. */
function everyOptionSets(scene: Scene, name: string): boolean {
  const options = scene.options;
  return (
    options?.ids.every((id) => {
      const set = options.sets.get(id);
      return set?.has(name) === true && set.size === 1;
    }) === true
  );
}

/**
 * The walkers' parts at the scene's start: the strip's figure, "figure", or the finger at the
 * start of his way, the path's; the piece that steps, "figure", or "step" beside a strip's
 * figure but one only shown from its cell, which then lays none; and the figures of the options'
 * strips, one for each cell they start from but one where a walker of the scene's own stands —
 * "figure" where the scene has none and every option starts on one cell, else "figure-<id>" of the
 * first option that starts there.
 */
function walkers(scene: Scene): readonly string[] {
  const strip = optionsOf(scene, "strip") as StripOptions | undefined;
  const step = optionsOf(scene, "step") as Start | undefined;
  const found: string[] = [];
  const taken = new Set<number>();
  // Beside a strip only shown from its cell, the piece that steps is the one walker there.
  const stepAlone = strip?.shown === true && step !== undefined && strip.from === step.cell;
  if (strip !== undefined && !stepAlone) {
    found.push(FIGURE_PART);
    taken.add(strip.from);
  }
  const way = optionsOf(scene, "path") as PathOptions | undefined;
  if (way !== undefined) {
    found.push(FIGURE_PART);
    taken.add(way.from);
  }
  if (step !== undefined) {
    found.push(strip === undefined || stepAlone ? FIGURE_PART : STEP_PART);
    taken.add(step.cell);
  }
  const starts = new Map<number, string>();
  for (const { id, strip: own } of optionStripsOf(scene) ?? []) {
    if (!starts.has(own.from)) starts.set(own.from, id);
  }
  const alone = found.length === 0 && starts.size === 1;
  for (const [cell, id] of starts) {
    if (!taken.has(cell)) found.push(alone ? FIGURE_PART : optionFigurePart(id));
  }
  return found;
}

/**
 * Every part of a scene seen flat, in the order the panel reports them: the cells, but a hole's on a
 * card and any under a pile; the card's dots, bands and signs, its mirror and ⟳; the things; the sides a cut may part;
 * the frames of a square to fill, its rows and its columns, and the row of options of things; the strip's
 * items, each item's arrow before its frame's arrows, ▶ and the row of options of arrows; a pile's
 * leaves, the places of its row and "It cannot be told", the clear cards, and the button that opens
 * a fold of paper; the options; the
 * walkers; the pieces. The row of options, a thing of it, an option, a piece or "It
 * cannot be told" the step's hidden parts name is left out, as `hiddenParts` says; any other name hides nothing.
 * A tree of factors has its leaves as the state given has them, none where none is given, and a picture that takes the whole panel its parts; no other part follows it.
 */
export function parts(scene: Scene, hidden: readonly string[] = [], state: State = {}): Part[] {
  const alone = aloneParts(scene, state);
  if (alone !== undefined) return [...alone];
  const tree = optionsOf(scene, FACTORS) as FactorsOptions | undefined;
  if (tree !== undefined) return factorsParts(scene, tree, state);
  const veiled = hiddenParts(scene, hidden);
  return allParts(scene).filter((part) => !veiled.ids.has(part.id) || part.of === "walker");
}

/**
 * What a lesson's step hides of a scene's sections: the row of options and its things, the options,
 * the pieces, and among the IDs "It cannot be told" beside a pile.
 */
export interface Hidden {
  readonly box: HiddenSection;
  readonly options: HiddenSection;
  readonly pieces: HiddenSection;
  /** Every part they hide, by its ID: the box's own where it goes whole. */
  readonly ids: ReadonlySet<string>;
}

/**
 * What the hidden IDs hide of a scene: the row of options whole, by "box" or by every thing of it, or a thing
 * of it alone; an option of the options the panel lays as parts; a piece; "It cannot be told". The walkers are never
 * hidden, though the figure of an option's strip shares its name with a set's piece.
 */
export function hiddenParts(scene: Scene, hidden: readonly string[]): Hidden {
  const all = allParts(scene);
  const of = (kind: Part["of"]) => all.filter((part) => part.of === kind).map((part) => part.id);
  const things = of("box").filter((id) => id !== BOX_PART);
  const box = hiddenSection(things.length === 0 ? null : BOX_PART, things, hidden);
  const options = hiddenSection(null, of("option"), hidden);
  const pieces = hiddenSection(null, of("piece"), hidden);
  const untold = hiddenSection(null, of("untold"), hidden);
  return {
    box,
    options,
    pieces,
    ids: new Set([
      ...(box.whole ? [BOX_PART] : []),
      ...box.members,
      ...options.members,
      ...pieces.members,
      ...untold.members,
    ]),
  };
}

/** Every part of the scene with nothing hidden, in the order the panel reports them. */
function allParts(scene: Scene): Part[] {
  const { sheet } = scene;
  const all: Part[] = [];
  const pieces = pieceParts(scene);
  const card = optionsOf(scene, "card") !== undefined;
  const board = laysBoard(scene, pieces);
  if (board) {
    // A pile lies on a bare table: no cell of its sheet is drawn, tapped or named.
    const bare = optionsOf(scene, PILE) !== undefined;
    for (let i = 0; i < sheet.rows * sheet.cols; i++) {
      if (!bare && (!card || !sheet.holes.has(i))) all.push({ id: cellName(sheet, i), of: "cell" });
    }
    all.push(...cardParts(scene));
    const things = new Set([...(sheet.holds ?? [])].sort(([a], [b]) => a - b).map(([, id]) => id));
    for (const id of things) {
      if (sheet.things?.has(id) === true) all.push({ id: thingPart(id), of: "thing" });
    }
    if (scene.operations.some(({ op }) => op.name === cut.name)) {
      for (const side of gridSides(sheet)) {
        const [a, b] = sideCells(sheet, side);
        if (
          a !== undefined &&
          b !== undefined &&
          !sheet.holes.has(a) &&
          !sheet.holes.has(b) &&
          !sheet.walls.has(wallKey(a, b))
        ) {
          all.push({ id: sideName(side), of: "side" });
        }
      }
    }
    for (const frame of sheet.frames ?? []) all.push({ id: framePart(frame.id), of: "frame" });
  }
  const strip = optionsOf(scene, "strip") as StripOptions | undefined;
  const fill = optionsOf(scene, "fill") as { readonly box?: readonly string[] } | undefined;
  if (strip === undefined && fill?.box !== undefined && fill.box.length > 0) {
    if (board) for (const { id, of } of linesOf(sheet)) all.push({ id, of });
    all.push({ id: BOX_PART, of: "box" });
    for (const id of fill.box) all.push({ id: boxPart(id), of: "box" });
  }
  if (strip !== undefined) {
    strip.items.forEach((item, i) => {
      all.push({ id: arrowPart(i + 1), of: "arrow" });
      if (item !== null && typeof item === "object") {
        for (let k = 1; k <= item.arrows.length; k++) {
          all.push({ id: framedPart(i + 1, k), of: "arrow" });
        }
        if (strip.runs === true) {
          for (let k = 1; k <= item.repeat; k++) all.push({ id: runPart(i + 1, k), of: "run" });
        }
      }
    });
    if (strip.shown !== true) all.push({ id: PLAY_PART, of: "play" });
    if (strip.box !== undefined) {
      all.push({ id: BOX_PART, of: "box" });
      for (const arrow of strip.box) all.push({ id: boxPart(arrow), of: "box" });
    }
  }
  all.push(...layerParts(scene), ...lineParts(scene));
  const options = scene.options;
  if (
    options !== undefined &&
    (optionStripsOf(scene) !== undefined ||
      everyOptionSets(scene, cut.name) ||
      options.sheets?.size === options.ids.length)
  ) {
    for (const id of options.ids) all.push({ id: optionPart(id), of: "option" });
  }
  for (const id of walkers(scene)) all.push({ id, of: "walker" });
  for (const id of pieces?.parts ?? []) all.push({ id, of: "piece" });
  return all;
}
