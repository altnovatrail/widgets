// The handles of logic beside the shell's, all of the class solve: the taps of the panel — an item
// of the row of options chosen, a member of the box put in a slot — as the learner makes them; the pairs
// or the case of the tellers supposed, which a lesson's fork plays by its option and no tap makes; the learner's own supposition, made at a place or taken back as by its button; the moves of a picture of its own, one handle for each, its arguments the move; and the solver's showings
// read off the scene's goal: a step of the derivation and the answer. The kind has no handle of
// the class show of its own: the shell's highlight shows a part. An item of the row of options that a
// lesson's step hides is refused as `bad-arguments`, as the panel lays no tap on it, and
// so is the learner's own supposition where the step hides its button, which alone takes it back, and a
// move of a picture by a button the step hides.
import type { Json } from "../../cores/kind.js";
import type { Move, Scene, State, Supposed } from "../../kinds/logic/kind.js";
import file from "../../kinds/logic/logic.handles.json" with { type: "json" };
import { ASSUME_PART } from "../../kinds/logic/parts.js";
import { laidMove, type PictureName, pictureNames } from "../../kinds/logic/pictures.js";
import { boxPart } from "../../kinds/logic/scene.js";
import type { Arguments, Handle } from "../../shell/widget.js";
import { moveHandle, sceneHandle, specIn } from "../handles.js";
import { aloneButtons, aloneMoveParts } from "./alone.js";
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

/** A move of the button of the learner's own supposition, refused where the lesson's step hides it. */
const buttonHandle = (name: "assume" | "drop", made: (args: Arguments) => Move): LogicHandle => {
  const plays: LogicHandle = moveHandle(spec(name), made);
  return {
    ...plays,
    run(args, hand) {
      const hidden =
        hand.parts.length > 0 && hand.scene.assume !== null && !hand.parts.includes(ASSUME_PART);
      return hidden ? { ok: false, reason: "bad-arguments" } : plays.run(args, hand);
    },
  };
};

/** A move on a picture of its own, its arguments the move, refused where the step hides its button. */
const pictureHandle = (name: PictureName): LogicHandle => ({
  ...spec(name),
  run(args, { scene, parts, play }) {
    const move = laidMove(name, args as Json);
    const buttons = aloneButtons(scene);
    const needs = aloneMoveParts(move).filter((id) => buttons.includes(id));
    if (parts.length > 0 && needs.some((id) => !parts.includes(id))) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = play(move);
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
  buttonHandle("assume", (args) => ({ assume: { at: args.at as string } })),
  buttonHandle("drop", () => ({ drop: {} })),
  ...pictureNames.map(pictureHandle),
  sceneHandle(spec("show_step"), (scene: Scene, args) => stepShown(scene, args.n as number)),
  sceneHandle(spec("show_answer"), answerShown),
];
