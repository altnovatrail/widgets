// A scene of the kind tree in its mode of ways: the choices — each level a group of things, one
// group a way takes two to four of, or the roads of a map —, and the tree of them laid from its
// root, a branch for each choice, so that the tree read down its leaves is the list of ways in
// order — or, in the mode of coins, its holders, goods and tray. A node is a branch from the root,
// named by its things' IDs joined by dots, "bus.kite"; grow lays its children, the next level's
// things, the group's things its branch lacks or the places a road leads on to; the options are
// pills a tap chooses among; the statement's rules, which take ways away; and at most one goal —
// how many ways there are, or the one way a picture misses, read off the scene, or the tree grown;
// of coins, the fewest that pay a price. The reading finds no answer: what a goal asks is the
// kind's.
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  type Color,
  idPattern,
  maxIdLength,
  maxName,
  type Picture,
  pictures,
  readLook,
  type Shape,
} from "../line/things.js";
import type { CasesScene } from "./cases.js";
import type { Choices, ChoicesGoal } from "./choices.js";
import { type Coins, type CoinsGoal, hasHidden, readCoins, readCoinsGoal } from "./coins.js";
import type { Matches, MatchesGoal } from "./matches.js";
import {
  type Missed,
  maxRoute,
  missedBy,
  placesAfter,
  type Roads,
  readRoads,
  sizeOf,
} from "./roads.js";
import { brokenBy, type Rule, readRules } from "./rules.js";
import { kindsOf, maxColumns } from "./table.js";

/** The most things a scene names: four in each of the most levels. */
export const maxThings = 12;

/** The most levels of choices, and the most things of one level. */
export const maxLevels = 3;
export const maxInLevel = 4;

/**
 * The most leaves of the tree grown whole, three choices three times over: a row for each on the
 * panel, so that a phone's sheet holds the tree, and the state graph of a tree that grows stays
 * small.
 */
export const maxLeaves = 27;

/** The fewest and the most things of one group, and how many of them a way takes. */
export const minFrom = 2;
export const maxFrom = 5;
export const minPick = 2;
export const maxPick = 4;

/** The most things on one branch of levels or of one group, and so in a picture of a way. */
export const maxBranch = Math.max(maxLevels, maxPick);

/** The fewest and the most options a tap chooses among: a phone's line of pills. */
export const minOptions = 2;
export const maxOptions = 6;

/** The longest label of a level or an option, in characters. */
export const maxLabel = 24;

/** The ID of the tree's root, its part. */
export const ROOT = "root";

/**
 * The words a thing's ID may not be, nor begin with, so that every part reads one way: the root,
 * the group of a scene of one group, a level's group "level-1" and an option "option-6".
 */
export const reservedIds = ["root", "group"] as const;
export const reservedPrefixes = ["level-", "option-"] as const;

/**
 * An option's ID: kebab-case, from a letter or a digit, as a number in figures, "12", is; or a
 * capital letter, as a holder of coins is, so that an option names the holder that answers.
 */
export const optionPattern = /^([A-Z]|[a-z0-9]+(-[a-z0-9]+)*)$/;

/**
 * What a tap may play: grow a node, grow every node in an order, or choose an option; of coins,
 * take a coin to the tray, guess the value of the hidden coins, keep the tray's payment as a line
 * of the table of ways, or suppose a line on the tray, as a fork's option does; of places, open the
 * next, frame the ends that are the same, or suppose how the ends are counted; of matches, turn one
 * to its next result, or lay a whole table, as a fork's option does.
 */
export const moveNames = [
  "grow",
  "grow-all",
  "choose",
  "take",
  "guess",
  "keep",
  "suppose",
  "open",
  "same",
  "turn",
  "lay",
] as const;
export type MoveName = (typeof moveNames)[number];

/** What a goal of ways asks: how many ways there are, the tree grown, or the way missing. */
export const askNames = ["count", "grown", "missing"] as const;
export type AskName = (typeof askNames)[number];

/** What a way of one group is: its things whatever their order, or in their order. */
export const wayNames = ["sets", "lists"] as const;
export type WayName = (typeof wayNames)[number];

/**
 * The order a node of one group grows its children in: every thing its branch lacks, or only those
 * after its own in the group's order, so that no set comes twice.
 */
export const orderNames = ["any", "after"] as const;
export type Order = (typeof orderNames)[number];

/**
 * How a thing looks: a picture of the line's set, with a name where it is a friend; a name tag
 * alone, where the task has no picture; a shape of a colour; a bead, a colour alone; or a card with
 * a number, a digit a number is laid from.
 */
export type Thing =
  | { readonly picture: Picture; readonly name?: string }
  | { readonly name: string }
  | { readonly shape: Shape; readonly color: Color }
  | { readonly bead: Color }
  | { readonly card: number; readonly dots: boolean };

/** A level of the choices: its things, left to right, and its label, the module's words. */
export interface Level {
  readonly label: string | null;
  readonly things: readonly string[];
}

/**
 * One group: its things in their order, how many of them a way takes, whether a thing may stand on
 * a branch more than once, as a digit of a lock does, and what a way is.
 */
export interface Group {
  readonly things: readonly string[];
  readonly pick: number;
  readonly repeat: boolean;
  readonly ways: WayName;
}

/**
 * A node of the tree: its ID, the things of its branch from the root, its depth, the root's 0, its
 * parent's ID, null for the root, and its children's IDs in the order of their level.
 */
export interface Node {
  readonly id: string;
  readonly branch: readonly string[];
  readonly depth: number;
  readonly parent: string | null;
  readonly children: readonly string[];
}

/** An option: its ID, its words, and the things its picture shows, where it shows a way or so. */
export interface Option {
  readonly id: string;
  readonly label: string;
  readonly things?: readonly string[];
}

/** What a goal of ways asks, with the ways a picture shows where it asks the one missing. */
export type WaysGoal = {
  readonly ways: AskName;
  readonly shown?: readonly string[];
  readonly coins?: undefined;
  readonly choices?: undefined;
  readonly matches?: undefined;
};

/** A goal: of ways, of coins, of places or of matches. */
export type Goal = WaysGoal | CoinsGoal | ChoicesGoal | MatchesGoal;

export interface Scene {
  readonly things: ReadonlyMap<string, Thing>;
  /** The levels, a way one thing of each; none where the scene has one group or roads. */
  readonly levels: readonly Level[];
  readonly group: Group | null;
  /** The roads of a map, a way a walk from the start to the end; null where the scene has none. */
  readonly roads: Roads | null;
  /**
   * How many things a way holds: one a level, or the group's pick; on roads, the most places a
   * branch passes, the ways' lengths their own.
   */
  readonly depth: number;
  /** The order the tree starts in; "any" where the scene has levels, whose two trees are one. */
  readonly order: Order;
  /** The tree grown whole in each order, every node by its ID, top to bottom, each before its children. */
  readonly trees: Readonly<Record<Order, ReadonlyMap<string, Node>>>;
  /** The tree in the scene's own order. */
  readonly nodes: ReadonlyMap<string, Node>;
  /** The nodes grown at the start, sorted by UTF-16 code units. */
  readonly grown: readonly string[];
  /**
   * The nodes alone that grow may grow, sorted as those grown; null where the scene names none, and
   * every node may.
   */
  readonly grows: readonly string[] | null;
  /** Whether a tick cell stands beside each leaf, for the pen; it changes no rule. */
  readonly ticks: boolean;
  /** The statement's rules, which take ways away; none where the scene gives none. */
  readonly rules: readonly Rule[];
  readonly options: readonly Option[] | null;
  readonly grow: boolean;
  readonly growAll: boolean;
  readonly choose: boolean;
  readonly take: boolean;
  readonly guess: boolean;
  readonly keep: boolean;
  readonly suppose: boolean;
  readonly open: boolean;
  readonly same: boolean;
  readonly turn: boolean;
  readonly lay: boolean;
  /** The mode of coins, null where the scene has the ways' choices. */
  readonly coins: Coins | null;
  /** The mode of places, one branch drawn for all like it; null where the scene has none. */
  readonly choices: Choices | null;
  /** The mode of a table of matches; null where the scene has none. */
  readonly matches: Matches | null;
  /** The mode of equal cases, whose goal is its own; null where the scene has none. */
  readonly cases: CasesScene | null;
  readonly goal: Goal | null;
}

/** A node's ID: the root's, or its branch's things joined by dots. */
export const nodeId = (branch: readonly string[]): string =>
  branch.length === 0 ? ROOT : branch.join(".");

/** An option's part. */
export const optionPart = (id: string): string => `option-${id}`;

/** A leaf's tick cell's part, by its leaf. */
export const tickPart = (leaf: string): string => `tick:${leaf}`;

/** A thing of a group of the choices, its part, by its group's: "level-1.bus", "group.ada". */
export const choicePart = (group: string, thing: string): string => `${group}.${thing}`;

/**
 * The groups of the choices, each by its part — a level's, "level-1", from 1, or the one group's,
 * "group" —, with its label and its things in their order; none where the scene has roads.
 */
export function choicesOf(
  scene: Pick<Scene, "group" | "levels">,
): { id: string; label: string | null; things: readonly string[] }[] {
  if (scene.group !== null) return [{ id: "group", label: null, things: scene.group.things }];
  return scene.levels.map((level, i) => ({
    id: `level-${i + 1}`,
    label: level.label,
    things: level.things,
  }));
}

/**
 * The leaves of the tree grown whole, top to bottom, in the scene's order or of the tree given:
 * under "after" a node of one group with no thing after its own is a leaf short of a way.
 */
export const leaves = (scene: Pick<Scene, "nodes">, nodes = scene.nodes): Node[] =>
  [...nodes.values()].filter((node) => node.children.length === 0);

/**
 * The nodes that may ever stand grown on a scene that leaves some of its tree undrawn: those grown
 * at the start and those `grows` names, for a tap or, where the scene plays no move, for the pen.
 * Null where the whole tree may be drawn: by the scene's moves, or, where it plays none and names
 * none, by the pen, which marks and draws on it.
 */
export function drawable(
  scene: Pick<Scene, "nodes" | "grown" | "grows" | "grow" | "growAll" | "choose">,
): ReadonlySet<string> | null {
  if (scene.growAll || (scene.grows === null && (scene.grow || !scene.choose))) return null;
  const may = new Set([...scene.grown, ...(scene.grows ?? [])]);
  const all = [...scene.nodes.values()].every((n) => n.children.length === 0 || may.has(n.id));
  return all ? null : may;
}

/** Text sorted by UTF-16 code units, as a state names nodes, whatever the locale. */
export const byUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/**
 * The ways of the scene in the tree's order: every leaf, one thing of each level; of one group,
 * each leaf of its tree in the order "any" — every list — but, where a way is a set, a leaf whose
 * things a leaf above it holds already, joined to that leaf as the same way, which counts as none;
 * and but a leaf that breaks a rule, taken away by the first rule it breaks, by its index. A leaf
 * joined is joined whatever the rules: it repeats a leaf above, which the rules read first. On
 * roads, every leaf that ends at the end past the place to pass; each other leaf missed, with what
 * it misses.
 */
export function waysOf(scene: Pick<Scene, "trees" | "group" | "roads" | "depth" | "rules">): {
  readonly ways: readonly string[];
  readonly joined: ReadonlyMap<string, string>;
  readonly taken: ReadonlyMap<string, number>;
  readonly missed: ReadonlyMap<string, Missed>;
} {
  const ways: string[] = [];
  const joined = new Map<string, string>();
  const taken = new Map<string, number>();
  const missed = new Map<string, Missed>();
  const held = new Map<string, string>();
  for (const node of scene.trees.any.values()) {
    if (scene.roads !== null) {
      if (node.children.length > 0) continue;
      const misses = missedBy(scene.roads, node.branch);
      if (misses === null) ways.push(node.id);
      else missed.set(node.id, misses);
      continue;
    }
    if (node.depth !== scene.depth) continue;
    const set = scene.group?.ways === "sets" ? [...node.branch].sort(byUnits).join(".") : node.id;
    const first = held.get(set);
    const rule = brokenBy(scene.rules, node.branch);
    if (first !== undefined) {
      joined.set(node.id, first);
    } else if (rule === null) {
      held.set(set, node.id);
      ways.push(node.id);
    } else {
      held.set(set, node.id);
      taken.set(node.id, rule);
    }
  }
  return { ways, joined, taken, missed };
}

/** A text of 1 to maxLabel characters, as the schema's lengths count them. */
export function readLabel(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > maxLabel) {
    errors.push({ path, message: `a text of 1 to ${maxLabel} characters` });
    return undefined;
  }
  return value;
}

/** Whether an ID names a thing: kebab-case, within its length, and no word of another part. */
export const thingId = (id: string): boolean =>
  id.length <= maxIdLength &&
  idPattern.test(id) &&
  !(reservedIds as readonly string[]).includes(id) &&
  !reservedPrefixes.some((prefix) => id.startsWith(prefix));

function readThing(value: unknown, path: string, errors: SceneError[]): Thing | undefined {
  const before = errors.length;
  const has = (name: string) => isObject(value) && Object.hasOwn(value, name);
  if (has("name") && !has("picture")) {
    const o = object(value, path, errors, ["name"]);
    const name = o?.name;
    if (typeof name === "string" && /\S/.test(name) && [...name].length <= maxName) {
      return errors.length > before ? undefined : { name };
    }
    errors.push({
      path: pointer(path, "name"),
      message: `a name of 1 to ${maxName} characters, not only spaces`,
    });
    return undefined;
  }
  const look = readLook(value, path, errors, pictures);
  if (look === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a picture, a name tag, a shape, a bead or a card" });
  }
  return look === undefined || errors.length > before ? undefined : look;
}

export function readThings(value: unknown, errors: SceneError[]): Map<string, Thing> | undefined {
  const path = "/things";
  const members = map(value, path, errors);
  if (members === undefined) return undefined;
  const ids = Object.keys(members);
  const before = errors.length;
  if (ids.length < 1 || ids.length > maxThings) {
    errors.push({ path, message: `1 to ${maxThings} things` });
  }
  const things = new Map<string, Thing>();
  for (const id of ids) {
    const at = pointer(path, id);
    if (!thingId(id)) {
      errors.push({
        path: at,
        message: `an ID in kebab-case of 1 to ${maxIdLength} characters, no word of another part`,
      });
    }
    const thing = readThing(members[id], at, errors);
    if (thing !== undefined) things.set(id, thing);
  }
  return errors.length > before ? undefined : things;
}

/** The levels: each thing of the scene in one level alone, every thing in one. */
function readLevels(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Level[] | undefined {
  const path = "/levels";
  const items = array(value, path, errors, 1, maxLevels);
  if (items === undefined) return undefined;
  const before = errors.length;
  const levels: Level[] = [];
  const laid = new Set<string>();
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["things"], ["label"]);
    if (members === undefined) continue;
    const label =
      members.label === undefined ? null : readLabel(members.label, pointer(at, "label"), errors);
    const ids: string[] = [];
    const list = array(members.things, pointer(at, "things"), errors, 1, maxInLevel);
    for (const [j, id] of (list ?? []).entries()) {
      const where = pointer(pointer(at, "things"), j);
      if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
        errors.push({ path: where, message: "a thing of the scene" });
      } else if (laid.has(id)) {
        errors.push({ path: where, message: "a thing no level lays before" });
      } else {
        laid.add(id);
        ids.push(id);
      }
    }
    if (label !== undefined) levels.push({ label, things: ids });
  }
  for (const id of things?.keys() ?? []) {
    if (errors.length === before && !laid.has(id)) {
      errors.push({ path: pointer("/things", id), message: "a thing a level lays" });
    }
  }
  const count = levels.reduce((product, level) => product * level.things.length, 1);
  if (errors.length === before && count > maxLeaves) {
    errors.push({ path, message: `a tree of at most ${maxLeaves} leaves grown whole` });
  }
  return errors.length > before ? undefined : levels;
}

/** Every node of a tree grown whole, top to bottom, each before its children, by what a branch grows. */
function layTree(next: (branch: readonly string[]) => readonly string[]): Map<string, Node> {
  const nodes = new Map<string, Node>();
  const lay = (branch: readonly string[], parent: string | null): void => {
    const id = nodeId(branch);
    const things = next(branch);
    const children = things.map((thing) => nodeId([...branch, thing]));
    nodes.set(id, { id, branch, depth: branch.length, parent, children });
    for (const thing of things) lay([...branch, thing], id);
  };
  lay([], null);
  return nodes;
}

/** Every node of the tree of levels grown whole, top to bottom, each before its children. */
export const treeOf = (levels: readonly Level[]): Map<string, Node> =>
  layTree((branch) => levels[branch.length]?.things ?? []);

/**
 * Every node of the tree of one group grown whole in an order: a node short of the pick grows the
 * group's things its branch lacks, or every one where a thing may repeat; under "after" only those
 * after its own in the group's order, or from its own on where a thing may repeat.
 */
export const groupTreeOf = (group: Group, order: Order): Map<string, Node> =>
  layTree((branch) => {
    if (branch.length >= group.pick) return [];
    const last = branch.at(-1);
    const own = last === undefined ? 0 : group.things.indexOf(last) + (group.repeat ? 0 : 1);
    return group.things
      .slice(order === "after" ? own : 0)
      .filter((thing) => group.repeat || !branch.includes(thing));
  });

/**
 * The one group and the order it starts in: its things, each a thing of the scene named once and
 * every thing of the scene among them, how many a way takes, at most as many as it holds but where
 * a thing may repeat, and what a way is; and a tree of at most maxLeaves leaves grown whole in the
 * order "any".
 */
function readGroup(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): { readonly group: Group; readonly order: Order } | undefined {
  const before = errors.length;
  const items = array(root.from, "/from", errors, minFrom, maxFrom);
  const ids: string[] = [];
  for (const [i, id] of (items ?? []).entries()) {
    const at = pointer("/from", i);
    if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
      errors.push({ path: at, message: "a thing of the scene" });
    } else if (ids.includes(id)) {
      errors.push({ path: at, message: "a thing named once" });
    } else {
      ids.push(id);
    }
  }
  for (const id of things?.keys() ?? []) {
    if (items !== undefined && errors.length === before && !ids.includes(id)) {
      errors.push({ path: pointer("/things", id), message: "a thing the group holds" });
    }
  }
  const pick = integer(root.pick, "/pick", errors, minPick, maxPick);
  const repeat = root.repeat === undefined ? false : root.repeat;
  if (typeof repeat !== "boolean") errors.push({ path: "/repeat", message: "true or false" });
  if (pick !== undefined && items !== undefined && repeat === false && pick > items.length) {
    errors.push({ path: "/pick", message: "at most as many as the group holds" });
  }
  const ways = string(root.ways, "/ways", errors, wayNames, `one of ${wayNames.join(", ")}`);
  const order =
    root.order === undefined
      ? "any"
      : string(root.order, "/order", errors, orderNames, `one of ${orderNames.join(", ")}`);
  if (errors.length > before || pick === undefined || ways === undefined || order === undefined) {
    return undefined;
  }
  const group: Group = { things: ids, pick, repeat: repeat === true, ways: ways as WayName };
  // In the order "any" every list of the pick is a leaf, so the tree is the widest there.
  const lists = [...groupTreeOf(group, "any").values()].filter((node) => node.depth === pick);
  if (lists.length > maxLeaves) {
    errors.push({ path: "/from", message: `a tree of at most ${maxLeaves} leaves grown whole` });
    return undefined;
  }
  return { group, order: order as Order };
}

/**
 * Nodes that grow, by their IDs: each a node of the tree whose parent is among them or grown before
 * them, none a leaf, none named twice and none grown before.
 */
function readNodes(
  value: unknown,
  path: string,
  errors: SceneError[],
  nodes: ReadonlyMap<string, Node> | undefined,
  start: readonly string[] = [],
  least = 0,
): string[] | undefined {
  const items = array(value, path, errors, least);
  if (items === undefined) return undefined;
  const before = errors.length;
  const given = new Set<unknown>([...items, ...start]);
  const grown = new Set<string>();
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const node = typeof item === "string" ? nodes?.get(item) : undefined;
    if (typeof item !== "string" || (nodes !== undefined && node === undefined)) {
      errors.push({ path: at, message: "a node of the tree" });
    } else if (grown.has(item)) {
      errors.push({ path: at, message: "a node named once" });
    } else if (start.includes(item)) {
      errors.push({ path: at, message: "a node not grown at the start" });
    } else if (node !== undefined && node.children.length === 0) {
      errors.push({ path: at, message: "a node with children to grow, no leaf" });
    } else if (node?.parent != null && !given.has(node.parent)) {
      errors.push({ path: at, message: "a node whose parent is grown" });
    } else {
      grown.add(item);
    }
  }
  return errors.length > before ? undefined : [...grown].sort(byUnits);
}

/**
 * The nodes alone that may grow, beside the moves of the scene: by a tap where it plays grow, never
 * grow-all, which grows every node; or by the pen where it plays nothing, the rows of the rest left
 * out.
 */
function readGrows(
  value: unknown,
  errors: SceneError[],
  nodes: ReadonlyMap<string, Node> | undefined,
  grown: readonly string[] | undefined,
  moves: ReadonlySet<MoveName> | undefined,
): string[] | null | undefined {
  if (value === undefined) return null;
  const path = "/grows";
  if (moves !== undefined && moves.size > 0 && (!moves.has("grow") || moves.has("grow-all"))) {
    errors.push({
      path,
      message: "grows only where the scene plays grow and no grow-all, or nothing",
    });
  }
  // Whether a parent is grown at the start is told only once the start's nodes read.
  return readNodes(value, path, errors, grown === undefined ? undefined : nodes, grown, 1);
}

/** The things an option's picture shows: 1 to maxBranch of the scene's, each once but where one may repeat. */
function readShows(
  value: unknown,
  path: string,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  repeat: boolean,
): string[] | undefined {
  const items = array(value, path, errors, 1, maxBranch);
  if (items === undefined) return undefined;
  const ids: string[] = [];
  for (const [i, id] of items.entries()) {
    const at = pointer(path, i);
    if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
      errors.push({ path: at, message: "a thing of the scene" });
    } else if (!repeat && ids.includes(id)) {
      errors.push({ path: at, message: "a thing named once" });
    } else {
      ids.push(id);
    }
  }
  return ids.length < items.length ? undefined : ids;
}

export function readOptions(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
  repeat = false,
): Option[] | undefined {
  const path = "/options";
  const items = array(value, path, errors, minOptions, maxOptions);
  if (items === undefined) return undefined;
  const before = errors.length;
  const options: Option[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["id", "label"], ["things"]);
    if (members === undefined) continue;
    const id = members.id;
    if (typeof id !== "string" || id.length > maxIdLength || !optionPattern.test(id)) {
      errors.push({
        path: pointer(at, "id"),
        message: `an option's ID: a capital letter, or kebab-case of 1 to ${maxIdLength} characters`,
      });
    } else if (options.some((other) => other.id === id)) {
      errors.push({ path: pointer(at, "id"), message: "an option's ID of its own" });
    }
    const label = readLabel(members.label, pointer(at, "label"), errors);
    const shows =
      members.things === undefined
        ? undefined
        : readShows(members.things, pointer(at, "things"), errors, things, repeat);
    if (typeof id === "string" && label !== undefined) {
      options.push(shows === undefined ? { id, label } : { id, label, things: shows });
    }
  }
  return errors.length > before ? undefined : options;
}

/** What a tap plays, each named once; none where left out. */
export function readMoves(value: unknown, errors: SceneError[]): Set<MoveName> | undefined {
  if (value === undefined) return new Set();
  const path = "/moves";
  const items = array(value, path, errors, 1, moveNames.length);
  if (items === undefined) return undefined;
  const before = errors.length;
  const moves = new Set<MoveName>();
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const name = string(item, at, errors, moveNames, `one of ${moveNames.join(", ")}`);
    if (name !== undefined && moves.has(name as MoveName)) {
      errors.push({ path: at, message: "a move named once" });
    } else if (name !== undefined) {
      moves.add(name as MoveName);
    }
  }
  return errors.length > before ? undefined : moves;
}

/** A goal, one: of ways where coins is null, else of coins, of the coins read where they are. */
function readGoal(
  value: unknown,
  errors: SceneError[],
  coins: Coins | undefined | null,
): Goal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], ["ways", "coins"]);
  if (members === undefined) return undefined;
  const mode = coins === null ? "ways" : "coins";
  if (Object.keys(members).join() !== mode) {
    errors.push({ path, message: `one goal, of ${mode}` });
    return undefined;
  }
  if (coins !== null) return readCoinsGoal(members.coins, pointer(path, "coins"), errors, coins);
  const at = pointer(path, "ways");
  const ways = object(members.ways, at, errors, ["ask"], ["shown"]);
  if (ways === undefined) return undefined;
  const ask = string(
    ways.ask,
    pointer(at, "ask"),
    errors,
    askNames,
    `one of ${askNames.join(", ")}`,
  );
  if (ask === undefined) return undefined;
  const has = Object.hasOwn(ways, "shown");
  if (ask !== "missing") {
    if (!has) return { ways: ask as AskName };
    errors.push({ path: pointer(at, "shown"), message: "the ways shown only where missing asks" });
    return undefined;
  }
  if (!has) {
    errors.push({ path: at, message: 'the member "shown" is missing' });
    return undefined;
  }
  const shown = readShown(ways.shown, pointer(at, "shown"), errors);
  return shown === undefined ? undefined : { ways: "missing", shown };
}

/**
 * The ways a picture shows, where the goal asks the one it misses: 1 to maxLeaves - 1 leaves, each
 * named once; that each is a way of the tree, and that one way alone is missing, is the kind's.
 */
function readShown(value: unknown, path: string, errors: SceneError[]): string[] | undefined {
  const items = array(value, path, errors, 1, maxLeaves - 1);
  if (items === undefined) return undefined;
  const before = errors.length;
  const shown: string[] = [];
  for (const [i, item] of items.entries()) {
    if (typeof item !== "string") {
      errors.push({ path: pointer(path, i), message: "a leaf of the tree" });
    } else if (shown.includes(item)) {
      errors.push({ path: pointer(path, i), message: "a way named once" });
    } else {
      shown.push(item);
    }
  }
  return errors.length > before ? undefined : shown;
}

/** Every node of the tree of a map's roads grown whole: the start the root's one child. */
export const roadTreeOf = (roads: Roads): Map<string, Node> =>
  layTree((branch) => placesAfter(roads, branch));

/**
 * The roads and their tree: at most maxLeaves leaves grown whole, a branch of at most maxRoute
 * places, counted before the tree is laid, so that a map of many roads is refused unwalked.
 */
function readMap(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Pick<Scene, "roads" | "depth" | "nodes"> | undefined {
  const roads = readRoads(root, errors, things);
  if (roads === undefined) return undefined;
  const size = sizeOf(roads, maxLeaves);
  if (size.leaves > maxLeaves) {
    errors.push({ path: "/roads", message: `a tree of at most ${maxLeaves} leaves grown whole` });
    return undefined;
  }
  if (size.route > maxRoute) {
    errors.push({ path: "/roads", message: `a walk of at most ${maxRoute} places` });
    return undefined;
  }
  return { roads, depth: size.route, nodes: roadTreeOf(roads) };
}

/** The members of the choices that stand only beside one group, or beside the roads. */
const beside: Readonly<Record<string, "from" | "roads">> = {
  pick: "from",
  repeat: "from",
  ways: "from",
  order: "from",
  start: "roads",
  end: "roads",
  via: "roads",
};

/** The choices: levels, one group with what a way takes of it, or the roads of a map, one of them. */
function readChoices(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Pick<Scene, "levels" | "group" | "roads" | "depth" | "order" | "trees" | "nodes"> | undefined {
  const has = (name: string) => Object.hasOwn(root, name);
  const choices = ["levels", "from", "roads"].filter(has);
  const chosen = choices[0];
  if (chosen === undefined || choices.length > 1) {
    errors.push({ path: "", message: "the levels, one group from or the roads, one of them" });
    return undefined;
  }
  for (const [name, owner] of Object.entries(beside)) {
    if (has(name) && owner !== chosen) {
      const where = owner === "from" ? "one group from" : "the roads";
      errors.push({ path: `/${name}`, message: `only beside ${where}` });
    }
  }
  if (chosen === "roads") {
    const read = readMap(root, errors, things);
    if (read === undefined) return undefined;
    const trees = { any: read.nodes, after: read.nodes };
    return { levels: [], group: null, ...read, order: "any", trees };
  }
  if (chosen === "levels") {
    const levels = readLevels(root.levels, errors, things);
    if (levels === undefined) return undefined;
    const nodes = treeOf(levels);
    const trees = { any: nodes, after: nodes };
    return { levels, group: null, roads: null, depth: levels.length, order: "any", trees, nodes };
  }
  const read = readGroup(root, errors, things);
  if (read === undefined) return undefined;
  const { group, order } = read;
  const trees = { any: groupTreeOf(group, "any"), after: groupTreeOf(group, "after") };
  return { levels: [], group, roads: null, depth: group.pick, order, trees, nodes: trees[order] };
}

/**
 * A scene of tree as its schema has it, or every error it names. Beyond the schema it refuses a
 * level's thing the scene does not name, a thing two levels lay or none does, a group's thing the
 * scene does not name or the group names twice, a thing the group lacks, a pick past the group, a
 * tree of more than maxLeaves leaves grown whole, a node grown at the start, or one grows names,
 * that the tree in the scene's order lacks, that is a leaf, whose parent is not grown, or that is
 * named twice, grows beside moves without grow or with grow-all, two options of one ID, choose on a
 * scene with no options, grow-all on a scene with no group, grown asked of a scene that plays
 * neither grow nor grow-all, two things apart of one level, a rule of a place where a way is no
 * list or past the pick, a rule of two things of an order where a way orders no group's every thing
 * once, and an option's thing the scene does not name or the option names twice; and of roads, a
 * place the scene does not name, a road from a place to itself or between two places another road
 * joins, a thing no road reaches or of an ID past maxPlaceId characters, the end at the start, the
 * place to pass at either, a tree of more than maxLeaves leaves grown whole or a walk of more than
 * maxRoute places, rules beside them, and the way missing.
 */
export function readScene(input: unknown): Read<Scene> {
  if (isObject(input) && Object.hasOwn(input, "coins")) return readCoinsScene(input);
  const errors: SceneError[] = [];
  const optional = ["levels", "from", "pick", "repeat", "ways", "order"];
  optional.push("roads", "start", "end", "via");
  optional.push("rules", "grown", "grows", "ticks", "options", "moves", "goal");
  const root = object(input, "", errors, ["things"], optional);
  if (root === undefined) return { ok: false, errors };
  const things = readThings(root.things, errors);
  const choices = readChoices(root, errors, things);
  // The roads chosen alone: beside levels or a group the choice is refused already.
  const roads =
    ["levels", "from", "roads"].filter((name) => Object.hasOwn(root, name)).join() === "roads";
  if (roads && root.rules !== undefined) {
    errors.push({ path: "/rules", message: "rules only beside the levels or one group" });
  }
  const rules = roads ? [] : readRules(root.rules, errors, things, choices);
  const grown =
    root.grown === undefined ? [ROOT] : readNodes(root.grown, "/grown", errors, choices?.nodes);
  let ticks = false;
  if (typeof root.ticks === "boolean") ticks = root.ticks;
  else if (root.ticks !== undefined) errors.push({ path: "/ticks", message: "true or false" });
  const options =
    root.options === undefined
      ? null
      : readOptions(root.options, errors, things, root.repeat === true);
  const moves = readMoves(root.moves, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, null);
  const grows = readGrows(root.grows, errors, choices?.nodes, grown, moves);
  for (const name of ["take", "guess", "keep", "suppose"] as const) {
    if (moves?.has(name) === true) {
      errors.push({ path: "/moves", message: `${name} only where the scene has coins` });
    }
  }
  refuseOthers(moves, errors);
  if (roads && goal?.ways === "missing") {
    errors.push({ path: "/goal/ways/ask", message: "missing only beside the levels or one group" });
  }
  if (moves?.has("choose") === true && root.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  if (moves?.has("grow-all") === true && !Object.hasOwn(root, "from")) {
    errors.push({ path: "/moves", message: "grow-all only where the scene has one group" });
  }
  if (
    goal?.ways === "grown" &&
    moves !== undefined &&
    !moves.has("grow") &&
    !moves.has("grow-all")
  ) {
    errors.push({
      path: "/goal/ways",
      message: "grown only where the scene plays grow or grow-all",
    });
  }
  if (
    things === undefined ||
    choices === undefined ||
    rules === undefined ||
    grown === undefined ||
    grows === undefined ||
    options === undefined ||
    moves === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    scene: {
      things,
      ...choices,
      grown,
      grows,
      ticks,
      rules,
      options,
      grow: moves.has("grow"),
      growAll: moves.has("grow-all"),
      choose: moves.has("choose"),
      take: false,
      guess: false,
      keep: false,
      suppose: false,
      open: false,
      same: false,
      turn: false,
      lay: false,
      coins: null,
      choices: null,
      matches: null,
      cases: null,
      goal,
    },
  };
}

/** The moves of the modes that have no tree and no coins, each with what a scene of its mode has. */
const otherMoves = { open: "places", same: "places", turn: "matches", lay: "matches" } as const;

/** Refuses the moves of places and of matches on a scene of ways or of coins. */
function refuseOthers(moves: ReadonlySet<MoveName> | undefined, errors: SceneError[]): void {
  for (const [name, of] of Object.entries(otherMoves)) {
    if (moves?.has(name as MoveName) === true) {
      errors.push({ path: "/moves", message: `${name} only where the scene has ${of}` });
    }
  }
}

/** The tree of a scene of coins: the root alone, which no move grows. */
const rootAlone = layTree(() => []);

/**
 * A scene with none of the ways' choices, whose tree is the root alone, that plays the moves given:
 * what a scene of coins, of places or of matches starts from.
 */
export const treeless = (moves: ReadonlySet<MoveName>): Omit<Scene, "options" | "goal"> => ({
  things: new Map(),
  levels: [],
  group: null,
  roads: null,
  depth: 0,
  order: "any",
  trees: { any: rootAlone, after: rootAlone },
  nodes: rootAlone,
  grown: [],
  grows: null,
  ticks: false,
  rules: [],
  grow: false,
  growAll: false,
  choose: moves.has("choose"),
  take: moves.has("take"),
  guess: moves.has("guess"),
  keep: moves.has("keep"),
  suppose: moves.has("suppose"),
  open: moves.has("open"),
  same: moves.has("same"),
  turn: moves.has("turn"),
  lay: moves.has("lay"),
  coins: null,
  choices: null,
  matches: null,
  cases: null,
});

/**
 * What a scene of coins may not hold of the strip and the hidden coins: missing asked with no hidden
 * coin, or where no move answers it, neither guess nor choose; take beside guess, which would both
 * be a tap on a kind of the strip; guess with no strip to tap or no hidden coin to put it on; and
 * the strip played by take with no tray, which alone bounds the coins it gives.
 */
function hiddenErrors(
  coins: Coins | undefined,
  moves: ReadonlySet<MoveName> | undefined,
  goal: Goal | undefined | null,
): SceneError[] {
  if (coins === undefined) return [];
  const errors: SceneError[] = [];
  const hidden = hasHidden(coins);
  if (goal?.coins === "missing" && !hidden) {
    errors.push({ path: "/goal/coins", message: "missing only where a holder has a hidden coin" });
  }
  if (moves === undefined) return errors;
  if (goal?.coins === "missing" && !moves.has("guess") && !moves.has("choose")) {
    errors.push({
      path: "/goal/coins",
      message: "missing only where the scene plays guess or choose",
    });
  }
  if (moves.has("take") && moves.has("guess")) {
    errors.push({ path: "/moves", message: "take or guess, one of them" });
  }
  if (moves.has("guess") && coins.strip === null) {
    errors.push({ path: "/moves", message: "guess only where the scene has a strip" });
  }
  if (moves.has("guess") && !hidden) {
    errors.push({ path: "/moves", message: "guess only where a holder has a hidden coin" });
  }
  if (moves.has("take") && coins.strip !== null && coins.tray === null) {
    errors.push({ path: "/coins/tray", message: "the tray, where take plays the strip" });
  }
  return errors;
}

/**
 * What a scene of coins may not hold of the table of ways: the table with no goal of the ways,
 * whose price its lines pay; ways asked with a hidden coin; keep with no table, no tray or no take,
 * which lays the payment it keeps; and a line supposed with no tray to lie on, or beside another
 * goal or none, whose answer would lie in the slots it takes.
 */
function waysErrors(
  coins: Coins | undefined,
  moves: ReadonlySet<MoveName> | undefined,
  goal: Goal | undefined | null,
): SceneError[] {
  if (coins === undefined) return [];
  const errors: SceneError[] = [];
  if (coins.table !== null && goal !== undefined && goal?.coins !== "ways") {
    errors.push({ path: "/coins/table", message: "the table only where the goal asks the ways" });
  }
  if (goal?.coins === "ways" && hasHidden(coins)) {
    errors.push({ path: "/goal/coins", message: "ways only where no coin is hidden" });
  }
  if (moves === undefined) return errors;
  if (moves.has("keep") && (coins.table === null || coins.tray === null || !moves.has("take"))) {
    errors.push({
      path: "/moves",
      message: "keep only where the scene has the table and the tray and plays take",
    });
  }
  const asked = goal === undefined || goal?.coins === "ways";
  if (moves.has("suppose") && (coins.tray === null || !asked)) {
    errors.push({
      path: "/moves",
      message: "suppose only where the scene has the tray and the goal asks the ways",
    });
  }
  if (moves.has("suppose") && coins.table === null && kindsOf(coins).length > maxColumns) {
    errors.push({
      path: "/moves",
      message: `suppose only beside at most ${maxColumns} kinds of coins`,
    });
  }
  return errors;
}

/**
 * A scene of coins as its schema has it, or every error it names. Beyond the schema it refuses two
 * holders or two goods of one ID, a goal's good the scene lacks, an option that names things, grow
 * and grow-all, which grow the ways' tree, the fewest coins asked of a scene that plays no take,
 * and what hiddenErrors and waysErrors name.
 */
function readCoinsScene(input: { readonly [member: string]: unknown }): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["coins"], ["options", "moves", "goal"]) ?? input;
  const coins = readCoins(root.coins, errors, readLabel);
  const options = root.options === undefined ? null : readOptions(root.options, errors, new Map());
  const moves = readMoves(root.moves, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors, coins);
  if (moves?.has("grow") === true || moves?.has("grow-all") === true) {
    errors.push({ path: "/moves", message: "grow and grow-all only beside the ways' choices" });
  }
  refuseOthers(moves, errors);
  if (moves?.has("choose") === true && root.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  if (goal?.coins === "fewest" && moves?.has("take") === false) {
    errors.push({ path: "/goal/coins", message: "fewest only where the scene plays take" });
  }
  errors.push(...hiddenErrors(coins, moves, goal), ...waysErrors(coins, moves, goal));
  if (
    coins === undefined ||
    options === undefined ||
    moves === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    scene: { ...treeless(moves), options, coins, goal },
  };
}
