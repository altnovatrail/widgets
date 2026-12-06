// The panel's words in the interface language, for a screen reader and the log of calls: a tower by
// its row, its place and how many cubes it has, as the module's alt says it; a cube by its tower
// and its level from the table; the arrow; a view by its caption, and each square of its grid by
// its column, its level and whether it is filled; Pip's box and each thing in it — a picture by
// its columns or its squares from above, a side by its words, a building by its rows, a card by
// its number. The captions on the panel are the scene's words, since the widget knows no language;
// these are the interface's. A language it lacks falls back to English.

import type { Rows } from "../../kinds/solids/views.js";
import type { Language } from "../line/text.js";

export { type Language, language } from "../line/text.js";

/** A row of a building, as a tower's part names it. */
export type Row = "back" | "front";

const words = {
  en: {
    row: { back: "back row", front: "front row" },
    place: "place",
    cube: (n: number) => (n === 1 ? "1 cube" : `${n} cubes`),
    level: (n: number) => `cube ${n} from the table`,
    arrow: "Arrow at the front",
    asked: "asked",
    column: "column",
    square: "square",
    filled: "filled",
    empty: "empty",
    box: "Pip's box",
    columns: "columns",
    above: "from above",
    none: "none",
    building: "building",
    left: "front at the left",
    and: "and",
    eye: "The view from the eye",
  },
  ru: {
    row: { back: "задний ряд", front: "передний ряд" },
    place: "место",
    cube: (n: number) => `${n} ${russianCubes(n)}`,
    level: (n: number) => `кубик ${n} от стола`,
    arrow: "Стрелка спереди",
    asked: "вопрос",
    column: "столбец",
    square: "клетка",
    filled: "закрашена",
    empty: "пуста",
    box: "Коробка Пипа",
    columns: "столбцы",
    above: "сверху",
    none: "пусто",
    building: "постройка",
    left: "перед слева",
    and: "и",
    eye: "Вид с места взгляда",
  },
} as const;

/** "кубик", "кубика" or "кубиков", as a Russian number takes it. */
function russianCubes(n: number): string {
  const ten = n % 10;
  const hundred = n % 100;
  if (ten === 1 && hundred !== 11) return "кубик";
  if (ten >= 2 && ten <= 4 && (hundred < 12 || hundred > 14)) return "кубика";
  return "кубиков";
}

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Numbers listed as a person says them: "1, 2 and 3". */
function listed(numbers: readonly (number | string)[], lang: Language): string {
  const all = numbers.map(String);
  if (all.length < 2) return all.join("");
  return `${all.slice(0, -1).join(", ")} ${words[lang].and} ${all.at(-1)}`;
}

/** The row of a tower's part, "back-2" → back. */
export const rowOf = (part: string): Row => (part.startsWith("back-") ? "back" : "front");

/** A tower's label: its row, its place and how many cubes it has. */
export function towerLabel(row: Row, place: number, cubes: number, lang: Language): string {
  const w = words[lang];
  return `${upper(w.row[row])}, ${w.place} ${place}, ${w.cube(cubes)}`;
}

/** A cube's label: its tower's row and place, and its level from the table. */
export function cubeLabel(row: Row, place: number, level: number, lang: Language): string {
  const w = words[lang];
  return `${upper(w.row[row])}, ${w.place} ${place}, ${w.level(level)}`;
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

/** Pip's box. */
export const boxLabel = (lang: Language): string => words[lang].box;

/** The eye's view laid beside a view given, as a look lays it. */
export const eyeLabel = (shows: readonly number[], lang: Language): string =>
  `${words[lang].eye}: ${words[lang].columns} ${listed(shows, lang)}`;

/** A picture of Pip's box from a side: its columns from the left. */
export const columnsLabel = (shows: readonly number[], lang: Language): string =>
  `${upper(words[lang].columns)} ${listed(shows, lang)}`;

const rowName = (rows: number, r: number): Row => (rows === 1 || r === rows - 1 ? "front" : "back");

/** A picture of Pip's box from above: in each row from the back, the places that show a square. */
export function topLabel(top: Rows, lang: Language): string {
  const w = words[lang];
  const rows = top.map((row, r) => {
    const places = row.flatMap((on, p) => (on > 0 ? [p + 1] : []));
    const said = places.length === 0 ? w.none : `${w.place} ${listed(places, lang)}`;
    return `${w.row[rowName(top.length, r)]} ${said}`;
  });
  return `${upper(w.above)}: ${rows.join("; ")}`;
}

/** A building of Pip's box: each row's towers from the back, and its front at the left where so drawn. */
export function buildingLabel(rows: Rows, left: boolean, lang: Language): string {
  const w = words[lang];
  const said = rows.map((row, r) => `${w.row[rowName(rows.length, r)]} ${listed(row, lang)}`);
  return `${upper(w.building)}: ${said.join("; ")}${left ? `, ${w.left}` : ""}`;
}
