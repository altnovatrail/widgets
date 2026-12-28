// The words of a train that passes a bridge or a post, a tunnel, a tree or another train, in the
// text language: the panel's name, the button of a second and the heads of the log, the names of
// the parts, the train's pace, the way of its front, and that it is off already. A language it
// lacks falls back to English.
import { FRONT, OTHER } from "../../kinds/moves/parts.js";
import { type Other, type Train, wayOf } from "../../kinds/moves/train.js";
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
    one: "1st went",
    two: "2nd went",
    others: {
      left: {
        name: "the other train",
        long: "length of the other train",
        panel: "Two trains towards each other and a log of the seconds.",
        riddle: "Two trains towards each other and numbers to choose among.",
        rest: "together",
        off: "The trains have passed each other.",
      },
      right: {
        name: "the other train",
        long: "length of the other train",
        panel: "A train passing a slower one and a log of the seconds.",
        riddle: "A train passing a slower one and numbers to choose among.",
        rest: "farther by",
        off: "The whole train is past the other.",
      },
    },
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
    one: "1-й прошёл",
    two: "2-й прошёл",
    others: {
      left: {
        name: "второй поезд",
        long: "длина второго поезда",
        panel: "Два поезда навстречу друг другу и запись по секундам.",
        riddle: "Два поезда навстречу друг другу и числа на выбор.",
        rest: "вместе",
        off: "Поезда уже разъехались.",
      },
      right: {
        name: "второй поезд",
        long: "длина второго поезда",
        panel: "Поезд обгоняет другой и запись по секундам.",
        riddle: "Поезд обгоняет другой и числа на выбор.",
        rest: "дальше на",
        off: "Поезд уже обогнал другой целиком.",
      },
    },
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
 * task gives it, "bridge A–B", or beside another train that one's, by the way it goes; and the names
 * of the lengths.
 */
export function trainSaid(
  { look, letters, other }: Pick<Train, "look" | "letters" | "other">,
  lang: Language,
) {
  const { looks, others, own, ...all } = words[lang];
  const { name, long, ...by } = other === null ? looks[look] : others[other.goes];
  const passed = letters.length === 0 ? name : `${name} ${letters.join("–")}`;
  return { ...all, ...by, passed, lengths: { train: own, bridge: long, other: long } };
}

/**
 * The head of a column of the log: how far the front has gone, or how much is not off yet; beside
 * another train how far each has gone, and how much of the two is past the other.
 */
export function headSaid(train: Train, column: string, lang: Language): string {
  const w = trainSaid(train, lang);
  if (column === FRONT) return train.other === null ? w.front : w.one;
  return column === OTHER ? w.two : w.rest;
}

/** Metres: "90 m", «90 м»; a question mark for a length asked. */
export const metres = (n: number | "?", lang: Language): string =>
  `${n} ${lang === "ru" ? "м" : "m"}`;

/**
 * The train's pace: "Train: 30 m each second →"; of two, "1st train: 20 m each second →", and the
 * other's, "2nd train: 30 m each second ←".
 */
export function trainPace(
  { speed, other }: Pick<Train, "speed" | "other">,
  lang: Language,
): string {
  if (lang === "ru") {
    return `${other === null ? "Поезд" : "1-й поезд"}: ${metres(speed, lang)} в секунду →`;
  }
  return `${other === null ? "Train" : "1st train"}: ${metres(speed, lang)} each second →`;
}
export function otherPace({ speed, goes }: Other, lang: Language): string {
  const arrow = goes === "left" ? "←" : "→";
  return lang === "ru"
    ? `2-й поезд: ${metres(speed, lang)} в секунду ${arrow}`
    : `2nd train: ${metres(speed, lang)} each second ${arrow}`;
}

/**
 * The front's whole way, the bridge's length and the train's own: "180 + 90 = 270 m", a length asked
 * as "?"; past a post the train's own alone, "80 m"; and of two trains both lengths, the first's
 * first, "120 + 180 = 300 m".
 */
export function waySaid(train: Train, lang: Language, asked: readonly Long[]): string {
  const { length, bridge, other } = train;
  const own = asked.includes("train") ? "?" : length;
  const all = metres(wayOf(train), lang);
  if (other !== null) return `${own} + ${asked.includes("other") ? "?" : other.length} = ${all}`;
  if (bridge === null) return metres(own, lang);
  return `${asked.includes("bridge") ? "?" : bridge} + ${own} = ${all}`;
}
