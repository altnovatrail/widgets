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
import {
  isWorded,
  type Lists,
  type Scene,
  type Thing,
  thingsOf,
  type WordId,
} from "../../kinds/logic/scene.js";
import { type Case, HALF_TRUE, sentencesOf, type Truth } from "../../kinds/logic/truth.js";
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
    pairsFit: "One true, one false: all fits.",
    alike: (name: string, is: boolean) => `${name}: both are ${is ? "true" : "false"}.`,
    alikeSigns: (name: string, is: boolean) => `${name}: both signs are ${is ? "true" : "false"}.`,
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
    assume: (name: string) => `Suppose: ${name}`,
    drop: "Take it back",
    assumePlace: (name: string) => `Tap a place for ${name}.`,
    stands: "Take the supposition back first.",
    stays: (name: string) => `${name} stays: we supposed it. Fill the others.`,
    after: "put after the supposition",
    crossed: (name: string) => `${name}: crossed out`,
    lying: "Lying",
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
    pairsFit: "Одна верна, другая нет: всё сходится.",
    alike: (name: string, is: boolean) =>
      `${name}: ${is ? "обе фразы верны" : "обе фразы неверны"}.`,
    alikeSigns: (name: string, is: boolean) =>
      `${name}: ${is ? "обе надписи верны" : "обе надписи неверны"}.`,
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
      "Стрелки ведут по ячейкам и вариантам; Enter или пробел нажимает там, Escape снимает выбор ячейки.",
    pickedName: "Ячейка выбрана: нажми на имя среди вариантов.",
    pickedThing: "Ячейка выбрана: нажми на вещь среди вариантов.",
    words: "В ячейку ставят имя или вещь, а не эти слова.",
    first: "Сначала нажми на ячейку, потом на имя или вещь.",
    taken: "Это уже дано: в ячейку оно не ставится.",
    refused: "Так нажать нельзя.",
    assume: (name: string) => `Предположим: ${name}`,
    drop: "Убрать предположение",
    assumePlace: (name: string) => `${name}: нажми на место.`,
    stands: "Сначала убери предположение.",
    stays: (name: string) => `${name}: место предположили. Заполни другие.`,
    after: "поставлено после предположения",
    crossed: (name: string) => `${name}: зачёркнуто`,
    lying: "Лгут",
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
  if (isWorded(thing)) return thing.words;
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
  scene: Lists & Pick<Scene, "who" | "row">,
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
  scene: Lists & Pick<Scene, "who" | "row" | "words" | "boxGroup" | "truth">,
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
type Tellers = Pick<Truth, "look" | "tellers" | "rule">;

/**
 * Whose a sentence is, by its key or the teller's ID: a person's by the name, another's by its sign,
 * "sign 3", since a label may be a number; one of a teller's two with its place, "Ann, 2".
 */
export function speaker(truth: Tellers, key: string, lang: Language): string {
  const [id, place] = key.split(":");
  const label = truth.tellers.find((t) => t.id === id)?.label ?? key;
  const by = truth.look === "people" ? label : `${words[lang].sign} ${label}`;
  return place === undefined ? by : `${by}, ${place}`;
}

/** A sentence's square for the learner's mark, by its key: "Mark: Otto", "Mark: sign 3", "Mark: Ann, 2". */
export const markLabel = (truth: Tellers, key: string, lang: Language): string =>
  `${words[lang].mark}: ${speaker(truth, key, lang)}`;

/** A case of the tellers in words: "The prize: B", "Kai: true", "sign 3: false", "Lying: 3". */
export function caseWords(truth: Tellers, tried: Case, lang: Language): string {
  const w = words[lang];
  if (tried.is === "lie") return `${w.lying}: ${tried.count}`;
  if (tried.is !== "in") return `${speaker(truth, tried.teller, lang)}: ${w[tried.is]}`;
  const label = truth.tellers.find((t) => t.id === tried.teller)?.label ?? tried.teller;
  return `${w.prizeIn}: ${label}`;
}

/**
 * What of a teller breaks in words: a sentence that cannot be as the case makes it, or its two, both
 * true or both false.
 */
function breakSaid(
  truth: Tellers,
  breaks: Exclude<Break, { readonly rule: true } | { readonly count: true }>,
  truths: Tried["truths"],
  lang: Language,
): string {
  const w = words[lang];
  if ("teller" in breaks) return `${w.notFit}: ${speaker(truth, breaks.teller, lang)}.`;
  const at = truth.tellers.findIndex((t) => t.id === breaks.pair);
  const is = truths[sentencesOf(truth).findIndex((sentence) => sentence.own === at)];
  const say = truth.look === "people" ? w.alike : w.alikeSigns;
  return say(truth.tellers[at]?.label ?? breaks.pair, is === true);
}

/**
 * What the panel says of a case tried: how many sentences are true and how many false, by numbers,
 * so that no language bends them, and that the rule breaks or that all fits. A sentence that cannot
 * be is named by its teller, with no count, which would say nothing; and a case that leaves a
 * sentence open has none, since a count short of it would speak against the rule. Where each teller
 * says one true thing and one false, the first whose two come out alike is named, with which they
 * are; a count of all would say nothing of the rule. A count of liars supposed opens the line, for
 * nothing on the panel shows it: "Lying: 5? True: 1, false: 4. Does not fit."
 */
export function triedSaid(truth: Tellers, tried: Tried, lang: Language): string {
  const said = triedEnd(truth, tried, lang);
  return tried.case.is === "lie" ? `${caseWords(truth, tried.case, lang)}? ${said}` : said;
}

/** What a case tried comes to. */
function triedEnd(truth: Tellers, { truths, breaks }: Tried, lang: Language): string {
  const w = words[lang];
  if (breaks !== null && !("rule" in breaks) && !("count" in breaks)) {
    return breakSaid(truth, breaks, truths, lang);
  }
  if (truth.rule.is === HALF_TRUE) return w.pairsFit;
  const broken = breaks !== null && "count" in breaks ? `${w.notFit}.` : w.ruleBroken;
  const end = breaks === null ? w.fits : broken;
  if (truths.includes(null)) return end;
  const count = (is: boolean) => truths.filter((t) => t === is).length;
  const counts = `${w.true}: ${count(true)}, ${w.false}: ${count(false)}.`;
  return `${counts.charAt(0).toUpperCase()}${counts.slice(1)} ${end}`;
}

/** A step of the tellers' solution, a case of the table tried: "Step 1. The prize: A. …". */
export function caseStepSaid(truth: Tellers, n: number, tried: Tried, lang: Language): string {
  const said = triedSaid(truth, tried, lang);
  const of = tried.case.is === "lie" ? said : `${caseWords(truth, tried.case, lang)}. ${said}`;
  return `${words[lang].step} ${n}. ${of}`;
}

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
 * The words of a step on several lists, the table's but for a pair given, of which a scene of them
 * has none: in its place stand the two tables of the thing and of what goes with it, by which it goes
 * with none it can share no name with.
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
  scene: Lists & Pick<Scene, "who" | "row">,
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

/** The words of the button of the supposition: the name to suppose, or, while it stands, to take it back. */
export function assumeWords(
  scene: Pick<Scene, "who" | "assume">,
  stands: boolean,
  lang: Language,
): string {
  const w = words[lang];
  return stands ? w.drop : w.assume(assumedName(scene));
}

/** The name the scene lets a learner suppose, as the scene gives it. */
export const assumedName = (scene: Pick<Scene, "who" | "assume">): string =>
  scene.who.find((m) => m.id === scene.assume)?.name ?? "";

/**
 * What the panel says after a tap, on the line under it: that a slot is chosen and which group's
 * member of the row of options goes there, that a place is to be tapped for the name supposed, why
 * the item tapped goes in no slot, that a slot comes first, why the rules refused its move, by
 * their reason, or nothing. A move that would shift the name supposed is sent to the button that
 * takes the supposition back only where the panel lays it; where a step hides it, to the other places.
 */
export function tapSaid(
  tap: { readonly said?: "picked" | "words" | "given" | "first" | "assume" },
  scene: Pick<Scene, "boxGroup" | "who" | "assume">,
  refused: string | undefined,
  lang: Language,
  button = true,
): string {
  const w = words[lang];
  const box = scene.boxGroup;
  if (refused === "assumed") return button ? w.stands : w.stays(assumedName(scene));
  if (refused !== undefined) return w.refused;
  if (tap.said === "assume") return w.assumePlace(assumedName(scene));
  if (tap.said === "picked") return box === "what" ? w.pickedThing : w.pickedName;
  if (tap.said === "words") return w.words;
  if (tap.said === "first") return w.first;
  return tap.said === "given" ? w.taken : "";
}
