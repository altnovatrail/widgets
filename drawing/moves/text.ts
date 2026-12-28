// The words of the panel of moves in the text language: the panel's name in each mode and what its
// keys do; what the panel writes — litres, metres or kilometres, a mover's pace, the button of a
// minute or an hour, the heads
// of the log, what a minute does to the gap —; the parts' labels for a screen reader and the log of
// calls; what the panel says as a tap chooses where the water comes from, as a line comes that the
// log held already, and as a move leaves the moves told; and why the rules refused a tap. A
// language it lacks falls back to English.
import type { Line, Water } from "../../kinds/moves/jugs.js";
import type { Mover, Unit, Way } from "../../kinds/moves/road.js";
import type { JugScene, MoverPicture, RoadScene } from "../../kinds/moves/scene.js";
import { type Language, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    jugs: "Jugs of water and a log of the moves.",
    ways: "Two ways to pour, side by side.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    tap: "tap",
    sink: "sink",
    gap: "between them",
    change: "what it did to the way between them",
    clock: "time",
    riddle: "Two on a road and numbers to choose among.",
    numberKeys: "Arrows move among the numbers; Enter or Space chooses one.",
    log: "log of the moves",
    chosen: "chosen",
    answer: "answer",
    next: "next",
    move: "move",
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
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    tap: "кран",
    sink: "раковина",
    gap: "между ними",
    change: "как изменилось расстояние между ними",
    clock: "время",
    riddle: "Двое на дороге и числа на выбор.",
    numberKeys: "Стрелки ведут по числам; Enter или пробел выбирает число.",
    log: "запись ходов",
    chosen: "выбрано",
    answer: "ответ",
    next: "дальше",
    move: "ход",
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

/** What the panel says where the scene names what holds the water: a bucket among it is no jug. */
const vessels = {
  en: {
    fillWhich: "What to fill? Tap it.",
    pourWhere: "Where to pour it? Tap there.",
    pourInto: "Where to pour it? Tap there.",
    chooseFirst: "First tap what to empty.",
    empty: "Nothing is in it.",
    full: "It is full.",
  },
  ru: {
    fillWhich: "Что наполнить? Нажми туда.",
    pourWhere: "Куда вылить? Нажми туда.",
    pourInto: "Куда перелить? Нажми туда.",
    chooseFirst: "Сначала нажми на то, что надо вылить.",
    empty: "Здесь пусто.",
    full: "Здесь уже полно.",
  },
} as const;

/** The words of a scene of jugs, "jug" said only where none has a name of its own. */
export const jugsSaid = (scene: JugScene, lang: Language) =>
  scene.jugs.every(({ label }) => label === null)
    ? { ...words[lang], ...refusals[lang] }
    : { ...words[lang], ...vessels[lang] };

/** What a road is told in, in words: its length, its time and the hour that ends the count. */
interface Told {
  readonly road: string;
  readonly length: string;
  /** A pace's time and a change's, after the metres. */
  readonly pace: string;
  readonly change: string;
  /** The time of one move, after what it did to the gap. */
  readonly each: string;
  readonly button: string;
  /** The head of the log's column of times, and a time waited. */
  readonly time: string;
  readonly tooLong: string;
}

const told: Readonly<Record<Language, Readonly<Record<Unit, Told>>>> = {
  en: {
    m: {
      road: "Two on a road and a log of the minutes.",
      length: "m",
      pace: "each minute",
      change: "each minute",
      each: "in a minute",
      button: "+1 minute",
      time: "min",
      tooLong: "That is a whole hour already.",
    },
    km: {
      road: "Two on a road and a log of the hours.",
      length: "km",
      pace: "each hour",
      change: "each hour",
      each: "in an hour",
      button: "+1 hour",
      time: "h",
      tooLong: "That is 60 hours already.",
    },
  },
  ru: {
    m: {
      road: "Двое на дороге и запись по минутам.",
      length: "м",
      pace: "в минуту",
      change: "за минуту",
      each: "за минуту",
      button: "+1 минута",
      time: "мин",
      tooLong: "Прошёл уже целый час.",
    },
    km: {
      road: "Двое на дороге и запись по часам.",
      length: "км",
      pace: "в час",
      change: "за час",
      each: "за час",
      button: "+1 час",
      time: "ч",
      tooLong: "Прошло уже 60 часов.",
    },
  },
};

/** The words of a road by what it is told in. */
export const roadSaid = (unit: Unit, lang: Language): Told => told[lang][unit];

/** Why the rules refused a tap, by their code; nothing for a code no tap brings. */
const refusals = {
  en: {
    empty: "This jug is empty.",
    full: "This jug is full.",
    met: "They are together already.",
    "road-ends": "The road ends here.",
  },
  ru: {
    empty: "Этот кувшин пустой.",
    full: "Этот кувшин полный.",
    met: "Они уже вместе.",
    "road-ends": "Дорога здесь кончается.",
  },
} as const;

/** What the line under the panel says of a refusal: of a road by what it is told in. */
export function refusalSaid(scene: JugScene | RoadScene, reason: string, lang: Language): string {
  if (scene.mode === "road") return roadRefusal(scene.unit, reason, lang);
  const w = jugsSaid(scene, lang);
  return reason === "empty" || reason === "full" ? w[reason] : "";
}

function roadRefusal(unit: Unit, reason: string, lang: Language): string {
  if (reason === "too-long") return roadSaid(unit, lang).tooLong;
  return reason === "met" || reason === "road-ends" ? refusals[lang][reason] : "";
}

/**
 * That the line just written stands in the log already, by its number; or, once the log has pushed
 * that line out of sight, that it was there: a child told that it is would look for it in vain.
 */
export function repeatedSaid(line: number, gone: boolean, lang: Language): string {
  if (lang === "ru") return `Такая строка уже ${gone ? "была" : "есть"}: № ${line}.`;
  return gone
    ? `The log had this line before: #${line}.`
    : `The log has this line already: #${line}.`;
}

/** What to tap next once a jug is chosen first, by the moves the scene plays. */
export function jugFirstSaid(scene: JugScene, lang: Language): string {
  const w = jugsSaid(scene, lang);
  const plays = (name: JugScene["moves"][number]) => scene.moves.includes(name);
  if (plays("pour")) return plays("empty") ? w.pourWhere : w.pourInto;
  if (!plays("empty")) return w.fillIt;
  return plays("fill") ? w.fillOrEmpty : w.emptyIt;
}

/** The words a tap on jugs may bring, each a room the line under the panel keeps. */
export const jugWords = (scene: JugScene, lang: Language): readonly string[] => {
  const w = jugsSaid(scene, lang);
  const empties = scene.moves.includes("empty");
  return [
    ...(scene.moves.includes("fill") ? [w.fillWhich] : []),
    jugFirstSaid(scene, lang),
    ...(empties ? [w.chooseFirst] : []),
    ...(scene.goal?.asks === "after" ? [w.otherMove] : [repeatedSaid(88, false, lang)]),
    ...[w.empty, w.full],
  ];
};

/** The words a tap on the button of a minute may bring. */
export const roadWords = (unit: Unit, lang: Language): readonly string[] =>
  ["met", "road-ends", "too-long"].map((reason) => roadRefusal(unit, reason, lang));

/** An amount of water: "5 L", «5 л». */
export const litres = (n: number, lang: Language): string => (lang === "ru" ? `${n} л` : `${n} L`);

/** A length on a road: "72 m", «72 м», "420 km". */
export const lengthSaid = (n: number, unit: Unit, lang: Language): string =>
  `${n} ${roadSaid(unit, lang).length}`;

/** What a jug takes, after its name where the scene gives one: "A · 7 L". */
export const takesSaid = (jug: JugScene["jugs"][number], lang: Language): string =>
  [...(jug.label === null ? [] : [jug.label]), litres(jug.capacity, lang)].join(" · ");

/** A jug for a screen reader: "3 L jug"; by its name, which may be no jug's, "bucket, 10 L". */
export function jugLabel(jug: JugScene["jugs"][number], lang: Language): string {
  const takes = litres(jug.capacity, lang);
  if (jug.label !== null) return `${jug.label}, ${takes}`;
  return lang === "ru" ? `кувшин ${takes}` : `${takes} jug`;
}

/** A mover's name with a capital: its own, or its picture's. */
export function moverName(mover: Mover<MoverPicture>, lang: Language): string {
  const name = mover.name ?? thingName({ picture: mover.picture }, lang);
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * A mover's name for a screen reader, with the letter of the road's end it stands at first, which
 * the panel draws there: "Bus, from A", «Автобус, из А».
 */
export function moverLabel(
  mover: Mover<MoverPicture>,
  { road, letters }: Pick<RoadScene, "road" | "letters">,
  lang: Language,
): string {
  const letter = letters[[0, road.length].indexOf(mover.at)];
  const from = letter === undefined ? "" : `, ${lang === "ru" ? "из" : "from"} ${letter}`;
  return moverName(mover, lang) + from;
}

const arrows: Readonly<Record<Way, string>> = { left: "←", right: "→" };

/** The minutes of an hour, and the hours of a day. */
const HOUR = 60;
const DAY = 24;

/** A minute or an hour of a road by its clock, "7:00" or "7:05"; its number where it has none. */
export function timeSaid({ clock, unit }: Pick<RoadScene, "clock" | "unit">, n: number): string {
  if (clock === null) return String(n);
  const at = clock * HOUR + (unit === "km" ? n * HOUR : n);
  return `${Math.floor(at / HOUR) % DAY}:${String(at % HOUR).padStart(2, "0")}`;
}

/** What the last minute did to the gap: "30 km less in an hour". */
export function changeSaid(by: number, unit: Unit, lang: Language): string {
  const { each } = roadSaid(unit, lang);
  if (by === 0) return lang === "ru" ? `столько же ${each}` : `as far as before ${each}`;
  const length = lengthSaid(Math.abs(by), unit, lang);
  if (lang === "ru") return `на ${length} ${by < 0 ? "меньше" : "больше"} ${each}`;
  return `${length} ${by < 0 ? "less" : "more"} ${each}`;
}

/**
 * A mover's name, pace and side, and how much later it sets out: "Dog: 7 m each minute →"; on a road
 * with a clock when each sets out, "from 8:00".
 */
export function paceSaid(
  mover: Mover<MoverPicture>,
  road: Pick<RoadScene, "clock" | "unit">,
  lang: Language,
): string {
  const { unit } = road;
  const { pace, time } = roadSaid(unit, lang);
  const main = `${moverName(mover, lang)}: ${lengthSaid(mover.speed, unit, lang)} ${pace}`;
  if (road.clock !== null) {
    const from = `${lang === "ru" ? "с" : "from"} ${timeSaid(road, mover.waits)}`;
    return `${main}, ${from} ${arrows[mover.goes]}`;
  }
  const late = `, ${lang === "ru" ? "ждёт" : "waits"} ${mover.waits} ${time}`;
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

/**
 * What a minute does, in the words the tutor's showing writes: "Closer by 7 + 5 = 12 m each minute".
 */
export function minuteSaid({ by, how, paces, joined }: Minute, unit: Unit, lang: Language): string {
  const starts = {
    en: { closer: "Closer by", farther: "Farther by", same: "As far:" },
    ru: { closer: "Ближе на", farther: "Дальше на", same: "Так же далеко:" },
  }[lang][how];
  const sum = paces.length > 1 ? `${paces.join(` ${joined} `)} = ` : "";
  const { change } = roadSaid(unit, lang);
  return `${starts} ${sum}${lengthSaid(by, unit, lang)}${how === "same" ? "" : ` ${change}`}`;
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
export const cellsSaid = (cells: Line, unit: "L" | Unit, lang: Language): string =>
  cells.map((n) => (unit === "L" ? litres(n, lang) : lengthSaid(n, unit, lang))).join(", ");
