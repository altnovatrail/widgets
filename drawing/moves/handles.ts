// The handles of moves beside the shell's, all of the class solve: the taps of the panel — a jug
// filled, emptied or poured into another, a way laid whole, minutes run, any count as a fork's
// option runs them, a number of a riddle's row chosen, riders taken over a river, things turned
// over, seconds of a train run, two numbers of a board wiped, two beads changed, a gap's rest written,
// the place two meet moved, a river seen from the bank or the water — as the learner makes them; and the
// showings, the next move, the answer, what a minute does to the gap and the whole way of a train,
// read off the scene or off the solver. The kind has no handle of the class show of its own: the
// shell's highlight shows a part.
import type { Wiped } from "../../kinds/moves/board.js";
import type { Aboard } from "../../kinds/moves/boat.js";
import type { Changed } from "../../kinds/moves/countersScene.js";
import type { Move, State } from "../../kinds/moves/kind.js";
import file from "../../kinds/moves/moves.handles.json" with { type: "json" };
import type { Scene } from "../../kinds/moves/scene.js";
import type { ViewFrom } from "../../kinds/moves/stream.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, minuteShown, nextShown, type Showing, wayShown } from "./showings.js";

/** A handle of moves, which acts with a panel that lays the solver's showings. */
export type MovesHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of moves' handles lists it. */
export const spec = specIn("moves", file);

/** The handles of moves beside the shell's, in the order of their file. */
export const movesHandles: readonly MovesHandle[] = [
  // Their schemas hold each argument to its type: an ID by the kind's pattern, a count of minutes
  // within the kind's limits.
  moveHandle(spec("fill"), (args): Move => ({ fill: args.jug as string })),
  moveHandle(spec("empty"), (args): Move => ({ empty: args.jug as string })),
  moveHandle(
    spec("pour"),
    (args): Move => ({ pour: { from: args.from as string, to: args.to as string } }),
  ),
  moveHandle(spec("lay"), (args): Move => ({ lay: args.way as string })),
  moveHandle(
    spec("minute"),
    (args): Move => ({ minute: typeof args.minutes === "number" ? args.minutes : 1 }),
  ),
  moveHandle(spec("choose"), (args): Move => ({ choose: args.number as number })),
  moveHandle(spec("cross"), (args): Move => ({ cross: args.riders as Aboard })),
  moveHandle(
    spec("turn"),
    (args): Move => ({ turn: { up: args.up as number, down: args.down as number } }),
  ),
  moveHandle(
    spec("second"),
    (args): Move => ({ second: typeof args.seconds === "number" ? args.seconds : 1 }),
  ),
  moveHandle(spec("wipe"), (args): Move => ({ wipe: args.numbers as unknown as Wiped })),
  moveHandle(spec("change"), (args): Move => ({ change: args.colors as unknown as Changed })),
  moveHandle(
    spec("rest"),
    (args): Move => ({ rest: { gap: args.gap as number, is: args.is as number } }),
  ),
  moveHandle(spec("meet"), (args): Move => ({ meet: args.minutes as number })),
  moveHandle(spec("view"), (args): Move => ({ view: args.from as ViewFrom })),
  sceneHandle(spec("show_next"), (scene: Scene, _args, state: State, solver, trail) =>
    nextShown({ scene, state, trail }, solver),
  ),
  sceneHandle(spec("show_answer"), (scene: Scene, _args, state: State, solver, trail) =>
    answerShown({ scene, state, trail }, solver),
  ),
  sceneHandle(spec("show_minute"), (scene: Scene, _args, state: State) =>
    minuteShown(scene, state),
  ),
  sceneHandle(spec("show_way"), (scene: Scene) => wayShown(scene)),
];
