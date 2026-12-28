// The handles of sums beside the shell's, all of the class solve: the taps of the panel as the
// learner makes them — on a wall or a magic figure a number among the options put into a place or
// taken out of it and a card chosen, on a target a dart thrown into a ring and an option chosen —;
// a product's result taken apart; a number supposed in a place, which a lesson's fork plays by its
// option and no tap makes; and the solver's showings read off the scene: the steps a child fills
// the figure in, the answer, and the totals the darts can score. The kind has no handle of the
// class show of its own: the shell's highlight shows a part. A number of the row of options whose
// every card a lesson's step hides, and an option it hides, are refused as `bad-arguments`, as the
// panel lays no tap on them; a supposition plays with the box hidden.
import type { Move, Scene, State } from "../../kinds/sums/kind.js";
import { cardParts } from "../../kinds/sums/parts.js";
import file from "../../kinds/sums/sums.handles.json" with { type: "json" };
import { optionPart } from "../../kinds/sums/targets.js";
import type { Arguments, Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, sceneHandle, specIn } from "../handles.js";
import { answerShown, type Showing, stepsShown, totalsShown } from "./showings.js";

/** A handle of sums, which acts with a panel that lays the solver's showings. */
export type SumsHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of sums' handles lists it. */
export const spec = specIn("sums", file);

/**
 * Whether a number is one the lesson's step hides, which is none of the widget's parts while it
 * stands: on a target, its option the scene lays; else a number among the options none of whose cards is
 * shown. Before the panel lays its parts the rules alone judge the call.
 */
function hidden(hand: Parameters<SumsHandle["run"]>[1], number: number): boolean {
  const { scene, parts } = hand;
  if (parts.length === 0) return false;
  if (scene.targets !== null) {
    return (scene.options ?? []).includes(number) && !parts.includes(optionPart(number));
  }
  const box = scene.box ?? [];
  const cards = cardParts(scene).filter((_, i) => box[i] === number);
  return cards.length > 0 && cards.every((card) => !parts.includes(card));
}

/** A move that names a number as its handle plays it, refused where the step hides the number. */
const numberHandle = (name: string, made: (args: Arguments) => Move): SumsHandle => ({
  ...spec(name),
  run(args, hand) {
    // Its schema holds the argument to a number.
    if (hidden(hand, args.number as number)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(made(args));
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of sums beside the shell's, in the order of their file. */
export const sumsHandles: readonly SumsHandle[] = [
  // Their schemas hold each argument to its type: a place by the kind's pattern, a number, a board
  // by its ID's.
  numberHandle(
    "fill",
    (args): Move => ({
      fill: { at: args.at as string, number: args.number as number },
    }),
  ),
  numberHandle(
    "take",
    (args): Move => ({
      take: { at: args.at as string, number: args.number as number },
    }),
  ),
  numberHandle("choose", (args): Move => ({ choose: args.number as number })),
  moveHandle(
    spec("suppose"),
    (args): Move => ({
      suppose: { at: args.at as string, number: args.number as number },
    }),
  ),
  moveHandle(spec("take_apart"), (): Move => ({ "take-apart": true })),
  moveHandle(
    spec("throw"),
    (args): Move => ({
      throw: { board: args.board as string, ring: args.ring as number },
    }),
  ),
  sceneHandle(spec("show_steps"), (scene: Scene) => stepsShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
  sceneHandle(spec("show_totals"), (scene: Scene) => totalsShown(scene)),
];
