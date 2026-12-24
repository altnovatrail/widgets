// What a state of moves lays on the panel, worked out with no DOM over its layout: the jugs with
// their water, or the two on their road with the gap between them; the log's lines, those made, those
// told and still to make, and the answer's; every part with its label and what it shows; and what a
// tap acts on. A number a lesson's step hides is written as "?". At a moment of a motion the picture
// stands between two states, and the lines not reached yet are not written.
import type { Water } from "../../kinds/moves/jugs.js";
import { signOf } from "../../kinds/moves/jugs.js";
import { chosenOf, laidOf, lineOf, minuteOf, type State } from "../../kinds/moves/kind.js";
import {
  GAP,
  jugPart,
  LOG,
  levelPart,
  linePart,
  MINUTE,
  moverPart,
  numberHidden,
  numberPart,
  optionPart,
  parts as partsOfKind,
  SINK,
  TAP,
  wayPart,
} from "../../kinds/moves/parts.js";
import { gapAt, gone } from "../../kinds/moves/road.js";
import type { JugScene, RoadScene, Scene } from "../../kinds/moves/scene.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { type Aimed, chosenRing, type StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { type LaidJug, type LaidRoad, type Layout, middleAt, SIZES, TARGET } from "./layout.js";
import { cellBox, type LaidLog, signBoxes } from "./logLayout.js";
import type { Moment } from "./motion.js";
import { jugFigures, jugSign, moverAt, sinkAt, tapAt, waterFigures } from "./pictures.js";
import {
  followed,
  inSight,
  minuteRows,
  type Row,
  repeated,
  rowsOf,
  type Seen,
  toldRows,
  wayRows,
  written,
} from "./rows.js";
import { minuteOn, type Showing } from "./showings.js";
import {
  cellsSaid,
  jugLabel,
  type Language,
  lengthSaid,
  litres,
  minuteSaid,
  moverName,
  moveSaid,
  paceSaid,
  roadSaid,
  said,
  takesSaid,
} from "./text.js";

/** A text kept to a room, squeezed into it where its face lays it wider. */
export interface Roomed {
  readonly roomed: Drawn;
  readonly room: number;
}

/** What the panel lays, back to front: a figure, a picture in its box, or a text kept to a room. */
export type Item = Drawn | Stamp | Roomed;

const roomed = (look: string, box: Box, size: number, text: string): Roomed => ({
  roomed: words(look, box.x + box.width / 2, box.y + box.height / 2, size, text),
  room: box.width,
});

/** The sign of a number not known yet, or hidden by a lesson's step. */
const ASKED = "?";

/** What the panel shows besides the state: the parts hidden, a moment of a motion, a showing. */
export interface Over {
  readonly lang: Language;
  readonly hidden: ReadonlySet<string>;
  readonly moment?: Moment | undefined;
  readonly showing?: Showing | undefined;
}

/** The lines of the scene's own log with those the answer adds under them. */
function allRows(seen: Seen, showing: Showing | undefined): readonly Row[] {
  const { scene, state } = seen;
  const own = rowsOf(seen);
  if (showing?.answer == null) return own;
  const { path } = showing.answer;
  if (scene.mode === "road") {
    const minute = minuteOf(scene, state);
    return [...own, ...minuteRows(scene, minute + 1, minute + path.length, "answer")];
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
  seen: Seen,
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

/** A thin line across a box at a height. */
const hair = (box: Box, y: number): Drawn => rect("rule", box.x, y - 0.5, box.width, 1, 0);

/** The arrow between two signs, from the left to the right, about a middle. */
function arrow(x: number, y: number, width: number): Drawn {
  const [half, head] = [width / 2 - 2, 4];
  return path(
    "sign-arrow",
    `M${x - half} ${y} L${x + half} ${y} M${x + half - head} ${y - head} L${x + half} ${y} L${x + half - head} ${y + head}`,
  );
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

/** The head of a log: the numbers' name, the move's, and over each column whose numbers it holds. */
function headItems(scene: Scene, log: LaidLog, l: Layout, lang: Language): Item[] {
  const s = SIZES[l.device].log;
  const w = said(lang);
  const middle = log.head.y + log.head.height / 2;
  const at = (x: number, width: number): Box => ({ ...log.head, x: x - width / 2, width });
  const items: Item[] = [
    roomed(
      "log-head",
      at(log.index.x, log.index.width - 2),
      s.small,
      scene.mode === "jugs" ? w.number : roadSaid(scene.unit, lang).time,
    ),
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
  for (const column of log.columns) {
    const mover = scene.road.movers.find(({ id }) => id === column.id);
    const side = s.picture;
    const box = { x: column.x - side / 2, y: middle - side / 2, width: side, height: side };
    if (mover !== undefined) items.push(moverAt(box, mover.picture, mover.goes));
    else items.push(gapArrow(column.x - side / 2, column.x + side / 2, middle, 4));
  }
  return items;
}

/** The arrow of the gap, a head at each end; a bare point where the two are at one place. */
function gapArrow(from: number, to: number, y: number, head: number): Drawn {
  if (to - from < 2 * head) return path("gap-line", `M${from} ${y - head} L${from} ${y + head}`);
  return path(
    "gap-line",
    `M${from} ${y} L${to} ${y} M${from + head} ${y - head} L${from} ${y} L${from + head} ${y + head} M${to - head} ${y - head} L${to} ${y} L${to - head} ${y + head}`,
  );
}

/** The jug or `gap` whose number after the last move told the goal asks for. */
const askedColumn = (scene: Scene): string | undefined =>
  scene.mode === "jugs" && scene.goal?.asks === "after" ? scene.goal.of : undefined;

/** A line's numbers, each in its column. */
function numberItems(
  seen: Seen,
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
    if (hides || (row.cells === null && last && column.id === askedColumn(scene))) {
      return [roomed("num asked", at, s.size, ASKED)];
    }
    if (row.cells === null) return [];
    const look = row.made === "answer" ? "num answer" : "num";
    return [roomed(look, at, s.size, String(row.cells[i] as number))];
  });
}

/** A log as it stands: its title, its table, its head and its lines. */
function logItems(seen: Seen, log: LaidLog, l: Layout, over: Over): Item[] {
  const s = SIZES[l.device].log;
  const { scene } = seen;
  const rows = logRows(seen, log, over);
  const { table } = log;
  const same = log.way === null && over.moment === undefined ? repeated(seen) : undefined;
  const made = rows.filter((row) => row.made === "made").at(-1);
  const items: Item[] = log.title.map(({ text, y }) =>
    roomed(
      "way-title",
      { x: log.box.x + 2, y: y - s.title / 2, width: log.box.width - 4, height: s.title },
      s.titleSize,
      text,
    ),
  );
  items.push(rect("log", table.x, table.y, table.width, table.height, 8));
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    const twin = same !== undefined && (row.n === same || row === made) && row.made === "made";
    if (twin) items.push(rect("row-same", box.x + 1, box.y + 1, box.width - 2, box.height - 1, 4));
  });
  log.rows.forEach((box) => {
    items.push(hair(table, box.y));
  });
  items.push(...headItems(scene, log, l, over.lang));
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    const number = { ...box, x: log.index.x - log.index.width / 2 + 1, width: log.index.width - 2 };
    items.push(roomed("log-n", number, s.small, String(row.n)));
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

/** The box of a mover's picture at a minute. */
function moverBox(scene: RoadScene, l: Layout, road: LaidRoad, lane: 0 | 1, minute: number): Box {
  const side = SIZES[l.device].road.picture;
  const middle = middleAt(road, scene.road, lane, minute);
  return { x: middle - side / 2, y: road.lanes[lane].y, width: side, height: side };
}

/** The gap's number: in the middle of the two, kept within the road. */
function gapBox(scene: RoadScene, l: Layout, road: LaidRoad, minute: number): Box {
  const { gapSize } = SIZES[l.device].road;
  const width = (scene.unit === "km" ? 4.2 : 3.6) * gapSize;
  const [a, b] = [middleAt(road, scene.road, 0, minute), middleAt(road, scene.road, 1, minute)];
  const x = Math.min(
    Math.max((a + b) / 2 - width / 2, road.band.x),
    road.band.x + road.band.width - width,
  );
  const height = 1.5 * gapSize;
  return { x, y: road.band.y + (road.band.height - height) / 2, width, height };
}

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
    items.push(roomed("pace", road.lanes[lane].line, s.size, paceSaid(mover, scene.unit, lang)));
  }
  const pill = gapBox(scene, l, road, minute);
  const hides = over.hidden.has(GAP);
  items.push(rect("gap-pill", pill.x, pill.y, pill.width, pill.height, pill.height / 2));
  const number = hides ? ASKED : lengthSaid(gapAt(scene.road, now), scene.unit, lang);
  items.push(roomed(hides ? "gap asked" : "gap", pill, s.gapSize, number));
  if (over.showing?.minute === true) {
    const words = minuteSaid(minuteOn(scene.road, now), scene.unit, lang);
    items.push(roomed("minute-said", road.note, s.size, words));
  }
  if (road.button !== null) {
    const { x, y, width, height } = road.button;
    items.push(rect("button", x, y, width, height, height / 2));
    items.push(roomed("button-face", road.button, s.buttonSize, roadSaid(scene.unit, lang).button));
  }
  const chosen = chosenOf(scene, state);
  for (const { option, box, size } of road.options) {
    items.push(rect("option", box.x, box.y, box.width, box.height, box.height / 2));
    items.push(roomed("option-face", box, size, option.label));
    if (option.number === chosen) items.push(chosenRing(box, box.height / 2));
  }
  return items;
}

/** Everything a view lays under the marks, back to front. */
export function shownItems(seen: Seen, l: Layout, over: Over): Item[] {
  const { scene, state } = seen;
  return [
    ...(scene.mode === "jugs" ? jugItems(scene, state, l, over) : roadItems(scene, state, l, over)),
    ...l.logs.flatMap((log) => logItems(seen, log, l, over)),
  ];
}

/**
 * The parts the answer rings: the jug's number that is the amount, in the line that brings it; the
 * litres asked after the moves told; the line of the meeting; the gap at the minute asked.
 */
export function answered(seen: Seen, l: Layout, showing: Showing): readonly string[] {
  const { scene } = seen;
  const [log] = l.logs;
  if (showing.answer === null || scene.goal === null || log === undefined) return [];
  const { goal } = scene;
  const rows = logRows(seen, log, { showing });
  const slot = goal.asks === "apart" ? rows.findIndex((row) => row.n === goal.at) : rows.length - 1;
  const cells = rows[slot]?.cells;
  if (cells == null) return [];
  if (goal.asks === "meet") return [linePart(slot)];
  if (goal.asks === "apart") return [numberPart(slot, GAP)];
  if (goal.asks === "after") return [numberPart(slot, goal.of)];
  return log.columns
    .filter(({ id }, i) => cells[i] === goal.litres && (goal.in === null || goal.in === id))
    .map(({ id }) => numberPart(slot, id));
}

/** The marks of a showing: the next move's parts and the answer's ringed. */
export const showingMarks = (seen: Seen, l: Layout, showing: Showing | undefined): Mark[] =>
  showing === undefined
    ? []
    : [...showing.next, ...answered(seen, l, showing)].map((id) => ({ id, kind: "answer" }));

type Told = Omit<StagePart, "id">;

/** The parts of a log: the whole, each line and each number, with what they show. */
function logParts(seen: Seen, log: LaidLog, over: Over): Map<string, Told> {
  const { scene } = seen;
  const { lang } = over;
  const w = said(lang);
  const rows = logRows(seen, log, over);
  const unit = scene.mode === "jugs" ? "L" : scene.unit;
  const name = (id: string): string => {
    if (scene.mode === "jugs") {
      const jug = scene.jugs.find((j) => j.id === id);
      return jug === undefined ? id : jugLabel(jug, lang);
    }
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
    const shown = log.columns.map(({ id }, i) =>
      log.way === null && numberHidden(over.hidden, slot, id) ? null : (row?.cells?.[i] ?? null),
    );
    const cells = shown.map((n) => (n === null ? ASKED : cellsSaid([n], unit, lang)));
    const move = scene.mode === "jugs" && row?.move != null ? moveSaid(scene, row.move, lang) : "";
    const numbers = row?.cells == null ? "" : cells.join(", ");
    const label = `${w.line} ${row?.n ?? slot}`;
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

function pictured(seen: Seen, l: Layout, over: Over): Map<string, Told> {
  const { scene, state } = seen;
  const { lang, hidden } = over;
  const w = said(lang);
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
        label: moverName(mover, lang),
        look: lengthSaid(gone(mover, minute), scene.unit, lang),
        box: moverBox(scene, l, road, lane, minute),
      });
    }
    const gap = lengthSaid(gapAt(scene.road, minute), scene.unit, lang);
    parts.set(GAP, { label: w.gap, look: gap, box: gapBox(scene, l, road, minute) });
    const { button } = roadSaid(scene.unit, lang);
    if (road.button !== null) parts.set(MINUTE, { label: button, look: "", box: road.button });
    const held = chosenOf(scene, state);
    for (const { option, box } of road.options) {
      const look = option.number === held ? w.chosen : "";
      parts.set(optionPart(option.number), { label: option.label, look, box });
    }
  }
  return parts;
}

/**
 * Every part the panel reports at a view, in the order of the kind's parts, those the step hides
 * left out, with what it shows, the part chosen and what a showing rings said too.
 */
export function partsOf(seen: Seen, l: Layout, over: Over, chosen?: string): StagePart[] {
  const w = said(over.lang);
  const laid = pictured(seen, l, over);
  for (const log of l.logs) for (const [id, part] of logParts(seen, log, over)) laid.set(id, part);
  const next = new Set(over.showing?.next ?? []);
  const answer = new Set(over.showing === undefined ? [] : answered(seen, l, over.showing));
  return partsOfKind(seen.scene, [...over.hidden]).flatMap(({ id }) => {
    const part = laid.get(id);
    if (part === undefined) return [];
    const look = [
      part.look,
      id === chosen ? w.chosen : "",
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
 * plays any move of water, the sink where it empties; a way not laid yet; the button of a minute, or
 * each number of a riddle's row.
 */
export function targetsOf(scene: Scene, state: State, l: Layout): Aimed[] {
  if (scene.mode === "road") {
    const button = l.road?.button ?? null;
    return [
      ...(button === null ? [] : [{ id: MINUTE, box: button }]),
      ...(l.road?.options ?? []).map(({ option, box }) => ({ id: optionPart(option.number), box })),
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
