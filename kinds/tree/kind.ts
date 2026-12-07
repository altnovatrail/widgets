// The kind tree, in its mode of ways: choices step by step, a branch for each. A learner taps a
// node laid and not grown, grow, and its children are laid, the next level's things, the group's
// things its branch lacks or the places a road leads on to; or taps an option of those the scene
// lays, choose, the guess of a riddle or the answer of a task, another tap moving the choice and a
// tap on the option chosen letting it go. A fork's option grows every node of one group at once in an order it names, grow-all, laying
// the tree anew in that order. Nothing folds a node: undo is the shell's, and the state holds the
// order and every node grown, so undo brings back the tree as it stood. A goal asks how many ways
// there are, the statement's rules kept, read off the scene whatever a move reaches, met where the
// option chosen is that number; the one way a picture misses, read off it too, met where the option
// chosen shows that way; or the tree grown whole, the fewest taps that grow it.
import { isObject, pointer } from "../../cores/json.js";
import type { Ask, Json, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  byUnits,
  type Node,
  type Option,
  type Order,
  orderNames,
  readScene,
  type Scene as SceneRead,
  waysOf,
} from "./scene.js";

/**
 * A scene of tree as the kind reads it, with the count of ways its goal asks, or the leaf of the
 * one way its picture misses, and the witness that shows it; and, where the scene lays options,
 * the one that answers — whose ID is the count, or whose picture shows the way missing. Null each
 * where the goal asks neither, the option where the scene lays none.
 */
export type Scene = SceneRead & {
  readonly count: number | null;
  readonly missing: string | null;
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
 * the tree is laid in, where it plays grow-all; the option chosen, by its ID, or null, where it
 * plays choose.
 */
export type State = {
  readonly grown?: readonly string[];
  readonly order?: Order;
  readonly chosen?: string | null;
};

/**
 * A tap on a node, by its ID; every node of one group grown in an order, the scene's where it
 * names none; or a tap on an option, by its ID.
 */
export type Move =
  | { readonly grow: string }
  | { readonly "grow-all": { readonly order?: Order } }
  | { readonly choose: string };

const refuse = (reason: string): Played<State> => ({ ok: false, reason });

/** The tree in an order. */
const treeIn = (scene: SceneRead, order: Order): ReadonlyMap<string, Node> => scene.trees[order];

/** Whether a list of nodes is one the taps reach in the tree: each a node with children, its parent grown. */
const reached = (nodes: ReadonlyMap<string, Node>, value: readonly unknown[]): boolean => {
  const grown = new Set<unknown>(value);
  return value.every((id) => {
    const node = typeof id === "string" ? nodes.get(id) : undefined;
    return (
      node !== undefined &&
      node.children.length > 0 &&
      (node.parent === null || grown.has(node.parent))
    );
  });
};

/**
 * The order and the nodes a state holds grown; from outside, an order the scene does not play
 * grow-all for, or none of the orders, counts as the scene's, and a list no taps reach in that
 * order — no list of text, or a node the tree lacks, a leaf, or one whose parent is not grown —
 * as the scene's start, its order with it.
 */
function positionOf(
  scene: SceneRead,
  state: State,
): { readonly order: Order; readonly grown: ReadonlySet<string> } {
  const at: unknown = isObject(state) ? state.order : undefined;
  const order =
    scene.growAll && (orderNames as readonly unknown[]).includes(at) ? (at as Order) : scene.order;
  const value: unknown = isObject(state) ? state.grown : undefined;
  return Array.isArray(value) && reached(treeIn(scene, order), value)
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

/** Every node with children of the tree in an order: the tree grown whole. */
const wholeIn = (scene: SceneRead, order: Order): string[] =>
  [...treeIn(scene, order).values()].filter((node) => node.children.length > 0).map((n) => n.id);

/** Whether every node with children is grown: the tree grown whole in its order. */
const whole = (scene: SceneRead, order: Order, grown: ReadonlySet<string>): boolean =>
  wholeIn(scene, order).every((id) => grown.has(id));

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

function play(scene: SceneRead, state: State, played: Move): Played<State> {
  const m: unknown = played;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  if (Object.hasOwn(m, "grow")) return grow(scene, state, m.grow);
  if (Object.hasOwn(m, "grow-all")) return growAll(scene, state, m["grow-all"]);
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  if (!scene.choose) return refuse("op-not-in-scene");
  if (typeof m.choose !== "string") return refuse("not-a-move");
  if (scene.options?.some((option) => option.id === m.choose) !== true) {
    return refuse("no-option");
  }
  const { order, grown } = positionOf(scene, state);
  const chosen = chosenOf(scene, state) === m.choose ? null : m.choose;
  return { ok: true, state: stateOf(scene, order, grown, chosen) };
}

/**
 * The kind tree with its limits of states and of work. It refuses what is no move, not-a-move; a
 * move the scene does not play, op-not-in-scene; a node the tree in the state's order lacks or has
 * not laid, no-node; one grown already, grown; a leaf, with nothing to grow, leaf; every node grown
 * where the tree in that order stands grown already, grown; an order the kind lacks, no-order; a
 * tap on an option the scene does not lay, no-option. As it reads, beyond the scene's own refusals,
 * it refuses a count with options none of which is the count; and, of the way missing, a way shown
 * that the tree does not count, ways shown that miss none or more than one, and options none or two
 * of which show the way missing.
 */
export function treeKind(limit: number, workLimit: number): Kind<Scene, State, Move> {
  return {
    limit,
    workLimit,

    read(input: unknown): Read<Scene> {
      const read = readScene(input);
      if (!read.ok) return read;
      const scene = read.scene;
      const none = { count: null, missing: null, witness: null, answering: null };
      if (scene.goal === null || scene.goal.ways === "grown") {
        return { ok: true, scene: { ...scene, ...none } };
      }
      const { ways, joined, taken, missed } = waysOf(scene);
      const witness: { [member: string]: Json } = { ways };
      if (scene.group?.ways === "sets") witness.joined = Object.fromEntries(joined);
      if (scene.rules.length > 0) witness.taken = Object.fromEntries(taken);
      if (scene.roads !== null) witness.missed = Object.fromEntries(missed);
      if (scene.goal.ways === "missing") {
        const answer = missingOf(scene, scene.goal.shown ?? [], ways, joined);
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

    start: (scene: Scene): State => stateOf(scene, scene.order, new Set(scene.grown), null),

    // The kind's moves draw nothing at random, so it reads nothing of the version or the seed.
    play,

    // Each node laid and not grown, with children to grow, top to bottom; then every node grown in
    // each order that changes the tree; then each option.
    moves(scene: Scene, state: State): readonly Move[] {
      const { order, grown } = positionOf(scene, state);
      const nodes = scene.grow
        ? [...treeIn(scene, order).values()].filter(
            (node) =>
              node.children.length > 0 &&
              !grown.has(node.id) &&
              (node.parent === null || grown.has(node.parent)),
          )
        : [];
      const orders = scene.growAll
        ? orderNames.filter((name) => name !== order || !whole(scene, order, grown))
        : [];
      return [
        ...nodes.map((node): Move => ({ grow: node.id })),
        ...orders.map((name): Move => ({ "grow-all": { order: name } })),
        ...(scene.choose ? (scene.options ?? []) : []).map(
          (option): Move => ({ choose: option.id }),
        ),
      ];
    },

    hasGoal: (scene: Scene) => scene.goal !== null,

    meets(scene: Scene, state: State): boolean {
      if (scene.goal?.ways === "grown") {
        const { order, grown } = positionOf(scene, state);
        return whole(scene, order, grown);
      }
      return scene.answering !== null && chosenOf(scene, state) === scene.answering;
    },

    asks(scene: Scene): Ask<State> {
      const { count, missing, witness } = scene;
      if (witness === null) return { key: "fewest" };
      return missing === null
        ? { key: "value", value: count ?? 0, witness }
        : { key: "parts", parts: [missing], witness };
    },
  };
}
