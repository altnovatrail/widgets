// Where the panel of tree lays a scene of the mode of ways, in CSS pixels, from the scene, the width
// and the order its tree is laid in, top to bottom: the choices — each level a group, its label
// over its things in a row, or the one group —, side by side in centred lines; a hairline; the tree
// laid from left to right, the root a dot at the left edge, each level a column, a row kept for
// every leaf of the tree grown whole, so that growing a node lays its children where they stay and
// no node moves under a mark; a tick cell beside each leaf where the scene asks one, or where a
// leaf may be joined, the "=" in its place; and the options, pills in centred lines, each with the
// things its picture shows. A map's roads lay no choices: the places stand in the tree's columns.
// What a state lays — the nodes grown and laid, the branches, the option chosen — is shown.ts's.
// Nothing here names the DOM.

import type { Scene } from "../../kinds/tree/kind.js";
import {
  leaves,
  type Node,
  type Option,
  type Order,
  orderNames,
  ROOT,
  type Thing,
  waysOf,
} from "../../kinds/tree/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { treeThingFigures } from "./things.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  /** How far the panel keeps what it lays from its sides, and the room above and under all. */
  readonly edge: number;
  readonly top: number;
  /** The room above and under the hairline between the choices and the tree. */
  readonly rule: number;
  /**
   * The choices: a thing's picture and the pitch of things side by side, a name tag's width, the
   * type of a group's label and of a friend's name under its picture, and the room between two
   * groups of a line and between two lines.
   */
  readonly choice: {
    readonly thing: number;
    readonly pitch: number;
    readonly tag: number;
    readonly label: number;
    readonly name: number;
    readonly between: number;
    readonly lines: number;
  };
  /**
   * The tree: a node's cell, wider where a thing is a name tag, and its thing; the spine's gap, and
   * the least it narrows to on a narrow panel; the rows; the root's dot within its target; a tick
   * cell and its room from its leaf; and, on an iPad, the height the rows narrow to keep the tree
   * within, never closer than a phone's rows, null where the rows keep their pitch.
   */
  readonly tree: {
    readonly cell: number;
    readonly tagCell: number;
    readonly thing: number;
    readonly gap: number;
    readonly leastGap: number;
    readonly row: number;
    readonly tall: number | null;
    readonly dot: number;
    readonly root: number;
    readonly tick: number;
    readonly tickGap: number;
  };
  /** An option's pill: its height, its least width, its type, the room inside and between two, a thing. */
  readonly option: {
    readonly above: number;
    readonly height: number;
    readonly least: number;
    readonly pad: number;
    readonly size: number;
    readonly gap: number;
    readonly thing: number;
  };
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, a node's cell
 * 40 by 32 with its thing 28, a name tag's 48, the spine's gap 24, the root's dot 8 within a target
 * of 24, tick cells 28 at 8 from their leaf, rows 32 apart, the choices' things 24 at a pitch of 28,
 * the options 44 by 36; on an iPad, at the test host's 640, cells 64 by 52, things 44, the spine's
 * gap 48, tick cells 44, rows 52.
 */
export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 4,
    top: 8,
    rule: 8,
    choice: { thing: 24, pitch: 28, tag: 48, label: 12, name: 9, between: 16, lines: 8 },
    tree: {
      cell: 40,
      tagCell: 48,
      thing: 28,
      gap: 24,
      leastGap: 8,
      row: 32,
      tall: null,
      dot: 8,
      root: 24,
      tick: 28,
      tickGap: 8,
    },
    option: { above: 10, height: 36, least: 44, pad: 10, size: 15, gap: 8, thing: 24 },
  },
  ipad: {
    edge: 8,
    top: 12,
    rule: 12,
    choice: { thing: 36, pitch: 44, tag: 72, label: 16, name: 12, between: 24, lines: 12 },
    tree: {
      cell: 64,
      tagCell: 76,
      thing: 44,
      gap: 48,
      leastGap: 12,
      row: 52,
      tall: 640,
      dot: 12,
      root: 44,
      tick: 44,
      tickGap: 12,
    },
    option: { above: 14, height: 44, least: 56, pad: 14, size: 18, gap: 12, thing: 32 },
  },
};

/**
 * The closest the rows of leaves ever come: a phone's pitch, which keeps a stroke across a leaf
 * within its row as the sheet reads it.
 */
export const LEAST_ROW = 32;

/** The least side of what a tap acts on. */
export const TARGET = 24;

/** The room between a thing and the edges of its cell, across and down, at the least. */
const INSET = 4;

/** The room between a pill's label and its things, and between two of its things. */
const PILL_LABEL = 6;
const PILL_THING = 2;

/** A name tag's share of the square it is drawn in, across and down. */
const TAG_WIDE = 0.96;
const TAG_HIGH = 0.56;

/** A thing of a group of the choices, by its part, "level-1.bus". */
export interface LaidChoice {
  readonly id: string;
  readonly thing: string;
  readonly box: Box;
}

/** A group of the choices: its part, "level-1" or "group", its place from 1, its label and things. */
export interface LaidGroup {
  readonly id: string;
  readonly n: number;
  readonly label: string | null;
  readonly box: Box;
  readonly things: readonly LaidChoice[];
}

/**
 * A node of the tree as it stands once laid: its cell, the part's box — the root's, its target —;
 * the box its thing is seen in, whose edges the branches meet; its middle's height; its thing's
 * figures, none for the root; and a leaf's tick cell, where the panel keeps one.
 */
export interface LaidNode {
  readonly node: Node;
  readonly box: Box;
  readonly seen: Box;
  readonly y: number;
  readonly stamp: Stamp | null;
  readonly tick: Box | null;
}

/** An option's pill: the option, its box, its label's type and middle, its things' figures. */
export interface LaidOption {
  readonly option: Option;
  readonly box: Box;
  readonly size: number;
  readonly label: { readonly x: number; readonly y: number };
  readonly things: readonly Stamp[];
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  /** The order the tree is laid in. */
  readonly order: Order;
  /** The rows' pitch, and the room of the tree, every row kept. */
  readonly row: number;
  readonly tree: Box;
  /** The spine's gap between two columns, where a branch turns down to its children. */
  readonly gap: number;
  readonly groups: readonly LaidGroup[];
  /** Every node of the tree grown whole in the order, top to bottom, each before its children. */
  readonly nodes: ReadonlyMap<string, LaidNode>;
  /** The leaves of the tree in the order joined to a leaf above as the same way, by that leaf. */
  readonly joined: ReadonlyMap<string, string>;
  readonly options: readonly LaidOption[];
  /** What no state changes: the groups' labels, the hairline, the pills and their faces. */
  readonly figures: readonly Drawn[];
  /** The choices' things and the options' things, each in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
}

/** Whether a scene is of the mode of ways, which this layout lays. */
export const inWays = (scene: Scene): boolean => scene.coins === null;

/** Whether a thing is a name tag: a friend with no picture. */
export const isTag = (thing: Thing): boolean => "name" in thing && !("picture" in thing);

/** A box of a width and height centred on a point. */
const centred = (cx: number, cy: number, width: number, height: number): Box => ({
  x: cx - width / 2,
  y: cy - height / 2,
  width,
  height,
});

/**
 * A thing's figures in a box of a width and height, centred on a point: a picture in a square of
 * the least side, a name tag in the square whose tag fills the box. The box it is seen in, and the
 * square its figures are scaled to.
 */
function thingIn(
  thing: Thing,
  cx: number,
  cy: number,
  width: number,
  height: number,
): { readonly seen: Box; readonly stamp: Stamp } {
  if (isTag(thing)) {
    const side = Math.min(width / TAG_WIDE, height / TAG_HIGH);
    return {
      seen: centred(cx, cy, side * TAG_WIDE, side * TAG_HIGH),
      stamp: { look: "thing", box: centred(cx, cy, side, side), figures: treeThingFigures(thing) },
    };
  }
  const side = Math.min(width, height);
  const box = centred(cx, cy, side, side);
  return { seen: box, stamp: { look: "thing", box, figures: treeThingFigures(thing) } };
}

const thingOf = (scene: Scene, id: string): Thing => scene.things.get(id) as Thing;

/** The groups of the choices with their things, by their parts; none where the scene has roads. */
function choicesOf(
  scene: Scene,
): { id: string; label: string | null; things: readonly string[] }[] {
  if (scene.group !== null) return [{ id: "group", label: null, things: scene.group.things }];
  return scene.levels.map((level, i) => ({
    id: `level-${i + 1}`,
    label: level.label,
    things: level.things,
  }));
}

/**
 * The choices from a top, in centred lines of groups: each group's label over its things in a row,
 * a picture at the device's pitch and a name tag as wide as the tag, a friend's name under its
 * picture where a thing of the line has one. The foot of what they take; the top where none.
 */
function layChoices(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
): { groups: LaidGroup[]; figures: Drawn[]; stamps: Stamp[]; bottom: number } {
  const c = s.choice;
  const room = width - 2 * s.edge;
  const slot = c.thing + INSET;
  const planned = choicesOf(scene).map((g, i) => {
    const pitches = g.things.map((id) => (isTag(thingOf(scene, id)) ? c.tag + INSET : c.pitch));
    const things = pitches.reduce((sum, p) => sum + p, 0);
    const size = g.label === null ? c.label : Math.min(c.label, room / reckon(g.label));
    const named = g.things.some((id) => {
      const thing = thingOf(scene, id);
      return "picture" in thing && thing.name !== undefined;
    });
    const labelWidth = g.label === null ? 0 : reckon(g.label) * size;
    return {
      ...g,
      n: i + 1,
      pitches,
      size,
      named,
      width: Math.min(room, Math.max(things, labelWidth)),
    };
  });
  const lines: (typeof planned)[] = [];
  let used = 0;
  for (const p of planned) {
    const line = lines.at(-1);
    if (line !== undefined && used + c.between + p.width <= room) {
      line.push(p);
      used += c.between + p.width;
    } else {
      lines.push([p]);
      used = p.width;
    }
  }
  const groups: LaidGroup[] = [];
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  let y = top;
  for (const line of lines) {
    const labelRow = line.some((p) => p.label !== null) ? 1.5 * c.label : 0;
    const nameRow = line.some((p) => p.named) ? 1.4 * c.name : 0;
    const height = labelRow + slot + nameRow;
    const total = line.reduce((sum, p) => sum + p.width, 0) + (line.length - 1) * c.between;
    let x = (width - total) / 2;
    for (const p of line) {
      const box: Box = { x, y, width: p.width, height };
      const across = p.pitches.reduce((sum, w) => sum + w, 0);
      let at = x + (p.width - across) / 2;
      const things = p.things.map((id, k): LaidChoice => {
        const pitch = p.pitches[k] as number;
        const cell: Box = { x: at, y: y + labelRow, width: pitch, height: slot };
        at += pitch;
        const thing = thingOf(scene, id);
        const wide = isTag(thing) ? c.tag : c.thing;
        const { stamp } = thingIn(thing, cell.x + pitch / 2, cell.y + slot / 2, wide, c.thing);
        stamps.push(stamp);
        if ("picture" in thing && thing.name !== undefined) {
          figures.push(
            words(
              "thing-name",
              cell.x + pitch / 2,
              cell.y + slot + 0.7 * c.name,
              c.name,
              thing.name,
            ),
          );
        }
        return { id: `${p.id}.${id}`, thing: id, box: cell };
      });
      if (p.label !== null) {
        figures.push(words("group-label", x + p.width / 2, y + 0.75 * c.label, p.size, p.label));
      }
      groups.push({ id: p.id, n: p.n, label: p.label, box, things });
      x += p.width + c.between;
    }
    y += height + c.lines;
  }
  return { groups, figures, stamps, bottom: lines.length === 0 ? top : y - c.lines };
}

/**
 * The orders the tree may be laid in: either, where the scene plays grow-all, else its own; the
 * panel keeps the rows of the tree of the most leaves among them, so that no option moves when a
 * fork lays the tree anew.
 */
const ordersOf = (scene: Scene): readonly Order[] => (scene.growAll ? orderNames : [scene.order]);

/** The rows' pitch for a count of rows kept: the device's, or on an iPad what keeps the tree within its height. */
export function rowOf(s: Sizes, rows: number): number {
  const t = s.tree;
  if (t.tall === null) return t.row;
  return Math.max(LEAST_ROW, Math.min(t.row, Math.floor(t.tall / Math.max(1, rows))));
}

/**
 * The columns across: the root's target, and for each level the spine's gap and a cell, as the
 * brief gives them where the panel holds them; on a panel too narrow, as a map's walk of eight
 * places on a phone, the gaps narrow first, to their least, then the cells.
 */
function columnsOf(
  scene: Scene,
  width: number,
  s: Sizes,
  tickRoom: number,
): { gap: number; cell: number; root: number } {
  const t = s.tree;
  const tags = [...scene.things.values()].some(isTag);
  const root = t.root;
  const per = (width - 2 * s.edge - root - tickRoom) / Math.max(1, scene.depth);
  let cell = tags ? t.tagCell : t.cell;
  let gap = t.gap;
  if (gap + cell > per) {
    gap = Math.max(t.leastGap, per - cell);
    cell = Math.max(1, Math.min(cell, per - gap));
  }
  return { gap, cell, root };
}

/**
 * Every node of the tree grown whole in an order laid from a top: each leaf a row, top to bottom,
 * and each other node at the middle of its first and last leaf, in its level's column; a leaf's
 * tick cell at its room from the cell, where the panel keeps one.
 */
function layTree(
  scene: Scene,
  order: Order,
  top: number,
  row: number,
  columns: { gap: number; cell: number; root: number },
  s: Sizes,
  ticks: boolean,
): Map<string, LaidNode> {
  const t = s.tree;
  const nodes = scene.trees[order];
  const span = new Map<string, { first: number; last: number }>();
  let n = 0;
  for (const node of nodes.values())
    if (node.children.length === 0) span.set(node.id, { first: n, last: n++ });
  for (const node of [...nodes.values()].reverse()) {
    if (node.children.length === 0) continue;
    const first = span.get(node.children[0] as string)?.first ?? 0;
    const last = span.get(node.children.at(-1) as string)?.last ?? 0;
    span.set(node.id, { first, last });
  }
  const middle = (id: string): number => {
    const { first, last } = span.get(id) as { first: number; last: number };
    return top + ((first + last + 1) * row) / 2;
  };
  const { gap, cell, root } = columns;
  const tick = Math.min(t.tick, row - INSET);
  const thing = Math.min(t.thing, cell - INSET, row - INSET);
  const laid = new Map<string, LaidNode>();
  for (const node of nodes.values()) {
    const y = middle(node.id);
    if (node.id === ROOT) {
      const side = Math.min(root, row);
      const box = centred(s.edge + root / 2, y, side, side);
      const seen = centred(s.edge + root / 2, y, t.dot, t.dot);
      laid.set(node.id, { node, box, seen, y, stamp: null, tick: null });
      continue;
    }
    const x = s.edge + root + (node.depth - 1) * (gap + cell) + gap;
    const box: Box = { x, y: y - row / 2, width: cell, height: row };
    const own = thingOf(scene, node.branch.at(-1) as string);
    const wide = isTag(own) ? cell : thing;
    const { seen, stamp } = thingIn(own, x + cell / 2, y, wide, isTag(own) ? row - INSET : thing);
    const leaf = node.children.length === 0;
    laid.set(node.id, {
      node,
      box,
      seen,
      y,
      stamp,
      tick: leaf && ticks ? centred(x + cell + t.tickGap + tick / 2, y, tick, tick) : null,
    });
  }
  return laid;
}

/** The width of an option's things in its pill: a picture its side, a name tag as wide as a tag is. */
const thingsWide = (scene: Scene, option: Option, side: number): number => {
  const things = option.things ?? [];
  return (
    things.reduce(
      (sum, id) => sum + (isTag(thingOf(scene, id)) ? (side / TAG_HIGH) * TAG_WIDE : side),
      0,
    ) +
    Math.max(0, things.length - 1) * PILL_THING
  );
};

/**
 * The options as pills under a top, in centred lines: each as wide as its label and the things its
 * picture shows, at least the device's least, its type smaller where it would pass the panel. The
 * mode of coins lays its options so too.
 */
export function layOptions(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
): { laid: LaidOption[]; figures: Drawn[]; stamps: Stamp[]; bottom: number } {
  if (scene.options === null) return { laid: [], figures: [], stamps: [], bottom: top };
  const o = s.option;
  const room = width - 2 * s.edge;
  const pills = scene.options.map((option) => {
    const things = thingsWide(scene, option, o.thing);
    const beside = things > 0 ? PILL_LABEL + things : 0;
    const size = Math.min(o.size, (room - 2 * o.pad - beside) / Math.max(1, reckon(option.label)));
    const content = reckon(option.label) * size + beside;
    return { option, size, things, width: Math.min(room, Math.max(o.least, content + 2 * o.pad)) };
  });
  const lines: (typeof pills)[] = [];
  let used = 0;
  for (const pill of pills) {
    const line = lines.at(-1);
    if (line !== undefined && used + o.gap + pill.width <= room) {
      line.push(pill);
      used += o.gap + pill.width;
    } else {
      lines.push([pill]);
      used = pill.width;
    }
  }
  const laid: LaidOption[] = [];
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const first = top + o.above;
  lines.forEach((line, i) => {
    const total = line.reduce((sum, pill) => sum + pill.width, 0) + (line.length - 1) * o.gap;
    let x = (width - total) / 2;
    const y = first + i * (o.height + o.gap);
    for (const pill of line) {
      const box: Box = { x, y, width: pill.width, height: o.height };
      const labelWidth = reckon(pill.option.label) * pill.size;
      const beside = pill.things > 0 ? PILL_LABEL + pill.things : 0;
      const left = x + (pill.width - labelWidth - beside) / 2;
      const label = { x: left + labelWidth / 2, y: y + o.height / 2 };
      let at = left + labelWidth + PILL_LABEL;
      const things = (pill.option.things ?? []).map((id) => {
        const thing = thingOf(scene, id);
        const wide = isTag(thing) ? (o.thing / TAG_HIGH) * TAG_WIDE : o.thing;
        const { stamp } = thingIn(thing, at + wide / 2, y + o.height / 2, wide, o.thing);
        at += wide + PILL_THING;
        return stamp;
      });
      laid.push({ option: pill.option, box, size: pill.size, label, things });
      figures.push(
        rect("option", box.x, box.y, box.width, box.height, box.height / 2),
        words("option-face", label.x, label.y, pill.size, pill.option.label),
      );
      stamps.push(...things);
      x += pill.width + o.gap;
    }
  });
  return { laid, figures, stamps, bottom: first + lines.length * (o.height + o.gap) - o.gap };
}

/**
 * The panel of a scene of coins until its own layout: bare, at a width and the room above and
 * under all, with no part and nothing a tap acts on.
 */
export function unlaid(width: number, order: Order): Layout {
  const on = device(width);
  const s = SIZES[on];
  return {
    device: on,
    width,
    height: 2 * s.top,
    order,
    row: s.tree.row,
    tree: { x: s.edge, y: s.top, width: 0, height: 0 },
    gap: s.tree.gap,
    groups: [],
    nodes: new Map(),
    joined: new Map(),
    options: [],
    figures: [],
    stamps: [],
  };
}

/**
 * The panel laid for a scene of the mode of ways at a width, its tree in an order — the scene's
 * own where none is given.
 */
export function layout(scene: Scene, width: number, order: Order = scene.order): Layout {
  const on = device(width);
  const s = SIZES[on];
  const choices = layChoices(scene, width, s.top, s);
  const figures: Drawn[] = [...choices.figures];
  let top = choices.bottom;
  if (choices.groups.length > 0) {
    figures.push(rect("rule", s.edge, top + s.rule, width - 2 * s.edge, 1, 0));
    top += 2 * s.rule + 1;
  }
  const orders = ordersOf(scene);
  const kept = Math.max(...orders.map((o) => leaves(scene, scene.trees[o]).length));
  const row = rowOf(s, kept);
  const { joined: all } = waysOf(scene);
  // A leaf joined lays "=" in place of its tick cell: the panel keeps their room where one may be.
  const ticks = scene.ticks || (all.size > 0 && orders.includes("any"));
  const tickRoom = ticks ? s.tree.tickGap + Math.min(s.tree.tick, row - INSET) : 0;
  const columns = columnsOf(scene, width, s, tickRoom);
  const nodes = layTree(scene, order, top, row, columns, s, ticks);
  const joined = new Map([...all].filter(([leaf]) => nodes.has(leaf)));
  const treeWidth = columns.root + scene.depth * (columns.gap + columns.cell) + tickRoom;
  const tree: Box = { x: s.edge, y: top, width: treeWidth, height: kept * row };
  const options = layOptions(scene, width, top + kept * row, s);
  figures.push(...options.figures);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    order,
    row,
    tree,
    gap: columns.gap,
    groups: choices.groups,
    nodes,
    joined,
    options: options.laid,
    figures,
    stamps: [...choices.stamps, ...options.stamps],
  };
}
