// The words of the panel of moves in the text language: the panel's name in each mode and what its
// keys do; what the panel writes — litres, metres, a mover's pace, the button of a minute, the heads
// of the log, what a minute does to the gap —; the parts' labels for a screen reader and the log of
// calls; what the panel says as a tap chooses where the water comes from, as a line comes that the
// log held already, and as a move leaves the moves told; and why the rules refused a tap. A
// language it lacks falls back to English.
import type { Line, Water } from "../../kinds/moves/jugs.js";
import type { Mover, Way } from "../../kinds/moves/road.js";
import type { JugScene, MoverPicture } from "../../kinds/moves/scene.js";
import { type Language, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    jugs: "Jugs of water and a log of the moves.",
    ways: "Two ways to pour, side by side.",
    road: "Two on a road and a log of the minutes.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    tap: "tap",
    sink: "sink",
    gap: "between them",
    button: "+1 minute",
    log: "log of the moves",
    chosen: "chosen",
    answer: "answer",
    next: "next",
    move: "move",
    minute: "min",
    line: "line",
    number: "#",
    fillWhich: "Which jug to fill? Tap it.",
    pourWhere: "Where to pour it? Tap a jug or the sink.",
    pourInto: "Which jug to pour it into? Tap it.",
    fillIt: "Tap the water tap to fill it.",
    emptyIt: "Tap the sink to empty it.",
    fillOrEmpty: "Fill it at the tap or empty it at the sink.",
    chooseFirst: "First tap the jug to empty.",
    otherMove: "The list has another move here. Undo takes you back.",
  },
  ru: {
    jugs: "Кувшины с водой и запись ходов.",
    ways: "Два способа переливать, рядом.",
    road: "Двое на дороге и запись по минутам.",
    keys: "Стрелки ведут по тому, чего можно коснуться; Enter или пробел касается.",
    tap: "кран",
    sink: "раковина",
    gap: "между ними",
    button: "+1 минута",
    log: "запись ходов",
    chosen: "выбрано",
    answer: "ответ",
    next: "дальше",
    move: "ход",
    minute: "мин",
    line: "строка",
    number: "№",
    fillWhich: "Какой кувшин наполнить? Нажми на него.",
    pourWhere: "Куда вылить? Нажми на кувшин или на раковину.",
    pourInto: "В какой кувшин перелить? Нажми на него.",
    fillIt: "Чтобы наполнить, нажми на кран.",
    emptyIt: "Чтобы вылить, нажми на раковину.",
    fillOrEmpty: "Наполнить — кран, вылить — раковина.",
    chooseFirst: "Сначала нажми на кувшин, который надо вылить.",
    otherMove: "В списке здесь другой ход. «Отменить» вернёт назад.",
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** Why the rules refused a tap, by their code; nothing for a code no tap brings. */
const refusals: Readonly<Record<Language, Readonly<Record<string, string>>>> = {
  en: {
    empty: "This jug is empty.",
    full: "This jug is full.",
    met: "They are together already.",
    "road-ends": "The road ends here.",
    "too-long": "That is a whole hour already.",
  },
  ru: {
    empty: "Этот кувшин пустой.",
    full: "Этот кувшин полный.",
    met: "Они уже вместе.",
    "road-ends": "Дорога здесь кончается.",
    "too-long": "Прошёл уже целый час.",
  },
};

export const refusalSaid = (reason: string, lang: Language): string => refusals[lang][reason] ?? "";

/** That the line just written stands in the log already, by its number. */
export const repeatedSaid = (line: number, lang: Language): string =>
  lang === "ru" ? `Такая строка уже есть: № ${line}.` : `The log has this line already: #${line}.`;

/** What to tap next once a jug is chosen first, by the moves the scene plays. */
export function jugFirstSaid(scene: JugScene, lang: Language): string {
  const w = words[lang];
  const plays = (name: JugScene["moves"][number]) => scene.moves.includes(name);
  if (plays("pour")) return plays("empty") ? w.pourWhere : w.pourInto;
  if (!plays("empty")) return w.fillIt;
  return plays("fill") ? w.fillOrEmpty : w.emptyIt;
}

/** The words a tap on jugs may bring, each a room the line under the panel keeps. */
export const jugWords = (scene: JugScene, lang: Language): readonly string[] => {
  const w = words[lang];
  const empties = scene.moves.includes("empty");
  return [
    ...(scene.moves.includes("fill") ? [w.fillWhich] : []),
    jugFirstSaid(scene, lang),
    ...(empties ? [w.chooseFirst] : []),
    ...(scene.goal?.asks === "after" ? [w.otherMove] : [repeatedSaid(88, lang)]),
    ...[refusalSaid("empty", lang), refusalSaid("full", lang)],
  ];
};

/** The words a tap on the button of a minute may bring. */
export const roadWords = (lang: Language): readonly string[] =>
  ["met", "road-ends", "too-long"].map((reason) => refusalSaid(reason, lang));

/** An amount of water: "5 L", «5 л». */
export const litres = (n: number, lang: Language): string => (lang === "ru" ? `${n} л` : `${n} L`);

/** A length: "72 m", «72 м». */
export const metres = (n: number, lang: Language): string => (lang === "ru" ? `${n} м` : `${n} m`);

/** What a jug takes, after its name where the scene gives one: "A · 7 L". */
export const takesSaid = (jug: JugScene["jugs"][number], lang: Language): string =>
  [...(jug.label === null ? [] : [jug.label]), litres(jug.capacity, lang)].join(" · ");

/** A jug for a screen reader: "3 L jug", "jug A, 7 L". */
export function jugLabel(jug: JugScene["jugs"][number], lang: Language): string {
  const takes = litres(jug.capacity, lang);
  if (lang === "ru")
    return jug.label === null ? `кувшин ${takes}` : `кувшин ${jug.label}, ${takes}`;
  return jug.label === null ? `${takes} jug` : `jug ${jug.label}, ${takes}`;
}

/** A mover's name with a capital: its own, or its picture's. */
export function moverName(mover: Mover<MoverPicture>, lang: Language): string {
  const name = mover.name ?? thingName({ picture: mover.picture }, lang);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const arrows: Readonly<Record<Way, string>> = { left: "←", right: "→" };

/** A mover's name, pace and side, and how much later it sets out: "Dog: 7 m a minute →". */
export function paceSaid(mover: Mover<MoverPicture>, lang: Language): string {
  const pace = lang === "ru" ? "в минуту" : "a minute";
  const late = lang === "ru" ? `, ждёт ${mover.waits} мин` : `, waits ${mover.waits} min`;
  const main = `${moverName(mover, lang)}: ${metres(mover.speed, lang)} ${pace}`;
  return `${main}${mover.waits === 0 ? "" : late} ${arrows[mover.goes]}`;
}

/** What a minute does to the gap: the metres each goes that change it, and how it changes. */
export interface Minute {
  readonly by: number;
  readonly how: "closer" | "farther" | "same";
  /** The paces, the greater first where they are taken from each other; one where the other waits. */
  readonly paces: readonly number[];
  readonly joined: "+" | "−";
}

/** What a minute does, in the words the tutor's showing writes: "Closer by 7 + 5 = 12 m". */
export function minuteSaid({ by, how, paces, joined }: Minute, lang: Language): string {
  const starts = {
    en: { closer: "Closer by", farther: "Farther by", same: "As far:" },
    ru: { closer: "Ближе на", farther: "Дальше на", same: "Так же далеко:" },
  }[lang][how];
  const sum = paces.length > 1 ? `${paces.join(` ${joined} `)} = ` : "";
  const each = lang === "ru" ? "за минуту" : "a minute";
  return `${starts} ${sum}${metres(by, lang)}${how === "same" ? "" : ` ${each}`}`;
}

/** A move of water for a screen reader: "tap to 8 L jug", «кувшин 8 л → кувшин 3 л». */
export function moveSaid(scene: JugScene, move: Water, lang: Language): string {
  const jug = (id: string): string => {
    const found = scene.jugs.find((j) => j.id === id);
    return found === undefined ? id : jugLabel(found, lang);
  };
  const w = words[lang];
  if ("fill" in move) return `${w.tap} → ${jug(move.fill)}`;
  if ("empty" in move) return `${jug(move.empty)} → ${w.sink}`;
  return `${jug(move.pour.from)} → ${jug(move.pour.to)}`;
}

/** The numbers of a line for a screen reader, each with its unit. */
export const cellsSaid = (cells: Line, unit: "L" | "m", lang: Language): string =>
  cells.map((n) => (unit === "L" ? litres(n, lang) : metres(n, lang))).join(", ");
