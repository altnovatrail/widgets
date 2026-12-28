// The words of the panel of bars over strips in the text language: what a button that cuts says;
// the labels of the parts for a screen reader and the log of calls — a strip by its name or its
// place, a unit, a part of its own number, a piece, a part of a cut, a brace by what it stands over
// —, what each shows, why the rules refused a tap, and the panel's name. A language it lacks falls
// back to English.
import type { Over, Strip } from "../../kinds/bars/strips.js";
import {
  cutOff,
  piecesIn,
  type StripsScene,
  type StripsState,
  takenOf,
} from "../../kinds/bars/stripsKind.js";
import type { Language } from "../line/text.js";

export type { Language } from "../line/text.js";

const words = {
  en: {
    panel: "Strips of equal parts.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    strip: "Strip {n}",
    all: "all the strips",
    into: "into {n}",
    by: "by {n}",
    cutInto: "cut {strip} into {n} equal parts",
    cutBy: "cut {n} off {strip}",
    cutDone: "{strip} is cut",
    undo: "undo",
    unit: "{strip}, part {n}",
    more: "{strip}, the part more",
    same: "{strip}, the part that is the same",
    piece: "{strip}, piece {n}",
    rest: "{strip}, what is left over",
    part: "{strip}, cut {k}, part {n}",
    write: "write {n} in every equal part",
    brace: {
      strip: "brace: {strip}",
      units: "brace: {strip}, parts {from} to {to}",
      difference: "brace: how many more {strip} has than {than}",
      all: "brace: all together",
      left: "brace: what is left of {strip}",
      leftAfter: "brace: what is left of {strip} after cut {k}",
      taken: "brace: what cut {k} takes of {strip}",
      one: "brace: one part of cut {k} of {strip}",
      same: "brace: the part that is the same, {strip}",
    },
    units: "{n} equal parts",
    beside: "a part of {n}",
    besideSame: "the part that is the same",
    piecesOff: "{n} pieces of {size} cut off",
    cutsMade: "{n} cuts made",
    taken: "crossed out",
    asked: "asked",
    trying: "{n}, if so",
    broken: "does not fit",
    written: "written",
    chosen: "chosen",
    answer: "the answer: {n}",
    answers: "the answer",
    refused: "That tap is not allowed.",
    "take-first": "First cross out a part that is taken.",
    "all-cut": "Everything is cut already.",
    "none-left": "No part is left to cut.",
    short: {
      one: "Only 1 is left: a piece holds {size}.",
      more: "Only {n} are left: a piece holds {size}.",
    },
    empty: "Everything is cut already.",
    "no-undo": "There is nothing to undo here.",
  },
  ru: {
    panel: "Полоски из равных частей.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    strip: "Полоска {n}",
    all: "все полоски",
    into: "на {n}",
    by: "по {n}",
    cutInto: "разрезать на равные части, {n}: {strip}",
    cutBy: "отрезать {n}: {strip}",
    cutDone: "разрезано: {strip}",
    undo: "отменить",
    unit: "{strip}, часть {n}",
    more: "{strip}, часть сверх равных",
    same: "{strip}, одинаковая у полосок часть",
    piece: "{strip}, кусок {n}",
    rest: "{strip}, остаток",
    part: "{strip}, разрез {k}, часть {n}",
    write: "написать {n} в каждой равной части",
    brace: {
      strip: "скобка: {strip}",
      units: "скобка: {strip}, части с {from} по {to}",
      difference: "скобка: на сколько {strip} больше, чем {than}",
      all: "скобка: всё вместе",
      left: "скобка: что осталось, {strip}",
      leftAfter: "скобка: что осталось после разреза {k}, {strip}",
      taken: "скобка: что забрали после разреза {k}, {strip}",
      one: "скобка: одна часть разреза {k}, {strip}",
      same: "скобка: одинаковая у полосок часть, {strip}",
    },
    units: "равных частей: {n}",
    beside: "и ещё {n}",
    besideSame: "и одинаковая часть",
    piecesOff: "отрезано кусков по {size}: {n}",
    cutsMade: "разрезов: {n}",
    taken: "зачёркнута",
    asked: "спрашивается",
    trying: "{n}, если так",
    broken: "не сходится",
    written: "написано",
    chosen: "выбрано",
    answer: "ответ: {n}",
    answers: "ответ",
    refused: "Так нажать нельзя.",
    "take-first": "Сначала зачеркни часть, которую забрали.",
    "all-cut": "Всё уже разрезано.",
    "none-left": "Резать больше нечего.",
    short: { one: "Остался 1, а в куске — {size}.", more: "Осталось {n}, а в куске — {size}." },
    empty: "Всё уже разрезано.",
    "no-undo": "Здесь отменять нечего.",
  },
} as const;

/** A sentence with its places filled, each by its name. */
const filled = (sentence: string, places: Readonly<Record<string, string | number>>): string =>
  sentence.replace(/\{(\w+)\}/g, (whole, name: string) => String(places[name] ?? whole));

/** The panel's name and what the keys do on it. */
export const stripsSaid = (lang: Language): { readonly panel: string; readonly keys: string } =>
  words[lang];

/** A strip by its name, or by its place where it has none. */
export function stripName(scene: Pick<StripsScene, "strips">, id: string, lang: Language): string {
  const at = scene.strips.findIndex((strip) => strip.id === id);
  return scene.strips[at]?.label ?? filled(words[lang].strip, { n: at + 1 });
}

/**
 * What the button that cuts a strip says: every face it may have, by which its width is kept; the
 * face now, the next cut's, or the last one's once every cut is made; and whether it is.
 */
export function cutFace(
  scene: StripsScene,
  state: StripsState,
  strip: Extract<Strip, { readonly form: "into" | "by" }>,
  lang: Language,
): { readonly faces: readonly string[]; readonly face: string; readonly done: boolean } {
  const w = words[lang];
  if (strip.form === "by") {
    const face = filled(w.by, { n: strip.size });
    return {
      faces: [face],
      face,
      done: cutOff(scene, state, strip) === piecesIn(scene, strip).full,
    };
  }
  const faces = strip.cuts.map((cut) => filled(w.into, { n: cut.parts }));
  const made = takenOf(scene, state, strip).length;
  const face = faces[Math.min(made, faces.length - 1)] as string;
  return { faces, face, done: made === faces.length };
}

/** What the button that cuts a strip does, for a screen reader. */
export function cutLabel(
  scene: StripsScene,
  state: StripsState,
  strip: Extract<Strip, { readonly form: "into" | "by" }>,
  lang: Language,
): string {
  const w = words[lang];
  const name = stripName(scene, strip.id, lang);
  if (cutFace(scene, state, strip, lang).done) return filled(w.cutDone, { strip: name });
  if (strip.form === "by") return filled(w.cutBy, { strip: name, n: strip.size });
  const parts = strip.cuts[takenOf(scene, state, strip).length]?.parts ?? 0;
  return filled(w.cutInto, { strip: name, n: parts });
}

export const undoLabel = (lang: Language): string => words[lang].undo;
export const writeLabel = (n: number, lang: Language): string => filled(words[lang].write, { n });

/** A part of a strip by what it is and its place; of a whole, by its cut and its place in it. */
export function pieceLabel(
  scene: Pick<StripsScene, "strips">,
  strip: string,
  is: "unit" | "more" | "same" | "piece" | "rest" | "part",
  at: { readonly n: number; readonly k?: number },
  lang: Language,
): string {
  return filled(words[lang][is], { strip: stripName(scene, strip, lang), ...at });
}

/** A brace by what it stands over. */
export function braceLabel(scene: Pick<StripsScene, "strips">, over: Over, lang: Language): string {
  const w = words[lang].brace;
  const name = (id: string) => stripName(scene, id, lang);
  if (over.of === "all") return w.all;
  if (over.of === "difference") {
    return filled(w.difference, { strip: name(over.more), than: name(over.than) });
  }
  const strip = name(over.strip);
  if (over.of === "units") return filled(w.units, { strip, from: over.from, to: over.to });
  if (over.of === "taken" || over.of === "one") {
    return filled(w[over.of], { strip, k: over.cut });
  }
  if (over.of === "same") return filled(w.same, { strip });
  if (over.of === "strip") return filled(w.strip, { strip });
  const whole = scene.strips.find((one) => one.id === over.strip);
  const last = whole?.form === "into" && over.after === whole.cuts.length;
  return filled(last ? w.left : w.leftAfter, { strip, k: over.after });
}

/** What a strip shows of its state. */
export function stripLook(
  scene: StripsScene,
  state: StripsState,
  strip: Strip,
  lang: Language,
): string {
  const w = words[lang];
  if (strip.form === "units") {
    return [
      ...(strip.units > 0 ? [filled(w.units, { n: strip.units })] : []),
      ...(strip.more > 0 ? [filled(w.beside, { n: strip.more })] : []),
      ...(strip.same ? [w.besideSame] : []),
    ].join(", ");
  }
  if (strip.form === "by") {
    return filled(w.piecesOff, { n: cutOff(scene, state, strip), size: strip.size });
  }
  return filled(w.cutsMade, { n: takenOf(scene, state, strip).length });
}

/** The looks a part has in one word or two, by their names. */
export const lookOf = (
  look: "taken" | "asked" | "broken" | "written" | "chosen" | "answers",
  lang: Language,
): string => words[lang][look];

export const tryingLook = (n: string, lang: Language): string => filled(words[lang].trying, { n });
export const answerLook = (n: number, lang: Language): string => filled(words[lang].answer, { n });

/** Why a size cuts no more off a strip: how many are left, and how many a piece holds. */
export const shortSaid = (left: number, size: number, lang: Language): string =>
  filled(left === 1 ? words[lang].short.one : words[lang].short.more, { n: left, size });

/** Why the rules refused a tap. */
export function stripsRefusal(reason: string, lang: Language): string {
  const codes = ["take-first", "all-cut", "none-left", "empty", "no-undo"] as const;
  const known = codes.find((code) => code === reason);
  return known === undefined ? words[lang].refused : words[lang][known];
}
