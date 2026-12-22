// A scene of the kind solids: a building of cubes on a floor of squares, its towers in one, two or
// three rows with an arrow at the front where the words give one, and a building beside it, as a
// task lays two; the squares the statement names it stands on, and the plan, the floor seen from
// above, that a learner fills with numbers, or the plan given with every tower's number, drawn in
// place of the building as a task's picture lays it; the views of it the scene lays — a grid a learner paints, a
// view given, or a view asked, a dashed box with "?" —; the row of options, the things a tap chooses among,
// pictures of the building, sides, other buildings and number cards; the scene's words for the
// arrow and the captions, since the widget knows no language; the views and the plan the panel
// keeps room for; the view the eye's view is laid beside where the scene lets the building be
// looked at from a side; or, in place of a building, dice standing still with flat faces beside
// them, "?" or their dots, and the supposition of dots on a flat face; and at most one goal: which
// picture shows the building from a side or from above, which side a view is seen from, which
// building gives every view the scene lays — a scene of that goal lays no building, its views
// standing for it —, how many cubes there are, the plan filled, how many cubes make the row a
// wall, or the dots across from a face, in sight or out of it. The reading refuses what the schema
// cannot say — rows of unlike lengths, more cubes than the kind's limit, an ID given twice, two
// things alike, a view given from a side that is not the building's from it, a floor the
// statement's ground does not tell, a wall the row cannot become, a die that shows two faces alike
// or across, a goal no thing of the box answers, or two do — and never takes what the schema
// refuses.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, maxWords } from "../line/things.js";
import {
  type Counted,
  countOf,
  groundErrors,
  maxWall,
  planError,
  type Wall,
  wallOf,
} from "./count.js";
import {
  type DiceGoal,
  type Die,
  type Dotted,
  dottedOf,
  type Face,
  inView,
  isDie,
  maxDots,
  type OutOfSight,
  outOfSight,
} from "./dice.js";
import { type From, froms, makersOf, type Rows, rowNames, sideView, topView } from "./views.js";

/** The most rows of a building, from the back, and the most places in a row. */
export const maxRows = 3;
export const maxPlaces = 5;

/** The most cubes of one tower, and of the whole building. */
export const maxTower = 5;
export const maxCubes = 20;

/** The tallest tower of grade 1's buildings, which a plan to fill takes at least. */
export const planTower = 4;

/**
 * The tallest column of a picture among the options: a line's towers added, as the option of a
 * learner who adds the stacks of a column in place of taking the tallest; a view the scene lays
 * is the building's, no taller than its tallest tower.
 */
export const maxColumn = maxRows * maxTower;

/** The most views a scene lays, the most things of the row of options and the most views kept room for. */
export const maxViews = 4;
export const maxBox = 6;
export const maxRoom = froms.length + 1;

/** The most buildings beside the building, and the greatest number on a card: two buildings' cubes. */
export const maxBeside = 1;
export const maxCard = 2 * maxCubes;

/**
 * The most dots a goal of dice asks: 20, as the topics of dice keep a sum of faces, which a card of
 * up to two buildings' cubes would let pass.
 */
export const maxDotted = 20;

/** What a panel keeps room for: a view's grid from a side or from above, or the plan. */
export const roomNames = [...froms, "plan"] as const;
export type RoomName = (typeof roomNames)[number];

/**
 * The words a building beside's ID may not begin with, the other parts of the panel, so that no
 * tower of it, "<id>-front-1", is the part of a view, a thing of the box or a square of the plan.
 */
export const besideIdStart = /^(view|box|plan)(-|$)/;

/** The most dice a scene lays, and the most flat faces beside them: each face of each out of sight. */
export const maxDice = 2;
export const maxFaces = maxDice * outOfSight.length;

/**
 * What a die's ID may not be: one that begins as the other parts of its panel, so that no face of
 * it, "<id>-top", is the part of a flat face or of a thing of the box; or one that ends in a face's
 * name, so that no die is a face of another, "a-top" beside "a".
 */
export const dieIdRefused = /^(face|box)(-|$)|-(top|front|right|bottom|back|left)$/;

/** A square of a building's floor, by its tower's part, as the statement names the ground. */
export const squarePattern = new RegExp(`^(${rowNames.join("|")})-[1-${maxPlaces}]$`);

/** The words a scene gives: the arrow's, and a caption for each side and for above. */
export const wordNames = ["arrow", ...froms] as const;
export type WordName = (typeof wordNames)[number];

/** A picture of a building: from a side, each column's height from the left, or from above. */
export type Picture =
  | { readonly shows: readonly number[] }
  | { readonly top: readonly (readonly number[])[] };

/** A view the scene lays: a grid to paint, a view asked, or a picture given. */
export type View =
  | {
      readonly id: string;
      readonly from: From;
      readonly paint: true;
      readonly label: string | null;
    }
  | { readonly id: string; readonly from: From; readonly ask: true; readonly label: string | null }
  | (Picture & { readonly id: string; readonly from: From | null; readonly label: string | null });

/** A side an eye looks from: every side of the building, not above it. */
export type Side = Exclude<From, "top">;
export const sides: readonly Side[] = froms.filter((from): from is Side => from !== "top");

/**
 * A thing of the row of options, by an ID of its own: a picture of a building; a side, in words, its label
 * or the scene's caption of the side; or a building, drawn with its front at the left where
 * `front` says so, as a task's pictures may lay their options; or a card of a number, whose ID is
 * its number in figures.
 */
export type Thing =
  | (Picture & { readonly id: string })
  | { readonly id: string; readonly side: From; readonly label: string | null }
  | { readonly id: string; readonly rows: Rows; readonly front: "left" | null }
  | { readonly id: string; readonly number: number };

/**
 * Which picture shows a side; which side a view given is seen from; which building it is; how many
 * cubes there are; the plan filled; how many cubes make the row a wall, given or a building beside;
 * the dots across from a face in sight, on the faces in sight, or on those out of sight.
 */
export type Goal =
  | { readonly view: From }
  | { readonly side: string }
  | { readonly building: true }
  | { readonly count: true }
  | { readonly plan: true }
  | { readonly complete: Wall | { readonly to: string } }
  | DiceGoal;

/** The goals of dice, which a scene of dice alone asks. */
const diceGoals = ["opposite", "seen", "hidden"] as const;

/**
 * What makes the answer's view, or each view of the answer's building, by the view's ID; or what
 * shows a number: each tower's cubes and the cubes hidden, what each tower of a wall needs, or the
 * dots of each face the number adds up.
 */
export type Witness =
  | ReturnType<typeof makersOf>
  | { readonly views: Readonly<Record<string, ReturnType<typeof makersOf>>> }
  | Counted["witness"]
  | Dotted["witness"];

/** A building beside the building, by an ID of its own, with its caption. */
export interface Building {
  readonly id: string;
  readonly rows: Rows;
  readonly label: string | null;
}

export interface Scene {
  /** The building's towers; null where the goal asks which building it is, or the scene lays dice. */
  readonly rows: Rows | null;
  /** The dice the scene lays in place of a building, and the flat faces beside them. */
  readonly dice: readonly Die[];
  readonly faces: readonly Face[];
  /** Whether a supposition lays dots on a flat face, as a fork's options play it. */
  readonly suppose: boolean;
  /** The building's caption, where the scene gives one. */
  readonly label: string | null;
  readonly beside: readonly Building[];
  /** The squares the statement names the building stands on, "row" for one row, or null. */
  readonly ground: "row" | readonly string[] | null;
  /** Whether the panel lays the plan, the floor seen from above, for a learner to fill. */
  readonly plan: boolean;
  /**
   * Whether the panel lays the plan given, each square with its tower's number, in place of the
   * building drawn in depth, as a task's picture gives the building by its plan.
   */
  readonly planGiven: boolean;
  readonly views: readonly View[];
  readonly box: readonly Thing[];
  readonly words: Readonly<Partial<Record<WordName, string>>>;
  readonly room: readonly RoomName[];
  /** The view given from a side that the eye's view is laid beside; null where none is looked at. */
  readonly look: string | null;
  readonly goal: Goal | null;
  /** The wall the goal asks the row made into; null where it asks none. */
  readonly wall: Wall | null;
  /**
   * The thing of the box that answers the goal, the number where the goal asks one, and what shows
   * it; null with no goal, and with the goal of the plan, which no thing answers.
   */
  readonly answer: {
    readonly thing: string;
    readonly value: number | null;
    readonly witness: Witness;
  } | null;
}

/** The cards of the row of options. */
export const cardsOf = (box: readonly Thing[]) =>
  box.flatMap((thing) => ("number" in thing ? [thing] : []));

/** The part of a thing among the options, "box-<id>". */
export const boxPart = (id: string) => `box-${id}`;

/** Where a view is seen from, in words: "from the front", "from above". */
const seen = (from: From) => (from === "top" ? "from above" : `from the ${from}`);

const idWhat = `an ID in kebab-case, at most ${maxIdLength} characters`;

/**
 * Two numbers at the end of an ID, which a view's may not have: the part of a view "a-1-2" would be
 * the part of the square 1-2 of a view "a".
 */
export const viewIdEnd = /-[0-9]+-[0-9]+$/;

function readId(value: unknown, path: string, errors: SceneError[], taken: Set<string>) {
  const id = string(value, path, errors, idPattern, idWhat);
  if (id === undefined) return undefined;
  if (id.length > maxIdLength) {
    errors.push({ path, message: idWhat });
    return undefined;
  }
  if (taken.has(id)) {
    errors.push({ path, message: "this ID is given twice" });
    return undefined;
  }
  taken.add(id);
  return id;
}

function readWords(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (typeof value === "string" && /\S/.test(value) && [...value].length <= maxWords) return value;
  errors.push({ path, message: `words of 1 to ${maxWords} characters, not only spaces` });
  return undefined;
}

/** A building's towers, the scene's or a thing's of the box, as the schema and the limits bound them. */
function readTowers(value: unknown, path: string, errors: SceneError[]): Rows | undefined {
  const items = array(value, path, errors, 1, maxRows);
  if (items === undefined) return undefined;
  const before = errors.length;
  const rows = items.map((item, r) => {
    const at = pointer(path, r);
    const places = array(item, at, errors, 1, maxPlaces) ?? [];
    return places.map((cubes, p) => integer(cubes, pointer(at, p), errors, 0, maxTower) ?? 0);
  });
  if (errors.length > before) return undefined;
  if (rows.some((row) => row.length !== rows[0]?.length)) {
    errors.push({ path, message: "rows of as many places each" });
    return undefined;
  }
  const cubes = rows.flat().reduce((sum, n) => sum + n, 0);
  if (cubes < 1 || cubes > maxCubes) {
    errors.push({ path, message: `1 to ${maxCubes} cubes in all` });
    return undefined;
  }
  return rows;
}

/** A building, the scene's or one beside it: its towers and its caption, and beside it its ID. */
function readBuilding(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string> | null,
): Building | undefined {
  const o = object(value, path, errors, taken === null ? ["rows"] : ["id", "rows"], ["label"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  let id = "";
  if (taken !== null) {
    id = readId(o.id, pointer(path, "id"), errors, taken) ?? "";
    if (besideIdStart.test(id)) {
      errors.push({
        path: pointer(path, "id"),
        message: "an ID that begins with no view, box or plan",
      });
    }
  }
  const rows = readTowers(o.rows, pointer(path, "rows"), errors);
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  return rows === undefined || errors.length > before ? undefined : { id, rows, label };
}

function readBeside(value: unknown, errors: SceneError[]): Building[] {
  const taken = new Set<string>();
  return (array(value, "/beside", errors, 1, maxBeside) ?? []).flatMap(
    (item, i) => readBuilding(item, pointer("/beside", i), errors, taken) ?? [],
  );
}

/** The ground the statement names: "row", or squares of the floor, each once. */
function readGround(value: unknown, errors: SceneError[]): "row" | string[] | undefined {
  if (value === "row") return value;
  const items = array(value, "/ground", errors, 1, maxRows * maxPlaces);
  if (items === undefined) return undefined;
  const before = errors.length;
  const squares: string[] = [];
  items.forEach((item, i) => {
    const square = string(item, pointer("/ground", i), errors, squarePattern, "a square, back-1");
    if (square === undefined) return;
    if (squares.includes(square)) {
      errors.push({ path: pointer("/ground", i), message: "this square is given twice" });
    } else squares.push(square);
  });
  return errors.length > before ? undefined : squares;
}

const dots = (value: unknown, path: string, errors: SceneError[]) =>
  integer(value, path, errors, 1, maxDots);

/**
 * A die, in view by the dots of its top, front and right, or seen from above alone by its face's,
 * with its caption; three faces in sight alike or across are no die's.
 */
function readDie(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
): Die | undefined {
  const above = isObject(value) && Object.hasOwn(value, "face");
  const o = object(value, path, errors, above ? ["id", "face"] : ["id", "top", "front", "right"], [
    "label",
  ]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readId(o.id, pointer(path, "id"), errors, taken);
  if (id !== undefined && dieIdRefused.test(id)) {
    errors.push({
      path: pointer(path, "id"),
      message: "an ID that begins with no face or box and ends in no face's name",
    });
  }
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (above) {
    const top = dots(o.face, pointer(path, "face"), errors);
    return errors.length > before || id === undefined || top === undefined
      ? undefined
      : { id, label, shows: { top } };
  }
  const [top, front, right] = (["top", "front", "right"] as const).map((face) =>
    dots(o[face], pointer(path, face), errors),
  );
  if (errors.length > before || id === undefined) return undefined;
  if (!isDie(top as number, front as number, right as number)) {
    errors.push({ path, message: "three faces of a die: no two alike, and no two that make 7" });
    return undefined;
  }
  return { id, label, shows: { top, front, right } as Die["shows"] };
}

function readDice(value: unknown, errors: SceneError[], taken: Set<string>): Die[] {
  return (array(value, "/dice", errors, 1, maxDice) ?? []).flatMap(
    (item, i) => readDie(item, pointer("/dice", i), errors, taken) ?? [],
  );
}

/**
 * The flat faces beside the dice: each a face out of sight of a die in view, once. A face of a die
 * the scene lays but the reading refused has that die's error alone.
 */
function readFaces(
  value: unknown,
  errors: SceneError[],
  taken: Set<string>,
  dice: readonly Die[],
  refused: (id: string) => boolean,
): Face[] {
  const faces: Face[] = [];
  (array(value, "/faces", errors, 1, maxFaces) ?? []).forEach((item, i) => {
    const at = pointer("/faces", i);
    const o = object(item, at, errors, ["id", "of", "face", "label"], ["dots"]);
    if (o === undefined) return;
    const before = errors.length;
    const id = readId(o.id, pointer(at, "id"), errors, taken);
    const of = string(o.of, pointer(at, "of"), errors, idPattern, idWhat);
    const face = string(o.face, pointer(at, "face"), errors, outOfSight, "bottom, back or left");
    const label = readWords(o.label, pointer(at, "label"), errors);
    if (o.dots !== undefined && o.dots !== true) {
      errors.push({ path: pointer(at, "dots"), message: "true" });
    }
    if (errors.length > before || id === undefined || label === undefined) return;
    if (refused(of as string)) return;
    const die = dice.find((d) => d.id === of);
    if (die === undefined || !inView(die)) {
      errors.push({ path: pointer(at, "of"), message: "a die in view, its three faces in sight" });
    } else if (faces.some((f) => f.of === of && f.face === face)) {
      errors.push({ path: at, message: "this face of the die is given twice" });
    } else {
      faces.push({ id, of: of as string, face: face as OutOfSight, label, dots: o.dots === true });
    }
  });
  return faces;
}

/** A picture's columns from a side, or its rows of squares from above, as the schema bounds them. */
function readPicture(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  tallest: number,
): Picture | undefined {
  const before = errors.length;
  if (Object.hasOwn(o, "shows")) {
    const at = pointer(path, "shows");
    const columns = array(o.shows, at, errors, 1, maxPlaces) ?? [];
    const shows = columns.map((n, c) => integer(n, pointer(at, c), errors, 0, tallest) ?? 0);
    return errors.length > before ? undefined : { shows };
  }
  const at = pointer(path, "top");
  const lines = array(o.top, at, errors, 1, maxRows) ?? [];
  const top = lines.map((line, r) => {
    const squares = array(line, pointer(at, r), errors, 1, maxPlaces) ?? [];
    return squares.map((n, p) => integer(n, pointer(pointer(at, r), p), errors, 0, 1) ?? 0);
  });
  if (errors.length > before) return undefined;
  if (top.some((line) => line.length !== top[0]?.length)) {
    errors.push({ path: at, message: "rows of as many squares each" });
    return undefined;
  }
  return { top };
}

/** Whether a picture, or a thing that is none, is the building's view from a side or from above. */
export function shows(picture: Picture | Thing, rows: Rows, from: From): boolean {
  if ("shows" in picture) {
    return from !== "top" && JSON.stringify(picture.shows) === JSON.stringify(sideView(rows, from));
  }
  if ("top" in picture) {
    return from === "top" && JSON.stringify(picture.top) === JSON.stringify(topView(rows));
  }
  return false;
}

/** What a thing is, its ID, label and front left out: two things alike are one text. */
function thingText(thing: Thing): string {
  if ("shows" in thing) return JSON.stringify({ shows: thing.shows });
  if ("top" in thing) return JSON.stringify({ top: thing.top });
  if ("number" in thing) return JSON.stringify({ number: thing.number });
  return JSON.stringify("side" in thing ? { side: thing.side } : { rows: thing.rows });
}

function readView(
  value: unknown,
  path: string,
  errors: SceneError[],
  taken: Set<string>,
  rows: Rows | undefined,
): View | undefined {
  const forms = [
    ["paint", ["id", "from", "paint"]],
    ["ask", ["id", "from", "ask"]],
    ["shows", ["id", "shows"]],
    ["top", ["id", "top"]],
  ] as const;
  const form = forms.find(([member]) => isObject(value) && Object.hasOwn(value, member));
  if (form === undefined) {
    errors.push({ path, message: "a view to paint, asked or given: paint, ask, shows or top" });
    return undefined;
  }
  const [kind, required] = form;
  const o = object(value, path, errors, required, kind === "shows" ? ["from", "label"] : ["label"]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const read = readId(o.id, pointer(path, "id"), errors, taken);
  const id = read !== undefined && viewIdEnd.test(read) ? undefined : read;
  if (read !== undefined && id === undefined) {
    errors.push({
      path: pointer(path, "id"),
      message: "a view's ID, which ends in no two numbers",
    });
  }
  const label =
    o.label === undefined ? null : (readWords(o.label, pointer(path, "label"), errors) ?? null);
  if (kind === "paint" || kind === "ask") {
    const from = string(o.from, pointer(path, "from"), errors, froms, "a side or above");
    if (o[kind] !== true) errors.push({ path: pointer(path, kind), message: "true" });
    if (errors.length > before || id === undefined || from === undefined) return undefined;
    return kind === "paint"
      ? { id, from: from as From, paint: true, label }
      : { id, from: from as From, ask: true, label };
  }
  const from =
    o.from === undefined ? null : string(o.from, pointer(path, "from"), errors, sides, "a side");
  const picture = readPicture(o, path, errors, maxTower);
  if (kind === "shows" && from === null && o.label === undefined) {
    errors.push({ path, message: "a side named, or a label: a view given needs a caption" });
  }
  if (errors.length > before || id === undefined || picture === undefined || from === undefined) {
    return undefined;
  }
  const seenFrom = kind === "top" ? "top" : from;
  if (rows !== undefined && seenFrom !== null && !shows(picture, rows, seenFrom as From)) {
    errors.push({ path, message: `the building's view ${seen(seenFrom as From)}` });
    return undefined;
  }
  return { ...picture, id, from: from as From | null, label };
}

/** The form of a thing of the box, by the member that says what it is. */
function thingForm(item: unknown): "shows" | "top" | "side" | "rows" | "number" {
  const forms = ["top", "side", "rows", "number"] as const;
  return forms.find((m) => isObject(item) && Object.hasOwn(item, m)) ?? "shows";
}

function readThing(
  item: unknown,
  at: string,
  errors: SceneError[],
  taken: Set<string>,
): Thing | undefined {
  const form = thingForm(item);
  if (form === "number") {
    // A card has no ID of its own: its number in figures is one, which no other ID can be.
    const o = object(item, at, errors, ["number"]);
    const n =
      o === undefined ? undefined : integer(o.number, pointer(at, "number"), errors, 0, maxCard);
    if (n === undefined) return undefined;
    taken.add(String(n));
    return { id: String(n), number: n };
  }
  const optional = form === "side" ? ["label"] : form === "rows" ? ["front"] : [];
  const o = object(item, at, errors, ["id", form], optional);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readId(o.id, pointer(at, "id"), errors, taken);
  if (form === "side") {
    const side = string(o.side, pointer(at, "side"), errors, froms, "a side or above");
    const label =
      o.label === undefined ? null : (readWords(o.label, pointer(at, "label"), errors) ?? null);
    if (errors.length > before || id === undefined || side === undefined) return undefined;
    return { id, side: side as From, label };
  }
  if (form === "rows") {
    const rows = readTowers(o.rows, pointer(at, "rows"), errors);
    if (o.front !== undefined) string(o.front, pointer(at, "front"), errors, ["left"], "left");
    if (errors.length > before || id === undefined || rows === undefined) return undefined;
    return { id, rows, front: o.front === undefined ? null : "left" };
  }
  const picture = readPicture(o, at, errors, maxColumn);
  return id === undefined || picture === undefined ? undefined : { ...picture, id };
}

function readBox(value: unknown, errors: SceneError[], words: Scene["words"]): Thing[] {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return [];
  const taken = new Set<string>();
  const laid = new Set<string>();
  const box: Thing[] = [];
  items.forEach((item, i) => {
    const at = pointer("/box", i);
    const thing = readThing(item, at, errors, taken);
    if (thing === undefined) return;
    if ("side" in thing && thing.label === null && words[thing.side] === undefined) {
      errors.push({ path: at, message: `a label, or the words' caption "${thing.side}"` });
    }
    const text = thingText(thing);
    if (laid.has(text)) {
      errors.push({ path: at, message: "a thing unlike every other of the box" });
      return;
    }
    laid.add(text);
    box.push(thing);
  });
  return box;
}

function readRoom(value: unknown, errors: SceneError[]): RoomName[] {
  const items = array(value, "/room", errors, 1, maxRoom);
  if (items === undefined) return [];
  const room: RoomName[] = [];
  items.forEach((item, i) => {
    const at = pointer("/room", i);
    const name = string(item, at, errors, roomNames, "a side, above or the plan");
    if (name === undefined) return;
    if (room.includes(name as RoomName)) {
      const what = name === "plan" ? "the plan" : "this side";
      errors.push({ path: at, message: `${what} is given twice` });
      return;
    }
    room.push(name as RoomName);
  });
  return room;
}

function readAllWords(value: unknown, errors: SceneError[]): Scene["words"] {
  const o = object(value, "/words", errors, [], wordNames);
  if (o === undefined) return {};
  const words: Partial<Record<WordName, string>> = {};
  for (const name of wordNames) {
    if (o[name] === undefined) continue;
    const read = readWords(o[name], pointer("/words", name), errors);
    if (read !== undefined) words[name] = read;
  }
  return words;
}

/** The ID of a view a member names, by the schema's form of an ID. */
function readName(value: unknown, path: string, errors: SceneError[]): string | undefined {
  const id = string(value, path, errors, idPattern, idWhat);
  if (id === undefined || id.length <= maxIdLength) return id;
  errors.push({ path, message: idWhat });
  return undefined;
}

function readGoal(value: unknown, errors: SceneError[]): Goal | undefined {
  const names = ["view", "side", "building", "count", "plan", "complete", ...diceGoals] as const;
  const g = object(value, "/goal", errors, [], names);
  if (g === undefined) return undefined;
  const [name] = Object.keys(g);
  if (Object.keys(g).length !== 1) {
    errors.push({ path: "/goal", message: `one member: ${names.join(", ")}` });
    return undefined;
  }
  if (g.view !== undefined) {
    const from = string(g.view, "/goal/view", errors, froms, "a side or above");
    return from === undefined ? undefined : { view: from as From };
  }
  for (const named of ["side", "opposite"] as const) {
    if (g[named] === undefined) continue;
    const id = readName(g[named], pointer("/goal", named), errors);
    return id === undefined ? undefined : ({ [named]: id } as Goal);
  }
  if (g.complete !== undefined) return readComplete(g.complete, errors);
  if (g[name as string] !== true) {
    errors.push({ path: pointer("/goal", name as string), message: "true" });
    return undefined;
  }
  return { [name as "building" | "count" | "plan" | "seen" | "hidden"]: true } as Goal;
}

/** A wall the goal asks, of a length and a height, or a building beside's by its ID. */
function readComplete(value: unknown, errors: SceneError[]): Goal | undefined {
  const path = "/goal/complete";
  if (isObject(value) && Object.hasOwn(value, "to")) {
    const o = object(value, path, errors, ["to"]);
    const to = o === undefined ? undefined : readName(o.to, pointer(path, "to"), errors);
    return to === undefined ? undefined : { complete: { to } };
  }
  const o = object(value, path, errors, ["length", "height"]);
  if (o === undefined) return undefined;
  const length = integer(o.length, pointer(path, "length"), errors, 1, maxPlaces);
  const height = integer(o.height, pointer(path, "height"), errors, 1, maxWall);
  return length === undefined || height === undefined
    ? undefined
    : { complete: { length, height } };
}

/** The side or above a view given is seen from; null where the scene does not name it. */
const fromOf = (view: View): From | null => ("top" in view ? "top" : view.from);

/** Whether a building gives a view given from a side named or from above. */
const gives = (rows: Rows, view: View) => {
  const from = fromOf(view);
  return from !== null && shows(view as Picture, rows, from);
};

/**
 * The things of the box that answer the goal: the picture of the building's view from its side;
 * the side the view it names is seen from; the building that gives every view of the scene. The
 * error names what the box lacks, or that two things answer.
 */
function answerOf(
  goal: Goal,
  rows: Rows | null,
  views: readonly View[],
  box: readonly Thing[],
): NonNullable<Scene["answer"]> | { readonly error: string } {
  let things: Thing[];
  let lacks: string;
  if ("view" in goal) {
    things = rows === null ? [] : box.filter((t) => shows(t, rows, goal.view));
    lacks = `a picture of the building's view ${seen(goal.view)}`;
  } else if ("side" in goal) {
    const view = views.find((v) => v.id === goal.side);
    const columns = view !== undefined && "shows" in view ? JSON.stringify(view.shows) : "";
    things = box.filter(
      (t) =>
        rows !== null &&
        "side" in t &&
        t.side !== "top" &&
        JSON.stringify(sideView(rows, t.side)) === columns,
    );
    lacks = `the side the view "${goal.side}" is seen from`;
  } else {
    things = box.filter((t) => "rows" in t && views.every((v) => gives(t.rows, v)));
    lacks = "a building that gives every view";
  }
  const [thing] = things;
  if (thing === undefined) return { error: lacks };
  if (things.length > 1) {
    return {
      error: `one thing alone that answers the goal, not ${things.map((t) => t.id).join(" and ")}`,
    };
  }
  if ("rows" in thing) {
    const made = views.map((v) => [v.id, makersOf(thing.rows, fromOf(v) as From)] as const);
    return { thing: thing.id, value: null, witness: { views: Object.fromEntries(made) } };
  }
  const from = "side" in thing ? thing.side : "view" in goal ? goal.view : "top";
  return { thing: thing.id, value: null, witness: makersOf(rows as Rows, from) };
}

/**
 * What answers a goal of the count: the card of how many cubes there are, or of how many make the
 * row a wall, with the wall; nothing for the plan, whose box needs a card of each tower's height.
 * The error names what cannot be.
 */
function countedOf(
  goal: Goal,
  rows: Rows,
  beside: readonly Building[],
  box: readonly Thing[],
): { readonly answer: Scene["answer"]; readonly wall: Wall | null } | SceneError {
  const cards = cardsOf(box);
  if ("plan" in goal) return planError(rows, cards) ?? { answer: null, wall: null };
  if ("count" in goal) {
    const counted = countOf(rows, beside, cards);
    return "path" in counted ? counted : { answer: counted, wall: null };
  }
  const made = wallOf((goal as { complete: Wall }).complete, rows, beside, cards, maxCubes);
  return "path" in made ? made : { answer: made.counted, wall: made.wall };
}

/**
 * What a scene that gives the plan in place of the building drawn may not lay: a building beside,
 * the ground, a look, which turns a building drawn, and room for the plan, which it lays already;
 * nor ask a goal of the count, the plan or a wall, whose showings lay their cubes on a building
 * drawn in depth.
 */
function planGivenErrors(
  o: Readonly<Record<string, unknown>>,
  room: readonly RoomName[],
  goal: Goal | null,
): SceneError[] {
  const errors: SceneError[] = ["beside", "ground", "look"]
    .filter((member) => member in o)
    .map((member) => ({
      path: `/${member}`,
      message: "none: the plan given stands for the building drawn",
    }));
  if (room.includes("plan")) {
    errors.push({ path: "/room", message: "no room for the plan: the plan given lays it" });
  }
  if (goal !== null && ("count" in goal || "plan" in goal || "complete" in goal)) {
    errors.push({ path: "/goal", message: "a goal of a view or a side, beside the plan given" });
  }
  return errors;
}

/** The members of a building and its views, which a scene of dice lays none of. */
const buildingMembers = ["building", "beside", "ground", "plan", "views", "look", "room"] as const;

/**
 * The dice, their flat faces and the supposition a scene of dice lays, or none on a scene of a
 * building, where the dice, a goal of dice, a flat face or a supposition is missing what it needs.
 */
function readDiceMembers(
  o: Readonly<Record<string, unknown>>,
  goal: Goal | null,
  errors: SceneError[],
): Pick<Scene, "dice" | "faces" | "suppose"> {
  const missing = (member: string, why: string) =>
    errors.push({ path: "", message: `the member "${member}" is missing: ${why}` });
  const ofDice = o.dice !== undefined;
  if (ofDice) {
    for (const member of buildingMembers.filter((m) => m in o)) {
      errors.push({
        path: `/${member}`,
        message: "no building, views or room: the scene lays dice",
      });
    }
    if (goal !== null && !diceGoals.some((name) => name in goal)) {
      errors.push({ path: "/goal", message: `a goal of dice: ${diceGoals.join(", ")}` });
    }
  } else if (goal !== null && diceGoals.some((name) => name in goal)) {
    missing("dice", "the goal reads their faces");
  }
  if (!ofDice && o.faces !== undefined) missing("dice", "a flat face is a die's");
  if (o.suppose !== undefined && o.suppose !== true) {
    errors.push({ path: "/suppose", message: "true" });
  }
  if (o.suppose === true && o.faces === undefined)
    missing("faces", "a supposition lays dots on one");
  if (!ofDice) return { dice: [], faces: [], suppose: false };
  const taken = new Set<string>();
  const dice = readDice(o.dice, errors, taken);
  const laid = (Array.isArray(o.dice) ? o.dice : []).map((d) => (isObject(d) ? d.id : undefined));
  const refused = (id: string) => laid.includes(id) && !dice.some((d) => d.id === id);
  const faces = o.faces === undefined ? [] : readFaces(o.faces, errors, taken, dice, refused);
  if (goal !== null && "opposite" in goal) {
    const face = faces.find((f) => f.id === goal.opposite);
    const named = (Array.isArray(o.faces) ? o.faces : []).some(
      (f) => isObject(f) && f.id === goal.opposite,
    );
    if (face === undefined && !named) {
      errors.push({ path: "/goal/opposite", message: "a flat face of the scene" });
    } else if (face?.dots === true) {
      errors.push({ path: "/goal/opposite", message: 'a flat face with "?": its dots are asked' });
    }
  }
  return { dice, faces, suppose: o.suppose === true };
}

/**
 * A scene of the kind, or every error it names. A view or a side of the box with no label of its
 * own takes its caption from the scene's words, which must give it; a goal needs the row of options, and
 * exactly one of its things that answers it. The goal of a building lays no building: its views,
 * each given from a side named or from above, stand for it. The view the eye's view is laid beside
 * is a view given from a side of the building the scene lays. The count and the plan rest on the
 * ground the statement names, the plan on a scene that lays it, and every number a goal asks on a
 * card of the box. A scene of dice lays no building and asks a goal of dice alone.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const members = ["building", "beside", "ground", "plan", "views", "box", "words", "room"];
  const more = ["dice", "faces", "suppose", "look", "goal"];
  const o = object(input, "", errors, [], [...members, ...more]);
  if (o === undefined) return { ok: false, errors };
  const ofDice = o.dice !== undefined;
  const ofBuilding = !ofDice && isObject(o.goal) && o.goal.building === true;
  const noBuilding = ofDice || ofBuilding;
  let rows: Rows | null | undefined = null;
  let label: string | null = null;
  if (ofBuilding) {
    for (const member of ["building", "beside", "ground", "plan"].filter((m) => m in o)) {
      errors.push({
        path: `/${member}`,
        message: "no building: the goal asks which building it is",
      });
    }
  } else if (!ofDice) {
    const building =
      o.building === undefined ? undefined : readBuilding(o.building, "/building", errors, null);
    rows = building?.rows;
    label = building?.label ?? null;
    if (o.building === undefined) {
      errors.push({ path: "", message: 'the member "building" is missing' });
    }
  }
  const beside = o.beside === undefined || noBuilding ? [] : readBeside(o.beside, errors);
  if (o.plan !== undefined && o.plan !== true && o.plan !== "given" && !ofDice)
    errors.push({ path: "/plan", message: 'true, or "given"' });
  const plan = o.plan === true && !noBuilding;
  const planGiven = o.plan === "given" && !noBuilding;
  // The ground of a plan given is refused as it stands, and nothing of it is read.
  const ground =
    o.ground === undefined || noBuilding || planGiven
      ? null
      : (readGround(o.ground, errors) ?? null);
  const views: View[] = [];
  const captions: [View, string][] = [];
  if (o.views !== undefined && !ofDice) {
    const taken = new Set<string>();
    (array(o.views, "/views", errors, 1, maxViews) ?? []).forEach((item, i) => {
      const view = readView(item, pointer("/views", i), errors, taken, rows ?? undefined);
      if (view === undefined) return;
      views.push(view);
      captions.push([view, pointer("/views", i)]);
    });
  }
  const words = o.words === undefined ? {} : readAllWords(o.words, errors);
  const box = o.box === undefined ? [] : readBox(o.box, errors, words);
  const room = o.room === undefined || ofDice ? [] : readRoom(o.room, errors);
  for (const [view, path] of captions) {
    const from = fromOf(view);
    if (view.label === null && from !== null && words[from] === undefined) {
      errors.push({ path, message: `a label, or the words' caption "${from}"` });
    }
    if (ofBuilding && ("paint" in view || "ask" in view || from === null)) {
      errors.push({ path, message: "a view given from a side named or from above" });
    }
  }
  if (ofBuilding && o.views === undefined) {
    errors.push({ path: "", message: 'the member "views" is missing: the building gives them' });
  }
  // A view the scene lays but the reading refused has its own error, and no other for naming it.
  const laid = (Array.isArray(o.views) ? o.views : []).map((v) => (isObject(v) ? v.id : undefined));
  const refused = (id: string) => laid.includes(id) && !views.some((v) => v.id === id);
  let look: string | null = null;
  if (o.look !== undefined && !ofDice) {
    const id = readName(o.look, "/look", errors);
    const view = views.find((v) => v.id === id);
    if (id !== undefined && !refused(id)) {
      if (ofBuilding || view === undefined || !("shows" in view)) {
        errors.push({ path: "/look", message: "a view given from a side, of the building laid" });
      } else look = id;
    }
  }
  const goal = o.goal === undefined ? null : (readGoal(o.goal, errors) ?? null);
  const { dice, faces, suppose } = readDiceMembers(o, goal, errors);
  if (goal !== null && "side" in goal && !refused(goal.side) && !ofDice) {
    const view = views.find((v) => v.id === goal.side);
    if (view === undefined || !("shows" in view) || view.from !== null) {
      errors.push({
        path: "/goal/side",
        message: "a view given from a side the scene does not name",
      });
    }
  }
  if (o.goal !== undefined && o.box === undefined) {
    errors.push({
      path: "",
      message: 'the member "box" is missing: a goal\'s answer is a thing of it',
    });
  }
  const missing = (member: string, why: string) =>
    errors.push({ path: "", message: `the member "${member}" is missing: ${why}` });
  if (plan && o.ground === undefined) missing("ground", "the plan frames it");
  if (goal !== null && "count" in goal && o.ground === undefined && !ofDice) {
    missing("ground", "the count rests on it");
  }
  if (goal !== null && "plan" in goal && !plan && !ofDice && !planGiven)
    missing("plan", "the goal asks it filled");
  if (planGiven) errors.push(...planGivenErrors(o, room, goal));
  if (rows !== null && rows !== undefined && ground !== null) {
    errors.push(...groundErrors(ground, rows, beside));
  }
  if (errors.length > 0 || rows === undefined) return { ok: false, errors };
  let answer: Scene["answer"] = null;
  let wall: Wall | null = null;
  if (goal !== null && ofDice) {
    const found = dottedOf(goal as DiceGoal, dice, faces, cardsOf(box), maxDotted);
    if ("path" in found) return { ok: false, errors: [found] };
    answer = found;
  } else if (
    goal !== null &&
    rows !== null &&
    ("count" in goal || "plan" in goal || "complete" in goal)
  ) {
    const found = countedOf(goal, rows, beside, box);
    if ("path" in found) return { ok: false, errors: [found] };
    ({ answer, wall } = found);
  } else if (goal !== null) {
    const found = answerOf(goal, rows, views, box);
    if ("error" in found) return { ok: false, errors: [{ path: "/box", message: found.error }] };
    answer = found;
  }
  const scene = {
    rows,
    label,
    beside,
    ground,
    plan,
    planGiven,
    views,
    box,
    words,
    room,
    look,
    goal,
    wall,
  };
  return { ok: true, scene: { ...scene, dice, faces, suppose, answer } };
}

/**
 * The most a square of the plan may be written: grade 1's tallest tower, or the building's own
 * tallest past it, so that a card of 5 is no height on a building of grade 1, as its lesson says,
 * and a plan of five squares beside cards of 1 to 5 keeps within the kind's limit of states.
 */
export const planMost = (scene: Pick<Scene, "rows">): number =>
  Math.max(planTower, ...(scene.rows ?? []).flat());
