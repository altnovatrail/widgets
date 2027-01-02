// What a state of moves lays on the panel, worked out with no DOM over its layout: the jugs with
// their water, or the two on their road with the gap between them; the log's lines, those made, those
// told and still to make, and the answer's; every part with its label and what it shows; and what a
// tap acts on. A number a lesson's step hides is written as "?". At a moment of a motion the picture
// stands between two states, and the lines not reached yet are not written. A river and a row of
// things turned over are sidesShown.ts's, the picture of a train trainShown.ts's, a board of numbers
// boardShown.ts's, and a mode whose drawing has files of its own is own.ts's.
import type { Water } from "../../kinds/moves/jugs.js";
import { signOf } from "../../kinds/moves/jugs.js";
import {
  chosenOf,
  laidOf,
  lineOf,
  type Move,
  minuteOf,
  type State,
} from "../../kinds/moves/kind.js";
import {
  CHANGE,
  GAP,
  jugPart,
  LOG,
  lengthPart,
  levelPart,
  linePart,
  MINUTE,
  moverPart,
  numberHidden,
  numberPart,
  optionPart,
  parts as partsOfKind,
  REST,
  SECOND,
  SINK,
  TAP,
  wayPart,
} from "../../kinds/moves/parts.js";
import { gapAt, gone, widestGap } from "../../kinds/moves/road.js";
import type { JugScene, RoadScene, Scene, TrainScene } from "../../kinds/moves/scene.js";
import { wrap } from "../cards/picture.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, rect } from "../line/shapes.js";
import { wordsWidth } from "../line/words.js";
import type { Aimed, LaidPill, StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { boardMoved } from "./board.js";
import { boardAnswered, boardItems, boardParts, boardTargets } from "./boardShown.js";
import {
  ASKED,
  arrow,
  buttonItems,
  gapArrow,
  type Item,
  indexBox,
  type Over,
  optionItems,
  roomed,
  type Told,
  tableItems,
  titleItems,
} from "./items.js";
import {
  type LaidJug,
  type LaidRoad,
  type Layout,
  middleAt,
  type Numbered,
  SIZES,
  TARGET,
} from "./layout.js";
import { cellBox, type LaidLog, signBoxes } from "./logLayout.js";
import { panelOf } from "./own.js";
import { isOwn } from "./ownPanel.js";
import { jugFigures, jugSign, moverAt, sinkAt, tapAt, waterFigures } from "./pictures.js";
import {
  followed,
  inSight,
  isTimed,
  type Row,
  repeated,
  rowsOf,
  type Seen,
  timedRows,
  timeOf,
  toldRows,
  wayRows,
  written,
} from "./rows.js";
import { minuteOn, nextParts, type Showing } from "./showings.js";
import { onSides } from "./sides.js";
import { sidesAnswered, sidesItems, sidesMoved, sidesParts, sidesTargets } from "./sidesShown.js";
import {
  cellsSaid,
  changeSaid,
  jugLabel,
  type Language,
  lengthSaid,
  litres,
  minuteSaid,
  moverLabel,
  moverName,
  moveSaid,
  paceSaid,
  roadSaid,
  said,
  takesSaid,
  timeSaid,
} from "./text.js";
import { askedRest, trainItems, trainParts } from "./trainShown.js";
import { headSaid, trainSaid } from "./trainText.js";

/** A view of jugs, of a road or of a train, whose log is of numbers. */
type Plain = Seen & { readonly scene: JugScene | RoadScene | TrainScene };

/** The lines of the scene's own log with those the answer adds under them. */
function allRows(seen: Plain, showing: Showing | undefined): readonly Row[] {
  const { scene, state } = seen;
  const own = rowsOf(seen);
  if (showing?.answer == null) return own;
  const { path } = showing.answer;
  if (isTimed(scene)) {
    const now = timeOf(scene, state);
    return [...own, ...timedRows(scene, now + 1, now + path.length, "answer")];
  }
  const made = own.filter((row) => row.made === "made");
  const kept = followed(seen);
  if (kept !== undefined) return [...made, ...toldRows(scene, kept + 1, "answer")];
  const last = (made.at(-1) as Row).n;
  return [
    ...made,
    ...path.map(
      (stage, i): Row => ({
        n: last + i + 1,
        move: stage.move as Water,
        cells: lineOf(scene, stage.state),
        made: "answer",
      }),
    ),
  ];
}

/** The lines a laid log shows, each in its slot from the top. */
export function logRows(
  seen: Plain,
  log: LaidLog,
  over: Pick<Over, "moment" | "showing">,
): readonly Row[] {
  const { scene, state } = seen;
  const { moment } = over;
  const back = moment !== undefined && moment.way === log.way ? moment.back : 0;
  if (scene.mode === "jugs" && scene.ways !== null) {
    const way = scene.ways.find(({ id }) => id === log.way);
    const rows = way === undefined ? [] : wayRows(scene, state, way);
    return rows.slice(0, rows.length - back);
  }
  const rows = allRows(seen, over.showing);
  const told = rows.filter((row) => row.made === "told").length;
  const still = back === 0 ? rows : rows.filter((_, i) => i < rows.length - told - back);
  return inSight(still, log.rows.length);
}

/** A move of water in a line of the log: the sign it goes from, an arrow and the sign it goes to. */
function moveItems(scene: JugScene, move: Water, row: Box, log: LaidLog, l: Layout): Item[] {
  if (log.move === null) return [];
  const s = SIZES[l.device].log;
  const [from, to] = signBoxes(row, log.move, s);
  const jug = (id: string, box: Box): Item[] => {
    const found = scene.jugs.find((j) => j.id === id);
    return found === undefined ? [] : jugSign(box, signOf(scene.jugs, found));
  };
  const between = arrow(log.move, row.y + row.height / 2, s.arrow);
  if ("fill" in move) return [tapAt(from), between, ...jug(move.fill, to)];
  if ("empty" in move) return [...jug(move.empty, from), between, sinkAt(to)];
  return [...jug(move.pour.from, from), between, ...jug(move.pour.to, to)];
}

/** What the lines of a log are numbered by: moves, or the time a road or a train is told in. */
function timeHead(scene: Plain["scene"], lang: Language): string {
  if (scene.mode === "train") return trainSaid(scene.train, lang).time;
  if (scene.mode === "jugs") return said(lang).number;
  return scene.clock === null ? roadSaid(scene.unit, lang).time : said(lang).clock;
}

/** The head of a log: the numbers' name, the move's, and over each column whose numbers it holds. */
function headItems(scene: Plain["scene"], log: LaidLog, l: Layout, lang: Language): Item[] {
  const s = SIZES[l.device].log;
  const w = said(lang);
  const middle = log.head.y + log.head.height / 2;
  const at = (x: number, width: number): Box => ({ ...log.head, x: x - width / 2, width });
  const items: Item[] = [
    roomed("log-head", at(log.index.x, log.index.width - 2), s.small, timeHead(scene, lang)),
  ];
  if (scene.mode === "jugs") {
    const across = 2 * s.sign + s.arrow;
    if (log.move !== null) items.push(roomed("log-head", at(log.move, across), s.small, w.move));
    for (const column of log.columns) {
      const jug = scene.jugs.find(({ id }) => id === column.id);
      const side = s.sign + 2;
      const box = { x: column.x - side / 2, y: middle - side / 2, width: side, height: side };
      if (jug !== undefined) items.push(...jugSign(box, signOf(scene.jugs, jug)));
    }
    return items;
  }
  if (scene.mode === "train") {
    const heads = log.columns.flatMap(({ id, x, width }) =>
      headWords(headSaid(scene.train, id, lang), at(x, width - 4), s.small),
    );
    return [...items, ...heads];
  }
  for (const column of log.columns) {
    const mover = scene.road.movers.find(({ id }) => id === column.id);
    const side = s.picture;
    const box = { x: column.x - side / 2, y: middle - side / 2, width: side, height: side };
    if (mover !== undefined) items.push(moverAt(box, mover.picture, mover.goes));
    else items.push(gapArrow(column.x - side / 2, column.x + side / 2, middle, 4));
  }
  return items;
}

/** The jug or `gap` whose number after the last move told the goal asks for. */
const askedColumn = (scene: Scene): string | undefined =>
  scene.mode === "jugs" && scene.goal?.asks === "after" ? scene.goal.of : undefined;

/** Whether a line of a train's log asks what is not off yet, as it would tell the length asked. */
const restAsked = (scene: TrainScene, row: Row, column: string, over: Over): boolean =>
  column === REST && askedRest(scene, row.cells?.[1] ?? 0, over);

/** The number of a line, or the time of day it is told by where the road has a clock. */
const lineSaid = (scene: Plain["scene"], n: number): string =>
  scene.mode === "road" ? timeSaid(scene, n) : String(n);

/** The room of the bar of a gap at the foot of its cell, clear of the number over it. */
const BAR = 5;

/** The bar of the gap under its number, as long as the gap is to the widest the road comes to. */
function gapBar(scene: RoadScene, gap: number, cell: Box): Item[] {
  if (gap === 0) return [];
  const width = ((cell.width - 8) * gap) / widestGap(scene.road);
  return [rect("gap-bar", cell.x + 4, cell.y + cell.height - BAR - 1, width, BAR - 1, 2)];
}

/** A line's numbers, each in its column. */
function numberItems(
  seen: Plain,
  log: LaidLog,
  row: Row,
  slot: number,
  l: Layout,
  over: Over,
): Item[] {
  const s = SIZES[l.device].log;
  const box = log.rows[slot] as Box;
  const { scene } = seen;
  const last =
    scene.mode === "jugs" && scene.goal?.asks === "after" && row.n === scene.goal.moves.length;
  return log.columns.flatMap((column, i): Item[] => {
    const at = cellBox(box, column);
    const hides = log.way === null && numberHidden(over.hidden, slot, column.id);
    const asks = scene.mode === "train" && restAsked(scene, row, column.id, over);
    if (hides || asks || (row.cells === null && last && column.id === askedColumn(scene))) {
      return [roomed("num asked", at, s.size, ASKED)];
    }
    if (row.cells === null) return [];
    const look = row.made === "answer" ? "num answer" : "num";
    const n = row.cells[i] as number;
    const bars = scene.mode === "road" && scene.gap && column.id === GAP;
    if (!bars) return [roomed(look, at, s.size, String(n))];
    return [
      ...gapBar(scene, n, at),
      roomed(look, { ...at, height: at.height - BAR }, s.size, String(n)),
    ];
  });
}

/** The room between the words of two heads, and that over and under a head of two lines. */
const HEADS_APART = 8;
const HEAD_PAD = 2;

/**
 * A head's words in its box, clear of its neighbours': on one line, or where that is too long for
 * the box in two, in type their lines take, for a line squeezed into it runs into the next head.
 */
function headWords(head: string, box: Box, size: number): Item[] {
  const room = box.width - HEADS_APART;
  const lines = wrap(head, room, size, (text) => wordsWidth(text, 1));
  if (lines.length !== 2 || lines.join(" ") !== head) return [roomed("log-head", box, size, head)];
  const height = (box.height - HEAD_PAD) / 2;
  return lines.map((line, i) => {
    const y = box.y + HEAD_PAD / 2 + i * height;
    return roomed("log-head", { ...box, y, height }, Math.min(size, height - 1), line);
  });
}

/** A log as it stands: its title, its table, its head and its lines. */
function logItems(seen: Plain, log: LaidLog, l: Layout, over: Over): Item[] {
  const s = SIZES[l.device].log;
  const { scene } = seen;
  const rows = logRows(seen, log, over);
  const same = log.way === null && over.moment === undefined ? repeated(seen) : undefined;
  const made = rows.filter((row) => row.made === "made").at(-1);
  const tints = rows.map((row) => {
    const twin = same !== undefined && (row.n === same || row === made) && row.made === "made";
    return twin ? "row-same" : null;
  });
  const items: Item[] = [
    ...titleItems(log, s),
    ...tableItems(log, tints),
    ...headItems(scene, log, l, over.lang),
  ];
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    items.push(roomed("log-n", indexBox(log, box), s.small, lineSaid(scene, row.n)));
    if (scene.mode === "jugs" && row.move !== null) {
      items.push(...moveItems(scene, row.move, box, log, l));
    }
    items.push(...numberItems(seen, log, row, slot, l, over));
  });
  return items;
}

/** The jugs with their water, what each takes and holds, and the tap and the sink. */
function jugItems(scene: JugScene, state: State, l: Layout, over: Over): Item[] {
  if (l.jugs === null) return [];
  const s = SIZES[l.device].jugs;
  const line = lineOf(scene, state);
  const { tap, sink, jugs } = l.jugs;
  const items: Item[] = [
    ...(tap === null ? [] : [tapAt(tap)]),
    ...(sink === null ? [] : [sinkAt(sink)]),
  ];
  jugs.forEach((laid: LaidJug, i) => {
    const jug = scene.jugs[i] as JugScene["jugs"][number];
    const holds = over.moment?.at[i] ?? (line[i] as number);
    const [glass, ...walls] = jugFigures(laid.body);
    items.push(glass as Drawn, ...waterFigures(laid.body, holds / jug.capacity), ...walls);
    items.push(roomed("takes", laid.takes, s.takesSize, takesSaid(jug, over.lang)));
    const hides = over.hidden.has(levelPart(laid.id));
    const level = hides ? ASKED : litres(line[i] as number, over.lang);
    items.push(roomed(hides ? "level asked" : "level", laid.holds, s.holdsSize, level));
  });
  return items;
}

/** The room between the letter of a road's end and the end. */
const LETTER_GAP = 4;

/** The box of a mover's picture at a minute. */
function moverBox(scene: RoadScene, l: Layout, road: LaidRoad, lane: 0 | 1, minute: number): Box {
  const side = SIZES[l.device].road.picture;
  const middle = middleAt(road, scene.road, lane, minute);
  return { x: middle - side / 2, y: road.lanes[lane].y, width: side, height: side };
}

/** The boxes of the letters of the road's ends, in the band beyond the way of a mover's middle. */
function letterBoxes({ letters }: RoadScene, { from, to, band }: LaidRoad): Box[] {
  const width = from - band.x - LETTER_GAP;
  return letters.map((_, i) => ({ ...band, x: i === 0 ? band.x : to + LETTER_GAP, width }));
}

/** The gap's number: in the middle of the two, kept within the road and clear of its letters. */
function gapBox(scene: RoadScene, l: Layout, road: LaidRoad, minute: number): Box {
  const { gapSize } = SIZES[l.device].road;
  const width = (scene.unit === "km" ? 4.2 : 3.6) * gapSize;
  const [a, b] = [middleAt(road, scene.road, 0, minute), middleAt(road, scene.road, 1, minute)];
  const [left, right] = letterBoxes(scene, road);
  const [low, high] = [left?.width ?? 0, right?.width ?? 0];
  const x = Math.min(
    Math.max((a + b) / 2 - width / 2, road.band.x + low),
    road.band.x + road.band.width - high - width,
  );
  const height = 1.5 * gapSize;
  return { x, y: road.band.y + (road.band.height - height) / 2, width, height };
}

/** What the last minute did to the gap, in words; none at the start. */
const changeOf = ({ road, unit }: RoadScene, minute: number, lang: Language): string =>
  minute === 0 ? "" : changeSaid(gapAt(road, minute) - gapAt(road, minute - 1), unit, lang);

/**
 * The road with the two on it, the gap between them, their paces and the button of a minute, or the
 * numbers of a riddle's row, the one chosen ringed.
 */
function roadItems(scene: RoadScene, state: State, l: Layout, over: Over): Item[] {
  const { road } = l;
  if (road === null) return [];
  const s = SIZES[l.device].road;
  const { lang } = over;
  const now = minuteOf(scene, state);
  const minute = over.moment?.at[0] ?? now;
  const middle = road.band.y + road.band.height / 2;
  const items: Item[] = [];
  const lanes = [0, 1] as const;
  for (const lane of lanes) {
    const edge = lane === 0 ? road.band.y + 2 : road.band.y + road.band.height - 2;
    items.push(rect("road", road.from, edge - 1, road.to - road.from, 2, 1));
    for (let at = 0; at <= Math.floor(minute); at++) {
      items.push(circle("step", middleAt(road, scene.road, lane, at), edge, 2.5));
    }
  }
  const [a, b] = lanes.map((lane) => middleAt(road, scene.road, lane, minute)) as [number, number];
  items.push(gapArrow(Math.min(a, b), Math.max(a, b), middle, 6));
  for (const lane of lanes) {
    const mover = scene.road.movers[lane];
    items.push(moverAt(moverBox(scene, l, road, lane, minute), mover.picture, mover.goes));
    const pace = paceSaid(mover, scene, lang);
    items.push(roomed("pace", road.lanes[lane].line, s.size, pace));
  }
  letterBoxes(scene, road).forEach((box, i) => {
    items.push(roomed("letter", box, s.gapSize, scene.letters[i] as string));
  });
  const pill = gapBox(scene, l, road, minute);
  const hides = over.hidden.has(GAP);
  items.push(rect("gap-pill", pill.x, pill.y, pill.width, pill.height, pill.height / 2));
  const number = hides ? ASKED : lengthSaid(gapAt(scene.road, now), scene.unit, lang);
  items.push(roomed(hides ? "gap asked" : "gap", pill, s.gapSize, number));
  if (over.showing?.minute === true) {
    const words = minuteSaid(minuteOn(scene.road, now), scene.unit, lang);
    items.push(roomed("minute-said", road.note, s.size, words));
  } else if (scene.gap && now > 0) {
    const asks = over.hidden.has(CHANGE);
    const words = asks ? ASKED : changeOf(scene, now, lang);
    items.push(roomed(asks ? "change asked" : "change", road.note, s.size, words));
  }
  if (road.button !== null) {
    items.push(...buttonItems(road.button, s.buttonSize, roadSaid(scene.unit, lang).button));
  }
  return [...items, ...optionItems(road.options, chosenOf(scene, state))];
}

/** The picture over the log. */
function pictureItems(scene: Plain["scene"], state: State, l: Layout, over: Over): Item[] {
  if (scene.mode === "jugs") return jugItems(scene, state, l, over);
  if (scene.mode === "road") return roadItems(scene, state, l, over);
  if (l.train === null) return [];
  const s = SIZES[l.device];
  const face = trainSaid(scene.train, over.lang).button;
  return [
    ...trainItems(scene, state, l.train, s.train, l.width, over),
    ...(l.train.button === null ? [] : buttonItems(l.train.button, s.road.buttonSize, face)),
  ];
}

/** Everything a view lays under the marks, back to front. */
export function shownItems(seen: Seen, l: Layout, over: Over): Item[] {
  const { scene, state } = seen;
  if (isOwn(scene)) return panelOf(scene).items({ ...seen, scene }, l, over);
  if (onSides(scene)) return sidesItems(scene, seen, l, over);
  if (scene.mode === "board") return boardItems(scene, seen, l, over);
  return [
    ...pictureItems(scene, state, l, over),
    ...l.logs.flatMap((log) => logItems({ ...seen, scene }, log, l, over)),
  ];
}

/**
 * The parts the answer rings: the jug's number that is the amount, in the line that brings it; the
 * litres asked after the moves told; the line of the meeting; the gap at the minute asked; of a
 * train the line it is off at, or the length asked; on a river and of things what sidesShown.ts
 * says, on a board what boardShown.ts does.
 */
export function answered(seen: Seen, l: Layout, showing: Showing): readonly string[] {
  const { scene } = seen;
  if (isOwn(scene)) return panelOf(scene).answered({ ...seen, scene }, l, { showing });
  if (onSides(scene)) return sidesAnswered(scene, seen, l, showing);
  if (scene.mode === "board") return boardAnswered(scene, seen, l, showing);
  const [log] = l.logs;
  if (showing.answer === null || scene.goal === null || log === undefined) return [];
  const { goal } = scene;
  if (goal.asks === "length") return [lengthPart(goal.of)];
  const rows = logRows({ ...seen, scene }, log, { showing });
  const slot = goal.asks === "apart" ? rows.findIndex((row) => row.n === goal.at) : rows.length - 1;
  const cells = rows[slot]?.cells;
  if (cells == null) return [];
  if (goal.asks === "meet" || goal.asks === "off") return [linePart(slot)];
  if (goal.asks === "apart") return [numberPart(slot, GAP)];
  if (goal.asks === "after") return [numberPart(slot, goal.of)];
  const { number, jug } =
    goal.asks === "amount"
      ? { number: goal.litres, jug: goal.in }
      : { number: goal.number, jug: null };
  return log.columns
    .filter(({ id }, i) => cells[i] === number && (jug === null || jug === id))
    .map(({ id }) => numberPart(slot, id));
}

/**
 * The parts a move's taps land on where they hang on what stands where: on a river, in a row of
 * things, on a board and in a mode of its own files; undefined on any other scene.
 */
export function standingParts(
  seen: Seen,
  move: Move,
  over: Pick<Over, "picks" | "chosen">,
): readonly string[] | undefined {
  const { scene } = seen;
  if (isOwn(scene)) return panelOf(scene).moved({ ...seen, scene }, move);
  if (scene.mode === "board") return boardMoved(scene, seen, move, over);
  return onSides(scene) ? sidesMoved(scene, seen, move, over) : undefined;
}

/** The parts of the next move a showing rings. */
function nextOf(seen: Seen, over: Over): readonly string[] {
  const move = over.showing?.next ?? null;
  if (move === null) return [];
  const beside = isOwn(seen.scene) ? (panelOf(seen.scene).rung?.(move) ?? []) : [];
  return [...(standingParts(seen, move, over) ?? nextParts(move)), ...beside];
}

/** The marks of a showing: the next move's parts and the answer's ringed. */
export const showingMarks = (seen: Seen, l: Layout, over: Over): Mark[] =>
  over.showing === undefined
    ? []
    : [...nextOf(seen, over), ...answered(seen, l, over.showing)].map((id) => ({
        id,
        kind: "answer",
      }));

/** What the numbers of a log are told in. */
function unitOf(scene: Plain["scene"]): "L" | "m" | "km" {
  if (scene.mode === "jugs") return "L";
  return scene.mode === "train" ? "m" : scene.unit;
}

/** The parts of a log: the whole, each line and each number, with what they show. */
function logParts(seen: Plain, log: LaidLog, over: Over): Map<string, Told> {
  const { scene } = seen;
  const { lang } = over;
  const w = said(lang);
  const rows = logRows(seen, log, over);
  const unit = unitOf(scene);
  const name = (id: string): string => {
    if (scene.mode === "jugs") {
      const jug = scene.jugs.find((j) => j.id === id);
      return jug === undefined ? id : jugLabel(jug, lang);
    }
    if (scene.mode === "train") return headSaid(scene.train, id, lang);
    const mover = scene.road.movers.find((m) => m.id === id);
    return mover === undefined ? w.gap : moverName(mover, lang);
  };
  const way = scene.mode === "jugs" ? scene.ways?.find(({ id }) => id === log.way) : undefined;
  // The scene's own log may have left its earliest lines out; a way's holds every one.
  const made = (log.way === null ? written(seen) : rows.length) - 1;
  const parts = new Map<string, Told>([
    [
      way === undefined ? LOG : wayPart(way.id),
      { label: way?.label ?? w.log, look: made <= 0 ? "" : String(made), box: log.box },
    ],
  ]);
  log.rows.forEach((box, slot) => {
    const row = rows[slot];
    const shown = log.columns.map(({ id }, i) => {
      const asks = scene.mode === "train" && row !== undefined && restAsked(scene, row, id, over);
      const hides = log.way === null && numberHidden(over.hidden, slot, id);
      return hides || asks ? null : (row?.cells?.[i] ?? null);
    });
    const cells = shown.map((n) => (n === null ? ASKED : cellsSaid([n], unit, lang)));
    const move = scene.mode === "jugs" && row?.move != null ? moveSaid(scene, row.move, lang) : "";
    const numbers = row?.cells == null ? "" : cells.join(", ");
    const label = `${w.line} ${lineSaid(scene, row?.n ?? slot)}`;
    const look = [move, numbers].filter((said) => said !== "").join(": ");
    parts.set(linePart(slot, log.way), { label, look, box });
    if (log.way !== null) return;
    log.columns.forEach((column, i) => {
      const n = shown[i];
      parts.set(numberPart(slot, column.id), {
        label: `${label}, ${name(column.id)}`,
        look: n == null ? "" : cellsSaid([n], unit, lang),
        box: cellBox(box, column),
      });
    });
  });
  return parts;
}

/** The parts of a riddle's row, the number chosen said. */
const guessParts = (
  options: readonly LaidPill<Numbered>[],
  held: number | null,
  chosen: string,
): (readonly [string, Told])[] =>
  options.map(({ option: { number, label }, box }) => [
    optionPart(number),
    { label, look: number === held ? chosen : "", box },
  ]);

function pictured(seen: Plain, l: Layout, over: Over): Map<string, Told> {
  const { scene, state } = seen;
  const { lang, hidden } = over;
  const w = said(lang);
  if (scene.mode === "train" && l.train !== null) {
    return new Map([
      ...trainParts(scene, state, l.train, SIZES[l.device].train, l.width, over),
      ...guessParts(l.train.options, chosenOf(scene, state), w.chosen),
    ]);
  }
  const parts = new Map<string, Told>();
  if (scene.mode === "jugs" && l.jugs !== null) {
    const line = lineOf(scene, state);
    if (l.jugs.tap !== null) parts.set(TAP, { label: w.tap, look: "", box: l.jugs.tap });
    if (l.jugs.sink !== null) parts.set(SINK, { label: w.sink, look: "", box: l.jugs.sink });
    l.jugs.jugs.forEach((laid, i) => {
      const jug = scene.jugs[i] as JugScene["jugs"][number];
      const look = hidden.has(levelPart(jug.id)) ? "" : litres(line[i] as number, lang);
      parts.set(jugPart(jug.id), { label: jugLabel(jug, lang), look, box: laid.box });
      parts.set(levelPart(jug.id), { label: jugLabel(jug, lang), look, box: laid.holds });
    });
  }
  if (scene.mode === "road" && l.road !== null) {
    const { road } = l;
    const minute = minuteOf(scene, state);
    for (const lane of [0, 1] as const) {
      const mover = scene.road.movers[lane];
      parts.set(moverPart(mover.id), {
        label: moverLabel(mover, scene, lang),
        look: lengthSaid(gone(mover, minute), scene.unit, lang),
        box: moverBox(scene, l, road, lane, minute),
      });
    }
    const gap = lengthSaid(gapAt(scene.road, minute), scene.unit, lang);
    parts.set(GAP, { label: w.gap, look: gap, box: gapBox(scene, l, road, minute) });
    if (scene.gap) {
      const look = changeOf(scene, minute, lang);
      parts.set(CHANGE, { label: w.change, look, box: road.note });
    }
    const { button } = roadSaid(scene.unit, lang);
    if (road.button !== null) parts.set(MINUTE, { label: button, look: "", box: road.button });
    const guesses = guessParts(road.options, chosenOf(scene, state), w.chosen);
    for (const [id, part] of guesses) parts.set(id, part);
  }
  return parts;
}

/** Every part of a view by its ID, those hidden among them. */
function laidParts(seen: Seen, l: Layout, over: Over): ReadonlyMap<string, Told> {
  const { scene } = seen;
  if (isOwn(scene)) return panelOf(scene).parts({ ...seen, scene }, l, over);
  if (onSides(scene)) return sidesParts(scene, seen, l, over);
  if (scene.mode === "board") return boardParts(scene, seen, l, over);
  const plain = { ...seen, scene };
  const laid = pictured(plain, l, over);
  for (const log of l.logs) for (const [id, part] of logParts(plain, log, over)) laid.set(id, part);
  return laid;
}

/**
 * Every part the panel reports at a view, in the order of the kind's parts, those the step hides
 * left out, with what it shows, the part chosen and what a showing rings said too.
 */
export function partsOf(seen: Seen, l: Layout, over: Over): StagePart[] {
  const w = said(over.lang);
  const laid = laidParts(seen, l, over);
  const next = new Set(nextOf(seen, over));
  const answer = new Set(over.showing === undefined ? [] : answered(seen, l, over.showing));
  return partsOfKind(seen.scene, [...over.hidden]).flatMap(({ id }) => {
    const part = laid.get(id);
    if (part === undefined) return [];
    const look = [
      part.look,
      over.chosen?.includes(id) === true ? w.chosen : "",
      next.has(id) ? w.next : "",
      answer.has(id) ? w.answer : "",
    ].filter((said) => said !== "");
    return [{ id, ...part, look: look.join(", ") }];
  });
}

/** A box widened, about its middle, to at least the least side a tap acts on. */
const widened = (b: Box): Box => {
  const [width, height] = [Math.max(TARGET, b.width), Math.max(TARGET, b.height)];
  return { x: b.x - (width - b.width) / 2, y: b.y - (height - b.height) / 2, width, height };
};

/**
 * What a tap acts on, from the left and then down: the tap where the scene fills, each jug where it
 * plays any move of water, the sink where it empties; a way not laid yet; the button of a minute or
 * of a second, or each number of a riddle's row; on a river and of things what sidesShown.ts says,
 * on a board what boardShown.ts does.
 */
export function targetsOf(
  seen: Seen,
  l: Layout,
  over: Pick<Over, "picks" | "chosen"> = {},
): Aimed[] {
  const { scene, state } = seen;
  if (isOwn(scene)) {
    const taps = panelOf(scene).targets({ ...seen, scene }, l);
    return taps.map(({ id, box }) => ({ id, box: widened(box) }));
  }
  if (onSides(scene)) {
    return sidesTargets(scene, seen, l, { lang: "en", hidden: new Set(), ...over });
  }
  if (scene.mode === "board") return boardTargets(scene, seen, l, over);
  if (isTimed(scene)) {
    const laid = scene.mode === "train" ? l.train : l.road;
    const button = laid?.button ?? null;
    return [
      ...(button === null ? [] : [{ id: scene.mode === "train" ? SECOND : MINUTE, box: button }]),
      ...(laid?.options ?? []).map(({ option, box }) => ({ id: optionPart(option.number), box })),
    ];
  }
  const { jugs } = l;
  const { moves } = scene;
  const laid = laidOf(scene, state);
  return [
    ...(jugs?.tap != null && moves.includes("fill") ? [{ id: TAP, box: widened(jugs.tap) }] : []),
    ...(moves.length === 0 ? [] : (jugs?.jugs ?? [])).map(({ id, box }) => ({
      id: jugPart(id),
      box: widened(box),
    })),
    ...(jugs?.sink != null && moves.includes("empty")
      ? [{ id: SINK, box: widened(jugs.sink) }]
      : []),
    ...l.logs.flatMap(({ way, box }) =>
      way === null || laid.includes(way) ? [] : [{ id: wayPart(way), box }],
    ),
  ];
}
