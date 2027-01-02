// The handles of cells beside the shell's: a move of each operation, as the learner makes it or a
// lesson's fork plays it, and the tap on a task's option; the solver's showings at the state now —
// the best path, each move's outcome, the distance and the graph's layers —; and the way and the
// answer of a goal read off the scene with no search, on a sheet seen flat, the way of an option's
// strip tried among them, and of a scene of pieces the pieces of the answer and a piece laid faded
// over the hole, the parts of the sheet tinted apart, as it is cut or as an option would cut it,
// and the card as the goal turns or mirrors it, laid faded beside it; and of a square to fill the
// lines of the "?", what each bare cell may take and the filling; all of the class solve. And
// the switches of the drawing and the eye's turn, of the class show, from the module of show
// handles. A new operation of the registry comes with its handle here and in the file of handles,
// once the drawing plays it: until then it stands in `UNDRAWN` of sample.ts, or, where the flat
// panel plays it by a tap before its handle is written, in `UNHANDLED` there. A move that names a
// thing of the row of options, an option or a piece that a lesson's step hides is refused as
// `bad-arguments`, as the panel lays no tap on it.
import type { Json } from "../../cores/kind.js";
import { aloneNames } from "../../kinds/cells/alone.js";
import { CARD } from "../../kinds/cells/card.js";
import { FACTORS } from "../../kinds/cells/factors.js";
import type { Move, Scene } from "../../kinds/cells/kind.js";
import { LINES } from "../../kinds/cells/lines.js";
import { OPTION, optionPart } from "../../kinds/cells/options.js";
import { boxPart, hiddenParts, shapePart, shapesOf, UNTOLD_PART } from "../../kinds/cells/parts.js";
import { UNTOLD } from "../../kinds/cells/pile.js";
import {
  formKey,
  normal,
  type PolyominoOptions,
  type Square,
  setFigureOn,
} from "../../kinds/cells/polyomino.js";
import { figurePart } from "../../kinds/cells/set.js";
import { cellAt } from "../../kinds/cells/sheet.js";
import { WALK_OPTION } from "../../kinds/cells/walk.js";
import type { Arguments } from "../../shell/widget.js";
import { moveHandle, sceneHandle, solverHandle } from "../handles.js";
import { resultShown } from "./flatCard.js";
import { pieceShown } from "./flatCover.js";
import { partsShown } from "./flatCuts.js";
import { type Placed, placeShown } from "./flatShowing.js";
import { asksSquare, type SquareShowing, squareTold } from "./flatSquareShown.js";
import { type CellsHandle, showNames, spec, turnCamera } from "./show.js";
import type { Shown } from "./showing.js";

const move = (name: string, made: (args: Arguments) => Move): CellsHandle =>
  moveHandle(spec(name), made);

/**
 * A move as its handle plays it, refused as `bad-arguments` where a part `named` reads off its
 * arguments is one the scene can hide and the flat panel laid none of while the lesson's step
 * stands. The table hides nothing and lays none of these parts, and before the panel lays its
 * parts the rules alone judge the call.
 */
const shownOnly = (
  name: string,
  made: (args: Arguments) => Move,
  named: (args: Arguments, scene: Scene) => readonly (string | undefined)[],
): CellsHandle => ({
  ...spec(name),
  run(args, hand) {
    const hidden =
      hand.scene.view === "flat" &&
      hand.parts.length > 0 &&
      named(args, hand.scene).some(
        (part) =>
          part !== undefined &&
          !hand.parts.includes(part) &&
          hiddenParts(hand.scene, [part]).ids.has(part),
      );
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(made(args));
    return taken.ok ? { ok: true } : taken;
  },
});

/**
 * The piece that cells laid name, by its part: the figure of the set that lies there, or, on a
 * polyomino with no set, the shape whose form they make; none where no piece of it lies there.
 */
function figureOn(args: Arguments, scene: Scene): string | undefined {
  const options = scene.operations.find(({ op }) => op.name === "polyomino")?.options as
    | PolyominoOptions
    | undefined;
  const names = Array.isArray(args.cells) ? args.cells : [];
  const cells = names.flatMap((name) => {
    const at = typeof name === "string" ? cellAt(scene.sheet, name) : undefined;
    return at === undefined ? [] : [at];
  });
  if (options === undefined || cells.length !== names.length) return undefined;
  if (options.set === undefined) {
    const { cols } = scene.sheet;
    const key = formKey(
      normal(cells.map((cell): Square => [Math.floor(cell / cols), cell % cols])),
    );
    const at = shapesOf(options.forms, options.shapes).findIndex((ways) =>
      ways.some((form) => formKey(normal(form)) === key),
    );
    return at < 0 ? undefined : shapePart(at + 1);
  }
  const id = setFigureOn(scene.sheet, options, cells);
  return id === undefined ? undefined : figurePart(id);
}

/** The pieces a lay over names, the one laid and the one under it, each as a set's figure or an option. */
const piecesNamed = (args: Arguments): readonly string[] =>
  [args.piece, args.on].flatMap((id) =>
    typeof id === "string" ? [figurePart(id), optionPart(id)] : [],
  );
const showing = (name: string, shown: Shown): CellsHandle => solverHandle(spec(name), shown);
// A showing of the scene's goal, which reaches no solver: the goal's own reading holds it. The way
// takes the option whose strip to try, on a task's options.
const placed = (name: string, shown: Placed): CellsHandle =>
  sceneHandle(spec(name), (scene, args, state) => {
    // The answer of a square to fill is its filling, read off the goal's derivation and the state.
    if (shown === "answer" && asksSquare(scene)) return squareTold(scene, state, "answer");
    // The answer of a scene of pieces is its pieces, which no cell holds, where its key names one.
    const pieces = shown === "answer" ? pieceShown(scene, "answer") : "no-position";
    return typeof pieces === "string" ? placeShown(scene, shown, args.option) : pieces;
  });
// A showing of a square to fill, at the state now.
const square = (name: string, shown: SquareShowing): CellsHandle =>
  sceneHandle(spec(name), (scene, _args, state) => squareTold(scene, state, shown));

// A move of an operation whose move is its arguments as they are.
const as = (operation: string) => (args: Arguments) => ({ [operation]: args }) as Move;

/** The handles of cells beside the shell's, in the order of their file. */
export const cellsHandles: readonly CellsHandle[] = [
  move("fold", as("fold")),
  move("paint", as("paint")),
  move("step", as("step")),
  move("knight", as("knight")),
  move("bishop", as("bishop")),
  move("counter", as("counter")),
  move("sieve", as("sieve")),
  move("path", as("path")),
  move("cut", as("cut")),
  move("choose", as("choose")),
  move("overlay", as("overlay")),
  shownOnly("pile", as("pile"), (args) => [args.leaf === UNTOLD ? UNTOLD_PART : undefined]),
  shownOnly("fill", as("fill"), (args) => [boxPart(String(args.thing))]),
  move("candidates", as("candidates")),
  move("count_from", as("count_from")),
  shownOnly("lay_on", as("lay_on"), piecesNamed),
  shownOnly(WALK_OPTION, as(WALK_OPTION), (args) => [optionPart(String(args.option))]),
  move(FACTORS, as(FACTORS)),
  move(LINES, as(LINES)),
  ...aloneNames.map((name) => move(name, as(name))),
  move("rectangle", as("rectangle")),
  shownOnly(
    "polyomino_lay",
    (args) => ({ polyomino: { lay: args as { readonly [name: string]: Json } } }),
    (args, scene) => [figureOn(args, scene)],
  ),
  move("polyomino_lift", (args) => ({
    polyomino: { lift: args as { readonly [name: string]: Json } },
  })),
  move("paper_fold", (args) => ({ paper: { fold: args as { readonly [name: string]: Json } } })),
  move("paper_punch", (args) => ({ paper: { punch: args as { readonly [name: string]: Json } } })),
  move("paper_unfold", (args) => ({
    paper: { unfold: args as { readonly [name: string]: Json } },
  })),
  move("paper_suppose", (args) => ({
    paper: { suppose: args as { readonly [name: string]: Json } },
  })),
  // The strip's two moves, an arrow put and the next arrow done, are a handle each.
  shownOnly(
    "strip_fill",
    (args) => ({ strip: { fill: args as { readonly [name: string]: Json } } }),
    (args) => [boxPart(String(args.arrow))],
  ),
  move("strip", () => ({ strip: {} })),
  // The card's two moves, a turn of quarters and a mirror at an edge, are a handle each, by the
  // names the lesson gives them.
  move("turn", (args) => ({ [CARD]: { turn: "clockwise", ...args } as Json })),
  move("mirror", (args) => ({ [CARD]: { mirror: args.edge as Json } })),
  // The tap on a task's option is the kind's own move, the option's ID under its member.
  shownOnly(
    "option",
    (args) => ({ [OPTION]: args.id as Json }),
    (args) => [optionPart(String(args.id))],
  ),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  placed("show_way", "way"),
  placed("show_answer", "answer"),
  sceneHandle(spec("show_cover"), (scene, args) => pieceShown(scene, "cover", args.piece)),
  sceneHandle(spec("show_parts"), (scene, args, state) => partsShown(scene, state, args.option)),
  sceneHandle(spec("show_result"), (scene) => resultShown(scene)),
  square("show_lines", "lines"),
  square("show_candidates", "candidates"),
  showNames,
  turnCamera,
];
