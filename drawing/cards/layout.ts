// Where the panel of cards lays each part, in CSS pixels, from the scene and the width alone: the
// groups that only show, side by side in a band of small cards split by hairlines; each group of
// cards to choose or to mark on its own, its heading above, its cards in centred lines, large up
// to five and medium past them, those of tasks one under another where a line would break a word or,
// on a phone, a text would take more than a few lines;
// the options as pills; and the table of signs, a row for each card and a column for each
// condition; a group of tiles apart, end to end or round a ring, by tiles.ts; circles first, their
// cards in their parts, two by circles.ts and three by three.ts, the totals of some parts together
// under them, and their box of numbers under the options.
// Sections are split by hairlines, and no part has a frame of its own. The state changes nothing
// here, so a tap moves no part, and a new width lays the same parts again. A lesson's step that
// hides options, columns of the table or the row of options moves no part either: an option, a
// column or a tile of the box hidden leaves its room empty, and the table hidden whole takes none,
// nor do the last lines of options hidden whole, nor the box hidden whole, where nothing is laid
// under them, the panel ending under what is shown; a box or the options hidden whole with
// something under them leave their room empty, with no hairline of their own. Nothing here names
// the DOM.
import { laidIn } from "../../kinds/cards/circles.js";
import { answer } from "../../kinds/cards/goal.js";
import type { Scene } from "../../kinds/cards/kind.js";
import {
  cellId,
  columnId,
  hiddenBox,
  hiddenColumns,
  hiddenNumbers,
  hiddenOptions,
  hiddenTotals,
  laidOptions,
  rowId,
} from "../../kinds/cards/parts.js";
import {
  type Card,
  type Group,
  type Holder,
  missIds,
  numberBox,
  numberId,
} from "../../kinds/cards/scene.js";
import { halfId } from "../../kinds/cards/tiles.js";
import type { Box, Point } from "../frame.js";
import { type CirclesLaid, layCircles, numberPills } from "./circles.js";
import {
  CARD_SIZES,
  type CardSize,
  cardBox,
  creature,
  type Device,
  device,
  LEADING,
  reckon,
  wrap,
} from "./picture.js";
import { holdsWords, taskBox } from "./task.js";
import { below, holdersInLine, isThings, perLine, share, THING_SIZES } from "./things.js";
import { isTight, layThree, layTotals, type PartsTotalLaid } from "./three.js";
import {
  apart,
  endToEnd,
  halfSide,
  isTiles,
  type JointLaid,
  moved,
  TILE_SIZES,
  type TileLaid,
} from "./tiles.js";

/** A line of text at its middle height, centred on x, starting from it or ending at it. */
export interface Text {
  /** The class of the look it is written in. */
  readonly look: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly anchor: "middle" | "start" | "end";
  /** The width the drawing squeezes the line into where its face lays it wider. */
  readonly room?: number;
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
  /** A domino tile, its halves where they lie; none for a card of no tile. */
  readonly tile: TileLaid | null;
}

/** A number of the box of numbers of the circles, its pill where it lies. */
export interface LaidNumber {
  readonly id: string;
  readonly n: number;
  readonly box: Box;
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
  /** The whole table, its hidden columns' room too. */
  readonly box: Box;
  /** The height of the row of headings. */
  readonly head: number;
  /** The width of the first column, the cards' IDs. */
  readonly first: number;
  /**
   * What is drawn of the table, left to right: the IDs' column and each run of columns shown
   * beside one another, each the table's height; a hidden column's room lies between two, or
   * after the last, empty.
   */
  readonly spans: readonly Box[];
  readonly rows: readonly {
    readonly card: string;
    /** From the card's ID to its last cell shown. */
    readonly box: Box;
    /** Its ID's cell and its cells shown, a polygon a span, where a hidden column lies between. */
    readonly outline?: readonly (readonly Point[])[];
    readonly lines: readonly Text[];
  }[];
  /** The columns shown, each where it lies among them all. */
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
  /** The side of a tile's half, one for every tile of the scene. */
  readonly half: number;
  /** The joints of every chain and ring, each where two neighbours touch. */
  readonly joints: readonly JointLaid[];
  /** The circles and their parts; none for a scene of none. */
  readonly circles: CirclesLaid | null;
  /** The totals of some parts of the circles together, those a step shows. */
  readonly totals: readonly PartsTotalLaid[];
  /** The box of numbers of the circles, its whole room and the numbers shown; none where none is laid. */
  readonly numbers: { readonly box: Box; readonly pills: readonly LaidNumber[] } | null;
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

/** From a tile of a row to its ID under it. */
const ID_GAP = 3;

/**
 * What a tap acts on, in no order: the cards and options a tap chooses, the options whose count it
 * lays or whose tile it tries, where a tap lays tiles, the gaps and the tiles of the box, and,
 * where a tap fills the circles, the slots and the numbers of their box; and the count outside each
 * circle, where a tap writes it.
 */
export function acted(scene: Scene): ReadonlySet<string> {
  return new Set([
    ...scene.choosable,
    ...scene.counters.map((c) => c.id),
    ...scene.options.filter((o) => o.try !== null).map((o) => o.id),
    ...(scene.box.length > 0 ? [...scene.gaps, ...scene.box] : []),
    ...(scene.circles?.fill?.at ?? []),
    ...(scene.circles?.fill?.numbers ?? []).map(numberId),
    ...missIds(scene.circles),
  ]);
}

/**
 * The groups that stand in a band of examples, on a scene of two groups or more: every group but
 * the last that holds no thing, no tap chooses from, the table has no row of and that holds no card
 * of the goal's answer — the examples above the cards a lesson asks about, as the Bips and the
 * not-Bips above the five to choose or to mark. A card of the answer is never a small card with no
 * ID, since the tutor's answer names it.
 */
export function examples(scene: Scene): ReadonlySet<string> {
  const main = new Set([...(scene.choose?.from ?? []), ...(scene.table?.rows ?? [])]);
  const found = answer(scene);
  const answered = new Set(found !== null && "parts" in found ? found.parts : []);
  return new Set(
    scene.groups
      .slice(0, -1)
      .filter(
        (g) =>
          !isThings(g) &&
          !isTiles(g) &&
          !main.has(g.id) &&
          !g.cards.some((card) => answered.has(card.id)),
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
 * `hidden` is a lesson's step's hidden parts, by their IDs, as `parts` of the kind reads them:
 * every part shown lies where it lies with nothing hidden.
 */
export function layout(scene: Scene, width: number, hidden: readonly string[] = []): Layout {
  const on = device(width);
  const room = ROOM[on];
  const inner = Math.max(width - 2 * room.side, 0);
  const groups: LaidGroup[] = [];
  const cards: LaidCard[] = [];
  const options: LaidOption[] = [];
  const rules: Rule[] = [];
  const joints: JointLaid[] = [];
  const shown = examples(scene);
  const choosable = acted(scene);
  const half = halfSide(scene, inner, on);
  const learnt = scene.goal !== null && "like" in scene.goal ? scene.goal.like : null;
  const gone = hiddenColumns(scene, hidden);
  const tableShown = scene.table !== null && gone.size < scene.table.columns.length;
  const hiddenOption = hiddenOptions(scene, hidden);
  const box = hiddenBox(scene, hidden);
  const numbersHidden = hiddenNumbers(scene, hidden);
  const fill = scene.circles?.fill ?? null;
  // Whether the box of numbers takes a room: shown, or hidden whole with the table under it.
  const boxRoom = fill !== null && (!numbersHidden.whole || tableShown);
  const totalsHidden = hiddenTotals(scene, hidden);
  let circlesLaid: CirclesLaid | null = null;
  let totals: Layout["totals"] = [];
  let numbers: Layout["numbers"] = null;
  let y = room.top;
  let sections = 0;
  // The sections drawn so far: a hairline goes only under one, so none is left above a section
  // with nothing shown over it.
  let drawn = 0;
  // A section hidden whole, not `shown`, keeps its room and lays nothing, its hairline too.
  const section = (height: number, lay: (top: number) => void, ruled = true, shown = true) => {
    if (sections > 0) {
      if (ruled) {
        y += room.section;
        if (shown && drawn > 0)
          rules.push({ from: { x: room.side, y }, to: { x: width - room.side, y } });
      }
      y += room.section;
    }
    if (shown) lay(y);
    y += height;
    sections += 1;
    if (shown) drawn += 1;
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
    const most = Math.ceil(group.cards.length / count);
    // A card of a task takes its share of the line, as wide as the room lets the most of them.
    const taskWidth = (n: number) => Math.max(slot, (room0 - gap * (n - 1)) / n);
    // Tasks side by side whose cards would break a word, or on a phone stand as columns of a word or
    // two a line, are laid one under another, each across the room and as high as its text needs: a
    // word cut in two is hard for a child to read.
    const stacked =
      most > 1 &&
      group.cards.some((c) => c.text !== null && !holdsWords(c.text, taskWidth(most), on));
    const inLine = stacked ? 1 : most;
    const lines: Card[][] = [];
    for (let i = 0; i < group.cards.length; i += inLine) {
      lines.push(group.cards.slice(i, i + inLine));
    }
    const picks = group.cards.some((card) => choosable.has(card.id));
    const laid = lines.map((line) => {
      const w = tasks ? taskWidth(inLine) : slot;
      const boxes = line.map((card) => {
        if (card.text !== null) {
          const t = taskBox(card.text, w, on, stacked, picks);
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
                ...(l.room === undefined ? {} : { room: l.room }),
              })),
              choosable: choosable.has(b.card.id),
              learn,
              thing: false,
              tile: null,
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
              tile: null,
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

  // A group of tiles: its heading above, then its chain or its ring end to end, or its row of tiles
  // apart in centred lines, each with its ID under it.
  const tileBlock = (group: Group): Block => {
    const heading =
      group.label === null ? [] : wrap(group.label, inner, room.heading).map((h) => h.trim());
    const headH = heading.length * room.heading * LEADING + (heading.length > 0 ? room.line : 0);
    const headWidth = Math.max(0, ...heading.map((h) => reckon(h) * room.heading));
    const body = tilesBody(group, half, inner, on);
    const blockWidth = Math.max(body.width, Math.min(headWidth, inner));
    return {
      width: blockWidth,
      height: headH + body.height,
      lay(at) {
        const by = { x: at.x + (blockWidth - body.width) / 2, y: at.y + headH };
        body.tiles.forEach((tile, i) => {
          if (box.members.has(tile.id)) return;
          const placed = moved(tile, by);
          const id = body.ids[i];
          cards.push({
            id: tile.id,
            group: group.id,
            box: placed.box,
            picture: null,
            lines: id === undefined ? [] : [{ ...id, x: id.x + by.x, y: id.y + by.y }],
            choosable: choosable.has(tile.id),
            learn: false,
            thing: false,
            tile: placed,
          });
        });
        for (const joint of body.joints) {
          joints.push({
            id: joint.id,
            box: { ...joint.box, x: joint.box.x + by.x, y: joint.box.y + by.y },
          });
        }
        groups.push({
          id: group.id,
          box: { x: at.x, y: at.y, width: blockWidth, height: headH + body.height },
          heading: heading.map((text, i) => ({
            look: "heading",
            text,
            x: at.x + blockWidth / 2,
            y: at.y + room.heading * LEADING * (i + 0.5),
            size: room.heading,
            anchor: "middle" as const,
          })),
          holder: null,
          backdrop: null,
        });
      },
    };
  };

  // The circles first, their cards in their parts as small faces, a number card by its number.
  const circles = scene.circles;
  if (circles !== null) {
    const parts = laidIn(scene);
    const lay = (y: number) =>
      circles.sets.length === 3 || isTight(circles, parts)
        ? layThree(circles, parts, { x: room.side, y }, inner, on, scene.options.length > 0)
        : layCircles(circles, parts, { x: room.side, y }, inner, on);
    const height = lay(0).box.height;
    section(height, (top) => {
      const laid = lay(top);
      circlesLaid = laid;
      const t = THING_SIZES[on];
      for (const region of laid.regions) {
        const held = parts.get(region.id) ?? [];
        region.cards.forEach((at, i) => {
          const card = held[i] as Card;
          const b = at.box;
          cards.push({
            id: card.id,
            group: circles.cards as string,
            box: b,
            picture:
              card.picture === null
                ? null
                : { x: b.x + t.inset, y: b.y + t.inset, side: b.width - 2 * t.inset },
            lines:
              card.number === null
                ? []
                : [
                    {
                      look: "number-card",
                      text: String(card.number),
                      x: b.x + b.width / 2,
                      y: b.y + b.height / 2,
                      // A number as wide as three figures or more fits a small card.
                      size: Math.min(laid.size.label, (b.width - 2) / reckon(String(card.number))),
                      anchor: "middle" as const,
                    },
                  ],
            choosable: choosable.has(card.id),
            learn: false,
            thing: true,
            tile: null,
          });
        });
      }
    });
  }
  // The totals of parts under the circles, one a step hides leaving its room; every one hidden
  // takes none.
  if (circles !== null && circles.totals.length > 0 && !totalsHidden.whole) {
    const { height } = layTotals(circles, room.side, 0, inner, on);
    section(
      height,
      (top) => {
        totals = layTotals(circles, room.side, top, inner, on).totals.filter(
          (t) => !totalsHidden.members.has(t.id),
        );
      },
      false,
    );
  }
  // The groups in the scene's order: each run of examples side by side in bands, each run of
  // groups of things side by side in lines of holders, each other group on its own.
  type Run = { sort: "examples" | "things" | "tiles" | "one"; groups: Group[] };
  const runs: Run[] = [];
  for (const group of scene.groups) {
    if (group.id === circles?.cards) continue;
    const sort = isThings(group)
      ? "things"
      : isTiles(group)
        ? "tiles"
        : shown.has(group.id)
          ? "examples"
          : "one";
    const last = runs.at(-1);
    if (last !== undefined && last.sort === sort && (sort === "things" || sort === "examples"))
      last.groups.push(group);
    else runs.push({ sort, groups: [group] });
  }
  // Whether anything is laid under the runs from an index on: a group, an option, the box of
  // numbers or the table.
  const under = (from: number) =>
    from < runs.length || hiddenOption.size < scene.options.length || boxRoom || tableShown;
  for (const [i, run] of runs.entries()) {
    if (run.sort === "tiles") {
      const group = run.groups[0] as Group;
      const b = tileBlock(group);
      const whole = box.whole && group.id === scene.place?.box;
      // The row of options hidden whole at the bottom takes no room; with something under it, its
      // room stays.
      if (whole && !under(i + 1)) continue;
      section(
        b.height,
        (top) => b.lay({ x: room.side + (inner - b.width) / 2, y: top }),
        true,
        !whole,
      );
      continue;
    }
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

  // The options as pills in centred lines, each as wide as its label, a long label in lines; those
  // that lay a count start a line of their own after the others. A pill hidden leaves its room
  // empty, and the last lines hidden whole take none where nothing is laid under them.
  if (scene.options.length > 0) {
    const o = room.option;
    const pills = laidOptions(scene).map((option) => {
      const lines = wrap(option.label, inner - 2 * o.pad, o.size);
      const widest = Math.max(...lines.map((line) => reckon(line) * o.size));
      return {
        id: option.id,
        counts: option.count !== null,
        lines,
        width: Math.min(Math.max(o.least, widest + 2 * o.pad), inner),
        height: Math.max(o.height, lines.length * o.size * LEADING + o.pad),
      };
    });
    const rows: (typeof pills)[] = [];
    let used = Number.POSITIVE_INFINITY;
    for (const pill of pills) {
      const row = rows.at(-1);
      const apart = pill.counts && row !== undefined && !(row[0] as (typeof pills)[0]).counts;
      if (row !== undefined && !apart && used + o.gap + pill.width <= inner) {
        row.push(pill);
        used += o.gap + pill.width;
      } else {
        rows.push([pill]);
        used = pill.width;
      }
    }
    const heights = rows.map((row) => Math.max(...row.map((p) => p.height)));
    let shownRows = rows.length;
    while (
      !tableShown &&
      !boxRoom &&
      shownRows > 0 &&
      rows[shownRows - 1]?.every((p) => hiddenOption.has(p.id))
    )
      shownRows -= 1;
    const height =
      heights.slice(0, shownRows).reduce((s, h) => s + h, 0) + o.gap * Math.max(shownRows - 1, 0);
    // Options hidden whole with nothing under them take no section; over the box of numbers they
    // keep their room, with no hairline of their own.
    const anyShown = laidOptions(scene).some((option) => !hiddenOption.has(option.id));
    if (shownRows > 0)
      section(
        height,
        (top) => {
          let ly = top;
          rows.forEach((row, i) => {
            const rowWidth = row.reduce((s, p) => s + p.width, 0) + o.gap * (row.length - 1);
            const rowHeight = heights[i] as number;
            let x = room.side + (inner - rowWidth) / 2;
            for (const pill of row) {
              const start = ly + rowHeight / 2 - ((pill.lines.length - 1) * o.size * LEADING) / 2;
              if (hiddenOption.has(pill.id)) {
                x += pill.width + o.gap;
                continue;
              }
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
        },
        true,
        anyShown,
      );
  }

  // The box of numbers under the options, its numbers hidden leaving their room; hidden whole, it
  // takes none where nothing is laid under it, so a step that shows the options alone lays them
  // next to the circles.
  if (fill !== null && boxRoom) {
    const laid = numberPills(fill.numbers, room.side, 0, inner, on);
    section(
      laid.height,
      (top) => {
        numbers = {
          box: { x: room.side, y: top, width: inner, height: laid.height },
          pills: laid.pills
            .filter((p) => !numbersHidden.members.has(p.id))
            .map((p) => ({ ...p, box: { ...p.box, y: p.box.y + top } })),
        };
      },
      true,
      !numbersHidden.whole,
    );
  }

  // The table: its first column the cards' IDs, then a column for each condition, each laid where
  // it lies among them all, so a column hidden leaves its room.
  let table: LaidTable | null = null;
  if (scene.table !== null && tableShown) {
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
    const runs = shownRuns(
      first,
      column,
      columns.map((c) => gone.has(c.id)),
    );
    section(
      tableHeight,
      (top) => {
        const x0 = room.side + (inner - tableWidth) / 2;
        const end = (runs.at(-1) as TableRun).to;
        table = {
          box: { x: x0, y: top, width: tableWidth, height: tableHeight },
          head,
          first,
          spans: runs.map((r) => ({
            x: x0 + r.from,
            y: top,
            width: r.to - r.from,
            height: tableHeight,
          })),
          rows: rowsOf.map((card, i) => {
            const ry = top + head + row * i;
            const lines = ids[i] as string[];
            const start = ry + row / 2 - ((lines.length - 1) * idSize * LEADING) / 2;
            const outline = runs.map((r) => [
              { x: x0 + r.from, y: ry },
              { x: x0 + r.to, y: ry },
              { x: x0 + r.to, y: ry + row },
              { x: x0 + r.from, y: ry + row },
            ]);
            return {
              card: card.id,
              box: { x: x0, y: ry, width: end, height: row },
              ...(runs.length > 1 ? { outline } : {}),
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
          columns: columns.flatMap((c, j) => {
            if (gone.has(c.id)) return [];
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
            columns.flatMap((c, j) =>
              gone.has(c.id)
                ? []
                : {
                    card: card.id,
                    column: c.id,
                    box: {
                      x: x0 + first + column * j,
                      y: top + head + row * i,
                      width: column,
                      height: row,
                    },
                  },
            ),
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
    half,
    joints,
    circles: circlesLaid,
    totals,
    numbers,
  };
}

/** A run of the table drawn, by its offsets from the table's left edge. */
interface TableRun {
  readonly from: number;
  readonly to: number;
}

/**
 * The runs of the table drawn, by offsets from its left edge: the IDs' column, `first` wide, and
 * each column shown, `column` wide, a run where they stand side by side; `hidden` says of each
 * column, in order, whether a step hides it.
 */
export function shownRuns(first: number, column: number, hidden: readonly boolean[]): TableRun[] {
  const runs: TableRun[] = [{ from: 0, to: first }];
  hidden.forEach((gone, j) => {
    if (gone) return;
    const from = first + column * j;
    const last = runs.at(-1) as TableRun;
    if (last.to === from) runs[runs.length - 1] = { from: last.from, to: from + column };
    else runs.push({ from, to: from + column });
  });
  return runs;
}

/** A group's tiles laid from the origin, with its joints, each row tile's ID and the room they take. */
function tilesBody(
  group: Group,
  half: number,
  inner: number,
  on: Device,
): {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly TileLaid[];
  readonly joints: readonly JointLaid[];
  readonly ids: readonly Text[];
} {
  if (group.layout === "chain" || group.layout === "ring") {
    return { ...endToEnd(group, half), ids: [] };
  }
  const gap = TILE_SIZES[on].apart;
  const idSize = CARD_SIZES[on].large.label;
  const one = apart(group.cards[0] as Card, half, group.upright).box;
  const per = Math.max(1, Math.floor((inner + gap) / (one.width + gap)));
  const count = Math.ceil(group.cards.length / per);
  const inLine = Math.ceil(group.cards.length / count);
  const lineH = one.height + ID_GAP + idSize * LEADING;
  const width = inLine * (one.width + gap) - gap;
  const tiles: TileLaid[] = [];
  const ids: Text[] = [];
  group.cards.forEach((card, i) => {
    const line = Math.floor(i / inLine);
    const inThis = Math.min(inLine, group.cards.length - line * inLine);
    const x0 = (width - (inThis * (one.width + gap) - gap)) / 2;
    const at = { x: x0 + (i % inLine) * (one.width + gap), y: line * (lineH + ROOM[on].line) };
    const tile = moved(apart(card, half, group.upright), at);
    tiles.push(tile);
    ids.push({
      look: "id",
      text: card.id,
      x: tile.box.x + tile.box.width / 2,
      y: tile.box.y + tile.box.height + ID_GAP + (idSize * LEADING) / 2,
      size: idSize,
      anchor: "middle",
    });
  });
  return { width, height: count * lineH + (count - 1) * ROOM[on].line, tiles, joints: [], ids };
}

function sizeName(size: CardSize, on: Device): "large" | "medium" | "small" {
  const sizes = CARD_SIZES[on];
  return size === sizes.large ? "large" : size === sizes.medium ? "medium" : "small";
}

/**
 * Every part's box by its ID: each group, card and option, a tile's halves and the joints of a
 * chain or a ring, and the table's rows, columns and cells; none of a part a step hides.
 */
export function partBoxes(l: Layout): ReadonlyMap<string, Box> {
  const boxes = new Map<string, Box>();
  for (const g of l.groups) boxes.set(g.id, g.box);
  for (const c of l.cards) {
    boxes.set(c.id, c.box);
    if (c.tile !== null) {
      boxes.set(halfId(c.id, 1), c.tile.halves[0]);
      boxes.set(halfId(c.id, 2), c.tile.halves[1]);
    }
  }
  for (const j of l.joints) boxes.set(j.id, j.box);
  if (l.circles !== null) {
    for (const c of l.circles.circles) {
      const r = c.radius;
      boxes.set(c.id, { x: c.centre.x - r, y: c.centre.y - r, width: 2 * r, height: 2 * r });
    }
    for (const region of l.circles.regions) boxes.set(region.id, region.box);
    for (const { miss } of l.circles.circles) if (miss !== null) boxes.set(miss.id, miss.box);
    for (const total of l.totals) boxes.set(total.id, total.box);
  }
  if (l.numbers !== null) {
    boxes.set(numberBox, l.numbers.box);
    for (const pill of l.numbers.pills) boxes.set(pill.id, pill.box);
  }
  for (const o of l.options) boxes.set(o.id, o.box);
  if (l.table !== null) {
    for (const r of l.table.rows) boxes.set(rowId(r.card), r.box);
    for (const c of l.table.columns) boxes.set(columnId(c.column), c.box);
    for (const c of l.table.cells) boxes.set(cellId(c.card, c.column), c.box);
  }
  return boxes;
}

/**
 * The outline of each part whose box covers room no part shows: a row of the table where a
 * hidden column lies between its cells shown, so a mark in that room lies on no part.
 */
export function partOutlines(l: Layout): ReadonlyMap<string, readonly (readonly Point[])[]> {
  const outlines = new Map<string, readonly (readonly Point[])[]>();
  for (const r of l.table?.rows ?? [])
    if (r.outline !== undefined) outlines.set(rowId(r.card), r.outline);
  return outlines;
}
