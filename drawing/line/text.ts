// The drawing's words in the text language: the parts' labels for a screen reader and the
// log of calls, the bar's buttons and the jumps', the counters' names, what it says of a move
// the rules refused, what it says of the solver where a lesson's step or the tutor asks, and the
// names of the things on places. A language it lacks falls back to English.

import { squaresOf, whitesOf } from "../../kinds/line/figure.js";
import type { Way } from "../../kinds/line/gears.js";
import type { Body } from "../../kinds/line/look.js";
import {
  ASKED,
  type Color,
  type Held,
  type Picture,
  type Shape,
  type Thing,
  UNTOLD,
} from "../../kinds/line/things.js";
import type { Told } from "./showing.js";

export type Language = "en" | "ru";

/** Ways listed, the last after a comma and a word: "a, b, or c"; one alone as it is. */
const listed = (ways: readonly string[], word: string): string =>
  ways.length < 2 ? (ways[0] ?? "") : `${ways.slice(0, -1).join(", ")}, ${word} ${ways.at(-1)}`;

/** Which changes a name chosen may make: pass the one in front, swap with another, leave. */
export interface Can {
  readonly passes: boolean;
  readonly swaps: boolean;
  readonly leaves: boolean;
}

/** The drawing's language for a language's tag, by its primary subtag. */
export function language(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "ru" ? "ru" : "en";
}

const reasons: Record<Language, Record<string, string>> = {
  en: {
    "no-place": "There is no such place on the line.",
    taken: "A post stands there already.",
    end: "An end of the line is no place to cut.",
    cut: "It is cut there already.",
    "not-a-jump": "The jumper jumps forward or back.",
    "no-back": "The jumper does not jump back here.",
    "off-line": "That jump would land off the line.",
    given: "The row gives that place its thing.",
    "not-in-box": "That is not one of the options.",
    "no-part": "Suppose a part of one to six things.",
    "no-thing": "The line has no such thing.",
    "left-out": "That is in the lines left out.",
    "no-repeat": "This row has nothing to go on with.",
    "no-run": "Suppose places in a row, by the first and the last.",
    untold: "That answer goes on no place.",
    "no-queue": "Suppose every hidden name once, one on each question mark.",
    "no-ways": "Suppose a way for each gear.",
    "no-rails": "Suppose how many rails, at least one.",
    "no-cuts": "Suppose how many cuts, at least one.",
    "not-hidden": "That is no name hidden among the options.",
    "not-a-change": "A name leaves, joins or passes the one just in front.",
    "not-in-queue": "That name is not in the line.",
    first: "The first in the line passes nobody.",
    "in-queue": "That name is in the line already.",
    full: "There is no room left at the end of the line.",
    "not-a-name": "Only a name joins the line.",
    "no-form": "The line does not change that way here.",
    "no-pair": "Join two different cards.",
    "not-neighbours": "Only two cards side by side make a pair.",
    "no-step": "Only the next step is written.",
    "steps-full": "Every step is written.",
    "off-row": "The row drawn does not come to that number.",
    paired: "That card is in a pair already.",
    "no-pairs": "Suppose how many pairs, no more than the row has.",
    "no-list": "There is no such list.",
    "list-full": "There is no room left in this list.",
    "no-number": "Suppose a number to look for in the lists.",
  },
  ru: {
    "no-place": "Такого места на линии нет.",
    taken: "Там уже стоит столб.",
    end: "Конец линии не пилят.",
    cut: "Там уже распилено.",
    "not-a-jump": "Прыгают только вперёд или назад.",
    "no-back": "Назад здесь не прыгают.",
    "off-line": "Этот прыжок уведёт с линии.",
    given: "Вещь на этом месте дана в ряду.",
    "not-in-box": "Этого нет среди вариантов.",
    "no-part": "Часть-догадка — от одной до шести вещей.",
    "no-thing": "Такой вещи на линии нет.",
    "left-out": "Это в пропущенных строках.",
    "no-repeat": "Этот ряд нечем продолжить.",
    "no-run": "Догадка — места подряд: первое и последнее из них.",
    untold: "Этот ответ не ставят на место.",
    "no-queue": "Каждое спрятанное имя — один раз, по одному на знак вопроса.",
    "no-ways": "Догадка — направление для каждой шестерни.",
    "no-rails": "Догадка — сколько перекладин, хотя бы одна.",
    "no-cuts": "Догадка — сколько распилов, хотя бы один.",
    "not-hidden": "Такого спрятанного имени среди вариантов нет.",
    "not-a-change": "Имя уходит, встаёт в конец или обгоняет того, кто прямо перед ним.",
    "not-in-queue": "Этого имени нет в очереди.",
    first: "Первый в очереди никого не обгоняет.",
    "in-queue": "Это имя уже стоит в очереди.",
    full: "В конце очереди места больше нет.",
    "not-a-name": "В очередь встаёт только имя.",
    "no-form": "Здесь очередь так не меняется.",
    "no-pair": "Пара — это две разные карточки.",
    "not-neighbours": "Пара — это две карточки рядом.",
    "no-step": "Пишут только следующую прибавку.",
    "steps-full": "Все прибавки уже написаны.",
    "off-row": "До этого числа ряд здесь не доходит.",
    paired: "Эта карточка уже в паре.",
    "no-pairs": "Догадка — сколько пар, не больше, чем есть в ряду.",
    "no-list": "Такого списка нет.",
    "list-full": "В этом списке места больше нет.",
    "no-number": "Догадка — число, которое ищут в списках.",
  },
};

const counters: Record<Language, Record<string, string>> = {
  en: {
    posts: "Posts",
    gaps: "Gaps",
    length: "Length",
    cuts: "Cuts",
    pieces: "Pieces",
    at: "Place",
    distance: "Distance",
    landed: "Landed on",
    missed: "Missed",
    total: "In all",
  },
  ru: {
    posts: "Столбы",
    gaps: "Промежутки",
    length: "Длина",
    cuts: "Распилы",
    pieces: "Куски",
    at: "Место",
    distance: "Расстояние",
    landed: "Был на местах",
    missed: "Пропущено",
    total: "Всего",
  },
};

const words = {
  en: {
    undo: "Undo",
    reset: "Start again",
    refused: "That move is not allowed.",
    spacing: "Between places",
    each: (of: "cut" | "gap"): string => (of === "cut" ? "Each cut" : "Each gap"),
    most: "the most",
    least: "the least",
    jump: (back: boolean, upright: boolean): string =>
      upright ? (back ? "Jump down" : "Jump up") : back ? "Jump back" : "Jump forward",
    figure: (squares: number, added: number, white: number): string =>
      `a figure of ${squares} ${squares === 1 ? "square" : "squares"}${added === 0 ? "" : `, ${added} added`}${white === 0 ? "" : `, and ${white} white`}`,
    square: (row: number, column: number, place: number, added: boolean): string =>
      `Square of place ${place}, row ${row}, column ${column}${added ? ", added" : ""}`,
    brace: (from: number, to: number, worth: string): string =>
      `${from === to ? `The whole way round from place ${from}` : `From place ${from} to place ${to}`}: ${worth}`,
    line: (places: number, first: number, last: number, shape: string) =>
      `${shape === "upright" ? "An upright line" : shape === "row" ? "A line" : "A ring"} of ${places} places, from ${first} to ${last}.`,
    goesOn: "The row goes on past them.",
    keys: "Arrows move along the places.",
    enter: (what: "post" | "cut" | "cross" | "jump" | "pair" | "next" | "step"): string =>
      ({
        post: "Enter puts a post on the place.",
        cut: "Enter cuts the line at the place.",
        cross: "Enter crosses the place out, or takes its cross back.",
        jump: "Enter on a place the jumper lands on jumps there.",
        pair: "Enter on a card chooses it, and then on another joins the two in a pair; on a card in a pair it parts them.",
        next: "Enter past the last number of a list lays its next number.",
        step: "Enter past the last step written writes the next one.",
      })[what],
    shiftCut: "Shift and Enter cut the line at the place.",
    cutHow: "To cut the line, draw across it at a place.",
    place: (n: number) => `Place ${n}`,
    placeBack: (n: number) => `Place ${n} from the back`,
    post: "a post",
    cutAt: "cut",
    crossedOut: "crossed out",
    after: (n: number, held: string) => `After the turn, place ${n}: ${held}`,
    afterUntold: (n: number) => `After the turn, place ${n}: not told`,
    turned: "Beside it stands the same ring after a turn.",
    unseen: (places: string) => `A ring too long to draw: only these places are shown: ${places}.`,
    chord: (a: number, b: number) => `A line joins places ${a} and ${b}.`,
    counts: (from: number, clockwise: boolean) =>
      `The count starts on place ${from}, ${clockwise ? "clockwise" : "anticlockwise"}.`,
    firstPass: (from: number, to: number) =>
      `The arrow drawn shows the first move: from place ${from} to place ${to}.`,
    start: "the jumper's start",
    agrees: "the part supposed agrees",
    breaks: (name: string) => `the part supposed puts here: ${name}`,
    laidOn: (name: string) => `the row gone on with puts here: ${name}`,
    placeTried: "the place tried",
    inRun: "inside the ring tried",
    runTakes: "the ring tried takes in a name",
    front: "front",
    back: "back",
    frontOf: "the front of the row",
    backOf: "the back of the row",
    tried: (name: string) => `the line tried puts here: ${name}`,
    breaksClue: "the line tried breaks a clue here",
    gap: (a: number, b: number): string =>
      a === b ? `The gap round from ${a} back to it` : `The gap from ${a} to ${b}`,
    jumper: (n: number) => `The jumper, on place ${n}`,
    jumped: (n: number, times: number) => `The jumper, on place ${n}, jumps made: ${times}`,
    distance: (n: number) => (n === 0 ? "The goal is met." : `Moves left to the goal: ${n}`),
    unreachable: "The goal cannot be met from here.",
    counted: (n: number) =>
      n === 0 ? "This state is counted." : `Moves left to a state counted: ${n}`,
    noneCounted: "No state counted is left to reach.",
    readOff: "No move here gives the answer: it is read off the row.",
    best: (n: number) => (n === 0 ? "The best is reached." : `Moves left to the best: ${n}`),
    metShort: "The goal is met, but its best is out of reach now.",
    short: "The goal can still be met, but not at its best.",
    layered: "States by moves from the start",
    box: "Options",
    letters: "The notebook's letters",
    boxThing: (name: string, chosen: boolean) => `Options: ${name}${chosen ? ", chosen" : ""}`,
    between: (a: number, b: number) => `The gap between places ${a} and ${b}`,
    linePlaces: (a: number, b: number) => `The line of places ${a} to ${b}`,
    picked: (place: string) => `${place}. Now tap a thing among the options.`,
    pickFirst: "Tap a place first, then a thing among the options.",
    boxKeys:
      "The arrows go on past the places to the row of options. Enter on a place to fill chooses it, and on a thing of the box puts it there.",
    leave: "Leave the line",
    leaves: (name: string) => `${name} leaves the line`,
    // Passes and leaving fit the bar in full words; with a swap each way is said shortly, so the
    // bar keeps to one line and the stage does not move under the finger.
    nameChosen: (name: string, can: Can) => {
      if (!can.swaps && can.passes && can.leaves) {
        return `${name}. Now tap the one just in front to pass, or the button to leave the line.`;
      }
      const ways = [
        ...(can.passes ? ["the one in front to pass"] : []),
        ...(can.swaps ? ["another name to swap"] : []),
        ...(can.leaves ? ["the button to leave"] : []),
      ];
      return ways.length === 0 ? `${name}.` : `${name}. Tap ${listed(ways, "or")}.`;
    },
    changeKeys: (can: Can, joins: boolean) => {
      const ways = [
        ...(can.passes ? ["Enter then on the one just in front passes it"] : []),
        ...(can.swaps ? ["Enter then on another name swaps the two"] : []),
        ...(can.leaves ? ["the button under the line makes it leave"] : []),
      ];
      return [
        ...(ways.length === 0 ? [] : [`Enter on a name chooses it; ${ways.join(", ")}.`]),
        ...(joins
          ? [
              "Enter on the first empty place behind the line, then on a name among the options, makes the name join.",
            ]
          : []),
      ].join(" ");
    },
    gears: (places: number, upright: boolean, gap: boolean) =>
      `${upright ? "A column" : "A row"} of ${places} ${places === 1 ? "gear" : "gears, each touching the next"}${gap ? " but where a gap is drawn" : ""}.`,
    gear: (name: string) => `Gear ${name}`,
    driven: (way: string) => `turns ${way}, as given`,
    drives: "turns the others, its way not told",
    wayAsked: "which way it turns is asked",
    marked: (way: string) => `marked ${way}`,
    apart: "does not touch the next",
    ways: "The ways a gear turns",
    gearChosen: (gear: string) => `${gear}. Now tap the way it turns.`,
    gearFirst: "Tap a gear first, then the way it turns.",
    gearKeys:
      "The arrows go on past the gears to the ways they turn. Enter on a gear chooses it, and on a way marks it.",
    supposedWay: (way: string) => `supposed ${way}`,
    breaksRule: "the ways supposed break the rule here",
    railsBare: "the rails supposed leave it bare",
    railsTwice: "the rails supposed lay a second rail here",
    railsPast: "the rails supposed go on past it, with no post to go to",
    body: {
      log: {
        is: "A log, with a dashed line across it at each place to saw.",
        left: "The left end of the log",
        right: "The right end of the log",
        line: (n: number) => `Line ${n} of the log`,
      },
      pole: {
        is: "A pole to saw into pieces, with no line drawn on it.",
        left: "The left end of the pole",
        right: "The right end of the pole",
        line: (n: number) => `Place ${n} of the pole`,
      },
    },
    sawnAt: "sawn",
    cutTried: "a cut tried here",
    leftWhole: "the cuts tried leave it whole",
    cutPast: "the cuts tried go on to it, where nothing is left to saw off",
    pairOf: (sum: string) => `Pair: ${sum} together`,
    pairedIn: (sum: number) => `in a pair, ${sum} together`,
    pairedTwice: "in a pair with itself, counted twice",
    pairedAlone: "added alone",
    pairedNone: "left out of the pairs",
    pairLeaves: (left: string) => `Pair: leaves ${left}`,
    pairedLeaves: (left: string) => `in a pair, which leaves ${left}`,
    pairedOff: "taken away alone",
    signed: (away: boolean): string => (away ? "taken away" : "added"),
    stepWritten: (step: string) =>
      step.startsWith("−") ? `${step.slice(1)} less` : `step ${step}`,
    nextStep: "Next step",
    stepAsked: "which step stands here?",
    stepAskedAfter: "and after it, which step?",
    lists: (labels: readonly string[]) =>
      `Lists of numbers, one under the other: ${labels.join("; ")}.`,
    nextNumber: "Next number",
    listMore: "and so on",
    listRoom: "nothing yet",
    numberTried: "the number tried stands here",
    numberOut: (n: number, before: number | null, after: number | null) =>
      before === null
        ? `the number tried, ${n}, is ${n < (after ?? 0) ? "less" : "greater"} than the first`
        : after === null
          ? `the number tried, ${n}, is less than the last, ${before}`
          : `the number tried, ${n}, falls between ${before} and ${after}`,
  },
  ru: {
    undo: "Отменить",
    reset: "Заново",
    refused: "Так ходить нельзя.",
    spacing: "Между местами",
    each: (of: "cut" | "gap"): string => (of === "cut" ? "Один распил" : "Один промежуток"),
    most: "наибольшее",
    least: "наименьшее",
    jump: (back: boolean, upright: boolean): string =>
      upright ? (back ? "Прыжок вниз" : "Прыжок вверх") : back ? "Прыжок назад" : "Прыжок вперёд",
    figure: (squares: number, added: number, white: number): string =>
      `фигура из ${squares} ${squares % 10 === 1 && squares % 100 !== 11 ? "клетки" : "клеток"}${added === 0 ? "" : `, добавлено: ${added}`}${white === 0 ? "" : `, и белых: ${white}`}`,
    square: (row: number, column: number, place: number, added: boolean): string =>
      `Клетка на месте ${place}, ряд ${row}, столбец ${column}${added ? ", добавлена" : ""}`,
    brace: (from: number, to: number, worth: string): string =>
      `${from === to ? `Весь круг от места ${from}` : `От места ${from} до места ${to}`}: ${worth}`,
    line: (places: number, first: number, last: number, shape: string) =>
      `${shape === "upright" ? "Вертикальная линия" : shape === "row" ? "Линия" : "Кольцо"} из ${places} мест, от ${first} до ${last}.`,
    goesOn: "Ряд продолжается дальше.",
    keys: "Стрелки ведут по местам.",
    enter: (what: "post" | "cut" | "cross" | "jump" | "pair" | "next" | "step"): string =>
      ({
        post: "Enter ставит столб на место.",
        cut: "Enter пилит линию у места.",
        cross: "Enter зачёркивает место или убирает крест.",
        jump: "Enter на месте, куда прыгун попадает, — прыжок туда.",
        pair: "Enter на карточке выбирает её, а потом на другой — соединяет две в пару; на карточке из пары — разъединяет их.",
        next: "Enter за последним числом списка кладёт следующее число.",
        step: "Enter за последней написанной прибавкой пишет следующую.",
      })[what],
    shiftCut: "Shift и Enter пилят линию у места.",
    cutHow: "Чтобы распилить линию, проведи поперёк неё у места.",
    place: (n: number) => `Место ${n}`,
    placeBack: (n: number) => `Место ${n} с конца`,
    post: "столб",
    cutAt: "распил",
    crossedOut: "зачёркнуто",
    after: (n: number, held: string) => `После поворота, место ${n}: ${held}`,
    afterUntold: (n: number) => `После поворота, место ${n}: не сказано`,
    turned: "Рядом — то же кольцо после поворота.",
    unseen: (places: string) => `Кольцо нарисовано не целиком, видны только места: ${places}.`,
    chord: (a: number, b: number) => `Линия соединяет места ${a} и ${b}.`,
    counts: (from: number, clockwise: boolean) =>
      `Счёт — с места ${from}, ${clockwise ? "по часовой стрелке" : "против часовой стрелки"}.`,
    firstPass: (from: number, to: number) =>
      `Нарисованная стрелка показывает первый ход: с места ${from} на место ${to}.`,
    start: "старт прыгуна",
    agrees: "часть-догадка совпадает",
    breaks: (name: string) => `часть-догадка ставит сюда: ${name}`,
    laidOn: (name: string) => `продолжение ряда ставит сюда: ${name}`,
    placeTried: "пробное место",
    inRun: "внутри пробного кольца",
    runTakes: "в пробное кольцо попало имя",
    front: "начало",
    back: "конец",
    frontOf: "начало ряда",
    backOf: "конец ряда",
    tried: (name: string) => `пробная очередь ставит сюда: ${name}`,
    breaksClue: "пробная очередь здесь нарушает условие",
    gap: (a: number, b: number): string =>
      a === b ? `Промежуток по кругу от ${a} к нему же` : `Промежуток от ${a} до ${b}`,
    jumper: (n: number) => `Прыгун на месте ${n}`,
    jumped: (n: number, times: number) => `Прыгун на месте ${n}, прыжков: ${times}`,
    distance: (n: number) => (n === 0 ? "Цель выполнена." : `Осталось ходов до цели: ${n}`),
    unreachable: "Отсюда цель не выполнить.",
    counted: (n: number) =>
      n === 0 ? "Это состояние засчитано." : `Осталось ходов до засчитанного: ${n}`,
    noneCounted: "Засчитанного состояния отсюда не достичь.",
    readOff: "Ход здесь ответа не даст: его читают по ряду.",
    best: (n: number) => (n === 0 ? "Лучшее достигнуто." : `Осталось ходов до лучшего: ${n}`),
    metShort: "Цель выполнена, но лучшего теперь не достичь.",
    short: "Цель ещё выполнима, но не лучшим образом.",
    layered: "Состояния по числу ходов от начала",
    box: "Варианты",
    letters: "Буквы тетради",
    boxThing: (name: string, chosen: boolean) => `Варианты: ${name}${chosen ? ", выбрано" : ""}`,
    between: (a: number, b: number) => `Промежуток между местами ${a} и ${b}`,
    linePlaces: (a: number, b: number) => `Строка мест с ${a} по ${b}`,
    picked: (place: string) => `${place}. Теперь нажми на вещь среди вариантов.`,
    pickFirst: "Сначала нажми на место, потом на вещь среди вариантов.",
    boxKeys:
      "Стрелки ведут дальше мест к вариантам. Enter на месте, которое заполняют, выбирает его, а на варианте кладёт его туда.",
    leave: "Уйти из очереди",
    leaves: (name: string) => `${name} уходит из очереди`,
    nameChosen: (name: string, can: Can) => {
      if (!can.swaps && can.passes && can.leaves) {
        return `${name}. Теперь нажми на того, кто прямо перед ним, — обгон, или на кнопку — уйти из очереди.`;
      }
      const ways = [
        ...(can.passes ? ["на того, кто впереди, — обгон"] : []),
        ...(can.swaps ? ["на другое имя — обмен"] : []),
        ...(can.leaves ? ["на кнопку — уйти"] : []),
      ];
      return ways.length === 0 ? `${name}.` : `${name}. Нажми ${listed(ways, "или")}.`;
    },
    changeKeys: (can: Can, joins: boolean) => {
      const ways = [
        ...(can.passes ? ["Enter потом на том, кто прямо перед ним, — обгон"] : []),
        ...(can.swaps ? ["Enter потом на другом имени — обмен местами"] : []),
        ...(can.leaves ? ["кнопка под линией — уход"] : []),
      ];
      return [
        ...(ways.length === 0 ? [] : [`Enter на имени выбирает его; ${ways.join(", ")}.`]),
        ...(joins
          ? [
              "Enter на первом пустом месте за очередью, потом на имени среди вариантов — имя встаёт в конец.",
            ]
          : []),
      ].join(" ");
    },
    gears: (places: number, upright: boolean, gap: boolean) =>
      `${upright ? "Столбик" : "Ряд"} из ${places} ${places % 10 === 1 && places % 100 !== 11 ? "шестерни" : "шестерён"}${places === 1 ? "" : ", каждая касается следующей"}${gap ? ", кроме нарисованного промежутка" : ""}.`,
    gear: (name: string) => `Шестерня ${name}`,
    driven: (way: string) => `крутится ${way}, так дано`,
    drives: "крутит остальные, в какую сторону — не сказано",
    wayAsked: "спрашивают, как она крутится",
    marked: (way: string) => `отмечено: ${way}`,
    apart: "не касается следующей",
    ways: "Как крутится шестерня",
    gearChosen: (gear: string) => `${gear}. Теперь нажми, как она крутится.`,
    gearFirst: "Сначала нажми на шестерню, потом — как она крутится.",
    gearKeys:
      "Стрелки ведут дальше шестерён к тому, как они крутятся. Enter на шестерне выбирает её, а на направлении отмечает его.",
    supposedWay: (way: string) => `догадка: ${way}`,
    breaksRule: "догадка здесь нарушает правило",
    railsBare: "здесь догадка не кладёт перекладины",
    railsTwice: "здесь догадка кладёт вторую перекладину",
    railsPast: "догадка ведёт перекладину дальше, где нет столба",
    body: {
      log: {
        is: "Бревно, на каждом месте распила — пунктирная линия.",
        left: "Левый конец бревна",
        right: "Правый конец бревна",
        line: (n: number) => `Линия ${n} на бревне`,
      },
      pole: {
        is: "Шест, который пилят на куски, линий на нём нет.",
        left: "Левый конец шеста",
        right: "Правый конец шеста",
        line: (n: number) => `Место ${n} на шесте`,
      },
    },
    sawnAt: "распилено",
    cutTried: "здесь пробный распил",
    leftWhole: "пробные распилы оставили её целой",
    cutPast: "сюда попал лишний пробный распил, отпиливать здесь нечего",
    pairOf: (sum: string) => `Пара: вместе ${sum}`,
    pairedIn: (sum: number) => `в паре, вместе ${sum}`,
    pairedTwice: "в паре с самой собой, посчитана дважды",
    pairedAlone: "прибавлена отдельно",
    pairedNone: "осталась без пары",
    pairLeaves: (left: string) => `Пара: остаётся ${left}`,
    pairedLeaves: (left: string) => `в паре, от неё остаётся ${left}`,
    pairedOff: "вычтена отдельно",
    signed: (away: boolean): string => (away ? "со знаком минус" : "со знаком плюс"),
    stepWritten: (step: string) =>
      step.startsWith("−") ? `на ${step.slice(1)} меньше` : `прибавка ${step}`,
    nextStep: "Следующая прибавка",
    stepAsked: "какая здесь прибавка?",
    stepAskedAfter: "а какая прибавка после неё?",
    lists: (labels: readonly string[]) => `Списки чисел друг под другом: ${labels.join("; ")}.`,
    nextNumber: "Следующее число",
    listMore: "и так далее",
    listRoom: "пока пусто",
    numberTried: "пробное число стоит здесь",
    numberOut: (n: number, before: number | null, after: number | null) =>
      before === null
        ? `пробное число ${n} ${n < (after ?? 0) ? "меньше" : "больше"} первого`
        : after === null
          ? `пробное число ${n} меньше последнего, ${before}`
          : `пробное число ${n} попадает между ${before} и ${after}`,
  },
};

export type Words = (typeof words)["en"];

/** The drawing's words in a language. */
export function text(lang: Language): Words {
  return words[lang];
}

// What a mark of a gear's way is refused for, where a code says otherwise on a line of things.
const gearReasons: Record<Language, Record<string, string>> = {
  en: {
    "no-place": "There is no such gear.",
    given: "The way this gear turns is given.",
    "not-a-way": "A gear turns clockwise, anticlockwise or not at all.",
  },
  ru: {
    "no-place": "Такой шестерни нет.",
    given: "Как крутится эта шестерня, уже дано.",
    "not-a-way": "Шестерня крутится по часовой стрелке, против неё или не крутится.",
  },
};

// What a cut at an end of a log or a pole is refused for.
const endReasons: Record<Language, Readonly<Record<Body, string>>> = {
  en: {
    log: "This is the log's end: nothing to saw off here.",
    pole: "This is the pole's end: nothing to saw off here.",
  },
  ru: {
    log: "Это конец бревна: отпиливать здесь нечего.",
    pole: "Это конец шеста: отпиливать здесь нечего.",
  },
};

/**
 * What the drawing says of a move the rules refused, by its short code, and by what the line is: a
 * line of gears, a log or a pole, or none of them.
 */
export function refusal(reason: string, lang: Language, on: "gears" | Body | null = null): string {
  const own =
    on === "gears"
      ? gearReasons[lang][reason]
      : on !== null && reason === "end"
        ? endReasons[lang][on]
        : undefined;
  return own ?? reasons[lang][reason] ?? words[lang].refused;
}

/** A counter's name, the code itself for a counter the words lack. */
export function counterName(name: string, lang: Language): string {
  return counters[lang][name] ?? name;
}

// A Russian adjective of colour agrees with its noun: masculine, feminine or neuter, by its index.
type Gender = 0 | 1 | 2;

const colourWords: Record<Language, Readonly<Record<Color, readonly [string, string, string]>>> = {
  en: {
    red: ["red", "red", "red"],
    orange: ["orange", "orange", "orange"],
    yellow: ["yellow", "yellow", "yellow"],
    green: ["green", "green", "green"],
    blue: ["blue", "blue", "blue"],
    purple: ["purple", "purple", "purple"],
    pink: ["pink", "pink", "pink"],
    white: ["white", "white", "white"],
  },
  ru: {
    red: ["красный", "красная", "красное"],
    orange: ["оранжевый", "оранжевая", "оранжевое"],
    yellow: ["жёлтый", "жёлтая", "жёлтое"],
    green: ["зелёный", "зелёная", "зелёное"],
    blue: ["синий", "синяя", "синее"],
    purple: ["фиолетовый", "фиолетовая", "фиолетовое"],
    pink: ["розовый", "розовая", "розовое"],
    white: ["белый", "белая", "белое"],
  },
};

const shapeWords: Record<Language, Readonly<Record<Shape, readonly [string, Gender]>>> = {
  en: {
    circle: ["circle", 0],
    square: ["square", 0],
    triangle: ["triangle", 0],
    diamond: ["diamond", 0],
    star: ["star", 0],
    moon: ["moon", 0],
    heart: ["heart", 0],
  },
  ru: {
    circle: ["круг", 0],
    square: ["квадрат", 0],
    triangle: ["треугольник", 0],
    diamond: ["ромб", 0],
    star: ["звезда", 1],
    moon: ["луна", 1],
    heart: ["сердце", 2],
  },
};

// A picture's name in English and in Russian, by the language's place: a picture comes with both.
const pictureWords: Readonly<Record<Picture, readonly [en: string, ru: string]>> = {
  balloon: ["balloon", "воздушный шарик"],
  bell: ["bell", "колокольчик"],
  bicycle: ["bicycle", "велосипед"],
  boat: ["boat", "лодка"],
  bus: ["bus", "автобус"],
  car: ["car", "машина"],
  drum: ["drum", "барабан"],
  flag: ["flag", "флажок"],
  gift: ["gift", "подарок"],
  helicopter: ["helicopter", "вертолёт"],
  kite: ["kite", "воздушный змей"],
  robot: ["robot", "робот"],
  ship: ["ship", "корабль"],
  "teddy-bear": ["teddy bear", "плюшевый мишка"],
  tractor: ["tractor", "трактор"],
  trophy: ["trophy", "кубок"],
  trumpet: ["trumpet", "труба"],
  dress: ["dress", "платье"],
  "t-shirt": ["T-shirt", "футболка"],
  lemon: ["lemon", "лимон"],
  pear: ["pear", "груша"],
  "maple-leaf": ["maple leaf", "кленовый лист"],
  rock: ["stone", "камень"],
  shell: ["shell", "ракушка"],
  house: ["house", "домик"],
  tent: ["tent", "палатка"],
  "juice-box": ["juice box", "коробка сока"],
  girl: ["girl", "девочка"],
  boy: ["boy", "мальчик"],
  bear: ["bear", "медведь"],
  camel: ["camel", "верблюд"],
  chick: ["chick", "цыплёнок"],
  cow: ["cow", "корова"],
  crab: ["crab", "краб"],
  duck: ["duck", "утка"],
  elephant: ["elephant", "слон"],
  fox: ["fox", "лиса"],
  frog: ["frog", "лягушка"],
  giraffe: ["giraffe", "жираф"],
  goat: ["goat", "коза"],
  grasshopper: ["grasshopper", "кузнечик"],
  hedgehog: ["hedgehog", "ёж"],
  kangaroo: ["kangaroo", "кенгуру"],
  koala: ["koala", "коала"],
  monkey: ["monkey", "обезьяна"],
  owl: ["owl", "сова"],
  panda: ["panda", "панда"],
  pig: ["pig", "свинья"],
  rabbit: ["rabbit", "кролик"],
  sheep: ["sheep", "овца"],
  tiger: ["tiger", "тигр"],
  zebra: ["zebra", "зебра"],
  egg: ["egg", "яйцо"],
  cake: ["cake", "торт"],
  pie: ["pie", "пирог"],
  apple: ["apple", "яблоко"],
  banana: ["banana", "банан"],
  peach: ["peach", "персик"],
  strawberry: ["strawberry", "клубника"],
  hat: ["hat", "шляпа"],
  boot: ["boot", "сапог"],
  scarf: ["scarf", "шарф"],
  rocket: ["rocket", "ракета"],
  "nesting-doll": ["nesting doll", "матрёшка"],
  guitar: ["guitar", "гитара"],
  basketball: ["basketball", "баскетбольный мяч"],
  brick: ["brick", "кирпич"],
  cat: ["cat", "кошка"],
  mouse: ["mouse", "мышка"],
  "alarm-clock": ["alarm clock", "будильник"],
  paperclip: ["paper clip", "скрепка"],
  key: ["key", "ключ"],
  pencil: ["pencil", "карандаш"],
  crayon: ["crayon", "мелок"],
  ruler: ["ruler", "линейка"],
  carrot: ["carrot", "морковка"],
  pineapple: ["pineapple", "ананас"],
  teapot: ["teapot", "чайник"],
  cup: ["cup", "чашка"],
  spoon: ["spoon", "ложка"],
  basket: ["basket", "корзинка"],
  melon: ["melon", "дыня"],
  potato: ["potato", "картошка"],
  cucumber: ["cucumber", "огурец"],
  onion: ["onion", "луковица"],
  book: ["book", "книга"],
  notebook: ["notebook", "тетрадь"],
  "green-apple": ["green apple", "зелёное яблоко"],
  kiwi: ["kiwi", "киви"],
  mango: ["mango", "манго"],
  watermelon: ["watermelon", "арбуз"],
  tomato: ["tomato", "помидор"],
  croissant: ["croissant", "круассан"],
  doughnut: ["doughnut", "пончик"],
  rose: ["rose", "роза"],
  football: ["football", "футбольный мяч"],
  volleyball: ["volleyball", "волейбольный мяч"],
  "tennis-ball": ["tennis ball", "теннисный мяч"],
  scooter: ["scooter", "самокат"],
  bee: ["bee", "пчела"],
  bird: ["bird", "птичка"],
  butterfly: ["butterfly", "бабочка"],
  fish: ["fish", "рыбка"],
  hen: ["hen", "курица"],
  horse: ["horse", "лошадь"],
  parrot: ["parrot", "попугай"],
  swan: ["swan", "лебедь"],
  cupcake: ["cupcake", "кекс"],
  lollipop: ["lollipop", "леденец"],
  umbrella: ["umbrella", "зонт"],
  cap: ["cap", "кепка"],
  "yo-yo": ["yo-yo", "йо-йо"],
  turtle: ["turtle", "черепаха"],
  tulip: ["tulip", "тюльпан"],
  sunflower: ["sunflower", "подсолнух"],
  castle: ["castle", "замок"],
  island: ["island", "остров"],
  mountain: ["mountain", "гора"],
  aubergine: ["aubergine", "баклажан"],
  broccoli: ["broccoli", "брокколи"],
  corn: ["corn", "кукуруза"],
  garlic: ["garlic", "чеснок"],
  mushroom: ["mushroom", "гриб"],
  pepper: ["pepper", "перец"],
  bread: ["bread", "хлеб"],
  clover: ["clover", "клевер"],
  cactus: ["cactus", "кактус"],
  penguin: ["penguin", "пингвин"],
  snail: ["snail", "улитка"],
  blueberries: ["blueberries", "черника"],
  cherries: ["cherries", "вишни"],
  coconut: ["coconut", "кокос"],
  grapes: ["grapes", "виноград"],
  biscuit: ["biscuit", "печенье"],
  cheese: ["cheese", "сыр"],
  honey: ["honey", "мёд"],
  milk: ["milk", "молоко"],
  pizza: ["pizza", "пицца"],
  cloud: ["cloud", "облако"],
  "fir-tree": ["fir tree", "ёлка"],
  rainbow: ["rainbow", "радуга"],
  snowflake: ["snowflake", "снежинка"],
  sun: ["sun", "солнце"],
  dog: ["dog", "собака"],
  dolphin: ["dolphin", "дельфин"],
  octopus: ["octopus", "осьминог"],
  whale: ["whale", "кит"],
  gloves: ["gloves", "перчатки"],
  socks: ["socks", "носки"],
  lion: ["lion", "лев"],
  bucket: ["bucket", "ведро"],
  candle: ["candle", "свеча"],
  crown: ["crown", "корона"],
  lantern: ["lantern", "фонарь"],
  lorry: ["lorry", "грузовик"],
  ladybird: ["ladybird", "божья коровка"],
  "palm-tree": ["palm tree", "пальма"],
  "puzzle-piece": ["puzzle piece", "кусочек пазла"],
  tree: ["tree", "дерево"],
  snowman: ["snowman", "снеговик"],
  moon: ["moon", "луна"],
  glasses: ["glasses", "очки"],
  shoe: ["shoe", "ботинок"],
  backpack: ["backpack", "рюкзак"],
  ring: ["ring", "кольцо"],
  button: ["button", "пуговица"],
  aeroplane: ["aeroplane", "самолёт"],
  cherry: ["cherry", "вишня"],
  nut: ["nut", "орех"],
  log: ["log", "бревно"],
  star: ["star", "звезда"],
  envelope: ["envelope", "конверт"],
  chestnut: ["chestnut", "каштан"],
  flower: ["flower", "цветок"],
  saucer: ["saucer", "блюдце"],
  daisy: ["daisy", "ромашка"],
  medal: ["medal", "медаль"],
  magnet: ["magnet", "магнит"],
  die: ["die", "игральный кубик"],
  scissors: ["scissors", "ножницы"],
  orange: ["orange", "апельсин"],
  train: ["train", "поезд"],
  "hockey-stick": ["hockey stick", "клюшка"],
  water: ["glass of water", "стакан воды"],
};

// The Russian noun for dots after a number: 1 точка, 2–4 точки, 5–20 точек, 21 точка.
function russianDots(n: number): string {
  const tens = n % 100;
  const ones = n % 10;
  if (tens >= 11 && tens <= 14) return "точек";
  if (ones === 1) return "точка";
  if (ones >= 2 && ones <= 4) return "точки";
  return "точек";
}

/**
 * What a thing is, in words: a bead by its colour, a shape with its colour, a card, a picture, a
 * figure by its squares, how many of them its stage added, and its white ones.
 */
export function thingName(thing: Thing, lang: Language): string {
  if ("bead" in thing) return colourWords[lang][thing.bead][1];
  if ("shape" in thing) {
    const [noun, gender] = shapeWords[lang][thing.shape];
    return `${colourWords[lang][thing.color][gender]} ${noun}`;
  }
  if ("card" in thing) {
    const n = thing.card;
    if (!thing.dots) return String(n);
    if (lang === "ru") return n === 0 ? "без точек" : `${n} ${russianDots(n)}`;
    return n === 0 ? "no dots" : `${n} ${n === 1 ? "dot" : "dots"}`;
  }
  if ("figure" in thing) {
    const squares = squaresOf(thing);
    const added = squares.filter((square) => square.added).length;
    return text(lang).figure(squares.length, added, whitesOf(thing).length);
  }
  return thing.name ?? pictureWords[thing.picture][lang === "ru" ? 1 : 0];
}

/** A colour named by itself, in Russian in the masculine, as a colour is named: «красный». */
export const colourName = (color: Color, lang: Language): string => colourWords[lang][color][0];

/** A gear's colour, in Russian agreeing with «шестерня». */
export const gearColour = (color: Color, lang: Language): string => colourWords[lang][color][1];

const wayWords: Record<Language, Readonly<Record<Way, string>>> = {
  en: { clockwise: "clockwise", anticlockwise: "anticlockwise", still: "still" },
  ru: {
    clockwise: "по часовой стрелке",
    anticlockwise: "против часовой стрелки",
    still: "не крутится",
  },
};

/** A way a gear turns, in words; with a capital, as a way of the panel names itself. */
export function wayName(way: Way, lang: Language, capital = false): string {
  const said = wayWords[lang][way];
  return capital ? `${said.charAt(0).toUpperCase()}${said.slice(1)}` : said;
}

/**
 * What a place or a thing of the box holds, in words: a thing by its name — a queue's name as the
 * scene writes it —, the option "It cannot be told" by its words, the asked "?", or empty.
 */
export function heldName(
  held: Held,
  things: ReadonlyMap<string, Thing>,
  lang: Language,
  untold: string | null = null,
): string {
  if (held === null) return lang === "ru" ? "пусто" : "empty";
  if (held === UNTOLD && untold !== null) return untold;
  const thing = things.get(held);
  return thing === undefined ? ASKED : thingName(thing, lang);
}

/**
 * The words of a step that are a kind's own, where its names stand on no places of a queue: the
 * pair given, one to each, and the name a try leaves with nothing.
 */
export interface StepWords {
  readonly given: string;
  readonly oneEach: string;
  readonly stuck: (n: number, name: string) => string;
}

/** The words of why a step of a queue's derivation takes places from a name. */
const reasonWords: Record<
  Language,
  StepWords & {
    readonly clues: (numbers: readonly number[]) => string;
    readonly step: (n: number, why: string) => string;
  }
> = {
  en: {
    clues: (numbers) =>
      numbers.length === 1
        ? `clue ${numbers[0]}`
        : `clues ${numbers.slice(0, -1).join(", ")} and ${numbers.at(-1)}`,
    given: "the name given on its place",
    oneEach: "one name to a place",
    step: (n, why) => `Step ${n}: by ${why}.`,
    stuck: (n, name) => `Step ${n}: a try, which leaves ${name} no place.`,
  },
  ru: {
    clues: (numbers) =>
      numbers.length === 1
        ? `условию ${numbers[0]}`
        : `условиям ${numbers.slice(0, -1).join(", ")} и ${numbers.at(-1)}`,
    given: "месту, где имя дано",
    oneEach: "правилу «на месте одно имя»",
    step: (n, why) => `Шаг ${n}: по ${why}.`,
    stuck: (n, name) => `Шаг ${n}: проба. ${name}: места не остаётся.`,
  },
};

/**
 * What the bar says of a step of a queue's derivation: its number and why — the clues by their
 * places in the statement's order, never their words, the name given, one name to a place —, or of
 * a try the name it leaves with no place. Another kind on the core of constraints says the same
 * line with its own words of the three that speak of a queue.
 */
export function stepLine(step: NonNullable<Told["step"]>, lang: Language, own?: StepWords): string {
  const said = { ...reasonWords[lang], ...own };
  if ("stuck" in step) return said.stuck(step.n, step.stuck);
  const numbers = step.by.filter((reason): reason is number => typeof reason === "number");
  const why = [
    ...(numbers.length > 0 ? [said.clues(numbers)] : []),
    ...(step.by.includes("given") ? [said.given] : []),
    ...(step.by.includes("one-each") ? [said.oneEach] : []),
  ];
  return said.step(step.n, why.join(lang === "ru" ? " и " : " and "));
}
