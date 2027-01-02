// The kind tree, in its mode of ways: choices step by step, a branch for each. A learner taps a
// node laid and not grown, grow, and its children are laid, the next level's things, the group's
// things its branch lacks or the places a road leads on to, on a scene that names the nodes that
// grow those alone; or taps an option of those the scene lays, choose, the guess of a riddle or the
// answer of a task, another tap moving the choice and a tap on the option chosen letting it go. A
// fork's option grows every node of one group at once in an order it names, grow-all, laying the
// tree anew in that order. Nothing folds a node: undo is the shell's, and the state holds the order
// and every node grown, so undo brings back the tree as it stood. A goal asks how many ways there
// are, the statement's rules kept, read off the scene whatever a move reaches, met where the option
// chosen is that number; the one way a picture misses, read off it too, met where the option chosen
// shows that way; or the tree grown, whole or every node the scene lets grow, the fewest taps that
// grow it. In the mode of coins a tap on a coin or a kind of the strip takes one of its value to
// the tray, take, and a tap on a kind puts its value on the hidden coins, guess; the goal asks the
// fewest coins that pay a price exactly, the fewest taps the search finds, or, read off the scene,
// the hidden coins' value, the money of the holders, the holder of the most or the least, a
// difference or change, met where the option chosen answers; change, with no option chosen, met too
// by the tray, its coins, none of the holder paid, added to the price making the money paid. How
// many ways pay a price is read off the scene too, and met by the option chosen or by the table: a
// tap keeps the tray's payment as a line of it, keep, refused where it is not the price or stands
// already. A fork's option lays a line on the tray, suppose, whether or not the scene can pay it.
// Two modes more have rules of their own: the places whose choices multiply, one branch drawn for
// all like it, kinds/tree/choicesPlay.ts, and a table of matches, kinds/tree/matchesPlay.ts. The
// modes of equal cases stand beside this kind, in kinds/tree/cases.ts.
import { isObject, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import type { CasesClaim, CasesMove, CasesState } from "./casesForms.js";
import { type Claim, claimed, waysIn } from "./choices.js";
import {
  type ChoicesScene,
  claimEnds,
  claimOf,
  frameSame,
  inPlaces,
  openNext,
  type PlacesPlayed,
  placesHeld,
  placesMeet,
  placesState,
} from "./choicesPlay.js";
import {
  biggestFirst,
  type Coins,
  type CoinsGoal,
  coinAt,
  counted,
  countOf,
  HIDDEN,
  hiddenValue,
  holderPart,
  isCounted,
  kindAt,
  paidBy,
  STRIP,
  type Taken,
  takeable,
  takenCount,
  takenJson,
  takenOf,
} from "./coins.js";
import type { Results } from "./matches.js";
import {
  inMatches,
  isFilled,
  lay,
  type MatchesScene,
  matchesAnswer,
  resultsJson,
  stillToTurn,
  tableIn,
  turn,
} from "./matchesPlay.js";
import { readMatchesScene, readPlacesScene } from "./otherScenes.js";
import {
  byUnits,
  drawable,
  type Node,
  type Option,
  type Order,
  orderNames,
  readScene,
  type Scene as SceneRead,
  waysOf,
} from "./scene.js";
import {
  coinsIn,
  isSupposed,
  keptOf,
  keptWith,
  kindsOf,
  type Line,
  lineOf,
  maxWays,
  sameLine,
  waysToPay,
} from "./table.js";

/**
 * A scene of tree as the kind reads it, with the count of ways its goal asks, or the number its
 * goal of coins reads off the scene, or the leaf of the one way its picture misses, or the holder
 * of the most or the least money, by its part, and the witness that shows it; and, where the scene
 * lays options, the one that answers — whose ID is the count or the number, or the holder's ID, or
 * whose picture shows the way missing. Null each where the goal asks none, the option where the
 * scene lays none. And the ways to pay where the goal of coins asks them, in the table's order;
 * none else. And the tables of matches the goal goes by, where the points of teams are told: the one
 * that tells the points asked, or every one that meets a table to fill.
 */
export type Scene = SceneRead & {
  readonly count: number | null;
  readonly missing: string | null;
  readonly holder: string | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
  readonly payments: readonly Line[];
  readonly tables: readonly Results[];
};

/** Whether an option's picture shows a leaf's way: its things, in their order where a way is a list. */
function shows(scene: SceneRead, option: Option, leaf: string): boolean {
  const branch = scene.trees.any.get(leaf)?.branch ?? [];
  const things = option.things ?? [];
  const sorted = (list: readonly string[]) =>
    scene.group?.ways === "lists" ? list.join(".") : [...list].sort(byUnits).join(".");
  return sorted(things) === sorted(branch);
}

/**
 * The one way the ways shown miss, and the option that shows it: each way shown a way the tree
 * counts, every one of them but one; and, where the scene lays options, one alone showing it.
 */
function missingOf(
  scene: SceneRead,
  shown: readonly string[],
  ways: readonly string[],
  joined: ReadonlyMap<string, string>,
):
  | { readonly ok: true; readonly found: { missing: string; answering: string | null } }
  | { readonly ok: false; readonly errors: SceneError[] } {
  const path = "/goal/ways/shown";
  const errors: SceneError[] = shown.flatMap((id, i) => {
    if (ways.includes(id)) return [];
    const first = joined.get(id);
    const message =
      first === undefined ? "a way the tree counts" : `a way the tree counts, by its leaf ${first}`;
    return [{ path: pointer(path, i), message }];
  });
  const lacking = ways.filter((id) => !shown.includes(id));
  const missing = lacking[0];
  if (errors.length > 0 || missing === undefined || lacking.length > 1) {
    return {
      ok: false,
      errors: errors.length > 0 ? errors : [{ path, message: "every way the tree counts but one" }],
    };
  }
  const showing = scene.options?.filter((option) => shows(scene, option, missing)) ?? [];
  if (scene.options !== null && showing.length !== 1) {
    return {
      ok: false,
      errors: [
        { path: "/options", message: "one option alone whose picture shows the way missing" },
      ],
    };
  }
  return { ok: true, found: { missing, answering: showing[0]?.id ?? null } };
}

/**
 * The nodes grown, sorted by UTF-16 code units, where the scene plays grow or grow-all; the order
 * the tree is laid in, where it plays grow-all; the coins taken, where it plays take; the value on
 * the hidden coins, or null, where it plays guess; the payments kept, lines of the table in its
 * order, where it plays keep; the line supposed on the tray, or null, where it plays suppose; the
 * option chosen, by its ID, or null, where it plays choose. Of places, how many stand open, whether
 * the ends of one set are framed, and how a fork's option counts them, or null; of matches, the
 * results of those the statement does not tell, by their parts. Of equal cases, what
 * kinds/tree/casesForms.ts says.
 */
export type State = Omit<CasesState, "supposed"> & {
  readonly grown?: readonly string[];
  readonly order?: Order;
  readonly taken?: { readonly [holder: string]: readonly number[] };
  readonly kept?: readonly Line[];
  readonly supposed?: Line | Claim | CasesClaim | null;
  readonly guess?: number | null;
  readonly open?: number;
  readonly same?: boolean;
  readonly results?: { readonly [match: string]: string };
  readonly chosen?: string | null;
};

/**
 * A tap on a node, by its ID; every node of one group grown in an order, the scene's where it names
 * none; a tap on a coin or a kind of the strip, by its part; a value put on the hidden coins; the
 * tray's payment kept as a line of the table; a line laid on the tray, or a way to count the ends of
 * the places, as a fork's option has it; the next place opened; the ends of one set framed; a match,
 * by a cell of it, given its next result; a table of matches laid whole, by its results; or a tap on
 * an option, by its ID; or a move of equal cases, as kinds/tree/casesForms.ts has them.
 */
export type Move =
  | CasesMove
  | { readonly grow: string }
  | { readonly "grow-all": { readonly order?: Order } }
  | { readonly take: string }
  | { readonly guess: number }
  | { readonly keep: true }
  | { readonly suppose: Line | Claim | CasesClaim }
  | { readonly open: true }
  | { readonly same: true }
  | { readonly turn: string }
  | { readonly lay: { readonly [match: string]: string } }
  | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The tree in an order. */
const treeIn = (scene: SceneRead, order: Order): ReadonlyMap<string, Node> => scene.trees[order];

/**
 * Whether a list of nodes is one the taps reach in the tree: each a node with children, its parent
 * grown, and among those that may stand grown, where the scene's moves leave some undrawn.
 */
const reached = (
  nodes: ReadonlyMap<string, Node>,
  value: readonly unknown[],
  may: ReadonlySet<string> | null,
): boolean => {
  const grown = new Set<unknown>(value);
  return value.every((id) => {
    const node = typeof id === "string" ? nodes.get(id) : undefined;
    return (
      node !== undefined &&
      node.children.length > 0 &&
      (may === null || may.has(node.id)) &&
      (node.parent === null || grown.has(node.parent))
    );
  });
};

/**
 * The order and the nodes a state holds grown; from outside, an order the scene does not play
 * grow-all for, or none of the orders, counts as the scene's, and a list no taps reach in that
 * order — no list of text, or a node the tree lacks, a leaf, one whose parent is not grown, or one
 * the scene's moves never grow — as the scene's start, its order with it.
 */
function positionOf(
  scene: SceneRead,
  state: State,
): { readonly order: Order; readonly grown: ReadonlySet<string> } {
  const at: unknown = isObject(state) ? state.order : undefined;
  const order =
    scene.growAll && (orderNames as readonly unknown[]).includes(at) ? (at as Order) : scene.order;
  const value: unknown = isObject(state) ? state.grown : undefined;
  return Array.isArray(value) && reached(treeIn(scene, order), value, drawable(scene))
    ? { order, grown: new Set(value as string[]) }
    : { order: scene.order, grown: new Set(scene.grown) };
}

/** The nodes a state holds grown, as positionOf reads them. */
export const grownOf = (scene: SceneRead, state: State): ReadonlySet<string> =>
  positionOf(scene, state).grown;

/** The order a state lays the tree in, as positionOf reads it. */
export const orderOf = (scene: SceneRead, state: State): Order => positionOf(scene, state).order;

/** The option a state holds chosen; one the scene does not lay counts as none. */
export function chosenOf(scene: SceneRead, state: State): string | null {
  const value: unknown = isObject(state) ? state.chosen : undefined;
  return typeof value === "string" && scene.options?.some((option) => option.id === value) === true
    ? value
    : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: SceneRead,
  order: Order,
  grown: ReadonlySet<string>,
  chosen: string | null,
): State => ({
  ...(scene.grow || scene.growAll ? { grown: [...grown].sort(byUnits) } : {}),
  ...(scene.growAll ? { order } : {}),
  ...(scene.choose ? { chosen } : {}),
});

/**
 * Every node with children of the tree in an order that may stand grown: the tree grown whole, or as
 * far as the scene lets it grow.
 */
export function wholeIn(scene: SceneRead, order: Order): string[] {
  const may = drawable(scene);
  return [...treeIn(scene, order).values()]
    .filter((node) => node.children.length > 0 && (may === null || may.has(node.id)))
    .map((n) => n.id);
}

/** Whether every node with children that may stand grown is, in the tree's order. */
const whole = (scene: SceneRead, order: Order, grown: ReadonlySet<string>): boolean =>
  wholeIn(scene, order).every((id) => grown.has(id));

/** Whether grow may grow a node: any, or, where the scene names them, one of those it names. */
export const mayGrow = (scene: Pick<SceneRead, "grows">, id: string): boolean =>
  scene.grows === null || scene.grows.includes(id);

function grow(scene: SceneRead, state: State, id: unknown): Played<State> {
  if (!scene.grow) return refuse("op-not-in-scene");
  if (typeof id !== "string") return refuse("not-a-move");
  const { order, grown } = positionOf(scene, state);
  const node = treeIn(scene, order).get(id);
  if (node === undefined || (node.parent !== null && !grown.has(node.parent))) {
    return refuse("no-node");
  }
  if (grown.has(id)) return refuse("grown");
  if (node.children.length === 0) return refuse("leaf");
  if (!mayGrow(scene, id)) return refuse("closed");
  return {
    ok: true,
    state: stateOf(scene, order, new Set([...grown, id]), chosenOf(scene, state)),
  };
}

/**
 * Every node grown in the order named, the scene's where none is: the tree laid anew in it,
 * whatever was grown before. Refused where the tree stands so already, grown, and an order the kind
 * lacks, no-order.
 */
function growAll(scene: SceneRead, state: State, value: unknown): Played<State> {
  if (!scene.growAll) return refuse("op-not-in-scene");
  if (!isObject(value) || Object.keys(value).some((name) => name !== "order")) {
    return refuse("not-a-move");
  }
  if (value.order !== undefined && typeof value.order !== "string") return refuse("not-a-move");
  const order = value.order ?? scene.order;
  if (!(orderNames as readonly string[]).includes(order)) return refuse("no-order");
  const at = positionOf(scene, state);
  const all = wholeIn(scene, order as Order);
  if (at.order === order && whole(scene, at.order, at.grown)) return refuse("grown");
  return { ok: true, state: stateOf(scene, order as Order, new Set(all), chosenOf(scene, state)) };
}

/** What a state of coins holds, whatever the scene plays. */
interface Held {
  readonly taken: Taken;
  readonly kept: readonly Line[];
  readonly supposed: Line | null;
  readonly guessed: number | null;
  readonly chosen: string | null;
}

/** The state of coins as the scene gives it: nothing taken, kept, supposed, tried or chosen. */
const NOTHING_HELD: Held = {
  taken: new Map(),
  kept: [],
  supposed: null,
  guessed: null,
  chosen: null,
};

/**
 * A state of coins: the coins taken where the scene plays take, the ways kept where it plays keep,
 * the line supposed where it plays suppose, the guess where it plays guess, the option where it
 * plays choose.
 */
const coinsStateOf = (scene: SceneRead, coins: Coins, held: Held): State => ({
  ...(scene.take ? { taken: takenJson(coins, held.taken) } : {}),
  ...(scene.keep ? { kept: held.kept } : {}),
  ...(scene.suppose ? { supposed: held.supposed } : {}),
  ...(scene.guess ? { guess: held.guessed } : {}),
  ...(scene.choose ? { chosen: held.chosen } : {}),
});

/** The coins a state holds taken, as takenOf of kinds/tree/coins.ts reads them. */
export const takenIn = (coins: Coins, state: State): Taken =>
  takenOf(coins, isObject(state) ? state.taken : undefined);

/** The value a state puts on the hidden coins; one the strip lacks, or a scene with no guess, none. */
export function guessOf(scene: SceneRead, state: State): number | null {
  const value: unknown = isObject(state) ? state.guess : undefined;
  return scene.guess && typeof value === "number" && scene.coins?.strip?.includes(value) === true
    ? value
    : null;
}

/** The ways a state holds kept, in the table's order; none on a scene that plays no keep. */
export const keptIn = (scene: Scene, state: State): readonly Line[] =>
  scene.keep ? keptOf(scene.payments, isObject(state) ? state.kept : undefined) : [];

/**
 * The line a state supposes on the tray; none where the scene plays no suppose, where the tray
 * holds coins taken, or where it is no line of the scene's kinds the tray has slots for.
 */
export function supposedOf(scene: SceneRead, state: State): Line | null {
  const { coins } = scene;
  if (!scene.suppose || coins === null) return null;
  const value: unknown = isObject(state) ? state.supposed : undefined;
  return isSupposed(coins, value) && takenCount(takenIn(coins, state)) === 0 ? value : null;
}

/** A state of coins the same but for the members given. */
const coinsNext = (
  scene: Scene,
  coins: Coins,
  state: State,
  next: Partial<Held>,
): Played<State> => ({
  ok: true,
  state: coinsStateOf(scene, coins, {
    taken: takenIn(coins, state),
    kept: keptIn(scene, state),
    supposed: supposedOf(scene, state),
    guessed: guessOf(scene, state),
    chosen: chosenOf(scene, state),
    ...next,
  }),
});

/**
 * One coin of a value taken to the tray: from its holder, by a tap on any coin of that value there,
 * or from the strip, by a tap on its kind. Refused where the part is no coin of a holder and no
 * kind of the strip, no-part; where the coin is hidden, hidden; where every coin of its value in
 * its holder is taken, taken; and where the tray's slots are all full, full. A line supposed on the
 * tray is let go first.
 */
function take(scene: Scene, state: State, part: unknown): Played<State> {
  const coins = scene.coins;
  if (!scene.take || coins === null) return refuse("op-not-in-scene");
  if (typeof part !== "string") return refuse("not-a-move");
  const kind = kindAt(coins, part);
  const coin = coinAt(coins, part);
  if (coin === null && kind === null) return refuse("no-part");
  if (coin?.value === HIDDEN) return refuse("hidden");
  const taken = takenIn(coins, state);
  const from = coin === null ? STRIP : coin.holder.id;
  const value = (coin === null ? kind : coin.value) as number;
  const list = taken.get(from) ?? [];
  if (coin !== null && countOf(list, value) >= countOf(coin.holder.coins, value)) {
    return refuse("taken");
  }
  if (coins.tray !== null && takenCount(taken) >= coins.tray) return refuse("full");
  const next = new Map(taken).set(from, [...list, value].sort(biggestFirst));
  return coinsNext(scene, coins, state, { taken: next, supposed: null });
}

/** The price a goal of coins names; null where the goal names none. */
const priceOf = (scene: Scene): number | null =>
  scene.goal?.coins === undefined ? null : scene.goal.price;

/**
 * The tray's payment kept as a line of the table, which holds its lines in its own order, and the
 * tray emptied. Refused where the coins taken do not make the price, not-price, a line supposed
 * being none taken; and where the table holds the way already, whatever coins of a value made it,
 * kept.
 */
function keep(scene: Scene, state: State, value: unknown): Played<State> {
  const coins = scene.coins;
  if (!scene.keep || coins === null) return refuse("op-not-in-scene");
  if (value !== true) return refuse("not-a-move");
  const taken = takenIn(coins, state);
  if (paidBy(taken) !== priceOf(scene)) return refuse("not-price");
  const line = lineOf(kindsOf(coins), taken);
  const kept = keptIn(scene, state);
  if (kept.some((other) => sameLine(other, line))) return refuse("kept");
  return coinsNext(scene, coins, state, {
    taken: new Map(),
    kept: keptWith(kept, line),
    supposed: null,
  });
}

/**
 * A line laid on the tray in place of what lies there, as a fork's option supposes a way, one the
 * holders lack the coins for too; the line on it already let go. Refused where it is no line of the
 * scene's kinds, one coin at least and no more than the tray's slots, no-line.
 */
function suppose(scene: Scene, state: State, value: unknown): Played<State> {
  const coins = scene.coins;
  if (!scene.suppose || coins === null) return refuse("op-not-in-scene");
  if (!Array.isArray(value)) return refuse("not-a-move");
  if (!isSupposed(coins, value)) return refuse("no-line");
  const before = supposedOf(scene, state);
  const again = before !== null && sameLine(before, value);
  return coinsNext(scene, coins, state, { taken: new Map(), supposed: again ? null : [...value] });
}

/**
 * A kind of the strip put on every hidden coin, the guess before let go; the kind on them already
 * let go, as an option chosen is. Refused where the value is no kind of the strip, not-in-strip.
 */
function guess(scene: Scene, state: State, value: unknown): Played<State> {
  const coins = scene.coins;
  if (!scene.guess || coins === null) return refuse("op-not-in-scene");
  if (typeof value !== "number") return refuse("not-a-move");
  if (coins.strip?.includes(value) !== true) return refuse("not-in-strip");
  return coinsNext(scene, coins, state, {
    guessed: guessOf(scene, state) === value ? null : value,
  });
}

/**
 * A scene whose goal asks the hidden coins' value: the value, read off the scene, its witness the
 * counting up from what the coins shown are worth to the money, and the option whose ID is the
 * value. Refused where no value alike makes the money, where the scene plays guess and the strip
 * lacks the value, and where it lays options none of which is the value.
 */
function hiddenOf(scene: Scene, coins: Coins, money: number): Read<Scene> {
  const found = hiddenValue(coins, money);
  if (found === null) {
    const message = `hidden coins alike, each a coin's value, that make ${money} with the coins shown`;
    return { ok: false, errors: [{ path: "/goal/coins", message }] };
  }
  const errors: SceneError[] = [];
  if (scene.guess && coins.strip?.includes(found.value) !== true) {
    errors.push({ path: "/coins/strip", message: "the hidden coins' value among the kinds" });
  }
  const answering = scene.options?.find((option) => option.id === String(found.value)) ?? null;
  if (scene.options !== null && answering === null) {
    errors.push({ path: "/options", message: "an option whose ID is the value, in figures" });
  }
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    scene: {
      ...scene,
      count: found.value,
      witness: { counting: [...found.counting] },
      answering: answering?.id ?? null,
    },
  };
}

/**
 * A scene whose goal is read off the holders' coins: the number it asks, or the holder of the most
 * or the least by its part, its witness, and the option that answers — whose ID is the number in
 * figures, or the holder's ID. Refused where the goal is no question, as counted of
 * kinds/tree/coins.ts says, and where the scene lays options none of which answers.
 */
function countedOf(scene: Scene, coins: Coins, goal: CoinsGoal): Read<Scene> {
  const found = counted(coins, goal);
  if (!found.ok) return found;
  if (goal.coins === "change" && found.value === 0 && scene.take && scene.options === null) {
    const message = "coins paid that make more than the price, where the tray gives the change";
    return { ok: false, errors: [{ path: "/goal/coins", message }] };
  }
  const id = found.holder ?? String(found.value);
  const answering = scene.options?.find((option) => option.id === id) ?? null;
  if (scene.options !== null && answering === null) {
    const message =
      found.holder === null
        ? "an option whose ID is the value, in figures"
        : "an option whose ID is the holder's";
    return { ok: false, errors: [{ path: "/options", message }] };
  }
  return {
    ok: true,
    scene: {
      ...scene,
      count: found.value,
      holder: found.holder === null ? null : holderPart(found.holder),
      witness: found.witness,
      answering: answering?.id ?? null,
    },
  };
}

/**
 * A scene whose goal asks how many ways pay the price: the count, read off the scene, whatever the
 * tray and the moves reach, its witness the kinds of coins and every way, a line each in the
 * table's order; and the option whose ID is the count. Refused where no way pays the price, or more
 * than maxWays do; where the tray lacks a slot for a way, or the table a line for one, which would
 * leave the count no state shows; and where the scene lays options none of which is the count.
 */
function paidWays(scene: Scene, coins: Coins, price: number): Read<Scene> {
  const ways = waysToPay(coins, price);
  if (ways === null || ways.length === 0) {
    const message = `a price of 1 to ${maxWays} ways to pay with the scene's coins`;
    return { ok: false, errors: [{ path: "/goal/coins", message }] };
  }
  const errors: SceneError[] = [];
  if (coins.tray !== null && ways.some((way) => coinsIn(way) > (coins.tray as number))) {
    errors.push({ path: "/coins/tray", message: "a slot for each coin of every way" });
  }
  if (coins.table !== null && ways.length > coins.table) {
    errors.push({ path: "/coins/table", message: "a line for every way" });
  }
  const answering = scene.options?.find((option) => option.id === String(ways.length)) ?? null;
  if (scene.options !== null && answering === null) {
    errors.push({ path: "/options", message: "an option whose ID is the count, in figures" });
  }
  if (errors.length > 0) return { ok: false, errors };
  return {
    ok: true,
    scene: {
      ...scene,
      count: ways.length,
      witness: { coins: kindsOf(coins), ways },
      answering: answering?.id ?? null,
      payments: ways,
    },
  };
}

/**
 * Whether the solver tries a tap on a coin where the scene plays keep: while the tray stays within
 * the price, since past it no way is paid and no move gives a coin back.
 */
function withinPrice(scene: Scene, coins: Coins, taken: Taken, part: string): boolean {
  if (!scene.keep) return true;
  const value = kindAt(coins, part) ?? coinAt(coins, part)?.value;
  return paidBy(taken) + (value as number) <= (priceOf(scene) as number);
}

/**
 * Whether the solver tries to keep the tray's payment: where it is the next way of the table after
 * those kept, so that the lines come in one order and a scene of n ways has n + 1 sets of them, not
 * one for each choice of them.
 */
function keepsNext(scene: Scene, coins: Coins, state: State, taken: Taken): boolean {
  if (!scene.keep) return false;
  const next = scene.payments[keptIn(scene, state).length];
  return next !== undefined && sameLine(next, lineOf(kindsOf(coins), taken));
}

/** A move of the places, by what the state holds of them; none of a scene of another mode. */
function playPlaces(
  scene: ChoicesScene,
  state: State,
  m: { readonly [name: string]: unknown },
): Played<State> {
  const held = placesHeld(scene, state, chosenOf(scene, state));
  let next: PlacesPlayed = "op-not-in-scene";
  if (Object.hasOwn(m, "open")) next = openNext(scene, held, m.open);
  if (Object.hasOwn(m, "same")) next = frameSame(scene, held, m.same);
  if (Object.hasOwn(m, "suppose")) next = claimEnds(scene, held, m.suppose);
  if (typeof next === "string") return refuse(next);
  return { ok: true, state: placesState(scene, next) as State };
}

/** The state of a table of matches: its results where the scene plays a move on it, the option. */
const matchesState = (scene: MatchesScene, table: Results, chosen: string | null): State =>
  ({
    ...(scene.turn || scene.lay ? { results: resultsJson(scene.matches, table) } : {}),
    ...(scene.choose ? { chosen } : {}),
  }) as State;

/** A move of the matches on the table a state holds. */
function playMatches(
  scene: MatchesScene,
  state: State,
  m: { readonly [name: string]: unknown },
): Played<State> {
  const table = tableIn(scene, state);
  let next: Results | string = "op-not-in-scene";
  if (Object.hasOwn(m, "turn")) next = turn(scene, table, m.turn);
  if (Object.hasOwn(m, "lay")) next = lay(scene, m.lay);
  if (typeof next === "string") return refuse(next);
  return { ok: true, state: matchesState(scene, next, chosenOf(scene, state)) };
}

/** The moves of places and of matches, which no other mode plays. */
const OTHER_MOVES = ["open", "same", "turn", "lay"] as const;

function play(scene: Scene, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (inPlaces(scene) && Object.hasOwn(m, "suppose")) return playPlaces(scene, state, m);
  if (OTHER_MOVES.some((name) => Object.hasOwn(m, name))) {
    if (inPlaces(scene)) return playPlaces(scene, state, m);
    return inMatches(scene) ? playMatches(scene, state, m) : refuse("op-not-in-scene");
  }
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (Object.hasOwn(m, "grow-all")) return growAll(scene, state, m["grow-all"]);
  if (Object.hasOwn(m, "take")) return take(scene, state, m.take);
  if (Object.hasOwn(m, "guess")) return guess(scene, state, m.guess);
  if (Object.hasOwn(m, "keep")) return keep(scene, state, m.keep);
  if (Object.hasOwn(m, "suppose")) return suppose(scene, state, m.suppose);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  if (scene.coins !== null) return coinsNext(scene, scene.coins, state, { chosen });
  if (inPlaces(scene)) {
    return { ok: true, state: placesState(scene, placesHeld(scene, state, chosen)) as State };
  }
  if (inMatches(scene)) {
    return { ok: true, state: matchesState(scene, tableIn(scene, state), chosen) };
  }
  const { order, grown } = positionOf(scene, state);
  return { ok: true, state: stateOf(scene, order, grown, chosen) };
}

/** What a scene reads as before its goal is answered. */
export const UNANSWERED = {
  ...{ count: null, missing: null, holder: null, witness: null, answering: null },
  ...{ payments: [], tables: [] },
};

/**
 * A scene whose goal asks a number, with the option whose ID is it; refused where the scene lays
 * options none of which is.
 */
function numbered(scene: Scene): Read<Scene> {
  const answering = scene.options?.find((option) => option.id === String(scene.count)) ?? null;
  if (scene.count !== null && scene.options !== null && answering === null) {
    const message = "an option whose ID is the answer, in figures";
    return { ok: false, errors: [{ path: "/options", message }] };
  }
  return { ok: true, scene: { ...scene, answering: answering?.id ?? null } };
}

/**
 * A scene of places with what its goal reads off it: the ways, the ends or the orders of one set,
 * the choices of each place its witness; the places open and the frame are the search's.
 */
function placesAnswered(scene: Scene & ChoicesScene): Read<Scene> {
  const { goal, choices } = scene;
  if (goal?.choices === undefined || goal.choices === "open" || goal.choices === "same") {
    return { ok: true, scene };
  }
  const { orders } = choices;
  const count = { count: waysIn(choices), ends: claimed(choices, "ends"), orders }[goal.choices];
  const each = choices.places.map((place) => place.count);
  return numbered({ ...scene, count, witness: { choices: each, orders } });
}

/** A scene of a table of matches with what its goal reads off it, as matchesAnswer has it. */
function matchesAnswered(scene: Scene & MatchesScene): Read<Scene> {
  const found = matchesAnswer(scene);
  return found.ok ? numbered({ ...scene, ...found.scene }) : found;
}

/**
 * The kind tree with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a node the tree in the state's order lacks or has
 * not laid, no-node; one grown already, grown; a leaf, with nothing to grow, leaf; one the scene's
 * grows does not name, closed; every node grown where the tree in that order stands grown already,
 * grown; an order the kind lacks, no-order; a tap on an option the scene does not lay, no-option;
 * of coins, a part that is no coin of a holder and no kind of the strip, no-part, a hidden coin,
 * hidden, a value every coin of which in its holder is taken, taken, a tap with the tray full,
 * full, a guess the strip lacks, not-in-strip, a payment to keep that is not the price, not-price,
 * or that the table holds, kept, and a line supposed that is none of the scene's kinds or passes
 * the tray, no-line; of places, one more to open where every one stands open, open, the ends framed
 * before that, not-open, and a count the places cannot be claimed by, no-claim; of matches, a part
 * that is none, no-match, a result none of its teams gives, no-result, and a match whose result the
 * statement tells, told. As it reads, beyond the scene's own refusals, it refuses a count with options
 * none of which is the count; of the way missing, a way shown that the tree does not count, ways
 * shown that miss none or more than one, and options none or two of which show the way missing; and
 * of the hidden coins, a money no value alike makes with the coins shown, a strip a guess cannot
 * give it from, and options none of which is the value; of a goal read off the holders' coins, two
 * holders tied for the most or the least, a difference of no more money, coins paid short of the
 * price, a change of 0 that only the tray would give, and options none of which answers; and of the
 * ways to pay, a price none pays or more than maxWays do, a tray or a table too small for them, and
 * options none of which is their count.
 */
export function treeKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const given = isObject(input) ? input : {};
      let read: Read<SceneRead>;
      if (Object.hasOwn(given, "choices")) read = readPlacesScene(given);
      else if (Object.hasOwn(given, "matches")) read = readMatchesScene(given);
      else read = readScene(input);
      if (!read.ok) return read;
      const scene: Scene = { ...read.scene, ...UNANSWERED };
      if (inPlaces(scene)) return placesAnswered(scene);
      if (inMatches(scene)) return matchesAnswered(scene);
      const goal = scene.goal;
      if (goal?.coins === "missing" && scene.coins !== null) {
        return hiddenOf(scene, scene.coins, goal.price ?? 0);
      }
      if (goal?.coins !== undefined && isCounted(goal.coins) && scene.coins !== null) {
        return countedOf(scene, scene.coins, goal);
      }
      if (goal?.coins === "ways" && scene.coins !== null) {
        return paidWays(scene, scene.coins, goal.price ?? 0);
      }
      if (goal === null || goal.coins !== undefined || goal.ways === "grown") {
        return { ok: true, scene };
      }
      const { ways, joined, taken, missed } = waysOf(scene);
      const witness: { [member: string]: Json } = { ways };
      if (scene.group?.ways === "sets") witness.joined = Object.fromEntries(joined);
      if (scene.rules.length > 0) witness.taken = Object.fromEntries(taken);
      if (scene.roads !== null) witness.missed = Object.fromEntries(missed);
      if (goal.ways === "missing") {
        const answer = missingOf(scene, goal.shown ?? [], ways, joined);
        if (!answer.ok) return answer;
        return { ok: true, scene: { ...scene, ...answer.found, witness } };
      }
      const count = ways.length;
      const answering = scene.options?.find((option) => option.id === String(count)) ?? null;
      if (scene.options !== null && answering === null) {
        return {
          ok: false,
          errors: [{ path: "/options", message: "an option whose ID is the count, in figures" }],
        };
      }
      return {
        ok: true,
        scene: { ...scene, count, witness, answering: answering?.id ?? null },
      };
    },

    start(scene: Scene): State {
      if (inPlaces(scene)) return placesState(scene, placesHeld(scene, null, null)) as State;
      if (inMatches(scene)) return matchesState(scene, tableIn(scene, null), null);
      return scene.coins === null
        ? stateOf(scene, scene.order, new Set(scene.grown), null)
        : coinsStateOf(scene, scene.coins, NOTHING_HELD);
    },

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each node laid and not grown, with children to grow, top to bottom; then every node grown in
    // each order that changes the tree; then each option. Of coins, each holder in the scene's
    // order, each value not all taken, biggest first, by its first coin, then each kind of the
    // strip, taken or guessed; then the next way of the table, once the tray pays it; then each
    // option. A line supposed is a fork's, and the solver tries none. Of places, the next opened,
    // then the frame; of matches, where a table is to fill, the next tap toward the nearest table
    // that meets the goal, and none where a number is asked, which no table changes.
    moves(scene: Scene, state: State): readonly Move[] {
      const options = (scene.choose ? (scene.options ?? []) : []).map(
        (option): Move => ({ choose: option.id }),
      );
      if (scene.coins !== null) {
        const { coins } = scene;
        const taken = takenIn(coins, state);
        const parts = scene.take ? takeable(coins, taken) : [];
        const guesses = scene.guess ? (coins.strip ?? []) : [];
        const keeps: Move[] = keepsNext(scene, coins, state, taken) ? [{ keep: true }] : [];
        return [
          ...parts
            .filter((part) => withinPrice(scene, coins, taken, part))
            .map((part): Move => ({ take: part })),
          ...guesses.map((value): Move => ({ guess: value })),
          ...keeps,
          ...options,
        ];
      }
      if (inPlaces(scene)) {
        const held = placesHeld(scene, state, null);
        const own: Move[] = [];
        if (scene.open && typeof openNext(scene, held, true) !== "string") own.push({ open: true });
        if (scene.same && typeof frameSame(scene, held, true) !== "string")
          own.push({ same: true });
        return [...own, ...options];
      }
      if (inMatches(scene)) {
        const filling = scene.goal?.matches === "fill";
        const next = filling ? stillToTurn(scene, tableIn(scene, state)).slice(0, 1) : [];
        return [...next.map((match) => ({ turn: match })), ...options];
      }
      const { order, grown } = positionOf(scene, state);
      const nodes = scene.grow
        ? [...treeIn(scene, order).values()].filter(
            (node) =>
              node.children.length > 0 &&
              !grown.has(node.id) &&
              mayGrow(scene, node.id) &&
              (node.parent === null || grown.has(node.parent)),
          )
        : [];
      const orders = scene.growAll
        ? orderNames.filter((name) => name !== order || !whole(scene, order, grown))
        : [];
      return [
        ...nodes.map((node): Move => ({ grow: node.id })),
        ...orders.map((name): Move => ({ "grow-all": { order: name } })),
        ...options,
      ];
    },

    // A line supposed, or a claim, reads as none: no goal asks it, and the solver lists no move that
    // makes one.
    graphState(scene: Scene, state: State): State {
      const supposed = inPlaces(scene) ? claimOf(scene, state) : supposedOf(scene, state);
      return supposed === null ? state : { ...state, supposed: null };
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      // The option chosen is the learner's answer, a guess only a value tried on the coins: it
      // answers where no option is chosen.
      if (inPlaces(scene)) {
        const met = placesMeet(scene, state);
        if (met !== null) return met;
      }
      if (inMatches(scene) && scene.goal?.matches === "fill") {
        return isFilled(scene, tableIn(scene, state));
      }
      if (scene.goal?.coins === "missing") {
        const chosen = chosenOf(scene, state);
        return chosen === null ? guessOf(scene, state) === scene.count : chosen === scene.answering;
      }
      if (scene.goal?.coins === "fewest" && scene.coins !== null) {
        return paidBy(takenIn(scene.coins, state)) === scene.goal.price;
      }
      if (scene.goal?.coins === "change" && scene.coins !== null) {
        // The option chosen answers; with none, the tray, its coins counted on from the price to
        // the money paid, as change is given at a till. An empty tray gives no change, and a coin
        // of the holder paid is the payment, not change.
        const chosen = chosenOf(scene, state);
        if (chosen !== null) return chosen === scene.answering;
        const taken = takenIn(scene.coins, state);
        return (
          scene.take &&
          takenCount(taken) > 0 &&
          !taken.has(scene.goal.holders[0] ?? "") &&
          paidBy(taken) === scene.count
        );
      }
      if (scene.goal?.coins === "ways") {
        // The option chosen answers; with none, the table, once every way stands in it.
        const chosen = chosenOf(scene, state);
        if (chosen !== null) return chosen === scene.answering;
        return scene.keep && keptIn(scene, state).length === scene.count;
      }
      if (scene.goal?.ways === "grown") {
        const { order, grown } = positionOf(scene, state);
        return whole(scene, order, grown);
      }
      return scene.answering !== null && chosenOf(scene, state) === scene.answering;
    },

    asks(scene: Scene): Ask<State> {
      const { count, missing, holder, witness } = scene;
      if (witness === null) return { key: "fewest" };
      const part = missing ?? holder;
      return part === null
        ? { key: "value", value: count ?? 0, witness }
        : { key: "parts", parts: [part], witness };
    },
  };
}
