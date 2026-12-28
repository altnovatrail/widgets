// The words of the panel of tree in its two modes of places and of matches, in the text language:
// the panel's name, the buttons, what the table of matches writes on itself, and the parts' labels
// and looks for a screen reader and the log of calls. A place's label and a team's name are said as
// the scene gives them. A language it lacks falls back to English.

import type { Thing } from "../../kinds/tree/scene.js";
import { type Language, treeThingName } from "./text.js";

const words = {
  en: {
    places: "Places filled one after another.",
    matches: "A table of matches.",
    open: "Open the next place",
    same: "Frame one set",
    unframe: "Take the frame off",
    place: "place",
    choices: "choices",
    closed: "not open yet",
    alike: "all the other branches are alike",
    gone: "used up",
    taken: "taken",
    set: "one set in every order",
    framed: "framed as one",
    apart: "each on its own",
    order: "order",
    all: "All together",
    points: "points",
    told: "given",
    draws: "Draws",
    win: "win",
    draw: "draw",
    loss: "loss",
    unplayed: "no result",
    asked: "asked",
    unmet: "not as given",
    way: "way",
  },
  ru: {
    places: "Места, которые заполняют одно за другим.",
    matches: "Таблица матчей.",
    open: "Открыть следующее место",
    same: "Обвести один набор",
    unframe: "Убрать рамку",
    place: "место",
    choices: "вариантов",
    closed: "ещё не открыто",
    alike: "остальные ветки такие же",
    gone: "уже занято",
    taken: "взято",
    set: "один набор в любом порядке",
    framed: "обведён как один",
    apart: "каждый сам по себе",
    order: "порядок",
    all: "Все вместе",
    points: "очки",
    told: "дано",
    draws: "Ничьих",
    win: "победа",
    draw: "ничья",
    loss: "поражение",
    unplayed: "нет результата",
    asked: "спрашивают",
    unmet: "не так, как дано",
    way: "вариант",
  },
} as const;

export const boardWords = (lang: Language) => words[lang];

/** Every text a button of the places may show, in either language, whose room is kept. */
export const buttonTexts: readonly string[] = Object.values(words).flatMap((w) => [
  w.open,
  w.same,
  w.unframe,
]);

/** A place by its label, or by its number: "First stripe", "place 2". */
export const placeLabel = (n: number, label: string | null, lang: Language): string =>
  label ?? `${words[lang].place} ${n}`;

/** A choice of a place: its thing's name, or its number. */
export const choiceLabel = (
  things: ReadonlyMap<string, Thing>,
  choice: string,
  lang: Language,
): string => {
  const thing = things.get(choice);
  return thing === undefined ? choice : treeThingName(thing, lang);
};

/** What a screen reader hears of several things said, each that holds, by commas. */
export const saidOf = (...said: readonly (string | false)[]): string =>
  said.filter((one) => one !== false && one !== "").join(", ");
