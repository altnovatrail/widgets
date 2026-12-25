// The panel's words in the text language, for a screen reader and the log of calls: a tower by its
// row, its place and how many cubes it has, as the module's alt says it; a cube by its tower and
// its level from the table, and whether a learner put it on; the arrow; a view by its caption, and
// each square of its grid by its column, its level and whether it is filled; the row of options and
// each thing in it — a picture by its columns or its squares from above, a side by its words, a
// building by its rows, a card by its number; the plan and each square of it by its row, its place
// and the number written on it; a die, each face of it in sight by its dots, and a flat face by its
// caption and its dots, "?" or those supposed; a layer, a cube and a cut of a block; a net and each
// of its squares by what it shows, and the cube they fold into by the squares on its faces; a shape
// by the places of its squares, and a cube by its three colours; a cube of a painted block sawn
// apart by its painted faces; the squares of a track by the die or the print on them; a tower by
// its dice. The captions on the panel are the scene's words, since the widget knows no language;
// these are the interface's, and so are the words of a button and the names of the layers sawn
// apart. A language it lacks falls back to English.

import type { InSight } from "../../kinds/solids/dice.js";
import type { CubeFace, Painted, Shape, SquareLook } from "../../kinds/solids/net.js";
import type { BlockFace } from "../../kinds/solids/paint.js";
import { sawPart } from "../../kinds/solids/paint.js";
import { planTower } from "../../kinds/solids/scene.js";
import { rollPart, type Standing } from "../../kinds/solids/track.js";
import { type RowName, type Rows, rowName, rowNames } from "../../kinds/solids/views.js";
import { colourName, gearColour, type Language, thingName } from "../line/text.js";

export { type Language, language } from "../line/text.js";

/** A row of a building, as a tower's part names it. */
export type Row = RowName;

const words = {
  en: {
    row: { back: "back row", middle: "middle row", front: "front row" },
    place: "place",
    cube: (n: number) => (n === 1 ? "1 cube" : `${n} cubes`),
    level: (n: number) => `cube ${n} from the table`,
    arrow: "Arrow at the front",
    asked: "asked",
    column: "column",
    square: "square",
    filled: "filled",
    empty: "empty",
    box: "Options",
    columns: "columns",
    above: "from above",
    none: "none",
    building: "building",
    left: "front at the left",
    and: "and",
    eye: "The view from the eye",
    added: "put on",
    plan: "Plan",
    outside: "not in the building",
    die: "Die",
    face: { top: "top face", front: "front face", right: "right face" },
    dots: (n: number) => (n === 1 ? "1 dot" : `${n} dots`),
    supposed: "supposed",
    chosen: "chosen",
    breaks: "breaks the supposition",
    layer: "Layer",
    fromTable: "from the table",
    behind: "row from the back",
    single: "Cube",
    cut: "Cut",
    taken: "taken out",
    lifted: "lifted",
    net: "Shape of 6 squares",
    paper: "Square",
    line: "row",
    places: "places",
    folds: "The cube it folds into",
    side: {
      bottom: "bottom",
      back: "back",
      right: "right",
      front: "front",
      left: "left",
      top: "top",
    },
    twice: "two squares on one face",
    cubeOf: "Cube",
    colour: colourName,
    bottom: "This square lies on the table.",
    joins: "Fold the square that joins it to the bottom first.",
    panel: "A building of cubes.",
    panelBlock: "A block of cubes.",
    panelNet: "A shape to fold into a cube.",
    panelTrack: "A die on a track.",
    panelTower: "A tower of dice.",
    layers: { top: "Top", middle: "Middle", bottom: "Bottom" },
    noPaint: "no paint",
    paint: (faces: string) => `paint: ${faces}`,
    saw: "Saw apart",
    join: "Put together",
    roll: "Roll",
    back: "Roll back",
    track: "Track",
    here: "the die stands here",
    print: (dots: string) => `print of ${dots}`,
    tower: "Tower of dice",
    keys: "Arrows move among the squares, the places, the layers, the buttons and the things among the options; Enter or Space taps there, Escape lets a square of the plan go.",
    picked: "tap a card among the options to write its number there.",
    height: (most: number) => `No tower is over ${most} cubes: pick a smaller card.`,
    card: (most: number) => `Tap a card of 1 to ${most}.`,
    first: "A square of the plan first, then a card.",
    full: "That tower is as high as the wall already.",
    refused: "That tap is not allowed.",
  },
  ru: {
    row: { back: "задний ряд", middle: "средний ряд", front: "передний ряд" },
    place: "место",
    cube: (n: number) => `${n} ${russianCubes(n)}`,
    level: (n: number) => `кубик ${n} от стола`,
    arrow: "Стрелка спереди",
    asked: "вопрос",
    column: "столбец",
    square: "клетка",
    filled: "закрашена",
    empty: "пуста",
    box: "Варианты",
    columns: "столбцы",
    above: "сверху",
    none: "пусто",
    building: "постройка",
    left: "перед слева",
    and: "и",
    eye: "Вид с места взгляда",
    added: "поставлен",
    plan: "План",
    outside: "не под постройкой",
    die: "Кубик",
    face: { top: "верхняя грань", front: "передняя грань", right: "правая грань" },
    dots: (n: number) => `${n} ${russian(n, ["точка", "точки", "точек"])}`,
    supposed: "предположение",
    chosen: "выбрано",
    breaks: "опровергает предположение",
    layer: "Слой",
    fromTable: "от стола",
    behind: "ряд сзади",
    single: "Кубик",
    cut: "Вырез",
    taken: "вынуто",
    lifted: "поднято",
    net: "Фигура из 6 квадратов",
    paper: "Квадрат",
    line: "ряд",
    places: "места",
    folds: "Кубик, который складывается",
    side: {
      bottom: "низ",
      back: "сзади",
      right: "справа",
      front: "спереди",
      left: "слева",
      top: "верх",
    },
    twice: "два квадрата на одной грани",
    cubeOf: "Куб",
    colour: gearColour,
    bottom: "Этот квадрат лежит на столе.",
    joins: "Сначала согни квадрат, который соединяет его с дном.",
    panel: "Постройка из кубиков.",
    panelBlock: "Блок из кубиков.",
    panelNet: "Фигура, из которой складывают кубик.",
    panelTrack: "Кубик на дорожке.",
    panelTower: "Башня из кубиков.",
    layers: { top: "Верх", middle: "Середина", bottom: "Низ" },
    noPaint: "без краски",
    paint: (faces: string) => `краска: ${faces}`,
    saw: "Распилить",
    join: "Сложить",
    roll: "Катить",
    back: "Назад",
    track: "Дорожка",
    here: "кубик стоит здесь",
    print: (dots: string) => `отпечаток: ${dots}`,
    tower: "Башня из кубиков",
    keys: "Стрелки ведут по клеткам, местам, слоям, кнопкам и вариантам; Enter или пробел нажимает там, Escape снимает выбор клетки плана.",
    picked: "нажми на карточку среди вариантов, чтобы написать её число здесь.",
    height: (most: number) => `Башен выше ${most} кубиков нет: выбери меньше.`,
    card: (most: number) => `Нажми на карточку от 1 до ${most}.`,
    first: "Сначала клетка плана, потом карточка.",
    full: "Эта башня уже высотой со стену.",
    refused: "Так нажать нельзя.",
  },
} as const;

/** A Russian noun as a number takes it: "кубик", "кубика" or "кубиков". */
function russian(n: number, [one, few, many]: readonly [string, string, string]): string {
  const ten = n % 10;
  const hundred = n % 100;
  if (ten === 1 && hundred !== 11) return one;
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return few;
  return many;
}

const russianCubes = (n: number) => russian(n, ["кубик", "кубика", "кубиков"]);

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Numbers listed as a person says them: "1, 2 and 3". */
function listed(numbers: readonly (number | string)[], lang: Language): string {
  const all = numbers.map(String);
  if (all.length < 2) return all.join("");
  return `${all.slice(0, -1).join(", ")} ${words[lang].and} ${all.at(-1)}`;
}

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** How many cubes, in words: "2 cubes". */
export const cubesWords = (n: number, lang: Language): string => words[lang].cube(n);

/** The dots supposed on a flat face, in words: "supposed 3 dots". */
export const supposedWords = (dots: number, lang: Language): string =>
  `${words[lang].supposed} ${words[lang].dots(dots)}`;

/**
 * What the panel says after a tap: the square of the plan it chose and that a card tapped writes
 * there, that no tower is as high as the card, that the thing is no card of a tower's height, that
 * a square comes first, that the tower is as high as the wall, that the square of a net lies on the
 * table or that the one before it lies flat yet, that the rules refused its move, or
 * nothing.
 */
export function tapSaid(
  tap: { readonly said?: "picked" | "height" | "card" | "first"; readonly most?: number },
  label: string,
  refused: string | null,
  lang: Language,
): string {
  const w = words[lang];
  if (refused !== null) {
    const why = { full: w.full, bottom: w.bottom, "not-joined": w.joins };
    return why[refused as keyof typeof why] ?? w.refused;
  }
  if (tap.said === "picked") return `${label}: ${w.picked}`;
  if (tap.said === "height" || tap.said === "card") return w[tap.said](tap.most ?? planTower);
  if (tap.said === "first") return w.first;
  return "";
}

/** The row of a tower's part, "back-2" → back, "middle-2" → middle. */
export const rowOf = (part: string): Row =>
  rowNames.find((name) => part.startsWith(`${name}-`)) ?? "front";

/** A tower's label: its row, its place and how many cubes it has. */
export function towerLabel(row: Row, place: number, cubes: number, lang: Language): string {
  const w = words[lang];
  return `${upper(w.row[row])}, ${w.place} ${place}, ${w.cube(cubes)}`;
}

/**
 * A cube's label: its tower's row and place, its level from the table, and whether a learner put
 * it on.
 */
export function cubeLabel(
  row: Row,
  place: number,
  level: number,
  lang: Language,
  added = false,
): string {
  const w = words[lang];
  return `${upper(w.row[row])}, ${w.place} ${place}, ${w.level(level)}${added ? `, ${w.added}` : ""}`;
}

/**
 * What the panel lays, for a screen reader: a building, a block, a net, a track or a tower of dice.
 */
export function panelLabel(
  scene: {
    readonly block: unknown;
    readonly net: unknown;
    readonly track: unknown;
    readonly tower: unknown;
  },
  lang: Language,
): string {
  const w = words[lang];
  if (scene.track !== null) return w.panelTrack;
  if (scene.tower !== null) return w.panelTower;
  return scene.block !== null ? w.panelBlock : scene.net !== null ? w.panelNet : w.panel;
}

/** A layer of a block by its level from the table and how many cubes stand in it. */
export const layerLabel = (level: number, cubes: number, lang: Language): string =>
  `${words[lang].layer} ${level} ${words[lang].fromTable}, ${words[lang].cube(cubes)}`;

/** A cube of a block: its place from the left, its row from the back and its level, from 1. */
export function blockCubeLabel(place: number, row: number, level: number, lang: Language): string {
  const w = words[lang];
  return `${w.single}: ${w.place} ${place}, ${w.behind} ${row}, ${w.layer.toLowerCase()} ${level}`;
}

/**
 * The name of a layer of a block sawn apart, by its level of so many: the top, the bottom, and
 * between them the middle or its number from the table.
 */
export function layerName(level: number, high: number, lang: Language): string {
  const { layers, layer } = words[lang];
  if (level === high) return layers.top;
  if (level === 1) return layers.bottom;
  return high === 3 ? layers.middle : `${layer} ${level}`;
}

/** The painted faces of a cube, in words: "paint: top, front", or that it has none. */
export const paintWords = (faces: readonly BlockFace[], lang: Language): string => {
  const w = words[lang];
  return faces.length === 0 ? w.noPaint : w.paint(faces.map((face) => w.side[face]).join(", "));
};

/** That a cube is one a supposition counts. */
export const supposedSaid = (lang: Language): string => words[lang].supposed;

/** A button by its part: a block sawn apart is put together by the button that saws it. */
export function buttonLabel(id: string, sawn: boolean, lang: Language): string {
  const w = words[lang];
  if (id === sawPart) return sawn ? w.join : w.saw;
  return id === rollPart ? w.roll : w.back;
}

/** A square of a track by its number. */
export const trackSquareLabel = (square: number, lang: Language): string =>
  `${upper(words[lang].square)} ${square}`;

/**
 * What a square of a track has on it: the die, its print, or the die supposed by its faces in
 * sight.
 */
export function trackWords(
  on: {
    readonly here: boolean;
    readonly print: number | null;
    readonly supposed: Standing | null;
  },
  lang: Language,
): string {
  const w = words[lang];
  if (on.here) return w.here;
  if (on.print !== null) return w.print(w.dots(on.print));
  if (on.supposed === null) return "";
  const { top, front, right } = on.supposed;
  const faces = Object.entries({ top, front, right }) as [InSight, number][];
  return `${w.supposed}: ${faces.map(([face, dots]) => `${w.face[face]} ${w.dots(dots)}`).join(", ")}`;
}

/** A die of a tower by its place from the table. */
export const towerDieLabel = (place: number, lang: Language): string =>
  `${words[lang].die} ${place} ${words[lang].fromTable}`;

/** A cut by the scene's words for it, else the interface's. */
export const cutLabel = (label: string | null, lang: Language): string =>
  label === null ? words[lang].cut : upper(label);

/** What a square of a net shows, or its number in reading order where it shows nothing. */
export function squareName(look: SquareLook, number: number, lang: Language): string {
  if (look === null) return `${words[lang].paper} ${number}`;
  return upper("color" in look ? colourName(look.color, lang) : thingName(look, lang));
}

/** The cube a net folds into. */
export const foldLabel = (lang: Language): string => words[lang].folds;

/** The squares that stand on the cube's faces, each face with what is on it. */
export const foldedWords = (
  faces: readonly { readonly face: CubeFace; readonly names: readonly string[] }[],
  lang: Language,
): string =>
  faces
    .flatMap(({ face, names }) =>
      names.length === 0 ? [] : [`${words[lang].side[face]}: ${listed(names, lang)}`],
    )
    .join(", ");

/** A shape of six squares by the places of each row, from the left. */
export function shapeLabel(shape: Shape, lang: Language): string {
  const w = words[lang];
  const rows = Array.from({ length: shape.rows }, (_, row) => {
    const places = shape.squares.flatMap((q) => (q.row === row ? [q.column + 1] : []));
    const said = places.length === 1 ? w.place : w.places;
    return `${w.line} ${row + 1}, ${said} ${listed(places, lang)}`;
  });
  return `${w.net}: ${rows.join("; ")}`;
}

/** A cube of the row of options by its three colours in sight. */
export function paintedLabel(painted: Painted, lang: Language): string {
  const w = words[lang];
  const faces = (["top", "front", "right"] as const).map(
    (face) => `${w.face[face]} ${w.colour(painted[face], lang)}`,
  );
  return `${w.cubeOf}: ${faces.join(", ")}`;
}

/** The plan. */
export const planLabel = (lang: Language): string => words[lang].plan;

/**
 * A square of the plan: its row, its place, and the number written on it, empty, or that the
 * building does not stand on it.
 */
export function planSquareLabel(
  row: Row,
  place: number,
  number: number | null,
  ground: boolean,
  lang: Language,
): string {
  const w = words[lang];
  const said = !ground ? w.outside : number === null ? w.none : String(number);
  return `${upper(w.row[row])}, ${w.place} ${place}: ${said}`;
}

/** A die, by the scene's caption of it where it gives one. */
export const dieLabel = (caption: string | null, lang: Language): string =>
  caption === null ? words[lang].die : `${words[lang].die} ${caption}`;

/** A face of a die in sight, by its dots. */
export const faceLabel = (face: InSight, dots: number, lang: Language): string =>
  `${upper(words[lang].face[face])}, ${words[lang].dots(dots)}`;

/**
 * A flat face: its caption, then its dots where they are laid, else "?" and the dots supposed on
 * it, where any are.
 */
export function flatFaceLabel(
  caption: string,
  dots: number | null,
  supposed: number | null,
  lang: Language,
): string {
  const w = words[lang];
  if (dots !== null) return `${caption}: ${w.dots(dots)}`;
  return supposed === null ? `${caption}: ?` : `${caption}: ?, ${w.supposed} ${w.dots(supposed)}`;
}

/** The arrow's label: the scene's word for it, else the interface's. */
export const arrowLabel = (word: string | undefined, lang: Language): string =>
  word ?? words[lang].arrow;

/** A view's label: its caption, and that it is asked where it is a box with "?". */
export const viewLabel = (caption: string, asked: boolean, lang: Language): string =>
  asked ? `${caption}, ${words[lang].asked}` : caption;

/** A square's label: its view's caption, its column, its level and whether it is filled. */
export function squareLabel(
  caption: string,
  column: number,
  level: number,
  filled: boolean,
  lang: Language,
): string {
  const w = words[lang];
  return `${caption}, ${w.column} ${column}, ${w.square} ${level}: ${filled ? w.filled : w.empty}`;
}

/** The row of options. */
export const boxLabel = (lang: Language): string => words[lang].box;

/** The eye's view laid beside a view given, as a look lays it. */
export const eyeLabel = (shows: readonly number[], lang: Language): string =>
  `${words[lang].eye}: ${words[lang].columns} ${listed(shows, lang)}`;

/**
 * A thing of the row of options after its letter, as the answers name it: "A: columns 1, 1 and 2".
 */
export const lettered = (letter: string, label: string): string =>
  `${letter}: ${label.charAt(0).toLowerCase()}${label.slice(1)}`;

/** A picture of the row of options from a side: its columns from the left. */
export const columnsLabel = (shows: readonly number[], lang: Language): string =>
  `${upper(words[lang].columns)} ${listed(shows, lang)}`;

/** A picture of the row of options from above: in each row from the back, the places that show a square. */
export function topLabel(top: Rows, lang: Language): string {
  const w = words[lang];
  const rows = top.map((row, r) => {
    const places = row.flatMap((on, p) => (on > 0 ? [p + 1] : []));
    const said = places.length === 0 ? w.none : `${w.place} ${listed(places, lang)}`;
    return `${w.row[rowName(top.length, r)]} ${said}`;
  });
  return `${upper(w.above)}: ${rows.join("; ")}`;
}

/** A building of the row of options: each row's towers from the back, and its front at the left where so drawn. */
export function buildingLabel(rows: Rows, left: boolean, lang: Language): string {
  const w = words[lang];
  const said = rows.map((row, r) => `${w.row[rowName(rows.length, r)]} ${listed(row, lang)}`);
  return `${upper(w.building)}: ${said.join("; ")}${left ? `, ${w.left}` : ""}`;
}
