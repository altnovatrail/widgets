// The scene of the kind logic: two groups of the same size matched one to one — children and the
// things they have —, the pairs the scene gives, the clues of the statement, the table the panel
// draws, Pip's box with the words of its options "It cannot be told" and "Nobody" or "Nothing", the
// line of pairs a learner fills and the goal. It is read here with no registry and no solver, so
// that a module of show handles, which reads the scene, reaches no core of constraints: the
// answer of the goal is the kind's, by match.ts.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { pictures as cellsPictures } from "../cells/things.js";
import { GIVEN, maxClueId, ONE_EACH } from "../line/clues.js";
import {
  idPattern,
  type Look,
  maxIdLength,
  maxName,
  maxWords,
  readLook,
  UNTOLD,
} from "../line/things.js";

/**
 * The pictures a thing may be: the set of cells, which holds line's, and the treats of the topic
 * who has what that neither draws, a cupcake and a lollipop, until the drawing of things adds
 * them to line's set.
 */
export const pictures = [...cellsPictures, "cupcake", "lollipop"] as const;
export type Picture = (typeof pictures)[number];

/** The ID kept for the option "Nobody" or "Nothing" of Pip's box, which is never an answer. */
export const NONE = "none";

/** The IDs kept for the words of the box, never a member's. */
export const wordIds = [UNTOLD, NONE] as const;
export type WordId = (typeof wordIds)[number];

/** The fewest and the most members of a group. */
export const minMembers = 2;
export const maxMembers = 4;

/** The fewest and the most clues. */
export const minClues = 1;
export const maxClues = 4;

/** The most items of Pip's box: every member of a group and the two words, with room to spare. */
export const maxBox = 10;

/** A name of the group who: an ID, the name in the lesson's language, and a picture or none. */
export interface Name {
  readonly id: string;
  readonly name: string;
  readonly picture?: Picture;
}

/** A thing of the group what: an ID and how it looks, by line's looks and this kind's pictures. */
export type Thing = { readonly id: string } & Look<Picture>;

/** The two groups. */
export type Group = "who" | "what";

/** A clue of the statement: the name has the thing, or has it not. */
export interface Clue {
  readonly id: string;
  readonly who: string;
  readonly form: "has" | "not";
  readonly thing: string;
}

/** What the goal asks: whose a thing is, by the thing's ID, or what a name has, by its ID. */
export type Question = { readonly whose: string } | { readonly what: string };

export interface Scene {
  readonly who: readonly Name[];
  readonly what: readonly Thing[];
  /** The pairs the scene gives, by the name's ID to the thing's, which no move changes. */
  readonly given: ReadonlyMap<string, string>;
  readonly clues: readonly Clue[];
  /** Whether the panel draws the table of ticks and crosses; it changes no rule. */
  readonly table: boolean;
  /** Pip's box, by its items' IDs in the order it shows them: members of one group, and words. */
  readonly box: readonly string[];
  /** The group whose members the box holds. */
  readonly boxGroup: Group;
  /** The words of the box's options, by their IDs, in the lesson's language. */
  readonly words: ReadonlyMap<WordId, string>;
  /** The group whose members have a slot that fill puts a member of the box in; none where null. */
  readonly fill: Group | null;
  readonly question: Question | null;
}

/** The other group. */
export const other = (group: Group): Group => (group === "who" ? "what" : "who");

/** A part of Pip's box: "box-<id>". */
export const boxPart = (id: string): string => `box-${id}`;

/** Words of 1 to maxWords characters, not only spaces. */
const isWords = (value: unknown): value is string =>
  typeof value === "string" && /\S/.test(value) && [...value].length <= maxWords;

/** The ID of a member, or undefined with its error added. */
function readId(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (
    typeof value !== "string" ||
    value.search(idPattern) === -1 ||
    value.length > maxIdLength ||
    (wordIds as readonly string[]).includes(value)
  ) {
    errors.push({
      path,
      message: `an ID in kebab-case, at most ${maxIdLength} characters, never ${wordIds.map((w) => `"${w}"`).join(" or ")}`,
    });
    return undefined;
  }
  return value;
}

function readName(value: unknown, path: string, errors: SceneError[]): Name | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["id", "name"], ["picture"]);
  if (o === undefined) return undefined;
  const id = readId(o.id, pointer(path, "id"), errors);
  const name = o.name;
  if (typeof name !== "string" || !/\S/.test(name) || [...name].length > maxName) {
    errors.push({
      path: pointer(path, "name"),
      message: `a name of 1 to ${maxName} characters, not only spaces`,
    });
  }
  const picture =
    o.picture === undefined
      ? undefined
      : string(o.picture, pointer(path, "picture"), errors, pictures, "a picture of the set");
  if (id === undefined || errors.length > before) return undefined;
  return picture === undefined
    ? { id, name: name as string }
    : { id, name: name as string, picture: picture as Picture };
}

function readThing(value: unknown, path: string, errors: SceneError[]): Thing | undefined {
  const before = errors.length;
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  const { id: given, ...look } = value;
  const id = readId(given, pointer(path, "id"), errors);
  const thing = readLook(look, path, errors, pictures);
  if (thing === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a bead, a shape, a card or a picture" });
  }
  if (id === undefined || thing === undefined || errors.length > before) return undefined;
  return { id, ...thing };
}

/** A group's members, or undefined with their errors added. */
function readGroup<M extends { readonly id: string }>(
  value: unknown,
  path: string,
  errors: SceneError[],
  read: (value: unknown, path: string, errors: SceneError[]) => M | undefined,
): M[] | undefined {
  const before = errors.length;
  const members: M[] = [];
  array(value, path, errors, minMembers, maxMembers)?.forEach((item, i) => {
    const member = read(item, pointer(path, i), errors);
    if (member !== undefined) members.push(member);
  });
  return errors.length > before ? undefined : members;
}

function readGiven(
  value: unknown,
  scene: { readonly who: readonly Name[]; readonly what: readonly Thing[] },
  path: string,
  errors: SceneError[],
): Map<string, string> {
  const given = new Map<string, string>();
  if (value === undefined) return given;
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return given;
  }
  for (const [name, thing] of Object.entries(value)) {
    const at = pointer(path, name);
    if (!scene.who.some((m) => m.id === name)) {
      errors.push({ path: at, message: "a pair given by the ID of a name of who" });
    } else if (typeof thing !== "string" || !scene.what.some((m) => m.id === thing)) {
      errors.push({ path: at, message: "the ID of a thing of what" });
    } else if ([...given.values()].includes(thing)) {
      errors.push({ path: at, message: "a thing given to one name at most" });
    } else {
      given.set(name, thing);
    }
  }
  return given;
}

function readClues(
  value: unknown,
  scene: { readonly who: readonly Name[]; readonly what: readonly Thing[] },
  path: string,
  errors: SceneError[],
): Clue[] {
  const clues: Clue[] = [];
  const ids = new Set<string>();
  array(value, path, errors, minClues, maxClues)?.forEach((item, i) => {
    const at = pointer(path, i);
    const form = isObject(item) && Object.hasOwn(item, "not") ? "not" : "has";
    const o = object(item, at, errors, ["id", "who", form]);
    if (o === undefined) return;
    const before = errors.length;
    const id = o.id;
    if (
      typeof id !== "string" ||
      id.search(idPattern) === -1 ||
      id.length > maxClueId ||
      id === GIVEN ||
      id === ONE_EACH
    ) {
      errors.push({
        path: pointer(at, "id"),
        message: `a clue's ID in kebab-case, at most ${maxClueId} characters, never "${GIVEN}" or "${ONE_EACH}"`,
      });
    } else if (ids.has(id)) {
      errors.push({ path: pointer(at, "id"), message: "a clue's ID once" });
    }
    if (typeof id === "string") ids.add(id);
    if (typeof o.who !== "string" || !scene.who.some((m) => m.id === o.who)) {
      errors.push({ path: pointer(at, "who"), message: "the ID of a name of who" });
    }
    const thing = o[form];
    if (typeof thing !== "string" || !scene.what.some((m) => m.id === thing)) {
      errors.push({ path: pointer(at, form), message: "the ID of a thing of what" });
    }
    if (errors.length > before) return;
    clues.push({ id: id as string, who: o.who as string, form, thing: thing as string });
  });
  return clues;
}

function readWords(value: unknown, path: string, errors: SceneError[]): Map<WordId, string> {
  const words = new Map<WordId, string>();
  if (value === undefined) return words;
  const o = object(value, path, errors, [], wordIds);
  for (const id of wordIds) {
    if (o?.[id] === undefined) continue;
    if (isWords(o[id])) words.set(id, o[id]);
    else {
      errors.push({
        path: pointer(path, id),
        message: `words of 1 to ${maxWords} characters, not only spaces`,
      });
    }
  }
  return words;
}

/** Pip's box and the group of its members, or undefined with their errors added. */
function readBox(
  value: unknown,
  scene: { readonly who: readonly Name[]; readonly what: readonly Thing[] },
  words: ReadonlyMap<WordId, string>,
  named: readonly string[],
  path: string,
  errors: SceneError[],
): { box: string[]; group: Group } | undefined {
  const before = errors.length;
  const box: string[] = [];
  const groups = new Set<Group>();
  array(value, path, errors, 1, maxBox)?.forEach((item, i) => {
    const at = pointer(path, i);
    if (typeof item === "string" && named.includes(item)) {
      // A word of the box, which the scene's words name, whether or not they read.
    } else if (typeof item === "string" && scene.who.some((m) => m.id === item)) {
      groups.add("who");
    } else if (typeof item === "string" && scene.what.some((m) => m.id === item)) {
      groups.add("what");
    } else {
      errors.push({
        path: at,
        message: "the ID of a member of who or what, or of words the scene's words name",
      });
      return;
    }
    if (box.includes(item as string)) errors.push({ path: at, message: "an item named once" });
    else box.push(item as string);
  });
  if (errors.length > before) return undefined;
  const [group, more] = [...groups];
  if (group === undefined || more !== undefined) {
    errors.push({ path, message: "members of one group, who or what, beside its words" });
    return undefined;
  }
  for (const id of words.keys()) {
    if (!box.includes(id)) {
      errors.push({ path, message: `Pip's box, holding "${id}", whose words the scene names` });
    }
  }
  return errors.length > before ? undefined : { box, group };
}

function readFill(
  value: unknown,
  boxGroup: Group | undefined,
  path: string,
  errors: SceneError[],
): Group | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, [], ["fill"]);
  if (o?.fill === undefined) return null;
  const at = pointer(path, "fill");
  const fill = object(o.fill, at, errors, ["into"]);
  if (fill === undefined) return null;
  const into = string(fill.into, pointer(at, "into"), errors, ["who", "what"], "who or what");
  if (into === undefined) return null;
  if (boxGroup !== undefined && boxGroup === into) {
    errors.push({
      path: pointer(at, "into"),
      message:
        "the group whose slots take the members of Pip's box: the other group than the box's",
    });
    return null;
  }
  return into as Group;
}

function readQuestion(
  value: unknown,
  scene: { readonly who: readonly Name[]; readonly what: readonly Thing[] },
  path: string,
  errors: SceneError[],
): Question | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, ["match"]);
  if (o === undefined) return null;
  const at = pointer(path, "match");
  const m = object(o.match, at, errors, [], ["whose", "what"]);
  if (m === undefined) return null;
  if ((m.whose === undefined) === (m.what === undefined)) {
    errors.push({
      path: at,
      message: 'what the goal asks: "whose" a thing is, or "what" a name has',
    });
    return null;
  }
  if (m.whose !== undefined) {
    if (typeof m.whose === "string" && scene.what.some((t) => t.id === m.whose)) {
      return { whose: m.whose };
    }
    errors.push({ path: pointer(at, "whose"), message: "the ID of a thing of what" });
    return null;
  }
  if (typeof m.what === "string" && scene.who.some((n) => n.id === m.what)) {
    return { what: m.what };
  }
  errors.push({ path: pointer(at, "what"), message: "the ID of a name of who" });
  return null;
}

/** A scene of logic as the schema has it, with no answer, or every error the reading names. */
export function readScene(
  input: unknown,
): { ok: true; scene: Scene } | { ok: false; errors: SceneError[] } {
  const errors: SceneError[] = [];
  const o = object(
    input,
    "",
    errors,
    ["who", "what", "clues", "box"],
    ["given", "table", "words", "operations", "goal"],
  );
  if (o === undefined) return { ok: false, errors };
  const who = readGroup(o.who, "/who", errors, readName);
  const what = readGroup(o.what, "/what", errors, readThing);
  // The members that need no group are read whatever the groups are, so that their errors are
  // named too.
  let table = false;
  if (typeof o.table === "boolean") table = o.table;
  else if (o.table !== undefined) errors.push({ path: "/table", message: "true or false" });
  const words = readWords(o.words, "/words", errors);
  if (who === undefined || what === undefined) return { ok: false, errors };
  if (who.length !== what.length) {
    errors.push({ path: "/what", message: `as many things as names, ${who.length}` });
  }
  const ids = new Set<string>();
  for (const [group, members] of [
    ["who", who],
    ["what", what],
  ] as const) {
    members.forEach((member, i) => {
      if (ids.has(member.id)) {
        errors.push({ path: `/${group}/${i}/id`, message: "an ID once in both groups" });
      }
      ids.add(member.id);
    });
  }
  const groups = { who, what };
  const given = readGiven(o.given, groups, "/given", errors);
  const clues = readClues(o.clues, groups, "/clues", errors);
  // The words the scene names, read or not, so that a word whose words are wrong is named once.
  const named = isObject(o.words)
    ? Object.keys(o.words).filter((id) => (wordIds as readonly string[]).includes(id))
    : [];
  const box = readBox(o.box, groups, words, named, "/box", errors);
  const fill = readFill(o.operations, box?.group, "/operations", errors);
  const question = readQuestion(o.goal, groups, "/goal", errors);
  if (errors.length > 0 || box === undefined) return { ok: false, errors };
  return {
    ok: true,
    scene: {
      who,
      what,
      given,
      clues,
      table,
      box: box.box,
      boxGroup: box.group,
      words,
      fill,
      question,
    },
  };
}
