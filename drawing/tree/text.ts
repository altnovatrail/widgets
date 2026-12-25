// The words of the panel of tree in the text language: the panel's name and what its keys do; the
// parts' labels for a screen reader and the log of calls — the root, a node by its branch, "car,
// drum", a leaf joined as the same way as one above, a leaf's tick cell, a group of the choices by
// its label or its place, an option by its label and the things its picture shows — and what a part
// shows of a state and of the solver's showings: a way numbered, a leaf struck out, the answer; of
// coins, a holder by its label, or by its look and its letter, a coin by its value or as hidden, a
// value tried on the hidden coins, a good's tag by its price, a kind of the strip, the tray and its
// slots, the button that keeps its payment, the table of the ways and its lines, by the coins of
// each kind; and, under the panel, why the rules kept no payment. A label and a friend's name are
// said as the scene gives them. A language it lacks falls back to English.

import { type Coin, HIDDEN, type Holder } from "../../kinds/tree/coins.js";
import type { Thing } from "../../kinds/tree/scene.js";
import type { Line } from "../../kinds/tree/table.js";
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
    holders: { hand: "hand", purse: "purse", piggy: "piggy bank", none: "coins" },
    hidden: "hidden",
    taken: "taken",
    guess: "guess",
    price: "price",
    kind: "kind",
    tray: "tray",
    empty: "empty",
    counted: "counted",
    countedTo: "counted on to",
    keep: "Keep this way",
    table: "table of ways",
    payment: "way",
    lacking: "not there",
    refused: {
      "not-price": "That is not the price. Count the tray again.",
      kept: "This way is in the table already.",
    },
  },
  ru: {
    panel: "Дерево вариантов.",
    coins: "Монеты.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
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
    holders: { hand: "рука", purse: "кошелёк", piggy: "копилка", none: "монеты" },
    hidden: "скрыта",
    taken: "взята",
    guess: "догадка",
    price: "цена",
    kind: "вид",
    tray: "лоток",
    empty: "пусто",
    counted: "счёт",
    countedTo: "досчитано до",
    keep: "Записать способ",
    table: "таблица способов",
    payment: "способ",
    lacking: "такой монеты нет",
    refused: {
      "not-price": "Это не цена. Пересчитай лоток.",
      kept: "Такой способ уже записан.",
    },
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

/**
 * Each holder's words, by its ID: its label where the scene gives one, else its look, with its
 * letter where its ID is one, "hand A"; where two or more holders of a look have neither, each with
 * its place among them, "hand 1", "hand 2", so no two read alike.
 */
export function holderLabels(holders: readonly Holder[], lang: Language): Map<string, string> {
  const bare = (h: Holder): boolean => h.label === null && !/^[A-Z]$/.test(h.id);
  const labels = new Map<string, string>();
  for (const holder of holders) {
    const look = words[lang].holders[holder.look];
    const kin = holders.filter((h) => h.look === holder.look && bare(h));
    if (holder.label !== null) labels.set(holder.id, holder.label);
    else if (!bare(holder)) labels.set(holder.id, `${look} ${holder.id}`);
    else labels.set(holder.id, kin.length > 1 ? `${look} ${kin.indexOf(holder) + 1}` : look);
  }
  return labels;
}

/** A coin: its value, or "hidden". */
export const coinLabel = (coin: Coin, lang: Language): string =>
  coin === HIDDEN ? words[lang].hidden : String(coin);

/** A good's tag, "price 8". */
export const priceLabel = (price: number, lang: Language): string =>
  `${words[lang].price} ${price}`;

/** A slot of a tray counted on from the price, the money counted on to it: "counted on to 38". */
export const countLabel = (money: number, lang: Language): string =>
  `${words[lang].countedTo} ${money}`;

/** A slot whose coin of a line supposed the holders lack. */
export const lackingLabel = (lang: Language): string => words[lang].lacking;

/** A line of the table by its place, "way 2". */
export const wayLabel = (n: number, lang: Language): string => `${words[lang].payment} ${n}`;

/** What a line of the table holds: how many of each kind, "10: 3, 5: 2", or that it is empty. */
export const wayLook = (
  kinds: readonly number[],
  line: Line | undefined,
  lang: Language,
): string =>
  line === undefined ? words[lang].empty : line.map((n, i) => `${kinds[i]}: ${n}`).join(", ");

/** Why the rules kept no payment, by the reason; none for a reason no tap brings. */
export const keepRefused = (reason: string, lang: Language): string => {
  const said = words[lang].refused;
  return reason === "not-price" || reason === "kept" ? said[reason] : "";
};

/** Every word a tap on the button may bring under the panel, whose room is kept from the start. */
export const keepWords = (lang: Language): readonly string[] => Object.values(words[lang].refused);

/** A kind of the strip, "kind 5". */
export const kindLabel = (value: number, lang: Language): string => `${words[lang].kind} ${value}`;

/**
 * What a coin or a slot says of the solver's showings of coins, after what the state says: the
 * money counted on to it, "counted 12"; a value or a way it shows as the answer, "answer 5"; a part
 * ringed, "answer"; each that holds, in that order.
 */
export const coinsShownLook = (
  shown: {
    readonly counted: number | undefined;
    readonly value: number | string | undefined;
    readonly answer: boolean;
  },
  lang: Language,
): string =>
  [
    shown.counted === undefined ? "" : `${words[lang].counted} ${shown.counted}`,
    shown.value === undefined ? "" : `${words[lang].answer} ${shown.value}`,
    shown.answer ? words[lang].answer : "",
  ]
    .filter((said) => said !== "")
    .join(", ");

/** What the hidden coins show of a value tried on them, "guess 2". */
export const guessLabel = (value: number, lang: Language): string =>
  `${words[lang].guess} ${value}`;
