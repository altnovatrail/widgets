// The panel's words in the text language: the parts' labels for a screen reader and the log
// of calls — a balance by its number, a pan by its side and whether it is lower, higher or level, a
// thing by its word, a place of the row and the gap between two, a row of shapes, its sides, its
// "=" and its "?", the new row with its button, a weighing the learner makes —, the words of the options that
// are no thing where the scene gives none, what a part shows of the state, and what the panel says
// to a screen reader of its keys, of a place chosen and of a tap the rules refused. A language it
// lacks falls back to English.

import {
  letterOf,
  type Scene,
  type ThingLook,
  type Tilt,
  type Word,
} from "../../kinds/balance/scene.js";
import type { Look, Picture } from "../../kinds/line/things.js";
import { type Language, thingName } from "../line/text.js";
import type { Tap } from "./gesture.js";
import type { WeighTap } from "./weighGesture.js";

export { type Language, language } from "../line/text.js";

/** A pan's side. */
export type Side = "left" | "right";

/** Where a pan hangs: lower, higher, or level with the other. */
export type Hang = "lower" | "higher" | "level";

const words = {
  en: {
    balance: "Balance",
    pan: { left: "left pan", right: "right pan" },
    hang: { lower: "lower", higher: "higher", level: "level" },
    place: "Place",
    between: "Between places",
    and: "and",
    option: { same: "They weigh the same", untold: "It cannot be told" },
    panel: "Balances.",
    keys: "Arrows move among the options and the places; Enter or Space taps there, Escape lets a place go.",
    numberKeys: "Arrows move among the numbers; Enter or Space chooses one.",
    chosen: "chosen",
    supposed: "supposed",
    breaks: "breaks the supposition",
    misfit: "doesn't fit",
    holds: "holds",
    empty: "empty",
    picked: "tap a thing's option to put it there.",
    word: "A place takes a thing: tap a thing's option.",
    placeFirst: "Tap a place first, then a thing's option.",
    refused: "That tap is not allowed.",
    row: "Row",
    side: { left: "left side", right: "right side" },
    eq: "equals sign",
    asked: "question mark",
    rows: "Rows of shapes.",
    rowKeys:
      "Arrows move among the shapes and the numbers; Enter or Space taps there, Escape lets a shape go.",
    written: "number",
    taken: "taken off both sides",
    off: "supposed taken off",
    tips: { left: "tips, its left side lower", right: "tips, its right side lower" },
    shape: "Shape chosen: tap a number to write it in every copy.",
    shapeFirst: "Tap a shape first, then its number.",
    newRow: "New row",
    half: "Half",
    emptyRow: "the added rows go here",
    emptyLess: "new row",
    joined: "in the new row",
    offHalf: "taken off the half",
    offRow: "taken off the new row",
    holdsRow: (shapes: number, number: number) => `shapes: ${shapes}, together ${number}`,
    halved: (times: number) => (times === 1 ? "half taken" : `half taken, times: ${times}`),
    sharedBy: (parts: number) => `shared by ${parts}`,
    butIs: (held: number) => `not ${held}`,
    notNow: "not now",
    joinKeys:
      "Arrows move among the rows, the button “Half” and the numbers; Enter or Space on a row adds it into the new row or takes it out, on a number chooses it.",
    lessKeys:
      "Arrows move among the rows, the button “Share” and the numbers; Enter or Space on a row puts it in the empty new row, and on another takes that one off; on a number chooses it.",
    shareKeys:
      "Arrows move among the rows, the button “Share” and the numbers; Enter or Space on a row adds it into the new row or takes it out, and once that is shared takes it off or puts it back; on a number chooses it.",
    question: "Question",
    askedPan: { left: "the things asked", right: "how many" },
    share: "Share",
    shareOf: "share both pans",
    held: "Thing chosen: tap it on the other pan to take one off both, or where it lies alone on another balance to put what balances it in its place.",
    heldSwap:
      "Thing chosen: tap it where it lies alone on a balance to put what balances it in its place.",
    heldOff: "Thing chosen: tap it on the other pan to take one off both.",
    startAsked: "Start on the “?” balance: tap a thing on its right pan.",
    sameThing: "Now tap the same thing where it lies alone on a balance.",
    notAlone: (n: number, thing: string) => `On balance ${n} the pan holds more than the ${thing}.`,
    several: (n: number, count: number) => `On balance ${n} there are ${count} of them, not one.`,
    shareFirst: "Tap a thing on this balance first: both pans are shared by its count.",
    shareTwo: "A thing alone shares nothing: tap one that lies two or more on its pan.",
    weighKeys:
      "Arrows move among the things on the pans and the share buttons; Enter or Space taps there, Escape lets a thing go.",
    why: {
      "not-level": "The balance would not stay level.",
      "on-both-pans": "It lies on both pans: take it off both first.",
      "too-many": "A pan holds at most four things, at most twenty of each.",
      "empty-pan": "A pan would be left empty.",
      "same-balance": "Put it by what balances it on another balance.",
      "no-thing": "That thing does not lie there.",
      "nothing-joined": "The new row is empty: tap a row to put it there first.",
      "not-even": "Not every count in the new row is even: it has no half.",
      "row-off": "A row is taken off the new row: tap it to put it back first.",
      "unlike-counts": "The new row does not hold as many of each: add another row.",
      "one-of-each": "The new row holds one of each: there is nothing to share.",
      "not-held":
        "This row cannot be taken off: the new row lacks some of its shapes, or nothing would be left.",
      "row-shared": "The new row is shared: tap “Share” to give the share back first.",
      "two-shapes": "The new row holds different shapes: take a row off it first.",
      "one-left": "One shape is left in the new row: there is nothing to share.",
      "pan-full": "The pans are full: weigh what lies there, or take a thing off.",
      "pans-empty": "The pans are empty: tap a thing to put it there.",
      "unlike-pans": "The pans hold different numbers of things: put as many on each.",
      "weighed-already": "This is weighed already: tap a thing to start the next weighing.",
      "log-full": "No weighings are left: undo one to weigh in another way.",
    },
    minus: "minus",
    trial: "A balance and things to weigh.",
    trialKeys:
      "Arrows move among the things and the button “Weigh”; Enter or Space puts a thing on the pan with fewer, and takes one off a pan.",
    weigh: "Weigh",
    weighing: "Weighing",
    tilts: { level: "Level", left: "The left pan is lower", right: "The right pan is lower" },
    beside: "Beside the balance",
    onPan: { left: "on the left pan", right: "on the right pan" },
    canBe: "What each can still be",
    marks: { either: "?", lighter: "lighter?", heavier: "heavier?", cleared: "true" },
    marksSaid: {
      either: "could be lighter or heavier",
      lighter: "could be lighter",
      heavier: "could be heavier",
      cleared: "weighs as the rest do",
    },
    against: "against",
  },
  ru: {
    balance: "Весы",
    pan: { left: "левая чаша", right: "правая чаша" },
    hang: { lower: "ниже", higher: "выше", level: "вровень" },
    place: "Место",
    between: "Между местами",
    and: "и",
    option: { same: "Они весят одинаково", untold: "Сказать нельзя" },
    panel: "Весы.",
    keys: "Стрелки ведут по вариантам и местам; Enter или пробел нажимает там, Escape снимает выбор места.",
    numberKeys: "Стрелки ведут по числам; Enter или пробел выбирает число.",
    chosen: "выбрано",
    supposed: "предположено",
    breaks: "опровергает предположение",
    misfit: "не сходится",
    holds: "стоит",
    empty: "пусто",
    picked: "нажми на вещь среди вариантов, чтобы поставить её сюда.",
    word: "На место ставят вещь: нажми на вещь среди вариантов.",
    placeFirst: "Сначала нажми на место, потом на вещь среди вариантов.",
    refused: "Так нажать нельзя.",
    row: "Ряд",
    side: { left: "левая сторона", right: "правая сторона" },
    eq: "знак равенства",
    asked: "знак вопроса",
    rows: "Ряды фигур.",
    rowKeys:
      "Стрелки ведут по фигурам и числам; Enter или пробел нажимает там, Escape снимает выбор фигуры.",
    written: "число",
    taken: "снято с обеих сторон",
    off: "предположено снятым",
    tips: { left: "наклонён, левая сторона ниже", right: "наклонён, правая сторона ниже" },
    shape: "Фигура выбрана: нажми на число, чтобы вписать его в каждую такую фигуру.",
    shapeFirst: "Сначала нажми на фигуру, потом на число.",
    newRow: "Новый ряд",
    half: "Половина",
    emptyRow: "сюда складываются ряды",
    emptyLess: "новый ряд",
    joined: "в новом ряду",
    offHalf: "снят с половины",
    offRow: "вычтен из нового ряда",
    holdsRow: (shapes: number, number: number) => `фигур: ${shapes}, вместе ${number}`,
    halved: (times: number) => (times === 1 ? "взята половина" : `половина взята, раз: ${times}`),
    sharedBy: (parts: number) => `поделено на ${parts}`,
    butIs: (held: number) => `а не ${held}`,
    notNow: "сейчас нельзя",
    joinKeys:
      "Стрелки ведут по рядам, кнопке «Половина» и числам; Enter или пробел на ряду складывает его в новый ряд или убирает, на числе выбирает его.",
    lessKeys:
      "Стрелки ведут по рядам, кнопке «Поделить» и числам; Enter или пробел на ряду ставит его в пустой новый ряд, на другом ряду вычитает тот из нового, на числе выбирает его.",
    shareKeys:
      "Стрелки ведут по рядам, кнопке «Поделить» и числам; Enter или пробел на ряду складывает его в новый ряд или убирает, а из поделённого вычитает или возвращает; на числе выбирает его.",
    question: "Вопрос",
    askedPan: { left: "что взвешиваем", right: "сколько" },
    share: "Поделить",
    shareOf: "поделить обе чаши",
    held: "Вещь выбрана: нажми на такую же на другой чаше, чтобы снять по одной с обеих, или там, где она лежит одна на других весах, чтобы положить вместо неё то, что её уравновешивает.",
    heldSwap:
      "Вещь выбрана: нажми на такую же там, где она лежит на чаше одна, чтобы положить вместо неё то, что её уравновешивает.",
    heldOff: "Вещь выбрана: нажми на такую же на другой чаше, чтобы снять по одной с обеих.",
    startAsked: "Начни с весов «?»: нажми на вещь на их правой чаше.",
    sameThing: "Теперь нажми на такую же вещь там, где она лежит на чаше одна.",
    notAlone: (n: number, thing: string) => `На весах ${n} на чаше не только ${thing}.`,
    several: (n: number, count: number) => `На весах ${n} их ${count}, а не одна вещь.`,
    shareFirst: "Сначала нажми на вещь на этих весах: обе чаши делятся на её число.",
    shareTwo: "Одна вещь ничего не делит: нажми на ту, что лежит на чаше по две или больше.",
    weighKeys:
      "Стрелки ведут по вещам на чашах и кнопкам «Поделить»; Enter или пробел нажимает там, Escape снимает выбор вещи.",
    why: {
      "not-level": "Весы не останутся в равновесии.",
      "on-both-pans": "Она лежит на обеих чашах: сначала сними её с обеих.",
      "too-many": "На чаше не больше четырёх разных вещей и не больше двадцати каждой.",
      "empty-pan": "Чаша осталась бы пустой.",
      "same-balance": "Положи вместо неё то, что её уравновешивает на других весах.",
      "no-thing": "Этой вещи там нет.",
      "nothing-joined": "Новый ряд пуст: сначала нажми на ряд, чтобы он встал туда.",
      "not-even": "В новом ряду не всё чётно: половины у него нет.",
      "row-off": "Из нового ряда вычтен ряд: сначала нажми на него, чтобы вернуть.",
      "unlike-counts": "В новом ряду не всех поровну: добавь ещё ряд.",
      "one-of-each": "В новом ряду всех по одному: делить нечего.",
      "not-held": "Этот ряд не вычесть: в новом ряду не хватает его фигур или ничего не останется.",
      "row-shared": "Новый ряд поделён: сначала нажми «Поделить», чтобы вернуть его.",
      "two-shapes": "В новом ряду разные фигуры: сначала вычти из него ряд.",
      "one-left": "В новом ряду одна фигура: делить нечего.",
      "pan-full": "Чаши полны: взвесь или сними что-нибудь с чаши.",
      "pans-empty": "Чаши пусты: нажми на вещь, чтобы положить её туда.",
      "unlike-pans": "На чашах не поровну: положи на каждую одинаковое число вещей.",
      "weighed-already": "Это уже взвешено: нажми на вещь, чтобы начать новое взвешивание.",
      "log-full": "Взвешиваний не осталось: отмени одно, чтобы взвесить по-другому.",
    },
    minus: "минус",
    trial: "Весы и вещи для взвешивания.",
    trialKeys:
      "Стрелки ведут по вещам и кнопке «Взвесить»; Enter или пробел кладёт вещь на чашу, где их меньше, и снимает вещь с чаши.",
    weigh: "Взвесить",
    weighing: "Взвешивание",
    tilts: { level: "Поровну", left: "Левая чаша ниже", right: "Правая чаша ниже" },
    beside: "Рядом с весами",
    onPan: { left: "на левой чаше", right: "на правой чаше" },
    canBe: "Что ещё возможно",
    marks: { either: "?", lighter: "легче?", heavier: "тяжелее?", cleared: "как все" },
    marksSaid: {
      either: "может быть легче или тяжелее",
      lighter: "может быть легче",
      heavier: "может быть тяжелее",
      cleared: "весит как все",
    },
    against: "против",
  },
} as const;

/** How a pan hangs on a balance that tips one way or stands level. */
export function hangOf(side: Side, tilt: Tilt): Hang {
  if (tilt === "level") return "level";
  return tilt === side ? "lower" : "higher";
}

/** A balance's label, by its number counted from 1. */
export const balanceLabel = (n: number, lang: Language): string => `${words[lang].balance} ${n}`;

/** A pan's label: its balance, its side, and how it hangs. */
export function panLabel(n: number, side: Side, tilt: Tilt, lang: Language): string {
  const w = words[lang];
  return `${balanceLabel(n, lang)}, ${w.pan[side]}, ${w.hang[hangOf(side, tilt)]}`;
}

/** A pan of the balance the learner weighs on. */
export const trialPanLabel = (side: Side, lang: Language): string =>
  `${words[lang].balance}, ${words[lang].pan[side]}`;

/** Why the rules refuse a tap where the learner weighs: the words the line under the panel may hold. */
export function trialWords(lang: Language): readonly string[] {
  const { why } = words[lang];
  return [
    why["pan-full"],
    why["pans-empty"],
    why["unlike-pans"],
    why["weighed-already"],
    why["log-full"],
  ];
}

/** A place of the row of the chain, counted from 1. */
export const placeLabel = (n: number, lang: Language): string => `${words[lang].place} ${n}`;

/** The gap between two neighbouring places of the row, where its ">" stands. */
export const gapLabel = (n: number, lang: Language): string =>
  `${words[lang].between} ${n} ${words[lang].and} ${n + 1}`;

/** A row of shapes and numbers, counted from 1, the "?" last; 0 is the new row, which has no number. */
export const rowLabel = (n: number, lang: Language): string =>
  n === 0 ? words[lang].newRow : `${words[lang].row} ${n}`;

/** A side of a row, before or after its "=". */
export const sideLabel = (n: number, side: Side, lang: Language): string =>
  `${rowLabel(n, lang)}, ${words[lang].side[side]}`;

/** A row's "=". */
export const eqLabel = (n: number, lang: Language): string =>
  `${rowLabel(n, lang)}, ${words[lang].eq}`;

/** A thing's word: its name where the scene gives one, else what it is in the text language; a letter itself. */
export const thingWord = (look: ThingLook, lang: Language): string =>
  letterOf(look) ?? thingName(look as Look<Picture>, lang);

/** The "?" a goal of a count asks. */
export const askedLabel = (lang: Language): string => words[lang].question;

/** A pan of the "?": the things asked, on its left, or what weighs as much, on its right. */
export const askedPanLabel = (side: Side, lang: Language): string =>
  `${words[lang].question}, ${words[lang].askedPan[side]}`;

/** The pill under a balance's foot that shares both its pans. */
export const shareLabel = (n: number, lang: Language): string =>
  `${balanceLabel(n, lang)}, ${words[lang].shareOf}`;

/** The words of an option that is no thing, where the scene gives none, in the text language. */
export const optionWords = (word: Word, lang: Language): string => words[lang].option[word];

/**
 * What the panel says after a tap: the place it chose and that a thing's option tapped goes there,
 * that a word goes on no place, that a place comes first, that a shape is chosen and a number goes
 * in it, that a shape comes first, that the rules refused its move, or nothing.
 */
export function tapSaid(tap: Pick<Tap, "place" | "said">, taken: boolean, lang: Language): string {
  const w = words[lang];
  if (!taken) return w.refused;
  if (tap.said === "picked" && tap.place !== null)
    return `${placeLabel(tap.place, lang)}: ${w.picked}`;
  if (tap.said === "shape") return w.shape;
  if (tap.said === "place") return w.placeFirst;
  if (tap.said === "shapeFirst") return w.shapeFirst;
  return tap.said === "word" ? w.word : "";
}

/** The most of a thing a pan holds, whose digits are as wide as any count's. */
const MOST_OF_A_THING = 20;

/** What the panel says after a tap on a scene of moves that played nothing, by the moves it has. */
export function weighSaid(scene: Scene, tap: WeighTap["said"], lang: Language): string {
  const w = words[lang];
  if (tap === undefined) return "";
  if (tap === "held") {
    if (!scene.moves.includes("off")) return w.heldSwap;
    return scene.moves.includes("swap") ? w.held : w.heldOff;
  }
  if (typeof tap === "string") return w[tap];
  if (tap.count > 1) return w.several(tap.balance, tap.count);
  return w.notAlone(tap.balance, thingWord(scene.things.get(tap.thing) as ThingLook, lang));
}

/**
 * The words a tap on a scene of moves may bring to the line under the panel, by the moves it has:
 * what a tap that played nothing says, and why the rules refuse a move a tap makes.
 */
export function weighWords(scene: Scene, lang: Language): readonly string[] {
  const w = words[lang];
  const has = (move: "off" | "swap" | "share") => scene.moves.includes(move);
  const things = [...scene.things.values()].map((look) => thingWord(look, lang));
  const longest = things.reduce((best, now) => (now.length > best.length ? now : best), "");
  return [
    ...(has("share") ? [w.shareFirst, w.shareTwo] : []),
    ...(scene.fixed ? [w.startAsked, w.sameThing] : []),
    ...(has("swap")
      ? [
          w.several(scene.balances.length, MOST_OF_A_THING),
          w.notAlone(scene.balances.length, longest),
          w.why["on-both-pans"],
          w.why["too-many"],
          w.why["same-balance"],
        ]
      : []),
    ...(has("off") || has("share") ? [w.why["empty-pan"]] : []),
    w.why["not-level"],
    w.refused,
  ];
}

/** Why the rules refused a move on the balances or on the new row, in words where the panel has them. */
export function refusedSaid(reason: string, lang: Language): string {
  const why: Readonly<Record<string, string>> = words[lang].why;
  return why[reason] ?? words[lang].refused;
}

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];
