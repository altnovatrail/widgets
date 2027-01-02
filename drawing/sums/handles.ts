// The handles of sums beside the shell's, all of the class solve: the taps of the panel as the
// learner makes them — on a wall or a magic figure a number among the options put into a place or
// taken out of it and a card chosen, on a target a dart thrown into a ring and an option chosen —;
// a product's result taken apart; the moves of a picture of its own, one handle for each, its
// arguments the move; a number supposed in a place, which a lesson's fork plays by its
// option and no tap makes; and the solver's showings read off the scene: the steps a child fills
// the figure in, the answer, and the totals the darts can score. The kind has no handle of the
// class show of its own: the shell's highlight shows a part. A number of the row of options whose
// every card a lesson's step hides, and an option it hides, are refused as `bad-arguments`, as the
// panel lays no tap on them; a supposition plays with the box hidden.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import type { Move, Scene, State } from "../../kinds/sums/kind.js";
import { cardPart, cardParts, parts as partsOf } from "../../kinds/sums/parts.js";
import { laid, type PictureName, pictureNames } from "../../kinds/sums/pictures.js";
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

/**
 * The part a tap of a picture's move would need and the step may hide: the card of the number it
 * puts somewhere, or the button of the answer it says; null for a move that needs none.
 */
function needed(move: Arguments): string | null {
  if (typeof move.say === "string") return move.say;
  const put = move.lay ?? move.weigh ?? move.write;
  if (!isObject(put)) return null;
  const number = put.digit ?? put.worth ?? put.number;
  return typeof number === "number" ? cardPart(number, 1) : null;
}

/** A move on a picture of its own, its arguments the move, refused where the step hides its card. */
const pictureHandle = (name: PictureName): SumsHandle => ({
  ...spec(name),
  run(args, { scene, parts, play }) {
    const needs = scene.alone?.name === name ? needed(args) : null;
    const its = needs !== null && partsOf(scene).some(({ id }) => id === needs);
    if (parts.length > 0 && its && !parts.includes(needs)) {
      return { ok: false, reason: "bad-arguments" };
    }
    const taken = play(laid(name, args as Json));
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
  ...pictureNames.map(pictureHandle),
  sceneHandle(spec("show_steps"), (scene: Scene) => stepsShown(scene)),
  sceneHandle(spec("show_answer"), (scene: Scene) => answerShown(scene)),
  sceneHandle(spec("show_totals"), (scene: Scene) => totalsShown(scene)),
];
