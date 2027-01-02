// The drawing's words in the text language: the parts' labels for a screen reader and the
// log of calls, its buttons, what it says of a move the rules refused, what a lesson's step shows
// of the solver, and the words of the flat panel. A language it lacks falls back to English.
import type { Arrow, Item } from "../../kinds/cells/strip.js";
import type { CellThing } from "../../kinds/cells/things.js";
import { thingName } from "../line/text.js";
import { aloneRefusal } from "./aloneText.js";
import type { Picture, Place } from "./picture.js";

export type Language = "en" | "ru";

/** A shape in a square to say: its shape, its colour, and how it is turned, as a sheet gives it. */
interface CellSignSaid {
  readonly sign: string;
  readonly color: string;
  readonly turned?: number;
  readonly mirrored?: true;
}

const TURNS = {
  en: ["", "a quarter turn", "half a turn", "three quarter turns"],
  ru: ["", "поворот на четверть", "поворот на пол-оборота", "поворот на три четверти"],
} as const;

/** How a sign lies, in words: mirrored, and turned by quarters; none where it stands upright. */
export const signLiesSaid = (
  turned: number | undefined,
  mirrored: boolean | undefined,
  lang: Language,
): readonly string[] => [
  ...(mirrored === true ? [lang === "ru" ? "зеркально" : "mirrored"] : []),
  ...(turned === undefined || turned === 0 ? [] : [TURNS[lang][turned] ?? ""]),
];

/** The drawing's language for a language's tag, by its primary subtag. */
export function language(tag: string): Language {
  return tag.toLowerCase().split("-")[0] === "ru" ? "ru" : "en";
}

const colors: Record<Language, Record<string, string>> = {
  en: { red: "red", blue: "blue", green: "green", yellow: "yellow" },
  ru: { red: "красная", blue: "синяя", green: "зелёная", yellow: "жёлтая" },
};

/** A leaf's colour in Russian, of the masculine «лист». */
const leafColors: Record<string, string> = {
  red: "красный",
  orange: "оранжевый",
  yellow: "жёлтый",
  green: "зелёный",
  blue: "синий",
  purple: "фиолетовый",
  pink: "розовый",
  white: "белый",
  brown: "коричневый",
};

/** A shape's colour in Russian by the shape's gender: masculine, neuter, feminine. */
const signColors: Record<string, readonly [string, string, string]> = {
  red: ["красный", "красное", "красная"],
  blue: ["синий", "синее", "синяя"],
  green: ["зелёный", "зелёное", "зелёная"],
  yellow: ["жёлтый", "жёлтое", "жёлтая"],
};

const pieces: Record<Language, Record<string, string>> = {
  en: { step: "Piece", knight: "Knight", bishop: "Bishop", counter: "Counter", path: "Path's end" },
  ru: { step: "Фишка", knight: "Конь", bishop: "Слон", counter: "Счётчик", path: "Конец пути" },
};

const reasons: Record<Language, Record<string, string>> = {
  en: {
    hole: "Nothing lies on a hole.",
    tile: "It covers a tile. Turn it and try again.",
    "no-cell": "There is no such cell on the sheet.",
    painted: "That cell is painted already.",
    wall: "A wall is in the way.",
    blocked: "A hole or a stone is in the way.",
    stone: "Nothing steps on a stone.",
    "not-an-option": "There is no such option.",
    "not-its-move": "The piece does not move there.",
    "no-piece": "The piece is not on the sheet.",
    "no-parity": "The count of the piece's moves is lost.",
    "no-trail": "The piece's trail is lost.",
    "no-tap": "The options are pictures: they take no tap.",
    "not-punched": "Punch the paper first.",
    "no-more-folds": "The paper is punched: no more folds.",
    "no-more-punches": "No more punches here.",
    "fold-first": "Fold along every line first.",
    "punched-there": "There is a hole there already.",
    "half-square": "The fold runs through that square: only half of it is there.",
    unfolded: "Every fold is opened already.",
    "too-many-folds": "There are not so many folds left to open.",
    "no-undo": "There is nothing to take back here.",
    "on-trail": "The trail has been on that cell already: step back along it.",
    "trail-start": "That step was made before: go on from here.",
    "trail-end": "The trail goes no farther: step back along it.",
    "trail-done": "The way is walked to its end.",
    "no-line": "That line is off the paper.",
    "not-given": "The paper is not folded along that line here.",
    "no-side": "That side is not the line's.",
    overhang: "The part laid over may be no wider than the other.",
    "off-paper": "There is no paper there.",
    opened: "The paper is punched and opened: no more folds.",
    "no-width": "The numbers are not counted out by that.",
    counted: "The numbers are counted out by that already.",
    "no-sieve": "The numbers counted out are not the table's.",
    "not-a-step": "The path does not step there.",
    visited: "The path has been on that cell already: step back along it.",
    closed: "The route is closed: it only steps back.",
    "no-path": "The path is not on the sheet.",
    "not-between": "There is no side between two cells there.",
    "beside-hole": "A hole lies there: no side to cut.",
    cut: "That side is cut already.",
    "no-cut": "The cuts are not on the sheet.",
    "not-a-shape": "Those cells make no figure of the shapes here.",
    overlap: "Another figure lies there.",
    "all-laid": "Every figure is on the sheet already.",
    "one-laid": "One figure is on the board already: lift it to lay another.",
    "most-laid": "No more figures go on the board: lift one to lay another.",
    "off-board": "The piece does not fit on the board there.",
    laid: "That figure is on the sheet already.",
    "not-laid": "No figure lies on that cell.",
    "no-figures": "The figures are not on the sheet.",
    "no-rectangle": "The rectangle is not on the sheet.",
    "rectangle hole": "A rectangle cannot go over a hole.",
    "pile covered": "Something else lies on top. Lift that first.",
    "pile lifted": "That one is lifted off already.",
    "pile not-last": "Lay back what you lifted last first.",
    "pile in-row": "That leaf is in the row already.",
    "pile no-lift": "No leaf is lifted off here.",
    "pile no-row": "There is no row of the order here.",
    "overlay laid": "That card is laid already.",
    "overlay not-next": "Lay the cards in their order.",
    "factors not-a-factor": "That does not divide it.",
    "factors all-prime": "Every number on the tree is prime.",
    "factors tree-first": "Split the tree into primes first.",
    "factors not-its-primes": "The tree has no such primes.",
    "lines not-lines": "There is no such line.",
  },
  ru: {
    hole: "На дырку ничего не ложится.",
    tile: "Она накрывает плитку. Поверни её и попробуй ещё раз.",
    "no-cell": "Такой клетки на листе нет.",
    painted: "Эта клетка уже закрашена.",
    wall: "Мешает стенка.",
    blocked: "Мешает дырка или камень.",
    stone: "На камень не ступить.",
    "not-an-option": "Такого варианта нет.",
    "not-its-move": "Фигура так не ходит.",
    "no-piece": "Фигуры нет на листе.",
    "no-parity": "Счёт ходов фигуры потерян.",
    "no-trail": "След фигуры потерян.",
    "no-tap": "Варианты — картинки: их не нажимают.",
    "not-punched": "Сначала проколи бумагу.",
    "no-more-folds": "Бумага проколота: сгибать больше нельзя.",
    "no-more-punches": "Больше прокалывать нельзя.",
    "fold-first": "Сначала согни по каждой линии.",
    "punched-there": "Там уже есть дырка.",
    "half-square": "Через эту клетку идёт сгиб: здесь только её половина.",
    unfolded: "Все сгибы уже развёрнуты.",
    "too-many-folds": "Столько сгибов здесь уже не развернуть.",
    "no-undo": "Здесь нечего возвращать.",
    "on-trail": "След уже был на этой клетке: шагни назад по нему.",
    "trail-start": "Этот шаг сделан раньше: иди дальше отсюда.",
    "trail-end": "Дальше след не идёт: шагни назад по нему.",
    "trail-done": "Путь уже пройден до конца.",
    "no-line": "Эта линия не на бумаге.",
    "not-given": "По этой линии здесь не сгибают.",
    "no-side": "У этой линии нет такой стороны.",
    overhang: "Сгибаемая часть не может быть шире другой.",
    "off-paper": "Здесь нет бумаги.",
    opened: "Бумага проколота и развёрнута: сгибать больше нельзя.",
    "no-width": "На столько здесь не отсчитывают.",
    counted: "На столько уже отсчитали.",
    "no-sieve": "Отсчитанное — не из этой таблицы.",
    "not-a-step": "Путь туда не шагает.",
    visited: "Путь уже был на этой клетке: шагни назад по нему.",
    closed: "Маршрут замкнут: можно только шагнуть назад.",
    "no-path": "Пути нет на листе.",
    "not-between": "Там нет стороны между двумя клетками.",
    "beside-hole": "Там дырка: резать нечего.",
    cut: "Эта сторона уже разрезана.",
    "no-cut": "Разрезов нет на листе.",
    "not-a-shape": "Из этих клеток не сложить здешнюю фигуру.",
    overlap: "Там уже лежит фигура.",
    "all-laid": "Все фигуры уже на листе.",
    "one-laid": "Одна фигура уже на доске: подними её, чтобы положить другую.",
    "most-laid": "Больше фигур на доску нельзя: подними одну, чтобы положить другую.",
    "off-board": "Там фигура не помещается на доске.",
    laid: "Эта фигура уже на листе.",
    "not-laid": "На этой клетке нет фигуры.",
    "no-figures": "Фигур нет на листе.",
    "no-rectangle": "Прямоугольника нет на листе.",
    "rectangle hole": "Прямоугольник не может проходить через дырку.",
    "pile covered": "Сверху лежит что-то другое. Сначала сними его.",
    "pile lifted": "Это уже снято.",
    "pile not-last": "Сначала верни то, что снято последним.",
    "pile in-row": "Этот лист уже в ряду.",
    "pile no-lift": "Здесь листы не снимают.",
    "pile no-row": "Здесь нет ряда порядка.",
    "overlay laid": "Эта карточка уже положена.",
    "overlay not-next": "Клади карточки по порядку.",
    "factors not-a-factor": "На это число не делится.",
    "factors all-prime": "На дереве уже все числа простые.",
    "factors tree-first": "Сначала разложи всё на простые.",
    "factors not-its-primes": "Таких простых на дереве нет.",
    "lines not-lines": "Такой линии нет.",
  },
};

const words = {
  en: {
    undo: "Undo",
    reset: "Start again",
    view: (to: "table" | "above") => (to === "above" ? "View from above" : "View on the table"),
    refused: "That move is not allowed.",
    hole: "hole",
    aim: {
      paint: "to paint",
      punch: "to punch through",
      number: "the cell asked",
      end: "the path to end here",
    },
    through: "the path to pass here",
    onPath: "on the path",
    target: (piece: string) => `${piece}'s goal`,
    punched: "punched",
    folded: "folded over",
    half: "half a square, on the fold",
    wrongHole: "a hole where none comes",
    slant: {
      d1: "Slanting fold line from the top left corner",
      d2: "Slanting fold line from the top right corner",
    },
    crease: { ready: "", closed: "folded", opened: "opened" },
    off: "no paper",
    layers: (n: number) => `${n} layers`,
    number: (n: number) => `number ${n}`,
    crossed: "crossed out",
    width: (counted: boolean) => (counted ? "counted out by it" : "the sieve counts out by it"),
    on: (piece: string, cell: string) => `${piece} on ${cell}`,
    nowhere: (piece: string) => `${piece}, off the sheet`,
    vertical: (k: number) => `Fold line between columns ${k} and ${k + 1}`,
    horizontal: (a: string, b: string) => `Fold line between rows ${a} and ${b}`,
    sheet: (rows: number, cols: number) =>
      `A sheet of ${rows} by ${cols} cells. Arrows move between cells, Enter acts on a cell; the lines' tabs fold.`,
    cutKeys: "Shift and an arrow cut the cell's side that way.",
    cutHow:
      "To cut a side, tap near it, drag across it onto the next cell, or press Shift and an arrow.",
    cut: "cut",
    toward: { top: "above", right: "right", bottom: "below", left: "left" },
    covered: "under a figure",
    figureKeys:
      "Enter on free cells draws a figure, Enter again on one of them lays it, Escape lets it go.",
    figureShift:
      "Shift and Enter on free cells draw a figure, Shift and Enter again on one of them lay it, Escape lets it go.",
    layShift:
      "Press Shift and Enter on the figure's other cells, then once more on one of them to lay it.",
    figureTurns: "Enter on a figure lifts it, R turns it, F turns it over.",
    layHow:
      "Tap the figure's other cells, or press Enter on them, then once more on one of them to lay it.",
    framed: "in the rectangle",
    rectangleKeys:
      "Enter on a cell, then Enter on the opposite corner, draws a rectangle; Escape lets the first corner go.",
    rectangleShift:
      "Shift and Enter on a cell, then Shift and Enter on the opposite corner, draw a rectangle; Escape lets the first corner go.",
    cornerHow: "Tap the opposite corner, or press Enter on it, to draw the rectangle.",
    cornerShift: "Press Shift and Enter on the opposite corner to draw the rectangle.",
    redraw: "This rectangle does not meet the goal: draw it again.",
    distance: (n: number) => (n === 0 ? "The goal is reached." : `Moves to the goal: ${n}`),
    unreachable: "The goal can no longer be reached.",
    counted: (n: number) =>
      n === 0 ? "This state is one of those counted." : `Moves to a state counted: ${n}`,
    noneCounted: "No state counted can be reached from here.",
    readOff: "No move here gives the answer: it is read off the sheet.",
    best: (n: number) => (n === 0 ? "The best is reached." : `Moves to the best: ${n}`),
    metShort: "The goal is met, but its best can no longer be reached.",
    short: "The goal can still be met, but no longer at its best.",
    layered: "States by moves from the start",
    still: "This sheet is only to look at: the counting is yours.",
  },
  ru: {
    undo: "Отменить",
    reset: "Заново",
    view: (to: "table" | "above") => (to === "above" ? "Вид сверху" : "Вид на столе"),
    refused: "Так ходить нельзя.",
    hole: "дырка",
    aim: {
      paint: "закрасить",
      punch: "проколоть",
      number: "искомая клетка",
      end: "здесь путь кончается",
    },
    through: "здесь путь проходит",
    onPath: "на пути",
    target: (piece: string) => `цель: ${piece.toLowerCase()}`,
    punched: "проколота",
    folded: "сверху сложенная часть",
    half: "половина клетки, на сгибе",
    wrongHole: "дырка, которой здесь не будет",
    slant: {
      d1: "Линия сгиба наискось из левого верхнего угла",
      d2: "Линия сгиба наискось из правого верхнего угла",
    },
    crease: { ready: "", closed: "сложено", opened: "развёрнуто" },
    off: "нет бумаги",
    layers: (n: number) => `слоёв: ${n}`,
    number: (n: number) => `число ${n}`,
    crossed: "вычеркнуто",
    width: (counted: boolean) => (counted ? "по нему уже отсчитано" : "решето отсчитывает по нему"),
    on: (piece: string, cell: string) => `${piece} на ${cell}`,
    nowhere: (piece: string) => `${piece} не на листе`,
    vertical: (k: number) => `Линия сгиба между столбцами ${k} и ${k + 1}`,
    horizontal: (a: string, b: string) => `Линия сгиба между рядами ${a} и ${b}`,
    sheet: (rows: number, cols: number) =>
      `Лист ${rows} на ${cols} клеток. Стрелки — по клеткам, Enter — действие с клеткой; кружки у линий складывают лист.`,
    cutKeys: "Shift со стрелкой режет сторону клетки в ту сторону.",
    cutHow:
      "Чтобы разрезать сторону, нажми на неё, проведи через неё на соседнюю клетку или нажми Shift со стрелкой.",
    cut: "разрез",
    toward: { top: "сверху", right: "справа", bottom: "снизу", left: "слева" },
    covered: "под фигурой",
    figureKeys:
      "Enter на свободных клетках рисует фигуру, Enter ещё раз на одной из них кладёт её, Escape отпускает.",
    figureShift:
      "Shift с Enter на свободных клетках рисуют фигуру, Shift с Enter ещё раз на одной из них кладут её, Escape отпускает.",
    layShift:
      "Нажми Shift с Enter на остальных клетках фигуры, потом ещё раз на одной из них, чтобы положить её.",
    figureTurns: "Enter на фигуре снимает её, R поворачивает, F переворачивает.",
    layHow:
      "Нажми на остальные клетки фигуры, пальцем или клавишей Enter, потом ещё раз на одну из них, чтобы положить её.",
    framed: "в прямоугольнике",
    rectangleKeys:
      "Enter на клетке, потом Enter на противоположном углу рисуют прямоугольник; Escape отпускает первый угол.",
    rectangleShift:
      "Shift с Enter на клетке, потом Shift с Enter на противоположном углу рисуют прямоугольник; Escape отпускает первый угол.",
    cornerHow:
      "Нажми на противоположный угол, пальцем или клавишей Enter, чтобы нарисовать прямоугольник.",
    cornerShift: "Нажми Shift с Enter на противоположном углу, чтобы нарисовать прямоугольник.",
    redraw: "Этот прямоугольник не подходит: нарисуй его заново.",
    distance: (n: number) => (n === 0 ? "Цель достигнута." : `Ходов до цели: ${n}`),
    unreachable: "Цели отсюда уже не достичь.",
    counted: (n: number) =>
      n === 0
        ? "Это состояние — одно из тех, что считают."
        : `Ходов до состояния, которое считают: ${n}`,
    noneCounted: "Отсюда не достичь ни одного состояния, которое считают.",
    readOff: "Ход здесь ответа не даст: его читают по листу.",
    best: (n: number) => (n === 0 ? "Лучшее достигнуто." : `Ходов до лучшего: ${n}`),
    metShort: "Цель достигнута, но лучшего уже не достичь.",
    short: "Цель ещё достижима, но уже не лучшим образом.",
    layered: "Состояния по числу ходов от начала",
    still: "Этот лист — только чтобы смотреть: считать будешь ты.",
  },
} as const;

/** The drawing's words in a language. */
export function text(lang: Language): (typeof words)[Language] {
  return words[lang];
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** A place's label: its name and what lies on it. */
export function placeLabel(place: Place, picture: Picture, lang: Language): string {
  const said = words[lang];
  const parts: string[] = [place.name];
  if (place.hole) parts.push(said.hole);
  else if (place.paper === "none") parts.push(said.off);
  else if (place.paper === "back") parts.push(said.folded);
  if (place.number !== undefined) parts.push(said.number(place.number));
  if (place.crossed) parts.push(said.crossed);
  if (place.width !== undefined) parts.push(said.width(place.width === "counted"));
  if (place.layers > 1) parts.push(said.layers(place.layers));
  if (place.mark?.color !== undefined) parts.push(colors[lang][place.mark.color] as string);
  if (place.mark?.number !== undefined) parts.push(String(place.mark.number));
  if (place.cut.length > 0) {
    parts.push(`${said.cut}: ${place.cut.map((toward) => said.toward[toward]).join(", ")}`);
  }
  if (place.covered) parts.push(said.covered);
  if (place.framed) parts.push(said.framed);
  if (place.punched) parts.push(said.punched);
  if (place.onPath) parts.push(said.onPath);
  if (place.goal) parts.push(said.aim[picture.aim]);
  if (place.through) parts.push(said.through);
  for (const name of place.targets) parts.push(said.target(pieceName(name, lang)));
  for (const piece of picture.pieces) {
    if (piece.cell === place.index) parts.push(pieceName(piece.name, lang));
  }
  return parts.join(", ");
}

/** A piece's name in the language. */
export function pieceName(name: string, lang: Language): string {
  return pieces[lang][name] ?? name;
}

/** A piece's label: what it is and where it stands. */
export function pieceLabel(name: string, cell: string | undefined, lang: Language): string {
  const said = words[lang];
  return cell === undefined
    ? said.nowhere(pieceName(name, lang))
    : said.on(pieceName(name, lang), cell);
}

/** A line's label, by its name. */
export function lineLabel(vertical: boolean, k: number, lang: Language): string {
  const said = words[lang];
  return vertical
    ? said.vertical(k)
    : said.horizontal(letters[k - 1] as string, letters[k] as string);
}

/**
 * What the drawing says of a move the rules refused, by the rules' short code and, where the code
 * means something of its own for it, the move's operation.
 */
export function refusal(reason: string, lang: Language, operation?: string): string {
  return (
    aloneRefusal(operation, reason, lang) ??
    reasons[lang][`${operation} ${reason}`] ??
    reasons[lang][reason] ??
    words[lang].refused
  );
}

/**
 * What the bar says while nothing else is said: on a sheet with no operation, that the sheet is
 * only to look at, so that a tap which does nothing is not taken for a widget that does not work.
 */
export function rest(operations: ReadonlySet<string>, lang: Language): string {
  return operations.size === 0 ? words[lang].still : "";
}

/** What a tap on a cell that plays no move found: how to go on with what it began. */
export interface Tapped {
  /** A cut was meant, but no side named. */
  readonly how?: boolean;
  /** A figure's first cell was taken. */
  readonly began?: boolean;
  /** A rectangle's first corner was taken. */
  readonly cornered?: boolean;
}

/**
 * What the bar says at a tap on a cell that plays no move: how to go on with what the tap began;
 * else nothing new where words of the taps stand, as a figure's cells are tapped one by one, but
 * the words at rest where the keys last said a cell's label, which the bar keeps no room for;
 * `undefined` leaves the bar as it is.
 */
export function tapWords(tapped: Tapped, lang: Language, labelled: boolean): string | undefined {
  const said = words[lang];
  if (tapped.how === true) return said.cutHow;
  if (tapped.began === true) return said.layHow;
  if (tapped.cornered === true) return said.cornerHow;
  return labelled ? "" : undefined;
}

/**
 * The words the bar keeps room for, said or not: whatever a tap on the scene may bring — how to go
 * on with an operation drawn by taps, and every refusal —, or on a sheet with no operation the
 * words at rest. The row of words is as tall as the tallest of them at its width, so no tap lays
 * the sheet lower under the finger before the next.
 */
export function room(operations: ReadonlySet<string>, lang: Language): readonly string[] {
  const said = words[lang];
  if (operations.size === 0) return [said.still];
  return [
    ...(operations.has("cut") ? [said.cutHow] : []),
    ...(operations.has("polyomino") ? [said.layHow, said.layShift] : []),
    ...(operations.has("rectangle") ? [said.cornerHow, said.cornerShift] : []),
    said.refused,
    ...Object.values(reasons[lang]),
  ];
}

/** A row's letter, counted from 0. */
export function rowLetter(row: number): string {
  return letters[row] as string;
}

/** The form of a Russian noun a count takes: one, two to four, and five or more. */
const counted = (n: number, one: string, few: string, many: string): string => {
  const [tens, units] = [n % 100, n % 10];
  if (units === 1 && tens !== 11) return one;
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? few : many;
};

/** The first two names of a list, and how many more there are: a label's length has a limit. */
const few = (names: readonly string[], more: (n: number) => string, and: string): string =>
  names.length <= 2
    ? names.join(` ${and} `)
    : `${names.slice(0, 2).join(", ")} ${more(names.length - 2)}`;

const flat = {
  en: {
    empty: "empty",
    chosen: "chosen",
    // The row of the option a fork walks, and the cell the walk could not enter.
    walked: "its way is drawn",
    walkedOff: "its way is drawn, up to where it leaves the board",
    stopsBefore: "the way stops before it",
    tile: (color: string) => `${color} tile`,
    square: (color: string) => `${color} square`,
    mark: (color: string, dot: boolean) => `${color} ${dot ? "dot" : "band"}`,
    signs: {
      ...{ sun: "sun", star: "star", heart: "heart", diamond: "diamond" },
      ...{ square: "square", cross: "cross" },
      corner: "snipped corner",
    },
    letter: (letter: string) => `letter ${letter}`,
    // A word on a picture, its letters as they read, row by row from the top, and how they stand.
    word: (letters: string, turn: number) =>
      `the word ${letters}${["", ", turned a quarter", ", upside down", ", turned three quarters"][turn] ?? ""}`,
    letterTurned: (letter: string, turn: number) =>
      `${letter}${["", " turned a quarter", " upside down", " turned three quarters"][turn] ?? ""}`,
    // A hole's shape is said as it lies, which is all that tells some pictures apart.
    hole: (shape: string | undefined, lies: readonly string[], cell: string) =>
      `${shape === undefined ? "" : `${shape} `}hole${lies.map((l) => `, ${l}`).join("")}${lies.length === 0 ? "" : ","} at ${cell}`,
    // The corners snipped off, each once with every cell that lost it: a sheet may lose many.
    snipped: (corners: readonly (readonly [number, readonly string[]])[]) =>
      `snipped off: ${corners.map(([quarters, cells]) => `${["top left", "top right", "bottom right", "bottom left"][quarters] ?? ""} corner at ${cells.join(" and ")}`).join(", ")}`,
    where: {
      top: "top",
      bottom: "bottom",
      left: "left",
      right: "right",
      middle: "middle",
      both: (row: string, col: string) => `${row} ${col}`,
    },
    mirror: (edge: string) => `mirror at the ${edge}`,
    turn: "Turn a quarter, as clock hands go",
    lie: (turn: number, mirrored: boolean) =>
      [
        ...(mirrored ? ["the card mirrored"] : []),
        ...(turn === 0
          ? []
          : [
              `the card ${["", "turned a quarter", "turned half round", "turned three quarters"][turn]}`,
            ]),
      ].join(", "),
    result: (lie: string) => `the card as the goal asks, shown: ${lie}`,
    under: (letter: string) => (letter === "" ? "under a piece" : `under the piece ${letter}`),
    piece: (letter: string, squares: number) =>
      `${letter === "" ? "piece" : letter}, ${squares} ${squares === 1 ? "square" : "squares"}`,
    turned: ["", "turned a quarter", "turned half round", "turned three quarters"],
    over: "turned over",
    leaf: (color: string, shape: string) =>
      `${color} ${({ rectangle: "rectangle", square: "square", circle: "circle", diamond: "diamond", hexagon: "hexagon", triangle: "triangle" } as Record<string, string>)[shape] ?? shape}`,
    liesOn: (leaves: readonly string[]) =>
      `under it: ${few(leaves, (n) => `and ${n} more`, "and")}`,
    liesUnder: (leaves: readonly string[]) =>
      `on top of it: ${few(leaves, (n) => `and ${n} more`, "and")}`,
    lifted: "lifted off",
    rowCaption: "1 — put down first",
    pile: (leaves: number) => `A pile of ${leaves} leaves on a table, seen from above.`,
    inRow: (n: number) => `in the row, place ${n}`,
    place: (n: number) => `place ${n} from the bottom`,
    untold: "It cannot be told",
    card: (n: number) => `card ${n}`,
    cardLaid: "laid",
    quarters: (color: string, sides: readonly string[]) => `${color} at the ${sides.join(" and ")}`,
    quarterSides: { top: "top", right: "right", bottom: "bottom", left: "left" },
    cellSign: ({ sign, color, turned, mirrored }: CellSignSaid) =>
      [
        `${color} ${({ sun: "sun", star: "star", heart: "heart", diamond: "diamond" } as Record<string, string>)[sign] ?? sign}`,
        ...signLiesSaid(turned, mirrored, "en"),
      ].join(", "),
    laid: "on the board",
    laidOn: (letter: string) => (letter === "" ? "laid over the hole" : `laid over ${letter}`),
    answer: "the answer",
    shownOn: "shown over the hole",
    shownUnder: (letter: string) =>
      letter === "" ? "a piece shown over it" : `the piece ${letter} shown over it`,
    pieces: (n: number, board: boolean) =>
      `${n} ${n === 1 ? "piece" : "pieces"}${board ? " under it" : ", each drawn apart"}.`,
    pieceHow: (turns: boolean) =>
      `${turns ? "tap it again to turn it, " : ""}tap a cell to lay it there.`,
    pieceFirst: "Tap a piece first.",
    arrows: {
      ...{ up: "up", left: "left", right: "right", down: "down" },
      ...{ step: "step", "turn-left": "turn left", "turn-right": "turn right" },
    },
    // Of a strip whose figure faces a way: its items are commands, no arrows.
    commands: {
      arrow: (n: number) => `command ${n}`,
      framed: (n: number, frame: number) => `command ${n} of frame ${frame}`,
      play: "Next command",
      idle: "no command to play",
      picked: "tap a command among the options to put it there.",
      first: "Tap an empty command of the strip first.",
      why: {
        empty: "A command is still empty.",
        done: "Every command is done.",
        "off-sheet": "The next step leads off the sheet.",
        hole: "The next step leads onto a hole.",
        stone: "The next step leads onto a stone.",
        wall: "A wall is in the way of the next step.",
        shown: "The strip is only shown here: nothing plays it.",
      },
    },
    facing: (way: string) => `facing ${way}`,
    unfold: "Open a fold",
    noUnfold: "no fold to open",
    undo: "One step back",
    noUndo: "nothing to take back",
    arrow: (n: number) => `arrow ${n}`,
    framed: (n: number, frame: number) => `arrow ${n} of frame ${frame}`,
    run: (k: number, repeat: number, frame: number) => `run ${k} of ${repeat} of frame ${frame}`,
    times: (n: number, arrows: string) => `${n} times: ${arrows}`,
    option: (letter: string, arrows: string) => `option ${letter}: ${arrows}`,
    cutOption: (letter: string, parts: number) =>
      `${letter}, ${parts} ${parts === 1 ? "part" : "parts"}`,
    side: (a: string, b: string) => `side between ${a} and ${b}`,
    cut: "cut",
    // The tones a showing tints the parts of the sheet in, in the order of the look's tones.
    inPart: (tone: number) =>
      `in the ${["orange", "blue", "green", "violet", "yellow", "pink", "teal", "grey"][tone] ?? ""} part`,
    box: "Options",
    play: "Next arrow",
    idle: "no arrow to play",
    finger: "Finger",
    panel: (rows: number, cols: number) => `A sheet of ${rows} by ${cols} cells, seen from above.`,
    keys: (writes: boolean, lays = false, fills = false, gathers = false) =>
      `The arrow keys move among the parts a tap acts on; Enter or Space taps there${writes || lays || fills || gathers ? `, Escape lets the ${[...(writes ? ["arrow"] : []), ...(lays ? ["piece"] : []), ...(fills ? ["cell"] : []), ...(gathers ? ["prime"] : [])].join(" or the ")} chosen go` : ""}.`,
    picked: "tap an arrow among the options to put it there.",
    first: "Tap an empty arrow of the strip first.",
    factors: {
      panel: (number: number, trays: number) =>
        `${number} split into primes on a tree${trays === 0 ? "" : `, and ${trays} empty numbers to put together under it`}.`,
      number: (number: number) => `the number ${number}`,
      prime: (prime: number) => `${prime}, prime`,
      rest: (rest: number) => `${rest}, to split`,
      lies: (number: number) => `in the number ${number}`,
      split: (prime: number) => `Split by ${prime}`,
      tray: (n: number, holds: string) => `number ${n}: ${holds}`,
      holds: (number: number, primes: string) => `${number} = ${primes}`,
      broken: "breaks the rule",
      picked: "tap the number to put it in.",
      first: "Tap a prime of the tree first.",
    },
    lines: {
      ...{ upright: "upright lines", level: "level lines" },
      line: (kind: "upright" | "level", n: number) => `${kind} line ${n}`,
      pairs: (kind: "upright" | "level") => `pairs of ${kind} lines`,
    },
    asked: "?",
    filled: (thing: string) => `${thing}, filled`,
    candidates: (things: readonly string[]) =>
      things.length === 0 ? "nothing can go here" : `can take: ${things.join(", ")}`,
    shownThing: (thing: string) => `${thing} shown`,
    inLines: "in the row or the column of ?",
    frame: (sum: number) => `frame, sum ${sum}`,
    row: (letter: string, holds: string) => `row ${letter}: ${holds}`,
    column: (n: string, holds: string) => `column ${n}: ${holds}`,
    onAsked: (thing: string) => `${thing} on ?`,
    fillPicked: "tap a thing among the options to put it here.",
    fillFirst: "Tap a cell to fill first.",
    refused: "That tap is not allowed.",
    why: {
      empty: "An arrow is still empty.",
      done: "Every arrow is done.",
      "off-sheet": "The next arrow leads off the sheet.",
      hole: "The next arrow leads onto a hole.",
      stone: "The next arrow leads onto a stone.",
      wall: "A wall is in the way of the next arrow.",
      shown: "The strip is only shown here: nothing plays it.",
    },
  },
  ru: {
    empty: "пусто",
    chosen: "выбрано",
    walked: "путь нарисован",
    walkedOff: "путь нарисован до края поля",
    stopsBefore: "путь обрывается перед этой клеткой",
    tile: (color: string) => `${color} плитка`,
    square: (color: string) => `${color} клетка`,
    mark: (color: string, dot: boolean) => `${color} ${dot ? "точка" : "полоса"}`,
    signs: {
      ...{ sun: "солнце", star: "звезда", heart: "сердце", diamond: "ромб" },
      ...{ square: "квадрат", cross: "крест" },
      corner: "срезанный уголок",
    },
    letter: (letter: string) => `буква ${letter}`,
    word: (letters: string, turn: number) =>
      `слово ${letters}${["", ", повёрнуто на четверть", ", вверх ногами", ", повёрнуто на три четверти"][turn] ?? ""}`,
    letterTurned: (letter: string, turn: number) =>
      `${letter}${["", " повёрнута на четверть", " вверх ногами", " повёрнута на три четверти"][turn] ?? ""}`,
    hole: (shape: string | undefined, lies: readonly string[], cell: string) =>
      `дырка${shape === undefined ? "" : ` «${shape}»`}${lies.map((l) => `, ${l}`).join("")}${lies.length === 0 ? "" : ","} в ${cell}`,
    snipped: (corners: readonly (readonly [number, readonly string[]])[]) =>
      `срезано: ${corners.map(([quarters, cells]) => `${["левый верхний", "правый верхний", "правый нижний", "левый нижний"][quarters] ?? ""} уголок в ${cells.join(" и ")}`).join(", ")}`,
    where: {
      top: "вверху",
      bottom: "внизу",
      left: "слева",
      right: "справа",
      middle: "в середине",
      both: (row: string, col: string) => `${row} ${col}`,
    },
    mirror: (edge: string) =>
      `зеркало ${({ top: "сверху", right: "справа", bottom: "снизу", left: "слева" } as Record<string, string>)[edge] ?? edge}`,
    turn: "Повернуть на четверть по часовой стрелке",
    lie: (turn: number, mirrored: boolean) =>
      [
        ...(mirrored ? ["карточка отражена"] : []),
        ...(turn === 0
          ? []
          : [
              `карточка ${["", "повёрнута на четверть", "повёрнута на пол-оборота", "повёрнута на три четверти"][turn]}`,
            ]),
      ].join(", "),
    result: (lie: string) => `карточка, как просит задача, показана: ${lie}`,
    under: (letter: string) => (letter === "" ? "под фигурой" : `под фигурой ${letter}`),
    piece: (letter: string, squares: number) =>
      `${letter === "" ? "фигура" : letter}, ${squares} ${counted(squares, "клетка", "клетки", "клеток")}`,
    turned: ["", "повёрнута на четверть", "повёрнута на пол-оборота", "повёрнута на три четверти"],
    over: "перевёрнута",
    leaf: (color: string, shape: string) =>
      `${leafColors[color] ?? color} ${({ rectangle: "прямоугольник", square: "квадрат", circle: "круг", diamond: "ромб", hexagon: "шестиугольник", triangle: "треугольник" } as Record<string, string>)[shape] ?? shape}`,
    liesOn: (leaves: readonly string[]) => `под ним: ${few(leaves, (n) => `и ещё ${n}`, "и")}`,
    liesUnder: (leaves: readonly string[]) => `сверху: ${few(leaves, (n) => `и ещё ${n}`, "и")}`,
    lifted: "снят",
    rowCaption: "1 — положили раньше всех",
    pile: (leaves: number) => `Стопка из ${leaves} листов на столе, вид сверху.`,
    inRow: (n: number) => `в ряду, место ${n}`,
    place: (n: number) => `место ${n} снизу`,
    untold: "Нельзя сказать",
    card: (n: number) => `карточка ${n}`,
    cardLaid: "положена",
    quarters: (color: string, sides: readonly string[]) => `${color} ${sides.join(" и ")}`,
    quarterSides: { top: "сверху", right: "справа", bottom: "снизу", left: "слева" },
    cellSign: ({ sign, color, turned, mirrored }: CellSignSaid) => {
      const [name, gender] = (
        {
          sun: ["солнце", 1],
          star: ["звезда", 2],
          heart: ["сердце", 1],
          diamond: ["ромб", 0],
        } as Record<string, [string, number]>
      )[sign] ?? [sign, 2];
      return [
        `${signColors[color]?.[gender] ?? color} ${name}`,
        ...signLiesSaid(turned, mirrored, "ru"),
      ].join(", ");
    },
    laid: "на доске",
    laidOn: (letter: string) => (letter === "" ? "наложена на дыру" : `наложена на ${letter}`),
    answer: "ответ",
    shownOn: "показана на дыре",
    shownUnder: (letter: string) =>
      letter === "" ? "на ней показана фигура" : `на ней показана фигура ${letter}`,
    pieces: (n: number, board: boolean) =>
      `${n} ${counted(n, "фигура", "фигуры", "фигур")}${board ? " под ним" : ", каждая отдельно"}.`,
    pieceHow: (turns: boolean) =>
      `нажми на ${turns ? "неё ещё раз, чтобы повернуть, или на " : ""}клетку, чтобы положить её туда.`,
    pieceFirst: "Сначала нажми на фигуру.",
    arrows: {
      ...{ up: "вверх", left: "влево", right: "вправо", down: "вниз" },
      ...{ step: "шаг", "turn-left": "поворот налево", "turn-right": "поворот направо" },
    },
    commands: {
      arrow: (n: number) => `команда ${n}`,
      framed: (n: number, frame: number) => `команда ${n} рамки ${frame}`,
      play: "Следующая команда",
      idle: "нет команды",
      picked: "нажми на команду среди вариантов, чтобы поставить её сюда.",
      first: "Сначала нажми на пустую команду полосы.",
      why: {
        empty: "Есть ещё пустая команда.",
        done: "Все команды выполнены.",
        "off-sheet": "Следующий шаг ведёт за край листа.",
        hole: "Следующий шаг ведёт на дырку.",
        stone: "Следующий шаг ведёт на камень.",
        wall: "Следующему шагу мешает стенка.",
        shown: "Полосу здесь только показывают: её ничто не играет.",
      },
    },
    facing: (way: string) => `смотрит ${way}`,
    unfold: "Развернуть сгиб",
    noUnfold: "нечего разворачивать",
    undo: "На шаг назад",
    noUndo: "нечего возвращать",
    arrow: (n: number) => `стрелка ${n}`,
    framed: (n: number, frame: number) => `стрелка ${n} рамки ${frame}`,
    run: (k: number, repeat: number, frame: number) => `круг ${k} из ${repeat} рамки ${frame}`,
    // A frame repeats its arrows 2 to 9 times: 2–4 раза, 5–9 раз.
    times: (n: number, arrows: string) => `${n} ${n < 5 ? "раза" : "раз"}: ${arrows}`,
    option: (letter: string, arrows: string) => `вариант ${letter}: ${arrows}`,
    cutOption: (letter: string, parts: number) =>
      `${letter}, ${parts} ${counted(parts, "часть", "части", "частей")}`,
    side: (a: string, b: string) => `сторона между ${a} и ${b}`,
    cut: "разрезана",
    inPart: (tone: number) =>
      `в ${["оранжевой", "голубой", "зелёной", "сиреневой", "жёлтой", "розовой", "бирюзовой", "серой"][tone] ?? ""} части`,
    box: "Варианты",
    play: "Следующая стрелка",
    idle: "нет стрелки",
    finger: "Палец",
    panel: (rows: number, cols: number) => `Лист клеток ${rows} на ${cols}, вид сверху.`,
    keys: (writes: boolean, lays = false, fills = false, gathers = false) =>
      `Стрелки ведут по частям, на которые можно нажать; Enter или пробел нажимает там${writes || lays || fills || gathers ? `, Escape снимает выбор ${[...(writes ? ["стрелки"] : []), ...(lays ? ["фигуры"] : []), ...(fills ? ["клетки"] : []), ...(gathers ? ["простого числа"] : [])].join(" или ")}` : ""}.`,
    picked: "нажми на стрелку среди вариантов, чтобы поставить её сюда.",
    first: "Сначала нажми на пустую стрелку полосы.",
    factors: {
      panel: (number: number, trays: number) =>
        `Число ${number} раскладывают на простые деревом${trays === 0 ? "" : `; под ним пустые места для чисел: ${trays}`}.`,
      number: (number: number) => `число ${number}`,
      prime: (prime: number) => `${prime}, простое`,
      rest: (rest: number) => `${rest}, ещё разложить`,
      lies: (number: number) => `в числе ${number}`,
      split: (prime: number) => `Разложить на ${prime}`,
      tray: (n: number, holds: string) => `место ${n}: ${holds}`,
      holds: (number: number, primes: string) => `${number} = ${primes}`,
      broken: "против правила",
      picked: "нажми на место, чтобы собрать его туда.",
      first: "Сначала нажми на простое число дерева.",
    },
    lines: {
      ...{ upright: "линии вниз", level: "линии поперёк" },
      line: (kind: "upright" | "level", n: number) =>
        `линия ${kind === "upright" ? "вниз" : "поперёк"} ${n}`,
      pairs: (kind: "upright" | "level") => `пары линий ${kind === "upright" ? "вниз" : "поперёк"}`,
    },
    asked: "?",
    filled: (thing: string) => `заполнено: ${thing}`,
    candidates: (things: readonly string[]) =>
      things.length === 0 ? "сюда ничего не подходит" : `подходит: ${things.join(", ")}`,
    shownThing: (thing: string) => `показано: ${thing}`,
    inLines: "в ряду или столбце ?",
    frame: (sum: number) => `рамка, сумма ${sum}`,
    row: (letter: string, holds: string) => `ряд ${letter}: ${holds}`,
    column: (n: string, holds: string) => `столбец ${n}: ${holds}`,
    onAsked: (thing: string) => `${thing} на ?`,
    fillPicked: "нажми на вещь среди вариантов, чтобы поставить её сюда.",
    fillFirst: "Сначала нажми на клетку, которую надо заполнить.",
    refused: "Так нажать нельзя.",
    why: {
      empty: "Есть ещё пустая стрелка.",
      done: "Все стрелки пройдены.",
      "off-sheet": "Следующая стрелка ведёт за край листа.",
      hole: "Следующая стрелка ведёт на дырку.",
      stone: "Следующая стрелка ведёт на камень.",
      wall: "Следующей стрелке мешает стенка.",
      shown: "Полосу здесь только показывают: её ничто не играет.",
    },
  },
} as const;

/** The words of the flat panel in a language. */
export function flatWords(lang: Language): (typeof flat)[Language] {
  return flat[lang];
}

/** What a strip says of its items: arrows of the page, or commands where its figure faces a way. */
export const stripWords = (lang: Language, faced: boolean) =>
  faced ? flat[lang].commands : flat[lang];

/** A colour of the sheet in words, as a tile's label says it. */
export const colorName = (color: string, lang: Language): string => colors[lang][color] ?? color;

/**
 * What the flat panel is, for a screen reader: its sheet by its rows and columns, where it lays
 * one, or, where leaves lie on it, the table with its pile; and how many pieces lie under it or,
 * with no sheet, apart.
 */
export function flatPanelSaid(
  sheet: { readonly rows: number; readonly cols: number } | null,
  pieces: number,
  lang: Language,
  leaves = 0,
): string {
  const said = flat[lang];
  const board = sheet === null ? undefined : said.panel(sheet.rows, sheet.cols);
  const seen = leaves > 0 ? said.pile(leaves) : board;
  return [
    ...(seen === undefined ? [] : [seen]),
    ...(pieces === 0 ? [] : [said.pieces(pieces, sheet !== null)]),
  ].join(" ");
}

/** What a tap on the flat panel says where it plays no move. */
export type TapSaid =
  | "picked"
  | "first"
  | "piece"
  | "turned"
  | "piece-first"
  | "off"
  | "fill-picked"
  | "fill-first"
  | "leaf-picked"
  | "leaf-first";

/**
 * What the flat panel says to a screen reader after a tap: of an arrow of the strip chosen, its
 * label and how to fill it; of an arrow of the box tapped with none chosen, what to tap first; of a
 * cell of a square chosen, its label and how to fill it, and of a thing among the options tapped with no
 * cell chosen, what to tap first; of a
 * piece chosen, its label and how to lay it, of a piece turned, how it lies now, of a cell tapped
 * with no piece chosen, what to tap first, and of a piece that would pass the board's sides, that
 * it does; of a move the rules refuse, why — of the strip's next arrow in the panel's own words,
 * of any other move, as a step of the piece or a figure laid, in the words the table says it in —;
 * nothing of a move taken or of an arrow let go. The label is that of the part spoken of, with
 * its look where it is a piece; a piece that lies one way alone is not said to turn. A strip whose
 * figure faces a way is spoken of by its commands.
 */
export function flatTapSaid(
  tap: { readonly said?: TapSaid; readonly move?: { readonly [name: string]: unknown } },
  label: string,
  refused: string | undefined,
  lang: Language,
  turns = true,
  faced = false,
): string {
  const said = flat[lang];
  const strip = stripWords(lang, faced);
  if (refused !== undefined) {
    const [operation] = Object.keys(tap.move ?? {});
    if (operation !== undefined && operation !== "strip") return refusal(refused, lang, operation);
    const why: Readonly<Record<string, string>> = strip.why;
    return Object.hasOwn(why, refused) ? (why[refused] ?? said.refused) : said.refused;
  }
  if (tap.said === "picked") return `${label}: ${strip.picked}`;
  if (tap.said === "fill-picked") return `${label}: ${said.fillPicked}`;
  if (tap.said === "fill-first") return said.fillFirst;
  if (tap.said === "leaf-picked") return `${label}: ${said.factors.picked}`;
  if (tap.said === "leaf-first") return said.factors.first;
  if (tap.said === "piece") return `${label}: ${said.pieceHow(turns)}`;
  if (tap.said === "turned") return label;
  if (tap.said === "piece-first") return said.pieceFirst;
  if (tap.said === "off") return refusal("off-board", lang);
  return tap.said === "first" ? strip.first : "";
}

/**
 * Whether what the flat panel says of a tap is a refusal, which the line under the panel shows
 * beside the screen reader's: a move the rules refuse, or a tap the panel plays nothing for — an
 * arrow, a cell or a piece to choose first, a piece that would pass the board.
 */
export const flatTapRefused = (
  tap: { readonly said?: TapSaid },
  refused: string | undefined,
): boolean =>
  refused !== undefined ||
  tap.said === "first" ||
  tap.said === "fill-first" ||
  tap.said === "leaf-first" ||
  tap.said === "piece-first" ||
  tap.said === "off";

/** What a thing in a cell is, in words: a line's name of its look, or a letter as it is. */
export function flatThingName(thing: CellThing, lang: Language): string {
  return "letter" in thing ? thing.letter : thingName(thing, lang);
}

/**
 * The label of an arrow of the strip, by its item's place from 1: the place and what the scene
 * gives there — an arrow, a frame's count and arrows —, the place alone where the arrow is the
 * learner's to write, which the part's look says of the state. Where the strip's figure faces a
 * way, the item is a command.
 */
export function arrowLabel(at: number, item: Item, lang: Language, faced = false): string {
  const said = stripWords(lang, faced);
  return item === null ? said.arrow(at) : `${said.arrow(at)}, ${itemSaid(item, lang)}`;
}

/**
 * An item of a strip in words: an arrow its direction, a frame its count and its arrows, an arrow
 * left for the learner that it is empty.
 */
export function itemSaid(item: Item, lang: Language): string {
  const said = flat[lang];
  if (item === null) return said.empty;
  return typeof item === "string"
    ? said.arrows[item]
    : said.times(item.repeat, item.arrows.map((arrow) => said.arrows[arrow]).join(", "));
}

/** The label of an arrow of a frame, by the frame's place on the strip and its own in the frame. */
export function framedLabel(
  at: number,
  own: number,
  arrow: Arrow,
  lang: Language,
  faced = false,
): string {
  return `${stripWords(lang, faced).framed(own, at)}, ${flat[lang].arrows[arrow]}`;
}
