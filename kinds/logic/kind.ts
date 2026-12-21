// The kind logic: two groups matched one to one by the clues of a statement — children and the
// things they have, or the places of a row they live on. An item of the row of options chosen, choose, is
// the guess of a riddle or the answer of a task, which the panel's tap makes where the scene plays
// no fill, and on one that does only for the words of an option; where the scene plays fill, a
// learner taps a slot of the line of pairs and then a member of the box, which goes in the slot,
// so that a name gets a thing or a place. A fork's option supposes pairs, suppose, on a scene with
// no goal, and the panel lays what suppose.ts gives of them. The goal asks whose a thing is or
// what a name has, who is at a place or a name's place: its answer is the core of constraints',
// read off the scene with no search, with the derivation by steps that a hint and a walkthrough
// show, or "It cannot be told" where two matches that fit the clues answer apart. A state meets
// it where the item chosen is the answer, or where every name has its thing or place and every
// clue holds.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { clueHeld } from "../line/clues.js";
import { UNTOLD } from "../line/things.js";
import { type Answer, answerOf, fits, matchOf, pairsOf, stepJson } from "./match.js";
import { boxPart, type Group, readScene, type Scene as SceneRead, type WordId } from "./scene.js";
import { type Pairs, pairsSupposed, supposedOf } from "./suppose.js";

/** A scene of logic as the kind reads it, with the answer of its goal. */
export type Scene = SceneRead & { readonly answer: Answer | null };

/**
 * The pairs fill made, by the name's ID to the thing's, the names sorted, where the scene plays
 * fill; and the member of the box chosen, or null.
 */
export type State = {
  readonly pairs?: { readonly [name: string]: string };
  readonly chosen: string | null;
  /** The pairs supposed last, where the scene plays suppose, or null. */
  readonly supposed?: { readonly pairs: Pairs } | null;
};

/**
 * A member of the box put in a slot, a tap on the slot and then on the member; a tap on an item of
 * the box with no slot chosen; the pairs a fork's option supposes.
 */
export type Move =
  | { readonly fill: { readonly at: string; readonly thing: string } }
  | { readonly choose: string }
  | { readonly suppose: { readonly pairs: Pairs } };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isWord = (scene: Scene, id: string): boolean => scene.words.has(id as WordId);

/** The IDs of a group's members. */
const idsOf = (scene: Scene, group: Group): string[] => scene[group].map((m) => m.id);

/** Whether a member of either group is in a pair the scene gives. */
function isGiven(scene: Scene, id: string): boolean {
  return scene.given.has(id) || [...scene.given.values()].includes(id);
}

/** The name and the thing of a slot's member and a member of the box, the slot's group given. */
function pairOf(into: Group, at: string, member: string): readonly [string, string] {
  return into === "what" ? [member, at] : [at, member];
}

/**
 * The pairs fill made in a state, by the name's ID. A state reported from outside the kind may hold
 * anything under "pairs": a pair of a name or a thing the scene gives, of no name or thing, whose
 * member of the box the box lacks, or a thing another name already has counts as none.
 */
export function pairsIn(scene: Scene, state: State): ReadonlyMap<string, string> {
  const pairs = new Map<string, string>();
  const value: unknown = isObject(state) ? state.pairs : undefined;
  if (scene.fill === null || !isObject(value)) return pairs;
  const names = idsOf(scene, "who");
  const things = idsOf(scene, "what");
  for (const [name, thing] of Object.entries(value)) {
    if (
      typeof thing !== "string" ||
      !names.includes(name) ||
      !things.includes(thing) ||
      isGiven(scene, name) ||
      isGiven(scene, thing) ||
      !scene.box.includes(scene.fill === "what" ? name : thing) ||
      [...pairs.values()].includes(thing)
    ) {
      continue;
    }
    pairs.set(name, thing);
  }
  return pairs;
}

/** The member of the box a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): string | null {
  const chosen: unknown = isObject(state) ? state.chosen : null;
  return typeof chosen === "string" && scene.box.includes(chosen) ? chosen : null;
}

/**
 * A state of the scene, its pairs' names sorted, so that one position is one JSON, with the pairs
 * supposed where the scene plays suppose.
 */
function stateOf(
  scene: Scene,
  pairs: ReadonlyMap<string, string>,
  chosen: string | null,
  supposed: Pairs | null,
): State {
  const json: Record<string, string> = {};
  for (const name of [...pairs.keys()].sort((a, b) => Number(a > b) - Number(a < b)))
    json[name] = pairs.get(name) as string;
  return {
    ...(scene.fill === null ? {} : { pairs: json }),
    chosen,
    ...(scene.suppose ? { supposed: supposed === null ? null : { pairs: supposed } } : {}),
  };
}

/** The state with what a move leaves as it is read off it, and the pairs or the choice it makes. */
const after = (
  scene: Scene,
  state: State,
  change: { pairs?: ReadonlyMap<string, string>; chosen?: string | null; supposed?: Pairs },
): State =>
  stateOf(
    scene,
    change.pairs ?? pairsIn(scene, state),
    change.chosen === undefined ? chosenOf(scene, state) : change.chosen,
    change.supposed ?? supposedOf(scene, state),
  );

function fill(scene: Scene, state: State, value: unknown): Played<State> {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.at !== "string" ||
    typeof value.thing !== "string"
  ) {
    return refuse("not-a-move");
  }
  const into = scene.fill;
  if (into === null) return refuse("op-not-in-scene");
  const { at, thing: member } = value;
  if (!idsOf(scene, into).includes(at)) return refuse("no-slot");
  if (isGiven(scene, at)) return refuse("given");
  if (!scene.box.includes(member)) return refuse("not-in-box");
  // The words of the box are answers, not members: no slot holds them.
  if (isWord(scene, member)) return refuse("untold");
  if (isGiven(scene, member)) return refuse("given");
  const [name, thing] = pairOf(into, at, member);
  const before = pairsIn(scene, state);
  if (before.get(name) === thing) {
    return { ok: true, state: after(scene, state, {}) };
  }
  // The name leaves the thing it had, and the thing the name that had it: one to one.
  const pairs = new Map([...before].filter(([n, t]) => n !== name && t !== thing));
  pairs.set(name, thing);
  return { ok: true, state: after(scene, state, { pairs }) };
}

function meets(scene: Scene, state: State): boolean {
  const { answer } = scene;
  if (answer === null) return false;
  const chosen = chosenOf(scene, state);
  // "It cannot be told" chosen is the learner's answer, whatever else the state holds.
  if (chosen === UNTOLD || !("told" in answer)) return chosen === UNTOLD && !("told" in answer);
  if (chosen === answer.told) return true;
  if (scene.fill === null) return false;
  const pairs = new Map([...scene.given, ...pairsIn(scene, state)]);
  const index = (name: string) => scene.what.findIndex((m) => m.id === pairs.get(name));
  return (
    scene.who.every((name) => pairs.has(name.id)) &&
    scene.clues.every((clue) => clueHeld(clue, index)[0])
  );
}

function asks(scene: Scene): Ask<State> {
  const { answer } = scene;
  if (answer === null) return { key: "fewest" };
  if ("untold" in answer) {
    return {
      key: "untold",
      witness: { matches: answer.untold.map((solution) => pairsOf(scene, solution)) },
    };
  }
  const match = matchOf(scene);
  const witness = { steps: answer.steps.map((step) => stepJson(scene, match, step)) };
  // A name's place is its number, the card the box holds for it.
  return scene.question !== null && "place-of" in scene.question
    ? { key: "value", value: Number(answer.told), witness }
    : { key: "parts", parts: [boxPart(answer.told)], witness };
}

/**
 * The kind logic with its limits of states and of work. It refuses what is no move, not-a-move. A
 * fill refuses a scene that plays none, op-not-in-scene; a slot of no member of its group, no-slot,
 * and a member of the box the box lacks, not-in-box; a slot or a member of a pair the scene gives,
 * given; and the words of the box, untold. A choice refuses a member the box lacks, not-in-box, and
 * lets the one chosen go when chosen again. A supposition refuses a scene that plays none,
 * op-not-in-scene; what names no pairs, no-pairs; a name or a member of what the groups lack,
 * no-member; a member of a pair the scene gives, given; and one thing or place for two names, twice.
 */
export function logicKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const errors: SceneError[] = [];
      const answer = answerOf(read.scene, errors) ?? null;
      if (read.scene.suppose) fits(read.scene, errors);
      if (errors.length > 0) return { ok: false, errors };
      return { ok: true, scene: { ...read.scene, answer } };
    },

    start: (scene: Scene): State => stateOf(scene, new Map(), null, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
      if ("fill" in m) return fill(scene, state, m.fill);
      if ("choose" in m) {
        if (typeof m.choose !== "string") return refuse("not-a-move");
        if (!scene.box.includes(m.choose)) return refuse("not-in-box");
        const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
        return { ok: true, state: after(scene, state, { chosen }) };
      }
      if ("suppose" in m) {
        if (!scene.suppose) return refuse("op-not-in-scene");
        const supposed = pairsSupposed(scene, m.suppose);
        if (typeof supposed === "string") return refuse(supposed);
        return { ok: true, state: after(scene, state, { supposed }) };
      }
      return refuse("not-a-move");
    },

    // Each slot of the line of pairs in its group's order, with each member of the box but the
    // words, a member the scene gives and the one there; then each item of the box chosen. No
    // supposition: it brings no goal closer, and every set of pairs would multiply the graph.
    moves(scene: Scene, state: State): readonly Move[] {
      const chosen: Move[] = scene.box.map((id) => ({ choose: id }));
      const into = scene.fill;
      if (into === null) return chosen;
      const pairs = pairsIn(scene, state);
      const members = scene.box.filter((id) => !isWord(scene, id) && !isGiven(scene, id));
      const fills: Move[] = idsOf(scene, into)
        .filter((at) => !isGiven(scene, at))
        .flatMap((at) =>
          members
            .filter((member) => {
              const [name, thing] = pairOf(into, at, member);
              return pairs.get(name) !== thing;
            })
            .map((member) => ({ fill: { at, thing: member } })),
        );
      return [...fills, ...chosen];
    },

    hasGoal: (scene: Scene) => scene.question !== null,
    meets,
    asks,
  };
}
