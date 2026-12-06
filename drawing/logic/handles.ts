// The handles of logic beside the shell's, all of the class solve: the taps of the panel — an item
// of Pip's box chosen, a member of the box put in a slot — as the learner makes them; the pairs
// supposed, which a lesson's fork plays by its option and no tap makes; and the solver's showings
// read off the scene's goal: a step of the derivation and the answer. The kind has no handle of
// the class show of its own: the shell's highlight shows a part.
import type { Move, Scene, State } from "../../kinds/logic/kind.js";
import file from "../../kinds/logic/logic.handles.json" with { type: "json" };
import type { Pairs } from "../../kinds/logic/suppose.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showings, stepShown } from "./told.js";

/** A handle of logic, which acts with a panel that lays the solver's showings. */
export type LogicHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of logic's handles lists it. */
export const spec = specIn("logic", file);

/** The handles of logic beside the shell's, in the order of their file. */
export const logicHandles: readonly LogicHandle[] = [
  // Their schemas hold each argument to its type: an item, a slot's member, the pairs, a number.
  moveHandle(spec("choose"), (args) => ({ choose: args.thing as string })),
  moveHandle(spec("fill"), (args) => ({
    fill: { at: args.at as string, thing: args.thing as string },
  })),
  moveHandle(spec("suppose"), (args) => ({ suppose: { pairs: args.pairs as Pairs } })),
  sceneHandle(spec("show_step"), (scene: Scene, args) => stepShown(scene, args.n as number)),
  sceneHandle(spec("show_answer"), answerShown),
];
