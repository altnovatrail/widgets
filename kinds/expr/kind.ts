// The kind expr: a number machine, a chain of tiles and boxes from the left, each box adding or
// taking away a number. A learner puts a card of Pip's box on a place the scene leaves to fill — a
// number on a tile, an operation on a box asked or on a box of the machine turned round —, fill,
// and chooses a card with no place chosen, choose; where the scene names the supposition, a fork's
// option lays a number in the tile in and runs it through the boxes, suppose, which no tap makes
// and the next move clears. A goal asks the number of the tile asked or what the box asked does,
// read off the scene with no search, a state meeting it where that place holds the answer or, with
// nothing put there, its card is chosen; or the turned machine or every empty tile filled, its key
// the fewest moves. The state graph is every way of filling the places, with the card chosen and
// the number supposed, which the search core lays and holds within the kind's limits, so that a
// hint leads to the answer from wherever the learner is.
import { isObject } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read } from "../../cores/kind.js";
import {
  type Card,
  isNumber,
  maxNumber,
  minNumber,
  opOf,
  opText,
  type Run,
  runOf,
  turnedPart,
} from "./chain.js";
import { answerOf, type Place, readScene, type Scene } from "./scene.js";

export type { Scene } from "./scene.js";

/**
 * The cards put on places, by the places' parts in the order of the scene's places to fill; the
 * card chosen, or null; on a scene that names the supposition, the number supposed in the tile in,
 * or null.
 */
export type State = {
  readonly filled: { readonly [part: string]: Card };
  readonly chosen: Card | null;
  readonly supposed?: number | null;
};

/**
 * A card put on a place, a tap on the place and then on the card; a tap on a card with no place
 * chosen; or a number supposed in the tile in, which no tap of a learner makes.
 */
export type Move =
  | { readonly fill: { readonly at: string; readonly card: Card } }
  | { readonly choose: Card }
  | { readonly suppose: { readonly number: number } };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** Whether a card is one a place takes: a number on a tile, an operation on a box. */
const fits = (place: Place, card: Card): boolean =>
  place.takes === "number" ? typeof card === "number" : typeof card === "string";

/**
 * The cards put on places in a state. A state reported from outside the kind may hold anything
 * under "filled": a member that names no place to fill, or a card the box lacks or the place does
 * not take, counts as none.
 */
export function filledOf(scene: Scene, state: State): ReadonlyMap<string, Card> {
  const filled = new Map<string, Card>();
  const value: unknown = isObject(state) ? state.filled : undefined;
  if (!isObject(value)) return filled;
  for (const place of scene.places) {
    const card = value[place.part] as Card;
    if (scene.box.includes(card) && fits(place, card)) filled.set(place.part, card);
  }
  return filled;
}

/** The card a state holds chosen; one the box lacks counts as none. */
export function chosenOf(scene: Scene, state: State): Card | null {
  const chosen: unknown = isObject(state) ? state.chosen : null;
  return scene.box.includes(chosen as Card) ? (chosen as Card) : null;
}

/** The number a state holds supposed, on a scene that names the supposition; else null. */
function supposedOf(scene: Scene, state: State): number | null {
  const supposed: unknown = isObject(state) ? state.supposed : null;
  return scene.suppose && typeof supposed === "number" && isNumber(supposed) ? supposed : null;
}

/** A state of the scene, its fills in the order of the places, the supposition where it lays one. */
function stateOf(
  scene: Scene,
  filled: ReadonlyMap<string, Card>,
  chosen: Card | null,
  supposed: number | null,
): State {
  const json: Record<string, Card> = {};
  for (const { part } of scene.places) {
    const card = filled.get(part);
    if (card !== undefined) json[part] = card;
  }
  return { filled: json, chosen, ...(scene.suppose ? { supposed } : {}) };
}

/**
 * The supposition the panel lays: the number in the tile in, run through the boxes, each tile's
 * number faded, and the part it breaks at ringed; null where nothing is supposed.
 */
export function supposition(
  scene: Scene,
  state: State,
): (Run & { readonly number: number }) | null {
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
  const { at, card } = value;
  const place = scene.places.find((p) => p.part === at);
  if (place === undefined) return refuse(isGiven(scene, at) ? "given" : "no-place");
  if (!scene.box.includes(card)) return refuse("not-in-box");
  if (!fits(place, card)) return refuse("wrong-card");
  const filled = new Map(filledOf(scene, state)).set(at, card);
  return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), null) };
}

/** Whether a part names a tile or a box of the scene that is no place to fill: one it gives. */
function isGiven(scene: Scene, part: string): boolean {
  const [, name, n] = /^(tile|op|turn-op)-([1-9])$/.exec(part) ?? [];
  const count =
    name === "tile"
      ? scene.tiles.length
      : name === "op" || (name === "turn-op" && scene.turned !== null)
        ? scene.ops.length
        : 0;
  return Number(n) <= count;
}

/**
 * The kind expr with its limits of states and of work. It refuses what is no move, not-a-move. A
 * fill refuses a part of no tile or box of the scene, no-place, and one the scene gives, given; a
 * card the box lacks, not-in-box; and a number on a box or an operation on a tile, wrong-card. A
 * choice refuses a card the box lacks, not-in-box, and lets the card chosen go when chosen again.
 * A supposition refuses a scene that names none, op-not-in-scene, and a number past 0 to 20,
 * not-a-number; the same number again leaves the state, and any other move clears it.
 */
export function exprKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read: (input: unknown): Read<Scene> => readScene(input),

    start: (scene: Scene): State => stateOf(scene, new Map(), null, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play(scene: Scene, state: State, move: Move): Played<State> {
      const m: unknown = move;
      if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
      if ("fill" in m) return fill(scene, state, m.fill);
      if ("choose" in m) {
        if (!isCard(m.choose)) return refuse("not-a-move");
        if (!scene.box.includes(m.choose)) return refuse("not-in-box");
        const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
        return { ok: true, state: stateOf(scene, filledOf(scene, state), chosen, null) };
      }
      if ("suppose" in m) {
        const s = m.suppose;
        if (!isObject(s) || Object.keys(s).length !== 1 || !Number.isSafeInteger(s.number)) {
          return refuse("not-a-move");
        }
        if (!scene.suppose) return refuse("op-not-in-scene");
        const number = s.number as number;
        if (!isNumber(number)) return refuse("not-a-number");
        const filled = filledOf(scene, state);
        return { ok: true, state: stateOf(scene, filled, chosenOf(scene, state), number) };
      }
      return refuse("not-a-move");
    },

    // Each place to fill in order, with each card of the box it takes but the one there; each card
    // chosen; each number supposed but the one there.
    moves(scene: Scene, state: State): readonly Move[] {
      const filled = filledOf(scene, state);
      const supposed = supposedOf(scene, state);
      const numbers = Array.from({ length: maxNumber - minNumber + 1 }, (_, i) => minNumber + i);
      return [
        ...scene.places.flatMap((place) =>
          scene.box
            .filter((card) => fits(place, card) && filled.get(place.part) !== card)
            .map((card) => ({ fill: { at: place.part, card } })),
        ),
        ...scene.box.map((card) => ({ choose: card })),
        ...(scene.suppose
          ? numbers.filter((n) => n !== supposed).map((number) => ({ suppose: { number } }))
          : []),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      const { goal, told } = scene;
      if (goal === null) return false;
      const filled = filledOf(scene, state);
      if ("turned" in goal) {
        return (scene.turned ?? []).every(
          (box, i) =>
            box !== null || filled.get(turnedPart(i + 1)) === opText(-(told.ops[i] as number)),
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
    },

    asks(scene: Scene): Ask<State> {
      const answer = answerOf(scene);
      if (answer === null) return { key: "fewest" };
      const witness: { readonly [member: string]: Json } = {
        tiles: [...scene.told.tiles],
        ops: [...scene.told.ops],
      };
      // An operation's key is its signed number, -3 for "-3", which a task's option writes.
      const value = typeof answer === "number" ? answer : (opOf(answer) as number);
      return { key: "value", value, witness };
    },
  };
}
