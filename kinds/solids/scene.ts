// A scene of the kind solids: a building of cubes on a floor of squares, its towers in one or two
// rows with an arrow at the front; the views of it the scene lays — a grid a learner paints, a
// view given, or a view asked, a dashed box with "?" —; Pip's box, the pictures a tap chooses
// among; the scene's words for the arrow and the views' captions, since the widget knows no
// language; the views the panel keeps room for; and at most one goal: which picture of the box
// shows the building from a side or from above. The reading refuses what the schema cannot say —
// rows of unlike lengths, more cubes than the kind's limit, an ID given twice, two pictures alike, a
// view given from a side that is not the building's from it, a goal no picture of the box answers —
// and never takes what the schema refuses.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { idPattern, maxIdLength, maxWords } from "../line/things.js";
import { type From, froms, makersOf, type Rows, sideView, topView } from "./views.js";

/** The most rows of a building, from the back, and the most places in a row. */
export const maxRows = 2;
export const maxPlaces = 5;

/** The most cubes of one tower, and of the whole building. */
export const maxTower = 4;
export const maxCubes = 10;

/** The most views a scene lays, the most pictures of Pip's box and the most views kept room for. */
export const maxViews = 4;
export const maxBox = 5;
export const maxRoom = froms.length;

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

/** A thing of Pip's box: a picture of a building, by an ID of its own. */
export type Thing = Picture & { readonly id: string };

export type Goal = { readonly view: From };

export interface Scene {
  readonly rows: Rows;
  readonly views: readonly View[];
  readonly box: readonly Thing[];
  readonly words: Readonly<Partial<Record<WordName, string>>>;
  readonly room: readonly From[];
  readonly goal: Goal | null;
  /** The thing of the box that answers the goal, and what makes its view; null with no goal. */
  readonly answer: { readonly thing: string; readonly witness: ReturnType<typeof makersOf> } | null;
}

/** The part of a thing of Pip's box, "box-<id>". */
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

function readRows(value: unknown, errors: SceneError[]): Rows | undefined {
  const o = object(value, "/building", errors, ["rows"]);
  if (o === undefined) return undefined;
  const items = array(o.rows, "/building/rows", errors, 1, maxRows);
  if (items === undefined) return undefined;
  const before = errors.length;
  const rows = items.map((item, r) => {
    const at = pointer("/building/rows", r);
    const places = array(item, at, errors, 1, maxPlaces) ?? [];
    return places.map((cubes, p) => integer(cubes, pointer(at, p), errors, 0, maxTower) ?? 0);
  });
  if (errors.length > before) return undefined;
  if (rows.some((row) => row.length !== rows[0]?.length)) {
    errors.push({ path: "/building/rows", message: "rows of as many places each" });
    return undefined;
  }
  const cubes = rows.flat().reduce((sum, n) => sum + n, 0);
  if (cubes < 1 || cubes > maxCubes) {
    errors.push({ path: "/building/rows", message: `1 to ${maxCubes} cubes in all` });
    return undefined;
  }
  return rows;
}

/** A picture's columns from a side, or its rows of squares from above, as the schema bounds them. */
function readPicture(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
): Picture | undefined {
  const before = errors.length;
  if (Object.hasOwn(o, "shows")) {
    const at = pointer(path, "shows");
    const columns = array(o.shows, at, errors, 1, maxPlaces) ?? [];
    const shows = columns.map((n, c) => integer(n, pointer(at, c), errors, 0, maxTower) ?? 0);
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

/** Whether a picture is the building's view from a side or from above. */
export function shows(picture: Picture, rows: Rows, from: From): boolean {
  if ("shows" in picture) {
    return from !== "top" && JSON.stringify(picture.shows) === JSON.stringify(sideView(rows, from));
  }
  return from === "top" && JSON.stringify(picture.top) === JSON.stringify(topView(rows));
}

const pictureText = (picture: Picture) =>
  JSON.stringify("shows" in picture ? { shows: picture.shows } : { top: picture.top });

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
  const sides = froms.filter((f) => f !== "top");
  const from =
    o.from === undefined ? null : string(o.from, pointer(path, "from"), errors, sides, "a side");
  const picture = readPicture(o, path, errors);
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

function readBox(value: unknown, errors: SceneError[]): Thing[] {
  const items = array(value, "/box", errors, 1, maxBox);
  if (items === undefined) return [];
  const taken = new Set<string>();
  const laid = new Set<string>();
  const box: Thing[] = [];
  items.forEach((item, i) => {
    const at = pointer("/box", i);
    const member = isObject(item) && Object.hasOwn(item, "top") ? "top" : "shows";
    const o = object(item, at, errors, ["id", member]);
    if (o === undefined) return;
    const id = readId(o.id, pointer(at, "id"), errors, taken);
    const picture = readPicture(o, at, errors);
    if (id === undefined || picture === undefined) return;
    const text = pictureText(picture);
    if (laid.has(text)) {
      errors.push({ path: at, message: "a picture unlike every other of the box" });
      return;
    }
    laid.add(text);
    box.push({ ...picture, id });
  });
  return box;
}

function readSides(value: unknown, path: string, errors: SceneError[]): From[] {
  const items = array(value, path, errors, 1, maxRoom);
  if (items === undefined) return [];
  const sides: From[] = [];
  items.forEach((item, i) => {
    const side = string(item, pointer(path, i), errors, froms, "a side or above");
    if (side === undefined) return;
    if (sides.includes(side as From)) {
      errors.push({ path: pointer(path, i), message: "this side is given twice" });
      return;
    }
    sides.push(side as From);
  });
  return sides;
}

function readAllWords(value: unknown, errors: SceneError[]): Scene["words"] {
  const o = object(value, "/words", errors, ["arrow"], froms);
  if (o === undefined) return {};
  const words: Partial<Record<WordName, string>> = {};
  for (const name of wordNames) {
    if (o[name] === undefined) continue;
    const read = readWords(o[name], pointer("/words", name), errors);
    if (read !== undefined) words[name] = read;
  }
  return words;
}

/**
 * A scene of the kind, or every error it names. A view from a side or from above with no label of
 * its own takes its caption from the scene's words, which must give it; a goal needs Pip's box, and
 * exactly one of its pictures, since no two are alike, the building's view the goal names.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["building", "words"], ["views", "box", "room", "goal"]);
  if (o === undefined) return { ok: false, errors };
  const rows = readRows(o.building, errors);
  const views: View[] = [];
  const captions: [View, string][] = [];
  if (o.views !== undefined) {
    const taken = new Set<string>();
    (array(o.views, "/views", errors, 1, maxViews) ?? []).forEach((item, i) => {
      const view = readView(item, pointer("/views", i), errors, taken, rows);
      if (view === undefined) return;
      views.push(view);
      captions.push([view, pointer("/views", i)]);
    });
  }
  const box = o.box === undefined ? [] : readBox(o.box, errors);
  const words = readAllWords(o.words, errors);
  const room = o.room === undefined ? [] : readSides(o.room, "/room", errors);
  for (const [view, path] of captions) {
    const from = "top" in view ? "top" : view.from;
    if (view.label === null && from !== null && words[from] === undefined) {
      errors.push({ path, message: `a label, or the words' caption "${from}"` });
    }
  }
  let goal: Goal | null = null;
  if (o.goal !== undefined) {
    const g = object(o.goal, "/goal", errors, ["view"]);
    const from =
      g === undefined ? undefined : string(g.view, "/goal/view", errors, froms, "a side or above");
    if (from !== undefined) goal = { view: from as From };
    if (o.box === undefined) {
      errors.push({
        path: "",
        message: 'the member "box" is missing: a goal\'s answer is a thing of it',
      });
    }
  }
  if (errors.length > 0 || rows === undefined) return { ok: false, errors };
  let answer: Scene["answer"] = null;
  if (goal !== null) {
    const view = goal.view;
    const thing = box.find((t) => shows(t, rows, view));
    if (thing === undefined) {
      return {
        ok: false,
        errors: [{ path: "/box", message: `a picture of the building's view ${seen(view)}` }],
      };
    }
    answer = { thing: thing.id, witness: makersOf(rows, view) };
  }
  return { ok: true, scene: { rows, views, box, words, room, goal, answer } };
}
