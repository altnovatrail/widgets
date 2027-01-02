// The handles of expr beside the shell's, all of the class solve: the taps of the panel on a chain
// — a card among the options put on a place to fill, a card chosen — as the learner makes them; a number
// supposed in the tile in, which a lesson's fork plays by its option and no tap makes; the taps
// beside a letter — a box named, two added, a machine's next made, a number put in its place —; and
// the solver's showings read off the scene: its run, the machine turned round and the answer. The kind
// has no handle of the class show of its own: the shell's highlight shows a part. The moves of rule
// cards and of a walk get their handles once the panel draws them.
import { type Card, cardPart } from "../../kinds/expr/chain.js";
import file from "../../kinds/expr/expr.handles.json" with { type: "json" };
import type { Move, Scene, State } from "../../kinds/expr/kind.js";
import type { Arguments, Hand, Handle } from "../../shell/widget.js";
import { moveHandle, sceneHandle, specIn } from "../handles.js";
import { answerShown, runShown, type Showing, type Showings, turnedShown } from "./answer.js";

/** A handle of expr, which acts with a panel that lays the solver's showings. */
export type ExprHandle = Handle<Scene, State, Move, Showings>;

/** The handle of a name, as the file of expr's handles lists it. */
export const spec = specIn("expr", file);

/** A showing's handle: what it lays, read off the scene, or why it is refused. */
const showing = (name: string, of: (scene: Scene) => Showing | string): ExprHandle =>
  sceneHandle(spec(name), of);

/**
 * Whether a place or a card of a chain, or a card beside a letter, is one the lesson's step hides,
 * which is none of the widget's parts while it stands: a turned box the scene lays, or a card of its
 * box, that the panel laid no part of. Before the panel lays its parts, and for anything else, the rules alone judge
 * the call.
 */
function hidden(
  hand: Hand<Scene, State, Move, Showings>,
  place: string | null,
  card: Card,
): boolean {
  const scene = hand.scene;
  if (hand.parts.length === 0 || (scene.mode !== "chain" && scene.mode !== "letter")) return false;
  const placed =
    scene.mode === "chain" && place !== null && scene.places.some((p) => p.part === place);
  const carded = (scene.box as readonly Card[]).includes(card);
  return (
    (placed && !hand.parts.includes(place)) || (carded && !hand.parts.includes(cardPart(card)))
  );
}

/**
 * A move of the panel's taps as its handle plays it, refused as `bad-arguments` where it names a
 * place or a card the lesson's step hides.
 */
const tapHandle = (
  name: string,
  made: (args: Arguments) => { place: string | null; card: Card; move: Move },
): ExprHandle => ({
  ...spec(name),
  run(args, hand) {
    const { place, card, move } = made(args);
    if (hidden(hand, place, card)) return { ok: false, reason: "bad-arguments" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/** The handles of expr beside the shell's, in the order of their file. */
export const exprHandles: readonly ExprHandle[] = [
  // Their schemas hold each argument to its type: a place's part, a card, a number.
  tapHandle("fill", (args) => {
    const [at, card] = [args.at as string, args.card as Card];
    return { place: at, card, move: { fill: { at, card } } };
  }),
  tapHandle("choose", (args) => {
    const card = args.card as Card;
    return { place: null, card, move: { choose: card } };
  }),
  moveHandle(spec("suppose"), (args) => ({ suppose: { number: args.number as number } })),
  moveHandle(spec("name"), (args) => ({ name: args.at as string })),
  moveHandle(spec("add"), (args) => ({ add: args.parts as readonly [string, string] })),
  moveHandle(spec("build"), (args) => ({ build: args.at as string })),
  tapHandle("put", (args) => {
    const card = args.number as number;
    return { place: null, card, move: { put: { number: card } } };
  }),
  showing("show_run", runShown),
  showing("show_turned", turnedShown),
  showing("show_answer", answerShown),
];
