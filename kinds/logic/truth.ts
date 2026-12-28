// The other half of a scene of logic: tellers — boxes, doors or chests with a sign on each, or people
// who each say one sentence, or two of which one is true — and the rule of which sentences are true.
// The words of a sentence are the scene's; what it says stands beside them in the kind's closed terms,
// which alone decide: the prize here or there, a teller a liar or a knight, a count, two of these
// joined by "and" or "or". It is read here with no solver, as scene.ts is; cases.ts lays the cases,
// and finds the answer.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Picture, pictures } from "../line/things.js";

/** The fewest and the most tellers. */
export const minTellers = 2;
export const maxTellers = 5;

/** The most tellers who each say two sentences: a phone holds no more pairs one under another. */
export const maxHalfTellers = 4;

/** The most characters of a teller's sentence, and of the rule's words, which may be two sentences. */
export const maxSentence = 80;
/** The most characters of each of a teller's two sentences, which stand side by side. */
export const maxHalf = 40;
export const maxRule = 120;

/** What the tellers are drawn as: a figure of the kind each, or people, who may have a picture. */
export const tellerLooks = ["boxes", "doors", "chests", "people"] as const;
export type TellerLook = (typeof tellerLooks)[number];

/** The rule that each teller says two sentences, one true and one false. */
export const HALF_TRUE = "half-true";

/** The rule that exactly so many sentences are true, by its count. */
export const TRUE_COUNT = "true-count";

/** The rules of which sentences are true. A liar is a teller whose sentence is false, a knight one whose is true. */
export const truthRules = [
  "all-false",
  "one-true",
  "one-false",
  "knights-liars",
  HALF_TRUE,
  TRUE_COUNT,
] as const;
export type TruthRule = (typeof truthRules)[number];

/** Where the prize is from the teller itself: left and right anywhere to that side, next beside it. */
export const prizeHere = ["here", "not-here", "left", "right", "next"] as const;

/** Whether the prize is in the teller named. */
export const prizeAt = ["in", "not-in"] as const;

/**
 * What the tellers beside the speaker are: all of them liars, all knights, one at least of either,
 * or one of each.
 */
export const neighbourTerms = ["liars", "knights", "a-liar", "a-knight", "mixed"] as const;

/** What a plain sentence says, in the closed terms: a teller by its ID, a count of the tellers of either sort. */
export type Plain =
  | { readonly prize: (typeof prizeHere)[number] }
  | { readonly prize: (typeof prizeAt)[number]; readonly at: string }
  | { readonly is: "liar" | "knight"; readonly of: string }
  | { readonly neighbours: (typeof neighbourTerms)[number] }
  | Counted
  | { readonly "at-least": Counted };

/** How many of all the tellers are of a sort, the speaker among them. */
export type Counted = { readonly liars: number } | { readonly knights: number };

/** Whether a sentence is of a count of the tellers, exact or the least. */
export const isCount = (says: Plain): says is Counted | { readonly "at-least": Counted } =>
  "liars" in says || "knights" in says || "at-least" in says;

/** What a sentence of two parts says: true where both are, or where one at least is. */
export const joints = ["and", "or"] as const;

/** What a sentence says: a plain thing, or two joined. */
export type Says =
  Plain | { readonly and: readonly [Plain, Plain] } | { readonly or: readonly [Plain, Plain] };

/** The plain things a sentence says: itself, or its two parts. */
export function plainOf(says: Says): readonly Plain[] {
  if ("and" in says) return says.and;
  return "or" in says ? says.or : [says];
}

/** A sentence of a teller. */
export interface Sentence {
  /** The teller's ID, or, of its two sentences, the ID and the number, "ann:1" and "ann:2". */
  readonly key: string;
  /** Its words, in the lesson's language. */
  readonly text: string;
  readonly says: Says;
}

export interface Teller {
  readonly id: string;
  /** What the teller is labelled by, as "A" or "Kai", in the lesson's language. */
  readonly label: string;
  /** A person's picture; none is the kind's own person. */
  readonly picture?: Picture;
  /** The one sentence; or two, or none, where each who speaks says one true thing and one false. */
  readonly sentences: readonly Sentence[];
}

/** Several tellers as one option, "Kai and Lia". */
export interface TellerSet {
  readonly id: string;
  /** The tellers, in the order of the row. */
  readonly of: readonly string[];
  readonly words: string;
}

export interface Truth {
  readonly look: TellerLook;
  /** The tellers, from left to right. */
  readonly tellers: readonly Teller[];
  /** What is hidden in one of them, or null where nothing is. */
  readonly prize: Picture | null;
  readonly rule: {
    readonly is: TruthRule;
    readonly text: string;
    /** How many sentences are true, under the rule of a count alone. */
    readonly count?: number;
  };
  /**
   * With no prize where the rule leaves each sentence open, the teller whose two cases the table
   * tries, or null.
   */
  readonly tried: string | null;
  readonly sets: readonly TellerSet[];
  /** Whether each sentence has a square for the learner's tick or cross; with a table its cells take them. */
  readonly marks: boolean;
  /** Whether a case is a count of the liars, from none to all, in place of a teller's. */
  readonly counts: boolean;
}

/** Every sentence of the tellers in the row's order, each with its teller's place in the row. */
export const sentencesOf = (
  truth: Pick<Truth, "tellers">,
): readonly (Sentence & { readonly own: number })[] =>
  truth.tellers.flatMap(({ sentences }, own) => sentences.map((s) => ({ ...s, own })));

/** What a goal of tellers asks: which holds the prize, which are of a sort, or how many are. */
export const sorts = ["liars", "knights"] as const;
export type Sort = (typeof sorts)[number];
export type TruthQuestion =
  { readonly where: "prize" } | { readonly which: Sort } | { readonly "how-many": Sort };

/** A case of a teller: the prize in it, or its sentence true or false. */
export interface TellerCase {
  readonly id: string;
  readonly teller: string;
  readonly is: "in" | "true" | "false";
}

/** A case of a count: so many of the tellers lie. */
export interface CountCase {
  readonly id: string;
  readonly is: "lie";
  readonly count: number;
}

/** A case a supposition or a row of the table tries. */
export type Case = TellerCase | CountCase;

const caseOf = (is: TellerCase["is"], teller: string): TellerCase => ({
  id: `${is}-${teller}`,
  teller,
  is,
});

/** The cases of the count of liars, from none to every teller. */
const countCases = (truth: Truth): readonly CountCase[] =>
  Array.from({ length: truth.tellers.length + 1 }, (_, count) => ({
    id: `lie-${count}`,
    is: "lie",
    count,
  }));

/**
 * The cases the table tries, one a row: each teller with the prize; with no prize, each teller as
 * the one whose sentence is true, or false, by the rule, or the two cases of the teller tried where
 * the rule leaves each sentence open.
 */
export const casesOf = (truth: Truth): readonly Case[] =>
  truth.counts ? countCases(truth) : tellerCases(truth);

/** The cases of a teller each, as the table lays them, one a row. */
export function tellerCases(truth: Truth): readonly TellerCase[] {
  const all = (is: TellerCase["is"]) => truth.tellers.map((t) => caseOf(is, t.id));
  if (truth.prize !== null) return all("in");
  if (truth.tried !== null) return [caseOf("true", truth.tried), caseOf("false", truth.tried)];
  return all(truth.rule.is === "one-false" ? "false" : "true");
}

/** The readers of scene.ts that the tellers share. */
export interface Readers {
  id(value: unknown, path: string, errors: SceneError[]): string | undefined;
  name(value: unknown, path: string, errors: SceneError[]): string | undefined;
  words(value: unknown, path: string, errors: SceneError[]): string | undefined;
}

/** Text of 1 to max characters, not only spaces, or undefined with its error added. */
function readText(
  value: unknown,
  path: string,
  errors: SceneError[],
  max: number,
): string | undefined {
  if (typeof value === "string" && /\S/.test(value) && [...value].length <= max) return value;
  errors.push({ path, message: `text of 1 to ${max} characters, not only spaces` });
  return undefined;
}

const sayings =
  'what the sentence says in one of the kind\'s terms: "prize", "is" a liar or a knight, "neighbours", a count of "liars" or of "knights", exact or "at-least"';

/** What a sentence says, of one part or of two joined, or undefined with its errors added. */
function readSays(
  value: unknown,
  count: number,
  path: string,
  errors: SceneError[],
): Says | undefined {
  const joint = joints.find((j) => isObject(value) && Object.hasOwn(value, j));
  if (joint === undefined) return readPlain(value, count, path, errors);
  const before = errors.length;
  const at = pointer(path, joint);
  const o = object(value, path, errors, [joint]);
  const parts = array(o?.[joint], at, o === undefined ? [] : errors, 2, 2)?.map((part, i) =>
    readPlain(part, count, pointer(at, i), errors),
  );
  return errors.length > before ? undefined : ({ [joint]: parts } as unknown as Says);
}

/** What a plain sentence says, the tellers it names not yet looked up, or undefined with its errors added. */
function readPlain(
  value: unknown,
  count: number,
  path: string,
  errors: SceneError[],
): Plain | undefined {
  const before = errors.length;
  const forms = ["prize", "is", "neighbours", ...sorts, "at-least"] as const;
  const form = forms.filter((f) => isObject(value) && Object.hasOwn(value, f));
  const [f] = form;
  if (f === undefined || form.length > 1) {
    errors.push({ path, message: sayings });
    return undefined;
  }
  // The teller named by its ID: whether there is such a one is asked once every teller is read.
  const named = (o: { readonly [member: string]: unknown } | undefined, member: string): string => {
    if (o !== undefined && typeof o[member] !== "string") {
      errors.push({ path: pointer(path, member), message: "the ID of a teller" });
    }
    return o?.[member] as string;
  };
  let says: Plain;
  if (f === "prize") {
    const where = (value as { prize: unknown }).prize;
    const other = (prizeAt as readonly unknown[]).includes(where);
    const o = object(value, path, errors, other ? ["prize", "at"] : ["prize"]);
    string(where, pointer(path, f), errors, [...prizeHere, ...prizeAt], "a term of the prize");
    says = (other ? { prize: where, at: named(o, "at") } : { prize: where }) as Plain;
  } else if (f === "is") {
    const o = object(value, path, errors, ["is", "of"]);
    const is = (value as { is: unknown }).is;
    string(is, pointer(path, f), errors, ["liar", "knight"], "liar or knight");
    says = { is, of: named(o, "of") } as Plain;
  } else if (f === "neighbours") {
    object(value, path, errors, [f]);
    const { neighbours } = value as { neighbours: unknown };
    string(neighbours, pointer(path, f), errors, neighbourTerms, "a term of the neighbours");
    says = { neighbours } as Plain;
  } else if (f === "at-least") {
    object(value, path, errors, [f]);
    const at = pointer(path, f);
    const least = (value as { readonly "at-least": unknown })[f];
    const sort = sorts.find((s) => isObject(least) && Object.hasOwn(least, s)) ?? "liars";
    const o = object(least, at, errors, [sort]);
    if (o !== undefined) integer(o[sort], pointer(at, sort), errors, 1, count);
    says = { [f]: { [sort]: o?.[sort] } } as unknown as Plain;
  } else {
    object(value, path, errors, [f]);
    const n = (value as { readonly [sort in Sort]?: unknown })[f];
    integer(n, pointer(path, f), errors, 0, count);
    says = { [f]: n } as unknown as Plain;
  }
  return errors.length > before ? undefined : says;
}

/** The two sentences of a teller, one true and one false, or none where it says nothing. */
function readHalves(
  value: unknown,
  id: string | undefined,
  path: string,
  errors: SceneError[],
): Sentence[] {
  if (value === undefined) return [];
  return (array(value, path, errors, 2, 2) ?? []).flatMap((item, i): Sentence[] => {
    const at = pointer(path, i);
    const o = object(item, at, errors, ["text", "says"]);
    if (o === undefined) return [];
    const text = readText(o.text, pointer(at, "text"), errors, maxHalf);
    // No teller is a liar or a knight whose word is half true, so its sentences are of the prize.
    if (!isObject(o.says) || !Object.hasOwn(o.says, "prize")) {
      errors.push({
        path: pointer(at, "says"),
        message: "a plain term of the prize, where each teller says one true thing and one false",
      });
      return [];
    }
    const says = readPlain(o.says, 0, pointer(at, "says"), errors);
    if (text === undefined || says === undefined) return [];
    return [{ key: `${id}:${i + 1}`, text, says }];
  });
}

/** How the tellers of a scene are read: by their look, their count, and whether each says two things. */
interface Telling {
  readonly look: string | undefined;
  readonly count: number;
  readonly half: boolean;
}

function readTeller(
  value: unknown,
  { look, count, half }: Telling,
  path: string,
  errors: SceneError[],
  read: Readers,
): Teller | undefined {
  const before = errors.length;
  const o = half
    ? object(value, path, errors, ["id", "label"], ["picture", "sentences"])
    : object(value, path, errors, ["id", "label", "text", "says"], ["picture"]);
  if (o === undefined) return undefined;
  const id = read.id(o.id, pointer(path, "id"), errors);
  const label = read.name(o.label, pointer(path, "label"), errors);
  let sentences: readonly Sentence[];
  if (half) sentences = readHalves(o.sentences, id, pointer(path, "sentences"), errors);
  else {
    const text = readText(o.text, pointer(path, "text"), errors, maxSentence);
    const says = readSays(o.says, count, pointer(path, "says"), errors);
    sentences = [{ key: id, text, says } as Sentence];
  }
  const at = pointer(path, "picture");
  if (o.picture !== undefined) {
    string(o.picture, at, errors, pictures, "a picture of the set");
    if (look !== undefined && look !== "people") {
      errors.push({ path: at, message: "a person's picture: a box, a door or a chest has none" });
    }
  }
  if (errors.length > before) return undefined;
  const teller = { id, label, sentences } as Teller;
  return o.picture === undefined ? teller : { ...teller, picture: o.picture as Picture };
}

/** Each teller a sentence names is there, and a prize is spoken of only where there is one. */
function checkSays(truth: Pick<Truth, "tellers" | "prize">, path: string, errors: SceneError[]) {
  const check = (says: Plain, at: string) => {
    const named = "at" in says ? says.at : "of" in says ? says.of : undefined;
    if (named !== undefined && !truth.tellers.some((t) => t.id === named)) {
      errors.push({ path: pointer(at, "at" in says ? "at" : "of"), message: "the ID of a teller" });
    }
    if ("prize" in says && truth.prize === null) {
      errors.push({ path: at, message: "a sentence about the prize on a scene that hides one" });
    }
  };
  truth.tellers.forEach(({ sentences }, i) => {
    const teller = pointer(pointer(path, "tellers"), i);
    sentences.forEach(({ says }, j) => {
      const of = sentences.length === 1 ? teller : pointer(pointer(teller, "sentences"), j);
      const at = pointer(of, "says");
      const joint = joints.find((form) => form in says);
      plainOf(says).forEach((part, k) => {
        check(part, joint === undefined ? at : pointer(pointer(at, joint), k));
      });
    });
  });
}

function readSets(
  value: unknown,
  tellers: readonly Teller[],
  path: string,
  errors: SceneError[],
  read: Readers,
): TellerSet[] {
  const sets: TellerSet[] = [];
  const ids = new Set(tellers.map((t) => t.id));
  if (value === undefined) return sets;
  array(value, path, errors, 1, maxTellers)?.forEach((item, i) => {
    const before = errors.length;
    const at = pointer(path, i);
    const o = object(item, at, errors, ["id", "of", "words"]);
    if (o === undefined) return;
    const id = read.id(o.id, pointer(at, "id"), errors);
    const words = read.words(o.words, pointer(at, "words"), errors);
    if (id !== undefined && ids.has(id)) {
      errors.push({ path: pointer(at, "id"), message: "an ID once among tellers and sets" });
    }
    if (id !== undefined) ids.add(id);
    const of = array(o.of, pointer(at, "of"), errors, 2, maxTellers);
    if (
      of !== undefined &&
      (new Set(of).size !== of.length || !of.every((t) => tellers.some((m) => m.id === t)))
    ) {
      errors.push({ path: pointer(at, "of"), message: "the IDs of tellers, each once" });
    }
    if (errors.length > before) return;
    const inOrder = tellers.map((t) => t.id).filter((t) => of?.includes(t));
    if (sets.some((set) => set.of.join() === inOrder.join())) {
      errors.push({ path: pointer(at, "of"), message: "tellers no other set names" });
      return;
    }
    sets.push({ id: id as string, of: inOrder, words: words as string });
  });
  return sets;
}

/**
 * The count of true sentences of its rule: from two to all but two, as one and all but one are
 * rules of their own, with a case for each teller.
 */
function readCount(value: unknown, tellers: number, path: string, errors: SceneError[]): void {
  const at = pointer(path, "count");
  if (tellers < 4) {
    errors.push({ path: at, message: "a count of true sentences only of four tellers or more" });
  } else integer(value, at, errors, 2, tellers - 2);
}

/** The tellers of a scene, their sentences and the rule, or undefined with their errors added. */
export function readTruth(
  value: unknown,
  path: string,
  errors: SceneError[],
  read: Readers,
): Truth | undefined {
  const before = errors.length;
  const o = object(
    value,
    path,
    errors,
    ["look", "tellers", "rule"],
    ["prize", "try", "sets", "marks", "counts"],
  );
  if (o === undefined) return undefined;
  const look = string(
    o.look,
    pointer(path, "look"),
    errors,
    tellerLooks,
    `one of ${tellerLooks.join(", ")}`,
  );
  const half = isObject(o.rule) && o.rule.is === HALF_TRUE;
  const most = half ? maxHalfTellers : maxTellers;
  const listed = array(o.tellers, pointer(path, "tellers"), errors, minTellers, most) ?? [];
  const tellers: Teller[] = [];
  listed.forEach((item, i) => {
    const at = pointer(pointer(path, "tellers"), i);
    const teller = readTeller(item, { look, count: listed.length, half }, at, errors, read);
    if (teller === undefined) return;
    if (tellers.some((t) => t.id === teller.id)) {
      errors.push({ path: pointer(at, "id"), message: "an ID given once" });
    }
    tellers.push(teller);
  });
  let prize: Picture | null = null;
  if (o.prize !== undefined) {
    const at = pointer(path, "prize");
    const p = object(o.prize, at, errors, ["picture"]);
    if (p !== undefined) {
      string(p.picture, pointer(at, "picture"), errors, pictures, "a picture of the set");
      prize = p.picture as Picture;
    }
  }
  const ruleAt = pointer(path, "rule");
  const counted = isObject(o.rule) && o.rule.is === TRUE_COUNT;
  const rule = object(o.rule, ruleAt, errors, ["is", "text", ...(counted ? ["count"] : [])]);
  const is = string(
    rule?.is,
    pointer(ruleAt, "is"),
    rule === undefined ? [] : errors,
    truthRules,
    `one of ${truthRules.join(", ")}`,
  ) as TruthRule | undefined;
  const text =
    rule === undefined ? undefined : readText(rule.text, pointer(ruleAt, "text"), errors, maxRule);
  if (counted && rule !== undefined) readCount(rule.count, listed.length, ruleAt, errors);
  if ((is === "all-false" || half) && o.prize === undefined) {
    errors.push({
      path: pointer(path, "prize"),
      message: `a prize to look for where ${half ? "one of each teller's two sentences" : "every sentence"} is false`,
    });
  }
  if (half && errors.length === before && tellers.every((t) => t.sentences.length === 0)) {
    errors.push({ path: pointer(path, "tellers"), message: "a teller who says two sentences" });
  }
  for (const member of ["marks", "counts"]) {
    if (o[member] !== undefined && o[member] !== true) {
      errors.push({ path: pointer(path, member), message: "true, or left out" });
    }
  }
  if (
    o.counts === true &&
    (is !== "knights-liars" || o.prize !== undefined || o.try !== undefined)
  ) {
    errors.push({
      path: pointer(path, "counts"),
      message: "counts of liars to suppose only among knights and liars, with no prize and no try",
    });
  }
  // The rest names tellers, so it is read once each of them is.
  if (errors.length > before) return undefined;
  checkSays({ tellers, prize }, path, errors);
  const sets = readSets(o.sets, tellers, pointer(path, "sets"), errors, read);
  const tries = prize === null && (is === "knights-liars" || counted);
  let tried: string | null = tries ? (tellers[0] as Teller).id : null;
  if (o.try !== undefined) {
    if (!tries) {
      errors.push({
        path: pointer(path, "try"),
        message:
          "a teller to try only where the rule leaves each sentence open, with no prize: among knights and liars, or under a count of true sentences",
      });
    } else if (!tellers.some((t) => t.id === o.try)) {
      errors.push({ path: pointer(path, "try"), message: "the ID of a teller" });
    } else {
      tried = o.try as string;
    }
  }
  if (errors.length > before) return undefined;
  return {
    look: look as TellerLook,
    tellers,
    prize,
    rule: {
      is: is as TruthRule,
      text: text as string,
      ...(counted ? { count: rule?.count as number } : {}),
    },
    tried,
    sets,
    marks: o.marks === true,
    counts: o.counts === true,
  };
}

/** What the goal of a scene of tellers asks, or null with its error added. */
export function readTruthQuestion(
  value: unknown,
  truth: Truth,
  path: string,
  errors: SceneError[],
): TruthQuestion | null {
  if (value === undefined) return null;
  const o = object(value, path, errors, [], ["where", "which", "how-many"]);
  if (o === undefined) return null;
  const [form, more] = Object.keys(o);
  if (form === undefined || more !== undefined) {
    errors.push({
      path,
      message:
        'what the goal asks of tellers: "where" the prize is, "which" are liars or knights, or "how-many"',
    });
    return null;
  }
  const at = pointer(path, form);
  if (form !== "where" && truth.rule.is === HALF_TRUE) {
    errors.push({
      path: at,
      message: "no liars or knights to ask of where each teller says one true thing and one false",
    });
    return null;
  }
  if (form === "which" || form === "how-many") {
    const sort = string(o[form], at, errors, sorts, "liars or knights");
    return sort === undefined ? null : ({ [form]: sort } as unknown as TruthQuestion);
  }
  // A member no goal of tellers has is refused above.
  if (form !== "where") return null;
  if (string(o.where, at, errors, ["prize"], '"prize"') === undefined) return null;
  if (truth.prize !== null) return { where: "prize" };
  errors.push({ path: at, message: "a scene that hides a prize to ask where it is" });
  return null;
}
