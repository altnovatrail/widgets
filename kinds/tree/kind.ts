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
// by the tray, its coins, none of the holder paid, added to the price making the money paid.
import { isObject, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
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

/**
 * A scene of tree as the kind reads it, with the count of ways its goal asks, or the number its
 * goal of coins reads off the scene, or the leaf of the one way its picture misses, or the holder of
 * the most or the least money, by its part, and the witness that shows it; and, where the scene lays
 * options, the one that answers — whose ID is the count or the number, or the holder's ID, or whose
 * picture shows the way missing. Null each where the goal asks none, the option where the scene
 * lays none.
 */
export type Scene = SceneRead & {
  readonly count: number | null;
  readonly missing: string | null;
  readonly holder: string | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly answering: string | null;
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
 * the hidden coins, or null, where it plays guess; the option chosen, by its ID, or null, where it
 * plays choose.
 */
export type State = {
  readonly grown?: readonly string[];
  readonly order?: Order;
  readonly taken?: { readonly [holder: string]: readonly number[] };
  readonly guess?: number | null;
  readonly chosen?: string | null;
};

/**
 * A tap on a node, by its ID; every node of one group grown in an order, the scene's where it
 * names none; a tap on a coin or a kind of the strip, by its part; a value put on the hidden coins;
 * or a tap on an option, by its ID.
 */
export type Move =
  | { readonly grow: string }
  | { readonly "grow-all": { readonly order?: Order } }
  | { readonly take: string }
  | { readonly guess: number }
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

/**
 * A state of coins: the coins taken where the scene plays take, the guess where it plays guess, the
 * option where it plays choose.
 */
const coinsStateOf = (
  scene: SceneRead,
  coins: Coins,
  taken: Taken,
  guessed: number | null,
  chosen: string | null,
): State => ({
  ...(scene.take ? { taken: takenJson(coins, taken) } : {}),
  ...(scene.guess ? { guess: guessed } : {}),
  ...(scene.choose ? { chosen } : {}),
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

/** A state of coins the same but for the coins taken, or the guess. */
const coinsNext = (
  scene: SceneRead,
  coins: Coins,
  state: State,
  next: { readonly taken?: Taken; readonly guessed?: number | null },
): Played<State> => ({
  ok: true,
  state: coinsStateOf(
    scene,
    coins,
    next.taken ?? takenIn(coins, state),
    next.guessed === undefined ? guessOf(scene, state) : next.guessed,
    chosenOf(scene, state),
  ),
});

/**
 * One coin of a value taken to the tray: from its holder, by a tap on any coin of that value there,
 * or from the strip, by a tap on its kind. Refused where the part is no coin of a holder and no
 * kind of the strip, no-part; where the coin is hidden, hidden; where every coin of its value in
 * its holder is taken, taken; and where the tray's slots are all full, full.
 */
function take(scene: SceneRead, state: State, part: unknown): Played<State> {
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
  return coinsNext(scene, coins, state, { taken: next });
}

/**
 * A kind of the strip put on every hidden coin, the guess before let go; the kind on them already
 * let go, as an option chosen is. Refused where the value is no kind of the strip, not-in-strip.
 */
function guess(scene: SceneRead, state: State, value: unknown): Played<State> {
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
function hiddenOf(scene: SceneRead, coins: Coins, money: number): Read<Scene> {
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
      missing: null,
      holder: null,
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
function countedOf(scene: SceneRead, coins: Coins, goal: CoinsGoal): Read<Scene> {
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
      missing: null,
      holder: found.holder === null ? null : holderPart(found.holder),
      witness: found.witness,
      answering: answering?.id ?? null,
    },
  };
}

function play(scene: SceneRead, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (Object.hasOwn(m, "grow-all")) return growAll(scene, state, m["grow-all"]);
  if (Object.hasOwn(m, "take")) return take(scene, state, m.take);
  if (Object.hasOwn(m, "guess")) return guess(scene, state, m.guess);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  if (scene.coins !== null) {
    const coins = scene.coins;
    return {
      ok: true,
      state: coinsStateOf(scene, coins, takenIn(coins, state), guessOf(scene, state), chosen),
    };
  }
  const { order, grown } = positionOf(scene, state);
  return { ok: true, state: stateOf(scene, order, grown, chosen) };
}

/**
 * The kind tree with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a node the tree in the state's order lacks or has
 * not laid, no-node; one grown already, grown; a leaf, with nothing to grow, leaf; one the scene's
 * grows does not name, closed; every node grown where the tree in that order stands grown already,
 * grown; an order the kind lacks, no-order; a tap on an option the scene does not lay, no-option;
 * of coins, a part that is no coin of a holder and no kind of the strip, no-part, a hidden coin,
 * hidden, a value every coin of which in its holder is taken, taken, a tap with the tray full,
 * full, and a guess the strip lacks, not-in-strip. As it reads, beyond the scene's own refusals, it
 * refuses a count with options none of which is the count; of the way missing, a way shown that the
 * tree does not count, ways shown that miss none or more than one, and options none or two of which
 * show the way missing; and of the hidden coins, a money no value alike makes with the coins shown,
 * a strip a guess cannot give it from, and options none of which is the value; of a goal read off
 * the holders' coins, two holders tied for the most or the least, a difference of no more money,
 * coins paid short of the price, a change of 0 that only the tray would give, and options none of
 * which answers.
 */
export function treeKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      const none = { count: null, missing: null, holder: null, witness: null, answering: null };
      const goal = scene.goal;
      if (goal?.coins === "missing" && scene.coins !== null) {
        return hiddenOf(scene, scene.coins, goal.price ?? 0);
      }
      if (goal?.coins !== undefined && isCounted(goal.coins) && scene.coins !== null) {
        return countedOf(scene, scene.coins, goal);
      }
      if (goal === null || goal.coins !== undefined || goal.ways === "grown") {
        return { ok: true, scene: { ...scene, ...none } };
      }
      const { ways, joined, taken, missed } = waysOf(scene);
      const witness: { [member: string]: Json } = { ways };
      if (scene.group?.ways === "sets") witness.joined = Object.fromEntries(joined);
      if (scene.rules.length > 0) witness.taken = Object.fromEntries(taken);
      if (scene.roads !== null) witness.missed = Object.fromEntries(missed);
      if (goal.ways === "missing") {
        const answer = missingOf(scene, goal.shown ?? [], ways, joined);
        if (!answer.ok) return answer;
        return { ok: true, scene: { ...scene, ...none, ...answer.found, witness } };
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
        scene: { ...scene, ...none, count, witness, answering: answering?.id ?? null },
      };
    },

    start: (scene: Scene): State =>
      scene.coins === null
        ? stateOf(scene, scene.order, new Set(scene.grown), null)
        : coinsStateOf(scene, scene.coins, new Map(), null, null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each node laid and not grown, with children to grow, top to bottom; then every node grown in
    // each order that changes the tree; then each option. Of coins, each holder in the scene's
    // order, each value not all taken, biggest first, by its first coin, then each kind of the
    // strip, taken or guessed; then each option.
    moves(scene: Scene, state: State): readonly Move[] {
      const options = (scene.choose ? (scene.options ?? []) : []).map(
        (option): Move => ({ choose: option.id }),
      );
      if (scene.coins !== null) {
        const parts = scene.take ? takeable(scene.coins, takenIn(scene.coins, state)) : [];
        const guesses = scene.guess ? (scene.coins.strip ?? []) : [];
        return [
          ...parts.map((part): Move => ({ take: part })),
          ...guesses.map((value): Move => ({ guess: value })),
          ...options,
        ];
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

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      // The option chosen is the learner's answer, a guess only a value tried on the coins: it
      // answers where no option is chosen.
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
