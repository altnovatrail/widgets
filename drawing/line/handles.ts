// The handles of line beside the shell's: a move of each operation, as the learner makes it, and
// the solver's showings at the state now — the best path, each move's outcome, the distance and the
// graph's layers —, all of the class solve; and the count of the posts or the gaps, of the class
// show, from the module of show handles. A new operation of the registry comes with its handle here
// and in the file of handles.
import type { Json } from "../../cores/kind.js";
import type { Move } from "../../kinds/line/kind.js";
import { moveHandle, solverHandle } from "../handles.js";
import type { Shown } from "../solver.js";
import { type LineHandle, showCount, spec } from "./show.js";

const move = (name: string, made: (args: { readonly [name: string]: Json }) => Move): LineHandle =>
  moveHandle(spec(name), made);
const showing = (name: string, shown: Shown): LineHandle => solverHandle(spec(name), shown);

/** The handles of line beside the shell's, in the order of their file. */
export const lineHandles: readonly LineHandle[] = [
  move("post", (args) => ({ post: args })),
  move("cut", (args) => ({ cut: args })),
  move("jump", (args) => ({ jump: args.direction as Json })),
  showing("show_best_path", "best_path"),
  showing("show_outcomes", "outcomes"),
  showing("show_distance", "distance"),
  showing("show_graph", "graph"),
  showCount,
];
