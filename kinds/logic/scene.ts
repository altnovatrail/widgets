// The scene of the kind logic: two groups of the same size matched one to one — children and the
// things they have, or the places of a row they live on —, the pairs the scene gives, the clues of
// the statement, the table the panel draws, the row of options with the words of its options "It cannot be
// told" and "Nobody" or "Nothing", the line of pairs a learner fills, a fork's suppositions and the
// goal. The things may be cards of creatures, their signs read by the code of the kind cards, or known
// by words alone, a day or a shelf. Beside
// the things a scene may have a second list of them, and a third, each name one thing of each list:
// the panel then draws a table for each, and a clue may join two things of two lists and name nobody.
// In place of the groups and the clues a scene may have tellers, boxes with signs or people who each
// say a sentence or two, which truth.ts reads: such a scene has no name, no thing and no clue. It is
// read here with no registry and no solver, so that a module of show handles, which reads the
// scene, reaches no core of constraints: the answer of the goal is the kind's, by
// match.ts, and what a supposition gives, by suppose.ts. The clues are read into line's clues of
// names on places, so that one code makes them constraints and holds them: a clue of signs as the
// name at one of the cards that meet its condition.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { holds } from "../cards/counts.js";
import { readCondition, readSigns, readSignValues, type Sign } from "../cards/scene.js";
import { type Clue, readClueId } from "../line/clues.js";
import {
  idPattern,
  type Look,
  maxIdLength,
  maxName,
  maxWords,
  type Picture,
  pictures,
  readLook,
  UNTOLD,
} from "../line/things.js";
import { type Alone, type PictureName, pictureNames, readAlone } from "./pictures.js";
import { readTruth, readTruthQuestion, type Truth, type TruthQuestion } from "./truth.js";

/**
 * The ID kept for the option "Nobody" or "Nothing" of the row of options: the answer only where the
 * goal asks which tellers are of a sort and none is.
 */
export const NONE = "none";

/** The IDs kept for the words of the box, never a member's. */
export const wordIds = [UNTOLD, NONE] as const;
export type WordId = (typeof wordIds)[number];

/** The fewest and the most members of a group: names, one list of things, or the places of a row. */
export const minMembers = 2;
export const maxMembers = 5;

/** The most cards of creatures, each a picture with its name and its values under it. */
export const maxCards = 4;

/** The most names beside a second list: two tables of five columns leave a phone none a tap fits. */
export const maxSecond = 4;

/** The most characters of a thing known by words alone: a head of a phone's table holds no more. */
export const maxThingWords = 16;

/**
 * The most names beside three lists: three tables of three columns fill a phone's panel side by side
 * at a tap's size, and of four they would not.
 */
export const maxThird = 3;

/** The fewest and the most clues. */
export const minClues = 1;
export const maxClues = 6;

/** The most items of the row of options: every member of a group and the two words, with room to spare. */
export const maxBox = 10;

/**
 * A card of a number among the options beside a row, the option of a place's number: one figure, from
 * 1, so that a task's option past the row's last place is a card too.
 */
export const cardPattern = /^[1-9]$/;

/** A card of a count of tellers, the option of how many are liars or knights: none among them. */
export const countPattern = /^\d$/;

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

/** A thing known by words alone, "Tuesday" or "top shelf", in the lesson's language. */
export interface Worded {
  readonly id: string;
  readonly words: string;
}

/** Whether a thing has its words alone, no look and no signs. */
export const isWorded = (thing: Thing): thing is Worded => "words" in thing;

/**
 * A thing of the group what: an ID and how it looks, by line's looks and its pictures, or its words
 * alone, or a card of a creature. A place of a row is one too, its ID its number from the left, "1" to the row's count.
 */
export type Thing = ({ readonly id: string } & Look<Picture>) | Worded | Creature;

/** A row of places, houses or tents in a row: the picture each place is, and their count. */
export interface Row {
  readonly picture: Picture;
  readonly count: number;
}

/** The lists of things, in the order a clue counts them and the panel lays their tables. */
const lists = ["what", "second", "third"] as const;

/** The groups: the names, the things, and the things of the second and the third list where the scene has them. */
export type Group = "who" | (typeof lists)[number];

/** The group whose members have the slots a scene fills: no scene of several lists has slots. */
export type Filled = Exclude<Group, "second" | "third">;

/**
 * A clue of two things, each of a list of its own, which names nobody: `with`, one name has both —
 * the turtle lives in the green house —, `not-with`, no name has both. Each thing is by its index
 * among the things of every list, the lesser first, whichever of the two the scene names first.
 */
interface Paired {
  readonly id: string;
  readonly form: "with" | "not-with";
  readonly first: number;
  readonly second: number;
}

/**
 * A clue of a thing with one of several of another list, "the kite is Tuesday's or Friday's": the
 * name that has the thing has one of those. Its lists are told by `first` and `second` as a pair's
 * are, the thing and the first of the several, the lesser first.
 */
interface PairedWithOne {
  readonly id: string;
  readonly form: "with-one-of";
  readonly first: number;
  readonly second: number;
  readonly thing: number;
  readonly among: readonly number[];
}

/** A clue of things of two lists, which names nobody. */
export type Joined = Paired | PairedWithOne;

/** What a condition says or gives: a name at places or things, or at none of them. */
export type Placing = Extract<Clue, { readonly places: readonly number[] }>;

/**
 * A clue of a condition, "if Ana is first, Cy is third": where the first holds, the second does too;
 * where it does not, the clue says nothing. Both carry the clue's own ID.
 */
export interface Conditional {
  readonly id: string;
  readonly form: "if";
  readonly when: Placing;
  readonly gives: Placing;
}

/** A clue of the scene: line's, of a name on places, or logic's own, of two things or of a condition. */
export type SceneClue = Clue | Joined | Conditional;

export const isJoined = (clue: SceneClue): clue is Joined =>
  clue.form === "with" || clue.form === "not-with" || clue.form === "with-one-of";

export const isConditional = (clue: SceneClue): clue is Conditional => clue.form === "if";

/** Whether a condition's clue holds of what each of its names has, by its index. */
export const conditionHeld = (clue: Conditional, when: number, then: number): boolean =>
  clue.when.places.includes(when) !== (clue.when.form === "at") ||
  clue.gives.places.includes(then) === (clue.gives.form === "at");

/** Whether a clue of two things holds of one name, by the things it has of the clue's two lists. */
export function joinedHeld(
  clue: Pick<Paired, "form" | "first" | "second"> | PairedWithOne,
  first: number,
  second: number,
): boolean {
  if (clue.form === "with-one-of") {
    const [has, goes] = clue.thing === clue.first ? [first, second] : [second, first];
    return has !== clue.thing || clue.among.includes(goes);
  }
  const [one, other] = [first === clue.first, second === clue.second];
  return clue.form === "with" ? one === other : !(one && other);
}

/**
 * What the goal asks: on a table, whose a thing is, by the thing's ID, or what a name has, by its
 * ID, of the list whose things the row of options holds; on several lists also what of another
 * list, of two the other and of three the one the row of options holds, goes with a thing, by the
 * thing's ID; on a row, who is at a place, by its number, or a name's place, by the name's ID.
 */
export type Question =
  | { readonly whose: string }
  | { readonly what: string }
  | { readonly with: string }
  | { readonly at: string }
  | { readonly "place-of": string };

export interface Scene {
  readonly who: readonly Name[];
  /** The things, or a row's places, "1" to its count from the left. */
  readonly what: readonly Thing[];
  /** The things of the second list, of which each name has one too; none where the scene has one list. */
  readonly second: readonly Thing[];
  /** The things of the third list, beside a second alone; none where the scene has fewer. */
  readonly third: readonly Thing[];
  /** The row whose places are what, or null where what is things or cards. */
  readonly row: Row | null;
  /** The signs the cards of creatures give values to, where what is cards, or null. */
  readonly signs: readonly Sign[] | null;
  /** The pairs the scene gives, by the name's ID to the thing's or the place's, which no move changes. */
  readonly given: ReadonlyMap<string, string>;
  /**
   * The clues, in the statement's order, as line's clues of names on places: the names by their
   * IDs, the places a clue names by their members' index in what. "Has" and "not" a thing are line's
   * "at" and "not" its index, and a clue of signs line's "at" the cards that meet its condition. On
   * several lists an index runs on from one list into the next.
   */
  readonly clues: readonly SceneClue[];
  /** Whether the panel draws the table of ticks and crosses; it changes no rule. */
  readonly table: boolean;
  /** The row of options, by its items' IDs in the order it shows them: members of one group, or cards, and words. */
  readonly box: readonly string[];
  /**
   * The group whose members the box holds, "card" where it holds cards of numbers beside a row or
   * tellers, or "teller" where it holds tellers and sets of them.
   */
  readonly boxGroup: Group | "card" | "teller";
  /** The words of the box's options, by their IDs, in the lesson's language. */
  readonly words: ReadonlyMap<WordId, string>;
  /** The group whose members have a slot that fill puts a member of the box in; none where null. */
  readonly fill: Filled | null;
  /**
   * Whether the scene plays suppose, the move of a fork's option: pairs, which no scene with a goal
   * plays, or a case of the tellers.
   */
  readonly suppose: boolean;
  /**
   * The name a learner may suppose at a place of a row filled by taps, and take back with everything
   * put after it; none where null.
   */
  readonly assume: string | null;
  readonly question: Question | TruthQuestion | null;
  /** The tellers and their rule, in place of the groups and the clues, which are then empty; or null. */
  readonly truth: Truth | null;
  /**
   * The picture that takes the panel whole, its goal its own — ties between tellers, or the cases a
   * sentence heard crosses out —, or null. Beside it nothing else of the scene stands.
   */
  readonly alone: Alone | null;
}

/** The scene as far as its lists of things. */
export type Lists = Pick<Scene, (typeof lists)[number]>;

/** The lists of things, each name with one thing of each: one, two or three. */
export const listsOf = (scene: Lists): readonly (readonly Thing[])[] =>
  lists.map((list) => scene[list]).filter((things) => things.length > 0);

/** The things of every list, in the order a clue counts them and the panel lays their columns. */
export const thingsOf = (scene: Lists): readonly Thing[] => listsOf(scene).flat();

/** The list a thing is of, by its index among the things of every list. */
export function listAt(scene: Lists, index: number): number {
  const { length: first } = scene.what;
  if (index < first) return 0;
  return index < first + scene.second.length ? 1 : 2;
}

/** The list the row of options holds things of, by its index; the first where it holds none. */
export const listOfBox = (scene: Pick<Scene, "boxGroup">): number =>
  Math.max(0, (lists as readonly string[]).indexOf(scene.boxGroup));

/** A part of the row of options: "box-<id>". */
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
  if (Object.hasOwn(look, "words")) {
    const o = object(look, path, errors, ["words"]);
    const words = o?.words;
    if (typeof words !== "string" || !/\S/.test(words) || [...words].length > maxThingWords) {
      errors.push({
        path: pointer(path, "words"),
        message: `words of 1 to ${maxThingWords} characters, not only spaces`,
      });
    }
    if (id === undefined || errors.length > before) return undefined;
    return { id, words: words as string };
  }
  const thing = readLook(look, path, errors, pictures);
  if (thing === undefined && errors.length === before) {
    errors.push({ path, message: "a thing: a bead, a shape, a card, a picture or words" });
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
  most = maxMembers,
): M[] | undefined {
  const before = errors.length;
  const members: M[] = [];
  array(value, path, errors, minMembers, most)?.forEach((item, i) => {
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
  const read = (item: unknown, at: string, e: SceneError[]) => readCreature(item, at, e, signs);
  const cards = readGroup(o.cards, pointer(path, "cards"), errors, read, maxCards);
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

/**
 * The forms of a clue on a table: the name has the thing, or has it not, or has one of several,
 * "green or yellow".
 */
export const tableForms = ["has", "not", "one-of"] as const;

/** The forms of a clue on a row that place a name: at one of the places, or at none of them. */
export const placeForms = ["at", "not-at"] as const;

/**
 * The forms of a clue on a row of two names: next to the other, or not next to it; the place right
 * after the other's, or any after it.
 */
export const besideForms = ["next-to", "not-next-to", "right-after", "after"] as const;
export const rowForms = [...placeForms, ...besideForms] as const;

/**
 * The forms of a clue of things, each of a list of its own: two go together, or never do; or one
 * goes with one of several.
 */
export const joinedForms = ["with", "not-with", "with-one-of"] as const;

/** The form of a clue on any groups that a condition and what it gives make. */
export const conditionForm = "if";
/** The member of such a clue that says what the condition gives. */
export const consequence = "then";

/**
 * The forms of a clue on cards of creatures: those of a table, or the card's signs meet a
 * condition.
 */
export const cardForms = [...tableForms, "signs"] as const;

interface Groups extends Lists {
  readonly who: readonly Name[];
  readonly row: Row | null;
  readonly signs: readonly Sign[] | null;
}

/** How many lists a scene of several has, in words, and what a list is beside one of them. */
const counted = (scene: Lists): string => (scene.third.length > 0 ? "three" : "two");
const otherList = (scene: Lists): string =>
  scene.third.length > 0 ? "another list" : "the other list";

/** The forms of a clue the groups take, and the words of the refusal of another. */
function formsOf(scene: Groups): readonly [readonly string[], string] {
  if (scene.row !== null) {
    return [
      [...rowForms, conditionForm],
      'a clue of one form on a row: "at" or "not-at" places, "next-to", "not-next-to", "right-after" or "after" a name, or an "if" with its "then"',
    ];
  }
  if (scene.signs !== null) {
    return [
      [...cardForms, conditionForm],
      'a clue of one form on cards: "has" or "not" a card, "one-of" several, "signs" a condition its card meets, or an "if" with its "then"',
    ];
  }
  if (scene.second.length > 0) {
    return [
      [...tableForms, ...joinedForms, conditionForm],
      `a clue of one form on ${counted(scene)} lists: "has" or "not" a thing, "one-of" several, a thing "with", "not-with" or "with-one-of" ${otherList(scene)}, or an "if" with its "then"`,
    ];
  }
  return [
    [...tableForms, conditionForm],
    'a clue of one form on a table: "has" or "not" a thing, "one-of" several, or an "if" with its "then"',
  ];
}

/** The refusal of what is no thing of the scene's lists. */
function thingNamed(scene: Lists): string {
  if (scene.third.length > 0) return "the ID of a thing of what, second or third";
  return scene.second.length > 0
    ? "the ID of a thing of what or second"
    : "the ID of a thing of what";
}

/** A clue of things, each of a list of its own, or undefined with its errors added. */
function readJoined(
  item: unknown,
  form: Joined["form"],
  scene: Groups,
  at: string,
  errors: SceneError[],
  ids: Set<string>,
): Joined | undefined {
  const o = object(item, at, errors, ["id", "thing", form]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readClueId(o.id, pointer(at, "id"), errors, ids);
  const things = thingsOf(scene);
  const index = (thing: unknown) => things.findIndex((m) => m.id === thing);
  const one = index(o.thing);
  if (one === -1) errors.push({ path: pointer(at, "thing"), message: thingNamed(scene) });
  const p = pointer(at, form);
  const elsewhere = (thing: unknown, path: string): number => {
    const other = index(thing);
    if (other === -1 || (one !== -1 && listAt(scene, one) === listAt(scene, other))) {
      errors.push({ path, message: `the ID of a thing of ${otherList(scene)}` });
    }
    return other;
  };
  if (form !== "with-one-of") {
    const other = elsewhere(o[form], p);
    if (errors.length > before) return undefined;
    return { id: id as string, form, first: Math.min(one, other), second: Math.max(one, other) };
  }
  const among = readSeveral(o[form], scene, p, errors, elsewhere);
  if (among === undefined || errors.length > before) return undefined;
  const other = among[0] as number;
  return {
    id: id as string,
    form,
    first: Math.min(one, other),
    second: Math.max(one, other),
    thing: one,
    among,
  };
}

/**
 * One of several things leaves a name a choice and refuses it a thing: from two things to all but
 * one, of one list, by their indexes, ascending; or undefined with its errors added.
 */
function readSeveral(
  value: unknown,
  scene: Groups,
  p: string,
  errors: SceneError[],
  index: (thing: unknown, path: string) => number,
): number[] | undefined {
  const count = scene.what.length;
  if (count < 3) {
    errors.push({ path: p, message: "one of several things only where there are three or more" });
    return undefined;
  }
  const before = errors.length;
  const places: number[] = [];
  array(value, p, errors, 2, count - 1)?.forEach((thing, j) => {
    const at = pointer(p, j);
    const wrong = errors.length;
    const i = index(thing, at);
    if (errors.length > wrong) return;
    if (places.includes(i)) errors.push({ path: at, message: "a thing named twice" });
    else if (places.length > 0 && listAt(scene, i) !== listAt(scene, places[0] as number)) {
      errors.push({ path: at, message: "a thing of the list the clue's others are of" });
    } else places.push(i);
  });
  return errors.length > before ? undefined : places.sort((a, b) => a - b);
}

/** The name a clue names, by its ID, its error added where it is none of who. */
function readWho(
  value: unknown,
  scene: Pick<Groups, "who">,
  path: string,
  errors: SceneError[],
): string {
  if (!scene.who.some((m) => m.id === value)) {
    errors.push({ path, message: "the ID of a name of who" });
  }
  return value as string;
}

type PlacingForm = (typeof tableForms)[number] | (typeof placeForms)[number];

const isPlacing = (form: string): form is PlacingForm =>
  ([...tableForms, ...placeForms] as readonly string[]).includes(form);

/** What a clue of a name with things or places says of it, or undefined with its errors added. */
function readPlacing(
  o: { readonly [member: string]: unknown },
  f: PlacingForm,
  scene: Groups,
  at: string,
  errors: SceneError[],
): Omit<Placing, "id"> | undefined {
  const before = errors.length;
  const name = readWho(o.who, scene, pointer(at, "who"), errors);
  const p = pointer(at, f);
  const things = thingsOf(scene);
  const index = (thing: unknown) => things.findIndex((m) => m.id === thing);
  const named = (thing: unknown, path: string): number => {
    const i = index(thing);
    if (i === -1) errors.push({ path, message: thingNamed(scene) });
    return i;
  };
  let places: number[] | undefined;
  if (f === "has" || f === "not") places = [named(o[f], p)];
  else if (f === "one-of") places = readSeveral(o[f], scene, p, errors, named);
  else {
    const read: number[] = [];
    array(o[f], p, errors, 1, scene.what.length)?.forEach((place, j) => {
      const i = index(place);
      if (i === -1) {
        errors.push({ path: pointer(p, j), message: "a place of the row, by its number" });
      } else if (read.includes(i)) {
        errors.push({ path: pointer(p, j), message: "a place named twice" });
      } else read.push(i);
    });
    places = read.sort((a, b) => a - b);
  }
  if (places === undefined || errors.length > before) return undefined;
  return { form: f === "not" || f === "not-at" ? "not" : "at", name, places };
}

/**
 * A clue of a condition, or undefined with its errors added. Of one name and one list it is told at
 * once: the name has one of the things or places that break nothing, as a clue of them, so that no
 * constraint joins a name with itself.
 */
function readConditional(
  item: unknown,
  scene: Groups,
  at: string,
  errors: SceneError[],
  ids: Set<string>,
): SceneClue | undefined {
  const o = object(item, at, errors, ["id", conditionForm, consequence]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readClueId(o.id, pointer(at, "id"), errors, ids);
  const forms = scene.row === null ? tableForms : placeForms;
  const [when, then] = [conditionForm, consequence].map((member) => {
    const [value, p] = [o[member], pointer(at, member)];
    const form = [...tableForms, ...rowForms, "signs"].filter(
      (f) => isObject(value) && Object.hasOwn(value, f),
    );
    const f = form[0] as PlacingForm;
    if (form.length !== 1 || !(forms as readonly string[]).includes(f)) {
      errors.push({ path: p, message: `a name and one of ${forms.join(", ")}` });
      return undefined;
    }
    const said = object(value, p, errors, ["who", f]);
    return said === undefined ? undefined : readPlacing(said, f, scene, p, errors);
  });
  if (when === undefined || then === undefined || errors.length > before) return undefined;
  const clue = {
    id: id as string,
    form: conditionForm,
    when: { ...when, id: id as string },
    gives: { ...then, id: id as string },
  } as const;
  const list = listAt(scene, when.places[0] as number);
  if (when.name !== then.name || list !== listAt(scene, then.places[0] as number)) return clue;
  const places = thingsOf(scene).flatMap((_, i) =>
    listAt(scene, i) === list && conditionHeld(clue, i, i) ? [i] : [],
  );
  if (places.length > 0 && places.length < scene.what.length) {
    return { id: id as string, form: "at", name: when.name, places };
  }
  errors.push({ path: at, message: "a condition its name can meet, and can fail" });
  return undefined;
}

/** A clue of one form, or undefined with its error added. */
function readClue(
  item: unknown,
  scene: Groups,
  at: string,
  errors: SceneError[],
  ids: Set<string>,
): SceneClue | undefined {
  const [forms, message] = formsOf(scene);
  const form = [...tableForms, ...rowForms, ...joinedForms, "signs", conditionForm].filter(
    (f) => isObject(item) && Object.hasOwn(item, f),
  );
  const f = form[0] as string;
  if (form.length !== 1 || !forms.includes(f)) {
    errors.push({ path: at, message });
    return undefined;
  }
  if (f === conditionForm) return readConditional(item, scene, at, errors, ids);
  if ((joinedForms as readonly string[]).includes(f)) {
    return readJoined(item, f as Joined["form"], scene, at, errors, ids);
  }
  const o = object(item, at, errors, ["id", "who", f]);
  if (o === undefined) return undefined;
  const before = errors.length;
  const id = readClueId(o.id, pointer(at, "id"), errors, ids);
  if (isPlacing(f)) {
    const placed = readPlacing(o, f, scene, at, errors);
    if (placed === undefined || errors.length > before) return undefined;
    return { id: id as string, ...placed };
  }
  const who = readWho(o.who, scene, pointer(at, "who"), errors);
  const p = pointer(at, f);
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
    return { id: id as string, form: "at", name: who, places };
  }
  const other = o[f];
  if (typeof other !== "string" || !scene.who.some((m) => m.id === other)) {
    errors.push({ path: p, message: "the ID of a name of who" });
  } else if (other === who) {
    errors.push({ path: p, message: "another name than the clue's" });
  }
  if (errors.length > before) return undefined;
  const clue = { id: id as string, name: who, other: other as string };
  // The name after stands behind: line's clues name the one in front first.
  if (f === "right-after" || f === "after") {
    const form = f === "after" ? "before" : "just-before";
    return { id: clue.id, form, front: clue.other, back: clue.name };
  }
  return { ...clue, form: f as "next-to" | "not-next-to" };
}

function readClues(value: unknown, scene: Groups, path: string, errors: SceneError[]): SceneClue[] {
  const clues: SceneClue[] = [];
  const ids = new Set<string>();
  array(value, path, errors, minClues, maxClues)?.forEach((item, i) => {
    const clue = readClue(item, scene, pointer(path, i), errors, ids);
    if (clue !== undefined) clues.push(clue);
  });
  return clues;
}

/** Words of the box's options, or undefined with their error added. */
function readOptionWords(value: unknown, path: string, errors: SceneError[]): string | undefined {
  if (isWords(value)) return value;
  errors.push({ path, message: `words of 1 to ${maxWords} characters, not only spaces` });
  return undefined;
}

function readWords(value: unknown, path: string, errors: SceneError[]): Map<WordId, string> {
  const words = new Map<WordId, string>();
  if (value === undefined) return words;
  const o = object(value, path, errors, [], wordIds);
  for (const id of wordIds) {
    if (o?.[id] === undefined) continue;
    const read = readOptionWords(o[id], pointer(path, id), errors);
    if (read !== undefined) words.set(id, read);
  }
  return words;
}

/** What a box may hold beside the words: members of one group, or cards of numbers of a pattern. */
interface Boxed {
  readonly groups: { readonly [group in Group]?: readonly { readonly id: string }[] };
  readonly card: RegExp | null;
  /** The words of the refusals: an item of none of these, and members of two of them. */
  readonly refusals: readonly [item: string, mixed: string];
}

/** What the box of a scene of names and things, or of names and a row's places, may hold. */
function boxedOf(scene: Groups): Boxed {
  if (scene.row === null) {
    const { who, what, second, third } = scene;
    let groups = second.length > 0 ? "who, what or second" : "who or what";
    if (third.length > 0) groups = "who, what, second or third";
    return {
      groups: { who, what, second, third },
      card: null,
      refusals: [
        `the ID of a member of ${groups}, or of words the scene's words name`,
        `members of one group, ${groups}, beside its words`,
      ],
    };
  }
  // Beside a row, a number is a card, the option of a place's number, never a place itself.
  return {
    groups: { who: scene.who },
    card: cardPattern,
    refusals: [
      "the ID of a name of who, a card of a number from 1 to 9, or words the scene's words name",
      "names or cards of numbers, one or the other, beside the words",
    ],
  };
}

/** The row of options and the group of its members, or undefined with their errors added. */
function readBox(
  value: unknown,
  boxed: Boxed,
  words: ReadonlyMap<WordId, string>,
  named: readonly string[],
  path: string,
  errors: SceneError[],
): { box: string[]; group: Group | "card" } | undefined {
  const before = errors.length;
  const box: string[] = [];
  const groups = new Set<Group | "card">();
  const members = Object.entries(boxed.groups) as [Group, readonly { readonly id: string }[]][];
  array(value, path, errors, 1, maxBox)?.forEach((item, i) => {
    const at = pointer(path, i);
    const of = members.find(([, all]) => all.some((m) => m.id === item))?.[0];
    if (typeof item === "string" && named.includes(item)) {
      // A word of the box, which the scene's words name, whether or not they read.
    } else if (of !== undefined) {
      groups.add(of);
    } else if (typeof item === "string" && boxed.card?.test(item)) {
      groups.add("card");
    } else {
      errors.push({ path: at, message: boxed.refusals[0] });
      return;
    }
    if (box.includes(item as string)) errors.push({ path: at, message: "an item named once" });
    else box.push(item as string);
  });
  if (errors.length > before) return undefined;
  const [group, more] = [...groups];
  if (group === undefined || more !== undefined) {
    errors.push({ path, message: boxed.refusals[1] });
    return undefined;
  }
  for (const id of words.keys()) {
    if (!box.includes(id)) {
      errors.push({
        path,
        message: `the row of options, holding "${id}", whose words the scene names`,
      });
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
): Filled | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, [], ["fill", "suppose", "assume"]);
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
        "the group whose slots take the members among the options: the other group than the box's",
    });
    return null;
  }
  return into as Filled;
}

/**
 * The name a learner may suppose at a place, or null, its errors added: beside a row alone, whose
 * places are filled with names, so that a supposition is laid where its pairs are; a name among the
 * options, for a state holds no pair of another; and not beside suppose, whose fork lays pairs in
 * the same slots.
 */
function readAssume(
  operations: unknown,
  scene: {
    readonly who: readonly Name[];
    readonly row: Row | null;
    readonly fill: Filled | null;
    readonly given: ReadonlyMap<string, string>;
    readonly box: readonly string[] | undefined;
  },
  path: string,
  errors: SceneError[],
): string | null {
  if (!isObject(operations) || operations.assume === undefined) return null;
  const at = pointer(path, "assume");
  const o = object(operations.assume, at, errors, ["who"]);
  if (scene.row === null || scene.fill === null) {
    errors.push({ path: at, message: "a supposition only on a row whose places are filled" });
  }
  if (operations.suppose !== undefined) {
    errors.push({ path: at, message: "one of suppose and assume" });
  }
  if (o === undefined) return null;
  const name = readWho(o.who, scene, pointer(at, "who"), errors);
  if (scene.given.has(name)) {
    errors.push({ path: pointer(at, "who"), message: "a name the scene gives no place" });
  } else if (
    scene.row !== null &&
    scene.fill !== null &&
    scene.who.some((n) => n.id === name) &&
    scene.box?.includes(name) === false
  ) {
    errors.push({ path: pointer(at, "who"), message: "a name among the options" });
  }
  return name;
}

/** The refusal of a goal of another form than a row, several lists or a table ask. */
function asksOf(scene: Lists & Pick<Groups, "row">): string {
  if (scene.row !== null) {
    return 'what the goal asks of a row: who is "at" a place, or the "place-of" a name';
  }
  return scene.second.length > 0
    ? `what the goal asks of ${counted(scene)} lists: "whose" a thing is, "what" a name has, or what goes "with" a thing`
    : 'what the goal asks of a table: "whose" a thing is, or "what" a name has';
}

function readQuestion(
  value: unknown,
  scene: Groups,
  path: string,
  errors: SceneError[],
): Question | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, ["match"]);
  if (o === undefined) return null;
  const at = pointer(path, "match");
  const m = object(o.match, at, errors, [], ["whose", "what", "with", "at", "place-of"]);
  if (m === undefined) return null;
  const several = scene.second.length > 0;
  const [thing, name] = scene.row === null ? ["whose", "what"] : ["at", "place-of"];
  const [asked, more] = Object.keys(m);
  // What goes with a thing is a question of several lists alone.
  const ofThing = asked === thing || (several && asked === "with");
  if (more !== undefined || (!ofThing && asked !== name)) {
    errors.push({ path: at, message: asksOf(scene) });
    return null;
  }
  const member = m[asked as string];
  if (ofThing) {
    if (typeof member === "string" && thingsOf(scene).some((t) => t.id === member)) {
      return { [asked as string]: member } as unknown as Question;
    }
    errors.push({
      path: pointer(at, asked as string),
      message: scene.row === null ? thingNamed(scene) : "a place of the row, by its number",
    });
    return null;
  }
  if (typeof member === "string" && scene.who.some((n) => n.id === member)) {
    return (scene.row === null ? { what: member } : { "place-of": member }) as Question;
  }
  errors.push({ path: pointer(at, name), message: "the ID of a name of who" });
  return null;
}

/** The words the scene names, read or not, so that a word whose words are wrong is named once. */
const namedIn = (words: unknown): string[] =>
  isObject(words)
    ? Object.keys(words).filter((id) => (wordIds as readonly string[]).includes(id))
    : [];

/** Whether the panel draws the table, false where left out. */
function readTable(value: unknown, errors: SceneError[]): boolean {
  if (value !== undefined && typeof value !== "boolean") {
    errors.push({ path: "/table", message: "true or false" });
  }
  return value === true;
}

/** What a scene with no match leaves of one. */
const noMatch = {
  who: [],
  what: [],
  second: [],
  third: [],
  row: null,
  signs: null,
  given: new Map<string, string>(),
  clues: [],
} as const;

/** A scene of tellers, its groups and clues empty, or every error the reading names. */
function readTellers(input: unknown, errors: SceneError[]): Scene | undefined {
  const o = object(input, "", errors, ["truth", "box"], ["table", "words", "operations", "goal"]);
  if (o === undefined) return undefined;
  const read = { id: readId, name: readNameText, words: readOptionWords };
  const truth = readTruth(o.truth, "/truth", errors, read);
  const table = readTable(o.table, errors);
  if (table && truth?.marks) {
    errors.push({
      path: "/truth/marks",
      message: "no squares beside the table, whose cells take the marks",
    });
  }
  if (table && truth?.counts) {
    errors.push({
      path: "/truth/counts",
      message: "no counts beside the table, whose rows are the cases",
    });
  }
  const words = readWords(o.words, "/words", errors);
  const operations =
    o.operations === undefined ? {} : object(o.operations, "/operations", errors, [], ["suppose"]);
  const suppose = readSuppose(operations, "/operations", errors);
  if (truth === undefined) return undefined;
  const boxed: Boxed = {
    groups: { who: [...truth.tellers, ...truth.sets] },
    card: countPattern,
    refusals: [
      "the ID of a teller or a set of them, a card of a number from 0 to 9, or words the scene's words name",
      "tellers or cards of numbers, one or the other, beside the words",
    ],
  };
  const box = readBox(o.box, boxed, words, namedIn(o.words), "/box", errors);
  const question = readTruthQuestion(o.goal, truth, "/goal", errors);
  if (errors.length > 0 || box === undefined) return undefined;
  return {
    ...noMatch,
    table,
    box: box.box,
    boxGroup: box.group === "card" ? "card" : "teller",
    words,
    fill: null,
    suppose,
    assume: null,
    question,
    truth,
    alone: null,
  };
}

/** A picture that takes the panel whole, beside its goal alone; undefined with its errors added. */
function readPicture(
  input: Readonly<Record<string, unknown>>,
  name: PictureName,
  errors: SceneError[],
): Scene | undefined {
  object(input, "", errors, [name], ["goal"]);
  const alone = readAlone(name, input[name], input.goal, errors);
  if (alone === undefined || errors.length > 0) return undefined;
  return {
    ...noMatch,
    table: false,
    box: [],
    boxGroup: "teller",
    words: new Map(),
    fill: null,
    suppose: false,
    assume: null,
    question: null,
    truth: null,
    alone,
  };
}

/**
 * The things of the second list, or undefined with their errors added. It stands beside a list of
 * things, not a row or cards; the table is drawn, as a pair of the second list shows nowhere else;
 * and no pair is given and no slot filled, as a name has a thing of each list and one slot.
 */
function readSecond(
  o: { readonly [member: string]: unknown },
  errors: SceneError[],
): Thing[] | undefined {
  const before = errors.length;
  if (!Array.isArray(o.what)) {
    errors.push({ path: "/second", message: "a second list beside a list of things, no other" });
  }
  if (o.table !== true) {
    errors.push({ path: "/table", message: "true beside a second list, which the table shows" });
  }
  if (o.given !== undefined) {
    errors.push({ path: "/given", message: "no pair given beside a second list: a clue says it" });
  }
  if (isObject(o.operations) && o.operations.fill !== undefined) {
    errors.push({
      path: "/operations/fill",
      message: "no slots beside a second list: a name has a thing of each",
    });
  }
  const second = readGroup(o.second, "/second", errors, readThing, maxSecond);
  return errors.length > before ? undefined : second;
}

/** The things of the third list, beside a second alone, or undefined with their errors added. */
function readThird(
  o: { readonly [member: string]: unknown },
  errors: SceneError[],
): Thing[] | undefined {
  if (o.second === undefined) {
    errors.push({ path: "/third", message: "a third list beside a second" });
  }
  return readGroup(o.third, "/third", errors, readThing, maxThird);
}

/**
 * On three lists what goes with a thing is of the list the row of options holds, which is then
 * another than the thing's: of two lists it is the other, whatever the options are.
 */
function checkWith(
  scene: Groups,
  question: Question | null,
  box: { readonly group: Scene["boxGroup"] } | undefined,
  errors: SceneError[],
): void {
  if (question === null || !("with" in question)) return;
  if (scene.third.length === 0 || box === undefined) return;
  const asked = thingsOf(scene).findIndex((t) => t.id === question.with);
  if (box.group === "who" || listOfBox({ boxGroup: box.group }) === listAt(scene, asked)) {
    errors.push({
      path: "/box",
      message: "the row of options, holding things of another list than the thing the goal asks of",
    });
  }
}

/** A scene of logic as the schema has it, with no answer, or every error the reading names. */
export function readScene(
  input: unknown,
): { ok: true; scene: Scene } | { ok: false; errors: SceneError[] } {
  const errors: SceneError[] = [];
  const members = isObject(input) ? input : {};
  const picture = pictureNames.find((name) => Object.hasOwn(members, name));
  if (picture !== undefined) {
    const scene = readPicture(members, picture, errors);
    return scene === undefined ? { ok: false, errors } : { ok: true, scene };
  }
  if (isObject(input) && Object.hasOwn(input, "truth")) {
    const scene = readTellers(input, errors);
    return scene === undefined ? { ok: false, errors } : { ok: true, scene };
  }
  const o = object(
    input,
    "",
    errors,
    ["who", "what", "clues", "box"],
    ["second", "third", "given", "table", "words", "operations", "goal"],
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
  const second = o.second === undefined ? [] : readSecond(o, errors);
  const third = o.third === undefined ? [] : readThird(o, errors);
  // The members that need no group are read whatever the groups are, so that their errors are
  // named too.
  const table = readTable(o.table, errors);
  const words = readWords(o.words, "/words", errors);
  if (
    who === undefined ||
    what === undefined ||
    second === undefined ||
    third === undefined ||
    (o.third !== undefined && o.second === undefined)
  ) {
    return { ok: false, errors };
  }
  if (who.length !== what.length) {
    errors.push({
      path: "/what",
      message: `as many ${row !== null ? "places" : signs !== null ? "cards" : "things"} as names, ${who.length}`,
    });
  }
  for (const [group, members] of Object.entries({ second, third })) {
    if (members.length > 0 && who.length !== members.length) {
      errors.push({ path: `/${group}`, message: `as many things as names, ${who.length}` });
    }
  }
  const ids = new Set<string>();
  for (const [group, members] of [
    ["who", who],
    ["what", what],
    ["second", second],
    ["third", third],
  ] as const) {
    members.forEach((member, i) => {
      if (ids.has(member.id)) {
        const message =
          second.length > 0 ? "an ID once in all groups" : "an ID once in both groups";
        errors.push({ path: `/${group}/${i}/id`, message });
      }
      ids.add(member.id);
    });
  }
  const groups = { who, what, second, third, row, signs };
  const given = readGiven(o.given, groups, "/given", errors);
  const clues = readClues(o.clues, groups, "/clues", errors);
  const box = readBox(o.box, boxedOf(groups), words, namedIn(o.words), "/box", errors);
  const fill = readFill(o.operations, box?.group, "/operations", errors);
  const suppose = readSuppose(o.operations, "/operations", errors);
  const assume = readAssume(
    o.operations,
    { ...groups, fill, given, box: box?.box },
    "/operations",
    errors,
  );
  const question = readQuestion(o.goal, groups, "/goal", errors);
  checkWith(groups, question, box, errors);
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
      second,
      third,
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
      assume,
      question,
      truth: null,
      alone: null,
    },
  };
}
