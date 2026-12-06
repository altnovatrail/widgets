// The handles of cells beside the shell's: a move of each operation, as the learner makes it, and
// the solver's showings at the state now — the best path, each move's outcome, the distance and the
// graph's layers —, all of the class solve; and the switches of the drawing and the eye's turn, of
// the class show, from the module of show handles. A new operation of the registry comes with its handle here and
// in the file of handles, once the drawing plays it: until then it stands in `UNDRAWN` of sample.ts,
// or, where the flat panel plays it by a tap before its handle is written, in `UNHANDLED` there.
import type { Json } from "../../cores/kind.js";
import type { Move } from "../../kinds/cells/kind.js";
import type { Arguments } from "../../shell/widget.js";
import { moveHandle, solverHandle } from "../handles.js";
import { type CellsHandle, showNames, spec, turnCamera } from "./show.js";
import type { Shown } from "./showing.js";

const move = (name: string, made: (args: Arguments) => Move): CellsHandle =>
  moveHandle(spec(name), made);
const showing = (name: string, shown: Shown): CellsHandle => solverHandle(spec(name), shown);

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
  move("rectangle", as("rectangle")),
  move("polyomino_lay", (args) => ({
    polyomino: { lay: args as { readonly [name: string]: Json } },
  })),
  move("polyomino_lift", (args) => ({
    polyomino: { lift: args as { readonly [name: string]: Json } },
  })),
  move("paper_fold", (args) => ({ paper: { fold: args as { readonly [name: string]: Json } } })),
  move("paper_punch", (args) => ({ paper: { punch: args as { readonly [name: string]: Json } } })),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  showNames,
  turnCamera,
];
