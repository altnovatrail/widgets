// The sample of scene vectors that the engines' tests play in WebKit and Firefox, where Chromium
// plays every vector from the eye's first place, and that every engine plays from both places and
// again with its motion: a few vectors that between them still draw each thing any vector draws, so
// that an engine's own way with the canvas or with a touch, the other place and the motion show on
// each thing at least once, at a fraction of the time. A scene seen flat lies on the flat panel,
// which has no eye and no motion, and is played once. What a vector draws is read from its scene
// and from the moves it plays, so a new operation, goal or kind of move counts here with no change.
import { isObject } from "../../cores/json.js";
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
  "counter-div-56-d2-1.json",
  "counter-div-56-d4-2.json",
  "cut-cases.json",
  "cut-gaps-56-d2-1.json",
  "cut-grid-56-d4-1.json",
  "cutting-paper-three-parts.json",
  "cutting-toffee-tray-biggest.json",
  "cutting-ways-zigzag-shape.json",
  "domino-grid-56-d3-2.json",
  "domino-par-56-d3-2.json",
  "domino-par-56-d4-3.json",
  "fold-4x4-a1.json",
  "garden-enum-56-d3-4.json",
  "goal-some-cells.json",
  "knight-par-56-d2-2.json",
  "maze-enum-34-d3-8.json",
  "mirror-grid-56-d3-5.json",
  "mosaic-grid-56-d2-2.json",
  "nodes-gaps-56-d4-2.json",
  "number-div-56-d2-2.json",
  "paper-as-alone.json",
  "paper-grid-56-d1-2.json",
  "path-enum-12-d3-5.json",
  "path-maze.json",
  "paths-key.json",
  "perimeter-grid-56-d2-1.json",
  "pieces-hole.json",
  "pieces-robot-pair.json",
  "polyomino-grid-56-d3-4.json",
  "polyomino-grid-56-d4-1.json",
  "polyomino-grid-56-d5-3.json",
  "positions-fork.json",
  "positions-key.json",
  "positions-riddle.json",
  "rectangle-grid-56-d5-1.json",
  "sieve-div-56-d3-2.json",
  "route-par-56-d3-3.json",
  "sides-gaps-56-d3-2.json",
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
export const UNDRAWN: readonly string[] = [
  ...["tangram", "card", "overlay", "pile"],
  ...["fill", "candidates", "lay_on"],
];
export const UNDRAWN_MEMBERS: readonly string[] = [
  "quarter_colors",
  "quarter_holes",
  "asked",
  "frames",
];
/** The members of a scene beside its sheet, operations, goal and view that no drawing draws yet. */
export const UNDRAWN_SCENE: readonly string[] = ["options"];

/**
 * What the flat panel lays and the table does not: the operations it plays — by a tap, or, a count
 * from an end, which no tap makes, by its handle alone, as a lesson's fork plays it —, and the
 * members of the sheet beyond those both lay. A scene seen flat is drawn where it allows and names
 * nothing else; a scene on the table, where it has none of them.
 */
export const FLAT_ALONE: {
  readonly operations: readonly string[];
  readonly members: readonly string[];
} = { operations: ["choose", "strip", "count_from"], members: ["things", "holds"] };

/** The members of a sheet that both drawings lay: its size and its holes. */
const BOTH: readonly string[] = ["rows", "cols", "holes"];

/**
 * The operations the drawing plays by a tap whose moves have no handle yet: until each has, the
 * handles' tests leave out every vector whose scene allows one. The list is empty once every
 * operation played has its handle.
 */
export const UNHANDLED: readonly string[] = [];

/** Whether a scene is seen flat, and so lies on the flat panel. */
export const isFlat = (scene: unknown): boolean => members(scene).view === "flat";

/** Whether marks of nodes or sides hold a sign, which the drawing does not draw yet. */
const signed = (marks: unknown): boolean =>
  Object.values(members(marks)).some((mark) => members(mark).sign !== undefined);

/** Whether a strip holds a frame, whose bracket and count the flat panel does not lay yet. */
const framed = (strip: unknown): boolean => {
  const arrows = members(strip).arrows;
  return Array.isArray(arrows) && arrows.some((item) => isObject(item));
};

/**
 * Whether the drawing draws every operation the vector's scene allows, every member of its sheet,
 * every mark of a node or a side, and every member of the scene: on the flat panel where the scene
 * is seen flat, else on the table.
 */
export const isDrawn = (vector: { readonly scene: unknown }): boolean => {
  const scene = members(vector.scene);
  const sheet = members(scene.sheet);
  const allowed = members(scene.operations);
  const operations = Object.keys(allowed);
  const named = Object.keys(sheet);
  if (
    operations.some((name) => UNDRAWN.includes(name)) ||
    named.some((name) => UNDRAWN_MEMBERS.includes(name)) ||
    Object.keys(scene).some((name) => UNDRAWN_SCENE.includes(name))
  ) {
    return false;
  }
  if (isFlat(scene)) {
    return (
      operations.every((name) => FLAT_ALONE.operations.includes(name)) &&
      named.every((name) => FLAT_ALONE.members.includes(name) || BOTH.includes(name)) &&
      !framed(allowed.strip)
    );
  }
  return (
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
 * first stands in, or that the scene is seen flat; each operation, and a piece chosen by a tap before its move, where the scene has more than one piece
 * or a piece beside paint, the path's end a piece; the goal; and the things of each move the vector plays to a state. A
 * vector the kind does not take, with no start, or that the drawing does not draw yet, draws nothing.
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
  if (isFlat(scene)) found.add("view flat");
  else found.add(`first ${firstPosition(Number(sheet.rows), Number(sheet.cols), PLAYED_AT)}`);
  const operations = Object.keys(members(scene.operations));
  for (const name of operations) found.add(`operation ${name}`);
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
  return found;
}
