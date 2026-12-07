// The words of the panel of tree in the interface language: the panel's name and what its keys do;
// the parts' labels for a screen reader and the log of calls — the root, a node by its branch,
// "car, drum", a leaf joined as the same way as one above, a leaf's tick cell, a group of the
// choices by its label or its place, an option by its label and the things its picture shows — and
// what a part shows of a state and of the solver's showings: a way numbered, a leaf struck out, the
// answer. A label and a friend's name are said as the scene gives them. A language it lacks falls
// back to English.

import type { Thing } from "../../kinds/tree/scene.js";
import { type Language, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    panel: "A tree of ways.",
    coins: "Coins.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    root: "root",
    grown: "grown",
    chosen: "chosen",
    group: "the group",
    level: "choice",
    same: "same as",
    tick: "tick cell",
    way: "way",
    struck: "struck out",
    answer: "answer",
  },
  ru: {
    panel: "Дерево вариантов.",
    coins: "Монеты.",
    keys: "Стрелки ведут по тому, чего можно коснуться; Enter или пробел касается.",
    root: "корень",
    grown: "раскрыт",
    chosen: "выбран",
    group: "группа",
    level: "выбор",
    same: "то же, что",
    tick: "клетка для отметки",
    way: "вариант",
    struck: "вычеркнут",
    answer: "ответ",
  },
} as const;

export const said = (lang: Language) => words[lang];

/** A thing's name: a friend's as the scene gives it, else as the line's set names its look. */
export function treeThingName(thing: Thing, lang: Language): string {
  if ("picture" in thing) return thing.name ?? thingName({ picture: thing.picture }, lang);
  if ("name" in thing) return thing.name;
  return thingName(thing, lang);
}

/** A branch by its things' names from the root: "car, drum". */
export const branchLabel = (
  things: ReadonlyMap<string, Thing>,
  branch: readonly string[],
  lang: Language,
): string => branch.map((id) => treeThingName(things.get(id) as Thing, lang)).join(", ");

/** A leaf that repeats a way, by the leaf above it: "same as Ada, Bo". */
export const sameLabel = (repeats: string, lang: Language): string =>
  `${words[lang].same} ${repeats}`;

/** A leaf's tick cell: "tick cell: car, drum". */
export const tickLabel = (branch: string, lang: Language): string =>
  `${words[lang].tick}: ${branch}`;

/** A group of the choices: its label where the scene gives one, else "choice 1" or "the group". */
export const groupLabel = (
  group: { readonly id: string; readonly n: number; readonly label: string | null },
  lang: Language,
): string => {
  if (group.label !== null) return group.label;
  return group.id === "group" ? words[lang].group : `${words[lang].level} ${group.n}`;
};

/** An option: its label, and the things its picture shows where it shows some, "E: bus, dog". */
export const optionLabel = (
  things: ReadonlyMap<string, Thing>,
  option: { readonly label: string; readonly things?: readonly string[] },
  lang: Language,
): string =>
  option.things === undefined
    ? option.label
    : `${option.label}: ${branchLabel(things, option.things, lang)}`;

/**
 * What a part says of the solver's showings, after what the state says: a way numbered "way 3", a
 * leaf struck out "struck out", a part ringed "answer"; each that holds, in that order.
 */
export const shownLook = (
  shown: { readonly way: number | undefined; readonly struck: boolean; readonly answer: boolean },
  lang: Language,
): string =>
  [
    shown.way === undefined ? "" : `${words[lang].way} ${shown.way}`,
    shown.struck ? words[lang].struck : "",
    shown.answer ? words[lang].answer : "",
  ]
    .filter((said) => said !== "")
    .join(", ");
