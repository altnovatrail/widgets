// Where the panel of cards lays each part, in CSS pixels, from the scene and the width alone: the
// groups that only show, side by side in a band of small cards split by hairlines; each group of
// cards to choose or to mark on its own, its heading above, its cards in centred lines, large up
// to five and medium past them; the options as pills; and the table of signs, a row for each card
// and a column for each condition. Sections are split by hairlines, and no part has a frame of its
// own. The state changes nothing here, so a tap moves
// no part, and a new width lays the same parts again. Nothing here names the DOM.
import { answer } from "../../kinds/cards/goal.js";
import type { Scene } from "../../kinds/cards/kind.js";
import { cellId, columnId, rowId } from "../../kinds/cards/parts.js";
import type { Card, Group, Holder } from "../../kinds/cards/scene.js";
import type { Box, Point } from "../frame.js";
import {
  CARD_SIZES,
  type CardSize,
  cardBox,
  creature,
  type Device,
  device,
  LEADING,
  reckon,
  taskBox,
  wrap,
} from "./picture.js";
import { below, holdersInLine, isThings, perLine, share, THING_SIZES } from "./things.js";

/** A line of text at its middle height, centred on x or starting from it. */
export interface Text {
  /** The class of the look it is written in. */
  readonly look: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly anchor: "middle" | "start";
}

/** A hairline between parts. */
export interface Rule {
  readonly from: Point;
  readonly to: Point;
}

/** A card where it lies: its face, its picture's square, its lines. */
export interface LaidCard {
  readonly id: string;
  readonly group: string;
  readonly box: Box;
  /** The square its creature or its thing is drawn in; none for a card of a task. */
  readonly picture: { readonly x: number; readonly y: number; readonly side: number } | null;
  readonly lines: readonly Text[];
  /** A tap chooses it. */
  readonly choosable: boolean;
  /** Its group is the one a goal learns from, whose faces are tinted. */
  readonly learn: boolean;
  /** A thing in a holder, drawn small by its picture with no ID under it. */
  readonly thing: boolean;
}

export interface LaidGroup {
  readonly id: string;
  /** Its heading and its cards. */
  readonly box: Box;
  readonly heading: readonly Text[];
  /** What its things stand in, drawn behind them; none for a group of no holder. */
  readonly holder: Holder | null;
  /** The box of its holder's backdrop, under its heading; none for a group of no things. */
  readonly backdrop: Box | null;
}

export interface LaidOption {
  readonly id: string;
  readonly box: Box;
  readonly lines: readonly Text[];
  /** A tap acts on it: chooses it, on a scene of taps, or lays the count it names. */
  readonly choosable: boolean;
}

export interface LaidTable {
  readonly box: Box;
  /** The height of the row of headings. */
  readonly head: number;
  readonly rows: readonly {
    readonly card: string;
    readonly box: Box;
    readonly lines: readonly Text[];
  }[];
  readonly columns: readonly {
    readonly column: string;
    /** The column from its heading to the last row. */
    readonly box: Box;
    readonly heading: readonly Text[];
  }[];
  readonly cells: readonly { readonly card: string; readonly column: string; readonly box: Box }[];
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly groups: readonly LaidGroup[];
  readonly cards: readonly LaidCard[];
  readonly options: readonly LaidOption[];
  readonly table: LaidTable | null;
  readonly rules: readonly Rule[];
}

/** The room the panel and its parts take, by where it stands. */
export interface Room {
  /** Above the first section, beside them and below the last. */
  readonly top: number;
  readonly side: number;
  readonly bottom: number;
  /** Between cards in a line, by their size. */
  readonly gap: Readonly<Record<"large" | "medium" | "small", number>>;
  /** Between lines of cards, and between a heading and its cards. */
  readonly line: number;
  /** From a group of a band to the hairline, and from it to the next group. */
  readonly band: number;
  /** From a section to the hairline under it, and from it to the next section. */
  readonly section: number;
  /** Above a line of cards a tap chooses, for the tag of the one chosen. */
  readonly tag: number;
  /** A heading's type. */
  readonly heading: number;
  readonly option: {
    readonly height: number;
    /** The narrowest a pill is. */
    readonly least: number;
    readonly pad: number;
    readonly size: number;
    readonly gap: number;
  };
  readonly table: {
    readonly first: number;
    readonly column: number;
    readonly row: number;
    readonly size: number;
  };
}

/**
 * The room at an iPad's width and a phone's, as the lesson's mockup lays its panel: on a phone a
 * table of 30 + 76 + 76 by 28, on an iPad of 60 + 124 + 124 by 42.
 */
export const ROOM: Readonly<Record<Device, Room>> = {
  ipad: {
    top: 18,
    side: 16,
    bottom: 16,
    gap: { large: 18, medium: 8, small: 8 },
    line: 8,
    band: 24,
    section: 14,
    tag: 14,
    heading: 15,
    option: { height: 48, least: 48, pad: 16, size: 15, gap: 8 },
    table: { first: 60, column: 124, row: 42, size: 15 },
  },
  phone: {
    top: 12,
    side: 6,
    bottom: 8,
    gap: { large: 4, medium: 3, small: 4 },
    line: 6,
    band: 8,
    section: 8,
    tag: 12,
    heading: 12.5,
    option: { height: 36, least: 44, pad: 10, size: 12.5, gap: 4 },
    table: { first: 30, column: 76, row: 28, size: 12.5 },
  },
};

/** The least a target a touch chooses by takes either way, in CSS px (sources 3.1). */
export const TARGET = 24;

/**
 * The groups that stand in a band of examples, on a scene of two groups or more: every group but
 * the last that holds no thing, no tap chooses from, the table has no row of and that holds no card
 * of the goal's answer — the examples above the cards a lesson asks about, as the Bips and the not-Bips above
 * the five to choose or to mark. A card of the answer is never a small card with no ID, since the
 * tutor's answer names it.
 */
export function examples(scene: Scene): ReadonlySet<string> {
  const main = new Set([...(scene.choose?.from ?? []), ...(scene.table?.rows ?? [])]);
  const found = answer(scene);
  const answered = new Set(found !== null && "parts" in found ? found.parts : []);
  return new Set(
    scene.groups
      .slice(0, -1)
      .filter(
        (g) => !isThings(g) && !main.has(g.id) && !g.cards.some((card) => answered.has(card.id)),
      )
      .map((g) => g.id),
  );
}

/** The cards of the table's rows, in the order its rows name their groups. */
export function tableCards(scene: Scene): Card[] {
  const rows = scene.table?.rows ?? [];
  return rows.flatMap((id) => scene.groups.find((g) => g.id === id)?.cards ?? []);
}

interface Block {
  readonly width: number;
  readonly height: number;
  /** Lays the block with its top left corner at a point. */
  lay(at: Point): void;
}

/**
 * Lays a whole panel of a scene at a width: its sections top to bottom in the scene's order —
 * the groups, a band for each run of groups that are examples —, then the options and the table.
 */
export function layout(scene: Scene, width: number): Layout {
  const on = device(width);
  const room = ROOM[on];
  const inner = Math.max(width - 2 * room.side, 0);
  const groups: LaidGroup[] = [];
  const cards: LaidCard[] = [];
  const options: LaidOption[] = [];
  const rules: Rule[] = [];
  const shown = examples(scene);
  const choosable = new Set([...scene.choosable, ...scene.counters.map((c) => c.id)]);
  const learnt = scene.goal !== null && "like" in scene.goal ? scene.goal.like : null;
  let y = room.top;
  let sections = 0;
  const section = (height: number, lay: (top: number) => void, ruled = true) => {
    if (sections > 0) {
      if (ruled) {
        y += room.section;
        rules.push({ from: { x: room.side, y }, to: { x: width - room.side, y } });
      }
      y += room.section;
    }
    lay(y);
    y += height;
    sections += 1;
  };

  // A group: its heading wrapped within the room it has, then its cards in lines.
  const block = (group: Group, size: CardSize, named: boolean, room0: number): Block => {
    const learn = group.id === learnt;
    const heading =
      group.label === null ? [] : wrap(group.label, room0, room.heading).map((t) => t.trim());
    const headH = heading.length * room.heading * LEADING;
    const tasks = group.cards.some((card) => card.text !== null);
    const gap = tasks ? room.gap.large : room.gap[sizeName(size, on)];
    // A card of a task is at least a large card's width, whatever the size of the group's cards.
    const slot = tasks ? CARD_SIZES[on].large.width : size.width;
    const per = Math.max(1, Math.floor((room0 + gap) / (slot + gap)));
    const count = Math.ceil(group.cards.length / per);
    const inLine = Math.ceil(group.cards.length / count);
    const lines: Card[][] = [];
    for (let i = 0; i < group.cards.length; i += inLine) {
      lines.push(group.cards.slice(i, i + inLine));
    }
    // A card of a task takes its share of the line, as wide as the room lets the most of them.
    const taskWidth = (n: number) => Math.max(slot, (room0 - gap * (n - 1)) / n);
    const laid = lines.map((line) => {
      const w = tasks ? taskWidth(inLine) : slot;
      const boxes = line.map((card) => {
        if (card.text !== null) {
          const t = taskBox(card.text, w, on);
          return { card, width: w, height: t.height, picture: null, lines: t.lines };
        }
        // A thing among creatures is drawn by its picture, with no words of its signs.
        const words = card.picture === null ? creature(scene, card).words : [];
        const c = cardBox(size, words, named ? card.id : null);
        const dx = (w - c.width) / 2;
        return {
          card,
          width: w,
          height: c.height,
          picture: { ...c.picture, x: c.picture.x + dx },
          lines: c.lines.map((l) => ({ ...l, x: l.x + dx })),
        };
      });
      const height = Math.max(...boxes.map((b) => b.height));
      const lineWidth = boxes.reduce((s, b) => s + b.width, 0) + gap * (boxes.length - 1);
      return { boxes, height, width: lineWidth };
    });
    const picks = group.cards.some((card) => choosable.has(card.id));
    const cardsWidth = Math.max(...laid.map((l) => l.width));
    const headWidth = Math.max(0, ...heading.map((t) => reckon(t) * room.heading));
    const blockWidth = Math.max(cardsWidth, Math.min(headWidth, room0));
    const above = picks ? Math.max(room.tag, heading.length > 0 ? room.line : 0) : room.line;
    const height =
      headH +
      (heading.length > 0 || picks ? above : 0) +
      laid.reduce((s, l) => s + l.height, 0) +
      room.line * 2 * (laid.length - 1);
    return {
      width: blockWidth,
      height,
      lay(at) {
        const head = heading.map((text, i) => ({
          look: learn ? "heading learn" : "heading",
          text,
          x: at.x + blockWidth / 2,
          y: at.y + room.heading * LEADING * (i + 0.5),
          size: room.heading,
          anchor: "middle" as const,
        }));
        let top = at.y + headH + (heading.length > 0 || picks ? above : 0);
        for (const line of laid) {
          let x = at.x + (blockWidth - line.width) / 2;
          for (const b of line.boxes) {
            cards.push({
              id: b.card.id,
              group: group.id,
              box: { x, y: top, width: b.width, height: line.height },
              picture:
                b.picture === null
                  ? null
                  : { ...b.picture, x: b.picture.x + x, y: b.picture.y + top },
              lines: b.lines.map((l) => ({
                look: l.look,
                text: l.text,
                x: l.x + x,
                y: l.y + top,
                size: l.size,
                anchor: l.look === "text" ? ("start" as const) : ("middle" as const),
              })),
              choosable: choosable.has(b.card.id),
              learn,
              thing: false,
            });
            x += b.width + gap;
          }
          top += line.height + room.line * 2;
        }
        groups.push({
          id: group.id,
          box: { x: at.x, y: at.y, width: blockWidth, height },
          heading: head,
          holder: null,
          backdrop: null,
        });
      },
    };
  };

  // A group of things in its holder: its heading above, its things in centred lines of as many as
  // the width takes, in the scene's order, on the backdrop of its holder.
  const holder = (group: Group, width: number): Block => {
    const t = THING_SIZES[on];
    const per = perLine(width, on);
    const lines: Card[][] = [];
    for (let i = 0; i < group.cards.length; i += per) lines.push(group.cards.slice(i, i + per));
    const inLine = Math.min(per, group.cards.length);
    const gap = t.pitch - t.side;
    const backWidth = inLine * t.pitch - gap + 2 * t.pad;
    const heading =
      group.label === null ? [] : wrap(group.label, width, room.heading).map((h) => h.trim());
    const headH = heading.length * room.heading * LEADING + (heading.length > 0 ? room.line : 0);
    const headWidth = Math.max(0, ...heading.map((h) => reckon(h) * room.heading));
    const blockWidth = Math.max(backWidth, Math.min(headWidth, width));
    const backHeight = lines.length * t.pitch - gap + 2 * t.pad + below(group.holder, on);
    return {
      width: blockWidth,
      height: headH + backHeight,
      lay(at) {
        const head = heading.map((text, i) => ({
          look: "heading",
          text,
          x: at.x + blockWidth / 2,
          y: at.y + room.heading * LEADING * (i + 0.5),
          size: room.heading,
          anchor: "middle" as const,
        }));
        const top = at.y + headH;
        lines.forEach((line, i) => {
          let x = at.x + (blockWidth - (line.length * t.pitch - gap)) / 2;
          const y = top + t.pad + i * t.pitch;
          for (const card of line) {
            cards.push({
              id: card.id,
              group: group.id,
              box: { x, y, width: t.side, height: t.side },
              picture: { x: x + t.inset, y: y + t.inset, side: t.side - 2 * t.inset },
              lines: [],
              choosable: choosable.has(card.id),
              learn: false,
              thing: true,
            });
            x += t.pitch;
          }
        });
        groups.push({
          id: group.id,
          box: { x: at.x, y: at.y, width: blockWidth, height: headH + backHeight },
          heading: head,
          holder: group.holder,
          backdrop: { x: at.x, y: top, width: blockWidth, height: backHeight },
        });
      },
    };
  };

  // The groups in the scene's order: each run of examples side by side in bands, each run of
  // groups of things side by side in lines of holders, each other group on its own.
  type Run = { sort: "examples" | "things" | "one"; groups: Group[] };
  const runs: Run[] = [];
  for (const group of scene.groups) {
    const sort = isThings(group) ? "things" : shown.has(group.id) ? "examples" : "one";
    const last = runs.at(-1);
    if (last !== undefined && last.sort === sort && sort !== "one") last.groups.push(group);
    else runs.push({ sort, groups: [group] });
  }
  for (const run of runs) {
    if (run.sort === "things") {
      // Holders side by side while each still takes three things to a line, the lines balanced.
      const most = holdersInLine(run.groups.length, inner, on);
      const count = Math.ceil(run.groups.length / most);
      const inLine = Math.ceil(run.groups.length / count);
      const each = share(inLine, inner, on);
      const gap = THING_SIZES[on].gap;
      const lines: Block[][] = [];
      for (let i = 0; i < run.groups.length; i += inLine) {
        lines.push(run.groups.slice(i, i + inLine).map((g) => holder(g, each)));
      }
      const heights = lines.map((line) => Math.max(...line.map((b) => b.height)));
      const height = heights.reduce((s, h) => s + h, 0) + room.line * 2 * (lines.length - 1);
      section(height, (top) => {
        let at = top;
        lines.forEach((line, i) => {
          const lineWidth = line.reduce((s, b) => s + b.width, 0) + gap * (line.length - 1);
          let x = room.side + (inner - lineWidth) / 2;
          for (const b of line) {
            b.lay({ x, y: at });
            x += b.width + gap;
          }
          at += (heights[i] as number) + room.line * 2;
        });
      });
      continue;
    }
    if (run.sort === "one") {
      const group = run.groups[0] as Group;
      const many = group.cards.length > 5 ? "medium" : "large";
      const b = block(group, CARD_SIZES[on][many], true, inner);
      section(b.height, (top) => b.lay({ x: room.side + (inner - b.width) / 2, y: top }));
      continue;
    }
    // Groups go side by side while they fit, a hairline in the gap between two.
    const blocks = run.groups.map((g) => block(g, CARD_SIZES[on].small, false, inner));
    const bands: Block[][] = [];
    let used = Number.POSITIVE_INFINITY;
    for (const b of blocks) {
      const wider = used + 2 * room.band + b.width;
      const band = bands.at(-1);
      if (band !== undefined && wider <= inner) {
        band.push(b);
        used = wider;
      } else {
        bands.push([b]);
        used = b.width;
      }
    }
    const heights = bands.map((band) => Math.max(...band.map((b) => b.height)));
    const height = heights.reduce((s, h) => s + h, 0) + room.line * 2 * (bands.length - 1);
    section(height, (top) => {
      let at = top;
      bands.forEach((band, i) => {
        const bandWidth = band.reduce((s, b) => s + b.width, 0) + 2 * room.band * (band.length - 1);
        let x = room.side + (inner - bandWidth) / 2;
        band.forEach((b, j) => {
          if (j > 0) {
            const rx = x - room.band;
            rules.push({ from: { x: rx, y: at }, to: { x: rx, y: at + (heights[i] as number) } });
          }
          b.lay({ x, y: at });
          x += b.width + 2 * room.band;
        });
        at += (heights[i] as number) + room.line * 2;
      });
    });
  }

  // The options as pills in centred lines, each as wide as its label, a long label in lines.
  if (scene.options.length > 0) {
    const o = room.option;
    const pills = scene.options.map((option) => {
      const lines = wrap(option.label, inner - 2 * o.pad, o.size);
      const widest = Math.max(...lines.map((line) => reckon(line) * o.size));
      return {
        id: option.id,
        lines,
        width: Math.min(Math.max(o.least, widest + 2 * o.pad), inner),
        height: Math.max(o.height, lines.length * o.size * LEADING + o.pad),
      };
    });
    const rows: (typeof pills)[] = [];
    let used = Number.POSITIVE_INFINITY;
    for (const pill of pills) {
      const row = rows.at(-1);
      if (row !== undefined && used + o.gap + pill.width <= inner) {
        row.push(pill);
        used += o.gap + pill.width;
      } else {
        rows.push([pill]);
        used = pill.width;
      }
    }
    const heights = rows.map((row) => Math.max(...row.map((p) => p.height)));
    const height = heights.reduce((s, h) => s + h, 0) + o.gap * (rows.length - 1);
    section(height, (top) => {
      let ly = top;
      rows.forEach((row, i) => {
        const rowWidth = row.reduce((s, p) => s + p.width, 0) + o.gap * (row.length - 1);
        const rowHeight = heights[i] as number;
        let x = room.side + (inner - rowWidth) / 2;
        for (const pill of row) {
          const start = ly + rowHeight / 2 - ((pill.lines.length - 1) * o.size * LEADING) / 2;
          options.push({
            id: pill.id,
            box: { x, y: ly, width: pill.width, height: rowHeight },
            lines: pill.lines.map((text, k) => ({
              look: "option",
              text,
              x: x + pill.width / 2,
              y: start + k * o.size * LEADING,
              size: o.size,
              anchor: "middle" as const,
            })),
            choosable: choosable.has(pill.id),
          });
          x += pill.width + o.gap;
        }
        ly += rowHeight + o.gap;
      });
    });
  }

  // The table: its first column the cards' IDs, then a column for each condition.
  let table: LaidTable | null = null;
  if (scene.table !== null) {
    const t = room.table;
    const rowsOf = tableCards(scene);
    const columns = scene.table.columns;
    const idSize = t.size + 2;
    const widest = Math.max(0, ...rowsOf.map((card) => reckon(card.id) * idSize));
    const first = Math.min(Math.max(t.first, Math.ceil(widest + 12)), Math.floor(inner / 3));
    const column = Math.min(t.column, Math.floor((inner - first) / columns.length));
    const headings = columns.map((c) => wrap(c.label, column - 8, t.size));
    const head = Math.max(t.row, Math.max(...headings.map((h) => h.length)) * t.size * LEADING + 8);
    // An ID too long for its column breaks into lines, and every row is as high as the most need.
    const ids = rowsOf.map((card) => wrap(card.id, first - 8, idSize));
    const row = Math.max(
      t.row,
      Math.max(0, ...ids.map((lines) => lines.length)) * idSize * LEADING + 8,
    );
    const tableWidth = first + column * columns.length;
    const tableHeight = head + row * rowsOf.length;
    section(
      tableHeight,
      (top) => {
        const x0 = room.side + (inner - tableWidth) / 2;
        table = {
          box: { x: x0, y: top, width: tableWidth, height: tableHeight },
          head,
          rows: rowsOf.map((card, i) => {
            const ry = top + head + row * i;
            const lines = ids[i] as string[];
            const start = ry + row / 2 - ((lines.length - 1) * idSize * LEADING) / 2;
            return {
              card: card.id,
              box: { x: x0, y: ry, width: tableWidth, height: row },
              lines: lines.map((text, k) => ({
                look: "row-id",
                text,
                x: x0 + first / 2,
                y: start + k * idSize * LEADING,
                size: idSize,
                anchor: "middle" as const,
              })),
            };
          }),
          columns: columns.map((c, j) => {
            const cx = x0 + first + column * j;
            const lines = headings[j] as string[];
            const start = top + head / 2 - ((lines.length - 1) * t.size * LEADING) / 2;
            return {
              column: c.id,
              box: { x: cx, y: top, width: column, height: tableHeight },
              heading: lines.map((text, i) => ({
                look: "column-head",
                text,
                x: cx + column / 2,
                y: start + i * t.size * LEADING,
                size: t.size,
                anchor: "middle" as const,
              })),
            };
          }),
          cells: rowsOf.flatMap((card, i) =>
            columns.map((c, j) => ({
              card: card.id,
              column: c.id,
              box: {
                x: x0 + first + column * j,
                y: top + head + row * i,
                width: column,
                height: row,
              },
            })),
          ),
        };
      },
      false,
    );
  }

  return {
    device: on,
    width,
    height: Math.ceil(y + room.bottom),
    groups,
    cards,
    options,
    table,
    rules,
  };
}

function sizeName(size: CardSize, on: Device): "large" | "medium" | "small" {
  const sizes = CARD_SIZES[on];
  return size === sizes.large ? "large" : size === sizes.medium ? "medium" : "small";
}

/** Every part's box by its ID: each group, card and option, and the table's rows, columns and cells. */
export function partBoxes(l: Layout): ReadonlyMap<string, Box> {
  const boxes = new Map<string, Box>();
  for (const g of l.groups) boxes.set(g.id, g.box);
  for (const c of l.cards) boxes.set(c.id, c.box);
  for (const o of l.options) boxes.set(o.id, o.box);
  if (l.table !== null) {
    for (const r of l.table.rows) boxes.set(rowId(r.card), r.box);
    for (const c of l.table.columns) boxes.set(columnId(c.column), c.box);
    for (const c of l.table.cells) boxes.set(cellId(c.card, c.column), c.box);
  }
  return boxes;
}

const holds = (b: Box, p: Point) =>
  p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height;

/**
 * What a touch at a point of the stage chooses: the card or the option a tap chooses whose box
 * holds it; none on one a tap does not choose, a heading, a hairline or the table.
 */
export function hit(l: Layout, p: Point): string | undefined {
  for (const c of l.cards) if (c.choosable && holds(c.box, p)) return c.id;
  for (const o of l.options) if (o.choosable && holds(o.box, p)) return o.id;
  return undefined;
}
