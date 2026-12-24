// The panel's words in the text language: the parts' labels for a screen reader and the log of
// calls — a place of the row by its number, a name and a thing at the head of its row or column, a
// row, a column and a cell of the table, a slot by the member it stands for, the row of options and its
// items —, what a part shows of the state, the bar's line of a supposition that leaves a name
// with nothing, the line of a step of the derivation, what the panel says to a screen reader of
// its keys, and what it says after a tap that plays nothing — a slot chosen, an item that goes in
// no slot, a slot first —, on the line under the panel and to a screen reader. The scene's own words — a name, a
// card's name, the words of an option — are said as the scene gives them. A language it lacks
// falls back to English.

import type { Break, Tried } from "../../kinds/logic/cases.js";
import { type Scene, type Thing, thingsOf, type WordId } from "../../kinds/logic/scene.js";
import type { Case, Truth } from "../../kinds/logic/truth.js";
import type { Told } from "../line/showing.js";
import { type Language, type StepWords, stepLine, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    panel: "Who has what.",
    tellers: "True or false.",
    prizeIn: "The prize",
    true: "true",
    false: "false",
    prize: "the prize here",
    fits: "All fits.",
    ruleBroken: "The rule is broken.",
    notFit: "Does not fit",
    sign: "sign",
    mark: "Mark",
    step: "Step",
    place: "Place",
    row: "Row",
    column: "Column",
    slot: "Slot",
    options: "Options",
    given: "given",
    empty: "empty",
    chosen: "chosen",
    supposed: "supposed",
    follows: "follows from the supposition",
    breaks: "breaks the supposition",
    noPlace: (name: string) => `No place is left for ${name}.`,
    nothing: (name: string) => `Nothing is left for ${name}.`,
    keys: "Arrows move along the row of options; Enter or Space chooses there.",
    fillKeys:
      "Arrows move among the slots and the row of options; Enter or Space taps there, Escape lets a slot go.",
    pickedName: "Slot chosen: tap a name among the options.",
    pickedThing: "Slot chosen: tap a thing among the options.",
    words: "A slot takes a name or a thing, not these words.",
    first: "Tap a slot first, then a name or a thing.",
    taken: "That one is given already: it goes in no slot.",
    refused: "That tap is not allowed.",
  },
  ru: {
    panel: "У кого что.",
    tellers: "Правда или ложь.",
    prizeIn: "Приз",
    true: "правда",
    false: "ложь",
    prize: "приз здесь",
    fits: "Всё сходится.",
    ruleBroken: "Правило нарушено.",
    notFit: "Не сходится",
    sign: "надпись",
    mark: "Отметка",
    step: "Шаг",
    place: "Место",
    row: "Строка",
    column: "Столбец",
    slot: "Ячейка",
    options: "Варианты",
    given: "дано",
    empty: "пусто",
    chosen: "выбрано",
    supposed: "предположено",
    follows: "следует из предположения",
    breaks: "опровергает предположение",
    noPlace: (name: string) => `${name}: не осталось места.`,
    nothing: (name: string) => `${name}: ничего не осталось.`,
    keys: "Стрелки ведут по вариантам; Enter или пробел выбирает.",
    fillKeys:
      "Стрелки ведут по ячейкам и вариантам; Enter или пробел касается там, Escape снимает выбор ячейки.",
    pickedName: "Ячейка выбрана: коснитесь имени из вариантов.",
    pickedThing: "Ячейка выбрана: коснитесь вещи из вариантов.",
    words: "В ячейку ставят имя или вещь, а не эти слова.",
    first: "Сначала коснитесь ячейки, потом имени или вещи.",
    taken: "Это уже дано: в ячейку оно не ставится.",
    refused: "Так коснуться нельзя.",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** A place of the row, by its number: "Place 3". */
export const placeLabel = (place: string, lang: Language): string =>
  `${words[lang].place} ${place}`;

/**
 * What a thing of the group what is, in words: a place by its number; a card of a creature by the
 * name it is labelled by; any other thing by its name, else what it is in the text language.
 */
export function thingWords(scene: Pick<Scene, "row">, thing: Thing, lang: Language): string {
  if (scene.row !== null) return placeLabel(thing.id, lang);
  if ("signs" in thing) return thing.name;
  return thingName(thing, lang);
}

/**
 * What a card of a creature says at the head of its column: its name and each value's label, in
 * the scene's order of signs, "Zog: red, stripes, a tail".
 */
export function creatureWords(scene: Pick<Scene, "signs">, thing: Thing): string | undefined {
  if (!("signs" in thing)) return undefined;
  const values = (scene.signs ?? []).flatMap((sign) => {
    const label = sign.values.find((v) => v.id === thing.signs.get(sign.id))?.label;
    return label === undefined ? [] : [label];
  });
  return values.length === 0 ? thing.name : `${thing.name}: ${values.join(", ")}`;
}

/** What a member of either group is, in words, by its ID: a name as the scene gives it, or a thing. */
export function memberWords(
  scene: Pick<Scene, "who" | "what" | "second" | "row">,
  id: string,
  lang: Language,
): string {
  const name = scene.who.find((m) => m.id === id);
  if (name !== undefined) return name.name;
  const thing = thingsOf(scene).find((m) => m.id === id);
  return thing === undefined ? id : thingWords(scene, thing, lang);
}

/**
 * What an item among the options is, in words, by its ID: the words of an option as the scene gives
 * them; a card of a number its figure, which beside a row is no place; else its member.
 */
export function itemWords(
  scene: Pick<Scene, "who" | "what" | "second" | "row" | "words" | "boxGroup" | "truth">,
  id: string,
  lang: Language,
): string {
  const option = scene.words.get(id as WordId) ?? tellerWords(scene.truth, id);
  if (option !== undefined) return option;
  return scene.boxGroup === "card" ? id : memberWords(scene, id, lang);
}

/** A teller by its label, or a set of tellers in its words, by its ID; undefined of any other. */
function tellerWords(truth: Truth | null, id: string): string | undefined {
  const teller = truth?.tellers.find((t) => t.id === id);
  return teller?.label ?? truth?.sets.find((set) => set.id === id)?.words;
}

/** What the words of a case read of the tellers. */
type Tellers = Pick<Truth, "look" | "tellers">;

/** Whose the sentence is: a person's by the name, another's by its sign, "sign 3", since a label may be a number. */
export function speaker(truth: Tellers, id: string, lang: Language): string {
  const label = truth.tellers.find((t) => t.id === id)?.label ?? id;
  return truth.look === "people" ? label : `${words[lang].sign} ${label}`;
}

/** A teller's square for the learner's mark: "Mark: Otto", "Mark: sign 3". */
export const markLabel = (truth: Tellers, id: string, lang: Language): string =>
  `${words[lang].mark}: ${speaker(truth, id, lang)}`;

/** A case of the tellers in words: "The prize: B", "Kai: true", "sign 3: false". */
export function caseWords(truth: Tellers, tried: Case, lang: Language): string {
  const w = words[lang];
  if (tried.is !== "in") return `${speaker(truth, tried.teller, lang)}: ${w[tried.is]}`;
  const label = truth.tellers.find((t) => t.id === tried.teller)?.label ?? tried.teller;
  return `${w.prizeIn}: ${label}`;
}

/** What breaks in words: the rule, or the teller whose sentence cannot be as the case makes it. */
function breakSaid(truth: Tellers, breaks: Break, lang: Language): string {
  const w = words[lang];
  if ("rule" in breaks) return w.ruleBroken;
  return `${w.notFit}: ${speaker(truth, breaks.teller, lang)}.`;
}

/**
 * What the panel says of a case tried: how many sentences are true and how many false, by numbers,
 * so that no language bends them, and that the rule breaks or that all fits. A sentence that cannot
 * be is named by its teller, with no count, which would say nothing; and a case that leaves a
 * sentence open has none, since a count short of it would speak against the rule.
 */
export function triedSaid(truth: Tellers, tried: Tried, lang: Language): string {
  const { truths, breaks } = tried;
  if (breaks !== null && "teller" in breaks) return breakSaid(truth, breaks, lang);
  const w = words[lang];
  const end = breaks === null ? w.fits : breakSaid(truth, breaks, lang);
  if (truths.includes(null)) return end;
  const count = (is: boolean) => truths.filter((t) => t === is).length;
  const counts = `${w.true}: ${count(true)}, ${w.false}: ${count(false)}.`;
  return `${counts.charAt(0).toUpperCase()}${counts.slice(1)} ${end}`;
}

/** A step of the tellers' solution, a case of the table tried: "Step 1. The prize: A. …". */
export const caseStepSaid = (truth: Tellers, n: number, tried: Tried, lang: Language): string =>
  `${words[lang].step} ${n}. ${caseWords(truth, tried.case, lang)}. ${triedSaid(truth, tried, lang)}`;

/** A row of the table, by its name: "Row: Kit". */
export const rowLabel = (name: string, lang: Language): string => `${words[lang].row}: ${name}`;

/** A column of the table, by its thing: "Column: drum". */
export const columnLabel = (thing: string, lang: Language): string =>
  `${words[lang].column}: ${thing}`;

/** A cell of the table, by its name and its thing: "Kit, drum". */
export const cellLabel = (name: string, thing: string): string => `${name}, ${thing}`;

/** A slot, by the member it stands for: "Slot: drum". */
export const slotLabel = (member: string, lang: Language): string =>
  `${words[lang].slot}: ${member}`;

/** An item of the row of options: "Options: Remy". */
export const itemLabel = (item: string, lang: Language): string =>
  `${words[lang].options}: ${item}`;

/**
 * What the bar says of a supposition that leaves a name with nothing: no place on a row, nothing
 * of a table. The name stands as the scene gives it, so the line asks no case of it: in Russian the
 * name opens the line, before a colon.
 */
export function strandedSaid(scene: Pick<Scene, "row">, name: string, lang: Language): string {
  const w = words[lang];
  return scene.row === null ? w.nothing(name) : w.noPlace(name);
}

/** A step of the derivation as the panel says it: its number, and why or the name a try strands. */
export type StepSaid = NonNullable<Told["step"]>;

/** The words of a step on a table, where a name has a thing and stands on no place. */
const tableSteps: Readonly<Record<Language, StepWords>> = {
  en: {
    given: "the pair given",
    oneEach: "one thing to a name",
    stuck: (n, name) => `Step ${n}: a try, which leaves ${name} nothing.`,
  },
  ru: {
    given: "паре, что дана",
    oneEach: "правилу «каждому одно»",
    stuck: (n, name) => `Шаг ${n}: проба. ${name}: ничего не остаётся.`,
  },
};

/**
 * The words of a step on two lists, the table's but for a pair given, of which a scene of two lists
 * has none: in its place stand the two tables, by which a thing goes with none it can share no name
 * with.
 */
const listSteps: Readonly<Record<Language, StepWords>> = {
  en: { ...tableSteps.en, given: "the two tables" },
  ru: { ...tableSteps.ru, given: "двум таблицам" },
};

/**
 * What the panel says of a step of the derivation, under itself: its number and why — the clues by
 * their places in the statement's order, never their words, the pair given, one to each —, or of a
 * try the name it leaves with nothing. On a row of places the words are a queue's of line, which
 * speak of names on places; on a table, the kind's own.
 */
export function stepSaid(
  scene: Pick<Scene, "who" | "what" | "row" | "second">,
  step: StepSaid,
  lang: Language,
): string {
  if (scene.row !== null) return stepLine(step, lang);
  if (scene.second.length === 0) return stepLine(step, lang, tableSteps[lang]);
  // What goes with a thing is a try's of the thing, named by its ID, which is no name.
  const said = "stuck" in step ? { ...step, stuck: memberWords(scene, step.stuck, lang) } : step;
  return stepLine(said, lang, listSteps[lang]);
}

/** What a screen reader hears of a slot chosen: its label, then what the line under the panel says. */
export const pickedHeard = (label: string, line: string): string => `${label}. ${line}`;

/**
 * What the panel says after a tap, on the line under it: that a slot is chosen and which group's
 * member of the row of options goes there, why the item tapped goes in no slot, that a slot comes first,
 * that the rules refused its move, or nothing.
 */
export function tapSaid(
  tap: { readonly said?: "picked" | "words" | "given" | "first" },
  box: Scene["boxGroup"],
  taken: boolean,
  lang: Language,
): string {
  const w = words[lang];
  if (!taken) return w.refused;
  if (tap.said === "picked") return box === "what" ? w.pickedThing : w.pickedName;
  if (tap.said === "words") return w.words;
  if (tap.said === "first") return w.first;
  return tap.said === "given" ? w.taken : "";
}
