// What a state of games lays on the panel, worked out with no DOM over its layout: the line of the
// turn; the things of the heap that are left, and in place of each taken a point in the colour of
// who took it, or the strip with its counter and a point where each move brought it; the buttons;
// the table with the numbers marked bad; the log of the takes; every part with its label and what it
// shows; and what a tap acts on. At a moment of a motion the last take begun is on its way, and
// those after it are not made yet.
import type { Ply, Position, Turn } from "../../kinds/games/game.js";
import { badOf, positionOf } from "../../kinds/games/kind.js";
import {
  ANSWER,
  COUNTER,
  cellPart,
  type Entry,
  entryPart,
  HEAP,
  LEFT,
  LOG,
  markPart,
  numberPart,
  parts as partsOfKind,
  roundPart,
  TABLE,
  TURN,
  takePart,
  thingPart,
} from "../../kinds/games/parts.js";
import { across, marked } from "../../kinds/games/scene.js";
import { inMiddle, type Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { circle, type Drawn, rect, star, words } from "../line/shapes.js";
import { thingName } from "../line/text.js";
import { thingFigures } from "../line/thing.js";
import type { Aimed, StagePart } from "../panel.js";
import type { Mark } from "../solver.js";
import { type LaidLog, type LaidStrip, type Layout, SIZES } from "./layout.js";
import type { Moment } from "./motion.js";
import { inSight, made, type Round, roundsOf, type Seen } from "./rounds.js";
import type { Showing } from "./showings.js";
import {
  answerSaid,
  entrySaid,
  type Language,
  leftSaid,
  rowsSaid,
  said,
  takeSaid,
  turnSaid,
} from "./text.js";

/** A text kept to a room, squeezed into it where its face lays it wider. */
export interface Roomed {
  readonly roomed: Drawn;
  readonly room: number;
}

/** What the panel lays, back to front: a figure, a thing in its box, or a text kept to a room. */
export type Item = Drawn | Stamp | Roomed;

/** What the panel shows besides the state: the parts hidden, a moment of a motion, a showing. */
export interface Over {
  readonly lang: Language;
  readonly hidden: ReadonlySet<string>;
  readonly moment?: Moment | undefined;
  readonly showing?: Showing | undefined;
}

const roomed = (look: string, box: Box, size: number, text: string): Roomed => ({
  roomed: words(look, box.x + box.width / 2, box.y + box.height / 2, size, text),
  room: box.width,
});

const middle = (box: Box): number => box.x + box.width / 2;

/** The takes begun by a moment, and how far the last of them is, 1 where the panel is still. */
function begun(seen: Seen, moment: Moment | undefined): { plies: readonly Ply[]; part: number } {
  const plies = made(seen);
  return moment === undefined
    ? { plies, part: 1 }
    : { plies: plies.slice(0, plies.length - moment.back), part: moment.part };
}

/** The position after the takes begun: the state's own, but while later ones are still to come. */
function standing(seen: Seen, plies: readonly Ply[], moment: Moment | undefined): Position {
  const last = plies.at(-1);
  if (moment === undefined || moment.back === 0 || last === undefined) {
    return positionOf(seen.scene, seen.state);
  }
  return { left: last.left, turn: last.who === "child" ? "other" : "child" };
}

/** The line of the turn, and at its end how many are left while any are. */
function turnItems(seen: Seen, l: Layout, over: Over): Item[] {
  if (l.turn === null) return [];
  const { scene } = seen;
  const { lang, moment, hidden } = over;
  const { size } = SIZES[l.device].turn;
  const { plies } = begun(seen, moment);
  const now = standing(seen, plies, moment);
  const text = turnSaid(scene.rule, now, plies.at(-1), scene.board.of, lang);
  // The end is said on the whole line: nothing is left to count.
  const end = now.left === 0 && l.left !== null;
  const line = end ? { ...l.turn, width: l.turn.width + (l.left?.width ?? 0) } : l.turn;
  const items: Item[] = [roomed(now.left === 0 ? "turn end" : "turn", line, size, text)];
  if (l.left !== null && !end && !hidden.has(LEFT)) {
    items.push(roomed("left", l.left, size, leftSaid(now.left, lang)));
  }
  return items;
}

/** Who took each thing gone, by its place from 1; those gone before the trail began are not here. */
function takers(plies: readonly Ply[]): ReadonlyMap<number, Turn> {
  return new Map(
    plies.flatMap(({ who, take, left }) =>
      Array.from({ length: take }, (_, i) => [left + 1 + i, who] as const),
    ),
  );
}

/** The heap: the things left, those on their way growing small, and a point for each one gone. */
function heapItems(seen: Seen, l: Layout, over: Over): Item[] {
  const { side } = SIZES[l.device].heap;
  const { plies, part } = begun(seen, over.moment);
  const { left } = standing(seen, plies, over.moment);
  const gone = takers(plies);
  const last = plies.at(-1);
  const figures = thingFigures(seen.scene.thing);
  return l.heap.flatMap((box, i): Item[] => {
    const n = i + 1;
    if (n <= left) return [{ look: "thing", box: inMiddle(box, side), figures }];
    const point = circle(
      `gone ${gone.get(n) ?? "before"}`,
      middle(box),
      box.y + box.height / 2,
      side / 8,
    );
    const going = part < 1 && last !== undefined && n <= last.left + last.take;
    return going
      ? [point, { look: "thing", box: inMiddle(box, side * (1 - part)), figures }]
      : [point];
  });
}

/** The middle of the strip's cell where so many are left. */
const cellAt = (strip: LaidStrip, left: number): Box =>
  strip.cells[strip.cells.length - 1 - left] as Box;

/** The strip: its cells, the last with a star over it, the points of the counter's way, the counter. */
function stripItems(seen: Seen, l: Layout, over: Over): Item[] {
  const { strip } = l;
  if (strip === null) return [];
  const { size } = SIZES[l.device].strip;
  const { plies, part } = begun(seen, over.moment);
  const { left } = standing(seen, plies, over.moment);
  const bad = new Set(badOf(seen.scene, seen.state));
  const items: Item[] = strip.cells.flatMap((box, i): Item[] => {
    const look = i === strip.cells.length - 1 ? " end" : bad.has(i + 1) ? " bad" : "";
    return [
      rect(`cell${look}`, box.x, box.y, box.width, box.height, 0),
      roomed(`cell-face${look}`, box, size, String(i + 1)),
    ];
  });
  const end = strip.cells.at(-1) as Box;
  items.push(star("star", middle(end), strip.counter, strip.side * 0.36, strip.side * 0.16));
  const last = plies.at(-1);
  const from = plies[0] === undefined ? left : plies[0].left + plies[0].take;
  items.push(circle("gone before", middle(cellAt(strip, from)), strip.dots, 3));
  for (const ply of plies) {
    items.push(circle(`gone ${ply.who}`, middle(cellAt(strip, ply.left)), strip.dots, 3));
  }
  const to = middle(cellAt(strip, left));
  const start = last === undefined ? to : middle(cellAt(strip, last.left + last.take));
  items.push({
    look: "thing",
    box: counterBox(strip, part < 1 ? start + (to - start) * part : to),
    figures: thingFigures(seen.scene.thing),
  });
  return items;
}

const counterBox = ({ side, counter }: LaidStrip, x: number): Box => ({
  x: x - side / 2,
  y: counter - side / 2,
  width: side,
  height: side,
});

/** Whether the rules take a take at a position. */
const open = ({ left, turn }: Position, take: number): boolean => turn === "child" && take <= left;

/** The buttons at the state itself, whatever is still on its way: each take's, or the opponent's. */
function buttonItems(seen: Seen, l: Layout, lang: Language): Item[] {
  const { scene, state } = seen;
  const { height, size } = SIZES[l.device].button;
  const position = positionOf(scene, state);
  const on = scene.board.of;
  const laid = (box: Box, off: string, text: string): Item[] => [
    rect(`button${off}`, box.x, box.y, box.width, box.height, height / 2),
    roomed(`button-face${off}`, { ...box, x: box.x + 6, width: box.width - 12 }, size, text),
  ];
  if (position.left > 0 && position.turn === "other") {
    return l.answer === null ? [] : laid(l.answer, "", answerSaid(on, lang));
  }
  return l.buttons.flatMap(({ take, box }) =>
    laid(box, open(position, take) ? "" : " off", takeSaid(take, on, lang)),
  );
}

/** What a number of the table is: the game's end at 0, marked bad, or neither. */
function tableItems(seen: Seen, l: Layout): Item[] {
  const { size } = SIZES[l.device].table;
  const bad = new Set(badOf(seen.scene, seen.state));
  return l.table.flatMap((box, n): Item[] => {
    const look = n === 0 ? " end" : bad.has(n) ? " bad" : "";
    return [
      rect(`number${look}`, box.x, box.y, box.width, box.height, 6),
      roomed(`number-face${look}`, box, size, String(n)),
    ];
  });
}

/** The rounds in sight at a moment, with the answer's takes after those made. */
function roundsShown(seen: Seen, log: LaidLog, over: Over): readonly Round[] {
  const { plies } = begun(seen, over.moment);
  return inSight(roundsOf(plies, over.showing?.line), log.rounds.length);
}

/** The two lines of the log of one of the two: what was taken, and what it left. */
const lineOf = (who: Turn, entry: Entry): number =>
  (who === "child" ? 0 : 2) + (entry === "took" ? 0 : 1);

const entryBox = (log: LaidLog, slot: number, who: Turn, entry: Entry): Box => ({
  ...(log.rows[lineOf(who, entry)] as Box),
  x: log.rounds[slot] as number,
  width: log.width,
});

/** Each number of a round, by whose it is and what it says. */
const entriesOf = (seen: Seen, round: Round) =>
  (["child", "other"] as const).flatMap((who) => {
    const found = round[who];
    if (found === undefined) return [];
    const { take, left } = found.ply;
    const { shown } = found;
    return [
      { who, entry: "took" as const, n: take, shown },
      { who, entry: "left" as const, n: across(seen.scene.board, left), shown },
    ];
  });

/** The log: a table of four named lines, a column for each round, the answer's numbers in green. */
function logItems(seen: Seen, l: Layout, over: Over): Item[] {
  const { log } = l;
  if (log === null) return [];
  const { size, small } = SIZES[l.device].log;
  const { box } = log;
  const names = rowsSaid(seen.scene.board.of, over.lang);
  const items: Item[] = [rect("log", box.x, box.y, box.width, box.height, 8)];
  log.rows.forEach((row, i) => {
    if (i > 0) items.push(rect("rule", row.x, row.y - 0.5, row.width, 1, 0));
    const look = ["log-name child", "log-name", "log-name other", "log-name"][i] as string;
    items.push(
      roomed(look, { ...row, x: row.x + 4, width: log.names - 8 }, small, names[i] as string),
    );
  });
  for (const x of log.rounds) items.push(rect("rule", x - 0.5, box.y, 1, box.height, 0));
  roundsShown(seen, log, over).forEach((round, slot) => {
    for (const { who, entry, n, shown } of entriesOf(seen, round)) {
      const look = `num${entry === "took" ? ` ${who}` : ""}${shown ? " answer" : ""}`;
      items.push(roomed(look, entryBox(log, slot, who, entry), size, String(n)));
    }
  });
  return items;
}

/** Everything a view lays under the marks, back to front. */
export function shownItems(seen: Seen, l: Layout, over: Over): Item[] {
  return [
    ...turnItems(seen, l, over),
    ...heapItems(seen, l, over),
    ...stripItems(seen, l, over),
    ...buttonItems(seen, l, over.lang),
    ...tableItems(seen, l),
    ...logItems(seen, l, over),
  ];
}

/**
 * The parts that say a ring's part where the panel lays no button for it, as on a task whose touches
 * the host takes: the things a take would take, or the cell it would bring the counter to.
 */
function ringed(seen: Seen, l: Layout, id: string): readonly string[] {
  const { scene, state } = seen;
  const take = scene.rule.take.find((n) => takePart(n) === id);
  if (take === undefined || l.buttons.length > 0) return [id];
  const { left } = positionOf(scene, state);
  if (take > left) return [];
  if (scene.board.of === "strip") return [cellPart(across(scene.board, left - take))];
  return Array.from({ length: take }, (_, i) => thingPart(left - i));
}

/** The marks of a showing: the next move, the answer and the number shown ringed, and where it leads. */
export function showingMarks(seen: Seen, l: Layout, showing: Showing | undefined): Mark[] {
  if (showing === undefined) return [];
  const { next, answer, number } = showing;
  const rings = new Set([...next, ...answer].flatMap((id) => ringed(seen, l, id)));
  if (number !== null) rings.add(number.id);
  return [
    ...(number?.leads ?? []).map((id) => ({ id, kind: "leads" })),
    ...[...rings].map((id) => ({ id, kind: "answer" })),
  ];
}

type Told = Omit<StagePart, "id">;

/** The heap, how many are left, and each thing, there or taken; or the cells and the counter. */
function boardParts(seen: Seen, l: Layout, lang: Language): [string, Told][] {
  const { scene, state } = seen;
  const { board } = scene;
  const w = said(lang);
  const { left } = positionOf(scene, state);
  const name = thingName(scene.thing, lang);
  if (l.strip !== null) {
    const bad = new Set(badOf(scene, state));
    const cells = l.strip.cells.map((box, i): [string, Told] => {
      const n = i + 1;
      const last = n === l.strip?.cells.length;
      const look = last ? w.lastCell : bad.has(n) ? w.badCell : "";
      return [cellPart(n), { label: `${w.cell} ${n}`, look, box }];
    });
    const at = `${w.cell} ${across(board, left)}`;
    const box = counterBox(l.strip, middle(cellAt(l.strip, left)));
    return [...cells, [COUNTER, { label: name, look: at, box }]];
  }
  const [first, last] = [l.heap[0] as Box, l.heap.at(-1) as Box];
  const wide = l.heap[Math.min(l.heap.length, SIZES[l.device].heap.row) - 1] as Box;
  const box = {
    ...first,
    width: wide.x + wide.width - first.x,
    height: last.y + last.height - first.y,
  };
  const things = l.heap.map((at, i): [string, Told] => {
    const look = i < left ? "" : w.taken;
    return [thingPart(i + 1), { label: `${name} ${i + 1}`, look, box: at }];
  });
  const look = leftSaid(left, lang);
  return [
    ...(l.left === null ? [] : [[LEFT, { label: look, look: "", box: l.left }] as [string, Told]]),
    [HEAP, { label: w.heap, look, box }],
    ...things,
  ];
}

function logParts(seen: Seen, log: LaidLog, over: Over): [string, Told][] {
  const { lang } = over;
  const w = said(lang);
  const on = seen.scene.board.of;
  const shown = roundsShown(seen, log, over);
  const parts: [string, Told][] = [
    [LOG, { label: w.log, look: shown.length === 0 ? "" : String(shown.length), box: log.box }],
  ];
  log.rounds.forEach((x, slot) => {
    const round = slot + 1;
    const entries = entriesOf(seen, shown[slot] ?? {});
    const box = { ...log.box, x, width: log.width };
    const look = entries.map(({ n }) => n).join(", ");
    parts.push([roundPart(round), { label: `${w.round} ${round}`, look, box }]);
    for (const who of ["child", "other"] as const) {
      for (const entry of ["took", "left"] as const) {
        const found = entries.find((e) => e.who === who && e.entry === entry);
        parts.push([
          entryPart(round, who, entry),
          {
            label: entrySaid(round, who, entry, on, lang),
            look: found === undefined ? "" : String(found.n),
            box: entryBox(log, slot, who, entry),
          },
        ]);
      }
    }
  });
  return parts;
}

/** The turn, the buttons and the table with what they show. */
function otherParts(seen: Seen, l: Layout, lang: Language): [string, Told][] {
  const { scene, state } = seen;
  const w = said(lang);
  const on = scene.board.of;
  const position = positionOf(scene, state);
  const parts: [string, Told][] = [];
  if (l.turn !== null) {
    const look = turnSaid(scene.rule, position, made(seen).at(-1), on, lang);
    parts.push([TURN, { label: look, look: "", box: l.turn }]);
  }
  for (const { take, box } of l.buttons) {
    const look = open(position, take) ? "" : w.off;
    parts.push([takePart(take), { label: takeSaid(take, on, lang), look, box }]);
  }
  if (l.answer !== null) {
    parts.push([ANSWER, { label: answerSaid(on, lang), look: "", box: l.answer }]);
  }
  const [first, last] = [l.table[0], l.table.at(-1)];
  if (first !== undefined && last !== undefined) {
    const right = Math.max(...l.table.map(({ x, width }) => x + width));
    const box = {
      ...first,
      width: right - first.x,
      height: last.y + last.height - first.y,
    };
    const bad = badOf(scene, state);
    const look = bad.length === 0 ? "" : `${w.bad}: ${bad.join(", ")}`;
    parts.push([TABLE, { label: w.table, look, box }]);
    l.table.forEach((at, n) => {
      const is = n === 0 ? w.end : bad.includes(n) ? w.bad : "";
      parts.push([numberPart(n), { label: String(n), look: is, box: at }]);
    });
  }
  return parts;
}

/**
 * Every part the panel reports at a view, in the order of the kind's parts, those the step hides
 * and those a hosted task lays no room for left out, with what it shows and what a showing rings
 * said too.
 */
export function partsOf(seen: Seen, l: Layout, over: Over): StagePart[] {
  const { lang, showing } = over;
  const w = said(lang);
  const laid = new Map<string, Told>([
    ...otherParts(seen, l, lang),
    ...boardParts(seen, l, lang),
    ...(l.log === null ? [] : logParts(seen, l.log, over)),
  ]);
  const rings = (ids: readonly string[] = []) => new Set(ids.flatMap((id) => ringed(seen, l, id)));
  const next = rings(showing?.next);
  const answer = rings(showing?.answer);
  const leads = new Set(showing?.number?.leads ?? []);
  return partsOfKind(seen.scene, [...over.hidden], seen.state).flatMap(({ id }) => {
    const part = laid.get(id);
    if (part === undefined) return [];
    const look = [
      part.look,
      next.has(id) ? w.next : "",
      answer.has(id) ? w.answer : "",
      leads.has(id) ? w.leads : "",
    ].filter((text) => text !== "");
    return [{ id, ...part, look: look.join(", ") }];
  });
}

/**
 * What a tap acts on, from the top: on a strip the cells that take a mark; the button of each take
 * the rules let the learner make, or the opponent's; and the numbers of the table that take one.
 */
export function targetsOf({ scene, state }: Seen, l: Layout): Aimed[] {
  const position = positionOf(scene, state);
  const others = position.turn === "other" && position.left > 0;
  const buttons =
    others && l.answer !== null
      ? [{ id: ANSWER, box: l.answer }]
      : l.buttons
          .filter(({ take }) => open(position, take))
          .map(({ take, box }) => ({ id: takePart(take), box }));
  const boxes = l.strip === null ? l.table : [null, ...l.strip.cells];
  const marks = (scene.plays.has("mark") ? marked(scene.board) : []).flatMap((n): Aimed[] => {
    const box = boxes[n];
    return box == null ? [] : [{ id: markPart(scene, n), box }];
  });
  return l.strip === null ? [...buttons, ...marks] : [...marks, ...buttons];
}
