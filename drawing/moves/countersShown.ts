// What a state of beads of three colours lays on the panel, worked out with no DOM over its layout:
// each colour's beads in its tray with their number, the gaps between the colours and what is left
// over of each, and the lines of the log, the two beads that went with those that came and how many
// of each are left; every part with its label and what it shows; and what a tap acts on and does. A
// change is two taps, a colour and then the other; a tap on a rest's box writes the next number in
// it. At a moment of a motion the two are on their way to the third colour's tray.
import type { Color } from "../../kinds/line/things.js";
import { gapOf, gaps, restOf, stepOf, type Two } from "../../kinds/moves/counters.js";
import { writtenOf } from "../../kinds/moves/countersKind.js";
import { laidOf, type State } from "../../kinds/moves/kind.js";
import {
  colorPart,
  gapPart,
  LOG,
  linePart,
  numberHidden,
  numberPart,
  PAIR,
  restPart,
  wayPart,
} from "../../kinds/moves/parts.js";
import type { CountersScene } from "../../kinds/moves/scene.js";
import { between, inMiddle, type Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { rect } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { type Aimed, cursorSaid } from "../panel.js";
import {
  type BeadRow,
  beadRows,
  changesMade,
  type Stand,
  standsNow,
  stoodAt,
  thirdOf,
  twoOf,
} from "./beads.js";
import type { LaidCounters } from "./countersLayout.js";
import { beadSaid, changeSaidOf, countersSaid } from "./countersText.js";
import {
  ASKED,
  arrow,
  hair,
  type Item,
  indexBox,
  type Over,
  roomed,
  type Told,
  tableItems,
  titleItems,
} from "./items.js";
import { type Layout, SIZES } from "./layout.js";
import { cellBox, type LaidColumn, type LaidLog } from "./logLayout.js";
import { type Motion, motionOf } from "./moment.js";
import { type Act, answerState, type Of, type OwnPanel } from "./ownPanel.js";
import type { Seen } from "./rows.js";
import { repeatedSaid, said } from "./text.js";

type View = Of<CountersScene>;

/** How long one change of beads takes. */
export const CHANGE_MS = 600;

const CORNER = 8;

const colorsOf = ({ counters }: CountersScene): readonly Color[] =>
  counters.colors.map(({ color }) => color);

/** A bead within its room. */
const beadAt = (room: Box, color: Color): Stamp => ({
  look: "thing",
  box: inMiddle(room, room.width - 2),
  figures: thingFigures({ bead: color }),
});

/** The beads as they stand, or on their way from one line to the next, each tray's number over it. */
function trayItems(seen: View, l: LaidCounters, size: number, over: Over): Item[] {
  const { scene } = seen;
  const colors = colorsOf(scene);
  const stands = standsNow(scene, seen);
  const last = stands.length - 1;
  const at = Math.min(last, over.moment?.at[0] ?? last);
  const step = Math.floor(at);
  const now = stands[step] as Stand;
  const going = at > step ? (stands[step + 1]?.two ?? null) : null;
  const items: Item[] = l.trays.flatMap(({ box, number, beads }, i) => {
    const count = now.counts[i] as number;
    const still = going?.includes(i) === true ? count - 1 : count;
    return [
      rect("log", box.x, box.y, box.width, box.height, CORNER),
      roomed("num", number, size, String(count)),
      ...beads.slice(0, still).map((room) => beadAt(room, colors[i] as Color)),
    ];
  });
  if (going === null) return items;
  const share = at - step;
  const third = thirdOf(going);
  const into = now.counts[third] as number;
  const moving = going.map((color, i): Stamp => {
    const from = l.trays[color]?.beads[(now.counts[color] as number) - 1] as Box;
    const to = l.trays[third]?.beads[into + Math.min(i, scene.counters.gives - 1)] as Box;
    return beadAt(between(from, to, share), colors[share < 0.5 ? color : third] as Color);
  });
  return [...items, ...moving];
}

/** Two small beads joined by a line, about a middle: the gap between their colours. */
function pairItems(x: number, y: number, side: number, two: readonly Color[]): Item[] {
  const box = (at: number): Box => ({ x: at, y: y - side / 2, width: side, height: side });
  const [a, b] = two as [Color, Color];
  const line = hair({ x: x - side / 2 - 2, y: 0, width: side + 4, height: 0 }, y);
  return [line, beadAt(box(x - 1.5 * side), a), beadAt(box(x + 0.5 * side), b)];
}

/** What a rest's box shows: the number written, or, where none is written by taps, what is left. */
function restShown(scene: CountersScene, state: State, gap: number): number | null {
  if (scene.moves.includes("rest")) return writtenOf(scene, state)[gap - 1] ?? null;
  const counts = standsNow(scene, { state }).at(-1)?.counts as readonly number[];
  return restOf(counts, twoOf(gap), scene.counters.gives);
}

/** The beads the picture stands at, those of a way laid or of the state. */
const countsNow = (seen: View): readonly number[] =>
  (standsNow(seen.scene, seen).at(-1) as Stand).counts;

/** The gaps under the trays, and under them what is left over of each. */
function gapItems(seen: View, l: LaidCounters, device: Layout["device"], over: Over): Item[] {
  const { scene, state } = seen;
  const s = SIZES[device].counters;
  const w = countersSaid(over.lang);
  const colors = colorsOf(scene);
  const counts = countsNow(seen);
  const items: Item[] = [];
  if (l.gapsSaid !== null) items.push(roomed("caption", l.gapsSaid, s.wordsSize, w.gaps));
  l.gaps.forEach((box, i) => {
    const two = gaps[i] as Two;
    const pair = 3 * s.mini + 4;
    const wide = pair + 1.8 * s.size;
    const x = box.x + (box.width - wide) / 2;
    const middle = box.y + box.height / 2;
    const hides = over.hidden.has(gapPart(i + 1));
    const room = { ...box, x: x + pair, width: wide - pair };
    items.push(
      ...pairItems(
        x + pair / 2 - 2,
        middle,
        s.mini,
        two.map((c) => colors[c] as Color),
      ),
      roomed(hides ? "num asked" : "num", room, s.size, hides ? ASKED : String(gapOf(counts, two))),
    );
  });
  if (l.restsSaid !== null) {
    const by = stepOf(scene.counters.gives);
    items.push(roomed("caption", l.restsSaid, s.wordsSize, w.rests(by)));
  }
  const answer = scene.moves.includes("rest") ? answerState(over) : undefined;
  l.rests.forEach((box, i) => {
    const hides = over.hidden.has(restPart(i + 1));
    const n = restShown(scene, answer ?? state, i + 1);
    const look = hides || n === null ? "num asked" : answer === undefined ? "num" : "num answer";
    items.push(
      rect("option", box.x, box.y, box.width, box.height, CORNER),
      roomed(look, box, s.size, hides || n === null ? ASKED : String(n)),
    );
  });
  return items;
}

/** The beads that went and those that came, in their column: the latter only where it has room. */
function changedItems(
  scene: CountersScene,
  row: BeadRow,
  column: LaidColumn,
  box: Box,
  s: (typeof SIZES)["phone"]["log"],
): Item[] {
  if (row.two === null) return [];
  const colors = colorsOf(scene);
  const side = Math.min(s.row - 8, column.width / 2 - 1);
  const y = box.y + box.height / 2;
  const line = (all: readonly number[], x: number): Item[] =>
    all.map((color, i) =>
      beadAt(
        { x: x + i * side, y: y - side / 2, width: side, height: side },
        colors[color] as Color,
      ),
    );
  const come = Array.from({ length: scene.counters.gives }, () => thirdOf(row.two as Two));
  const wide = (2 + come.length) * side + s.arrow + 8;
  if (wide > column.width) return line(row.two, column.x - side);
  const x = column.x - wide / 2;
  const ahead = x + 2 * side + 4;
  return [
    ...line(row.two, x),
    arrow(ahead + s.arrow / 2, y, s.arrow),
    ...line(come, ahead + s.arrow + 4),
  ];
}

/** The place of a column's colour; none for the two changed. */
const placeIn = (scene: CountersScene, column: string): number =>
  (colorsOf(scene) as readonly string[]).indexOf(column);

/** A log as it stands: its title, its table, its head and its lines. */
function logItems(seen: View, log: LaidLog, l: Layout, over: Over): Item[] {
  const { scene } = seen;
  const s = SIZES[l.device].log;
  const rows = beadRows(scene, seen, log, over);
  const same = log.way === null && over.moment === undefined ? stoodAt(scene, seen) : undefined;
  const last = rows.filter(({ answer }) => !answer).at(-1);
  const tints = rows.map((row) => {
    if (row.answer) return "row-answer";
    return same !== undefined && (row.n === same || row === last) ? "row-same" : null;
  });
  const pair = log.columns[0] as LaidColumn;
  const head = { ...cellBox(log.head, pair), x: pair.x - pair.width / 2 + 1 };
  const colors = log.columns.slice(1);
  const items: Item[] = [
    ...titleItems(log, s),
    ...tableItems(log, tints),
    roomed("log-head", indexBox(log, log.head), s.small, said(over.lang).number),
    roomed("log-head", { ...head, width: pair.width - 2 }, s.small, countersSaid(over.lang).pair),
    ...colors.map((column, i) => {
      const side = Math.min(s.sign, column.width);
      return beadAt(inMiddle(cellBox(log.head, column), side), colorsOf(scene)[i] as Color);
    }),
  ];
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    items.push(roomed("log-n", indexBox(log, box), s.small, String(row.n)));
    for (const column of log.columns) {
      const at = cellBox(box, column);
      if (log.way === null && numberHidden(over.hidden, slot, column.id)) {
        items.push(roomed("num asked", at, s.size, ASKED));
      } else if (column.id === PAIR) items.push(...changedItems(scene, row, column, box, s));
      else {
        const n = row.counts[placeIn(scene, column.id)] as number;
        items.push(roomed(row.answer ? "num answer" : "num", at, s.size, String(n)));
      }
    }
  });
  return items;
}

/** What a column of a line says to a screen reader. */
function cellSaid(scene: CountersScene, row: BeadRow, column: string, over: Over): string {
  if (column !== PAIR) return String(row.counts[placeIn(scene, column)]);
  if (row.two === null) return "";
  const colors = colorsOf(scene);
  const third = colors[thirdOf(row.two)] as Color;
  const two = row.two.map((place) => colors[place] as Color);
  return changeSaidOf(two, Array(scene.counters.gives).fill(third), over.lang);
}

/** The parts of a log: the whole, each line and each of its columns, with what they show. */
function logParts(seen: View, log: LaidLog, over: Over): Map<string, Told> {
  const { scene } = seen;
  const w = said(over.lang);
  const rows = beadRows(scene, seen, log, over);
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
      return hides ? ASKED : cellSaid(scene, row, id, over);
    });
    const [change = "", ...numbers] = cells;
    const look = [change, numbers.filter((n) => n !== "").join(", ")].filter((n) => n !== "");
    parts.set(linePart(slot, log.way), { label, look: look.join("; "), box });
    if (log.way !== null) return;
    log.columns.forEach((column, i) => {
      const cell = cells[i] as string;
      const color = colorsOf(scene)[i - 1];
      const name = color === undefined ? countersSaid(over.lang).pair : beadSaid(color, over.lang);
      parts.set(numberPart(slot, column.id), {
        label: `${label}, ${name}`,
        look: cell === ASKED ? "" : cell,
        box: cellBox(box, column),
      });
    });
  });
  return parts;
}

const laidOn = (l: Layout): LaidCounters | null => (l.own?.mode === "counters" ? l.own : null);

function partsOn(seen: View, l: Layout, over: Over): ReadonlyMap<string, Told> {
  const { scene, state } = seen;
  const laid = laidOn(l);
  const parts = new Map<string, Told>();
  if (laid === null) return parts;
  const w = countersSaid(over.lang);
  const colors = colorsOf(scene);
  const counts = countsNow(seen);
  colors.forEach((color, i) => {
    const look = String(counts[i]);
    parts.set(colorPart(color), {
      label: beadSaid(color, over.lang),
      look,
      box: laid.trays[i]?.box as Box,
    });
  });
  const named = (two: Two): string =>
    two.map((i) => beadSaid(colors[i] as Color, over.lang)).join(" – ");
  laid.gaps.forEach((box, i) => {
    const two = gaps[i] as Two;
    const look = String(gapOf(counts, two));
    parts.set(gapPart(i + 1), { label: `${w.gap} ${named(two)}`, look, box });
  });
  laid.rests.forEach((box, i) => {
    const n = restShown(scene, state, i + 1);
    const label = `${w.rests(stepOf(scene.counters.gives))}, ${named(gaps[i] as Two)}`;
    parts.set(restPart(i + 1), { label, look: n === null ? "" : String(n), box });
  });
  for (const log of l.logs) for (const [id, part] of logParts(seen, log, over)) parts.set(id, part);
  return parts;
}

/** The colour of a part of the scene's, by its tray. */
const colorAt = (scene: CountersScene, part: string | undefined): Color | undefined =>
  colorsOf(scene).find((color) => colorPart(color) === part);

/** What a tap on a rest's box writes: nought first, then one more, and after the last nought. */
function restOn({ scene, state }: View, part: string): Act | undefined {
  const gap = gaps.findIndex((_, i) => restPart(i + 1) === part) + 1;
  if (gap === 0) return undefined;
  const now = writtenOf(scene, state)[gap - 1];
  const is = now == null ? 0 : (now + 1) % stepOf(scene.counters.gives);
  return { move: { rest: { gap, is } } };
}

export const countersPanel: OwnPanel<CountersScene> = {
  items(seen, l, over) {
    const laid = laidOn(l);
    if (laid === null) return [];
    return [
      ...trayItems(seen, laid, SIZES[l.device].counters.numberSize, over),
      ...gapItems(seen, laid, l.device, over),
      ...l.logs.flatMap((log) => logItems(seen, log, l, over)),
    ];
  },

  parts: partsOn,

  targets({ scene, state }, l) {
    const laid = laidOn(l);
    if (laid === null) return [];
    const taken = laidOf(scene, state);
    const aimed = (id: string, box: Box): Aimed => ({ id, box });
    return [
      ...(scene.moves.includes("change")
        ? laid.trays.map(({ box }, i) => aimed(colorPart(colorsOf(scene)[i] as Color), box))
        : []),
      ...(scene.moves.includes("rest")
        ? laid.rests.map((box, i) => aimed(restPart(i + 1), box))
        : []),
      ...l.logs.flatMap(({ way, box }) =>
        way === null || taken.includes(way) ? [] : [aimed(wayPart(way), box)],
      ),
    ];
  },

  act(seen, part, chosen, lang) {
    const { scene } = seen;
    const way = scene.ways?.find(({ id }) => wayPart(id) === part);
    if (way !== undefined) return { move: { lay: way.id } };
    const rest = restOn(seen, part);
    if (rest !== undefined) return rest;
    const w = countersSaid(lang);
    const [color, first] = [colorAt(scene, part), colorAt(scene, chosen)];
    if (color === undefined || color === first) return { choose: undefined, says: "" };
    if (countsNow(seen)[placeIn(scene, color)] === 0) return { choose: chosen, says: w.none };
    return first === undefined
      ? { choose: part, says: w.second }
      : { move: { change: [first, color] } };
  },

  moved(_seen, move) {
    if ("lay" in move) return [wayPart(move.lay)];
    if ("rest" in move) return [restPart(move.rest.gap)];
    return "change" in move ? move.change.map(colorPart) : [];
  },

  answered({ scene, ...seen }, l, over) {
    const { goal } = scene;
    if (goal === null || over.showing?.answer == null) return [];
    if (goal.asks === "which") {
      return [...goal.can.keys()].map((place) => colorPart(colorsOf(scene)[place] as Color));
    }
    if (goal.asks === "rests") return gaps.map((_, i) => restPart(i + 1));
    const [log] = l.logs;
    return log === undefined ? [] : [linePart(beadRows(scene, seen, log, over).length - 1)];
  },

  motion(scene, before, after): Motion | undefined {
    const lines = (from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => [from + i]);
    if (scene.ways !== null) {
      const was = laidOf(scene, before.state);
      const way = laidOf(scene, after.state).find((id) => !was.includes(id));
      const told = scene.ways.find(({ id }) => id === way);
      return told && motionOf(lines(0, told.moves.length), told.id, CHANGE_MS);
    }
    const [was, now] = [changesMade(before).length, changesMade(after).length];
    return now <= was ? undefined : motionOf(lines(was, now), null, CHANGE_MS);
  },

  label(scene, lang) {
    const w = countersSaid(lang);
    return scene.ways === null ? w.panel : w.ways;
  },

  words(scene, lang) {
    const w = countersSaid(lang);
    return scene.moves.includes("change") ? [w.second, w.none, repeatedSaid(88, true, lang)] : [];
  },

  // A tap takes two colours that are there, and writes a rest that is not there yet.
  refused: () => "",

  told({ scene, ...seen }, l, move, parts, lang) {
    const partSaid = (id: string) => cursorSaid(parts.find((part) => part.id === id));
    if ("rest" in move) return { words: partSaid(restPart(move.rest.gap)), seen: false };
    if ("lay" in move) return { words: partSaid(wayPart(move.lay)), seen: false };
    const [log] = l.logs;
    if (log === undefined) return { words: "", seen: false };
    const rows = beadRows(scene, seen as Seen, log);
    const line = stoodAt(scene, seen as Seen);
    if (line === undefined) return { words: partSaid(linePart(rows.length - 1)), seen: false };
    return { words: repeatedSaid(line, line < (rows[0]?.n ?? 0), lang), seen: true };
  },

  buttons: () => [],

  plays: ({ moves }) => moves.length > 0,
};
