// What a state of a board of numbers lays on the panel, worked out with no DOM over its layout: the
// numbers at their places, an empty place where one was wiped; the lines of the log, the two wiped
// with what they become, the numbers left and their sum; every part with its label and what it
// shows; and what a tap acts on. At a moment of a motion the first of the two is on its way to the
// second.
import { becomes, type Sum, type Wiped } from "../../kinds/moves/board.js";
import { laidOf } from "../../kinds/moves/kind.js";
import {
  LEFT,
  LOG,
  linePart,
  numberHidden,
  numberPart,
  PAIR,
  SUM,
  tilePart,
  wayPart,
} from "../../kinds/moves/parts.js";
import type { BoardScene } from "../../kinds/moves/scene.js";
import { between } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import type { Aimed } from "../panel.js";
import { type BoardRow, boardRows, type Tiles, tileParts, tilesNow } from "./board.js";
import { boardSaid } from "./boardText.js";
import {
  ASKED,
  type Item,
  indexBox,
  type Over,
  roomed,
  type Told,
  tableItems,
  titleItems,
} from "./items.js";
import { type Layout, SIZES } from "./layout.js";
import { cellBox, type LaidLog } from "./logLayout.js";
import type { Seen } from "./rows.js";
import type { Showing } from "./showings.js";
import { said } from "./text.js";

/** The radius of a tile's corners. */
const CORNER = 8;

/** A number on its tile. */
const tileItems = (box: Box, n: number, size: number): Item[] => [
  rect("option", box.x, box.y, box.width, box.height, CORNER),
  roomed("option-face", { ...box, x: box.x + 2, width: box.width - 4 }, size, String(n)),
];

/** The board as it stands, or on the way from one move to the next. */
function numberItems(scene: BoardScene, seen: Seen, l: Layout, over: Over): Item[] {
  const { board } = l;
  if (board === null) return [];
  const { size } = SIZES[l.device].board;
  const boards = tilesNow(scene, seen, over.picks);
  const last = boards.length - 1;
  const at = Math.min(last, over.moment?.at[0] ?? last);
  const step = Math.floor(at);
  const now = boards[step] as Tiles;
  const next = at > step ? boards[step + 1]?.wiped : undefined;
  const { x, y, width, height } = board.box;
  const items: Item[] = [rect("log", x, y, width, height, CORNER)];
  board.tiles.forEach((box, place) => {
    const n = now.at[place] ?? null;
    if (n === null) items.push(rect("left", box.x, box.y, box.width, box.height, CORNER));
    else if (place !== next?.places[0]) items.push(...tileItems(box, n, size));
  });
  if (next != null) {
    const [from, to] = next.places.map((place) => board.tiles[place]) as [Box, Box];
    items.push(rect("left", from.x, from.y, from.width, from.height, CORNER));
    items.push(...tileItems(between(from, to, at - step), next.two[0], size));
  }
  return items;
}

/** A number added to a sum, or taken off it; nothing for nought. */
const more = (n: number): string => (n === 0 ? "" : ` ${n < 0 ? "−" : "+"} ${Math.abs(n)}`);

/** The two wiped and what they become, the greater first: "9 − 6 = 3", or "9 + 6 + 2 = 17". */
function wipedSaid(two: Wiped, sum: Sum): string {
  const [a, b] = [Math.max(...two), Math.min(...two)];
  return `${sum === null ? `${a} − ${b}` : `${a} + ${b}${more(sum)}`} = ${becomes(two, sum)}`;
}

/** What a column of a line writes; nothing for the two wiped at first. */
function cellSaid({ sum }: BoardScene, row: BoardRow, column: string): string {
  if (column === PAIR) return row.two === null ? "" : wipedSaid(row.two, sum);
  return column === LEFT ? row.left.join(", ") : String(row.sum);
}

/** What the columns are, over them. */
const heads = (scene: BoardScene, lang: Over["lang"]): Readonly<Record<string, string>> => {
  const w = boardSaid(scene, lang);
  return { [PAIR]: w.pair, [LEFT]: w.left, [SUM]: w.sum };
};

/** A log as it stands: its title, its table, its head and its lines. */
function logItems(scene: BoardScene, seen: Seen, log: LaidLog, l: Layout, over: Over): Item[] {
  const s = SIZES[l.device].log;
  const rows = boardRows(scene, seen, log, over);
  const inner = (box: Box): Box => ({ ...box, x: box.x + 3, width: box.width - 6 });
  const names = heads(scene, over.lang);
  const items: Item[] = [
    ...titleItems(log, s),
    ...tableItems(
      log,
      rows.map(({ answer }) => (answer ? "row-answer" : null)),
    ),
    roomed("log-head", indexBox(log, log.head), s.small, said(over.lang).number),
    ...log.columns.map((column) =>
      roomed("log-head", inner(cellBox(log.head, column)), s.small, names[column.id] as string),
    ),
  ];
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    items.push(roomed("log-n", indexBox(log, box), s.small, String(row.n)));
    for (const column of log.columns) {
      const room = inner(cellBox(box, column));
      const text = cellSaid(scene, row, column.id);
      if (log.way === null && numberHidden(over.hidden, slot, column.id)) {
        items.push(roomed("num asked", room, s.size, ASKED));
      } else if (text !== "") {
        items.push(roomed(row.answer ? "num answer" : "num", room, s.size, text));
      }
    }
  });
  return items;
}

/** Everything a view of a board lays under the marks, back to front. */
export const boardItems = (scene: BoardScene, seen: Seen, l: Layout, over: Over): Item[] => [
  ...numberItems(scene, seen, l, over),
  ...l.logs.flatMap((log) => logItems(scene, seen, log, l, over)),
];

/** The parts of a log: the whole, each line and each of its columns, with what they show. */
function logParts(scene: BoardScene, seen: Seen, log: LaidLog, over: Over): Map<string, Told> {
  const w = said(over.lang);
  const names: Readonly<Record<string, string>> = {
    ...heads(scene, over.lang),
    [SUM]: boardSaid(scene, over.lang).whole,
  };
  const rows = boardRows(scene, seen, log, over);
  const way = scene.ways?.find(({ id }) => id === log.way);
  const made = rows.filter(({ answer }) => !answer).at(-1)?.n ?? 0;
  const parts = new Map<string, Told>([
    [
      way === undefined ? LOG : wayPart(way.id),
      { label: way?.label ?? w.log, look: made === 0 ? "" : String(made), box: log.box },
    ],
  ]);
  log.rows.forEach((box, slot) => {
    const row = rows[slot];
    const label = `${w.line} ${row?.n ?? slot}`;
    const cells = log.columns.map(({ id }) => {
      if (row === undefined) return "";
      const hides = log.way === null && numberHidden(over.hidden, slot, id);
      return hides ? ASKED : cellSaid(scene, row, id);
    });
    const look = cells.filter((cell) => cell !== "").join("; ");
    parts.set(linePart(slot, log.way), { label, look, box });
    if (log.way !== null) return;
    log.columns.forEach((column, i) => {
      const cell = cells[i] as string;
      parts.set(numberPart(slot, column.id), {
        label: `${label}, ${names[column.id]}`,
        look: cell === ASKED ? "" : cell,
        box: cellBox(box, column),
      });
    });
  });
  return parts;
}

/** Every part of a board by its ID, with what it shows. */
export function boardParts(
  scene: BoardScene,
  seen: Seen,
  l: Layout,
  over: Over,
): ReadonlyMap<string, Told> {
  const w = boardSaid(scene, over.lang);
  const { at } = tilesNow(scene, seen, over.picks).at(-1) as Tiles;
  const parts = new Map<string, Told>(
    (l.board?.tiles ?? []).map((box, i) => {
      const n = at[i] ?? null;
      return [
        tilePart(i + 1),
        { label: `${w.place} ${i + 1}`, look: n === null ? w.wiped : String(n), box },
      ];
    }),
  );
  for (const log of l.logs) {
    for (const [id, part] of logParts(scene, seen, log, over)) parts.set(id, part);
  }
  return parts;
}

/** What a tap acts on: each number while two are left to wipe, or a way not laid yet. */
export function boardTargets(
  scene: BoardScene,
  seen: Seen,
  l: Layout,
  { picks }: Pick<Over, "picks">,
): Aimed[] {
  const laid = laidOf(scene, seen.state);
  const ways = l.logs.flatMap(({ way, box }) =>
    way === null || laid.includes(way) ? [] : [{ id: wayPart(way), box }],
  );
  if (!scene.wipe) return ways;
  const { at } = tilesNow(scene, seen, picks).at(-1) as Tiles;
  const ids = tileParts(scene);
  const there = [...at.keys()].filter((i) => at[i] !== null);
  return there.length < 2
    ? []
    : there.map((i) => ({ id: ids[i] as string, box: l.board?.tiles[i] as Box }));
}

/** The part the answer rings: the numbers left in the line that brings them. */
export function boardAnswered(
  scene: BoardScene,
  seen: Seen,
  l: Layout,
  showing: Showing,
): readonly string[] {
  const [log] = l.logs;
  if (showing.answer === null || scene.goal === null || log === undefined) return [];
  return [numberPart(boardRows(scene, seen, log, { showing }).length - 1, LEFT)];
}
