// The scene of bars in its mode of strips, read by hand from JSON as the kind's schema has it: one
// to four strips drawn to one scale, each an amount. A strip is made of equal units, the same unit
// in every strip, with a part of a number of its own beside them or alone, or with a part whose
// number no one tells, the same in every strip that has it; or is a whole cut into
// equal parts, some taken away, and what is left cut again; or is cut into pieces of a size, with
// what is left over. A brace stands over a strip, a run of its units, the part that is the same,
// what one strip has more than another, what is left of a whole, what a cut takes of it or one part
// of a cut, or by all the strips, with its number, a "?", one at most, or the share a cut makes, 3/8. The operations: cut, the strips cut by the learner; take, the parts
// crossed out; write, a number written in every unit; suppose, a number of the unit or of the "?"
// tried. The goals: value, the number of the "?"; pieces, how many pieces a strip is cut into. The
// reading holds the scene to its form; what its numbers come to is amounts.ts's.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import { maxIdLength } from "../line/things.js";
import { groupPattern, type Option, readLabel, readOptions } from "./scene.js";

/** The most strips a scene lays, and the most parts one shows, so that a phone tells them apart. */
export const maxStrips = 4;
export const maxPieces = 12;
/** The most parts of a strip beside a brace by all the strips, which takes of their width. */
export const maxPiecesBeside = 9;
/**
 * The same of parts whose number has four figures, from `fourFigures`: a thinner part would write
 * it too small for a phone to read.
 */
export const maxWidePieces = 9;
export const maxWidePiecesBeside = 7;
export const fourFigures = 1000;

/** The greatest number a scene of strips tells, asks, writes or supposes. */
export const maxNumber = 10_000;

/** The most cuts of a whole, one after another, and the fewest and most parts one makes. */
export const maxCuts = 3;
export const minCutParts = 2;
export const maxCutParts = 10;
/** The most the parts of a whole's cuts multiply to: the thinnest part is a 24th of the longest strip. */
export const maxThin = 24;

/** The most braces, and the most numbers laid to write in the units. */
export const maxBraces = 6;
export const maxNumbers = 8;

/** The words the parts of a scene of strips begin with, which no strip's ID is. */
export const reservedStrips = ["option", "number", "brace", "cut", "undo"] as const;

/** A cut of a whole, or of what is left of it: into how many equal parts, and how many are taken. */
export interface Cut {
  readonly parts: number;
  readonly taken: number;
}

/** The colours units may be drawn in, where a statement names the things by theirs. */
export const stripColors = ["red", "blue", "green", "yellow"] as const;

export type StripColor = (typeof stripColors)[number];

/**
 * A strip: units equal to every other strip's and a part of its own number beside them, either 0
 * where there is none; or a whole cut into parts; or one cut into pieces of a size.
 */
export type Strip = {
  readonly id: string;
  readonly label: string | null;
} & (
  | {
      readonly form: "units";
      readonly units: number;
      readonly more: number;
      /** Whether the part whose number no one tells, the same in every strip, stands beside them. */
      readonly same: boolean;
      /** The colour of its units; null where the scene names none. */
      readonly color: StripColor | null;
    }
  | { readonly form: "into"; readonly cuts: readonly Cut[] }
  | { readonly form: "by"; readonly size: number }
);

/** What a brace stands over. A run of units goes from one to another, both counted from 1. */
export type Over =
  | { readonly of: "strip"; readonly strip: string }
  | { readonly of: "units"; readonly strip: string; readonly from: number; readonly to: number }
  | { readonly of: "difference"; readonly more: string; readonly than: string }
  | { readonly of: "all" }
  | { readonly of: "left"; readonly strip: string; readonly after: number }
  | { readonly of: "taken"; readonly strip: string; readonly cut: number }
  | { readonly of: "one"; readonly strip: string; readonly cut: number }
  | { readonly of: "same"; readonly strip: string };

/** What a brace says in place of a number: the share of what was cut that it stands over. */
export const SHARE = "share";

/** What the member more says of a part whose number no one tells, the same in every strip. */
export const SAME = "same";

/** A brace, with its number, or null for its "?", or the share it stands over. */
export interface Brace {
  readonly over: Over;
  readonly number: number | null | typeof SHARE;
}

/** What a scene of strips asks: the number of its "?", or into how many pieces a strip is cut. */
export type StripsGoal =
  | { readonly asks: "value" }
  | { readonly asks: "pieces"; readonly strip: string; readonly rest: boolean };

/** A scene of strips as its JSON gives it, its numbers not yet worked out. */
export interface StripsRead {
  readonly strips: readonly Strip[];
  /** The number told of a unit, written in every one from the start; null where it is not told. */
  readonly unit: number | null;
  readonly braces: readonly Brace[];
  readonly options: readonly Option[] | null;
  readonly cut: boolean;
  readonly take: boolean;
  /** The numbers laid to write in the units; null on a scene that writes none. */
  readonly numbers: readonly number[] | null;
  readonly suppose: boolean;
  readonly goal: StripsGoal | null;
}

/** The brace of the "?", by its place among the scene's; -1 where none asks. */
export const askedAt = (scene: Pick<StripsRead, "braces">): number =>
  scene.braces.findIndex((brace) => brace.number === null);

/** The forms of a brace, each by the members that say what it stands over. */
const braceForms = [
  { by: "over", also: ["from", "to"] },
  { by: "more", also: ["than"] },
  { by: "all", also: [] },
  { by: "left", also: ["after"] },
  { by: "taken", also: ["cut"] },
  { by: "one", also: ["cut"] },
  { by: "same", also: [] },
] as const;

/** The share a brace over what a cut takes, or over one part of it, says: so many parts of so many. */
export function shareOf(
  strips: readonly Strip[],
  over: Over,
): { readonly num: number; readonly den: number } | null {
  if (over.of !== "taken" && over.of !== "one") return null;
  const strip = strips.find((one) => one.id === over.strip);
  const cut = strip?.form === "into" ? strip.cuts[over.cut - 1] : undefined;
  if (cut === undefined) return null;
  return { num: over.of === "taken" ? cut.taken : 1, den: cut.parts };
}

function readCuts(value: unknown, path: string, errors: SceneError[]): Cut[] | undefined {
  const items = array(value, path, errors, 1, maxCuts);
  if (items === undefined) return undefined;
  const before = errors.length;
  const cuts: Cut[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const members = object(item, at, errors, ["parts"], ["taken"]);
    if (members === undefined) continue;
    const parts = integer(members.parts, pointer(at, "parts"), errors, minCutParts, maxCutParts);
    const most = (parts ?? maxCutParts) - 1;
    const taken =
      members.taken === undefined
        ? 1
        : integer(members.taken, pointer(at, "taken"), errors, 1, most);
    if (parts !== undefined && taken !== undefined) cuts.push({ parts, taken });
  }
  if (cuts.reduce((n, cut) => n * cut.parts, 1) > maxThin) {
    errors.push({ path, message: `cuts whose parts multiply to ${maxThin} at most` });
  }
  return errors.length > before ? undefined : cuts;
}

function readStrip(value: unknown, path: string, errors: SceneError[]): Strip | undefined {
  const forms = ["units", "more", "into", "by"];
  const members = object(value, path, errors, ["id"], ["label", "color", ...forms]);
  if (members === undefined) return undefined;
  const before = errors.length;
  const { id } = members;
  if (
    typeof id !== "string" ||
    id.length > maxIdLength ||
    !groupPattern.test(id) ||
    (reservedStrips as readonly string[]).includes(id)
  ) {
    errors.push({
      path: pointer(path, "id"),
      message: `a strip's ID: 1 to ${maxIdLength} small letters and digits from a letter, and no word of a part`,
    });
  }
  const label =
    members.label === undefined ? null : readLabel(members.label, pointer(path, "label"), errors);
  const [whole, sized] = [members.into !== undefined, members.by !== undefined];
  const units = members.units !== undefined || members.more !== undefined;
  if (Number(whole) + Number(sized) + Number(units) !== 1) {
    errors.push({ path, message: "units or a part more, into or by, one of the three" });
    return undefined;
  }
  const head = { id: id as string, label: label ?? null };
  const color = stripColors.find((one) => one === members.color) ?? null;
  if (members.color !== undefined && members.units === undefined) {
    errors.push({ path: pointer(path, "color"), message: "a colour of units alone" });
  } else if (members.color !== undefined && color === null) {
    errors.push({ path: pointer(path, "color"), message: `one of ${stripColors.join(", ")}` });
  }
  if (whole) {
    const cuts = readCuts(members.into, pointer(path, "into"), errors);
    return cuts === undefined || errors.length > before
      ? undefined
      : { ...head, form: "into", cuts };
  }
  if (sized) {
    const size = integer(members.by, pointer(path, "by"), errors, 1, maxNumber);
    return size === undefined || errors.length > before ? undefined : { ...head, form: "by", size };
  }
  const count =
    members.units === undefined
      ? 0
      : integer(members.units, pointer(path, "units"), errors, 1, maxPieces);
  const same = members.more === SAME;
  const more =
    members.more === undefined || same
      ? 0
      : integer(members.more, pointer(path, "more"), errors, 1, maxNumber);
  if (count === undefined || more === undefined || errors.length > before) return undefined;
  return { ...head, form: "units", units: count, more, same, color };
}

function readStrips(value: unknown, errors: SceneError[]): Strip[] | undefined {
  const path = "/strips/bars";
  const items = array(value, path, errors, 1, maxStrips);
  if (items === undefined) return undefined;
  const before = errors.length;
  const strips: Strip[] = [];
  for (const [i, item] of items.entries()) {
    const strip = readStrip(item, pointer(path, i), errors);
    if (strip === undefined) continue;
    if (strips.some((other) => other.id === strip.id)) {
      errors.push({ path: pointer(pointer(path, i), "id"), message: "a strip's ID of its own" });
    }
    strips.push(strip);
  }
  return errors.length > before ? undefined : strips;
}

/** What a brace stands over, on the strips read: each a strip of the form it needs. */
function readOver(
  members: Readonly<Record<string, unknown>>,
  by: (typeof braceForms)[number]["by"],
  path: string,
  errors: SceneError[],
  strips: readonly Strip[],
): Over | undefined {
  const named = (member: string, forms: readonly Strip["form"][], what: string) => {
    const strip = strips.find((one) => one.id === members[member] && forms.includes(one.form));
    if (strip === undefined) errors.push({ path: pointer(path, member), message: what });
    return strip;
  };
  const any = ["units", "into", "by"] as const;
  if (by === "all") {
    if (members.all !== true) errors.push({ path: pointer(path, "all"), message: "true" });
    if (strips.length < 2) errors.push({ path, message: "two strips or more" });
    return { of: "all" };
  }
  if (by === "more") {
    const more = named("more", any, "a strip of the scene");
    const than = named("than", any, "a strip of the scene");
    if (more === undefined || than === undefined) return undefined;
    if (more === than) errors.push({ path, message: "two strips" });
    return { of: "difference", more: more.id, than: than.id };
  }
  if (by === "over") {
    const run = members.from !== undefined || members.to !== undefined;
    const strip = named(
      "over",
      run ? ["units"] : any,
      run ? "a strip of units" : "a strip of the scene",
    );
    if (strip === undefined) return undefined;
    if (!run) return { of: "strip", strip: strip.id };
    const last = strip.form === "units" ? strip.units : 0;
    const from = integer(members.from, pointer(path, "from"), errors, 1, last);
    const to = integer(members.to, pointer(path, "to"), errors, from ?? 1, last);
    if (from === undefined || to === undefined) return undefined;
    return { of: "units", strip: strip.id, from, to };
  }
  if (by === "same") {
    const strip = named("same", ["units"], "a strip with the part that is the same");
    if (strip?.form !== "units") return undefined;
    if (!strip.same) {
      errors.push({
        path: pointer(path, "same"),
        message: "a strip with the part that is the same",
      });
    }
    return { of: "same", strip: strip.id };
  }
  const strip = named(by, ["into"], "a strip cut into parts");
  if (strip?.form !== "into") return undefined;
  const last = strip.cuts.length;
  const member = by === "left" ? "after" : "cut";
  const at =
    members[member] === undefined
      ? last
      : integer(members[member], pointer(path, member), errors, 1, last);
  if (at === undefined) return undefined;
  return by === "left"
    ? { of: "left", strip: strip.id, after: at }
    : { of: by, strip: strip.id, cut: at };
}

/** What a brace says: a number, null for the "?", or the share, over what a cut makes alone. */
function readSays(
  value: unknown,
  by: (typeof braceForms)[number]["by"],
  path: string,
  errors: SceneError[],
): Brace["number"] | undefined {
  const shares = by === "taken" || by === "one";
  if (value === "?") return null;
  if (value === SHARE && shares) return SHARE;
  if (typeof value === "number") return integer(value, path, errors, 1, maxNumber);
  const also = shares ? `, "?" or "${SHARE}"` : ', or "?"';
  errors.push({ path, message: `a whole number from 1 to ${maxNumber}${also}` });
  return undefined;
}

function readBrace(
  value: unknown,
  path: string,
  errors: SceneError[],
  strips: readonly Strip[],
): Brace | undefined {
  const names = braceForms.flatMap(({ by, also }) => [by, ...also]);
  const members = object(value, path, errors, ["number"], names);
  if (members === undefined) return undefined;
  const given = braceForms.filter(({ by }) => members[by] !== undefined);
  const form = given[0];
  if (form === undefined || given.length > 1) {
    errors.push({
      path,
      message: "over, more, all, left, taken, one or same, one of the seven",
    });
    return undefined;
  }
  // A member of another form beside the one given says nothing here.
  if (object(value, path, errors, ["number", form.by], form.also) === undefined) return undefined;
  const over = readOver(members, form.by, path, errors, strips);
  const number = readSays(members.number, form.by, pointer(path, "number"), errors);
  return over === undefined || number === undefined ? undefined : { over, number };
}

/** What a brace stands over as one text, by which two over the same are told. */
export const overKey = (over: Over): string => Object.values(over).join(" ");

function readBraces(
  value: unknown,
  errors: SceneError[],
  strips: readonly Strip[] | undefined,
): Brace[] | undefined {
  const path = "/strips/braces";
  if (value === undefined) return [];
  const items = array(value, path, errors, 1, maxBraces);
  if (items === undefined || strips === undefined) return undefined;
  const before = errors.length;
  const braces: Brace[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer(path, i);
    const brace = readBrace(item, at, errors, strips);
    if (brace === undefined) continue;
    if (braces.some((other) => overKey(other.over) === overKey(brace.over))) {
      errors.push({ path: at, message: "a brace over what no other stands over" });
    }
    if (brace.number === null && askedAt({ braces }) !== -1) {
      errors.push({ path: pointer(at, "number"), message: 'one "?" at most' });
    }
    braces.push(brace);
  }
  return errors.length > before ? undefined : braces;
}

function readNumbers(value: unknown, errors: SceneError[]): number[] | undefined {
  const path = "/operations/write";
  const members = object(value, path, errors, ["numbers"]);
  if (members === undefined) return undefined;
  const at = pointer(path, "numbers");
  const items = array(members.numbers, at, errors, 1, maxNumbers);
  if (items === undefined) return undefined;
  const before = errors.length;
  const numbers: number[] = [];
  for (const [i, item] of items.entries()) {
    const n = integer(item, pointer(at, i), errors, 1, maxNumber);
    if (n === undefined) continue;
    if (numbers.includes(n)) errors.push({ path: pointer(at, i), message: "a number of its own" });
    numbers.push(n);
  }
  return errors.length > before ? undefined : numbers;
}

type Operations = Pick<StripsRead, "cut" | "take" | "numbers" | "suppose">;

/**
 * The operations, each beside what it acts on: cut needs a strip cut into parts or by a size, and
 * take beside it where one is cut into parts, whose next cut waits for it; take with no cut acts on
 * the parts of one cut, drawn from the start.
 */
function readOperations(
  value: unknown,
  errors: SceneError[],
  read: Pick<StripsRead, "strips" | "unit" | "braces"> | undefined,
): Operations | undefined {
  const path = "/operations";
  if (value === undefined) return { cut: false, take: false, numbers: null, suppose: false };
  const members = object(value, path, errors, [], ["cut", "take", "write", "suppose"]);
  if (members === undefined) return undefined;
  const before = errors.length;
  for (const name of ["cut", "take", "suppose"]) {
    if (members[name] !== undefined) object(members[name], pointer(path, name), errors, []);
  }
  const [cut, take] = [members.cut !== undefined, members.take !== undefined];
  const suppose = members.suppose !== undefined;
  const numbers = members.write === undefined ? null : readNumbers(members.write, errors);
  if (read === undefined || numbers === undefined) return undefined;
  const into = read.strips.flatMap((strip) => (strip.form === "into" ? [strip] : []));
  const units = read.strips.some((strip) => strip.form === "units" && strip.units > 0);
  const refuse = (name: string, message: string) =>
    errors.push({ path: pointer(path, name), message });
  if (cut && read.strips.every((strip) => strip.form === "units")) {
    refuse("cut", "a strip cut into parts or by a size");
  }
  if (cut && !take && into.length > 0) refuse("cut", "take beside it for a strip cut into parts");
  if (take && into.length === 0) refuse("take", "a strip cut into parts");
  if (take && !cut && into.some((strip) => strip.cuts.length > 1)) {
    refuse("take", "cut beside it for a strip cut more than once");
  }
  const open = units && read.unit === null;
  if (numbers !== null && !open) refuse("write", "units whose number is not told");
  if (suppose && !open && askedAt(read) === -1) {
    refuse("suppose", 'units whose number is not told, or a "?"');
  }
  return errors.length > before ? undefined : { cut, take, numbers, suppose };
}

function readGoal(
  value: unknown,
  errors: SceneError[],
  read: Pick<StripsRead, "strips" | "braces"> | undefined,
): StripsGoal | null | undefined {
  if (value === undefined) return null;
  const members = object(value, "/goal", errors, [], ["value", "pieces"]);
  if (members === undefined) return undefined;
  if (Object.keys(members).length !== 1) {
    errors.push({ path: "/goal", message: "one goal" });
    return undefined;
  }
  if (members.value !== undefined) {
    object(members.value, "/goal/value", errors, []);
    if (read !== undefined && askedAt(read) === -1) {
      errors.push({ path: "/goal/value", message: 'a brace with a "?"' });
    }
    return { asks: "value" };
  }
  const path = "/goal/pieces";
  const pieces = object(members.pieces, path, errors, ["bar"], ["rest"]);
  if (pieces === undefined || read === undefined) return undefined;
  const sized = read.strips.filter((strip) => strip.form === "by").map((strip) => strip.id);
  const strip = string(pieces.bar, pointer(path, "bar"), errors, sized, "a strip cut by a size");
  const { rest } = pieces;
  if (rest !== undefined && typeof rest !== "boolean") {
    errors.push({ path: pointer(path, "rest"), message: "true or false" });
  }
  return strip === undefined ? undefined : { asks: "pieces", strip, rest: rest === true };
}

/** A scene of strips read by its form, or undefined with every error it names. */
export function readStripsForm(input: unknown, errors: SceneError[]): StripsRead | undefined {
  const root = object(input, "", errors, ["strips"], ["operations", "goal"]);
  if (root === undefined) return undefined;
  const at = "/strips";
  const members = object(root.strips, at, errors, ["bars"], ["unit", "braces", "options"]);
  if (members === undefined) return undefined;
  const strips = readStrips(members.bars, errors);
  const unit =
    members.unit === undefined
      ? null
      : integer(members.unit, pointer(at, "unit"), errors, 1, maxNumber);
  const braces = readBraces(members.braces, errors, strips);
  const options =
    members.options === undefined ? null : readOptions(members.options, errors, "/strips/options");
  const read =
    strips === undefined || unit === undefined || braces === undefined
      ? undefined
      : { strips, unit, braces };
  const operations = readOperations(root.operations, errors, read);
  const goal = readGoal(root.goal, errors, read);
  if (
    read === undefined ||
    options === undefined ||
    operations === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return undefined;
  }
  return { ...read, options, ...operations, goal };
}
