// Where the panel of tree lays a scene of the mode of coins, in CSS pixels, from the scene and the
// width alone, top to bottom: the shelf, each good a picture standing on a plank with its price tag
// under it; the holders, side by side and in lines where they pass the width, each its frame — an
// open hand, a purse, a piggy bank, or none — with its label above where the scene gives one, its
// coins in balanced lines inside; the strip of coin kinds, one coin of each value; a hairline; the
// tray, a row of dashed slots in its frame, and under it, where the tray answers change counted on
// from the price, the room of each slot's count; and the options, pills as the mode of ways lays
// them, without those a lesson's step hides, whose room stays empty above the rows of the ways to
// pay a showing lays under them, and goes where those rows are none. Beside a table of the ways to
// pay the shelf, the holders, the strip and the tray, in two lines past four slots, keep to a
// column at its left, with the button that keeps the tray's payment under the tray, and the options
// lie under both; the button is not laid, nor its room, where the host takes a task's touches. No
// state moves anything: the tray has its slots from the start and a coin taken leaves its ring
// where it lay, so no coin moves under a mark. What a state lays — the rings, the coins in the
// tray, a guess, the choice — is coinsShown.ts's. Nothing here names the DOM.

import {
  type Coin,
  type Coins,
  coinPart,
  type Good,
  type Holder,
  type HolderLook,
  holderPart,
  kindPart,
} from "../../kinds/tree/coins.js";
import type { Scene } from "../../kinds/tree/kind.js";
import { kindsOf } from "../../kinds/tree/table.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { holderFigures } from "../holders.js";
import { circle, type Drawn, path, rect, words } from "../line/shapes.js";
import { thingFigures } from "../line/thing.js";
import { coinFigures } from "./coins.js";
import { type LaidOption, layOptions, SIZES } from "./layout.js";
import { type LaidTable, layTable, sharedWidth, TABLE_SIZES } from "./tableLayout.js";

/** The sizes of the panel of coins on a phone and on an iPad, in CSS px. */
export interface CoinSizes {
  /** How far the panel keeps what it lays from its sides, the room above and under all. */
  readonly edge: number;
  readonly top: number;
  /** The room between the shelf, the holders, the strip and the tray, and above and under the hairline. */
  readonly between: number;
  readonly rule: number;
  /**
   * A coin: the side of the largest disc, of 10 and more, and the part's box; the pitch of coins
   * side by side and of their lines.
   */
  readonly coin: number;
  readonly pitch: number;
  /**
   * A holder: the room its coins keep from its frame's body; the width of its clasp, rim or slot;
   * the type of its label; the room between two holders of a line and between two lines.
   */
  readonly holder: {
    readonly pad: number;
    readonly edge: number;
    readonly label: number;
    readonly gap: number;
    readonly lines: number;
  };
  /** A good: its picture, the room between two, the plank's height, its tag and the room above it. */
  readonly good: {
    readonly side: number;
    readonly gap: number;
    readonly plank: number;
    readonly tag: { readonly width: number; readonly height: number; readonly size: number };
    readonly tagGap: number;
  };
  /** The pitch of the strip's kinds. */
  readonly strip: number;
  /** The tray: a slot's side, their pitch, and the room inside its frame round them. */
  readonly tray: { readonly slot: number; readonly pitch: number; readonly pad: number };
  /** A slot's count, where the tray counts on from the price: its type and the room above it. */
  readonly count: { readonly size: number; readonly gap: number };
}

/**
 * The sizes of the lesson's brief: on a phone of 390 CSS px, whose panel is 298 wide, a coin 32 at
 * a pitch of 36, so a hand's six coins take 216 and a purse's line of seven 252; a good's picture
 * 44 with its tag 44 by 24; the strip's kinds 44 apart; the tray's slots 32 at 36, eight of them
 * 288; on an iPad, at the test host's 640, coins 48 at 54, the goods 64, the slots 48.
 */
export const COIN_SIZES: Readonly<Record<Device, CoinSizes>> = {
  phone: {
    edge: 4,
    top: 8,
    between: 12,
    rule: 8,
    coin: 32,
    pitch: 36,
    holder: { pad: 4, edge: 3, label: 12, gap: 8, lines: 8 },
    good: { side: 44, gap: 12, plank: 3, tag: { width: 44, height: 24, size: 15 }, tagGap: 4 },
    strip: 44,
    tray: { slot: 32, pitch: 36, pad: 3 },
    count: { size: 12, gap: 3 },
  },
  ipad: {
    edge: 8,
    top: 12,
    between: 16,
    rule: 12,
    coin: 48,
    pitch: 54,
    holder: { pad: 6, edge: 5, label: 16, gap: 12, lines: 12 },
    good: { side: 64, gap: 16, plank: 4, tag: { width: 64, height: 34, size: 21 }, tagGap: 6 },
    strip: 64,
    tray: { slot: 48, pitch: 54, pad: 4 },
    count: { size: 16, gap: 4 },
  },
};

/**
 * The fewest coins a line of a holder holds where holders stand side by side, or all of its coins
 * where it has fewer: the brief's four holders two by two, three coins a line.
 */
export const LEAST_LINE = 3;

/** A coin's disc is 96 of the 100 of its square at most, of 10 and more: its square to its disc's side. */
const STAMP = 100 / 96;

/** A coin of a holder: its part, `purse.3`, its holder and place from 1, its value, its box. */
export interface LaidCoin {
  readonly id: string;
  readonly holder: string;
  readonly place: number;
  readonly coin: Coin;
  readonly box: Box;
}

/**
 * A holder as it is laid: the holder, its part's box — its label and its frame —, its frame, the
 * frame's figures, which the shared look of holders paints, and its coins.
 */
export interface LaidHolder {
  readonly holder: Holder;
  readonly id: string;
  readonly box: Box;
  readonly frame: Box;
  readonly figures: readonly Drawn[];
  readonly coins: readonly LaidCoin[];
}

/** A good on the shelf: the good, its picture's box, the part `good-boat`, and its tag's, `tag-boat`. */
export interface LaidGood {
  readonly good: Good;
  readonly box: Box;
  readonly tag: Box;
}

/** A kind of the strip: its value, its part, `strip-5`, and its box. */
export interface LaidKind {
  readonly value: number;
  readonly id: string;
  readonly box: Box;
}

export interface CoinsLayout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly goods: readonly LaidGood[];
  readonly holders: readonly LaidHolder[];
  readonly strip: readonly LaidKind[];
  /** The tray, the part `tray`, and its slots, `tray.1` …; none where the scene has no tray. */
  readonly tray: Box | null;
  readonly slots: readonly Box[];
  /**
   * Where the tray answers change, counted on from the price, the box of each slot's count under
   * it; none else.
   */
  readonly counts: readonly Box[];
  /** The button that keeps the tray's payment, and the table of the ways to pay; none each else. */
  readonly keep: Box | null;
  readonly table: LaidTable | null;
  readonly options: readonly LaidOption[];
  /**
   * The rows of the ways to pay a showing lays under the options, each its coins' boxes, and the
   * box round each row; none while no showing lays them.
   */
  readonly ways: readonly (readonly Box[])[];
  readonly rows: readonly Box[];
  /** What no state changes: the shelf, the tags, the holders' labels, the hairline, the tray, the pills. */
  readonly figures: readonly Drawn[];
  /** The goods' pictures and the strip's coins, each in the square it is scaled to. */
  readonly stamps: readonly Stamp[];
}

/** A box of a width and height centred on a point. */
const centred = (cx: number, cy: number, width: number, height: number): Box => ({
  x: cx - width / 2,
  y: cy - height / 2,
  width,
  height,
});

/** The square a coin's figures are scaled to, about the middle of its box. */
export const coinStamp = (box: Box): Box =>
  centred(box.x + box.width / 2, box.y + box.height / 2, box.width * STAMP, box.height * STAMP);

/** A coin's figures in the square of its box, or the ring of a coin taken. */
export const coinAt = (coin: Coin, box: Box, taken = false): Stamp => ({
  look: "thing",
  box: coinStamp(box),
  figures: coinFigures(coin, taken),
});

/**
 * Lines of a count of things, at most so many a line, balanced, the longer first: twenty at seven a
 * line are 7, 7 and 6; eight are 4 and 4; seven at three, 3, 2 and 2.
 */
export function balanced(count: number, most: number): number[] {
  const lines = Math.ceil(count / Math.max(1, most));
  const base = Math.floor(count / lines);
  return Array.from({ length: lines }, (_, i) => base + (i < count % lines ? 1 : 0));
}

/** The room a frame's details take from the box of its coins on each side. */
interface Insets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

/**
 * How far in from the body's corner of a radius a coin's cell must start, on the side across, where
 * its cell keeps another room from the side along: a disc in the corner's curve keeps within it.
 */
function corner(radius: number, along: number, s: CoinSizes): number {
  const half = s.pitch / 2;
  const disc = s.coin / 2;
  const off = Math.max(0, radius - (along + half));
  const reach = Math.sqrt(Math.max(0, (radius - disc) * (radius - disc) - off * off));
  return Math.max(0, radius - half - reach);
}

/**
 * The room a holder's frame keeps round its coins, by the figures of `drawing/holders.ts` at a
 * width and height: a hand's fingers along its top and its thumb at its left; a purse's knobs and
 * clasp along its top; a piggy bank's ears and slot along its top, its legs along its bottom, its
 * snout at its right and its round body's corners. A holder with no frame keeps the pad alone.
 */
function insetsOf(look: HolderLook, w: number, h: number, s: CoinSizes): Insets {
  const { pad } = s.holder;
  const edge = Math.min(s.holder.edge, h / 4, w / 4);
  switch (look) {
    case "hand":
      return {
        top: Math.min(h / 4, w / 6) + pad,
        right: pad,
        bottom: pad,
        left: Math.min(w / 6, h / 3) / 2 + pad,
      };
    case "purse":
      return {
        top: 2 * Math.min(edge, h / 10, w / 10) + edge + pad,
        right: pad,
        bottom: pad,
        left: pad,
      };
    case "piggy": {
      const ear = Math.min(h / 6, w / 8);
      const leg = Math.min(h / 8, w / 8);
      const snout = Math.min(w / 10, h / 4);
      const radius = Math.min(h - ear - leg, w) / 2.5;
      const side = Math.max(pad, corner(radius, 2 * edge + pad, s), corner(radius, pad, s));
      return {
        top: ear + 2 * edge + pad,
        right: Math.max(1.2 * snout + pad, snout / 2 + side),
        bottom: leg + pad,
        left: side,
      };
    }
    case "none":
      return { top: pad, right: pad, bottom: pad, left: pad };
  }
}

/**
 * A frame's width and height round coins that take a width and height: the least whole sizes whose
 * insets, which grow with them, leave the coins their room.
 */
function frameOf(
  look: HolderLook,
  inner: { readonly width: number; readonly height: number },
  s: CoinSizes,
): { readonly width: number; readonly height: number; readonly insets: Insets } {
  let w = Math.ceil(inner.width);
  let h = Math.ceil(inner.height);
  let ins = insetsOf(look, w, h, s);
  const wide = (): number => Math.ceil(inner.width + ins.left + ins.right);
  const tall = (): number => Math.ceil(inner.height + ins.top + ins.bottom);
  // The insets grow far slower than the frame, so the sizes settle in a few rounds.
  while (wide() > w || tall() > h) {
    w = Math.max(w, wide());
    h = Math.max(h, tall());
    ins = insetsOf(look, w, h, s);
  }
  return { width: w, height: h, insets: ins };
}

/** A holder planned: its lines of coins and its frame's size. */
interface Planned {
  readonly holder: Holder;
  readonly lines: readonly number[];
  /** The most coins a line may hold, and the most a line holds once the lines are balanced. */
  readonly most: number;
  readonly across: number;
  readonly frame: ReturnType<typeof frameOf>;
}

/**
 * A holder's coins in the most a line whose frame keeps within a width; one a line where none
 * does, however narrow the width.
 */
function planHolder(holder: Holder, room: number, s: CoinSizes): Planned {
  let plan: Planned | undefined;
  for (let most = holder.coins.length; most >= 1; most--) {
    const lines = balanced(holder.coins.length, most);
    const across = Math.max(...lines);
    const frame = frameOf(
      holder.look,
      { width: across * s.pitch, height: lines.length * s.pitch },
      s,
    );
    plan = { holder, lines, most, across, frame };
    if (frame.width <= room) return plan;
  }
  return plan as Planned;
}

/**
 * How many holders stand side by side, and each one's plan: the most a line of the panel holds
 * where each holder still lays three coins a line, or all of its coins where it has fewer; one a
 * line where they do not.
 */
function planHolders(
  holders: readonly Holder[],
  room: number,
  s: CoinSizes,
): { per: number; plans: Planned[] } {
  for (let per = holders.length; per > 1; per--) {
    const share = (room - (per - 1) * s.holder.gap) / per;
    const plans = holders.map((holder) => planHolder(holder, share, s));
    const fits = (plan: Planned): boolean =>
      plan.frame.width <= share && plan.most >= Math.min(LEAST_LINE, plan.holder.coins.length);
    if (plans.every(fits)) return { per, plans };
  }
  return { per: 1, plans: holders.map((holder) => planHolder(holder, room, s)) };
}

/** Lines of things of a width each, centred, at most so many a line, balanced: each one's left edge. */
function centredLines(
  count: number,
  most: number,
  width: number,
  pitch: number,
  panel: number,
): { line: number; x: number }[] {
  return balanced(count, most).flatMap((inLine, line) => {
    const x0 = (panel - (inLine - 1) * pitch - width) / 2;
    return Array.from({ length: inLine }, (_, k) => ({ line, x: x0 + k * pitch }));
  });
}

/** The end of a tag its hole is in, of the tag's height; the price is centred in the rest. */
const TAG_END = 0.4;

/** The room a price keeps from both ends of the rest of its tag, together. */
const TAG_ROOM = 4;

/**
 * A price tag with no price: its left end cut at both corners, as a tag on a string is, and the
 * hole in that end, so the hole reads as the tag's and never as a sign before the price.
 */
function tagFigures({ x, y, width, height }: Box): Drawn[] {
  const [right, foot, cut] = [x + width, y + height, height / 3];
  const outline = `M${x + cut} ${y}L${right} ${y}L${right} ${foot}L${x + cut} ${foot}L${x} ${foot - cut}L${x} ${y + cut}Z`;
  return [path("tag", outline), circle("tag-hole", x + cut, y + height / 2, height / 12)];
}

/** The shelf from a top: each good its picture on a plank, its tag under it. Its foot. */
function layShelf(
  goods: readonly Good[],
  width: number,
  top: number,
  s: CoinSizes,
): { laid: LaidGood[]; figures: Drawn[]; stamps: Stamp[]; bottom: number } {
  const g = s.good;
  const cell = Math.max(g.side, g.tag.width);
  const pitch = cell + g.gap;
  const most = Math.max(1, Math.floor((width - 2 * s.edge + g.gap) / pitch));
  const tall = g.side + g.plank + g.tagGap + g.tag.height;
  const laid: LaidGood[] = [];
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const places = centredLines(goods.length, most, cell, pitch, width);
  places.forEach(({ line, x }, i) => {
    const good = goods[i] as Good;
    const y = top + line * (tall + s.holder.lines);
    const box: Box = { x: x + (cell - g.side) / 2, y, width: g.side, height: g.side };
    const tag: Box = {
      x: x + (cell - g.tag.width) / 2,
      y: y + g.side + g.plank + g.tagGap,
      width: g.tag.width,
      height: g.tag.height,
    };
    laid.push({ good, box, tag });
    stamps.push({ look: "thing", box, figures: thingFigures({ picture: good.picture }) });
    const price = String(good.price);
    const room = tag.width - TAG_END * tag.height - TAG_ROOM;
    figures.push(
      ...tagFigures(tag),
      words(
        "tag-face",
        tag.x + (tag.width + TAG_END * tag.height) / 2,
        tag.y + tag.height / 2,
        Math.min(g.tag.size, room / reckon(price)),
        price,
      ),
    );
  });
  // The plank of each line runs under its pictures, a little past the first and the last.
  const lines = new Set(places.map((p) => p.line));
  for (const line of lines) {
    const inLine = laid.filter((_, i) => places[i]?.line === line);
    const left = Math.min(...inLine.map((l) => l.box.x)) - g.gap / 2;
    const right = Math.max(...inLine.map((l) => l.box.x + l.box.width)) + g.gap / 2;
    const y = (inLine[0] as LaidGood).box.y + g.side;
    figures.push(
      rect(
        "shelf",
        Math.max(s.edge, left),
        y,
        Math.min(width - s.edge, right) - Math.max(s.edge, left),
        g.plank,
        g.plank / 2,
      ),
    );
  }
  const count = lines.size;
  return {
    laid,
    figures,
    stamps,
    bottom: count === 0 ? top : top + count * tall + (count - 1) * s.holder.lines,
  };
}

/**
 * The holders from a top, in centred lines: each its label over its frame, its coins in balanced
 * lines centred in the frame's room, the frames of a line along one top. Their foot.
 */
function layHolders(
  holders: readonly Holder[],
  width: number,
  top: number,
  s: CoinSizes,
): { laid: LaidHolder[]; figures: Drawn[]; bottom: number } {
  const h = s.holder;
  const room = width - 2 * s.edge;
  const { per, plans } = planHolders(holders, room, s);
  const laid: LaidHolder[] = [];
  const figures: Drawn[] = [];
  let y = top;
  // The lines of holders balanced, as a holder's lines of coins are: four three a line are 2 and 2.
  let first = 0;
  for (const inLine of balanced(plans.length, per)) {
    const line = plans.slice(first, first + inLine);
    first += inLine;
    const labelRow = line.some((p) => p.holder.label !== null) ? 1.5 * h.label : 0;
    const total = line.reduce((sum, p) => sum + p.frame.width, 0) + (line.length - 1) * h.gap;
    let x = (width - total) / 2;
    for (const p of line) {
      const { width: fw, height: fh, insets } = p.frame;
      const frame: Box = { x, y: y + labelRow, width: fw, height: fh };
      const inner = { width: p.across * s.pitch, height: p.lines.length * s.pitch };
      const x0 = frame.x + insets.left + (fw - insets.left - insets.right - inner.width) / 2;
      const y0 = frame.y + insets.top + (fh - insets.top - insets.bottom - inner.height) / 2;
      let place = 0;
      const coins = p.lines.flatMap((inLine, row) => {
        const from = x0 + ((p.across - inLine) * s.pitch) / 2;
        return Array.from({ length: inLine }, (_, k): LaidCoin => {
          place++;
          return {
            id: coinPart(p.holder.id, place),
            holder: p.holder.id,
            place,
            coin: p.holder.coins[place - 1] as Coin,
            box: centred(from + (k + 0.5) * s.pitch, y0 + (row + 0.5) * s.pitch, s.coin, s.coin),
          };
        });
      });
      const label = p.holder.label;
      if (label !== null) {
        // A bold label runs a little wider than reckoned: it keeps a tenth of the frame spare.
        const size = Math.min(h.label, (0.9 * fw) / Math.max(1, reckon(label)));
        figures.push(words("holder-label", x + fw / 2, y + 0.75 * h.label, size, label));
      }
      laid.push({
        holder: p.holder,
        id: holderPart(p.holder.id),
        box: { x, y, width: fw, height: labelRow + fh },
        frame,
        figures:
          p.holder.look === "none"
            ? []
            : holderFigures(p.holder.look, frame, { edge: h.edge, trunk: 0 }),
        coins,
      });
      x += fw + h.gap;
    }
    y += labelRow + Math.max(...line.map((p) => p.frame.height)) + h.lines;
  }
  return { laid, figures, bottom: plans.length === 0 ? top : y - h.lines };
}

/**
 * Coins in a row at a pitch, within a room: at their own size and pitch where the room holds them,
 * else closer, to the pitch of coins side by side, and then closer and smaller alike. A panel of any
 * width holds the whole row, and nothing jumps as it narrows: a sheet drawn back on a phone lays the
 * panel narrower than the sheet's own width.
 */
function rowOfCoins(
  count: number,
  room: number,
  size: { readonly coin: number; readonly pitch: number; readonly least: number },
): { readonly coin: number; readonly pitch: number; readonly across: number } {
  const { coin, pitch, least } = size;
  const gaps = Math.max(0, count - 1);
  const across = (p: number, side: number): number => gaps * p + side;
  if (across(pitch, coin) <= room) return { coin, pitch, across: across(pitch, coin) };
  if (across(least, coin) <= room) return { coin, pitch: (room - coin) / gaps, across: room };
  const share = room / across(least, coin);
  return { coin: coin * share, pitch: least * share, across: room };
}

/** The strip's kinds from a top, a coin of each value in a centred row within the panel. Its foot. */
function layStrip(
  strip: readonly number[],
  width: number,
  top: number,
  s: CoinSizes,
): { laid: LaidKind[]; stamps: Stamp[]; bottom: number } {
  const row = rowOfCoins(strip.length, width - 2 * s.edge, {
    coin: s.coin,
    pitch: s.strip,
    least: s.pitch,
  });
  const left = (width - row.across) / 2;
  const laid = strip.map(
    (value, i): LaidKind => ({
      value,
      id: kindPart(value),
      box: { x: left + i * row.pitch, y: top, width: row.coin, height: row.coin },
    }),
  );
  return {
    laid,
    stamps: laid.map((k) => coinAt(k.value, k.box)),
    bottom: strip.length === 0 ? top : top + row.coin,
  };
}

/** The most slots a tray beside a table lays in one line: past them it lays two, whatever the width. */
const TRAY_LINE = 4;

/**
 * The tray from a top: its slots, dashed rings, at most so many a line, the lines from one left
 * edge, in its frame, which keeps within the panel's edge. Its foot, and how much of their own size
 * the slots are laid at.
 */
function layTray(
  slots: number,
  most: number,
  width: number,
  top: number,
  s: CoinSizes,
): { frame: Box; slots: Box[]; figures: Drawn[]; bottom: number; share: number } {
  const t = s.tray;
  const {
    coin: slot,
    pitch,
    across,
  } = rowOfCoins(most, width - 2 * (s.edge + t.pad), {
    coin: t.slot,
    pitch: t.pitch,
    least: t.pitch,
  });
  const left = (width - across) / 2;
  const boxes = Array.from(
    { length: slots },
    (_, i): Box => ({
      x: left + (i % most) * pitch,
      y: top + t.pad + Math.floor(i / most) * pitch,
      width: slot,
      height: slot,
    }),
  );
  const wide = across + 2 * t.pad;
  const lines = Math.ceil(slots / most);
  const frame: Box = {
    x: (width - wide) / 2,
    y: top,
    width: wide,
    height: (lines - 1) * pitch + slot + 2 * t.pad,
  };
  return {
    share: slot / t.slot,
    frame,
    slots: boxes,
    figures: [
      rect("tray", frame.x, frame.y, frame.width, frame.height, slot / 2 + t.pad),
      ...boxes.map((b) => circle("slot", b.x + b.width / 2, b.y + b.height / 2, b.width / 2 - 1)),
    ],
    bottom: frame.y + frame.height,
  };
}

/**
 * The rows of the ways to pay from a top, under the options: each its coins at the tray's sizes in
 * a centred row, closer and smaller where a row would pass the panel's edge, the rows apart enough
 * that a ring round one keeps clear of the next. Their boxes and foot.
 */
function layWays(
  counts: readonly number[],
  width: number,
  top: number,
  s: CoinSizes,
): { ways: Box[][]; rows: Box[]; bottom: number } {
  const t = s.tray;
  const ways: Box[][] = [];
  const rows: Box[] = [];
  let y = top + s.between;
  for (const count of counts) {
    const pitch = Math.min(t.pitch, (width - 2 * s.edge - 2 * t.pad) / count);
    const side = (pitch * t.slot) / t.pitch;
    const across = (count - 1) * pitch + side;
    const left = (width - across) / 2;
    ways.push(
      Array.from({ length: count }, (_, i) => ({
        x: left + i * pitch,
        y,
        width: side,
        height: side,
      })),
    );
    rows.push({
      x: left - t.pad,
      y: y - t.pad,
      width: across + 2 * t.pad,
      height: side + 2 * t.pad,
    });
    y += side + 2 * t.pad + s.holder.lines;
  }
  return { ways, rows, bottom: counts.length === 0 ? top : y - s.holder.lines - t.pad };
}

const NONE: Coins = { holders: [], goods: [], strip: null, tray: null, table: null };

/**
 * The price the tray counts on from: a goal of change on a scene that plays take with a tray, whose
 * coins, added to the price, answer it; null on any other scene.
 */
export const countsFrom = (scene: Scene): number | null =>
  scene.goal?.coins === "change" && scene.take && scene.coins?.tray != null
    ? scene.goal.price
    : null;

/**
 * The panel laid for a scene of the mode of coins at a width, with room under the options for the
 * rows of the ways to pay a showing lays, each of so many coins: the panel grows at its foot alone,
 * so no part moves. The options a lesson's step hides, by `hidden`, are not laid, nor, where
 * `hosted`, the button that keeps the tray's payment.
 */
export function coinsLayout(
  scene: Scene,
  width: number,
  rows: readonly number[] = [],
  hidden: readonly string[] = [],
  hosted = false,
): CoinsLayout {
  const on = device(width);
  const s = COIN_SIZES[on];
  const coins = scene.coins ?? NONE;
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const beside = TABLE_SIZES[on];
  const at =
    coins.table === null ? null : sharedWidth(width, kindsOf(coins).length, s.edge, beside);
  // Everything but the table and the options keeps to the column at the table's left.
  const column = at?.coins ?? width;
  let y = s.top;
  // Each part laid from the foot of the one above, with the room between them.
  const next = (bottom: number, laid: boolean): void => {
    if (laid) y = bottom + s.between;
  };
  const shelf = layShelf(coins.goods, column, y, s);
  figures.push(...shelf.figures);
  stamps.push(...shelf.stamps);
  next(shelf.bottom, shelf.laid.length > 0);
  const holders = layHolders(coins.holders, column, y, s);
  figures.push(...holders.figures);
  next(holders.bottom, holders.laid.length > 0);
  const strip = layStrip(coins.strip ?? [], column, y, s);
  stamps.push(...strip.stamps);
  next(strip.bottom, strip.laid.length > 0);
  let tray: ReturnType<typeof layTray> | null = null;
  // A count is written as much smaller as its slot, so that it keeps clear of the next one.
  let count = 0;
  let keep: Box | null = null;
  if (coins.tray !== null) {
    if (y > s.top) {
      y -= s.between;
      figures.push(rect("rule", s.edge, y + s.rule, column - 2 * s.edge, 1, 0));
      y += 2 * s.rule + 1;
    }
    const most =
      coins.table === null || coins.tray <= TRAY_LINE ? coins.tray : Math.ceil(coins.tray / 2);
    tray = layTray(coins.tray, most, column, y, s);
    figures.push(...tray.figures);
    y = tray.bottom;
    // The counts' row stands from the start, so the options keep their place as the tray fills.
    count = s.count.size * tray.share;
    if (countsFrom(scene) !== null) y += s.count.gap + count;
    if (scene.keep && !hosted) {
      const { height, above } = beside.button;
      const wide = Math.min(beside.button.width, column - 2 * s.edge);
      keep = { x: (column - wide) / 2, y: y + above, width: wide, height };
      y += above + height;
    }
  } else if (y > s.top) {
    y -= s.between;
  }
  const table = at === null ? null : layTable(coins, coins.table ?? 0, at, s.top, beside);
  if (table !== null) {
    figures.push(...table.figures);
    stamps.push(...table.laid.heads.map(({ kind, box }) => coinAt(kind, box)));
    y = Math.max(y, table.bottom);
  }
  const options = layOptions(scene, width, y, SIZES[on], hidden, rows.length > 0);
  figures.push(...options.figures);
  const ways = layWays(rows, width, options.bottom, s);
  return {
    device: on,
    width,
    height: ways.bottom + s.top,
    goods: shelf.laid,
    holders: holders.laid,
    strip: strip.laid,
    tray: tray?.frame ?? null,
    slots: tray?.slots ?? [],
    counts:
      tray === null || countsFrom(scene) === null
        ? []
        : tray.slots.map((b) => ({
            x: b.x,
            y: tray.bottom + s.count.gap,
            width: b.width,
            height: count,
          })),
    keep,
    table: table?.laid ?? null,
    options: options.laid,
    ways: ways.ways,
    rows: ways.rows,
    figures,
    stamps,
  };
}
