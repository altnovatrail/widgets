// The handles of logic beside the shell's, all of the class solve: the taps of the panel — an item
// of the row of options chosen, a member of the box put in a slot — as the learner makes them; the pairs
// or the case of the tellers supposed, which a lesson's fork plays by its option and no tap makes; and the solver's showings
// read off the scene's goal: a step of the derivation and the answer. The kind has no handle of
// the class show of its own: the shell's highlight shows a part. An item of the row of options that a
// lesson's step hides is refused as `bad-arguments`, as the panel lays no tap on it.
import type { Move, Scene, State, Supposed } from "../../kinds/logic/kind.js";
import file from "../../kinds/logic/logic.handles.json" with { type: "json" };
import { boxPart } from "../../kinds/logic/scene.js";
import type { Arguments, Handle } from "../../shell/widget.js";
import { moveHandle, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showings, stepShown } from "./told.js";

/** A handle of logic, which acts with a panel that lays the solver's showings. */
export type LogicHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of logic's handles lists it. */
export const spec = specIn("logic", file);

/**
 * A move of the panel's taps on an item among the options as its handle plays it, refused as
 * `bad-arguments` where the item is one the lesson's step hides, which is none of the widget's
 * parts while it stands. Before the panel lays its parts the rules alone judge the call.
 */
const itemHandle = (name: string, made: (args: Arguments, item: string) => Move): LogicHandle => ({
  ...spec(name),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const item = args.thing as string;
    const hidden =
      hand.parts.length > 0 && hand.scene.box.includes(item) && !hand.parts.includes(boxPart(item));
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(made(args, item));
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of logic beside the shell's, in the order of their file. */
export const logicHandles: readonly LogicHandle[] = [
  // Their schemas hold each argument to its type: an item, a slot's member, the pairs or a case, a
  // number. A supposition of both, or of neither, is the rules' to refuse.
  itemHandle("choose", (_args, item) => ({ choose: item })),
  itemHandle("fill", (args, item) => ({ fill: { at: args.at as string, thing: item } })),
  moveHandle(spec("suppose"), (args) => ({ suppose: args as Supposed })),
  sceneHandle(spec("show_step"), (scene: Scene, args) => stepShown(scene, args.n as number)),
  sceneHandle(spec("show_answer"), answerShown),
];
