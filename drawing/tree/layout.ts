// Where the panel of tree lays a scene of the mode of ways, in CSS pixels, from the scene, the width
// and the order its tree is laid in, top to bottom: the choices — each level a group, its label
// over its things in a row, or the one group —, side by side in centred lines; a hairline; the tree
// laid from left to right, the root a dot at the left edge, each level a column, a row kept for
// every leaf of the tree grown as far as the scene's moves may grow it — whole, but where they leave
// some of it undrawn —, so that growing a node lays its children where they stay and no node moves
// under a mark; a tick cell beside each leaf where the scene asks one, or where a
// leaf may be joined, the "=" in its place; and the options, pills in centred lines, each with the
// things its picture shows. A map's roads lay no choices: the places stand in the tree's columns.
// What a state lays — the nodes grown and laid, the branches, the option chosen — is shown.ts's.
// An option a lesson's step hides is not laid, its room left empty, and the options' last lines
// hidden whole take none where nothing lies under them, so the panel grows at its bottom alone.
// Nothing here names the DOM.

import type { Scene } from "../../kinds/tree/kind.js";
import { hiddenOptions } from "../../kinds/tree/parts.js";
import {
  choicePart,
  choicesOf,
  drawable,
  type Node,
  type Option,
  type Order,
  optionPart,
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
   * type of a group's label and of a friend's name under its picture, the room between two groups
   * of a line, the least it narrows to on a panel too narrow for them in one line, and the room
   * between two lines.
   */
  readonly choice: {
    readonly thing: number;
    readonly pitch: number;
    readonly tag: number;
    readonly label: number;
    readonly name: number;
    readonly between: number;
    readonly leastBetween: number;
    readonly lines: number;
  };
  /**
   * The tree: a node's cell, wider where a thing is a name tag, and its thing; the spine's gap, and
   * the least it narrows to on a narrow panel; the rows; the root's dot within its target; a tick
   * cell and its room from its leaf; and, on an iPad, the heights the rows narrow to keep within a
   * tree laid whole and one the scene's moves leave partly undrawn, which stands low so that the
   * statement over the panel stays in sight, never closer than a phone's rows, null where the rows
   * keep their pitch.
   */
  readonly tree: {
    readonly cell: number;
    readonly tagCell: number;
    readonly thing: number;
    readonly gap: number;
    readonly leastGap: number;
    readonly row: number;
    readonly tall: number | null;
    readonly low: number | null;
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
    choice: {
      thing: 24,
      pitch: 28,
      tag: 48,
      label: 12,
      name: 9,
      between: 16,
      leastBetween: 6,
      lines: 8,
    },
    tree: {
      cell: 40,
      tagCell: 48,
      thing: 28,
      gap: 24,
      leastGap: 8,
      row: 32,
      tall: null,
      low: null,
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
    choice: {
      thing: 36,
      pitch: 44,
      tag: 72,
      label: 16,
      name: 12,
      between: 24,
      leastBetween: 9,
      lines: 12,
    },
    tree: {
      cell: 64,
      tagCell: 76,
      thing: 44,
      gap: 48,
      leastGap: 12,
      row: 52,
      tall: 640,
      low: 288,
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

/** The least share of its size a group of the choices is laid at to keep the groups in one line. */
const LEAST_SHARE = 0.82;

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
  /** Whether every node of the tree has its place, none left out as never drawn. */
  readonly whole: boolean;
  readonly groups: readonly LaidGroup[];
  /**
   * Every node of the tree in the order that the scene's moves may draw, or of the tree grown whole,
   * top to bottom, each before its children.
   */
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
export const inWays = (scene: Pick<Scene, "coins" | "choices" | "matches" | "cases">): boolean =>
  [scene.coins, scene.choices, scene.matches, scene.cases].every((mode) => mode === null);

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

/**
 * How groups of the choices of such widths stand in one line of a room: the room between two, the
 * device's or as much less as the line needs, to its least, then all of them a share smaller, to the
 * least share; null where not even so. A line saved leaves the sheet, which stands whole on a phone
 * by its height, that much less to be drawn back.
 */
function inOneLine(
  widths: readonly number[],
  room: number,
  c: Sizes["choice"],
): { readonly between: number; readonly share: number } | null {
  const gaps = Math.max(1, widths.length - 1);
  const sum = widths.reduce((total, w) => total + w, 0);
  const between = Math.min(c.between, (room - sum) / gaps);
  if (between >= c.leastBetween) return { between, share: 1 };
  const share = (room - (widths.length - 1) * c.leastBetween) / sum;
  return share >= LEAST_SHARE ? { between: c.leastBetween, share: Math.min(1, share) } : null;
}

/**
 * The choices from a top, in centred lines of groups: each group's label over its things in a row,
 * a picture at the device's pitch and a name tag as wide as the tag, a friend's name under its
 * picture where a thing of the line has one; all in one line where they stand so closer and a little
 * smaller, and a group's things closer and smaller where the group alone would pass the panel. The
 * foot of what they take; the top where none.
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
  const sized = choicesOf(scene).map((g, i) => {
    const pitches = g.things.map((id) => (isTag(thingOf(scene, id)) ? c.tag + INSET : c.pitch));
    const across = pitches.reduce((sum, p) => sum + p, 0);
    const size = g.label === null ? c.label : Math.min(c.label, room / reckon(g.label));
    const named = g.things.some((id) => {
      const thing = thingOf(scene, id);
      return "picture" in thing && thing.name !== undefined;
    });
    const labelWidth = g.label === null ? 0 : reckon(g.label) * size;
    return { ...g, n: i + 1, pitches, across, size, named, wide: Math.max(across, labelWidth) };
  });
  const one = inOneLine(
    sized.map((p) => p.wide),
    room,
    c,
  );
  const between = one?.between ?? c.between;
  const planned = sized.map((p) => {
    // In one line a group shrinks whole, its label too; in lines, its things alone where they pass.
    const share = one?.share ?? Math.min(1, room / p.across);
    return {
      ...p,
      share,
      size: p.size * (one?.share ?? 1),
      pitches: p.pitches.map((pitch) => pitch * share),
      width: one === null ? Math.min(room, p.wide) : p.wide * one.share,
    };
  });
  const lines: (typeof planned)[] = [];
  let used = 0;
  for (const p of planned) {
    const line = lines.at(-1);
    if (line !== undefined && (one !== null || used + between + p.width <= room)) {
      line.push(p);
      used += between + p.width;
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
    const total = line.reduce((sum, p) => sum + p.width, 0) + (line.length - 1) * between;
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
        const wide = (isTag(thing) ? c.tag : c.thing) * p.share;
        const high = c.thing * p.share;
        const { stamp } = thingIn(thing, cell.x + pitch / 2, cell.y + slot / 2, wide, high);
        stamps.push(stamp);
        if ("picture" in thing && thing.name !== undefined) {
          figures.push(
            words(
              "thing-name",
              cell.x + pitch / 2,
              cell.y + slot + 0.7 * c.name,
              c.name * p.share,
              thing.name,
            ),
          );
        }
        return { id: choicePart(p.id, id), thing: id, box: cell };
      });
      if (p.label !== null) {
        figures.push(words("group-label", x + p.width / 2, y + 0.75 * c.label, p.size, p.label));
      }
      groups.push({ id: p.id, n: p.n, label: p.label, box, things });
      x += p.width + between;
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

/**
 * The rows' pitch for a count of rows kept: the device's, or on an iPad what keeps the tree within
 * its height, that of a tree laid whole or the lower one of a tree partly undrawn.
 */
export function rowOf(s: Sizes, rows: number, whole = true): number {
  const t = s.tree;
  const height = whole ? t.tall : t.low;
  if (height === null) return t.row;
  return Math.max(LEAST_ROW, Math.min(t.row, Math.floor(height / Math.max(1, rows))));
}

/** The nodes laid of a tree, each with the children laid: all, or those the nodes that may stand grown grow. */
type Laying = ReadonlyMap<string, { readonly node: Node; readonly children: readonly string[] }>;

function layingOf(nodes: ReadonlyMap<string, Node>, may: ReadonlySet<string> | null): Laying {
  const grows = (id: string | null) => id === null || may === null || may.has(id);
  return new Map(
    [...nodes.values()]
      .filter((node) => grows(node.parent))
      .map((node) => [node.id, { node, children: grows(node.id) ? node.children : [] }] as const),
  );
}

/** How many rows a tree takes: one for each node with no child laid. */
const rowsOf = (laying: Laying): number =>
  [...laying.values()].filter(({ children }) => children.length === 0).length;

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
 * Every node laid of a tree from a top: each with no child laid a row, top to bottom, and each
 * other node at the middle of its first and last row, in its level's column; a leaf's tick cell at
 * its room from the cell, where the panel keeps one.
 */
function layTree(
  scene: Scene,
  nodes: Laying,
  top: number,
  row: number,
  columns: { gap: number; cell: number; root: number },
  s: Sizes,
  ticks: boolean,
): Map<string, LaidNode> {
  const t = s.tree;
  const span = new Map<string, { first: number; last: number }>();
  let n = 0;
  for (const { node, children } of nodes.values())
    if (children.length === 0) span.set(node.id, { first: n, last: n++ });
  for (const { node, children } of [...nodes.values()].reverse()) {
    if (children.length === 0) continue;
    const first = span.get(children[0] as string)?.first ?? 0;
    const last = span.get(children.at(-1) as string)?.last ?? 0;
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
  for (const { node } of nodes.values()) {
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
 * mode of coins lays its options so too. An option `hidden` names, by its part, is not laid, its
 * room left empty; the foot is that of the last line with an option laid — the top itself where
 * none is —, or of every line where `kept`, as something shown lies under them.
 */
export function layOptions(
  scene: Scene,
  width: number,
  top: number,
  s: Sizes,
  hidden: readonly string[] = [],
  kept = false,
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
  const gone = hiddenOptions(scene, hidden);
  const laid: LaidOption[] = [];
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const first = top + o.above;
  let bottom = top;
  lines.forEach((line, i) => {
    const total = line.reduce((sum, pill) => sum + pill.width, 0) + (line.length - 1) * o.gap;
    let x = (width - total) / 2;
    const y = first + i * (o.height + o.gap);
    for (const pill of line) {
      if (gone.has(optionPart(pill.option.id))) {
        x += pill.width + o.gap;
        continue;
      }
      bottom = y + o.height;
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
  const all = first + lines.length * (o.height + o.gap) - o.gap;
  return { laid, figures, stamps, bottom: kept ? all : bottom };
}

/**
 * The panel laid for a scene of the mode of ways at a width, its tree in an order — the scene's
 * own where none is given —, without the options a lesson's step hides, by `hidden`; the tree laid
 * by what the scene's moves may draw of it, or whole where `whole`, as a showing lays it.
 */
export function layout(
  scene: Scene,
  width: number,
  order: Order = scene.order,
  hidden: readonly string[] = [],
  whole = false,
): Layout {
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
  const may = whole ? null : drawable(scene);
  const kept = Math.max(...orders.map((o) => rowsOf(layingOf(scene.trees[o], may))));
  const row = rowOf(s, kept, may === null);
  const { joined: all } = waysOf(scene);
  // A leaf joined lays "=" in place of its tick cell: the panel keeps their room where one may be.
  const ticks = scene.ticks || (all.size > 0 && orders.includes("any"));
  const tickRoom = ticks ? s.tree.tickGap + Math.min(s.tree.tick, row - INSET) : 0;
  const columns = columnsOf(scene, width, s, tickRoom);
  const nodes = layTree(scene, layingOf(scene.trees[order], may), top, row, columns, s, ticks);
  const joined = new Map([...all].filter(([leaf]) => nodes.has(leaf)));
  const treeWidth = columns.root + scene.depth * (columns.gap + columns.cell) + tickRoom;
  const tree: Box = { x: s.edge, y: top, width: treeWidth, height: kept * row };
  const options = layOptions(scene, width, top + kept * row, s, hidden);
  figures.push(...options.figures);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    order,
    row,
    tree,
    gap: columns.gap,
    whole: may === null,
    groups: choices.groups,
    nodes,
    joined,
    options: options.laid,
    figures,
    stamps: [...choices.stamps, ...options.stamps],
  };
}
