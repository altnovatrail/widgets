// A scene of the kind expr, a number machine: the chain from the left, tiles and boxes in turn, a
// tile a number, the asked "?" or empty, a box an operation that adds or takes away, multiplies or
// divides, doubles or halves, or "?" where it is asked; beside it the machine turned round, a box under each box, empty or given; the row of options of
// number cards and operation cards; the numbers a fork's option lays in the tile in; and the
// goal: the number of a tile left to fill, asked or empty, what the box asked does, the turned
// machine filled, or every empty tile filled. The reading tells every tile's number and every
// box's operation from what the scene gives, so that a goal's answer is read off the scene with no
// search. A scene of rule cards or of a walk along arrows gives its own member in place of the
// chain, read by rules.ts and walk.ts beside the things they draw, and one with a letter its own,
// read by letterScene.ts.
import { array, object, pointer } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import {
  ASKED,
  apply,
  type Box,
  type Card,
  isNumber,
  isWord,
  maxFactor,
  maxNumber,
  maxStep,
  minFactor,
  minNumber,
  type Op,
  opOf,
  opPart,
  opposite,
  opText,
  opWords,
  runOf,
  type Tile,
  type Told,
  tell,
  tilePart,
  turnedPart,
} from "./chain.js";
import { type LetterScene, readLetterScene } from "./letterScene.js";
import { type RulesScene, readRules } from "./rules.js";
import { maxBox, readThings, readBox as readThingsBox } from "./things.js";
import { readWalk, type WalkScene } from "./walk.js";

/** The fewest and the most boxes of a chain: one, as the topic's machines start, and three. */
export const minOps = 1;
export const maxOps = 3;

/** The most places a chain leaves to fill: tiles, a box asked and turned boxes, together. */
export const maxToFill = 4;

/** The greatest number a chain tells whose fork may leave its numbers unnamed, `true`. */
export const maxUnnamed = 100;

/** The goals, by their one member. */
export const goalNames = ["tile", "op", "turned", "run"] as const;

/**
 * The goal: the number of a tile left to fill, asked or empty, by its part; what the box asked does, by its part; every
 * turned box the opposite of its box; or every tile the scene leaves to fill holding its number.
 */
export type Goal =
  | { readonly tile: string }
  | { readonly op: string }
  | { readonly turned: true }
  | { readonly run: true };

/** A place to fill: its part, and whether it takes a number or an operation. */
export interface Place {
  readonly part: string;
  readonly takes: "number" | "op";
}

export interface ChainScene {
  readonly mode: "chain";
  /** What the scene gives each box, in order from the left. */
  readonly ops: readonly Box[];
  /** What the scene gives each tile, one more than the boxes. */
  readonly tiles: readonly Tile[];
  /** The turned machine, an item under each box, empty or given; null where the scene has none. */
  readonly turned: readonly Box[] | null;
  /** The row of options, its cards in the order it shows them. */
  readonly box: readonly Card[];
  /** What choose takes: the cards of the box. */
  readonly choices: readonly Card[];
  /** The numbers a fork's option lays in the tile in, the move suppose; null on no fork. */
  readonly suppose: readonly number[] | null;
  readonly goal: Goal | null;
  /** Every tile's number and every box's operation, as the chain tells them. */
  readonly told: Told;
  /** The places to fill, along the chain from the left and then along the turned machine. */
  readonly places: readonly Place[];
}

/** A scene of the kind: a number machine, rule cards, a walk along arrows or a letter's picture. */
export type Scene = ChainScene | RulesScene | WalkScene | LetterScene;

/** The places a scene leaves to fill, in the order a state lists them. */
function placesOf(ops: readonly Box[], tiles: readonly Tile[], turned: readonly Box[] | null) {
  const places: Place[] = [];
  tiles.forEach((tile, i) => {
    if (typeof tile !== "number") places.push({ part: tilePart(i + 1), takes: "number" });
    if (i < ops.length && ops[i] === null) places.push({ part: opPart(i + 1), takes: "op" });
  });
  turned?.forEach((box, i) => {
    if (box === null) places.push({ part: turnedPart(i + 1), takes: "op" });
  });
  return places;
}

/** What an operation's text may be, in a message: a step, a box that multiplies or divides, or a word. */
const opMessage = `an operation, "+1" to "+${maxStep}" or "-1" to "-${maxStep}", "×${minFactor}" to "×${maxFactor}" or "÷${minFactor}" to "÷${maxFactor}", or ${opWords.map((w) => `"${w}"`).join(" or ")}`;

/** An operation's text, or "?" where asked is allowed. */
function readOp(
  value: unknown,
  path: string,
  errors: SceneError[],
  asked: boolean,
): Box | undefined {
  if (asked && value === ASKED) return null;
  const op = opOf(value);
  if (op === undefined) {
    errors.push({
      path,
      message: `${opMessage}${asked ? ', or "?"' : ""}`,
    });
  }
  return op;
}

function readTile(value: unknown, path: string, errors: SceneError[]): Tile | undefined {
  if (value === null || value === ASKED) return value;
  if (typeof value === "number" && isNumber(value)) return value;
  errors.push({ path, message: `a number from ${minNumber} to ${maxNumber}, "?" or null` });
  return undefined;
}

function readChain(value: unknown, errors: SceneError[]) {
  const chain = object(value, "/chain", errors, ["ops", "tiles"]);
  if (chain === undefined) return undefined;
  const opsIn = array(chain.ops, "/chain/ops", errors, minOps, maxOps);
  const ops = opsIn?.map((op, i) => readOp(op, pointer("/chain/ops", i), errors, true));
  const tilesIn = array(chain.tiles, "/chain/tiles", errors, minOps + 1, maxOps + 1);
  const tiles = tilesIn?.map((tile, i) => readTile(tile, pointer("/chain/tiles", i), errors));
  if (ops === undefined || tiles === undefined) return undefined;
  if (tiles.length !== ops.length + 1) {
    errors.push({ path: "/chain/tiles", message: "one tile more than the boxes" });
    return undefined;
  }
  if (ops.includes(undefined) || tiles.includes(undefined)) return undefined;
  const asked = [...ops.filter((op) => op === null), ...tiles.filter((tile) => tile === ASKED)];
  if (asked.length > 1) {
    errors.push({ path: "/chain", message: 'a chain that asks one tile or box at most, by "?"' });
    return undefined;
  }
  return { ops: ops as Box[], tiles: tiles as Tile[] };
}

function readTurned(value: unknown, ops: readonly Box[], told: Told, errors: SceneError[]) {
  const items = array(value, "/turned", errors, minOps, maxOps);
  if (items === undefined) return undefined;
  if (items.length !== ops.length) {
    errors.push({ path: "/turned", message: "a turned box under each box" });
    return undefined;
  }
  const turned = items.map((item, i) =>
    item === null ? null : readOp(item, pointer("/turned", i), errors, false),
  );
  if (turned.includes(undefined)) return undefined;
  for (const [i, box] of turned.entries()) {
    // A turned box the scene gives shows the machine undone: the opposite of the box above.
    if (box !== null && box !== opposite(told.ops[i] as Op)) {
      errors.push({ path: pointer("/turned", i), message: "the opposite of the box above it" });
      return undefined;
    }
  }
  return turned as Box[];
}

function readBox(value: unknown, errors: SceneError[]): Card[] | undefined {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return undefined;
  const cards: Card[] = [];
  for (const [i, item] of items.entries()) {
    const path = pointer("/box", i);
    if (typeof item === "number" ? !isNumber(item) : opOf(item) === undefined) {
      errors.push({
        path,
        message: `a number from ${minNumber} to ${maxNumber}, or ${opMessage}`,
      });
      return undefined;
    }
    if (cards.includes(item as Card)) {
      errors.push({ path, message: "a card the box holds once" });
      return undefined;
    }
    cards.push(item as Card);
  }
  return cards;
}

function readGoal(
  value: unknown,
  scene: { ops: readonly Box[]; tiles: readonly Tile[]; turned: readonly Box[] | null },
  errors: SceneError[],
): Goal | undefined {
  const goal = object(value, "/goal", errors, [], [...goalNames]);
  if (goal === undefined) return undefined;
  const names = Object.keys(goal);
  if (names.length !== 1) {
    errors.push({ path: "/goal", message: `one member of ${goalNames.join(", ")}` });
    return undefined;
  }
  const [name] = names as [(typeof goalNames)[number]];
  const at = goal[name];
  if (name === "tile" || name === "op") {
    const open =
      name === "tile"
        ? scene.tiles.flatMap((tile, i) => (typeof tile === "number" ? [] : [tilePart(i + 1)]))
        : scene.ops.flatMap((op, i) => (op === null ? [opPart(i + 1)] : []));
    if (typeof at !== "string" || !open.includes(at)) {
      const message = name === "tile" ? "a tile asked or left empty" : "the box asked";
      errors.push({ path: "/goal", message });
      return undefined;
    }
    return name === "tile" ? { tile: at } : { op: at };
  }
  if (at !== true) {
    errors.push({ path: pointer("/goal", name), message: "true" });
    return undefined;
  }
  if (name === "turned" && scene.turned === null) {
    errors.push({ path: "/goal", message: "a turned machine, which the goal fills" });
    return undefined;
  }
  return name === "turned" ? { turned: true } : { run: true };
}

/**
 * The box asked as the row of options tells it: the operation of its card that takes the number
 * before to the number after, "×7" or "+18" or "halve", or, under it in a machine turned round, the
 * opposite of its card that takes it back; the step where none does either. Refused where two cards
 * do it, or one does and another undoes something else, since a right card would be judged wrong.
 */
function askedOf(
  ops: readonly Box[],
  told: Told,
  box: readonly Card[],
  turned: boolean,
  errors: SceneError[],
): Told | undefined {
  const asked = ops.indexOf(null);
  if (asked < 0) return told;
  const [before, after] = [told.tiles[asked] as number, told.tiles[asked + 1] as number];
  // The operations of the cards that take one number to another.
  const taking = (from: number, to: number) =>
    box.flatMap((card) => {
      const op = opOf(card);
      return op !== undefined && apply(op, from) === to ? [op] : [];
    });
  const undone = turned ? taking(after, before).map(opposite) : [];
  const [does, ...more] = new Set([...taking(before, after), ...undone]);
  if (more.length > 0) {
    const message = "one card at most that does what the box asked does";
    errors.push({ path: "/box", message: turned ? `${message}, and one that undoes it` : message });
    return undefined;
  }
  return { ...told, ops: told.ops.map((op, i) => (i === asked ? (does ?? op) : op)) };
}

/**
 * Whether a scene writes one deed two ways, a box or a card by its word, "double" or "halve", and
 * another as "×2" or "÷2": of two cards that do the same, or a card that undoes a box by the other
 * way, one would be judged wrong.
 */
const twoWays = (items: readonly (Box | Card)[]): boolean =>
  items.some(isWord) && ["×2", "÷2"].some((text) => items.includes(text as Card));

/**
 * The numbers a fork supposes where the scene leaves them unnamed: 0 to the ten at or above the
 * greatest number the chain tells, 20 at least. Each number supposed is a state beside every way of
 * filling the places, so a range of 0 to 100 on every fork would pass the limit of work beside two
 * cards, where a machine of numbers to 20 keeps 0 to 20.
 */
const unnamed = (told: Told): readonly number[] => {
  const most = Math.max(20, Math.ceil(Math.max(...told.tiles) / 10) * 10);
  return Array.from({ length: most - minNumber + 1 }, (_, i) => minNumber + i);
};

/**
 * The numbers a fork supposes: those the scene names, each one that runs through every box, since a
 * fork's option that stops at a box shows no number that came out; or, by `true`, the range of a
 * chain of numbers to 100. Null on no fork, undefined where they are refused.
 */
function readSuppose(
  value: unknown,
  chain: { readonly ops: readonly Box[]; readonly tiles: readonly Tile[] },
  told: Told,
  errors: SceneError[],
): readonly number[] | null | undefined {
  if (value === undefined || value === false) return null;
  const path = "/suppose";
  if (typeof chain.tiles[0] === "number" || chain.ops.includes(null)) {
    const message = "a chain whose tile in is asked or empty and whose boxes are known";
    errors.push({ path, message });
    return undefined;
  }
  if (value === true) {
    if (Math.max(...told.tiles) <= maxUnnamed) return unnamed(told);
    const message = `the numbers supposed, each named, where the chain tells one past ${maxUnnamed}`;
    errors.push({ path, message });
    return undefined;
  }
  const numbers = value as readonly number[];
  numbers.forEach((n, i) => {
    if (runOf(told.ops, [], n).ring !== null) {
      const message = `a number the boxes keep whole and from ${minNumber} to ${maxNumber}`;
      errors.push({ path: pointer(path, i), message });
    }
  });
  return numbers;
}

/** Whether the member suppose is what the schema takes, its errors told: true, false or the numbers named. */
function checkSuppose(value: unknown, errors: SceneError[]): void {
  if (value === undefined || typeof value === "boolean") return;
  const path = "/suppose";
  if (!Array.isArray(value)) {
    errors.push({ path, message: "true, false or the numbers supposed" });
    return;
  }
  const numbers = array(value, path, errors, 1, maxBox) ?? [];
  numbers.forEach((n, i) => {
    if (typeof n !== "number" || !isNumber(n)) {
      const message = `a number from ${minNumber} to ${maxNumber}`;
      errors.push({ path: pointer(path, i), message });
    } else if (numbers.indexOf(n) < i) {
      errors.push({ path: pointer(path, i), message: "a number the fork supposes once" });
    }
  });
}

/** The answer of a goal of a tile or a box, a number or an operation's text; null for another. */
export function answerOf(scene: { readonly goal: Goal | null; readonly told: Told }): Card | null {
  const { goal, told } = scene;
  if (goal === null) return null;
  if ("tile" in goal) return told.tiles[Number(goal.tile.slice("tile-".length)) - 1] as number;
  if ("op" in goal) return opText(told.ops[Number(goal.op.slice("op-".length)) - 1] as Op);
  return null;
}

const members = ["chain", "turned", "box", "suppose", "goal", "things", "rules", "walk", "letter"];

/** The members that say what a scene is, one of which it gives. */
const modes = ["chain", "rules", "walk", "letter"] as const;

/**
 * A scene read by the kind's schema, and refused where the schema cannot say it: of a chain, given
 * numbers that do not tell every tile or disagree, a number in or out of a box past 0 to 10,000 or
 * a division that leaves something over, an asked box that would do nothing, a box of options that
 * holds two cards that do what the box asked does, a scene that writes a double or a half both by
 * its word and as "×2" or "÷2", a turned box given that is not the opposite of its box, more places
 * to fill than a chain fills, a card given twice, a fork whose tile in is given or whose box is
 * asked, one of a number that stops at a box or, past numbers to 100, of numbers not named, a goal of a given tile or of a box not asked, and a goal
 * of a tile or a box whose answer the box lacks; of rule cards, of a walk and with a letter, what their
 * readings refuse.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, [], members);
  if (root === undefined) return { ok: false, errors };
  const given = modes.filter((mode) => root[mode] !== undefined);
  if (given.length !== 1) {
    errors.push({ path: "", message: `one member of ${modes.join(", ")}` });
    return { ok: false, errors };
  }
  const [mode] = given as [(typeof modes)[number]];
  if (mode === "chain") return readChainScene(root, errors);
  if (mode === "letter") return readLetterScene(root);
  for (const name of ["turned", "suppose"]) {
    if (root[name] !== undefined) {
      errors.push({ path: pointer("", name), message: "a member of a chain alone" });
    }
  }
  if (root.things === undefined) {
    errors.push({ path: "", message: 'the member "things" is missing' });
    return { ok: false, errors };
  }
  const things = readThings(root.things, errors);
  if (things === undefined) return { ok: false, errors };
  const box =
    root.box === undefined ? null : readThingsBox(things, root.box, errors, mode === "rules");
  if (box === undefined) return { ok: false, errors };
  const scene =
    mode === "rules"
      ? readRules(root.rules, root, things, box, errors)
      : readWalk(root.walk, root, things, box, errors);
  return scene === undefined || errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}

function readChainScene(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
): Read<Scene> {
  if (root.things !== undefined) {
    errors.push({ path: "/things", message: "a member of rule cards or a walk alone" });
  }
  const chain = readChain(root.chain, errors);
  const box = root.box === undefined ? [] : readBox(root.box, errors);
  checkSuppose(root.suppose, errors);
  if (chain === undefined || box === undefined || errors.length > 0) return { ok: false, errors };
  const tellsAll = tell(chain.ops, chain.tiles);
  if ("message" in tellsAll) {
    return { ok: false, errors: [{ path: `/chain/${tellsAll.at}`, message: tellsAll.message }] };
  }
  const told = askedOf(chain.ops, tellsAll, box, Array.isArray(root.turned), errors);
  if (told === undefined) return { ok: false, errors };
  const turned =
    root.turned === undefined ? null : readTurned(root.turned, chain.ops, told, errors);
  if (turned === undefined) return { ok: false, errors };
  const goal = root.goal === undefined ? null : readGoal(root.goal, { ...chain, turned }, errors);
  if (goal === undefined) return { ok: false, errors };
  const places = placesOf(chain.ops, chain.tiles, turned);
  if (places.length > maxToFill) {
    errors.push({ path: "", message: `a chain of at most ${maxToFill} places to fill` });
  }
  if (twoWays([...chain.ops, ...(turned ?? []), ...box])) {
    const message = 'a double or a half written one way, by its word or as "×2" and "÷2"';
    errors.push({ path: "", message });
  }
  const suppose = readSuppose(root.suppose, chain, told, errors) ?? null;
  const scene: ChainScene = {
    mode: "chain",
    ...chain,
    turned,
    box,
    choices: box,
    suppose,
    goal,
    told,
    places,
  };
  const answer = answerOf(scene);
  if (answer !== null && !box.includes(answer)) {
    errors.push({ path: "/box", message: "a box that holds the goal's answer" });
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, scene };
}
