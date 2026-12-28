// The handles of boxes beside the shell's, all of the class solve: the taps of the panel — a ball of
// a colour taken out to its box, balls drawn without looking, any count as a fork's option draws
// them, rounds and things laid one more, things put into a heap or taken out of it, an option
// chosen — as the learner makes them; the number a fork's option supposes; and the solver's
// showings, the worst luck from the table as it stands and the answer, each read off its mode.
// The kind has no handle of the class show of its own: the shell's highlight shows a part.

import file from "../../kinds/boxes/boxes.handles.json" with { type: "json" };
import type { AnyMove, AnyScene, AnyState } from "../../kinds/boxes/modes.js";
import { ballName, type Color, type Hand, optionPart } from "../../kinds/boxes/scene.js";
import type { Arguments, Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerAt, unluckyAt } from "./modes.js";
import type { Showing } from "./showings.js";

/** A handle of boxes, which acts with a panel that lays the solver's showings. */
export type BoxesHandle = Handle<AnyScene, AnyState, AnyMove, SceneShowings<Showing>>;

/** The handle of a name, as the file of boxes' handles lists it. */
export const spec = specIn("boxes", file);

/**
 * Chooses an option as the learner's tap does; refused as `bad-arguments` on an option the lesson's
 * step hides, which is none of the widget's parts while it stands. Before the panel lays its parts
 * the rules alone judge the call.
 */
const choose: BoxesHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const option = args.option as string;
    const hidden =
      hand.parts.length > 0 &&
      !hand.parts.includes(optionPart(option)) &&
      (hand.scene.options ?? []).some((o) => o.id === option);
    if (hidden) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: option });
    return taken.ok ? { ok: true } : taken;
  },
};

/** A count an argument gives, one where it is left out. */
const countIn = (args: Arguments): number => (typeof args.count === "number" ? args.count : 1);

/** Things put into a heap or taken out of it, the box and one or five of them. */
const shifted = (args: Arguments) => ({ box: args.box as number, count: countIn(args) });

/** The handles of boxes beside the shell's, in the order of their file. */
export const boxesHandles: readonly BoxesHandle[] = [
  // Their schemas hold each argument to its type: a colour by the kind's colours, a count of balls
  // within the kind's limits, an option by the kind's pattern of its IDs.
  moveHandle(spec("out"), ({ color, hand }): AnyMove => {
    const ball = { color: color as Color };
    return { out: ballName(hand === undefined ? ball : { ...ball, hand: hand as Hand }) };
  }),
  moveHandle(spec("draw"), (args): AnyMove => ({ draw: countIn(args) })),
  moveHandle(spec("round"), (args): AnyMove => ({ round: countIn(args) })),
  moveHandle(spec("put"), (args): AnyMove => ({ put: countIn(args) })),
  moveHandle(spec("give"), (args): AnyMove => ({ give: shifted(args) })),
  moveHandle(spec("take"), (args): AnyMove => ({ take: shifted(args) })),
  // Its schema takes one of the two, or neither, which the rules refuse.
  moveHandle(spec("suppose"), (args): AnyMove => ({ suppose: args as { fullest: number } })),
  choose,
  sceneHandle(spec("show_unlucky"), (scene: AnyScene, _args, state: AnyState) =>
    unluckyAt(scene, state),
  ),
  sceneHandle(spec("show_answer"), (scene: AnyScene, _args, state: AnyState) =>
    answerAt(scene, state),
  ),
];
