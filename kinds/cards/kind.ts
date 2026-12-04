// The kind cards: a scene of cards in groups, options and a table of signs, a tap that chooses a
// card or an option, a state of what is chosen, and a goal whose answer is the cards that meet it,
// read off the scene by the solver with no search. Its state graph is the sets a learner's taps
// can choose, which the search core still lays and holds within the kind's limits, so that a
// lesson's walkthrough leads to the answer by taps.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read } from "../../cores/kind.js";
import { type Answer, answer } from "./goal.js";
import { type Scene as Given, readScene } from "./scene.js";

/** A scene as the kind plays it: as read, with what a tap may choose and the goal's answer. */
export interface Scene extends Given {
  /** The IDs a tap chooses, in the scene's order: the cards of the groups chosen from, then the options. */
  readonly choosable: readonly string[];
  readonly answer: Answer | null;
}

/** What is chosen, by the IDs of the cards and options, sorted by UTF-16 code units. */
export type State = { readonly chosen: readonly string[] };

/** A tap on a card or an option, by its ID. */
export type Move = { readonly choose: string };

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * What a state holds of what may be chosen, each once and sorted: a state reported from outside the
 * kind may hold an ID twice, out of order, or one no tap chooses, and the rules count no such item.
 */
function chosen(scene: Scene, state: State): string[] {
  const held = Array.isArray(state.chosen) ? state.chosen : [];
  return scene.choosable.filter((id) => held.includes(id)).sort(byCodeUnits);
}

/**
 * The kind cards with its limits of states and of work. A move refuses what is no tap, not-a-move;
 * an ID of no card and no option of the scene, no-part; and one the scene does not let a tap choose,
 * not-choosable.
 */
export function cardsKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      const from = scene.groups.filter((group) => scene.choose?.from.includes(group.id));
      const choosable =
        scene.choose === null
          ? []
          : [
              ...from.flatMap((group) => group.cards.map((card) => card.id)),
              ...scene.options.map((option) => option.id),
            ];
      const found = answer(scene);
      // A scene of taps is met by taps alone: its answer is cards a tap chooses, one where a tap
      // chooses one, and never none, which the scene's own state would meet before any tap.
      if (
        found !== null &&
        scene.choose !== null &&
        (found.parts.length === 0 ||
          (!scene.choose.many && found.parts.length > 1) ||
          found.parts.some((id) => !choosable.includes(id)))
      ) {
        return {
          ok: false,
          errors: [
            {
              path: "/goal",
              message: scene.choose.many
                ? "a goal whose answer is cards a tap chooses, at least one"
                : "a goal whose answer is one card a tap chooses",
            },
          ],
        };
      }
      return { ok: true, scene: { ...scene, choosable, answer: found } };
    },

    start: (): State => ({ chosen: [] }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1 || typeof m.choose !== "string") {
        return { ok: false, reason: "not-a-move" };
      }
      const id = m.choose;
      const known =
        scene.options.some((option) => option.id === id) ||
        scene.groups.some((group) => group.cards.some((card) => card.id === id));
      if (!known) return { ok: false, reason: "no-part" };
      if (!scene.choosable.includes(id)) return { ok: false, reason: "not-choosable" };
      const now = chosen(scene, state);
      // One choice leaves whatever else a state from outside the kind held.
      const many = scene.choose?.many === true;
      const next = now.includes(id)
        ? many
          ? now.filter((held) => held !== id)
          : []
        : many
          ? [...now, id].sort(byCodeUnits)
          : [id];
      return { ok: true, state: { chosen: next } };
    },

    moves: (scene: Scene): readonly Move[] => scene.choosable.map((id) => ({ choose: id })),

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      // A scene only for the pen has nothing a state could hold chosen.
      if (scene.answer === null || scene.choosable.length === 0) return false;
      const now = chosen(scene, state);
      return (
        now.length === scene.answer.parts.length &&
        now.every((id, i) => id === scene.answer?.parts[i])
      );
    },

    asks: (scene: Scene): Ask<State> =>
      scene.answer === null
        ? { key: "fewest" }
        : { key: "parts", parts: scene.answer.parts, witness: scene.answer.witness },
  };
}
