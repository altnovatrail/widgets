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
// panel plays it by a tap before its handle is written, in `UNHANDLED` there.
import type { Json } from "../../cores/kind.js";
import { CARD } from "../../kinds/cells/card.js";
import type { Move } from "../../kinds/cells/kind.js";
import { OPTION } from "../../kinds/cells/options.js";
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
  move("fill", as("fill")),
  move("candidates", as("candidates")),
  move("count_from", as("count_from")),
  move("lay_on", as("lay_on")),
  move("rectangle", as("rectangle")),
  move("polyomino_lay", (args) => ({
    polyomino: { lay: args as { readonly [name: string]: Json } },
  })),
  move("polyomino_lift", (args) => ({
    polyomino: { lift: args as { readonly [name: string]: Json } },
  })),
  move("paper_fold", (args) => ({ paper: { fold: args as { readonly [name: string]: Json } } })),
  move("paper_punch", (args) => ({ paper: { punch: args as { readonly [name: string]: Json } } })),
  // The strip's two moves, an arrow put and the next arrow done, are a handle each.
  move("strip_fill", (args) => ({ strip: { fill: args as { readonly [name: string]: Json } } })),
  move("strip", () => ({ strip: {} })),
  // The card's two moves, a turn of quarters and a mirror at an edge, are a handle each, by the
  // names the lesson gives them.
  move("turn", (args) => ({ [CARD]: { turn: "clockwise", ...args } as Json })),
  move("mirror", (args) => ({ [CARD]: { mirror: args.edge as Json } })),
  // The tap on a task's option is the kind's own move, the option's ID under its member.
  move("option", (args) => ({ [OPTION]: args.id as Json })),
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
