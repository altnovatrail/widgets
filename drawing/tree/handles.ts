// The handles of tree beside the shell's, all of the class solve: the taps of the panel — a node
// grown, an option chosen — as the learner makes them; every node of one group grown in an order,
// which a lesson's fork plays by its option and no tap makes; and the solver's showings, the ways
// and the answer, read off the scene with no search. The kind has no handle of the class show of
// its own: the shell's highlight shows a part.

import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import type { Order } from "../../kinds/tree/scene.js";
import file from "../../kinds/tree/tree.handles.json" with { type: "json" };
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, waysShown } from "./showings.js";

/** A handle of tree, which acts with a panel that lays the solver's showings. */
export type TreeHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of tree's handles lists it. */
export const spec = specIn("tree", file);

/** The handles of tree beside the shell's, in the order of their file. */
export const treeHandles: readonly TreeHandle[] = [
  // Their schemas hold each argument to its type: a node and an option by the kind's patterns of
  // their IDs, an order by its names.
  moveHandle(spec("grow"), (args): Move => ({ grow: args.node as string })),
  moveHandle(
    spec("grow_all"),
    (args): Move => ({
      "grow-all": typeof args.order === "string" ? { order: args.order as Order } : {},
    }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.option as string })),
  sceneHandle(spec("show_ways"), (scene: Scene, _args, state: State) => waysShown(scene, state)),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State) =>
    answerShown(scene, state),
  ),
];
