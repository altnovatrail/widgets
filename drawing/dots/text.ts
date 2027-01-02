// The words of the panel of dots in the text language: the parts' labels for a screen reader
// and the log of calls — a piece by its number, a point by its name, a stretch of a line by its two
// points, a band by its colour and its side by its number, a stick, an empty place and a cell of
// a lattice of sticks, a symbol of a text and a place of it, a plane figure and its side by its
// number, one inside it among them, a cell of a sheet of squared paper and the tray of the squares
// made, the row of options and its things, the line of
// copies, its empty copy and a copy by its pieces, the line of figures the tutor shows — and what a
// part shows of the state, a band checked and its sides' steps among it, and of the tutor's showing,
// the answer, the figures shown, a stick shared, a cell of a square shown and a stick's place a
// move puts it on or takes it from —, and a side's length, given, asked or written, its ticks and
// the steps pushed out, and a side walked, a line of a figure drawn, its number in a stroke shown
// and the point the pencil stands at; a sheet cut apart, its sides, its cuts and their edges, a
// triangle in its rectangle, the places its top slides to and its height, the buttons that lay the
// parts apart and the height, and how many lines a point of a ring has; the panel's name and its keys; and what it says of a tap
// the rules refuse. A point's name is said as the scene gives it. A language it lacks falls back
// to English.

import type { Strip } from "../../kinds/dots/areas.js";
import type { BandColor as Color, FigureColor, Laid, Look, Side } from "../../kinds/dots/bands.js";
import type { Copy } from "../../kinds/dots/copies.js";
import { colourName, gearColour, type Language } from "../line/text.js";
import { angleRefusal } from "./anglesText.js";
import { regionRefusal } from "./regionsText.js";
import { roundRefusal } from "./roundsText.js";

export { type Language, language } from "../line/text.js";

const words = {
  en: {
    piece: "Piece",
    one: "piece",
    many: "pieces",
    point: "Point",
    stretch: "Line",
    options: "Options",
    copies: "Copies",
    empty: "Empty copy",
    copy: "Copy",
    shaded: "shaded",
    chosen: "chosen",
    kept: "kept",
    panel: "Figures in a drawing.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    nonePicked: "Shade the pieces of a figure first, then tap the empty copy.",
    keptAlready: "That copy is kept already.",
    refused: "That tap is not allowed.",
    band: "Band",
    shape: "Shape",
    side: "side",
    checked: "checked",
    squareCorners: "square corners",
    corner: "corner",
    sideRinged: "ringed",
    cornerRinged: "ringed",
    across: "across",
    down: "down",
    answer: "answer",
    shared: "shared",
    inSquare: "in a square shown",
    goes: "a stick goes here",
    leaves: "the stick leaves",
    shown: "Figures shown",
    figures: "figures",
    stick: "Stick",
    place: "Place",
    cell: "Cell",
    vacant: "empty",
    laid: "stick laid",
    sticksPanel: "Sticks laid on a table.",
    taken: "A stick lies there already.",
    digit: "Digit",
    sign: "Sign",
    reads: "reads",
    noDigit: "no digit",
    noSign: "no sign",
    lifted: "lifted",
    digitsPanel: "Digits laid with sticks.",
    figure: "Figure",
    edge: "Side",
    asked: "asked",
    written: "written",
    ticks: "ticks",
    pushed: "steps pushed",
    planePanel: "A figure with the lengths of its sides.",
    noSide: "Tap a side of the figure first, then its length.",
    given: "That side's length is given already.",
    walked: "walked",
    notNext: "Go along the edge: tap the side the ladybird faces.",
    walkedRound: "The ladybird has gone all the way round.",
    walkFirst: "First walk the ladybird all the way round.",
    noStep: "Tap a step going across or a step going down.",
    inner: "Side inside",
    run: "Sides",
    insideSide: "This side has gone inside: it is not on the edge.",
    counted: "counted",
    planePart: "Part",
    insideRectangle: "Rectangle inside",
    strip: "Path",
    top: "top",
    right: "right",
    bottom: "bottom",
    left: "left",
    shorts: "short sides",
    sideFirst: "First tap a side, then a number.",
    notInPart: "Tap a side of the tinted part.",
    whole: "whole square",
    half: "half a square",
    part: "part of a square",
    joined: "joined",
    tray: "Squares made of halves",
    made: "squares made",
    squaresPanel: "A figure on squared paper.",
    noHalf: "That square is not a half. Tap half a square.",
    joinedAlready: "That half is joined already.",
    lastStick: "Leave this stick: it is the last one here.",
    equalsStays: "The equals sign keeps both its sticks.",
    "as-wholes": "each half counted as a whole square",
    "left-out": "halves not counted",
    "in-twos": "two halves counted as one square",
    strokePanel: "A figure of points and lines.",
    drawn: "drawn",
    pencil: "draw from here",
    order: "line of the stroke",
    here: "The pencil is here. Tap a point that a line leads to.",
    noLine: "No line leads there from here.",
    drawnAlready: "This line is drawn.",
    drawnWhole: "Every line is drawn.",
    sheet: "Sheet",
    together: "whole",
    apart: "parts drawn apart",
    sheetSide: "Side",
    cut: "Cut",
    cutEdge: "edge",
    pullApart: "Pull apart",
    putTogether: "Put together",
    sheetPanel: "A sheet cut into parts.",
    rectangle: "Rectangle",
    triangle: "Triangle",
    topPlace: "Place for the top",
    topAt: "top above",
    topHere: "the top is here",
    height: "Height",
    undrawn: "not drawn",
    drawHeight: "Draw the height",
    takeHeight: "Take the height away",
    trianglePanel: "A triangle inside a rectangle.",
    there: "The top is there already.",
    of: "of",
    lines: "lines",
    never: "never",
    ringPanel: "Points to join with lines.",
    itself: "A line joins two points. Tap another point.",
    anAnswer: "This number is an answer, not a side's.",
    aSide: "This number goes on a side.",
  },
  ru: {
    piece: "Кусок",
    one: "кусок",
    many: "куски",
    point: "Точка",
    stretch: "Отрезок",
    options: "Варианты",
    copies: "Копии",
    empty: "Пустая копия",
    copy: "Копия",
    shaded: "закрашен",
    chosen: "выбрано",
    kept: "сохранено",
    panel: "Фигуры на рисунке.",
    keys: "Стрелки ведут по тому, на что можно нажать; Enter или пробел нажимает.",
    nonePicked: "Сначала закрась куски фигуры, потом нажми на пустую копию.",
    keptAlready: "Такая копия уже есть.",
    refused: "Так нажать нельзя.",
    band: "Резинка",
    shape: "Фигура",
    side: "сторона",
    checked: "проверена",
    squareCorners: "прямые углы",
    corner: "угол",
    sideRinged: "обведена",
    cornerRinged: "обведён",
    across: "вбок",
    down: "вниз",
    answer: "ответ",
    shared: "общая",
    inSquare: "в показанном квадрате",
    goes: "сюда кладётся палочка",
    leaves: "палочка уходит отсюда",
    shown: "Показанные фигуры",
    figures: "фигуры",
    stick: "Палочка",
    place: "Место",
    cell: "Клетка",
    vacant: "пусто",
    laid: "палочка положена",
    sticksPanel: "Палочки на столе.",
    taken: "Здесь уже лежит палочка.",
    digit: "Цифра",
    sign: "Знак",
    reads: "читается как",
    noDigit: "не цифра",
    noSign: "не знак",
    lifted: "поднята",
    digitsPanel: "Цифры из палочек.",
    figure: "Фигура",
    edge: "Сторона",
    asked: "спрошена",
    written: "написано",
    ticks: "засечки",
    pushed: "ступеньки вынесены",
    planePanel: "Фигура с длинами сторон.",
    noSide: "Сначала нажми на сторону фигуры, потом на её длину.",
    given: "Длина этой стороны уже дана.",
    walked: "пройдена",
    notNext: "Иди по краю: нажми на ту сторону, куда смотрит божья коровка.",
    walkedRound: "Божья коровка уже обошла весь край.",
    walkFirst: "Сначала проведи божью коровку по всему краю.",
    noStep: "Нажми на ступеньку, которая идёт вбок или вниз.",
    inner: "Сторона внутри",
    run: "Стороны",
    insideSide: "Эта сторона ушла внутрь: на краю её нет.",
    counted: "посчитана",
    planePart: "Часть",
    insideRectangle: "Прямоугольник внутри",
    strip: "Дорожка",
    top: "сверху",
    right: "справа",
    bottom: "снизу",
    left: "слева",
    shorts: "коротких сторон",
    sideFirst: "Сначала нажми на сторону, потом на число.",
    notInPart: "Нажми на сторону закрашенной части.",
    whole: "целая клетка",
    half: "половинка",
    part: "часть клетки",
    joined: "сложена",
    tray: "Клетки из половинок",
    made: "сложено клеток",
    squaresPanel: "Фигура на клетчатой бумаге.",
    noHalf: "Это не половинка. Нажми на половинку клетки.",
    joinedAlready: "Эта половинка уже сложена.",
    lastStick: "Эту палочку не трогай: она здесь последняя.",
    equalsStays: "У знака «равно» обе палочки остаются на месте.",
    "as-wholes": "каждая половинка посчитана как целая клетка",
    "left-out": "половинки не посчитаны",
    "in-twos": "две половинки посчитаны как одна клетка",
    strokePanel: "Фигура из точек и линий.",
    drawn: "проведён",
    pencil: "веди отсюда",
    order: "линия росчерка",
    here: "Карандаш уже здесь. Нажми на точку, куда ведёт линия.",
    noLine: "Отсюда туда линия не ведёт.",
    drawnAlready: "Эта линия уже есть.",
    drawnWhole: "Все линии уже проведены.",
    sheet: "Лист",
    together: "целый",
    apart: "части раздвинуты",
    sheetSide: "Сторона",
    cut: "Разрез",
    cutEdge: "край",
    pullApart: "Раздвинуть",
    putTogether: "Сдвинуть",
    sheetPanel: "Лист, разрезанный на части.",
    rectangle: "Прямоугольник",
    triangle: "Треугольник",
    topPlace: "Место для вершины",
    topAt: "вершина над",
    topHere: "вершина здесь",
    height: "Высота",
    undrawn: "не проведена",
    drawHeight: "Провести высоту",
    takeHeight: "Убрать высоту",
    trianglePanel: "Треугольник внутри прямоугольника.",
    there: "Вершина уже здесь.",
    of: "из",
    lines: "линии",
    never: "никогда",
    ringPanel: "Точки, которые соединяют линиями.",
    itself: "Линия соединяет две точки. Нажми на другую точку.",
    anAnswer: "Это число — ответ, на сторону его не ставят.",
    aSide: "Это число ставят на сторону.",
  },
} as const;

/**
 * What the panel says of a tap the rules refused, by their short code: a copy kept of no piece
 * shaded, or of pieces kept already, a stick laid where one lies, a length tapped with no side
 * chosen, and a length on a side whose length is given; a side walked that does not lead on from the
 * ladybird, or once she has gone all round, and a length before she has; a long or a tall side
 * tapped for a step, and a side inside the figure for one of its edge; a number tapped with no side
 * chosen to say by it, and a side the tinted part has not; a square that is no half, and
 * a half joined already; the last stick of a symbol and a stick of an equals; the pencil led where
 * it stands, where no line leads, along a line drawn and once all are; the top
 * of a triangle slid to where it stands; a point joined to itself; a number that answers said of a
 * side, and one of a side chosen for the answer; those of a picture of angles, anglesText.ts's, of
 * areas, regionsText.ts's, and of half circles, roundsText.ts's; any other in general words.
 */
export function refusal(reason: string, lang: Language): string {
  const w = words[lang];
  if (reason === "none-picked") return w.nonePicked;
  if (reason === "taken") return w.taken;
  if (reason === "no-side") return w.noSide;
  if (reason === "given") return w.given;
  if (reason === "not-next") return w.notNext;
  if (reason === "walked-round") return w.walkedRound;
  if (reason === "walk-first") return w.walkFirst;
  if (reason === "no-step") return w.noStep;
  if (reason === "inside") return w.insideSide;
  if (reason === "side-first") return w.sideFirst;
  if (reason === "not-in-part") return w.notInPart;
  if (reason === "no-half") return w.noHalf;
  if (reason === "joined") return w.joinedAlready;
  if (reason === "last-stick") return w.lastStick;
  if (reason === "equals-stays") return w.equalsStays;
  if (reason === "here") return w.here;
  if (reason === "no-line") return w.noLine;
  if (reason === "drawn") return w.drawnAlready;
  if (reason === "whole") return w.drawnWhole;
  if (reason === "there") return w.there;
  if (reason === "itself") return w.itself;
  if (reason === "an-answer") return w.anAnswer;
  if (reason === "a-side") return w.aSide;
  if (reason === "kept") return w.keptAlready;
  return (
    angleRefusal(reason, lang) ??
    regionRefusal(reason, lang) ??
    roundRefusal(reason, lang) ??
    w.refused
  );
}

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** A piece, by its number: "Piece 2". */
export const pieceLabel = (piece: number, lang: Language, color?: Color): string =>
  `${words[lang].piece} ${piece}${color === undefined ? "" : `, ${colourName(color, lang)}`}`;

/** A point, by its name: "Point T". */
export const pointLabel = (name: string, lang: Language): string => `${words[lang].point} ${name}`;

/** A stretch of a line, by the points it joins: "Line T–P". */
export const stretchLabel = (from: string, to: string, lang: Language): string =>
  `${words[lang].stretch} ${from}–${to}`;

/**
 * A place of a lattice of sticks by its name as the scene gives it: "Stick 0.0-1.0" where the scene
 * lays one, "Place 2.0-3.0" where it leaves the place empty, whatever lies there since.
 */
export const placeLabel = (name: string, given: boolean, lang: Language): string =>
  `${given ? words[lang].stick : words[lang].place} ${name}`;

/** A cell of a lattice of sticks by its part's top left point: "Cell 1.0". */
export const cellLabel = (id: string, lang: Language): string =>
  `${words[lang].cell} ${id.slice("cell-".length)}`;

/** What an empty place shows: "empty", or "stick laid" once a stick lies there. */
export const placeLook = (laid: boolean, lang: Language): string =>
  laid ? words[lang].laid : words[lang].vacant;

/** A thing of the row of options, a number or a sum as its cell writes it: "Options: 6". */
export const itemLabel = (thing: number | string, lang: Language): string =>
  `${words[lang].options}: ${thing}`;

/** A symbol of a text, by its place there from 1: "Digit 1", "Sign 2". */
export const symbolLabel = (id: string, digit: boolean, lang: Language): string =>
  `${digit ? words[lang].digit : words[lang].sign} ${id.slice(1)}`;

/**
 * A place of a symbol by its part as the scene names it: "Stick s1:top" where the text lays a
 * stick there, "Place s1:middle" where it leaves the place empty, whatever lies there since.
 */
export const spotLabel = (part: string, given: boolean, lang: Language): string =>
  placeLabel(part, given, lang);

/** What a symbol shows: the digit or the sign its sticks read as, "reads 3", or "no digit". */
export function symbolLook(reads: string | null, digit: boolean, lang: Language): string {
  const w = words[lang];
  if (reads === null) return digit ? w.noDigit : w.noSign;
  return `${w.reads} ${reads}`;
}

/**
 * What a place of a symbol shows: "lifted" where its stick is the one lifted; "empty" where no
 * stick lies; "stick laid" where one lies that the text left out; nothing where it lies as given.
 */
export function spotLook(lies: boolean, given: boolean, lifted: boolean, lang: Language): string {
  const w = words[lang];
  if (lifted) return w.lifted;
  if (!lies) return w.vacant;
  return given ? "" : w.laid;
}

/**
 * A copy kept, by its pieces: "Copy: piece 2", "Copy: pieces 1, 2". The pieces follow a colon, so
 * no language bends the word.
 */
export function copyLabel(copy: Copy, lang: Language): string {
  const w = words[lang];
  return `${w.copy}: ${copy.length === 1 ? w.one : w.many} ${copy.join(", ")}`;
}

/**
 * What the line of figures the tutor shows says: each figure by its pieces, in their order,
 * "figures: 1; 2; 1, 2".
 */
export const shownLook = (figures: readonly Copy[], lang: Language): string =>
  `${words[lang].figures}: ${figures.map((figure) => figure.join(", ")).join("; ")}`;

/** What the line of copies shows: how many are kept, "kept: 3". */
export const keptLook = (count: number, lang: Language): string => `${words[lang].kept}: ${count}`;

/**
 * A band, by its colour after a colon: "Band: red" on pegs, "Shape: red" on dot paper. Both
 * Russian nouns are feminine, as a gear is, so the colour agrees with either.
 */
export function bandLabel(color: Color, look: Look, lang: Language): string {
  const w = words[lang];
  return `${look === "pegs" ? w.band : w.shape}: ${gearColour(color, lang)}`;
}

/** A side of a band, by its number from the band's first corner: "Band: red, side 2". */
export const sideLabel = (band: string, side: number, lang: Language): string =>
  `${band}, ${words[lang].side} ${side}`;

/**
 * What a band checked shows to a screen reader: that it is checked, its square corners by their
 * numbers, and the corner ringed where a corner breaks the square — "checked; square corners: 1,
 * 2; corner 3 ringed".
 */
export function checkedLook(laid: Laid, lang: Language): string {
  const w = words[lang];
  return [
    w.checked,
    ...(laid.square.length === 0 ? [] : [`${w.squareCorners}: ${laid.square.join(", ")}`]),
    ...(laid.breaks !== null && "corner" in laid.breaks
      ? [`${w.corner} ${laid.breaks.corner} ${w.cornerRinged}`]
      : []),
  ].join("; ");
}

/**
 * What a side of a band checked shows: its steps from peg to peg, "across 3", "across 1, down 1",
 * and "ringed" where it is the side that breaks the square. The number follows its word, so no
 * language bends the word.
 */
export function sideLook(side: Side, ringed: boolean, lang: Language): string {
  const w = words[lang];
  return [
    ...(side.across === 0 ? [] : [`${w.across} ${side.across}`]),
    ...(side.down === 0 ? [] : [`${w.down} ${side.down}`]),
    ...(ringed ? [w.sideRinged] : []),
  ].join(", ");
}

/** A side of a plane figure, by its number from the first corner: "Side 2". */
export const edgeLabel = (side: number, lang: Language): string => `${words[lang].edge} ${side}`;

/** A side inside a plane figure, by its number: "Side inside 1". */
export const innerLabel = (side: number, lang: Language): string => `${words[lang].inner} ${side}`;

/** A run of sides told one length together, by its first side and its last: "Sides 1–3". */
export const runLabel = (sides: readonly number[], lang: Language): string =>
  `${words[lang].run} ${sides[0]}–${sides[sides.length - 1]}`;

/** A rectangle inside a plane figure, by its number: "Rectangle inside 1". */
export const insideLabel = (number: number, lang: Language): string =>
  `${words[lang].insideRectangle} ${number}`;

/** A strip of the path, by where it lies: "Path: top". */
export const stripLabel = (strip: Strip, lang: Language): string =>
  `${words[lang].strip}: ${words[lang][strip]}`;

/**
 * How many short sides a side is said to be, "short sides: 3": the number follows a colon, so no
 * language bends the words.
 */
export const shortsLook = (shorts: number, lang: Language): string =>
  `${words[lang].shorts}: ${shorts}`;

/** Two lengths of a rectangle, those said: "across 7 m, down 4 m". */
export const spanLook = (
  span: { readonly across: string | null; readonly down: string | null },
  lang: Language,
): string =>
  (["across", "down"] as const)
    .flatMap((way) => (span[way] === null ? [] : [`${words[lang][way]} ${span[way]}`]))
    .join(", ");

/** Which line of a stroke a line is, "line of the stroke: 3". */
export const orderLook = (order: number, lang: Language): string =>
  `${words[lang].order}: ${order}`;

/** What a cell of squared paper shows of the figure: "half a square; joined", nothing outside it. */
export function squareLook(
  of: "whole" | "half" | "rest" | "none",
  joined: boolean,
  chosen: boolean,
  lang: Language,
): string {
  const w = words[lang];
  if (of === "none") return "";
  return [
    of === "whole" ? w.whole : of === "half" ? w.half : w.part,
    ...(joined ? [w.joined] : []),
    ...(chosen ? [w.chosen] : []),
  ].join("; ");
}

/** What the tray shows: how many squares the halves joined make, "squares made: 2". */
export const joinedLook = (count: number, lang: Language): string =>
  `${words[lang].made}: ${count}`;

/** What a figure shows of how its halves are counted. */
export const supposedLook = (
  halves: "as-wholes" | "left-out" | "in-twos",
  lang: Language,
): string => words[lang][halves];

/**
 * What a side of a plane figure shows: the length the picture gives it, "9 cm", or "asked" for its
 * "?"; the length the learner wrote there, "written: 9 cm"; its ticks, "ticks: 2"; "walked" once
 * the ladybird has gone along it; and "chosen"
 * while it is the side a length is written on next. The numbers follow a colon or stand as the
 * picture writes them, so no language bends a word.
 */
export function edgeLook(
  shown: {
    readonly given: string | null;
    readonly asked: boolean;
    readonly written: string | null;
  },
  ticks: number,
  now: { readonly walked: boolean; readonly chosen: boolean },
  lang: Language,
): string {
  const w = words[lang];
  return [
    ...(shown.given === null ? [] : [shown.given]),
    ...(shown.asked && shown.written === null ? [w.asked] : []),
    ...(shown.written === null ? [] : [`${w.written}: ${shown.written}`]),
    ...(ticks === 0 ? [] : [`${w.ticks}: ${ticks}`]),
    ...(now.walked ? [w.walked] : []),
    ...(now.chosen ? [w.chosen] : []),
  ].join("; ");
}

/** What the figure shows once a push lays its steps out: "steps pushed: across, down". */
export function planeLook(pushed: readonly ("across" | "down")[], lang: Language): string {
  const w = words[lang];
  return pushed.length === 0 ? "" : `${w.pushed}: ${pushed.map((way) => w[way]).join(", ")}`;
}

/** A side of a sheet cut apart, by where it lies: "Side: top". */
export const sheetSideLabel = (side: Strip, lang: Language): string =>
  `${words[lang].sheetSide}: ${words[lang][side]}`;

/** A cut of a sheet, by its number, and one of the two edges it makes: "Cut 1", "Cut 1, edge 2". */
export const cutLabel = (cut: number, edge: 1 | 2 | null, lang: Language): string =>
  `${words[lang].cut} ${cut}${edge === null ? "" : `, ${words[lang].cutEdge} ${edge}`}`;

const gray: Record<Language, string> = { en: "grey", ru: "серый" };

/** A figure's label with the colour the scene paints it in: "Figure 1, yellow". */
export const painted = (label: string, color: FigureColor | null, lang: Language): string => {
  if (color === null) return label;
  return `${label}, ${color === "gray" ? gray[lang] : colourName(color, lang)}`;
};

/** A rectangle with a triangle in it, by its number: "Rectangle 1". */
export const rectangleLabel = (number: number, lang: Language): string =>
  `${words[lang].rectangle} ${number}`;

/** A triangle in its rectangle, by its number and its colour, where it has one: "Triangle 1, grey". */
export const triangleLabel = (number: number, color: FigureColor | null, lang: Language): string =>
  painted(`${words[lang].triangle} ${number}`, color, lang);

/** A place the top of a triangle slides to, by how far it is from the left: "Place for the top: 4". */
export const topLabel = (at: number, lang: Language): string => `${words[lang].topPlace}: ${at}`;

/** Where the top of a triangle stands along its side: "top above: 4 cm". */
export const topLook = (at: string, lang: Language): string => `${words[lang].topAt}: ${at}`;

/** How many lines a point of a ring wants, or has of those: "lines: 2 of 3". */
export const linesLook = (lines: string, lang: Language): string =>
  `${words[lang].lines}: ${lines}`;
