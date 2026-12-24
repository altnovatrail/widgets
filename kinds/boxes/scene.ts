// A scene of the kind boxes: a bag of balls by colours — a jar, a box or a basket —, a table under
// it with a box for each colour, the button's words where the bag plays against the child, the
// options a tap chooses among, what a tap plays and at most one goal, what the child wants from
// the bag. A ball taken out of the bag goes to its colour's box, so
// the table is the handful taken, whatever came first. The reading finds no answer: what a goal
// asks is the kind's.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { colors as lineColors, maxIdLength } from "../line/things.js";

/** How the bag looks; it changes no rule. */
export const looks = ["jar", "box", "basket"] as const;
export type Look = (typeof looks)[number];

/** The colours of a ball: the line's eight, and the three the topic's balls add. */
export const colors = [...lineColors, "brown", "black", "gray"] as const;
export type Color = (typeof colors)[number];

/** The most colours of a bag, the most balls of one colour and the most balls in all. */
export const maxColors = 4;
export const maxCount = 12;
export const maxBalls = 24;

/** The fewest and the most parts of a wish of parts. */
export const minParts = 2;
export const maxParts = 3;

/** The fewest and the most options a tap chooses among: a phone's line of pills. */
export const minOptions = 2;
export const maxOptions = 6;

/** The longest label of an option, in characters. */
export const maxLabel = 24;

/** An option's ID: kebab-case, from a letter or a digit, as a number in figures, "12", is. */
export const optionPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * What a tap may play: take a ball of a colour out, chosen by the child; draw a ball without
 * looking, the bag answering against the goal; or choose an option.
 */
export const moveNames = ["out", "draw", "choose"] as const;
export type MoveName = (typeof moveNames)[number];

/**
 * The goals: unlucky, the most balls the table can hold without what is wanted; sure, the fewest
 * balls drawn that hold it whatever the bag gives.
 */
export const goalNames = ["unlucky", "sure"] as const;
export type GoalName = (typeof goalNames)[number];

/** The balls of one colour in the bag. */
export interface Balls {
  readonly color: Color;
  readonly count: number;
}

export interface Option {
  readonly id: string;
  readonly label: string;
}

/** A part of what the child wants: k balls of a colour. */
export interface WantPart {
  readonly k: number;
  readonly of: Color;
}

/**
 * What the child wants on the table: k balls of the colour `of`, or of any one colour where of is
 * null; or every part of `all` at once, a colour each. A scene's `each`, a ball of each colour it
 * names, is read as parts of one ball, every colour of the bag for `"each": true`.
 */
export type Want =
  { readonly k: number; readonly of: Color | null } | { readonly all: readonly WantPart[] };

/** The goal, by its name, and what the child wants. */
export interface Goal {
  readonly asks: GoalName;
  readonly want: Want;
}

export interface Scene {
  readonly look: Look;
  /** The bag's balls, a colour each, in the scene's order, which every list of colours keeps. */
  readonly balls: readonly Balls[];
  readonly options: readonly Option[] | null;
  readonly out: boolean;
  /** The words of the button that draws a ball without looking, where the scene plays draw. */
  readonly draw: { readonly label: string } | null;
  readonly choose: boolean;
  readonly goal: Goal | null;
}

/** The parts of the bag and the table, by the colour's name. */
export const rowPart = (color: string): string => `in-${color}`;
export const boxPart = (color: string): string => `box-${color}`;
/** A ball of a row or a slot of a box, counted from 1 at the left. */
export const placePart = (part: string, place: number): string => `${part}.${place}`;
/** An option's part. */
export const optionPart = (id: string): string => `option-${id}`;
/** The button's part. */
export const DRAW = "draw";

/** A text of 1 to maxLabel characters, as the schema's lengths count them. */
function readLabel(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > maxLabel) {
    errors.push({ path, message: `a text of 1 to ${maxLabel} characters` });
    return undefined;
  }
  return value;
}

const colorMessage = `one of ${colors.join(", ")}`;

/** The bag: its look and its balls, each colour once, at most maxBalls in all. */
function readBag(value: unknown, errors: SceneError[]): Pick<Scene, "look" | "balls"> | undefined {
  const path = "/bag";
  const before = errors.length;
  const members = object(value, path, errors, ["look", "balls"]);
  if (members === undefined) return undefined;
  const look = string(
    members.look,
    pointer(path, "look"),
    errors,
    looks,
    `one of ${looks.join(", ")}`,
  );
  const at = pointer(path, "balls");
  const items = array(members.balls, at, errors, 1, maxColors);
  const balls: Balls[] = [];
  for (const [i, item] of (items ?? []).entries()) {
    const where = pointer(at, i);
    const ball = object(item, where, errors, ["color", "count"]);
    if (ball === undefined) continue;
    const color = string(ball.color, pointer(where, "color"), errors, colors, colorMessage);
    const count = integer(ball.count, pointer(where, "count"), errors, 1, maxCount);
    if (color !== undefined && balls.some((other) => other.color === color)) {
      errors.push({ path: pointer(where, "color"), message: "a colour no other balls have" });
    } else if (color !== undefined && count !== undefined) {
      balls.push({ color: color as Color, count });
    }
  }
  if (errors.length === before && balls.reduce((sum, ball) => sum + ball.count, 0) > maxBalls) {
    errors.push({ path: at, message: `at most ${maxBalls} balls in all` });
  }
  return errors.length > before || look === undefined ? undefined : { look: look as Look, balls };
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

/** A colour the bag holds, by its name. */
function bagColor(
  value: unknown,
  path: string,
  errors: SceneError[],
  bag: readonly Balls[] | undefined,
): Color | undefined {
  const color = string(value, path, errors, colors, colorMessage);
  if (color === undefined) return undefined;
  if (bag !== undefined && !bag.some((ball) => ball.color === color)) {
    errors.push({ path, message: "a colour of the bag" });
    return undefined;
  }
  return color as Color;
}

const wantMessage = "each or all alone, or k with an optional of";

/** The colours each names, a ball of each: true for every colour of the bag, or a list of them. */
function readEach(
  value: unknown,
  at: string,
  errors: SceneError[],
  bag: readonly Balls[] | undefined,
): Want | undefined {
  const before = errors.length;
  // With no bag read, every colour is none, which every table would hold: the bag's own errors
  // refuse the scene.
  if (value === true) {
    return bag === undefined ? undefined : { all: bag.map(({ color }) => ({ k: 1, of: color })) };
  }
  if (!Array.isArray(value)) {
    errors.push({ path: at, message: "true, or a list of colours of the bag" });
    return undefined;
  }
  const items = array(value, at, errors, 1, maxColors) ?? [];
  const each: Color[] = [];
  for (const [i, item] of items.entries()) {
    const color = bagColor(item, pointer(at, i), errors, bag);
    if (color !== undefined && each.includes(color)) {
      errors.push({ path: pointer(at, i), message: "a colour named once" });
    } else if (color !== undefined) {
      each.push(color);
    }
  }
  return errors.length > before ? undefined : { all: each.map((of) => ({ k: 1, of })) };
}

/** The parts all gives, minParts to maxParts, each k balls of a colour of the bag no other names. */
function readAll(
  value: unknown,
  at: string,
  errors: SceneError[],
  bag: readonly Balls[] | undefined,
): Want | undefined {
  const before = errors.length;
  const items = array(value, at, errors, minParts, maxParts) ?? [];
  const all: WantPart[] = [];
  for (const [i, item] of items.entries()) {
    const where = pointer(at, i);
    const members = object(item, where, errors, ["k", "of"]);
    if (members === undefined) continue;
    const k = integer(members.k, pointer(where, "k"), errors, 1, maxCount);
    const of = bagColor(members.of, pointer(where, "of"), errors, bag);
    if (of !== undefined && all.some((part) => part.of === of)) {
      errors.push({ path: pointer(where, "of"), message: "a colour no other part has" });
    } else if (k !== undefined && of !== undefined) {
      all.push({ k, of });
    }
  }
  return errors.length > before ? undefined : { all };
}

/**
 * What the child wants, the members of a goal: k with an optional of; each alone, true or 1 to
 * maxColors colours of the bag, each once; or all alone, minParts to maxParts parts, each k balls
 * of a colour of its own.
 */
export function readWant(
  value: unknown,
  path: string,
  errors: SceneError[],
  bag: readonly Balls[] | undefined,
): Want | undefined {
  const before = errors.length;
  const members = object(value, path, errors, [], ["k", "of", "each", "all"]);
  if (members === undefined) return undefined;
  const forms = ["k", "each", "all"].filter((name) => Object.hasOwn(members, name));
  const [form] = forms;
  if (forms.length !== 1 || (form !== "k" && Object.hasOwn(members, "of"))) {
    errors.push({ path, message: wantMessage });
    return undefined;
  }
  if (form !== "k") {
    const want =
      form === "each"
        ? readEach(members.each, pointer(path, "each"), errors, bag)
        : readAll(members.all, pointer(path, "all"), errors, bag);
    return errors.length > before ? undefined : want;
  }
  const k = integer(members.k, pointer(path, "k"), errors, 1, maxCount);
  const of =
    members.of === undefined ? null : bagColor(members.of, pointer(path, "of"), errors, bag);
  return errors.length > before || k === undefined || of === undefined ? undefined : { k, of };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  bag: readonly Balls[] | undefined,
): Goal | undefined {
  const path = "/goal";
  const before = errors.length;
  const members = object(value, path, errors, [], [...goalNames]);
  if (members === undefined || errors.length > before) return undefined;
  const named = goalNames.filter((name) => Object.hasOwn(members, name));
  const asks = named[0];
  if (asks === undefined || named.length > 1) {
    errors.push({ path, message: `one goal, ${goalNames.join(" or ")}` });
    return undefined;
  }
  const want = readWant(members[asks], pointer(path, asks), errors, bag);
  return want === undefined ? undefined : { asks, want };
}

/** The button's words: an object of one label. */
function readButton(value: unknown, errors: SceneError[]): { label: string } | undefined {
  const members = object(value, "/draw", errors, ["label"]);
  if (members === undefined) return undefined;
  const label = readLabel(members.label, "/draw/label", errors);
  return label === undefined ? undefined : { label };
}

/** What a scene's moves need beside them: options for choose, the button and a goal for draw. */
function needs(
  input: { readonly [member: string]: unknown },
  moves: ReadonlySet<MoveName>,
  goal: Goal | null | undefined,
  errors: SceneError[],
): void {
  if (moves.has("choose") && input.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  if (moves.has("draw") && input.draw === undefined) {
    errors.push({ path: "/moves", message: "draw only beside the button's words, draw" });
  }
  if (!moves.has("draw") && input.draw !== undefined) {
    errors.push({ path: "/draw", message: "the button's words only where the scene plays draw" });
  }
  // The bag answers against what the goal wants, so a draw with no goal has no answer.
  if (moves.has("draw") && input.goal === undefined) {
    errors.push({ path: "/moves", message: "draw only where the scene has a goal" });
  }
  if (goal?.asks === "unlucky" && !moves.has("out")) {
    errors.push({ path: "/goal/unlucky", message: "unlucky only where the scene plays out" });
  }
}

/**
 * A scene of boxes as its schema has it, or every error it names. Beyond the schema it refuses a
 * colour two balls of the bag have, more than maxBalls balls in all, a colour of a goal the bag
 * lacks, two parts of a goal of one colour and two options of one ID; as the schema does, choose on
 * a scene with no options, draw with no button's words or no goal, the words with no draw, and
 * unlucky on a scene that does not play out, whose table no tap fills.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  if (!isObject(input)) return { ok: false, errors: [{ path: "", message: "an object" }] };
  object(input, "", errors, ["bag"], ["draw", "options", "moves", "goal"]);
  const bag = Object.hasOwn(input, "bag") ? readBag(input.bag, errors) : undefined;
  const button = input.draw === undefined ? null : readButton(input.draw, errors);
  const options = input.options === undefined ? null : readOptions(input.options, errors);
  const moves = readMoves(input.moves, errors);
  const goal = input.goal === undefined ? null : readGoal(input.goal, errors, bag?.balls);
  if (moves !== undefined) needs(input, moves, goal, errors);
  if (
    bag === undefined ||
    button === undefined ||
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
      ...bag,
      options,
      out: moves.has("out"),
      draw: button,
      choose: moves.has("choose"),
      goal,
    },
  };
}
