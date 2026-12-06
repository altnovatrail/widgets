// A scene of the kind cards, read from its JSON by hand as cards.schema.json has it: the signs the
// scene names with their values, the cards in groups, each giving a value to every sign, the
// options to choose among, how a tap chooses, the table of signs and at most one goal; a card may
// be a thing of the shared set of pictures, a group may stand in a holder, an option may name what
// it answers or lay a count, and a goal may count the cards. The reading refuses what the schema
// cannot say — an ID given twice, a sign or a value the scene does not name, a card that leaves a
// sign out — and never takes what the schema refuses.
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";

/** The ID of a card, a group or an option: a part's ID, as the widget gives it, by itself. */
export const partId = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,23}$/;
/** The ID of a sign, a value, a column or a picture: kebab-case, with no colon. */
export const nameId = /^[a-z0-9][a-z0-9-]{0,23}$/;

export const maxSigns = 10;
export const maxValues = 12;
export const maxGroups = 6;
export const maxCards = 20;
export const maxOptions = 8;
export const maxColumns = 8;
export const maxLabel = 80;
export const maxText = 300;
/** The most conditions an all or an any joins, and the deepest they nest, a literal at depth 1. */
export const maxJoined = 8;
export const maxDepth = 4;
/** The most a goal of parts counts for one value, as the legs of a pig. */
export const maxEach = 10;
/** The greatest number an option names or a goal of a group holds. */
export const maxNumber = 9_999;

/** What a group of things stands in, drawn behind them; none where the group names none. */
export const holders = ["basket", "box", "bush", "jar", "plate", "pond", "tree"] as const;
export type Holder = (typeof holders)[number];

export interface Value {
  readonly id: string;
  readonly label: string;
}

export interface Sign {
  readonly id: string;
  readonly label: string;
  readonly values: readonly Value[];
}

export interface Card {
  readonly id: string;
  /** A card of a task: the text of its statement, drawn in place of a picture; null for a creature. */
  readonly text: string | null;
  /** A thing: the name of its picture in the shared set, drawn small with no ID; null for none. */
  readonly picture: string | null;
  /** The value the card gives each sign of the scene, by the sign's ID. */
  readonly signs: ReadonlyMap<string, string>;
}

export interface Group {
  readonly id: string;
  readonly label: string | null;
  readonly holder: Holder | null;
  readonly cards: readonly Card[];
}

/** A sign that has a value, or that has any other. */
export type Literal =
  | { readonly sign: string; readonly is: string }
  | { readonly sign: string; readonly not: string };

export type Condition =
  | Literal
  | { readonly all: readonly Condition[] }
  | { readonly any: readonly Condition[] };

/** What an option names as an answer: a whole number, a set of groups, or a set of a sign's values. */
export type Names =
  | { readonly number: number }
  | { readonly groups: readonly string[] }
  | { readonly sign: string; readonly values: readonly string[] };

/**
 * A count a tap lays on the cards of every group: running numbers on each card that meets a
 * condition, every card where it names none; or on the first card of each value of a sign among
 * them, the others of that value faded.
 */
export type Count =
  | { readonly by: "things"; readonly of: Condition | null }
  | { readonly by: "kinds"; readonly sign: string; readonly of: Condition | null };

export interface Option {
  readonly id: string;
  readonly label: string;
  readonly names: Names | null;
  /** The count a tap on the option lays; null where a tap chooses it, if any does. */
  readonly count: Count | null;
}

export interface Column {
  readonly id: string;
  readonly label: string;
  readonly literal: Literal;
}

export interface Table {
  /** The groups whose cards are the table's rows, in the order the scene names them. */
  readonly rows: readonly string[];
  readonly columns: readonly Column[];
}

export interface Choose {
  readonly many: boolean;
  /** The groups whose cards a tap chooses, as the scene names them. */
  readonly from: readonly string[];
  /** Whether the panel writes on each card chosen its number in the scene's order. */
  readonly number: boolean;
  /** Whether a tap chooses the options that lay no count as well. */
  readonly options: boolean;
}

/**
 * A goal that counts the cards of its range: how many meet a condition; how many values of a sign
 * they give; the sum of a number for each value of a sign, as the legs of hens and pigs; the value
 * of a sign the most or the fewest of them give; or the group with the most, the fewest or exactly
 * so many cards that meet a condition.
 */
export type Counts =
  | { readonly form: "count"; readonly of: Condition }
  | { readonly form: "kinds"; readonly sign: string; readonly of: Condition | null }
  | { readonly form: "parts"; readonly sign: string; readonly each: ReadonlyMap<string, number> }
  | { readonly form: "most" | "fewest"; readonly sign: string; readonly of: Condition | null }
  | { readonly form: "group-most" | "group-fewest"; readonly of: Condition }
  | { readonly form: "group-holds"; readonly of: Condition; readonly number: number };

/** The members that name a goal's form, as the scene's JSON gives them, those of counts last. */
export const countForms = [
  "count",
  "kinds",
  "parts",
  "most",
  "fewest",
  "group-most",
  "group-fewest",
  "group-holds",
] as const;
const goalForms = ["signs", "like", "differs", ...countForms] as const;

/**
 * What a state is to hold: the cards of the groups it ranges over that meet a condition of signs;
 * that have every value the cards of a group share; or that differ from every other card of the
 * range by at least one of the signs named; or a count of those cards.
 */
export type Goal =
  | { readonly signs: Condition; readonly among: readonly string[] }
  | { readonly like: string; readonly among: readonly string[] }
  | { readonly differs: readonly string[]; readonly among: readonly string[] }
  | { readonly counts: Counts; readonly among: readonly string[] };

export interface Scene {
  readonly signs: readonly Sign[];
  readonly groups: readonly Group[];
  readonly options: readonly Option[];
  readonly choose: Choose | null;
  readonly table: Table | null;
  readonly goal: Goal | null;
}

// A text's length is in characters, as the schema's maxLength counts them, not UTF-16 code units.
const label = (value: unknown, path: string, errors: SceneError[], max = maxLabel) => {
  const length = typeof value === "string" ? [...value].length : 0;
  if (typeof value !== "string" || length < 1 || length > max) {
    errors.push({ path, message: `a text of 1 to ${max} characters` });
    return undefined;
  }
  return value;
};

/** An ID not given before in its set; one given twice is named and not taken again. */
function fresh(
  value: unknown,
  path: string,
  errors: SceneError[],
  pattern: RegExp,
  what: string,
  taken: Set<string>,
): string | undefined {
  const id = string(value, path, errors, pattern, what);
  if (id === undefined) return undefined;
  if (taken.has(id)) {
    errors.push({ path, message: "this ID is given twice" });
    return undefined;
  }
  taken.add(id);
  return id;
}

/** A list of IDs, each once and each one of those known, at least min of them. */
function ids(
  value: unknown,
  path: string,
  errors: SceneError[],
  known: ReadonlySet<string>,
  what: string,
  max: number,
  min = 1,
): string[] | undefined {
  const items = array(value, path, errors, min, max);
  if (items === undefined) return undefined;
  const read: string[] = [];
  let ok = true;
  items.forEach((item, i) => {
    const at = pointer(path, i);
    if (typeof item !== "string" || !known.has(item)) {
      errors.push({ path: at, message: what });
      ok = false;
    } else if (read.includes(item)) {
      errors.push({ path: at, message: "this ID is given twice" });
      ok = false;
    } else {
      read.push(item);
    }
  });
  return ok ? read : undefined;
}

function readSigns(value: unknown, errors: SceneError[]): Sign[] | undefined {
  const items = array(value, "/signs", errors, 1, maxSigns);
  if (items === undefined) return undefined;
  const taken = new Set<string>();
  const signs: Sign[] = [];
  items.forEach((item, i) => {
    const at = pointer("/signs", i);
    const o = object(item, at, errors, ["id", "label", "values"]);
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, nameId, "a sign's ID", taken);
    const named = label(o.label, pointer(at, "label"), errors);
    const listed = array(o.values, pointer(at, "values"), errors, 1, maxValues);
    const valueIds = new Set<string>();
    const values: Value[] = [];
    listed?.forEach((v, j) => {
      const vat = pointer(pointer(at, "values"), j);
      const vo = object(v, vat, errors, ["id", "label"]);
      if (vo === undefined) return;
      const vid = fresh(vo.id, pointer(vat, "id"), errors, nameId, "a value's ID", valueIds);
      const vlabel = label(vo.label, pointer(vat, "label"), errors);
      if (vid !== undefined && vlabel !== undefined) values.push({ id: vid, label: vlabel });
    });
    if (id !== undefined && named !== undefined && listed !== undefined) {
      signs.push({ id, label: named, values });
    }
  });
  return signs;
}

/** The value a sign has, or that a literal names, read against the scene's signs. */
function signValue(
  value: unknown,
  sign: Sign | undefined,
  path: string,
  errors: SceneError[],
): string | undefined {
  if (sign === undefined) return undefined;
  const id = typeof value === "string" ? value : undefined;
  if (id === undefined || !sign.values.some((v) => v.id === id)) {
    errors.push({ path, message: `a value of the sign "${sign.id}"` });
    return undefined;
  }
  return id;
}

/** A sign of the scene, by its ID. */
function signNamed(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Sign | undefined {
  const sign = signs.find((s) => s.id === value);
  if (sign === undefined) errors.push({ path, message: "a sign of the scene" });
  return sign;
}

function readCard(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
  taken: Set<string>,
): Card | undefined {
  const o = object(value, path, errors, ["id", "signs"], ["text", "picture"]);
  if (o === undefined) return undefined;
  const id = fresh(o.id, pointer(path, "id"), errors, partId, "a card's ID", taken);
  const text = o.text === undefined ? null : label(o.text, pointer(path, "text"), errors, maxText);
  const picture =
    o.picture === undefined
      ? null
      : string(o.picture, pointer(path, "picture"), errors, nameId, "a picture's name");
  if (o.text !== undefined && o.picture !== undefined) {
    errors.push({ path, message: 'one of the members "text" and "picture"' });
  }
  const at = pointer(path, "signs");
  const given = map(o.signs, at, errors);
  const values = new Map<string, string>();
  if (given !== undefined && signs !== undefined) {
    for (const name of Object.keys(given)) {
      if (!signs.some((sign) => sign.id === name)) {
        errors.push({ path: pointer(at, name), message: "no sign of the scene has this ID" });
      }
    }
    for (const sign of signs) {
      if (!Object.hasOwn(given, sign.id)) {
        errors.push({ path: at, message: `the sign "${sign.id}" is missing` });
        continue;
      }
      const v = signValue(given[sign.id], sign, pointer(at, sign.id), errors);
      if (v !== undefined) values.set(sign.id, v);
    }
  }
  if (id === undefined || text === undefined || picture === undefined || given === undefined) {
    return undefined;
  }
  return { id, text, picture, signs: values };
}

function readGroups(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[] | undefined,
  taken: Set<string>,
): Group[] | undefined {
  const items = array(value, "/groups", errors, 1, maxGroups);
  if (items === undefined) return undefined;
  const groups: Group[] = [];
  items.forEach((item, i) => {
    const at = pointer("/groups", i);
    const o = object(item, at, errors, ["id", "cards"], ["label", "holder"]);
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, partId, "a group's ID", taken);
    const named = o.label === undefined ? null : label(o.label, pointer(at, "label"), errors);
    const holder =
      o.holder === undefined
        ? null
        : (string(o.holder, pointer(at, "holder"), errors, holders, "a holder of the kind") as
            | Holder
            | undefined);
    const listed = array(o.cards, pointer(at, "cards"), errors, 1, maxCards);
    const cards = (listed ?? []).map((card, j) =>
      readCard(card, pointer(pointer(at, "cards"), j), errors, signs, taken),
    );
    if (id !== undefined && named !== undefined && holder !== undefined && listed !== undefined) {
      groups.push({ id, label: named, holder, cards: cards.filter((card) => card !== undefined) });
    }
  });
  return groups;
}

/** A count an option lays: by things or by the kinds of a sign, of the cards a condition takes. */
function readCount(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Count | undefined {
  const o = object(value, path, errors, ["by"], ["sign", "of"]);
  if (o === undefined) return undefined;
  const by = string(o.by, pointer(path, "by"), errors, ["things", "kinds"], '"things" or "kinds"');
  const of = o.of === undefined ? null : readCondition(o.of, pointer(path, "of"), errors, signs, 1);
  if (by === "things") {
    if (o.sign !== undefined) {
      errors.push({
        path: pointer(path, "sign"),
        message: "no member of this name is allowed here",
      });
      return undefined;
    }
    return of === undefined ? undefined : { by, of };
  }
  if (by === undefined) return undefined;
  if (o.sign === undefined) {
    errors.push({ path, message: 'the member "sign" is missing' });
    return undefined;
  }
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  return sign === undefined || of === undefined ? undefined : { by: "kinds", sign: sign.id, of };
}

/** What an option names as an answer, by its member number, groups or sign and values; at most one. */
function readNames(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: ReadonlySet<string>,
): Names | null | undefined {
  const forms = ["number", "groups", "values"].filter((m) => Object.hasOwn(o, m));
  if (forms.length > 1 || (Object.hasOwn(o, "count") && forms.length > 0)) {
    errors.push({
      path,
      message: 'at most one of the members "number", "groups", "values" and "count"',
    });
    return undefined;
  }
  if (Object.hasOwn(o, "sign") !== Object.hasOwn(o, "values")) {
    errors.push({ path, message: 'the members "sign" and "values" together' });
    return undefined;
  }
  if (forms.length === 0) return null;
  if (forms[0] === "number") {
    const number = integer(o.number, pointer(path, "number"), errors, 0, maxNumber);
    return number === undefined ? undefined : { number };
  }
  if (forms[0] === "groups") {
    const named = ids(
      o.groups,
      pointer(path, "groups"),
      errors,
      groups,
      "a group of the scene",
      maxGroups,
      0,
    );
    return named === undefined ? undefined : { groups: named };
  }
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  if (sign === undefined) return undefined;
  const values = ids(
    o.values,
    pointer(path, "values"),
    errors,
    new Set(sign.values.map((v) => v.id)),
    `a value of the sign "${sign.id}"`,
    maxValues,
  );
  return values === undefined ? undefined : { sign: sign.id, values };
}

function readOptions(
  value: unknown,
  errors: SceneError[],
  taken: Set<string>,
  // The signs and the groups an option may name, none where they did not read whole: an option is
  // then read for its ID and words alone, so a broken sign names no error of the options.
  signs: readonly Sign[] | undefined,
  groups: ReadonlySet<string> | undefined,
): Option[] {
  if (value === undefined) return [];
  const items = array(value, "/options", errors, 1, maxOptions);
  const options: Option[] = [];
  items?.forEach((item, i) => {
    const at = pointer("/options", i);
    const o = object(
      item,
      at,
      errors,
      ["id", "label"],
      ["number", "groups", "sign", "values", "count"],
    );
    if (o === undefined) return;
    const id = fresh(o.id, pointer(at, "id"), errors, partId, "an option's ID", taken);
    const named = label(o.label, pointer(at, "label"), errors);
    if (signs === undefined || groups === undefined) return;
    const names = readNames(o, at, errors, signs, groups);
    const count =
      o.count === undefined ? null : readCount(o.count, pointer(at, "count"), errors, signs);
    if (id !== undefined && named !== undefined && names !== undefined && count !== undefined) {
      options.push({ id, label: named, names, count });
    }
  });
  return options;
}

/** A sign and one of its values, as a literal and a column give them. */
function readLiteral(
  o: Readonly<Record<string, unknown>>,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
): Literal | undefined {
  const sign = signNamed(o.sign, pointer(path, "sign"), errors, signs);
  const has = Object.hasOwn(o, "is");
  if (has === Object.hasOwn(o, "not")) {
    errors.push({ path, message: 'one of the members "is" and "not"' });
    return undefined;
  }
  const member = has ? "is" : "not";
  const v = signValue(o[member], sign, pointer(path, member), errors);
  if (sign === undefined || v === undefined) return undefined;
  return has ? { sign: sign.id, is: v } : { sign: sign.id, not: v };
}

function readCondition(
  value: unknown,
  path: string,
  errors: SceneError[],
  signs: readonly Sign[],
  depth: number,
): Condition | undefined {
  if (!isObject(value)) {
    errors.push({ path, message: "an object" });
    return undefined;
  }
  const join = Object.hasOwn(value, "all") ? "all" : Object.hasOwn(value, "any") ? "any" : null;
  if (join === null) {
    const o = object(value, path, errors, ["sign"], ["is", "not"]);
    return o === undefined ? undefined : readLiteral(o, path, errors, signs);
  }
  const o = object(value, path, errors, [join]);
  if (o === undefined) return undefined;
  if (depth >= maxDepth) {
    errors.push({ path, message: `conditions nested at most ${maxDepth} deep` });
    return undefined;
  }
  const at = pointer(path, join);
  const items = array(o[join], at, errors, 1, maxJoined);
  if (items === undefined) return undefined;
  const read = items.map((item, i) =>
    readCondition(item, pointer(at, i), errors, signs, depth + 1),
  );
  if (read.some((c) => c === undefined)) return undefined;
  const conditions = read as Condition[];
  return join === "all" ? { all: conditions } : { any: conditions };
}

function readChoose(
  value: unknown,
  errors: SceneError[],
  groups: ReadonlySet<string>,
): Choose | null | undefined {
  if (value === undefined) return null;
  const o = object(value, "/choose", errors, [], ["many", "from", "number", "options"]);
  if (o === undefined) return undefined;
  let ok = true;
  for (const member of ["many", "number", "options"]) {
    if (o[member] !== undefined && typeof o[member] !== "boolean") {
      errors.push({ path: pointer("/choose", member), message: "true or false" });
      ok = false;
    }
  }
  const from =
    o.from === undefined
      ? [...groups]
      : ids(o.from, "/choose/from", errors, groups, "a group of the scene", maxGroups, 0);
  if (from === undefined || !ok) return undefined;
  return {
    many: o.many === true,
    from,
    number: o.number === true,
    options: o.options !== false,
  };
}

function readTable(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: ReadonlySet<string>,
): Table | null | undefined {
  if (value === undefined) return null;
  const o = object(value, "/table", errors, ["columns"], ["rows"]);
  if (o === undefined) return undefined;
  const rows =
    o.rows === undefined
      ? [...groups]
      : ids(o.rows, "/table/rows", errors, groups, "a group of the scene", maxGroups);
  const items = array(o.columns, "/table/columns", errors, 1, maxColumns);
  const taken = new Set<string>();
  const columns: Column[] = [];
  items?.forEach((item, i) => {
    const at = pointer("/table/columns", i);
    const c = object(item, at, errors, ["id", "label", "sign"], ["is", "not"]);
    if (c === undefined) return;
    const id = fresh(c.id, pointer(at, "id"), errors, nameId, "a column's ID", taken);
    const named = label(c.label, pointer(at, "label"), errors);
    const literal = readLiteral(c, at, errors, signs);
    if (id !== undefined && named !== undefined && literal !== undefined) {
      columns.push({ id, label: named, literal });
    }
  });
  if (rows === undefined || items === undefined || columns.length !== items.length) {
    return undefined;
  }
  return { rows, columns };
}

/** The members of a goal of counts beside its form and among, by its form. */
const countMembers: Readonly<Record<(typeof countForms)[number], readonly string[]>> = {
  count: [],
  kinds: ["of"],
  parts: ["each"],
  most: ["of"],
  fewest: ["of"],
  "group-most": [],
  "group-fewest": [],
  "group-holds": ["number"],
};

function readCounts(
  o: Readonly<Record<string, unknown>>,
  form: (typeof countForms)[number],
  errors: SceneError[],
  signs: readonly Sign[],
): Counts | undefined {
  const at = pointer("/goal", form);
  if (form === "kinds" || form === "most" || form === "fewest" || form === "parts") {
    const sign = signNamed(o[form], at, errors, signs);
    if (form === "parts") {
      const given = map(o.each, "/goal/each", errors);
      if (given === undefined) return undefined;
      const each = new Map<string, number>();
      const names = Object.keys(given);
      if (names.length === 0) errors.push({ path: "/goal/each", message: "a value at least" });
      for (const name of names) {
        const v = signValue(name, sign, pointer("/goal/each", name), errors);
        const n = integer(given[name], pointer("/goal/each", name), errors, 1, maxEach);
        if (v !== undefined && n !== undefined) each.set(v, n);
      }
      return sign !== undefined && each.size === names.length && names.length > 0
        ? { form, sign: sign.id, each }
        : undefined;
    }
    const of = o.of === undefined ? null : readCondition(o.of, "/goal/of", errors, signs, 1);
    return sign === undefined || of === undefined ? undefined : { form, sign: sign.id, of };
  }
  const of = readCondition(o[form], at, errors, signs, 1);
  if (form === "group-holds") {
    const number = integer(o.number, "/goal/number", errors, 0, maxNumber);
    return of === undefined || number === undefined ? undefined : { form, of, number };
  }
  return of === undefined ? undefined : { form, of };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  signs: readonly Sign[],
  groups: readonly Group[],
): Goal | null | undefined {
  if (value === undefined) return null;
  if (!isObject(value)) {
    errors.push({ path: "/goal", message: "an object" });
    return undefined;
  }
  const forms = goalForms.filter((form) => Object.hasOwn(value, form));
  if (forms.length !== 1) {
    errors.push({
      path: "/goal",
      message: `one of the members ${goalForms
        .slice(0, -1)
        .map((form) => `"${form}"`)
        .join(", ")} and "${goalForms.at(-1)}"`,
    });
    return undefined;
  }
  const form = forms[0] as (typeof goalForms)[number];
  const extra = form in countMembers ? countMembers[form as (typeof countForms)[number]] : [];
  const o = object(
    value,
    "/goal",
    errors,
    [form, ...extra.filter((m) => m !== "of")],
    ["among", ...extra.filter((m) => m === "of")],
  );
  if (o === undefined) return undefined;
  const known = new Set(groups.map((group) => group.id));
  const at = pointer("/goal", form);

  if (form === "signs") {
    const condition = readCondition(o.signs, at, errors, signs, 1);
    const among = readAmong(o.among, errors, known, undefined);
    return condition === undefined || among === undefined ? undefined : { signs: condition, among };
  }
  if (form === "like") {
    const group = groups.find((g) => g.id === o.like);
    if (group === undefined) {
      errors.push({ path: at, message: "a group of the scene" });
      return undefined;
    }
    if (shared(group, signs).length === 0) {
      errors.push({ path: at, message: "a group whose cards share a value of some sign" });
      return undefined;
    }
    const among = readAmong(o.among, errors, known, group.id);
    return among === undefined ? undefined : { like: group.id, among };
  }
  if (form === "differs") {
    const named = ids(
      o.differs,
      at,
      errors,
      new Set(signs.map((sign) => sign.id)),
      "a sign of the scene",
      maxSigns,
    );
    const among = readAmong(o.among, errors, known, undefined);
    return named === undefined || among === undefined ? undefined : { differs: named, among };
  }
  const counts = readCounts(o, form, errors, signs);
  const among = readAmong(o.among, errors, known, undefined);
  return counts === undefined || among === undefined ? undefined : { counts, among };
}

/** The groups a goal ranges over: those named, or every group but the one it learns from. */
function readAmong(
  value: unknown,
  errors: SceneError[],
  known: ReadonlySet<string>,
  learnsFrom: string | undefined,
): string[] | undefined {
  if (value === undefined) {
    const others = [...known].filter((id) => id !== learnsFrom);
    if (others.length === 0) {
      errors.push({ path: "/goal", message: "another group for the goal to range over" });
      return undefined;
    }
    return others;
  }
  return ids(value, "/goal/among", errors, known, "a group of the scene", maxGroups);
}

/**
 * The values every card of a group gives, as literals in the order of the scene's signs: the rule
 * the group teaches.
 */
export function shared(group: Group, signs: readonly Sign[]): Literal[] {
  const rule: Literal[] = [];
  for (const sign of signs) {
    const first = group.cards[0]?.signs.get(sign.id);
    if (first !== undefined && group.cards.every((card) => card.signs.get(sign.id) === first)) {
      rule.push({ sign: sign.id, is: first });
    }
  }
  return rule;
}

/**
 * A scene read by the kind's schema, or every error it names: the taps, the table and the goal are
 * read once the signs, the groups and the options are, against what they name. A scene whose options lay a count numbers its cards by that count alone, so its taps
 * write no numbers.
 */
export function readScene(input: unknown): Read<Scene> {
  const errors: SceneError[] = [];
  const o = object(input, "", errors, ["signs", "groups"], ["options", "choose", "table", "goal"]);
  if (o === undefined) return { ok: false, errors };
  const signs = readSigns(o.signs, errors);
  const taken = new Set<string>();
  const groups = readGroups(o.groups, errors, signs, taken);
  const known = new Set((groups ?? []).map((group) => group.id));
  const whole = signs !== undefined && groups !== undefined && errors.length === 0;
  const options = readOptions(
    o.options,
    errors,
    taken,
    whole ? signs : undefined,
    whole ? known : undefined,
  );
  if (signs === undefined || groups === undefined || errors.length > 0) {
    return { ok: false, errors };
  }
  const choose = readChoose(o.choose, errors, known);
  const table = readTable(o.table, errors, signs, known);
  const goal = readGoal(o.goal, errors, signs, groups);
  if (errors.length > 0 || choose === undefined || table === undefined || goal === undefined) {
    return { ok: false, errors };
  }
  if (choose?.number === true && options.some((option) => option.count !== null)) {
    errors.push({
      path: "/choose/number",
      message: "numbers by a tap where no option lays a count",
    });
    return { ok: false, errors };
  }
  return { ok: true, scene: { signs, groups, options, choose, table, goal } };
}
