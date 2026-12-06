// The kind cards: a scene of cards in groups, options and a table of signs, a tap that chooses a
// card or an option or lays the count an option names, a state of what is chosen and counted, and a
// goal whose answer is the cards that meet it or a count of them, read off the scene by the solver
// with no search. Its state graph is the sets a learner's taps can choose and the counts they lay,
// which the search core still lays and holds within the kind's limits, so that a lesson's
// walkthrough leads to the answer by taps.
import { isObject } from "../../cores/json.js";
import { canonicalKey } from "../../cores/key.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import { countJson, type Laid, lay } from "./counts.js";
import { type Answer, answer } from "./goal.js";
import { type Count, type Scene as Given, readScene } from "./scene.js";

/** An option whose tap lays a count: its ID, the count as the move names it, and that move's key. */
export interface Counter {
  readonly id: string;
  readonly count: Count;
  readonly json: Json;
  readonly key: string;
}

/** A scene as the kind plays it: as read, with what a tap may choose or count and the answer. */
export interface Scene extends Given {
  /** The IDs a tap chooses, in the scene's order: the cards of the groups chosen from, then the options. */
  readonly choosable: readonly string[];
  /** The options whose tap lays a count, in the scene's order. */
  readonly counters: readonly Counter[];
  readonly answer: Answer | null;
}

/**
 * What is chosen, by the IDs of the cards and options, sorted by UTF-16 code units; and where a tap
 * has laid a count, the count, as the move names it — a member a state of no count leaves out.
 */
export type State = { readonly chosen: readonly string[]; readonly counted?: Json };

/** A tap on a card or an option, by its ID; or a tap that lays the count an option names. */
export type Move = { readonly choose: string } | { readonly count: Json };

const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/** The key of a count as JSON, none where it is no JSON a key takes. */
function keyOf(value: unknown): string | undefined {
  try {
    return canonicalKey(value as Json);
  } catch {
    return undefined;
  }
}

/**
 * What a state holds of what may be chosen, each once and sorted: a state reported from outside the
 * kind may hold an ID twice, out of order, or one no tap chooses, and the rules count no such item.
 */
function chosen(scene: Scene, state: State): string[] {
  const held = Array.isArray(state.chosen) ? state.chosen : [];
  return scene.choosable.filter((id) => held.includes(id)).sort(byCodeUnits);
}

/** The option whose count the state has laid, none where it has laid no count the scene names. */
export function counter(scene: Scene, state: State): Counter | undefined {
  if (state.counted === undefined) return undefined;
  const key = keyOf(state.counted);
  return scene.counters.find((c) => c.key === key);
}

/**
 * What the panel writes on the cards in a state: the numbers of the count laid, or, where taps
 * number, the cards chosen in the scene's order, group by group, whatever the order of the taps;
 * none where neither is.
 */
export function laid(scene: Scene, state: State): Laid {
  const count = counter(scene, state);
  if (count !== undefined) return lay(scene, count.count);
  if (scene.choose?.number !== true) return { numbered: [], faded: [] };
  const held = chosen(scene, state);
  const cards = scene.groups.flatMap((group) => group.cards.map((card) => card.id));
  return { numbered: cards.filter((id) => held.includes(id)), faded: [] };
}

/**
 * Whether the cards a tap chooses may be a count's answer: not for a goal of kinds, whose cards are
 * the first of each kind, which a count laid picks and a learner's taps need not.
 */
const byCards = (scene: Given): boolean =>
  !(scene.goal !== null && "counts" in scene.goal && scene.goal.counts.form === "kinds");

/** The cards a count numbers, sorted, as a goal of counts compares them with its answer. */
const numbered = (scene: Given, count: Count): string[] =>
  [...lay(scene, count).numbered].sort(byCodeUnits);

/**
 * The kind cards with its limits of states and of work. A move refuses what is no tap, not-a-move;
 * an ID of no card and no option of the scene, no-part; one the scene does not let a tap choose,
 * not-choosable; and a count no option of the scene names, not-countable.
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
              ...(scene.choose.options ? scene.options : [])
                .filter((option) => option.count === null)
                .map((option) => option.id),
            ];
      const counters = scene.options.flatMap((option): Counter[] => {
        if (option.count === null) return [];
        const json = countJson(option.count);
        return [{ id: option.id, count: option.count, json, key: canonicalKey(json) }];
      });
      const found = answer(scene);
      if (found !== null && "refused" in found) {
        return { ok: false, errors: [{ path: "/goal", message: found.refused }] };
      }
      // A scene of taps is met by taps alone: its answer is what a tap chooses, one where a tap
      // chooses one, and never none, which the scene's own state would meet before any tap; or the
      // cards a count an option names numbers; or the option that names a count's number.
      if (found !== null && (scene.choose !== null || counters.length > 0)) {
        const byChoice =
          scene.choose !== null &&
          ((byCards(scene) &&
            found.parts.length > 0 &&
            (scene.choose.many || found.parts.length === 1) &&
            found.parts.every((id) => choosable.includes(id))) ||
            (found.option !== null && choosable.includes(found.option)));
        const byCount =
          found.value !== null &&
          found.parts.length > 0 &&
          counters.some((c) => sameList(numbered(scene, c.count), found.parts));
        if (!byChoice && !byCount) {
          const message =
            counters.length > 0
              ? "a goal whose answer a tap chooses or a count lays"
              : scene.choose?.many === true
                ? "a goal whose answer is cards a tap chooses, at least one"
                : "a goal whose answer is one card a tap chooses";
          return { ok: false, errors: [{ path: "/goal", message }] };
        }
      }
      return { ok: true, scene: { ...scene, choosable, counters, answer: found } };
    },

    start: (): State => ({ chosen: [] }),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return { ok: false, reason: "not-a-move" };
      const laid = counter(scene, state);
      const keep = laid === undefined ? {} : { counted: laid.json };
      if (Object.hasOwn(m, "count")) {
        if (!isObject(m.count)) return { ok: false, reason: "not-a-move" };
        const key = keyOf(m.count);
        const option = scene.counters.find((c) => c.key === key);
        if (option === undefined) return { ok: false, reason: "not-countable" };
        // A second tap on the count laid takes it back, as a second tap lets a choice go.
        const now = chosen(scene, state);
        return {
          ok: true,
          state: laid === option ? { chosen: now } : { chosen: now, counted: option.json },
        };
      }
      if (typeof m.choose !== "string") return { ok: false, reason: "not-a-move" };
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
      return { ok: true, state: { chosen: next, ...keep } };
    },

    moves: (scene: Scene): readonly Move[] => [
      ...scene.choosable.map((id) => ({ choose: id })),
      ...scene.counters.map((c) => ({ count: c.json })),
    ],

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      // A scene only for the pen has nothing a state could hold chosen or counted.
      const found = scene.answer;
      if (found === null || (scene.choosable.length === 0 && scene.counters.length === 0)) {
        return false;
      }
      const now = chosen(scene, state);
      if (found.value === null) return sameList(now, found.parts);
      // A count's state holds the cards counted, numbered by a count laid or chosen, or the option
      // that names its number chosen; a count of none is met by no state.
      const laid = counter(scene, state);
      const counted = found.parts.length > 0;
      return (
        (counted && laid !== undefined && sameList(numbered(scene, laid.count), found.parts)) ||
        (counted && byCards(scene) && sameList(now, found.parts)) ||
        (found.option !== null && sameList(now, [found.option]))
      );
    },

    asks: (scene: Scene): Ask<State> =>
      scene.answer === null
        ? { key: "fewest" }
        : scene.answer.value !== null
          ? { key: "value", value: scene.answer.value, witness: scene.answer.witness }
          : { key: "parts", parts: scene.answer.parts, witness: scene.answer.witness },
  };
}
