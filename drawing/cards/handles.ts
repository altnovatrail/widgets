// The handles of cards beside the shell's, all of the class solve: a tap that chooses a card or an
// option, as the learner makes it; a tap on an option that lays the count it names; a tile laid in
// a gap, turned there or tried, as the learner's taps make them; and the answer the solver reads
// off the scene, shown on the panel. The kind has no handle of the class show of
// its own: the shell's highlight shows a part.
import file from "../../kinds/cards/cards.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, specIn } from "../handles.js";
import { answerShown, type Showings } from "./showing.js";

/** A handle of cards, which acts with a panel that lays the kind's showings. */
export type CardsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of cards' handles lists it. */
export const spec = specIn("cards", file);

/**
 * Whether an ID names an option the lesson's step hides, which is none of the widget's parts while
 * it stands: an option of the scene the panel laid no part of. Before the panel lays its parts the
 * rules alone judge the call.
 */
const hiddenOption = (hand: Parameters<CardsHandle["run"]>[1], id: string): boolean =>
  hand.parts.length > 0 && !hand.parts.includes(id) && hand.scene.options.some((o) => o.id === id);

/**
 * Chooses a card or an option as the learner's tap does; refused as `bad-arguments` on an option
 * the step hides.
 */
const choose: CardsHandle = {
  ...spec("choose"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const id = args.part as string;
    if (hiddenOption(hand, id)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play({ choose: id });
    return taken.ok ? { ok: true } : taken;
  },
};

/**
 * Lays the count an option names, as a tap on the option does: the tutor names the option, which
 * the parts show, never the count's condition, which they do not, and no other count is a move.
 * Refused as `bad-arguments` on an option the step hides, though its move stays the scene's, so a
 * fork of the lesson still plays it.
 */
const count: CardsHandle = {
  ...spec("count"),
  run(args, hand) {
    // Its schema holds the argument to a string.
    const id = args.part as string;
    if (hiddenOption(hand, id)) return { ok: false, reason: "bad-arguments" };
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
 * `bad-arguments` where every option that names the tile is one the step hides.
 */
const tryTile: CardsHandle = {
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
const showAnswer: CardsHandle = {
  ...spec("show_answer"),
  run(_args, hand) {
    const shown = answerShown(hand.scene);
    if (shown === null) return { ok: false, reason: "no-goal" };
    hand.drawing.answer(shown);
    return { ok: true };
  },
};

/** The handles of cards beside the shell's, in the order of their file. */
export const cardsHandles: readonly CardsHandle[] = [
  choose,
  count,
  // Their schemas hold the arguments to strings; the rules refuse a gap, a tile or a try amiss.
  moveHandle(spec("place"), (args) => ({
    place: { at: args.at as string, card: args.card as string },
  })),
  moveHandle(spec("turn"), (args) => ({ turn: { at: args.at as string } })),
  tryTile,
  showAnswer,
];
