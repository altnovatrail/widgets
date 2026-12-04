// The handles of cards beside the shell's, both of the class solve: a tap that chooses a card or an
// option, as the learner makes it, and the answer the solver reads off the scene, shown on the
// panel. The kind has no handle of the class show of its own: the shell's highlight shows a part.
import file from "../../kinds/cards/cards.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/cards/kind.js";
import type { Handle, HandleSpec } from "../../shell/widget.js";
import { moveHandle } from "../handles.js";
import { answerShown, type Showings } from "./showing.js";

/** A handle of cards, which acts with a panel that lays the kind's showings. */
export type CardsHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of cards' handles lists it. */
export function spec(name: string): HandleSpec {
  // The file is JSON by the schema of handles, which its test holds; TypeScript reads it as a union.
  const found = (file.handles as readonly unknown[] as readonly HandleSpec[]).find(
    (handle) => handle.name === name,
  );
  if (found === undefined) throw new Error(`the file of handles of cards has no handle ${name}`);
  return found;
}

/** Rings the cards that meet the goal and fills the table's cells, as a showing, not a state. */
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
  // Its schema holds the argument to a string.
  moveHandle(spec("choose"), (args) => ({ choose: args.part as string })),
  showAnswer,
];
