// The words of a train that passes a bridge or a post in the text language: the panel's name, the
// button of a second and the heads of the log, the names of the parts, the train's pace, the way of
// its front, and that it is off already. A language it lacks falls back to English.
import { FRONT } from "../../kinds/moves/parts.js";
import type { Train } from "../../kinds/moves/train.js";
import type { Long } from "../../kinds/moves/trainScene.js";
import type { Language } from "../line/text.js";

const words = {
  en: {
    train: "train",
    bridge: "bridge",
    post: "post",
    lengths: { train: "length of the train", bridge: "length of the bridge" },
    place: "place",
    button: "+1 second",
    time: "s",
    front: "train went",
    over: {
      panel: "A train, a bridge and a log of the seconds.",
      rest: "not off yet",
      off: "The whole train is off the bridge.",
    },
    past: {
      panel: "A train, a post and a log of the seconds.",
      rest: "not past yet",
      off: "The whole train is past the post.",
    },
  },
  ru: {
    train: "поезд",
    bridge: "мост",
    post: "столб",
    lengths: { train: "длина поезда", bridge: "длина моста" },
    place: "место",
    button: "+1 секунда",
    time: "с",
    front: "поезд прошёл",
    over: {
      panel: "Поезд, мост и запись по секундам.",
      rest: "ещё не сошло",
      off: "Весь поезд уже сошёл с моста.",
    },
    past: {
      panel: "Поезд, столб и запись по секундам.",
      rest: "ещё не прошло",
      off: "Весь поезд уже прошёл мимо столба.",
    },
  },
} as const;

/** The words of a train, those of the bridge or of the post by what it passes. */
export const trainSaid = ({ bridge }: Train, lang: Language) => ({
  ...words[lang],
  ...words[lang][bridge === null ? "past" : "over"],
});

/** The head of a column of the log: how far the front has gone, or how much is not off yet. */
export const headSaid = (train: Train, column: string, lang: Language): string =>
  trainSaid(train, lang)[column === FRONT ? "front" : "rest"];

/** Metres: "90 m", «90 м»; a question mark for a length asked. */
export const metres = (n: number | "?", lang: Language): string =>
  `${n} ${lang === "ru" ? "м" : "m"}`;

/** The train's pace: "Train: 30 m each second →". */
export const trainPace = ({ speed }: Train, lang: Language): string =>
  lang === "ru"
    ? `Поезд: ${metres(speed, lang)} в секунду →`
    : `Train: ${metres(speed, lang)} each second →`;

/**
 * The front's whole way, the bridge's length and the train's own: "180 + 90 = 270 m", a length asked
 * as "?"; past a post the train's own alone, "80 m".
 */
export function waySaid({ length, bridge }: Train, lang: Language, asked: readonly Long[]): string {
  const own = asked.includes("train") ? "?" : length;
  if (bridge === null) return metres(own, lang);
  return `${asked.includes("bridge") ? "?" : bridge} + ${own} = ${metres(bridge + length, lang)}`;
}
