// A scene of the kind tree in its mode of ways: the choices, each level a group of things, and the
// tree of them laid from its root, a branch for each choice, so that the tree read down its leaves
// is the list of ways in order. A node is a branch from the root, named by its things' IDs joined
// by dots, "bus.kite"; grow lays its children, the next level's things; the options are pills a tap
// chooses among; and at most one goal — how many ways there are, read off the scene, or the tree
// grown whole. The reading finds no answer: what a goal asks is the kind's.
import { array, isObject, map, object, pointer, string } from "../../cores/json.js";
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

/** The most things a scene names: four in each of the most levels. */
export const maxThings = 12;

/** The most levels of choices, and the most things of one level. */
export const maxLevels = 3;
export const maxInLevel = 4;

/**
 * The most leaves of the tree grown whole: a row for each on the panel, so that a phone's sheet holds
 * the tree, and the state graph of a tree that grows stays small.
 */
export const maxLeaves = 24;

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

/** An option's ID: kebab-case, from a letter or a digit, as a number in figures, "12", is. */
export const optionPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** What a tap may play: grow a node, or choose an option. */
export const moveNames = ["grow", "choose"] as const;
export type MoveName = (typeof moveNames)[number];

/** What a goal of ways asks: how many ways there are, or the tree grown whole. */
export const askNames = ["count", "grown"] as const;
export type AskName = (typeof askNames)[number];

/**
 * How a thing looks: a picture of the line's set, with a name where it is a friend; a name tag
 * alone, where the task has no picture; a shape of a colour; or a bead, a colour alone.
 */
export type Thing =
  | { readonly picture: Picture; readonly name?: string }
  | { readonly name: string }
  | { readonly shape: Shape; readonly color: Color }
  | { readonly bead: Color };

/** A level of the choices: its things, left to right, and its label, the module's words. */
export interface Level {
  readonly label: string | null;
  readonly things: readonly string[];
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

export interface Option {
  readonly id: string;
  readonly label: string;
}

export type Goal = { readonly ways: AskName };

export interface Scene {
  readonly things: ReadonlyMap<string, Thing>;
  readonly levels: readonly Level[];
  /** Every node of the tree grown whole, by its ID, top to bottom: each before its children. */
  readonly nodes: ReadonlyMap<string, Node>;
  /** The nodes grown at the start, sorted by UTF-16 code units. */
  readonly grown: readonly string[];
  /** Whether a tick cell stands beside each leaf, for the pen; it changes no rule. */
  readonly ticks: boolean;
  readonly options: readonly Option[] | null;
  readonly grow: boolean;
  readonly choose: boolean;
  readonly goal: Goal | null;
}

/** A node's ID: the root's, or its branch's things joined by dots. */
export const nodeId = (branch: readonly string[]): string =>
  branch.length === 0 ? ROOT : branch.join(".");

/** An option's part. */
export const optionPart = (id: string): string => `option-${id}`;

/** The leaves of the tree grown whole, top to bottom. */
export const leaves = (scene: Pick<Scene, "nodes">): Node[] =>
  [...scene.nodes.values()].filter((node) => node.children.length === 0);

/** Text sorted by UTF-16 code units, as a state names nodes, whatever the locale. */
export const byUnits = (a: string, b: string): number => Number(a > b) - Number(a < b);

/** A text of 1 to maxLabel characters, as the schema's lengths count them. */
function readLabel(value: unknown, path: string, errors: SceneError[]): string | undefined {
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
  const look = has("card") ? undefined : readLook(value, path, errors, pictures);
  if (look === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a picture, a name tag, a shape or a bead" });
  }
  return look === undefined || errors.length > before ? undefined : (look as Thing);
}

function readThings(value: unknown, errors: SceneError[]): Map<string, Thing> | undefined {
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

/** Every node of the tree grown whole, top to bottom, each before its children. */
export function treeOf(levels: readonly Level[]): Map<string, Node> {
  const nodes = new Map<string, Node>();
  const lay = (branch: readonly string[], parent: string | null): void => {
    const id = nodeId(branch);
    const next = levels[branch.length]?.things ?? [];
    const children = next.map((thing) => nodeId([...branch, thing]));
    nodes.set(id, { id, branch, depth: branch.length, parent, children });
    for (const thing of next) lay([...branch, thing], id);
  };
  lay([], null);
  return nodes;
}

/** The nodes grown at the start: each a node of the tree whose parent is grown too, none a leaf. */
function readGrown(
  value: unknown,
  errors: SceneError[],
  nodes: ReadonlyMap<string, Node> | undefined,
): string[] | undefined {
  if (value === undefined) return [ROOT];
  const path = "/grown";
  const items = array(value, path, errors);
  if (items === undefined) return undefined;
  const before = errors.length;
  const given = new Set(items.filter((item): item is string => typeof item === "string"));
  const grown = new Set<string>();
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const node = typeof item === "string" ? nodes?.get(item) : undefined;
    if (typeof item !== "string" || (nodes !== undefined && node === undefined)) {
      errors.push({ path: at, message: "a node of the tree" });
    } else if (grown.has(item)) {
      errors.push({ path: at, message: "a node named once" });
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

function readOptions(value: unknown, errors: SceneError[]): Option[] | undefined {
  const path = "/options";
  const items = array(value, path, errors, minOptions, maxOptions);
  if (items === undefined) return undefined;
  const before = errors.length;
  const options: Option[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["id", "label"]);
    if (members === undefined) continue;
    const id = members.id;
    if (typeof id !== "string" || id.length > maxIdLength || !optionPattern.test(id)) {
      errors.push({
        path: pointer(at, "id"),
        message: `an option's ID in kebab-case of 1 to ${maxIdLength} characters`,
      });
    } else if (options.some((other) => other.id === id)) {
      errors.push({ path: pointer(at, "id"), message: "an option's ID of its own" });
    }
    const label = readLabel(members.label, pointer(at, "label"), errors);
    if (typeof id === "string" && label !== undefined) options.push({ id, label });
  }
  return errors.length > before ? undefined : options;
}

/** What a tap plays, each named once; none where left out. */
function readMoves(value: unknown, errors: SceneError[]): Set<MoveName> | undefined {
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

function readGoal(value: unknown, errors: SceneError[]): Goal | undefined {
  const path = "/goal";
  const members = object(value, path, errors, [], ["ways"]);
  if (members === undefined) return undefined;
  if (!Object.hasOwn(members, "ways")) {
    errors.push({ path, message: "one goal, of ways" });
    return undefined;
  }
  const at = pointer(path, "ways");
  const ways = object(members.ways, at, errors, ["ask"]);
  if (ways === undefined) return undefined;
  const ask = string(
    ways.ask,
    pointer(at, "ask"),
    errors,
    askNames,
    `one of ${askNames.join(", ")}`,
  );
  return ask === undefined ? undefined : { ways: ask as AskName };
}

/**
 * A scene of tree as its schema has it, or every error it names. Beyond the schema it refuses a
 * level's thing the scene does not name, a thing two levels lay or none does, a tree of more than
 * maxLeaves leaves grown whole, a node grown at the start that the tree lacks, that is a leaf, whose
 * parent is not grown, or that is named twice, two options of one ID, choose on a scene with no
 * options, and grown asked of a scene that does not play grow.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const optional = ["grown", "ticks", "options", "moves", "goal"];
  const root = object(input, "", errors, ["things", "levels"], optional);
  if (root === undefined) return { ok: false, errors };
  const things = readThings(root.things, errors);
  const levels = readLevels(root.levels, errors, things);
  const nodes = levels === undefined ? undefined : treeOf(levels);
  const grown = readGrown(root.grown, errors, nodes);
  let ticks = false;
  if (typeof root.ticks === "boolean") ticks = root.ticks;
  else if (root.ticks !== undefined) errors.push({ path: "/ticks", message: "true or false" });
  const options = root.options === undefined ? null : readOptions(root.options, errors);
  const moves = readMoves(root.moves, errors);
  const goal = root.goal === undefined ? null : readGoal(root.goal, errors);
  if (moves?.has("choose") === true && root.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  if (goal?.ways === "grown" && moves !== undefined && !moves.has("grow")) {
    errors.push({ path: "/goal/ways", message: "grown only where the scene plays grow" });
  }
  if (
    things === undefined ||
    levels === undefined ||
    nodes === undefined ||
    grown === undefined ||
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
      levels,
      nodes,
      grown,
      ticks,
      options,
      grow: moves.has("grow"),
      choose: moves.has("choose"),
      goal,
    },
  };
}
