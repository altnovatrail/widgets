// The scene of the kind logic: two groups of the same size matched one to one — children and the
// things they have, or the places of a row they live on —, the pairs the scene gives, the clues of
// the statement, the table the panel draws, Pip's box with the words of its options "It cannot be
// told" and "Nobody" or "Nothing", the line of pairs a learner fills, a fork's suppositions and the
// goal. The things may be cards of creatures, their signs read by the code of the kind cards. It is
// read here with no registry and no solver, so that a module of show handles, which reads the
// scene, reaches no core of constraints: the answer of the goal is the kind's, by
// match.ts, and what a supposition gives, by suppose.ts. The clues are read into line's clues of
// names on places, so that one code makes them constraints and holds them: a clue of signs as the
// name at one of the cards that meet its condition.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { holds } from "../cards/counts.js";
import { readCondition, readSigns, readSignValues, type Sign } from "../cards/scene.js";
import { pictures as cellsPictures } from "../cells/things.js";
import { type Clue, readClueId } from "../line/clues.js";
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

/**
 * A card of a number in Pip's box beside a row, the option of a place's number: one figure, from
 * 1, so that a task's option past the row's last place is a card too.
 */
export const cardPattern = /^[1-9]$/;

/** A name of the group who: an ID, the name in the lesson's language, and a picture or none. */
export interface Name {
  readonly id: string;
  readonly name: string;
  readonly picture?: Picture;
}

/**
 * A card of a creature, a member of what: an ID, the name it is labelled by, as "A" or "Zog", in
 * the lesson's language, and the value it gives each sign of the scene, by the sign's ID.
 */
export interface Creature {
  readonly id: string;
  readonly name: string;
  readonly signs: ReadonlyMap<string, string>;
}

/**
 * A thing of the group what: an ID and how it looks, by line's looks and this kind's pictures, or a
 * card of a creature. A place of a row is one too, its ID its number from the left, "1" to the
 * row's count.
 */
export type Thing = ({ readonly id: string } & Look<Picture>) | Creature;

/** A row of places, houses or tents in a row: the picture each place is, and their count. */
export interface Row {
  readonly picture: Picture;
  readonly count: number;
}

/** The two groups. */
export type Group = "who" | "what";

/**
 * What the goal asks: on a table, whose a thing is, by the thing's ID, or what a name has, by its
 * ID; on a row, who is at a place, by its number, or a name's place, by the name's ID.
 */
export type Question =
  | { readonly whose: string }
  | { readonly what: string }
  | { readonly at: string }
  | { readonly "place-of": string };

export interface Scene {
  readonly who: readonly Name[];
  /** The things, or a row's places, "1" to its count from the left. */
  readonly what: readonly Thing[];
  /** The row whose places are what, or null where what is things or cards. */
  readonly row: Row | null;
  /** The signs the cards of creatures give values to, where what is cards, or null. */
  readonly signs: readonly Sign[] | null;
  /** The pairs the scene gives, by the name's ID to the thing's or the place's, which no move changes. */
  readonly given: ReadonlyMap<string, string>;
  /**
   * The clues, in the statement's order, as line's clues of names on places: the names by their
   * IDs, the places a clue names by their members' index in what. "Has" and "not" a thing are line's
   * "at" and "not" its index, and a clue of signs line's "at" the cards that meet its condition.
   */
  readonly clues: readonly Clue[];
  /** Whether the panel draws the table of ticks and crosses; it changes no rule. */
  readonly table: boolean;
  /** Pip's box, by its items' IDs in the order it shows them: members of one group, or cards, and words. */
  readonly box: readonly string[];
  /** The group whose members the box holds, or "card" where it holds cards of numbers beside a row. */
  readonly boxGroup: Group | "card";
  /** The words of the box's options, by their IDs, in the lesson's language. */
  readonly words: ReadonlyMap<WordId, string>;
  /** The group whose members have a slot that fill puts a member of the box in; none where null. */
  readonly fill: Group | null;
  /** Whether the scene plays suppose, the move of a fork's option, which no scene with a goal plays. */
  readonly suppose: boolean;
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

/** A name of 1 to maxName characters, not only spaces, or undefined with its error added. */
function readNameText(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (typeof value === "string" && /\S/.test(value) && [...value].length <= maxName) return value;
  errors.push({ path, message: `a name of 1 to ${maxName} characters, not only spaces` });
  return undefined;
}

function readName(value: unknown, path: string, errors: SceneError[]): Name | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["id", "name"], ["picture"]);
  if (o === undefined) return undefined;
  const id = readId(o.id, pointer(path, "id"), errors);
  const name = readNameText(o.name, pointer(path, "name"), errors);
  const picture =
    o.picture === undefined
      ? undefined
      : string(o.picture, pointer(path, "picture"), errors, pictures, "a picture of the set");
  if (id === undefined || name === undefined || errors.length > before) return undefined;
  return picture === undefined ? { id, name } : { id, name, picture: picture as Picture };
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

/** A row of places, or undefined with its errors added. */
function readRow(value: unknown, path: string, errors: SceneError[]): Row | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["row"]);
  if (o === undefined) return undefined;
  const at = pointer(path, "row");
  const row = object(o.row, at, errors, ["picture", "count"]);
  if (row === undefined) return undefined;
  const picture = string(
    row.picture,
    pointer(at, "picture"),
    errors,
    pictures,
    "a picture of the set",
  );
  const count = integer(row.count, pointer(at, "count"), errors, minMembers, maxMembers);
  if (picture === undefined || count === undefined || errors.length > before) return undefined;
  return { picture: picture as Picture, count };
}

/** A card of a creature: an ID, its name and a value for every sign; or undefined with its errors. */
function readCreature(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
): Creature | undefined {
  const o = object(value, path, errors, ["id", "name", "signs"]);
  if (o === undefined) return undefined;
  const id = readId(o.id, pointer(path, "id"), errors);
  const name = readNameText(o.name, pointer(path, "name"), errors);
  const values = readSignValues(o.signs, pointer(path, "signs"), errors, signs);
  if (id === undefined || name === undefined || values === undefined) return undefined;
  return { id, name, signs: values };
}

/**
 * Cards of creatures, `{"signs": [...], "cards": [...]}`: the signs as the kind cards reads them,
 * and each card an ID, its name and a value for every sign; or undefined with their errors added.
 */
function readCreatures(
  value: unknown,
  path: string,
  errors: SceneError[],
): { signs: Sign[]; cards: Creature[] } | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["signs", "cards"]);
  if (o === undefined) return undefined;
  const signs = readSigns(o.signs, errors, pointer(path, "signs"));
  const cards = readGroup(o.cards, pointer(path, "cards"), errors, (item, at, e) =>
    readCreature(item, at, e, signs),
  );
  if (signs === undefined || cards === undefined || errors.length > before) return undefined;
  return { signs, cards };
}

/** The places of a row as members of what: "1" to its count from the left. */
const placesOf = (row: Row): Thing[] =>
  Array.from({ length: row.count }, (_, i) => ({ id: String(i + 1), picture: row.picture }));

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
      errors.push({ path: at, message: "the ID of a thing of what, or a place of the row" });
    } else if ([...given.values()].includes(thing)) {
      errors.push({ path: at, message: "a thing given to one name at most" });
    } else {
      given.set(name, thing);
    }
  }
  return given;
}

/** The forms of a clue on a table: the name has the thing, or has it not. */
export const tableForms = ["has", "not"] as const;

/**
 * The forms of a clue on a row: the name lives at one of the places, or at none of them; next to
 * the other name, or not next to it.
 */
export const rowForms = ["at", "not-at", "next-to", "not-next-to"] as const;

/**
 * The forms of a clue on cards of creatures: the name has the card, or has it not, or its card's
 * signs meet a condition.
 */
export const cardForms = ["has", "not", "signs"] as const;

interface Groups {
  readonly who: readonly Name[];
  readonly what: readonly Thing[];
  readonly row: Row | null;
  readonly signs: readonly Sign[] | null;
}

/** The forms of a clue the groups take, and the words of the refusal of another. */
function formsOf(scene: Groups): readonly [readonly string[], string] {
  if (scene.row !== null) {
    return [
      rowForms,
      'a clue of one form on a row: "at" or "not-at" places, "next-to" or "not-next-to" a name',
    ];
  }
  if (scene.signs !== null) {
    return [
      cardForms,
      'a clue of one form on cards: "has" or "not" a card, or "signs" a condition its card meets',
    ];
  }
  return [tableForms, 'a clue of one form on a table: "has" or "not" a thing'];
}

/** A clue of one form, or undefined with its error added. */
function readClue(
  item: unknown,
  scene: Groups,
  at: string,
  errors: SceneError[],
  ids: Set<string>,
): Clue | undefined {
  const [forms, message] = formsOf(scene);
  const form = [...tableForms, ...rowForms, "signs"].filter(
    (f) => isObject(item) && Object.hasOwn(item, f),
  );
  if (form.length !== 1 || !forms.includes(form[0] as string)) {
    errors.push({ path: at, message });
    return undefined;
  }
  const f = form[0] as (typeof tableForms)[number] | (typeof rowForms)[number] | "signs";
  const o = object(item, at, errors, ["id", "who", f]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readClueId(o.id, pointer(at, "id"), errors, ids);
  const who = o.who;
  if (typeof who !== "string" || !scene.who.some((m) => m.id === who)) {
    errors.push({ path: pointer(at, "who"), message: "the ID of a name of who" });
  }
  const p = pointer(at, f);
  const index = (thing: unknown) => scene.what.findIndex((m) => m.id === thing);
  if (f === "signs") {
    const condition = readCondition(o[f], p, errors, scene.signs ?? [], 1);
    // The name is at one of the cards that meet the condition; none would leave it no card.
    const places =
      condition === undefined
        ? []
        : scene.what.flatMap((card, i) => ("signs" in card && holds(card, condition) ? [i] : []));
    if (condition !== undefined && places.length === 0) {
      errors.push({ path: p, message: "a condition some card of what meets" });
    }
    if (errors.length > before) return undefined;
    return { id: id as string, form: "at", name: who as string, places };
  }
  if (f === "has" || f === "not") {
    if (index(o[f]) === -1) errors.push({ path: p, message: "the ID of a thing of what" });
    if (errors.length > before) return undefined;
    return {
      id: id as string,
      form: f === "has" ? "at" : "not",
      name: who as string,
      places: [index(o[f])],
    };
  }
  if (f === "next-to" || f === "not-next-to") {
    const name = o[f];
    if (typeof name !== "string" || !scene.who.some((m) => m.id === name)) {
      errors.push({ path: p, message: "the ID of a name of who" });
    } else if (name === who) {
      errors.push({ path: p, message: "another name than the clue's" });
    }
    if (errors.length > before) return undefined;
    return { id: id as string, form: f, name: who as string, other: name as string };
  }
  const places: number[] = [];
  array(o[f], p, errors, 1, scene.what.length)?.forEach((place, j) => {
    const i = index(place);
    if (i === -1) {
      errors.push({ path: pointer(p, j), message: "a place of the row, by its number" });
    } else if (places.includes(i)) {
      errors.push({ path: pointer(p, j), message: "a place named twice" });
    } else {
      places.push(i);
    }
  });
  if (errors.length > before) return undefined;
  return {
    id: id as string,
    form: f === "at" ? "at" : "not",
    name: who as string,
    places: places.sort((a, b) => a - b),
  };
}

function readClues(value: unknown, scene: Groups, path: string, errors: SceneError[]): Clue[] {
  const clues: Clue[] = [];
  const ids = new Set<string>();
  array(value, path, errors, minClues, maxClues)?.forEach((item, i) => {
    const clue = readClue(item, scene, pointer(path, i), errors, ids);
    if (clue !== undefined) clues.push(clue);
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
  scene: {
    readonly who: readonly Name[];
    readonly what: readonly Thing[];
    readonly row: Row | null;
  },
  words: ReadonlyMap<WordId, string>,
  named: readonly string[],
  path: string,
  errors: SceneError[],
): { box: string[]; group: Group | "card" } | undefined {
  const before = errors.length;
  const box: string[] = [];
  const groups = new Set<Group | "card">();
  array(value, path, errors, 1, maxBox)?.forEach((item, i) => {
    const at = pointer(path, i);
    if (typeof item === "string" && named.includes(item)) {
      // A word of the box, which the scene's words name, whether or not they read.
    } else if (typeof item === "string" && scene.who.some((m) => m.id === item)) {
      groups.add("who");
    } else if (scene.row !== null && typeof item === "string" && item.search(cardPattern) !== -1) {
      // Beside a row, a number is a card, the option of a place's number, never a place itself.
      groups.add("card");
    } else if (
      scene.row === null &&
      typeof item === "string" &&
      scene.what.some((m) => m.id === item)
    ) {
      groups.add("what");
    } else {
      errors.push({
        path: at,
        message:
          scene.row === null
            ? "the ID of a member of who or what, or of words the scene's words name"
            : "the ID of a name of who, a card of a number from 1 to 9, or words the scene's words name",
      });
      return;
    }
    if (box.includes(item as string)) errors.push({ path: at, message: "an item named once" });
    else box.push(item as string);
  });
  if (errors.length > before) return undefined;
  const [group, more] = [...groups];
  if (group === undefined || more !== undefined) {
    errors.push({
      path,
      message:
        scene.row === null
          ? "members of one group, who or what, beside its words"
          : "names or cards of numbers, one or the other, beside the words",
    });
    return undefined;
  }
  for (const id of words.keys()) {
    if (!box.includes(id)) {
      errors.push({ path, message: `Pip's box, holding "${id}", whose words the scene names` });
    }
  }
  return errors.length > before ? undefined : { box, group };
}

/** Whether the operations allow suppose, its parameters none, or false with their errors added. */
function readSuppose(value: unknown, path: string, errors: SceneError[]): boolean {
  if (!isObject(value) || value.suppose === undefined) return false;
  const before = errors.length;
  object(value.suppose, pointer(path, "suppose"), errors, []);
  return errors.length === before;
}

function readFill(
  value: unknown,
  boxGroup: Group | "card" | undefined,
  path: string,
  errors: SceneError[],
): Group | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, [], ["fill", "suppose"]);
  if (o?.fill === undefined) return null;
  const at = pointer(path, "fill");
  const fill = object(o.fill, at, errors, ["into"]);
  if (fill === undefined) return null;
  const into = string(fill.into, pointer(at, "into"), errors, ["who", "what"], "who or what");
  if (into === undefined) return null;
  if (boxGroup === "card") {
    errors.push({
      path: at,
      message: "a box of names to fill the row's places with: a card of a number is no member",
    });
    return null;
  }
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
  scene: {
    readonly who: readonly Name[];
    readonly what: readonly Thing[];
    readonly row: Row | null;
  },
  path: string,
  errors: SceneError[],
): Question | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, ["match"]);
  if (o === undefined) return null;
  const at = pointer(path, "match");
  const m = object(o.match, at, errors, [], ["whose", "what", "at", "place-of"]);
  if (m === undefined) return null;
  const [thing, name] = scene.row === null ? ["whose", "what"] : ["at", "place-of"];
  const asked = Object.keys(m);
  if (asked.length !== 1 || (asked[0] !== thing && asked[0] !== name)) {
    errors.push({
      path: at,
      message:
        scene.row === null
          ? 'what the goal asks of a table: "whose" a thing is, or "what" a name has'
          : 'what the goal asks of a row: who is "at" a place, or the "place-of" a name',
    });
    return null;
  }
  const member = m[asked[0] as string];
  if (asked[0] === thing) {
    if (typeof member === "string" && scene.what.some((t) => t.id === member)) {
      return (scene.row === null ? { whose: member } : { at: member }) as Question;
    }
    errors.push({
      path: pointer(at, thing),
      message:
        scene.row === null ? "the ID of a thing of what" : "a place of the row, by its number",
    });
    return null;
  }
  if (typeof member === "string" && scene.who.some((n) => n.id === member)) {
    return (scene.row === null ? { what: member } : { "place-of": member }) as Question;
  }
  errors.push({ path: pointer(at, name), message: "the ID of a name of who" });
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
  let row: Row | null = null;
  let signs: Sign[] | null = null;
  let what: Thing[] | undefined;
  if (Array.isArray(o.what)) what = readGroup(o.what, "/what", errors, readThing);
  else if (isObject(o.what) && (Object.hasOwn(o.what, "cards") || Object.hasOwn(o.what, "signs"))) {
    // Either member makes it cards, so that the one left out is named, not a row's.
    const creatures = readCreatures(o.what, "/what", errors);
    signs = creatures?.signs ?? null;
    what = creatures?.cards;
  } else if (isObject(o.what)) {
    row = readRow(o.what, "/what", errors) ?? null;
    what = row === null ? undefined : placesOf(row);
  } else {
    errors.push({
      path: "/what",
      message: "an array of things, a row of places, or cards of creatures",
    });
  }
  // The members that need no group are read whatever the groups are, so that their errors are
  // named too.
  let table = false;
  if (typeof o.table === "boolean") table = o.table;
  else if (o.table !== undefined) errors.push({ path: "/table", message: "true or false" });
  const words = readWords(o.words, "/words", errors);
  if (who === undefined || what === undefined) return { ok: false, errors };
  if (who.length !== what.length) {
    errors.push({
      path: "/what",
      message: `as many ${row !== null ? "places" : signs !== null ? "cards" : "things"} as names, ${who.length}`,
    });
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
  const groups = { who, what, row, signs };
  const given = readGiven(o.given, groups, "/given", errors);
  const clues = readClues(o.clues, groups, "/clues", errors);
  // The words the scene names, read or not, so that a word whose words are wrong is named once.
  const named = isObject(o.words)
    ? Object.keys(o.words).filter((id) => (wordIds as readonly string[]).includes(id))
    : [];
  const box = readBox(o.box, groups, words, named, "/box", errors);
  const fill = readFill(o.operations, box?.group, "/operations", errors);
  const suppose = readSuppose(o.operations, "/operations", errors);
  const question = readQuestion(o.goal, groups, "/goal", errors);
  // A supposition is no move the search lists, so a scene that plays it has no goal: the answer a
  // fork leads to stands on a scene of its own.
  if (suppose && question !== null) {
    errors.push({
      path: "/operations/suppose",
      message: "an operation the search lists no move of, which a scene with a goal may not allow",
    });
  }
  if (errors.length > 0 || box === undefined) return { ok: false, errors };
  return {
    ok: true,
    scene: {
      who,
      what,
      row,
      signs,
      given,
      clues,
      table,
      box: box.box,
      boxGroup: box.group,
      words,
      fill,
      suppose,
      question,
    },
  };
}
