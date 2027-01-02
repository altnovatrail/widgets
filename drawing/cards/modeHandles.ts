// The handles of the modes of cards with a root member of their own, all of the class solve: what a
// tap writes, lays or picks, and what a fork's option supposes, by the kind's rules; the card that
// goes chosen; and the answer shown on the panel. A call that lays where the lesson's step hides
// everything it would show — the heaps, the list — is refused as `bad-arguments`; a move of another
// mode the rules refuse.

import { heapPart } from "../../kinds/cards/heapsParts.js";
import { type Keep, LIST_PART } from "../../kinds/cards/modeForms.js";
import type {
  AnyMove,
  AnyScene,
  AnyState,
  ModeMove,
  ModeName,
  ModeScene,
} from "../../kinds/cards/modes.js";
import type { Answer, Arguments, Handle, HandleSpec } from "../../shell/widget.js";
import type { SceneShowings } from "../handles.js";
import { heapsPanel } from "./heaps.js";
import type { ModePanel, ModeShowing } from "./modePanel.js";
import { placesPanel } from "./places.js";
import { setPanel } from "./set.js";
import type { Showings } from "./showing.js";

/** A panel that shows the answer of a scene of any mode. */
export type Answering = Showings & SceneShowings<ModeShowing>;

/** A handle of cards on a scene of any mode. */
export type AnyHandle = Handle<AnyScene, AnyState, AnyMove, Answering>;

// The table holds every mode's panel by one type: each is given its own mode's scene alone.
const panels = {
  heaps: heapsPanel,
  set: setPanel,
  places: placesPanel,
} as unknown as Readonly<Record<ModeName, ModePanel<AnyScene, AnyState>>>;

/**
 * Plays the move a call's arguments make, which its schema holds to their form, but where the step
 * hides the part it needs: a part of the scene's that the panel laid none of.
 */
const modeHandle = (
  spec: HandleSpec,
  made: (args: Arguments) => ModeMove,
  needs?: { readonly part: string; readonly plays: (scene: ModeScene) => boolean },
): AnyHandle => ({
  ...spec,
  run(args, hand): Answer {
    const { scene, parts } = hand;
    const hidden = needs !== undefined && parts.length > 0 && !parts.includes(needs.part);
    if (hidden && "mode" in scene && needs.plays(scene)) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = hand.play(made(args));
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of the modes' own moves, in the order of the kind's file. */
export const modeHandles = (spec: (name: string) => HandleSpec): readonly AnyHandle[] => [
  modeHandle(spec("write"), (args) => ({ write: args.card as number })),
  modeHandle(
    spec("put"),
    (args) => ({ put: { card: args.card as number, to: args.heap as number } }),
    { part: heapPart(1), plays: (scene) => scene.mode === "heaps" && scene.puts },
  ),
  modeHandle(spec("aside"), (args) => ({ aside: args.card as number }), {
    part: heapPart(1),
    plays: (scene) => scene.mode === "heaps" && scene.asides,
  }),
  modeHandle(spec("pick"), (args) => ({ pick: args.digit as number })),
  modeHandle(spec("orders"), (args) => ({ orders: args.digits as readonly number[] })),
  modeHandle(spec("without"), (args) => ({ without: args.digit as number }), {
    part: LIST_PART,
    plays: (scene) => scene.mode === "set" && scene.withouts,
  }),
  modeHandle(spec("lay"), (args) => ({
    lay: { digit: args.digit as number, at: args.at as string },
  })),
  modeHandle(spec("back"), (args) => ({ back: args.at as string })),
  modeHandle(spec("guess"), (args) => ({ guess: args.digits as readonly number[] })),
  modeHandle(spec("keep"), (args) => ({ keep: args.what as Keep }), {
    part: LIST_PART,
    plays: (scene) => scene.mode !== "heaps" && scene.keeps,
  }),
];

/** Chooses the card that goes on a scene of heaps, by its part. */
export const chooseCard: AnyHandle["run"] = (args, hand) => {
  const taken = hand.play({ choose: args.part as string });
  return taken.ok ? { ok: true } : taken;
};

/** Shows the answer of a mode's goal: refused with no goal, and where nothing that shows it is laid. */
export const modeAnswer: AnyHandle["run"] = (_args, hand) => {
  const scene = hand.scene as ModeScene;
  if (scene.goal === null) return { ok: false, reason: "no-goal" };
  const at = panels[scene.mode].answered(scene);
  if (at === null || (hand.parts.length > 0 && !hand.parts.includes(at))) {
    return { ok: false, reason: "no-answer" };
  }
  hand.drawing.shows({ answered: true }, hand.version);
  return { ok: true };
};
