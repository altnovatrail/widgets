// The handles of games beside the shell's, all of the class solve: the taps of the panel — a take
// with the opponent's answer, the opponent's own turn, a number marked bad — as the learner makes
// them, and a first take supposed, as a lesson's fork plays it; and the showings, the next move, the
// answer and why a number is bad or not, read off the scene and the state by the game itself. What
// would act on the table or the log while a lesson's step hides it is refused, `table-hidden` or
// `log-hidden`, as nothing of it would be seen. The kind has no handle of the class show of its own:
// the shell's highlight shows a part.
import file from "../../kinds/games/games.handles.json" with { type: "json" };
import type { Move, State } from "../../kinds/games/kind.js";
import { LOG, numberPart, TABLE } from "../../kinds/games/parts.js";
import type { Scene } from "../../kinds/games/scene.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, specIn } from "../handles.js";
import type { Seen } from "./rounds.js";
import { answerShown, nextShown, numberShown, type Showing } from "./showings.js";

/** A handle of games, which acts with a panel that lays the kind's showings. */
export type GamesHandle = Handle<Scene, State, Move, SceneShowings<Showing>>;

/** The handle of a name, as the file of games' handles lists it. */
export const spec = specIn("games", file);

type Hand = Parameters<GamesHandle["run"]>[1];
type Arguments = Parameters<GamesHandle["run"]>[0];

/** Whether a lesson's step hides the table the scene has; before the panel lays its parts, none does. */
const tableHidden = ({ scene: { board }, parts }: Hand): boolean =>
  board.of === "heap" && board.table !== null && parts.length > 0 && !parts.includes(TABLE);

const logHidden = ({ parts }: Hand): boolean => parts.length > 0 && !parts.includes(LOG);

/** A mark as its handle makes it, refused while the table it would lie on is hidden. */
const mark: GamesHandle = {
  ...spec("mark"),
  run(args, hand) {
    if (hand.scene.plays.has("mark") && tableHidden(hand)) {
      return { ok: false, reason: "table-hidden" };
    }
    const taken = hand.play({ mark: args.number as number });
    return taken.ok ? { ok: true } : taken;
  },
};

/** Why a showing would lay nothing seen: what it lies on is hidden; none where it is there. */
function unseen({ next, answer, line, number }: Showing, hand: Hand): string | undefined {
  const { board } = hand.scene;
  const numbers =
    board.of === "strip"
      ? []
      : Array.from({ length: (board.table ?? 0) + 1 }, (_, n) => numberPart(n));
  const onTable = number !== null || [...next, ...answer].some((id) => numbers.includes(id));
  if (onTable && tableHidden(hand)) return "table-hidden";
  return line.length > 0 && logHidden(hand) ? "log-hidden" : undefined;
}

/** A handle that lays a showing read off the scene and the state, or is refused with a reason. */
const showing = (
  name: string,
  of: (seen: Seen, args: Arguments) => Showing | string,
): GamesHandle => ({
  ...spec(name),
  run(args, hand) {
    const shown = of({ scene: hand.scene, state: hand.state }, args);
    const refused = typeof shown === "string" ? shown : unseen(shown, hand);
    if (refused !== undefined) return { ok: false, reason: refused };
    hand.drawing.shows(shown as Showing, hand.version);
    return { ok: true };
  },
});

/** The handles of games beside the shell's, in the order of their file. */
export const gamesHandles: readonly GamesHandle[] = [
  // Their schemas hold each argument to a whole number within the kind's limits.
  moveHandle(spec("take"), (args): Move => ({ take: args.count as number })),
  moveHandle(spec("answer"), (): Move => ({ answer: 1 })),
  mark,
  moveHandle(spec("suppose"), (args): Move => ({ suppose: args.take as number })),
  showing("show_next", nextShown),
  showing("show_answer", answerShown),
  showing("show_number", ({ scene }, args) => numberShown(scene, args.number as number)),
];
