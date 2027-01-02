// The handles of cards beside the shell's, all of the class solve: a tap that chooses a card or an
// option, as the learner makes it; a tap on an option that lays the count it names; a tile laid in
// a gap, turned there or tried, a number of the box of the circles written in a part, how many
// are outside a circle written beside it, as the learner's taps make them; the parts of the circles
// supposed, as a lesson's fork does; and the answer the solver reads off the scene, shown on the
// panel. The kind has no handle of the class show of its own: the shell's highlight shows a part. The
// moves of the modes with a root member of their own are modeHandles.ts's; choose and show_answer are
// both's, by the scene, and every other one of these is refused on a scene of a mode.
import file from "../../kinds/cards/cards.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import type { AnyScene } from "../../kinds/cards/modes.js";
import { type CircleId, numberId, type Way } from "../../kinds/cards/scene.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, specIn } from "../handles.js";
import { type AnyHandle, chooseCard, modeAnswer, modeHandles } from "./modeHandles.js";
import { answerShown, type Showings } from "./showing.js";

/** A handle of cards in groups and circles, which acts with a panel that lays their showings. */
type ThingsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of cards' handles lists it. */
export const spec = specIn("cards", file);

type Hand = Parameters<ThingsHandle["run"]>[1];

const isThings = (scene: AnyScene): scene is Scene => !("mode" in scene);

/** A handle of cards in groups as the kind's: on a scene of a mode what the mode does, or a refusal. */
const either = (things: ThingsHandle, ofMode?: AnyHandle["run"]): AnyHandle => ({
  ...things,
  run: (args, hand) =>
    isThings(hand.scene)
      ? things.run(args, hand as unknown as Hand)
      : (ofMode?.(args, hand) ?? { ok: false, reason: "op-not-in-scene" }),
});

/**
 * Whether an ID names an option the lesson's step hides, which is none of the widget's parts while
 * it stands: an option of the scene the panel laid no part of. Before the panel lays its parts the
 * rules alone judge the call.
 */
const hiddenOption = (hand: Hand, id: string): boolean =>
  hand.parts.length > 0 && !hand.parts.includes(id) && hand.scene.options.some((o) => o.id === id);

/**
 * Whether an ID names a tile among the options the lesson's step hides, the box whole or the tile
 * alone: a tile of the group a tap lays in a gap that the panel laid no part of.
 */
const hiddenTile = (hand: Hand, id: string): boolean =>
  hand.parts.length > 0 && !hand.parts.includes(id) && hand.scene.box.includes(id);

/** Whether an ID names an option or a tile among the options the lesson's step hides. */
const hiddenPart = (hand: Hand, id: string): boolean =>
  hiddenOption(hand, id) || hiddenTile(hand, id);

/**
 * Chooses a card or an option as the learner's tap does; refused as `bad-arguments` on an option
 * or a tile among the options the step hides.
 */
const choose: ThingsHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const id = args.part as string;
    if (hiddenPart(hand, id)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: id });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * Lays the count an option names, as a tap on the option does: the tutor names the option, which
 * the parts show, never the count's condition, which they do not, and no other count is a move.
 * Refused as `bad-arguments` on an option or a tile among the options the step hides, though its
 * move stays the scene's, so a fork of the lesson still plays it.
 */
const count: ThingsHandle = {
  ...spec("count"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const id = args.part as string;
    if (hiddenPart(hand, id)) return { ok: false, reason: "bad-arguments" };
    const scene = hand.scene;
    const counter = scene.counters.find((c) => c.id === id);
    if (counter === undefined) {
      const known =
        scene.options.some((o) => o.id === id) ||
        scene.groups.some((g) => g.cards.some((c) => c.id === id));
      return { ok: false, reason: known ? "not-countable" : "no-part" };
    }
    const taken = hand.play({ count: counter.json });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * Tries in the gap the tile an option names, as a tap on that option does; refused as
 * `bad-arguments` where every option that names the tile is one the step hides. A scene that tries
 * tiles lays none from a box, so no tile of a box hidden is tried.
 */
const tryTile: ThingsHandle = {
  ...spec("try"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const card = args.card as string;
    const naming = hand.scene.options.filter((o) => o.try === card);
    if (naming.length > 0 && naming.every((o) => hiddenOption(hand, o.id))) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = hand.play({ try: { card } });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * Rings the cards that meet the goal, or numbers the cards a goal of counts counts and rings the
 * option of its answer, or lays the tile that fills the gap or writes a hidden half's dots, and
 * fills the table's cells, as a showing, not a state.
 */
const showAnswer: ThingsHandle = {
  ...spec("show_answer"),
  run(_args, hand) {
    const shown = answerShown(hand.scene);
    if (shown === null) return { ok: false, reason: "no-goal" };
    hand.drawing.answer(shown);
    return { ok: true };
  },
};

/**
 * Lays a tile among the options in a gap, as the learner's taps do; refused as `bad-arguments` on a
 * tile the step hides. The rules refuse a gap or a tile amiss.
 */
const place: ThingsHandle = {
  ...spec("place"),
  run(args, hand) {
    // Its schema holds the arguments to strings.
    const [at, card] = [args.at as string, args.card as string];
    if (hiddenTile(hand, card)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ place: { at, card } });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * Writes a number of the box of the circles in a part or a circle's total, as the learner's taps
 * do; refused as `bad-arguments` on a number the step hides, the box whole or the number alone.
 * The rules refuse a part or a number amiss.
 */
const fill: ThingsHandle = {
  ...spec("fill"),
  run(args, hand) {
    // Its schema holds the arguments to a string and an integer.
    const [at, number] = [args.at as string, args.number as number];
    const id = numberId(number);
    const boxed = hand.scene.circles?.fill?.numbers.includes(number) === true;
    if (boxed && hand.parts.length > 0 && !hand.parts.includes(id)) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = hand.play({ fill: { at, number } });
    return taken.ok ? { ok: true } : taken;
  },
};

/** The handles of cards beside the shell's, in the order of their file. */
export const cardsHandles: readonly AnyHandle[] = [
  either(choose, chooseCard),
  either(count),
  either(place),
  // Its schema holds the argument to a string; the rules refuse a gap amiss.
  either(moveHandle(spec("turn"), (args) => ({ turn: { at: args.at as string } }))),
  either(tryTile),
  either(fill),
  // Its schema holds the argument to a circle; the rules refuse one the scene lacks.
  either(moveHandle(spec("miss"), (args) => ({ miss: args.circle as CircleId }))),
  // Its schema holds the arguments to counts of parts; the rules refuse what is no way of the
  // scene.
  either(moveHandle(spec("suppose"), (args) => ({ suppose: args.counts as Way }))),
  ...modeHandles(spec),
  either(showAnswer, modeAnswer),
];
