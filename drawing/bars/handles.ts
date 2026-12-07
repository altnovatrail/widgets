// The handles of bars beside the shell's, all of the class solve: the taps of the panel — things of
// a kind put into a group, plain heads of a fence grown, an option chosen — as the learner makes
// them, any count as a fork's option makes it; and the solver's showings, the count in steps and
// the answer, both read off the scene with no search. The kind has no handle of the class show of
// its own: the shell's highlight shows a part.

import file from "../../kinds/bars/bars.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/bars/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, stepsShown } from "./showings.js";

/** A handle of bars, which acts with a panel that lays the solver's showings. */
export type BarsHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of bars' handles lists it. */
export const spec = specIn("bars", file);

/** The handles of bars beside the shell's, in the order of their file. */
export const barsHandles: readonly BarsHandle[] = [
  // Their schemas hold each argument to its type: a group, a thing and an option by the kind's
  // patterns of their IDs, a count a whole number within the kind's limits.
  moveHandle(
    spec("add"),
    (args): Move => ({
      add: { to: args.to as string, thing: args.thing as string, count: args.count as number },
    }),
  ),
  moveHandle(
    spec("grow"),
    (args): Move => ({
      grow: { in: args.in as string, count: args.count as number },
    }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.option as string })),
  sceneHandle(spec("show_steps"), (scene: Scene) => stepsShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State) =>
    answerShown(scene, state),
  ),
];
