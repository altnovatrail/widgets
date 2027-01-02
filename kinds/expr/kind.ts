// The kind expr: a number machine, a chain of tiles and boxes from the left, each box adding or
// taking away a number, multiplying or dividing by one, doubling or halving. A learner puts a card among the options on a place the scene leaves to fill — a
// number on a tile, an operation on a box asked or on a box of the machine turned round —, fill,
// which lets the card chosen go and takes off a card put there again, and chooses a card with no
// place chosen, choose; where the scene is a fork's, its option lays a number in the
// tile in and runs it through the boxes, suppose, which no tap makes and the next move clears. A
// goal asks the number of a tile left to fill, asked or empty, or what the box asked does, read off
// the scene with no search, a state meeting it where that place holds the answer or, with nothing
// put there, its card is chosen; or the turned machine or every empty tile filled, its key the
// fewest moves. The state graph is every way of filling the places, with the card chosen and the
// number supposed, which the search core lays and holds within the kind's limits, so that a hint
// leads to the answer from wherever the learner is. A scene of rule cards, whose rows a learner
// writes with put, one of a walk, whose walker hops along its arrows, and one with a letter in place
// of a number are the kind's too, by rules.ts, walk.ts and letterKind.ts.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import {
  type Card,
  cardPart,
  type Op,
  opOf,
  opposite,
  opText,
  type Run,
  runOf,
  turnedPart,
} from "./chain.js";
import {
  type LetterMove,
  type LetterState,
  letterAsks,
  letterMeets,
  letterMoves,
  letterStart,
  playLetter,
} from "./letterKind.js";
import { put, type RulesState, rightPut, rowsOf, rulesAsks, rulesMeets } from "./rules.js";
import { answerOf, type ChainScene, type Place, readScene, type Scene } from "./scene.js";
import { type HopState, hopsOf, maxHops, walkAsks, walkMeets } from "./walk.js";

export type { Scene } from "./scene.js";

/**
 * The cards put on places, by the places' parts in the order of the scene's places to fill; the
 * card chosen, or null; on a scene that names the supposition, the number supposed in the tile in,
 * or null.
 */
export type ChainState = {
  readonly filled: { readonly [part: string]: Card };
  readonly chosen: Card | null;
  readonly supposed?: number | null;
};

/**
 * A state of a chain, of rule cards — the rows written —, of a walk — the hops made — or with a
 * letter — what the boxes made hold.
 */
export type State = ChainState | RulesState | HopState | LetterState;

/**
 * A card put on a place, a tap on the place and then on the card; a tap on a card with no place
 * chosen; a number supposed in the tile in, which no tap of a learner makes; a thing put at the end
 * of the row being written; a hop along the arrow; or a move with a letter.
 */
export type Move =
  | { readonly fill: { readonly at: string; readonly card: Card } }
  | { readonly choose: Card }
  | { readonly suppose: { readonly number: number } }
  | { readonly put: { readonly thing: string } }
  | { readonly hop: { readonly [member: string]: never } }
  | LetterMove;

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** Whether a card is one a place takes: a number on a tile, an operation on a box. */
const fits = (place: Place, card: Card): boolean =>
  place.takes === "number" ? typeof card === "number" : typeof card === "string";

/**
 * The cards put on places in a state. A state reported from outside the kind may hold anything
 * under "filled": a member that names no place to fill, or a card the box lacks or the place does
 * not take, counts as none. A scene with no chain has none.
 */
export function filledOf(scene: Scene, state: State): ReadonlyMap<string, Card> {
  const filled = new Map<string, Card>();
  const value: unknown = isObject(state) ? (state as ChainState).filled : undefined;
  if (scene.mode !== "chain" || !isObject(value)) return filled;
  for (const place of scene.places) {
    const card = value[place.part] as Card;
    if (scene.box.includes(card) && fits(place, card)) filled.set(place.part, card);
  }
  return filled;
}

/** The card a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): Card | null {
  const chosen: unknown = isObject(state) && "chosen" in state ? state.chosen : null;
  return (scene.choices as readonly Card[]).includes(chosen as Card) ? (chosen as Card) : null;
}

/** Whether a number is one a fork supposes on the scene. */
const supposable = (scene: ChainScene, n: number): boolean => scene.suppose?.includes(n) === true;

/** The number a state holds supposed, on a scene that names the supposition; else null. */
function supposedOf(scene: ChainScene, state: State): number | null {
  const supposed: unknown = isObject(state) ? (state as ChainState).supposed : null;
  return typeof supposed === "number" && supposable(scene, supposed) ? supposed : null;
}

/** A state of a chain, its fills in the order of the places, the supposition where it lays one. */
function stateOf(
  scene: ChainScene,
  filled: ReadonlyMap<string, Card>,
  chosen: Card | null,
  supposed: number | null,
): ChainState {
  const json: Record<string, Card> = {};
  for (const { part } of scene.places) {
    const card = filled.get(part);
    if (card !== undefined) json[part] = card;
  }
  return { filled: json, chosen, ...(scene.suppose === null ? {} : { supposed }) };
}

/** A state of the scene with the card chosen in place of the one before, the rest as it was. */
function withChosen(scene: Scene, state: State, chosen: Card | null): State {
  if (scene.mode === "chain") return stateOf(scene, filledOf(scene, state), chosen, null);
  if (scene.mode === "rules") {
    return { rows: rowsOf(scene, state as RulesState), chosen: chosen as string | null };
  }
  return { hops: hopsOf(state as HopState), chosen: chosen as string | null };
}

/**
 * The supposition the panel lays: the number in the tile in, run through the boxes, each tile's
 * number faded, and the part it breaks at ringed; null where nothing is supposed.
 */
export function supposition(
  scene: Scene,
  state: State,
): (Run & { readonly number: number }) | null {
  if (scene.mode !== "chain") return null;
  const number = supposedOf(scene, state);
  if (number === null) return null;
  return { number, ...runOf(scene.told.ops, scene.tiles, number) };
}

/** Whether a move's value is a card: a whole number or a string. */
const isCard = (value: unknown): value is Card =>
  typeof value === "string" || (typeof value === "number" && Number.isSafeInteger(value));

function fill(scene: Scene, state: State, value: unknown): Played<State> {
  if (
    !isObject(value) ||
    Object.keys(value).length !== 2 ||
    typeof value.at !== "string" ||
    !isCard(value.card)
  ) {
    return refuse("not-a-move");
  }
  if (scene.mode !== "chain") return refuse("op-not-in-scene");
  const { at, card } = value;
  const place = scene.places.find((p) => p.part === at);
  if (place === undefined) return refuse(isGiven(scene, at) ? "given" : "no-place");
  if (!scene.box.includes(card)) return refuse("not-in-box");
  if (!fits(place, card)) return refuse("wrong-card");
  // A fill lets the card chosen go: else a learner who tapped a card before the place would hold it
  // still, and a state that a lesson compares whole would differ from the one it expects. The card
  // the place holds already comes off: a lesson's panel has no undo of the widget's, and a tile
  // filled where the step asks none would else stay filled.
  const filled = new Map(filledOf(scene, state));
  if (filled.get(at) === card) filled.delete(at);
  else filled.set(at, card);
  return { ok: true, state: stateOf(scene, filled, null, null) };
}

/** Whether a part names a tile or a box of the scene that is no place to fill: one it gives. */
function isGiven(scene: ChainScene, part: string): boolean {
  const [, name, n] = /^(tile|op|turn-op)-([1-9])$/.exec(part) ?? [];
  const count =
    name === "tile"
      ? scene.tiles.length
      : name === "op" || (name === "turn-op" && scene.turned !== null)
        ? scene.ops.length
        : 0;
  return Number(n) <= count;
}

function suppose(scene: Scene, state: State, value: unknown): Played<State> {
  if (!isObject(value) || Object.keys(value).length !== 1 || !Number.isSafeInteger(value.number)) {
    return refuse("not-a-move");
  }
  if (scene.mode !== "chain" || scene.suppose === null) return refuse("op-not-in-scene");
  const number = value.number as number;
  if (!supposable(scene, number)) return refuse("not-a-number");
  const filled = filledOf(scene, state);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), number) };
}

/**
 * The moves of a chain to try: each place with each card it takes, the one there taking it off; each
 * number supposed but the one there.
 */
function chainMoves(scene: ChainScene, state: State): { fills: Move[]; supposes: Move[] } {
  const supposed = supposedOf(scene, state);
  return {
    fills: scene.places.flatMap((place) =>
      scene.box
        .filter((card) => fits(place, card))
        .map((card) => ({ fill: { at: place.part, card } })),
    ),
    supposes: (scene.suppose ?? [])
      .filter((n) => n !== supposed)
      .map((number) => ({ suppose: { number } })),
  };
}

function chainMeets(scene: ChainScene, state: State): boolean {
  const { goal, told } = scene;
  if (goal === null) return false;
  const filled = filledOf(scene, state);
  if ("turned" in goal) {
    return (scene.turned ?? []).every(
      (box, i) =>
        box !== null || filled.get(turnedPart(i + 1)) === opText(opposite(told.ops[i] as Op)),
    );
  }
  if ("run" in goal) {
    return scene.places.every(
      (place) =>
        place.takes !== "number" ||
        filled.get(place.part) === told.tiles[Number(place.part.slice("tile-".length)) - 1],
    );
  }
  const part = "tile" in goal ? goal.tile : goal.op;
  const answer = answerOf(scene);
  const there = filled.get(part);
  return there === undefined ? chosenOf(scene, state) === answer : there === answer;
}

function chainAsks(scene: ChainScene): Ask<State> {
  const answer = answerOf(scene);
  if (answer === null) return { key: "fewest" };
  const witness: { readonly [member: string]: Json } = {
    tiles: [...scene.told.tiles],
    ops: [...scene.told.ops],
  };
  // An operation's key is its signed number, -3 for "-3", which a task's option writes; a box that
  // multiplies, divides, doubles or halves has none, so its key is its card's part, which an option names.
  const op = typeof answer === "number" ? answer : (opOf(answer) as Op);
  if (typeof op === "string") return { key: "parts", parts: [cardPart(op)], witness };
  return { key: "value", value: op, witness };
}

/**
 * The kind expr with its limits of states and of work. It refuses what is no move, not-a-move, and
 * a move of another scene's — a fill, a supposition, a put or a hop where the scene has none —,
 * op-not-in-scene. A fill refuses a part of no tile or box of the scene, no-place, and one the
 * scene gives, given; a card the box lacks, not-in-box; and a number on a box or an operation on a
 * tile, wrong-card; it lets the card chosen go. A choice refuses a card the box lacks, not-in-box,
 * and lets the card chosen go when chosen again. A supposition refuses a number that is none of the
 * fork's, not-a-number; the same number again leaves the state, and any other move clears it. A put
 * refuses a thing the box lacks, not-in-box, and any thing once every row is written whole,
 * written; a hop past the most hops, too-far. With a letter, playLetter names what it refuses.
 */
export function exprKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start(scene: Scene): State {
      if (scene.mode === "chain") return stateOf(scene, new Map(), null, null);
      if (scene.mode === "letter") return letterStart(scene);
      return scene.mode === "rules" ? { rows: [], chosen: null } : { hops: 0, chosen: null };
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
      if (scene.mode === "letter") return playLetter(scene, state as LetterState, m);
      if (["name", "add", "build"].some((name) => name in m)) return refuse("op-not-in-scene");
      if ("fill" in m) return fill(scene, state, m.fill);
      if ("choose" in m) {
        if (!isCard(m.choose)) return refuse("not-a-move");
        if (!(scene.choices as readonly Card[]).includes(m.choose)) return refuse("not-in-box");
        const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
        return { ok: true, state: withChosen(scene, state, chosen) };
      }
      if ("suppose" in m) return suppose(scene, state, m.suppose);
      if ("put" in m) {
        const p = m.put;
        if (!isObject(p) || Object.keys(p).length !== 1 || typeof p.thing !== "string") {
          return refuse("not-a-move");
        }
        if (scene.mode !== "rules") return refuse("op-not-in-scene");
        return put(scene, state as RulesState, p.thing, chosenOf(scene, state) as string | null);
      }
      if ("hop" in m) {
        if (!isObject(m.hop) || Object.keys(m.hop).length !== 0) return refuse("not-a-move");
        if (scene.mode !== "walk") return refuse("op-not-in-scene");
        const hops = hopsOf(state as HopState);
        if (hops >= maxHops) return refuse("too-far");
        return {
          ok: true,
          state: { hops: hops + 1, chosen: chosenOf(scene, state) as string | null },
        };
      }
      return refuse("not-a-move");
    },

    // With a letter, its own. Of a chain, each place in order with each card of the box it takes, the
    // one there taking it off, and each number supposed but the one there; of rule cards, the thing
    // the cards put next; of a walk, a hop; then each card or thing of the box chosen.
    moves(scene: Scene, state: State): readonly Move[] {
      if (scene.mode === "letter") return letterMoves(scene, state as LetterState);
      const chosen: Move[] = scene.choices.map((card) => ({ choose: card }));
      if (scene.mode === "chain") {
        const { fills, supposes } = chainMoves(scene, state);
        return [...fills, ...chosen, ...supposes];
      }
      if (scene.mode === "rules") {
        const thing = rightPut(scene, state as RulesState);
        return thing === null ? chosen : [{ put: { thing } }, ...chosen];
      }
      return hopsOf(state as HopState) < maxHops ? [{ hop: {} }, ...chosen] : chosen;
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (scene.mode === "letter") return letterMeets(scene, state as LetterState);
      const chosen = chosenOf(scene, state) as string | null;
      if (scene.mode === "chain") return chainMeets(scene, state);
      if (scene.mode === "rules") return rulesMeets(scene, state as RulesState, chosen);
      return walkMeets(scene, state as HopState, chosen);
    },

    asks(scene: Scene): Ask<State> {
      if (scene.mode === "chain") return chainAsks(scene);
      if (scene.mode === "letter") return letterAsks(scene) as Ask<State>;
      return (scene.mode === "rules" ? rulesAsks(scene) : walkAsks(scene)) as Ask<State>;
    },
  };
}
