// The handles of cycle beside the shell's, all of the class solve: the taps of a dial's panel — a
// clock that turns hopped by whole hours, a clock chosen among those of the scene — as the learner
// makes them, a hop of any count but 0 as a fork's option makes it; and the solver's showings, the
// way the goal counts its hours and the answer, both read off the scene with no search. The kind has
// no handle of the class show of its own: the shell's highlight shows a part. A wheel's and a
// page's moves have no handle here yet, `UNHANDLED` of sample.ts.

import file from "../../kinds/cycle/cycle.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cycle/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, wayShown } from "./shown.js";

/** A handle of cycle, which acts with a panel that lays the solver's showings. */
export type CycleHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of cycle's handles lists it. */
export const spec = specIn("cycle", file);

/** The handles of cycle beside the shell's, in the order of their file. */
export const cycleHandles: readonly CycleHandle[] = [
  // Their schemas hold each argument to its type: a clock by its ID, the hours a whole number.
  moveHandle(spec("hop"), (args) => ({
    hop: { clock: args.clock as string, by: args.by as number },
  })),
  moveHandle(spec("choose"), (args) => ({ choose: args.clock as string })),
  sceneHandle(spec("show_best_path"), (scene: Scene) => wayShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
];
