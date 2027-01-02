// The kind logic: two groups matched one to one by the clues of a statement — children and the
// things they have, or the places of a row they live on. An item of the row of options chosen,
// choose, is the guess of a riddle or the answer of a task, which the panel's tap makes where the
// scene plays no fill, and on one that does only for the words of an option; where the scene plays
// fill, a learner taps a slot of the line of pairs and then a member of the box, which goes in the
// slot, so that a name gets a thing or a place. A fork's option supposes pairs, suppose, on a scene
// with no goal, and the panel lays what suppose.ts gives of them. Where the scene names a name to
// assume, the learner supposes it at a place of the row, assume, and fills the rest after it; drop
// takes the supposition back with everything put after it, and the place is kept crossed for that
// name. The goal asks whose a thing is or
// what a name has, who is at a place or a name's place, or on several lists what goes with a thing:
// its answer is the core of constraints', read off the scene with no search, with the derivation by
// steps that a hint and a walkthrough show, or "It cannot be told" where two matches that fit the
// clues answer apart. A state meets it where the item chosen is the answer, or where every name has
// its thing or place and every clue holds. On a scene of tellers the goal asks where the prize is,
// which are liars or knights or how many, cases.ts finds its answer, and a supposition is a case of
// the table. A picture of its own — ties between tellers, or the cases a sentence heard crosses out —
// plays the moves and keeps the state under its name by its own module.
import { isObject } from "../../cores/json.js";
import type { Ask, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import { clueHeld } from "../line/clues.js";
import { UNTOLD } from "../line/things.js";
import {
  caseIn,
  caseSupposed,
  casesJson,
  type TruthAnswer,
  truthAnswer,
  worldJson,
} from "./cases.js";
import { type Answer, answerOf, fits, matchOf, pairsOf, stepJson } from "./match.js";
import {
  askAlone,
  graphAlone,
  type Held,
  type LaidMove,
  meetsAlone,
  movesAlone,
  playAlone,
  startAlone,
} from "./pictures.js";
import {
  boxPart,
  conditionHeld,
  type Filled,
  isConditional,
  isJoined,
  maxMembers,
  readScene,
  type Scene as SceneRead,
  type WordId,
} from "./scene.js";
import { type Pairs, pairsSupposed, supposedOf } from "./suppose.js";
import type { Truth, TruthQuestion } from "./truth.js";

/** A scene of logic as the kind reads it, with the answer of its goal. */
export type Scene = SceneRead & {
  /** The answer of a goal on names and things or places, or null. */
  readonly answer: Answer | null;
  /** The answer of a goal on tellers, or null. */
  readonly truthAnswer: TruthAnswer | null;
};

/** What a fork's option supposes: pairs, or a case of the tellers by its ID. */
export type Supposed = { readonly pairs: Pairs } | { readonly case: string };

/**
 * The pairs fill made, by the name's ID to the thing's, the names sorted, where the scene plays
 * fill; and the member of the box chosen, or null. Of a picture of its own, what it holds, under its
 * name alone.
 */
export type State = {
  readonly pairs?: { readonly [name: string]: string };
  readonly chosen?: string | null;
  /** The pairs or the case supposed last, where the scene plays suppose, or null. */
  readonly supposed?: Supposed | null;
  /**
   * Where the scene names a name to assume: that name and those put in a slot after it, whose pairs
   * stand on the supposition, sorted, or null while nothing is supposed; and the places crossed for
   * the name, each a supposition taken back, in the row's order.
   */
  readonly assumed?: readonly string[] | null;
  readonly crossed?: readonly string[];
} & Held;

/**
 * A member of the box put in a slot, a tap on the slot and then on the member; a tap on an item of
 * the box with no slot chosen; the pairs or the case a fork's option supposes; the scene's name
 * supposed at a place, and the supposition taken back. Of a picture of its own, its one move, under
 * its name.
 */
export type Move =
  | { readonly fill: { readonly at: string; readonly thing: string } }
  | { readonly choose: string }
  | { readonly suppose: Supposed }
  | { readonly assume: { readonly at: string } }
  | { readonly drop: Readonly<Record<string, never>> }
  | LaidMove;

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

const isWord = (scene: Scene, id: string): boolean => scene.words.has(id as WordId);

/** The IDs of a group's members. */
const idsOf = (scene: Scene, group: Filled): string[] => scene[group].map((m) => m.id);

/** Whether a member of either group is in a pair the scene gives. */
function isGiven(scene: Scene, id: string): boolean {
  return scene.given.has(id) || [...scene.given.values()].includes(id);
}

/** The name and the thing of a slot's member and a member of the box, the slot's group given. */
function pairOf(into: Filled, at: string, member: string): readonly [string, string] {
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

/** What the learner supposes in a state: the names standing on it, or null, and the places crossed. */
export interface Assuming {
  readonly names: readonly string[] | null;
  readonly crossed: readonly string[];
}

const NOTHING: Assuming = { names: null, crossed: [] };

const sorted = (ids: Iterable<string>): string[] =>
  [...ids].sort((a, b) => Number(a > b) - Number(a < b));

/**
 * What a state holds supposed by the learner. A state reported from outside the kind may hold
 * anything there: names of which one has no pair, or without the scene's name, count as none, and
 * so does a place the row lacks, one the scene gives, or the one the name stands at.
 */
export function assumingIn(
  scene: Scene,
  state: State,
  pairs: ReadonlyMap<string, string> = pairsIn(scene, state),
): Assuming {
  if (scene.assume === null || !isObject(state)) return NOTHING;
  const { assumed, crossed } = state as { assumed?: unknown; crossed?: unknown };
  const names = Array.isArray(assumed) ? new Set<unknown>(assumed) : new Set();
  const stands = names.has(scene.assume) && [...names].every((name) => pairs.has(name as string));
  const places = Array.isArray(crossed) ? crossed : [];
  return {
    names: stands ? sorted(names as Set<string>) : null,
    crossed: idsOf(scene, "what").filter(
      (place) =>
        places.includes(place) &&
        !isGiven(scene, place) &&
        pairs.get(scene.assume as string) !== place,
    ),
  };
}

/**
 * Whether the search holds the choice of an item apart from the pairs a tap makes: five names in five
 * slots have 1,546 ways of pairing some of them, and each beside every item chosen or none would
 * pass the limits.
 */
const holdsApart = (scene: Scene): boolean =>
  scene.fill !== null && scene.who.length === maxMembers;

/** The item of the box that answers the goal by its choice, or null where the box holds none. */
function answering(scene: Scene): string | null {
  const { answer } = scene;
  if (answer === null) return null;
  const item = "told" in answer ? answer.told : UNTOLD;
  return scene.box.includes(item) ? item : null;
}

/** What a state holds supposed, or null. */
function supposedIn(scene: Scene, state: State): Supposed | null {
  const tried = caseIn(scene, state);
  if (tried !== null) return { case: tried.id };
  const pairs = supposedOf(scene, state);
  return pairs === null ? null : { pairs };
}

/**
 * A state of the scene, its pairs' names sorted, so that one position is one JSON, with what is
 * supposed where the scene plays suppose.
 */
function stateOf(
  scene: Scene,
  pairs: ReadonlyMap<string, string>,
  chosen: string | null,
  supposed: Supposed | null,
  assuming: Assuming = NOTHING,
): State {
  const json: Record<string, string> = {};
  for (const name of sorted(pairs.keys())) json[name] = pairs.get(name) as string;
  return {
    ...(scene.fill === null ? {} : { pairs: json }),
    chosen,
    ...(scene.suppose ? { supposed } : {}),
    ...(scene.assume === null ? {} : { assumed: assuming.names, crossed: assuming.crossed }),
  };
}

/** The state with what a move leaves as it is read off it, and the pairs or the choice it makes. */
const after = (
  scene: Scene,
  state: State,
  change: {
    pairs?: ReadonlyMap<string, string>;
    chosen?: string | null;
    supposed?: Supposed;
    assuming?: Assuming;
  },
): State =>
  stateOf(
    scene,
    change.pairs ?? pairsIn(scene, state),
    change.chosen === undefined ? chosenOf(scene, state) : change.chosen,
    change.supposed ?? supposedIn(scene, state),
    change.assuming ?? assumingIn(scene, state),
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
  // The supposition stays where it stands until it is taken back: what follows is put after it.
  const { names, crossed } = assumingIn(scene, state, before);
  if (names !== null && (name === scene.assume || before.get(scene.assume as string) === thing)) {
    return refuse("assumed");
  }
  const pairs = put(before, name, thing);
  const assuming = {
    names: names && sorted([...names.filter((n) => pairs.has(n) && n !== name), name]),
    crossed: name === scene.assume ? crossed.filter((place) => place !== thing) : crossed,
  };
  return { ok: true, state: after(scene, state, { pairs, assuming }) };
}

/** The pairs with one more: the name leaves the thing it had, and the thing the name that had it. */
function put(
  before: ReadonlyMap<string, string>,
  name: string,
  thing: string,
): ReadonlyMap<string, string> {
  return new Map([...before].filter(([n, t]) => n !== name && t !== thing)).set(name, thing);
}

/** The scene's name supposed at a place, in place of the one there; nothing is supposed yet. */
function assume(scene: Scene, state: State, value: unknown): Played<State> {
  if (!isObject(value) || Object.keys(value).length !== 1 || typeof value.at !== "string") {
    return refuse("not-a-move");
  }
  const { assume: name } = scene;
  if (name === null) return refuse("op-not-in-scene");
  const { at } = value;
  if (!idsOf(scene, "what").includes(at)) return refuse("no-slot");
  if (isGiven(scene, at)) return refuse("given");
  const before = pairsIn(scene, state);
  const { names, crossed } = assumingIn(scene, state, before);
  if (names !== null) return refuse("assumed");
  const assuming = { names: [name], crossed: crossed.filter((place) => place !== at) };
  return { ok: true, state: after(scene, state, { pairs: put(before, name, at), assuming }) };
}

/** The supposition taken back, with every name put after it, its place crossed for its name. */
function drop(scene: Scene, state: State, value: unknown): Played<State> {
  if (!isObject(value) || Object.keys(value).length > 0) return refuse("not-a-move");
  const { assume: name } = scene;
  if (name === null) return refuse("op-not-in-scene");
  const before = pairsIn(scene, state);
  const { names, crossed } = assumingIn(scene, state, before);
  if (names === null) return refuse("nothing-assumed");
  const at = before.get(name) as string;
  const assuming = {
    names: null,
    crossed: idsOf(scene, "what").filter((place) => place === at || crossed.includes(place)),
  };
  const pairs = new Map([...before].filter(([n]) => !names.includes(n)));
  return { ok: true, state: after(scene, state, { pairs, assuming }) };
}

/** The supposition a move makes, or why it makes none. */
function supposing(scene: Scene, value: unknown): Supposed | string {
  if (!scene.suppose) return "op-not-in-scene";
  if (scene.truth !== null) {
    const tried = caseSupposed(scene.truth, value);
    return typeof tried === "string" ? tried : { case: tried.id };
  }
  const pairs = pairsSupposed(scene, value);
  return typeof pairs === "string" ? pairs : { pairs };
}

function meets(scene: Scene, state: State): boolean {
  if (scene.alone !== null) return meetsAlone(scene.alone, state);
  const { answer, truthAnswer: found } = scene;
  if (found !== null) return chosenOf(scene, state) === ("told" in found ? found.told : UNTOLD);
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
    // A scene that plays fill has one list, and no clue of two things.
    scene.clues.every((clue) => {
      if (isJoined(clue)) return true;
      if (!isConditional(clue)) return clueHeld(clue, index)[0];
      return conditionHeld(clue, index(clue.when.name), index(clue.gives.name));
    })
  );
}

/** The key of a goal on tellers: the item of the box, or a count, with the cases tried. */
function truthAsks(scene: Scene, truth: Truth, found: TruthAnswer): Ask<State> {
  const cases = casesJson(truth);
  if ("untold" in found) {
    const worlds = found.untold.map((world) => worldJson(truth, world));
    return { key: "untold", witness: { cases, worlds } };
  }
  return scene.question !== null && "how-many" in scene.question
    ? { key: "value", value: Number(found.told), witness: { cases } }
    : { key: "parts", parts: [boxPart(found.told)], witness: { cases } };
}

function asks(scene: Scene): Ask<State> {
  if (scene.alone !== null) return askAlone(scene.alone);
  const { answer, truth, truthAnswer: found } = scene;
  if (truth !== null && found !== null) return truthAsks(scene, truth, found);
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
 * no-member; a member of a pair the scene gives, given; and one thing or place for two names, twice;
 * on tellers, what names no case of the table, no-case. The learner's own supposition refuses a scene
 * that names no one to assume, op-not-in-scene; a place the row lacks, no-slot, or the scene gives,
 * given; a second one, or a fill that would move the first, assumed; and to be taken back while
 * nothing is supposed, nothing-assumed. On a picture of its own, what its module refuses, and any move
 * not under its name, op-not-in-scene.
 */
export function logicKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const errors: SceneError[] = [];
      const { truth, box, suppose } = read.scene;
      if (truth !== null) {
        const asked = read.scene.question as TruthQuestion | null;
        const found = truthAnswer(truth, asked, box, errors);
        if (found === undefined) return { ok: false, errors };
        return { ok: true, scene: { ...read.scene, answer: null, truthAnswer: found } };
      }
      const answer = answerOf(read.scene, errors) ?? null;
      if (suppose) fits(read.scene, errors);
      if (errors.length > 0) return { ok: false, errors };
      return { ok: true, scene: { ...read.scene, answer, truthAnswer: null } };
    },

    start: (scene: Scene): State =>
      scene.alone === null ? stateOf(scene, new Map(), null, null) : startAlone(scene.alone),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      if (scene.alone !== null) return playAlone(scene.alone, state, move);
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
        const supposed = supposing(scene, m.suppose);
        if (typeof supposed === "string") return refuse(supposed);
        return { ok: true, state: after(scene, state, { supposed }) };
      }
      if ("assume" in m) return assume(scene, state, m.assume);
      if ("drop" in m) return drop(scene, state, m.drop);
      return refuse("not-a-move");
    },

    // Each slot of the line of pairs in its group's order, with each member of the box but the
    // words, a member the scene gives and the one there; then each item of the box chosen. No
    // supposition: it brings no goal closer, and every set of pairs would multiply the graph.
    // Where the two are held apart, a pair is made while no item is chosen, and beside the pairs
    // the item that answers is chosen alone: it is the only one that brings the goal closer.
    // On a picture of its own, what its module lists.
    moves(scene: Scene, state: State): readonly Move[] {
      if (scene.alone !== null) return movesAlone(scene.alone, state);
      const chosen: Move[] = scene.box.map((id) => ({ choose: id }));
      const into = scene.fill;
      if (into === null) return chosen;
      const pairs = pairsIn(scene, state);
      const apart = holdsApart(scene);
      const beside = apart && pairs.size > 0;
      if (apart && chosenOf(scene, state) !== null) return beside ? [] : chosen;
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
      const answer = answering(scene);
      if (beside) return answer === null ? fills : [...fills, { choose: answer }];
      return [...fills, ...chosen];
    },

    // What is supposed reads as none, and so does a choice beside the pairs that it is held apart
    // from. But while the learner's own supposition stands short of the goal, play refuses moves the
    // pairs alone would take, so the state is left as it is, one the search does not hold: a best
    // path from it would begin with a tap the panel turns down.
    graphState(scene: Scene, state: State): State {
      if (scene.alone !== null) return graphAlone(scene.alone, state);
      const chosen = chosenOf(scene, state);
      const pairs = pairsIn(scene, state);
      if (assumingIn(scene, state, pairs).names !== null && !meets(scene, state)) return state;
      const apart =
        chosen !== null && pairs.size > 0 && holdsApart(scene) && chosen !== answering(scene);
      const supposes = scene.assume !== null || caseIn(scene, state) !== null;
      return apart || supposes ? stateOf(scene, pairs, apart ? null : chosen, null) : state;
    },

    hasGoal: (scene: Scene) =>
      scene.alone === null ? scene.question !== null : scene.alone.goal !== null,
    meets,
    asks,
  };
}
