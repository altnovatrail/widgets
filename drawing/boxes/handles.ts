// The handles of boxes beside the shell's, all of the class solve: the taps of the panel — a ball of
// a colour taken out to its box, balls drawn without looking, any count as a fork's option draws
// them, an option chosen — as the learner makes them; and the solver's showings, the worst luck
// from the table as it stands and the answer, read off the bag's line, which the bag's game gives.
// The kind has no handle of the class show of its own: the shell's highlight shows a part.

import file from "../../kinds/boxes/boxes.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/boxes/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, unluckyShown } from "./showings.js";

/** A handle of boxes, which acts with a panel that lays the solver's showings. */
export type BoxesHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of boxes' handles lists it. */
export const spec = specIn("boxes", file);

/** The handles of boxes beside the shell's, in the order of their file. */
export const boxesHandles: readonly BoxesHandle[] = [
  // Their schemas hold each argument to its type: a colour by the kind's colours, a count of balls
  // within the kind's limits, an option by the kind's pattern of its IDs.
  moveHandle(spec("out"), (args): Move => ({ out: args.color as string })),
  moveHandle(
    spec("draw"),
    (args): Move => ({ draw: typeof args.count === "number" ? args.count : 1 }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.option as string })),
  sceneHandle(spec("show_unlucky"), (scene: Scene, _args, state: State) =>
    unluckyShown(scene, state),
  ),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State) =>
    answerShown(scene, state),
  ),
];
