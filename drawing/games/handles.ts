// The handles of games beside the shell's, all of the class solve: the taps of the panel — a take
// with the opponent's answer, the opponent's own turn, a number marked bad — as the learner makes
// them, a square of places covered, and a first take supposed or a square lit with its partner, as
// a lesson's fork plays them; and the showings, the next move, the
// answer and why a number is bad or not, read off the scene and the state by the game itself. What
// would act on the table, the log or a button while a lesson's step hides it is refused,
// `table-hidden`, `log-hidden` or `button-hidden`: nothing of it would be seen, and a take would
// begin a game the step does not play. The kind has no handle of the class show of its own:
// the shell's highlight shows a part.

import type { Heap, Take } from "../../kinds/games/game.js";
import file from "../../kinds/games/games.handles.json" with { type: "json" };
import type { State } from "../../kinds/games/kind.js";
import { type AnyMove, type AnyScene, type AnyState, isPlaces } from "../../kinds/games/modes.js";
import {
  ANSWER,
  GO,
  LOG,
  numberPart,
  parts as partsOfKind,
  TABLE,
  takePart,
} from "../../kinds/games/parts.js";
import type { By } from "../../kinds/games/places.js";
import type { PlacesState } from "../../kinds/games/placesKind.js";
import type { Handle } from "../../shell/widget.js";
import { moveHandle, type SceneShowings, specIn } from "../handles.js";
import { placesAnswer, placesNext } from "./placesShowings.js";
import type { Seen } from "./rounds.js";
import { answerShown, nextShown, numberShown, type Showing } from "./showings.js";

/** A handle of games, which acts with a panel that lays the kind's showings. */
export type GamesHandle = Handle<AnyScene, AnyState, AnyMove, SceneShowings<Showing>>;

/** The handle of a name, as the file of games' handles lists it. */
export const spec = specIn("games", file);

type Hand = Parameters<GamesHandle["run"]>[1];
type Arguments = Parameters<GamesHandle["run"]>[0];

/** Whether a lesson's step hides the table the scene has; before the panel lays its parts, none does. */
const tableHidden = ({ scene, parts }: Hand): boolean =>
  !isPlaces(scene) &&
  scene.board.of === "heap" &&
  scene.board.table !== null &&
  parts.length > 0 &&
  !parts.includes(TABLE);

const logHidden = ({ parts }: Hand): boolean => parts.length > 0 && !parts.includes(LOG);

/** Whether a lesson's step hides a button that would stand on the panel at the state now. */
const buttonHidden = ({ scene, state, parts }: Hand, id: string): boolean =>
  parts.length > 0 &&
  !parts.includes(id) &&
  partsOfKind(scene, [], state).some((part) => part.id === id);

/** A move of a button as its handle plays it, refused while the step hides the button. */
const press = (
  name: string,
  made: (args: Arguments) => { id: string; move: AnyMove },
): GamesHandle => ({
  ...spec(name),
  run(args, hand) {
    const { id, move } = made(args);
    if (buttonHidden(hand, id)) return { ok: false, reason: "button-hidden" };
    const taken = hand.play(move);
    return taken.ok ? { ok: true } : taken;
  },
});

/** A mark as its handle makes it, refused while the table it would lie on is hidden. */
const mark: GamesHandle = {
  ...spec("mark"),
  run(args, hand) {
    if (!isPlaces(hand.scene) && hand.scene.plays.has("mark") && tableHidden(hand)) {
      return { ok: false, reason: "table-hidden" };
    }
    const taken = hand.play({ mark: args.number as number });
    return taken.ok ? { ok: true } : taken;
  },
};

/** Why a showing would lay nothing seen: what it lies on is hidden; none where it is there. */
function unseen({ next, answer, line, number }: Showing, hand: Hand): string | undefined {
  const board = isPlaces(hand.scene) ? null : hand.scene.board;
  const numbers =
    board?.of === "heap"
      ? Array.from({ length: (board.table ?? 0) + 1 }, (_, n) => numberPart(n))
      : [];
  const onTable = number !== null || [...next, ...answer].some((id) => numbers.includes(id));
  if (onTable && tableHidden(hand)) return "table-hidden";
  if ([...next, ...answer].some((id) => buttonHidden(hand, id))) return "button-hidden";
  return line.length > 0 && logHidden(hand) ? "log-hidden" : undefined;
}

/** A handle that lays a showing read off the scene and the state, or is refused with a reason. */
const showing = (
  name: string,
  of: (seen: Seen, args: Arguments) => Showing | string,
  onPlaces: (seen: Parameters<typeof placesNext>[0]) => Showing | string,
): GamesHandle => ({
  ...spec(name),
  run(args, hand) {
    const { scene } = hand;
    // The state is the scene's own, as the shell keeps both.
    const shown = isPlaces(scene)
      ? onPlaces({ scene, state: hand.state as PlacesState })
      : of({ scene, state: hand.state as State }, args);
    const refused = typeof shown === "string" ? shown : unseen(shown, hand);
    if (refused !== undefined) return { ok: false, reason: refused };
    hand.drawing.shows(shown as Showing, hand.version);
    return { ok: true };
  },
});

/** So many of a heap where one of two is named, which the kind refuses on a board of another kind. */
const takeOf = (count: unknown, heap: unknown): Take =>
  heap === undefined ? (count as number) : { heap: heap as Heap, count: count as number };

/** The handles of games beside the shell's, in the order of their file. */
export const gamesHandles: readonly GamesHandle[] = [
  // Their schemas hold each argument to a whole number within the kind's limits.
  press("take", ({ count, heap }) => ({
    id: heap === undefined ? takePart(count as number) : GO,
    move: { take: takeOf(count, heap) },
  })),
  press("answer", () => ({ id: ANSWER, move: { answer: 1 } })),
  mark,
  moveHandle(spec("suppose"), ({ take, heap }): AnyMove => ({ suppose: takeOf(take, heap) })),
  moveHandle(spec("cover"), ({ square }): AnyMove => ({ cover: square as number })),
  moveHandle(
    spec("partner"),
    ({ square, by, to }): AnyMove =>
      // One of the two is given, or the rules refuse the call as no move.
      ({
        partner: {
          of: square as number,
          ...(by === undefined ? {} : { by: by as By }),
          ...(to === undefined ? {} : { to: to as number }),
        } as { readonly of: number; readonly by: By },
      }),
  ),
  showing("show_next", nextShown, placesNext),
  showing("show_answer", answerShown, placesAnswer),
  showing(
    "show_number",
    ({ scene }, args) => numberShown(scene, args.number as number),
    () => "no-table",
  ),
];
