// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector from the eye's first place, and that every engine plays from both places and
// again with its motion: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with the canvas or with a touch, the other place and the motion show on
// each thing at least once, at a fraction of the time. A scene seen flat lies on the flat panel,
// which has no eye and no motion, and is played once. What a vector draws is read from its scene
// and from the moves it plays, so a new operation, goal or kind of move counts here with no change.
import { isObject } from "../../cores/json.js";
import { aloneNames } from "../../kinds/cells/alone.js";
import { firstPosition } from "./tableEye.js";

/** A scene vector as far as the sample reads it. */
export interface Sampled {
  readonly scene: unknown;
  readonly start?: unknown;
  readonly sequences: readonly (readonly { readonly move: unknown; readonly state?: unknown }[])[];
}

/** The vectors of the sample, by their files in `kinds/cells/vectors/`. */
export const SAMPLE: readonly string[] = [
  "beside-grid-56-d2-3.json",
  "bishop-grid-56-d1-1.json",
  "card-letters-cases.json",
  "colourings-6-fork.json",
  "colourings-6-key-lay.json",
  "counter-div-56-d2-1.json",
  "counter-div-56-d4-2.json",
  "cut-cases.json",
  "cut-gaps-56-d2-1.json",
  "cut-grid-56-d4-1.json",
  "cutting-5-fork.json",
  "cutting-cells-kennel-roof-sheets.json",
  "cutting-cells-letter-i-four-parts.json",
  "cutting-key.json",
  "cutting-key-cut.json",
  "cutting-paper-three-parts.json",
  "cutting-squares-5-by-7.json",
  "cutting-toffee-tray-biggest.json",
  "cutting-ways-zigzag-shape.json",
  "domino-grid-56-d3-2.json",
  "domino-par-56-d3-2.json",
  "domino-par-56-d4-3.json",
  "figure-counting-5-key.json",
  "fold-4x4-a1.json",
  "garden-enum-56-d3-4.json",
  "goal-some-cells.json",
  "into-a-product-6-sides.json",
  "knight-par-56-d2-2.json",
  "maze-enum-34-d3-8.json",
  "mirror-and-turn-3-corner.json",
  "mirror-and-turn-4-fork.json",
  "mirror-and-turn-cells-quarter-back.json",
  "mirror-and-turn-cells-two-folds.json",
  "mirror-grid-56-d3-5.json",
  "mosaic-grid-56-d2-2.json",
  "nodes-gaps-56-d4-2.json",
  "number-div-56-d2-2.json",
  "overlay-flat-key.json",
  "paper-as-alone.json",
  "paper-grid-56-d1-2.json",
  "path-enum-12-d3-5.json",
  "path-maze.json",
  "paths-2-key.json",
  "paths-3-faces.json",
  "paths-3-fork.json",
  "paths-fork.json",
  "paths-frog-toy-rooms.json",
  "paths-horse-walls-program.json",
  "perimeter-grid-56-d2-1.json",
  "percents-6-fork.json",
  "pile-flat-choose.json",
  "pieces-3-key-mast.json",
  "pieces-corner-tiles-rug.json",
  "pieces-fork.json",
  "pieces-hole.json",
  "pieces-key.json",
  "pieces-riddle.json",
  "pieces-robot-pair.json",
  "polyomino-grid-56-d3-4.json",
  "polyomino-grid-56-d4-1.json",
  "polyomino-grid-56-d5-3.json",
  "positions-fork.json",
  "positions-key.json",
  "positions-key-way.json",
  "positions-riddle.json",
  "primes-and-factors-5-key.json",
  "primes-and-factors-tree-alone.json",
  "rectangle-grid-56-d5-1.json",
  "right-triangle-6-riddle.json",
  "rows-and-columns-fork.json",
  "rows-and-columns-frame-of-five.json",
  "sieve-div-56-d3-2.json",
  "strip-done.json",
  "route-par-56-d3-3.json",
  "sides-gaps-56-d3-2.json",
  "sure-to-get-6-riddle.json",
  "symmetry-6-key.json",
  "turn-hole.json",
];

/**
 * The width of the test host's iframe in CSS pixels, at which the engines play the vectors: where
 * the eye first stands goes by it.
 */
export const PLAYED_AT = 640;

const members = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

/**
 * The operations and the members of the sheet that neither drawing of the kind draws or plays yet,
 * the canvas's table or the flat panel: until one does, the engines, the sample and the handles'
 * tests leave out every vector whose scene allows such an operation or names such a member, and its
 * moves have no handle; `just look` and the author's page still lay such a vector, with none of
 * them. The lists are empty once every operation of the registry and every member of the sheet is
 * drawn.
 */
export const UNDRAWN: readonly string[] = ["tangram"];
export const UNDRAWN_MEMBERS: readonly string[] = ["quarter_holes"];
/** What a drawing lays: operations by their names, and members of the sheet. */
interface Laid {
  readonly operations: readonly string[];
  readonly members: readonly string[];
}

/**
 * What the flat panel lays and the table does not: the operations it plays — by a tap, or, a count
 * from an end, a piece or a part of the sheet laid over another, an option's strip walked and a cell's candidates, which no
 * tap makes, by its handle alone, as a lesson's fork plays them —, the card, a square's fill, a
 * pile, clear cards, a tree of factors, the lines of a grid and the pictures that take the whole panel among them, and the members of the sheet beyond those both lay, a square's
 * "?" and frames, the shapes in squares and a quarter's paint among them. A scene seen flat is
 * drawn where it allows and names nothing but these and what both lay; a scene on the table, where
 * it has none of them.
 */
export const FLAT_ALONE: Laid = {
  operations: [
    ...["choose", "strip", "count_from", "lay_on", "card"],
    ...["fill", "candidates", "pile", "overlay", "walk_option", "factors", "lines"],
    ...aloneNames,
  ],
  members: ["things", "holds", "asked", "frames", "signs", "quarter_colors"],
};

/**
 * What both drawings lay: the piece that steps, the finger's way, paper, the figures of a polyomino and a cut, and of
 * a sheet its size, its holes, its walls, the doors of its rooms, its cells' marks — of which the
 * flat panel lays the paint alone, a tile — and the marks of its nodes and sides, whose signs the
 * flat panel alone draws.
 */
const BOTH: Laid = {
  operations: ["step", "path", "paper", "polyomino", "cut"],
  members: ["rows", "cols", "holes", "walls", "doors", "marks", "node_marks", "side_marks"],
};

/**
 * What an option's sheet may show for the flat panel to lay its picture: its size, its holes, its
 * cells' paint, a quarter's paint, the shapes in squares, the marks of its nodes and sides, and the
 * holes punched — no wall and no door.
 */
const PICTURED: readonly string[] = [
  ...["rows", "cols", "holes", "marks", "quarter_colors", "signs"],
  ...["node_marks", "side_marks", "punches"],
];

/**
 * The operations an option of a scene seen flat may set for the flat panel to lay it — a strip, a
 * row under the sheet, a polyomino of one shape, a piece in its slot, or a cut, a small copy of the
 * sheet —, every option of a scene the same one and nothing else: an option of another operation
 * no drawing lays yet, and the table lays no option at all. An option that shows a sheet and sets
 * nothing is a picture the flat panel lays.
 */
export const FLAT_OPTIONS: readonly string[] = ["strip", "polyomino", "cut"];

/**
 * The moves the drawing plays by a tap that have no handle yet, by the member that names each: an
 * operation, or `option`, the tap on a task's option. Until each has its handle, the handles' tests
 * leave out every vector whose scene takes such a move.
 */
export const UNHANDLED: readonly string[] = [];

/** The operations whose move a tap on a cell of the flat panel makes before a piece's lay. */
const CELL_TAPS: readonly string[] = ["choose", "step", "fill", "path"];

/** Whether a scene is seen flat, and so lies on the flat panel. */
export const isFlat = (scene: unknown): boolean => members(scene).view === "flat";

/** Whether marks of nodes or sides hold a sign or a letter, which the table does not draw. */
const signed = (marks: unknown): boolean =>
  Object.values(members(marks)).some(
    (mark) => members(mark).sign !== undefined || members(mark).letter !== undefined,
  );

/** Whether a strip is only shown, laid with no ▶ in the room it keeps. */
const shown = (strip: unknown): boolean => members(strip).shown === true;

/** Whether a strip's figure faces a way, and its items are commands drawn as no arrow of the page is. */
const faced = (strip: unknown): boolean => members(strip).faces !== undefined;

/** Whether the scene's paper opens fold by fold, by the flat panel's button, which the table lacks. */
const unfolds = (scene: Record<string, unknown>): boolean =>
  members(members(scene.operations).paper).unfold === true;

/** Whether a corner is snipped off a cell, in the punches of a goal or of an option's sheet. */
const snipped = (punches: unknown): boolean =>
  Object.values(isObject(punches) || Array.isArray(punches) ? punches : {}).some(
    (punch) => members(punch).sign === "corner",
  );

/** Whether a strip holds a frame, drawn as a bracket round its arrows with its count. */
const framed = (strip: unknown): boolean => {
  const arrows = members(strip).arrows;
  return Array.isArray(arrows) && arrows.some((item) => isObject(item));
};

/** The options of a scene, each an object, or none where the scene names none. */
const optionsOf = (
  scene: Record<string, unknown>,
): readonly Record<string, unknown>[] | undefined =>
  scene.options === undefined
    ? undefined
    : (Array.isArray(scene.options) ? scene.options : []).map(members);

/** The one operation every option sets and nothing else, with no sheet; none where they differ. */
function optionsSet(options: readonly Record<string, unknown>[]): string | undefined {
  const sets = options.map((option) => {
    const set = Object.keys(members(option.operations));
    return option.sheet === undefined && set.length === 1 ? set[0] : undefined;
  });
  return sets.every((name) => name === sets[0]) ? sets[0] : undefined;
}

/** Whether an option's polyomino gives one shape, a piece. */
const onePiece = (option: Record<string, unknown>): boolean => {
  const { shapes } = members(members(option.operations).polyomino);
  return Array.isArray(shapes) && shapes.length === 1;
};

/**
 * Whether an option shows a sheet and sets nothing, a picture the panel lays: its sheet names
 * nothing but what a picture lays, and its cells' marks are paint alone.
 */
const pictured = (option: Record<string, unknown>): boolean => {
  const sheet = members(option.sheet);
  return (
    option.sheet !== undefined &&
    option.operations === undefined &&
    Object.keys(sheet).every((name) => PICTURED.includes(name)) &&
    painted(sheet.marks)
  );
};

/**
 * Whether the flat panel lays every option: each shows a sheet, a picture; each sets a strip, a
 * row, or a cut, a copy of the sheet; or each gives the polyomino one shape, a piece, beside a
 * scene that allows nothing of its own but a piece laid over, whose own pieces the panel would lay
 * in their place.
 */
function optionsLaid(
  options: readonly Record<string, unknown>[],
  operations: readonly string[],
): boolean {
  if (options.length > 0 && options.every(pictured)) return true;
  const set = optionsSet(options);
  if (set === undefined || !FLAT_OPTIONS.includes(set)) return false;
  return (
    set !== "polyomino" ||
    (options.every(onePiece) && operations.every((name) => name === "lay_on"))
  );
}

/** Whether every mark of a cell is paint alone, a tile: the flat panel writes no number in one. */
const painted = (marks: unknown): boolean =>
  Object.values(members(marks)).every((mark) =>
    Object.keys(members(mark)).every((name) => name === "color"),
  );

/**
 * Whether every move the vector's scene takes has its handle: no operation it allows and no tap on
 * an option stands in `UNHANDLED`.
 */
export const isHandled = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  return (
    Object.keys(members(scene.operations)).every((name) => !UNHANDLED.includes(name)) &&
    (scene.options === undefined || !UNHANDLED.includes("option"))
  );
};

/**
 * Whether the drawing draws every operation the vector's scene allows, every member of its sheet,
 * every mark of a node or a side, and its options: on the flat panel where the scene is seen flat,
 * else on the table.
 */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const sheet = members(scene.sheet);
  const allowed = members(scene.operations);
  const operations = Object.keys(allowed);
  const named = Object.keys(sheet);
  const options = optionsOf(scene);
  if (
    operations.some((name) => UNDRAWN.includes(name)) ||
    named.some((name) => UNDRAWN_MEMBERS.includes(name))
  ) {
    return false;
  }
  if (isFlat(scene)) {
    const laid = (drawn: keyof Laid, name: string): boolean =>
      FLAT_ALONE[drawn].includes(name) || BOTH[drawn].includes(name);
    return (
      operations.every((name) => laid("operations", name)) &&
      named.every((name) => laid("members", name)) &&
      painted(sheet.marks) &&
      // A cell's tap is one move: beside a choice, a step or a fill it lays no piece, and beside a
      // step it chooses no cell to fill.
      !(operations.includes("polyomino") && operations.some((name) => CELL_TAPS.includes(name))) &&
      !(operations.includes("fill") && operations.includes("step")) &&
      // the finger at the end of its way is the panel's one walker, and a cell's tap its step.
      !(
        operations.includes("path") &&
        operations.some((name) => ["strip", "fill", "count_from", "card"].includes(name))
      ) &&
      // The "?" small in its corner and a count's number take the same corner of a cell.
      !(operations.includes("fill") && operations.includes("count_from")) &&
      // A quarter's paint of the sheet the panel lays as clear cards show it or as the card lies,
      // and nowhere else.
      !(
        named.includes("quarter_colors") &&
        !operations.some((name) => name === "overlay" || name === "card")
      ) &&
      // A tap near a side cuts it wherever the scene allows a cut, so beside a cell's own tap the
      // panel lays no cut.
      !(
        operations.includes("cut") &&
        operations.some((name) => [...CELL_TAPS, "polyomino"].includes(name))
      ) &&
      // A tap on a cell punches the paper and one near a line folds it, so beside a cell's own
      // tap, a piece or a cut the panel lays no paper.
      !(
        operations.includes("paper") &&
        operations.some((name) => [...CELL_TAPS, "polyomino", "cut"].includes(name))
      ) &&
      (options === undefined || optionsLaid(options, operations))
    );
  }
  return (
    options === undefined &&
    !unfolds(scene) &&
    !operations.some((name) => FLAT_ALONE.operations.includes(name)) &&
    !named.some((name) => FLAT_ALONE.members.includes(name)) &&
    !signed(sheet.node_marks) &&
    !signed(sheet.side_marks)
  );
};

const empty = (value: unknown): boolean =>
  value === undefined ||
  value === null ||
  value === false ||
  (Array.isArray(value) && value.length === 0) ||
  (isObject(value) && Object.keys(value).length === 0);

// A move's things: its name; the direction of a line it names, since a fold's tab stands on
// another edge and a drag across it goes the other way; the side it lays over; and each part that
// is a move of its own, as the paper's fold and punch, with its own things.
function moveThings(name: string, move: unknown, found: Set<string>): void {
  found.add(`move ${name}`);
  for (const [key, value] of Object.entries(members(move))) {
    if (key === "line" && typeof value === "string") found.add(`move ${name} line ${value[0]}`);
    else if (key === "lay" && typeof value === "string") found.add(`move ${name} lay ${value}`);
    else if (isObject(value)) moveThings(`${name} ${key}`, value, found);
  }
}

/**
 * What a vector draws and plays, each thing a few words: the sheet's members beyond its size —
 * holes, walls, marks — and what a mark of a cell, a node or a side carries; the place the eye
 * first stands in; each operation, and a piece chosen by a tap before its move, where the scene
 * has more than one piece or a piece beside paint, the path's end a piece; a frame of the strip,
 * that the strip is only shown and that its figure faces a way; paper that opens fold by fold; a
 * corner snipped off, on the paper and in a picture;
 * each operation an option sets, a frame of an option's strip, and the members of the sheet an
 * option shows beyond its size; the goal; and the things of
 * each move the vector plays to a state. A scene seen flat draws that it is, and each of its
 * things as the flat panel's own, `flat …`, since the panel lays in its own way what the table
 * lays too — a wall, the piece that steps —, and an engine shows its way with both. A vector the
 * kind does not take, with no start, or that the drawing does not draw yet, draws nothing.
 */
export function things(vector: Sampled): ReadonlySet<string> {
  const found = new Set<string>();
  if (vector.start === undefined || !isDrawn(vector)) return found;
  const scene = members(vector.scene);
  const sheet = members(scene.sheet);
  for (const [name, value] of Object.entries(sheet))
    if (name !== "rows" && name !== "cols" && !empty(value)) found.add(`sheet ${name}`);
  for (const [what, marks] of [
    ["mark", sheet.marks],
    ["node mark", sheet.node_marks],
    ["side mark", sheet.side_marks],
  ] as const) {
    for (const mark of Object.values(members(marks)))
      for (const name of Object.keys(members(mark))) found.add(`${what} ${name}`);
  }
  const flat = isFlat(scene);
  if (!flat) found.add(`first ${firstPosition(Number(sheet.rows), Number(sheet.cols), PLAYED_AT)}`);
  const operations = Object.keys(members(scene.operations));
  for (const name of operations) found.add(`operation ${name}`);
  if (framed(members(scene.operations).strip)) found.add("strip frame");
  if (shown(members(scene.operations).strip)) found.add("strip shown");
  if (faced(members(scene.operations).strip)) found.add("strip commands");
  if (unfolds(scene)) found.add("paper unfold");
  if (snipped(members(members(scene.goal).paper_as).punches)) found.add("corner snipped");
  if (members(members(scene.operations).strip).runs === true) found.add("strip runs");
  for (const option of optionsOf(scene) ?? []) {
    if (snipped(members(option.sheet).punches)) found.add("option corner snipped");
    for (const [name, value] of Object.entries(members(option.sheet)))
      if (name !== "rows" && name !== "cols" && !empty(value)) found.add(`option sheet ${name}`);
    for (const [name, set] of Object.entries(members(option.operations))) {
      found.add(`option ${name}`);
      if (name === "strip" && framed(set)) found.add("option strip frame");
      if (name === "strip" && faced(set)) found.add("option strip commands");
    }
  }
  const state = members(members(vector.start).state);
  // The path's end is chosen as a piece is.
  const pieces = operations.filter(
    (name) => Object.hasOwn(state, `${name}_at`) || (name === "path" && Object.hasOwn(state, name)),
  );
  if (pieces.length > 1 || (pieces.length > 0 && operations.includes("paint")))
    found.add("piece chosen by a tap");
  for (const name of Object.keys(members(scene.goal))) found.add(`goal ${name}`);
  for (const step of vector.sequences.flat()) {
    if (step.state === undefined) continue;
    for (const [name, move] of Object.entries(members(step.move))) moveThings(name, move, found);
  }
  return flat ? new Set(["view flat", ...[...found].map((thing) => `flat ${thing}`)]) : found;
}
