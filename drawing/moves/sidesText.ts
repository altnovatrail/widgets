// The words of a river and of a row of things turned over in the text language: the panel's name,
// its buttons and the heads of its logs, of a boat or of a raft; who a rider is and where it stands, and which way a thing
// lies; what the panel says as a tap chooses them, and why the rules or the boat's room took no
// tap. A language it lacks falls back to English.

import type { Picture } from "../../kinds/line/things.js";
import {
  type Aboard,
  type Bank,
  type Boat,
  leftTogether,
  loadOf,
  type Pair,
  type Rider,
  type Standing,
  seatsTaken,
  type Vessel,
} from "../../kinds/moves/boat.js";
import { ridersOf } from "../../kinds/moves/parts.js";
import type { BoatScene, ThingsScene } from "../../kinds/moves/scene.js";
import type { Look } from "../../kinds/moves/things.js";
import { type Language, thingName } from "../line/text.js";
import type { SidesScene } from "./sides.js";

const words = {
  en: {
    riverWays: "Two ways to cross, side by side.",
    row: "Things in a row and a log of the moves.",
    banks: { near: "near bank", far: "far bank" },
    rows: "rows",
    cross: "Cross",
    start: "start",
    nobody: "nobody",
    minutes: { minutes: "minutes", sum: "in all" },
    minutesOnWays: { minutes: "min", sum: "all" },
  },
  ru: {
    riverWays: "Два способа переправиться, рядом.",
    row: "Вещи в ряд и запись ходов.",
    banks: { near: "этот берег", far: "тот берег" },
    rows: "гребёт",
    cross: "Переправить",
    start: "начало",
    nobody: "никого",
    minutes: { minutes: "минут", sum: "всего" },
    minutesOnWays: { minutes: "мин", sum: "итог" },
  },
} as const;

export const sidesSaid = (lang: Language) => words[lang];

/** The words that name what crosses the river, by its look. */
interface VesselWords {
  readonly river: string;
  readonly boat: string;
  readonly aboard: string;
  readonly empty: string;
  readonly noRower: string;
  readonly noRoom: string;
  readonly elsewhere: string;
  readonly seated: string;
  readonly heavy: (weigh: string, carries: string) => string;
}

const vesselWords: Readonly<Record<Language, Readonly<Record<Vessel, VesselWords>>>> = {
  en: {
    boat: {
      river: "A river with a boat and a log of the crossings.",
      boat: "boat",
      aboard: "in the boat",
      empty: "Nobody is in the boat. Tap who goes.",
      noRower: "Nobody in the boat can row.",
      noRoom: "There is no more room in the boat.",
      elsewhere: "The boat is at the other bank.",
      seated: "When all are in, tap “Cross”.",
      heavy: (weigh, carries) => `That is ${weigh}, and the boat carries up to ${carries}.`,
    },
    raft: {
      river: "A river with a raft and a log of the crossings.",
      boat: "raft",
      aboard: "on the raft",
      empty: "Nobody is on the raft. Tap who goes.",
      noRower: "Nobody on the raft can row.",
      noRoom: "There is no more room on the raft.",
      elsewhere: "The raft is at the other bank.",
      seated: "When all are on, tap “Cross”.",
      heavy: (weigh, carries) => `That is ${weigh}, and the raft carries up to ${carries}.`,
    },
  },
  ru: {
    boat: {
      river: "Река с лодкой и запись переправ.",
      boat: "лодка",
      aboard: "в лодке",
      empty: "В лодке никого нет. Нажми на тех, кто поплывёт.",
      noRower: "В лодке некому грести.",
      noRoom: "В лодке больше нет места.",
      elsewhere: "Лодка у другого берега.",
      seated: "Когда все сядут, нажми «Переправить».",
      heavy: (weigh, carries) => `Это ${weigh}, а лодка держит до ${carries}.`,
    },
    raft: {
      river: "Река с плотом и запись переправ.",
      boat: "плот",
      aboard: "на плоту",
      empty: "На плоту никого нет. Нажми на тех, кто поплывёт.",
      noRower: "На плоту некому грести.",
      noRoom: "На плоту больше нет места.",
      elsewhere: "Плот у другого берега.",
      seated: "Когда все сядут, нажми «Переправить».",
      heavy: (weigh, carries) => `Это ${weigh}, а плот держит до ${carries}.`,
    },
  },
};

/** The words of a river's boat or raft. */
export const vesselSaid = ({ look }: Boat, lang: Language): VesselWords => vesselWords[lang][look];

/** What a move on a row is called: things are turned over, lamps switched. */
const turnings = {
  en: {
    over: {
      ways: "Two ways to turn them over, side by side.",
      turn: "Turn over",
      turned: "turned over",
      ready: "Now tap “Turn over”.",
      exactly: (n: number) => `Turn over exactly ${n} at a move.`,
    },
    switched: {
      ways: "Two ways to switch them, side by side.",
      turn: "Switch",
      turned: "switched",
      ready: "Now tap “Switch”.",
      exactly: (n: number) => `Switch exactly ${n} at a move.`,
    },
  },
  ru: {
    over: {
      ways: "Два способа перевернуть, рядом.",
      turn: "Перевернуть",
      turned: "перевернули",
      ready: "Теперь нажми «Перевернуть».",
      exactly: (n: number) => `За ход переворачивают ровно ${n}.`,
    },
    switched: {
      ways: "Два способа переключить, рядом.",
      turn: "Переключить",
      turned: "переключили",
      ready: "Теперь нажми «Переключить».",
      exactly: (n: number) => `За ход переключают ровно ${n}.`,
    },
  },
} as const;

/** The words of a move on a row of things, by their look. */
export const turningSaid = ({ things }: ThingsScene, lang: Language) =>
  turnings[lang][things.look === "lamp" ? "switched" : "over"];

/** A thing of a row and how it lies: standing up, then not. */
const looks: Readonly<Record<Language, Readonly<Record<Look, readonly [string, string, string]>>>> =
  {
    en: {
      cup: ["cup", "standing", "upside down"],
      card: ["card", "face up", "face down"],
      lamp: ["lamp", "on", "off"],
      disc: ["disc", "red", "blue"],
    },
    ru: {
      cup: ["чашка", "дном вниз", "дном вверх"],
      card: ["карточка", "лицом вверх", "лицом вниз"],
      lamp: ["лампа", "горит", "не горит"],
      disc: ["круг", "красный", "синий"],
    },
  };

/** A thing by its place in the row, from 1: "cup 3", «чашка 3». */
export const thingSaid = ({ things }: ThingsScene, place: number, lang: Language): string =>
  `${looks[lang][things.look][0]} ${place}`;

/** Which way a thing lies: "upside down", «дном вверх». */
export const liesSaid = ({ things }: ThingsScene, up: boolean, lang: Language): string =>
  looks[lang][things.look][up ? 1 : 2];

/** A weight: "60 kg", «60 кг». */
export const kilograms = (n: number, lang: Language): string =>
  lang === "ru" ? `${n} кг` : `${n} kg`;

/** How many minutes a rider takes to cross: "4 min", «4 мин». */
export const minutesSaid = (n: number, lang: Language): string =>
  lang === "ru" ? `${n} мин` : `${n} min`;

/** What the hull says of the load: "up to 60 kg", «до 60 кг». */
export const loadSaid = (n: number, lang: Language): string =>
  `${lang === "ru" ? "до" : "up to"} ${kilograms(n, lang)}`;

/** The seats a rider takes: "2 seats", «2 места». */
const seatsSaid = (n: number, lang: Language): string =>
  lang === "ru" ? `${n} места` : `${n} seats`;

/** The picture of a rider by its place among those of its sort, from 0. */
export const pictureOf = ({ pictures }: Rider, n: number): Picture =>
  pictures[n % pictures.length] as Picture;

/** The names of the riders, in their order: "rabbit 2" where some look alike, "bear" where none do. */
export function riderNames(scene: BoatScene, lang: Language): readonly string[] {
  const seen = new Map<string, number>();
  const names = ridersOf(scene).map(({ sort }, i, all) => {
    const n = i - all.findIndex((rider) => rider.sort === sort);
    return thingName({ picture: pictureOf(scene.boat.riders[sort] as Rider, n) }, lang);
  });
  return names.map((name) => {
    if (names.filter((other) => other === name).length === 1) return name;
    const n = (seen.get(name) ?? 0) + 1;
    seen.set(name, n);
    return `${name} ${n}`;
  });
}

/** What a rider's name is followed by: its weight, the seats it takes and, where not all row, that it rows. */
export function traitsSaid({ riders }: Boat, rider: Rider, lang: Language): readonly string[] {
  return [
    ...(rider.weighs === null ? [] : [kilograms(rider.weighs, lang)]),
    ...(rider.minutes === null ? [] : [minutesSaid(rider.minutes, lang)]),
    ...(rider.takes > 1 ? [seatsSaid(rider.takes, lang)] : []),
    ...(rider.rows && riders.some(({ rows }) => !rows) ? [words[lang].rows] : []),
  ];
}

/** How many a move turns: "Turn over exactly 2 at a move.", «За ход переворачивают ровно 2.» */
export const exactlySaid = (scene: ThingsScene, lang: Language): string =>
  turningSaid(scene, lang).exactly(scene.things.turn);

/** What to do next with so many chosen: the rest, or the button. */
export function chosenSaid(scene: ThingsScene, chosen: number, lang: Language): string {
  const left = scene.things.turn - chosen;
  if (left === 0) return turningSaid(scene, lang).ready;
  return lang === "ru" ? `Выбери ещё ${left}.` : `Choose ${left} more.`;
}

/** That those aboard are too heavy, by what they weigh. */
const heavySaid = (boat: Boat, weigh: number, carries: number, lang: Language): string =>
  vesselSaid(boat, lang).heavy(kilograms(weigh, lang), kilograms(carries, lang));

/** The names of two sorts who may not be left together: "fox and hen", «лиса и курица». */
export const pairSaid = ({ riders }: Boat, pair: Pair, lang: Language): string =>
  pair
    .map((sort) => thingName({ picture: pictureOf(riders[sort] as Rider, 0) }, lang))
    .join(lang === "ru" ? " и " : " and ");

/** That two may not be left together: "Not to be left alone together: fox and hen." */
export const apartSaid = (boat: Boat, pair: Pair, lang: Language): string =>
  lang === "ru"
    ? `Нельзя оставлять вдвоём: ${pairSaid(boat, pair, lang)}.`
    : `Not to be left alone together: ${pairSaid(boat, pair, lang)}.`;

/**
 * Why the rules took no move of those chosen, by their code, with where all stand for the two it
 * would leave together; nothing for a code no tap brings.
 */
export function sidesRefusal(
  scene: SidesScene,
  reason: string,
  aboard: Aboard,
  lang: Language,
  at?: Standing,
): string {
  if (scene.mode === "things") return reason === "not-so-many" ? exactlySaid(scene, lang) : "";
  const { boat } = scene;
  const w = vesselSaid(boat, lang);
  if (reason === "nobody") return w.empty;
  if (reason === "no-rower") return w.noRower;
  if (reason === "too-many") return w.noRoom;
  if (reason === "left-together" && at !== undefined) {
    const pair = leftTogether(boat, at, aboard);
    return pair === undefined ? "" : apartSaid(boat, pair, lang);
  }
  const { carries } = boat;
  if (reason !== "too-heavy" || carries === null) return "";
  return heavySaid(boat, loadOf(boat, aboard), carries, lang);
}

/** Whether a rider still has room beside those aboard. */
export const hasRoom = (boat: Boat, aboard: Aboard, rider: Rider): boolean =>
  seatsTaken(boat, aboard) + rider.takes <= boat.seats;

/** The words a tap on a river or on the things may bring, each a room the line under the panel keeps. */
export function sidesWords(scene: SidesScene, lang: Language): readonly string[] {
  if (scene.mode === "things") {
    if (!scene.turn) return [];
    return [turningSaid(scene, lang).ready, exactlySaid(scene, lang), chosenSaid(scene, 0, lang)];
  }
  if (!scene.cross) return [];
  const { boat } = scene;
  const w = vesselSaid(boat, lang);
  const { riders, carries, apart } = boat;
  const weigh = riders.reduce((sum, { count, weighs }) => sum + count * (weighs ?? 0), 0);
  return [
    ...[w.empty, w.noRoom, w.elsewhere, w.seated],
    ...(riders.every(({ rows }) => rows) ? [] : [w.noRower]),
    ...(carries === null ? [] : [heavySaid(boat, weigh, carries, lang)]),
    ...apart.map((pair) => apartSaid(boat, pair, lang)),
  ];
}

/** The banks' names in a sentence of the parts. */
export const bankSaid = (bank: Bank, lang: Language): string => words[lang].banks[bank];
