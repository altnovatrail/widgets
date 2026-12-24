// The other half of a scene of logic: tellers — boxes, doors or chests with a sign on each, or people
// who each say one sentence — and the rule of which sentences are true. The words of a sentence are
// the scene's; what it says stands beside them in the kind's closed terms, which alone decide: the
// prize here or there, a teller a liar or a knight, a count. It is read here with no solver, as
// scene.ts is; cases.ts lays the cases, and finds the answer.
import { array, integer, isObject, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { type Picture, pictures } from "../line/things.js";

/** The fewest and the most tellers. */
export const minTellers = 2;
export const maxTellers = 4;

/** The most characters of a teller's sentence, and of the rule's words, which may be two sentences. */
export const maxSentence = 80;
export const maxRule = 120;

/** What the tellers are drawn as: a figure of the kind each, or people, who may have a picture. */
export const tellerLooks = ["boxes", "doors", "chests", "people"] as const;
export type TellerLook = (typeof tellerLooks)[number];

/** The rules of which sentences are true. A liar is a teller whose sentence is false, a knight one whose is true. */
export const truthRules = ["all-false", "one-true", "one-false", "knights-liars"] as const;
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

/** What a sentence says, in the closed terms: a teller by its ID, a count of the tellers of either sort. */
export type Says =
  | { readonly prize: (typeof prizeHere)[number] }
  | { readonly prize: (typeof prizeAt)[number]; readonly at: string }
  | { readonly is: "liar" | "knight"; readonly of: string }
  | { readonly neighbours: (typeof neighbourTerms)[number] }
  | { readonly liars: number }
  | { readonly knights: number };

export interface Teller {
  readonly id: string;
  /** What the teller is labelled by, as "A" or "Kai", in the lesson's language. */
  readonly label: string;
  /** A person's picture; none is the kind's own person. */
  readonly picture?: Picture;
  /** The sentence, in the lesson's language. */
  readonly text: string;
  readonly says: Says;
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
  readonly rule: { readonly is: TruthRule; readonly text: string };
  /** With no prize among knights and liars, the teller whose two cases the table tries, or null. */
  readonly tried: string | null;
  readonly sets: readonly TellerSet[];
  /** Whether each teller has a square for the learner's tick or cross; with a table its cells take them. */
  readonly marks: boolean;
}

/** What a goal of tellers asks: which holds the prize, which are of a sort, or how many are. */
export const sorts = ["liars", "knights"] as const;
export type Sort = (typeof sorts)[number];
export type TruthQuestion =
  { readonly where: "prize" } | { readonly which: Sort } | { readonly "how-many": Sort };

/** A case of the table: the prize in a teller, or a teller's sentence true or false. */
export interface Case {
  readonly id: string;
  readonly teller: string;
  readonly is: "in" | "true" | "false";
}

const caseOf = (is: Case["is"], teller: string): Case => ({ id: `${is}-${teller}`, teller, is });

/**
 * The cases the table tries, one a row: each teller with the prize; with no prize, each teller as
 * the one whose sentence is true, or false, by the rule, or the two cases of the teller tried among
 * knights and liars.
 */
export function casesOf(truth: Truth): readonly Case[] {
  const all = (is: Case["is"]) => truth.tellers.map((t) => caseOf(is, t.id));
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
  'what the sentence says in one of the kind\'s terms: "prize", "is" a liar or a knight, "neighbours", a count of "liars" or of "knights"';

/** What a sentence says, the tellers it names not yet looked up, or undefined with its errors added. */
function readSays(
  value: unknown,
  count: number,
  path: string,
  errors: SceneError[],
): Says | undefined {
  const before = errors.length;
  const forms = ["prize", "is", "neighbours", ...sorts] as const;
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
  let says: Says;
  if (f === "prize") {
    const where = (value as { prize: unknown }).prize;
    const other = (prizeAt as readonly unknown[]).includes(where);
    const o = object(value, path, errors, other ? ["prize", "at"] : ["prize"]);
    string(where, pointer(path, f), errors, [...prizeHere, ...prizeAt], "a term of the prize");
    says = (other ? { prize: where, at: named(o, "at") } : { prize: where }) as Says;
  } else if (f === "is") {
    const o = object(value, path, errors, ["is", "of"]);
    const is = (value as { is: unknown }).is;
    string(is, pointer(path, f), errors, ["liar", "knight"], "liar or knight");
    says = { is, of: named(o, "of") } as Says;
  } else if (f === "neighbours") {
    object(value, path, errors, [f]);
    const { neighbours } = value as { neighbours: unknown };
    string(neighbours, pointer(path, f), errors, neighbourTerms, "a term of the neighbours");
    says = { neighbours } as Says;
  } else {
    object(value, path, errors, [f]);
    const n = (value as { readonly [sort in Sort]?: unknown })[f];
    integer(n, pointer(path, f), errors, 0, count);
    says = { [f]: n } as unknown as Says;
  }
  return errors.length > before ? undefined : says;
}

function readTeller(
  value: unknown,
  look: string | undefined,
  count: number,
  path: string,
  errors: SceneError[],
  read: Readers,
): Teller | undefined {
  const before = errors.length;
  const o = object(value, path, errors, ["id", "label", "text", "says"], ["picture"]);
  if (o === undefined) return undefined;
  const id = read.id(o.id, pointer(path, "id"), errors);
  const label = read.name(o.label, pointer(path, "label"), errors);
  const text = readText(o.text, pointer(path, "text"), errors, maxSentence);
  const says = readSays(o.says, count, pointer(path, "says"), errors);
  const at = pointer(path, "picture");
  if (o.picture !== undefined) {
    string(o.picture, at, errors, pictures, "a picture of the set");
    if (look !== undefined && look !== "people") {
      errors.push({ path: at, message: "a person's picture: a box, a door or a chest has none" });
    }
  }
  if (errors.length > before) return undefined;
  const teller = { id, label, text, says } as Teller;
  return o.picture === undefined ? teller : { ...teller, picture: o.picture as Picture };
}

/** Each teller a sentence names is there, and a prize is spoken of only where there is one. */
function checkSays(truth: Pick<Truth, "tellers" | "prize">, path: string, errors: SceneError[]) {
  truth.tellers.forEach(({ says }, i) => {
    const at = pointer(pointer(pointer(path, "tellers"), i), "says");
    const named = "at" in says ? says.at : "of" in says ? says.of : undefined;
    if (named !== undefined && !truth.tellers.some((t) => t.id === named)) {
      errors.push({ path: pointer(at, "at" in says ? "at" : "of"), message: "the ID of a teller" });
    }
    if ("prize" in says && truth.prize === null) {
      errors.push({ path: at, message: "a sentence about the prize on a scene that hides one" });
    }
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
    ["prize", "try", "sets", "marks"],
  );
  if (o === undefined) return undefined;
  const look = string(
    o.look,
    pointer(path, "look"),
    errors,
    tellerLooks,
    `one of ${tellerLooks.join(", ")}`,
  );
  const listed = array(o.tellers, pointer(path, "tellers"), errors, minTellers, maxTellers) ?? [];
  const tellers: Teller[] = [];
  listed.forEach((item, i) => {
    const at = pointer(pointer(path, "tellers"), i);
    const teller = readTeller(item, look, listed.length, at, errors, read);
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
  const rule = object(o.rule, ruleAt, errors, ["is", "text"]);
  const is = string(
    rule?.is,
    pointer(ruleAt, "is"),
    rule === undefined ? [] : errors,
    truthRules,
    `one of ${truthRules.join(", ")}`,
  ) as TruthRule | undefined;
  const text =
    rule === undefined ? undefined : readText(rule.text, pointer(ruleAt, "text"), errors, maxRule);
  if (is === "all-false" && o.prize === undefined) {
    errors.push({
      path: pointer(path, "prize"),
      message: "a prize to look for where every sentence is false",
    });
  }
  if (o.marks !== undefined && o.marks !== true) {
    errors.push({ path: pointer(path, "marks"), message: "true, or left out" });
  }
  // The rest names tellers, so it is read once each of them is.
  if (errors.length > before) return undefined;
  checkSays({ tellers, prize }, path, errors);
  const sets = readSets(o.sets, tellers, pointer(path, "sets"), errors, read);
  const tries = prize === null && is === "knights-liars";
  let tried: string | null = tries ? (tellers[0] as Teller).id : null;
  if (o.try !== undefined) {
    if (!tries) {
      errors.push({
        path: pointer(path, "try"),
        message: "a teller to try only among knights and liars with no prize",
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
    rule: { is: is as TruthRule, text: text as string },
    tried,
    sets,
    marks: o.marks === true,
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
