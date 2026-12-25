// The words of a train that passes a bridge or a post, a tunnel or a tree, in the text language: the
// panel's name, the button of a second and the heads of the log, the names of the parts, the train's pace, the way of
// its front, and that it is off already. A language it lacks falls back to English.
import { FRONT } from "../../kinds/moves/parts.js";
import type { Train } from "../../kinds/moves/train.js";
import type { Long } from "../../kinds/moves/trainScene.js";
import type { Language } from "../line/text.js";

const words = {
  en: {
    train: "train",
    place: "place",
    button: "+1 second",
    time: "s",
    front: "train went",
    own: "length of the train",
    looks: {
      bridge: {
        name: "bridge",
        long: "length of the bridge",
        panel: "A train, a bridge and a log of the seconds.",
        riddle: "A train, a bridge and numbers to choose among.",
        rest: "not off yet",
        off: "The whole train is off the bridge.",
      },
      tunnel: {
        name: "tunnel",
        long: "length of the tunnel",
        panel: "A train, a tunnel and a log of the seconds.",
        riddle: "A train, a tunnel and numbers to choose among.",
        rest: "not out yet",
        off: "The whole train is out of the tunnel.",
      },
      post: {
        name: "post",
        long: "",
        panel: "A train, a post and a log of the seconds.",
        riddle: "A train, a post and numbers to choose among.",
        rest: "not past yet",
        off: "The whole train is past the post.",
      },
      tree: {
        name: "tree",
        long: "",
        panel: "A train, a tree and a log of the seconds.",
        riddle: "A train, a tree and numbers to choose among.",
        rest: "not past yet",
        off: "The whole train is past the tree.",
      },
    },
  },
  ru: {
    train: "поезд",
    place: "место",
    button: "+1 секунда",
    time: "с",
    front: "поезд прошёл",
    own: "длина поезда",
    looks: {
      bridge: {
        name: "мост",
        long: "длина моста",
        panel: "Поезд, мост и запись по секундам.",
        riddle: "Поезд, мост и числа на выбор.",
        rest: "ещё не сошло",
        off: "Весь поезд уже сошёл с моста.",
      },
      tunnel: {
        name: "тоннель",
        long: "длина тоннеля",
        panel: "Поезд, тоннель и запись по секундам.",
        riddle: "Поезд, тоннель и числа на выбор.",
        rest: "ещё не вышло",
        off: "Весь поезд уже вышел из тоннеля.",
      },
      post: {
        name: "столб",
        long: "",
        panel: "Поезд, столб и запись по секундам.",
        riddle: "Поезд, столб и числа на выбор.",
        rest: "ещё не прошло",
        off: "Весь поезд уже прошёл мимо столба.",
      },
      tree: {
        name: "дерево",
        long: "",
        panel: "Поезд, дерево и запись по секундам.",
        riddle: "Поезд, дерево и числа на выбор.",
        rest: "ещё не прошло",
        off: "Весь поезд уже прошёл мимо дерева.",
      },
    },
  },
} as const;

/**
 * The words of a train, those of what it passes by its look: `passed`, its name with the letters a
 * task gives it, "bridge A–B"; and the names of the two lengths.
 */
export function trainSaid({ look, letters }: Pick<Train, "look" | "letters">, lang: Language) {
  const { looks, own, ...all } = words[lang];
  const { name, long, ...by } = looks[look];
  const passed = letters.length === 0 ? name : `${name} ${letters.join("–")}`;
  return { ...all, ...by, passed, lengths: { train: own, bridge: long } };
}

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
