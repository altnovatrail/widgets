// Where the panel of bars lays a scene of the mode of rows, in CSS pixels, from the scene, the
// width and the counts of a state: top down, a row for each group, or for each kind where the
// scene's rows are by kind, its holder's small figure and its label in a column at its left, its
// things side by side, every row breaking into lines alike so that a thing of one row stands over
// its pair in the next; aligned rows in the same columns from the left, rows in bands so too, ten
// things a line, each band the next line of every row that reaches it under a dashed hairline, its
// row's label again and lighter; a spread row's things spread over its span of the width; a pack of
// ten as a box five places wide, its ten small in two rows of five, a group's packs before its
// ones, so that a pack starts a line or its half, or, in bands, two places wide, the packs in the
// first band and every row's ones in the next; a thing that came past what the scene gives its
// group in the tint of how it came, added or moved, and the places things have left as faint rings,
// but for a kind in packs; a group standing for copies with room for the words "5 boxes" under it; in rows by kind a
// stroke under each group's run with its label; a line in the marks' violet between the two things
// of each pair a state joins, under their pictures; a group with a line of its own in lines of so
// many on either device, and pack's boxes as frames round its lines, the things packed so far
// written at a line's end; a plate things are dealt onto as wide as the row it takes; under the
// rows the buttons that add, deal, pack or pass a year, the room of the time the years reach
// between the two of year, and the options as pills — in one line with the buttons where the scene
// deals or packs and they fit. What a state chooses is shown.ts's. Nothing here names the DOM.

import {
  boxesOf,
  type Counts,
  countsOf,
  mostRounds,
  type Standing,
  standing,
  totalOf,
  yearsRange,
} from "../../kinds/bars/counts.js";
import { choosing } from "../../kinds/bars/kind.js";
import { hidesRounds, hidesYears } from "../../kinds/bars/parts.js";
import type { Group, Scene, Thing } from "../../kinds/bars/scene.js";
import { packOf, thingPart } from "../../kinds/bars/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround } from "../frame.js";
import { type Holder, holderFigures } from "../holders.js";
import { circle, type Drawn, ellipse, path, rect, words } from "../line/shapes.js";
import {
  type ButtonMove,
  buttonFigures,
  buttonId,
  type Came,
  type Figure,
  type LaidBox,
  type LaidButton,
  type LaidGroup,
  type LaidPlace,
  type LaidRow,
  type LaidThing,
  type Layout,
  layout,
  optionsUnder,
  packFigures,
  pictureFigure,
  SIZES,
  type Spare,
  spareIn,
  targetsOf,
} from "./layout.js";

/** The sizes of the rows on a phone and on an iPad, in CSS px; the buttons and options are SIZES'. */
export interface RowSizes {
  /** How far the rows keep from the panel's sides, and the room above and under all. */
  readonly edge: number;
  readonly top: number;
  /** The column at a row's left that holds its holder's figure and its label. */
  readonly column: number;
  /** A thing's picture, the pitch of things side by side, and how many a line holds. */
  readonly thing: number;
  readonly pitch: number;
  readonly perLine: number;
  /** From a line of things to the next, within a row and from a row to the next. */
  readonly row: number;
  /** The room between a row's things and its box. */
  readonly pad: number;
  /** A holder's figure where a label is written under it, and the label's type. */
  readonly holder: number;
  readonly label: number;
  /** A group's run in a row by kind: the room between the things and its stroke, its label's type. */
  readonly run: { readonly gap: number; readonly size: number };
  /** The words of a group's copies under its things: their type, and the room they take there. */
  readonly copies: { readonly size: number; readonly height: number };
}

/**
 * The brief's sizes: on a phone, whose panel is 298 wide, the label's column 36, up to ten things
 * in a line at a pitch of 26, each 24 by 24, the lines 40 apart; on an iPad, at the test host's
 * 640, up to twenty in a line at a pitch of 30, things 28.
 */
export const ROW_SIZES: Readonly<Record<Device, RowSizes>> = {
  phone: {
    edge: 1,
    top: 8,
    column: 36,
    thing: 24,
    pitch: 26,
    perLine: 10,
    row: 40,
    pad: 4,
    holder: 18,
    label: 10,
    run: { gap: 3, size: 9 },
    copies: { size: 13, height: 18 },
  },
  ipad: {
    edge: 2,
    top: 12,
    column: 36,
    thing: 28,
    pitch: 30,
    perLine: 20,
    row: 48,
    pad: 4,
    holder: 20,
    label: 12,
    run: { gap: 3, size: 10 },
    copies: { size: 16, height: 22 },
  },
};

/**
 * The sizes of rows in bands: a line holds ten things on an iPad too, larger and further apart, so
 * that a band is a ten on either; and the room a band keeps past the one before it.
 */
const BAND_SIZES: Readonly<Record<Device, RowSizes & { readonly apart: number }>> = {
  phone: { ...ROW_SIZES.phone, apart: 8 },
  ipad: {
    ...ROW_SIZES.ipad,
    column: 52,
    thing: 36,
    pitch: 44,
    perLine: 10,
    row: 46,
    apart: 14,
  },
};

/**
 * The sizes of rows where a group has a line of its own: ten things a line at most on an iPad too,
 * larger, the lines closer, so that a line a box frames stands clear of the next and four of them
 * lie on a phone with the buttons under them; the room past a group of several lines, or before
 * one; and past the lines the column of the things packed so far, with its type's size.
 */
const LINE_SIZES: Readonly<
  Record<
    Device,
    RowSizes & {
      readonly apart: number;
      readonly tally: { readonly width: number; readonly size: number };
    }
  >
> = {
  phone: { ...ROW_SIZES.phone, row: 36, apart: 6, tally: { width: 30, size: 15 } },
  ipad: {
    ...ROW_SIZES.ipad,
    column: 52,
    thing: 36,
    pitch: 44,
    perLine: 10,
    row: 48,
    apart: 8,
    tally: { width: 40, size: 19 },
  },
};

/** Whether a group of the scene lies in lines of its own. */
const inLines = (scene: Scene): boolean => scene.groups.some((group) => group.line !== null);

/** The stroke under a group's run in a row by kind: its height, and how far in from the run's ends. */
const RUN = { height: 1.5, inset: 2 };

/**
 * The time the years reach, written between the buttons of year: its type, and the room it takes,
 * the longest, "22 года назад", within it as the widest of the devices' faces writes it.
 */
export const TIME: Readonly<
  Record<Device, { readonly size: number; readonly width: number; readonly line: number }>
> = {
  phone: { size: 14, width: 154, line: 20 },
  ipad: { size: 17, width: 186, line: 24 },
};

/** How wide the button that takes a box back is, beside pack's: a sign alone. */
const UNDO_WIDTH: Readonly<Record<Device, number>> = { phone: 32, ipad: 44 };

/** A place left is a ring of this part of a thing's side across. */
const LEFT_RING = 0.42;

/** The places a pack of ten takes in a row: half a phone's line, a quarter of an iPad's. */
export const PACK_PLACES = 5;

/** The places a pack of ten takes in bands: a fifth of a line. */
const BAND_PACK = 2;

/** How a kind in packs of ten lies in its row. */
interface Packing {
  /** The places a pack takes. */
  readonly wide: number;
  /** The place the ones start at in every row, in bands; null where they follow the packs. */
  readonly ones: number | null;
}

/**
 * How the packs of ten lie: five places wide, the ones after them; or, in bands, two places wide,
 * the ones of every row in the band under the most packs a row holds now, is given or grows to, so
 * that packs stand over packs and ones over ones.
 */
function packingOf(scene: Scene, counts: Counts): Packing {
  if (scene.rows !== "bands") return { wide: PACK_PLACES, ones: null };
  const { on } = yearsRange(scene);
  const most = Math.max(
    0,
    ...counts.flatMap(([id, kinds]) =>
      kinds
        .filter(([thing]) => packed(scene, thing))
        .map(([thing, n]) => {
          const given = givenOf(
            scene.groups.find((g) => g.id === id),
            thing,
          );
          return Math.floor(Math.max(n, given + on) / packOf);
        }),
    ),
  );
  const { perLine } = BAND_SIZES.phone;
  return {
    wide: BAND_PACK,
    ones: Math.max(1, Math.ceil((most * BAND_PACK) / perLine)) * perLine,
  };
}

/** The places a thing as it stands takes in a row. */
const placesOf = (st: Standing, packing: Packing): number => (st.ten ? packing.wide : 1);

/** Whether a kind lies in packs of ten, which keeps no tint of how it came and no ring of a place. */
const packed = (scene: Scene, thing: string): boolean => scene.things.get(thing)?.packs === true;

/** Whether a scene lays the mode of rows, which this module lays. */
export const inRows = (scene: Scene): boolean => scene.rows !== null;

/** How many of a kind the scene gives a group. */
const givenOf = (group: Group | undefined, thing: string): number =>
  group?.items.find(([id]) => id === thing)?.[1] ?? 0;

/** How many things the scene gives a group, of every kind. */
const givenTotal = (group: Group): number => group.items.reduce((sum, [, n]) => sum + n, 0);

/** The places so many of a kind take, its packs of ten as they lie. */
const placesFor = (scene: Scene, thing: string, n: number, packing: Packing): number =>
  packed(scene, thing) ? (packing.ones ?? Math.floor(n / packOf) * packing.wide) + (n % packOf) : n;

/** The places what the scene gives a group takes. */
const givenPlaces = (scene: Scene, group: Group, packing: Packing): number =>
  group.items.reduce((sum, [thing, n]) => sum + placesFor(scene, thing, n, packing), 0);

/**
 * The most places an age in packs of ten takes over the years the scene lets pass: its ones take
 * more than the pack they make at the next ten, so a row laid by its things alone would move the
 * buttons down and up again under the finger that taps the years. An age in ones only grows, and
 * the scene's room keeps its lines.
 */
function agedPlaces(scene: Scene, group: Group, packing: Packing): number {
  const [thing, age] = group.items[0] ?? ["", 0];
  if (scene.year === null || !packed(scene, thing)) return 0;
  const { back, on } = yearsRange(scene);
  const ages = Array.from({ length: on - back + 1 }, (_, i) => age + back + i);
  return Math.max(...ages.map((n) => placesFor(scene, thing, n, packing)));
}

/** How many of each kind a group holds fewer than the scene gives it, by group, then by kind. */
function goneOf(scene: Scene, counts: Counts): Map<string, Map<string, number>> {
  const gone = new Map<string, Map<string, number>>();
  for (const [id, kinds] of counts) {
    const group = scene.groups.find((g) => g.id === id);
    const fewer = new Map<string, number>();
    for (const [thing, n] of kinds) {
      if (packed(scene, thing)) continue;
      const less = givenOf(group, thing) - n;
      if (less > 0) fewer.set(thing, less);
    }
    gone.set(id, fewer);
  }
  return gone;
}

/**
 * The groups a way of move leads from to a group; on a scene that adds nothing, every group a chain
 * of ways leads from, nearest first, as ways in a chain pass things on through a group.
 */
function feeding(scene: Scene, group: string): string[] {
  const from = [group];
  for (let k = 0; k < from.length && (k === 0 || scene.adds.length === 0); k++) {
    for (const way of scene.ways) {
      if (way.to === from[k] && !from.includes(way.from)) from.push(way.from);
    }
  }
  return from.slice(1);
}

/**
 * How each thing that stands past what the scene gives its group came there, by its part, read off
 * the counts against the scene's, as the state carries no history: of each kind a group holds more
 * of than given, those past the given in the order they stand, moved first — as many as left the
 * groups a way of move leads from to this one, or on a scene that adds nothing a chain of ways,
 * each of them spent once —, the rest added.
 */
export function cameOf(
  scene: Scene,
  counts: Counts,
  stood: readonly Standing[],
): ReadonlyMap<string, Came> {
  const gone = goneOf(scene, counts);
  const came = new Map<string, Came>();
  for (const [group, kinds] of counts) {
    const from = feeding(scene, group);
    for (const [thing, n] of kinds) {
      if (packed(scene, thing)) continue;
      const given = givenOf(
        scene.groups.find((g) => g.id === group),
        thing,
      );
      if (n <= given) continue;
      let moved = 0;
      for (const source of from) {
        const left = gone.get(source);
        const take = Math.min(n - given - moved, left?.get(thing) ?? 0);
        left?.set(thing, (left.get(thing) ?? 0) - take);
        moved += take;
      }
      stood
        .filter((st) => st.group === group && st.thing === thing)
        .slice(given)
        .forEach((st, i) => {
          came.set(st.part, i < moved ? "moved" : "added");
        });
    }
  }
  return came;
}

/**
 * How many places a group's row lays past its things for the things that left it: of each kind, as
 * many as it holds fewer than given, so a thing of one kind gone for one of another still shows.
 */
const leftOf = (scene: Scene, counts: Counts, group: string): number =>
  [...(goneOf(scene, counts).get(group)?.values() ?? [])].reduce((sum, n) => sum + n, 0);

/** A row as the panel lays it, before it is placed. */
interface Row {
  /** Its group, or null for a row of a kind. */
  readonly group: Group | null;
  /** Its kind, for a row of a kind; null for a group's. */
  readonly thing: string | null;
  readonly holder: Holder | null;
  readonly label: string | null;
  readonly things: readonly Standing[];
  /** The places it lays: its things, the places they left, and the room its group keeps. */
  readonly places: number;
  /** Where each thing starts, by its place from 0, a pack of ten taking several. */
  readonly at: readonly number[];
  /** The places its things take. */
  readonly used: number;
  /** How many places past its things the things that left it stood in. */
  readonly left: number;
  /** The part of the things' width a spread row takes; null where the rows are aligned. */
  readonly span: number | null;
  /** How many places a line of it holds: its group's own line, else the grid's. */
  readonly perLine: number;
}

/** Where each thing starts in its row, and the places they take. */
function startsOf(
  things: readonly Standing[],
  packing: Packing,
  packs: (st: Standing) => boolean,
): { at: number[]; used: number } {
  const at: number[] = [];
  let used = 0;
  for (const st of things) {
    // In bands the ones of a kind in packs start their own band, whether or not the row has a pack.
    if (!st.ten && packs(st) && packing.ones !== null) used = Math.max(used, packing.ones);
    at.push(used);
    used += placesOf(st, packing);
  }
  return { at, used };
}

/**
 * A row for each group, its things as they stand, each place a thing left, its room kept, and the
 * slots past them it keeps for the solver's faded things.
 */
function groupRows(
  scene: Scene,
  counts: Counts,
  stood: readonly Standing[],
  spares: readonly Spare[],
  packing: Packing,
  perLine: number,
): Row[] {
  return scene.groups.map((group) => {
    const things = stood.filter((st) => st.group === group.id);
    const left = leftOf(scene, counts, group.id);
    const { at, used } = startsOf(things, packing, (st) => packed(scene, st.thing));
    return {
      group,
      thing: null,
      holder: group.holder,
      label: group.label,
      things,
      places: Math.max(
        group.room,
        givenPlaces(scene, group, packing),
        agedPlaces(scene, group, packing),
        used + left + spareIn(spares, group.id),
        1,
      ),
      at,
      used,
      left,
      span: scene.rows === "spread" && group.span !== null ? group.span.num / group.span.den : null,
      perLine: group.line ?? perLine,
    };
  });
}

/**
 * A row for each kind the groups hold or may be given, in the order of their IDs, its things group
 * by group in the scene's order; at its left the holder every group shares, and none where they
 * differ.
 */
function kindRows(
  scene: Scene,
  counts: Counts,
  stood: readonly Standing[],
  perLine: number,
): Row[] {
  const kinds = [...new Set(counts.flatMap(([, held]) => held.map(([thing]) => thing)))].sort(
    (a, b) => Number(a > b) - Number(a < b),
  );
  const shared = new Set(scene.groups.map((g) => g.holder));
  const holder = shared.size === 1 ? (scene.groups[0]?.holder ?? null) : null;
  return kinds.map((kind) => {
    const things = stood.filter((st) => st.thing === kind);
    return {
      group: null,
      thing: kind,
      holder,
      label: null,
      things,
      places: Math.max(things.length, 1),
      at: things.map((_, i) => i),
      used: things.length,
      left: 0,
      span: null,
      perLine,
    };
  });
}

/** Where the rows lie on a panel of a width: the column's left, the pitch and a thing's side. */
interface Grid {
  readonly on: Device;
  readonly s: RowSizes;
  readonly left: number;
  readonly pitch: number;
  readonly thing: number;
  /** The width of the things' part of a row: a line of things at the pitch. */
  readonly area: number;
}

function gridOf(scene: Scene, width: number): Grid {
  const on = device(width);
  const lines = inLines(scene);
  const s = (scene.rows === "bands" ? BAND_SIZES : lines ? LINE_SIZES : ROW_SIZES)[on];
  // Rows in lines of their own take the longest line's width alone, and the column of the boxes'
  // count past it.
  const across = lines
    ? Math.max(...scene.groups.map((group) => group.line ?? s.perLine))
    : s.perLine;
  const past = scene.pack === null ? 0 : LINE_SIZES[on].tally.width;
  // A panel narrower than the brief's lays the things closer and smaller.
  const pitch = Math.min(s.pitch, (width - 2 * s.edge - s.column - past) / across);
  const area = across * pitch;
  return {
    on,
    s,
    left: (width - (s.column + area + past)) / 2,
    pitch,
    thing: Math.min(s.thing, pitch - 2),
    area,
  };
}

/** A number to two places, for a path's data. */
const r2 = (n: number): number => Math.round(n * 100) / 100;

/**
 * A holder's small figure in a row's column, in its square and as wide as the column lets it: a
 * holder drawn as a box round things reads as one more square at a thing's size, so the ones of
 * the rows lay their own shape — a flat plate with its well, an oval pond, a jar under its lid, a
 * basket wider at its rim, a round crown on its trunk; any other holder as it lies behind things.
 */
function smallHolder(holder: Holder, box: Box, room: number): Drawn[] {
  const { x, y, width: s } = box;
  const cx = x + s / 2;
  const wide = Math.min(1.5 * s, room);
  switch (holder) {
    case "plate": {
      const ry = 0.21 * s;
      const cy = y + s - ry;
      return [
        ellipse("h-plate", cx, cy, wide / 2, ry),
        ellipse("h-plate-edge", cx, cy, wide / 3, ry / 2),
      ];
    }
    case "pond":
      return [ellipse("h-pond", cx, y + 0.75 * s, wide / 2, 0.25 * s)];
    case "jar":
      return [
        rect("h-jar", x + 0.2 * s, y + 0.15 * s, 0.6 * s, 0.85 * s, 0.12 * s),
        rect("h-jar-edge", x + 0.15 * s, y, 0.7 * s, 0.2 * s, 1),
      ];
    case "basket": {
      const w = Math.min(1.3 * s, room);
      const top = y + 0.4 * s;
      const inset = 0.2 * w;
      const left = cx - w / 2;
      return [
        path(
          "h-basket",
          `M${r2(left)} ${r2(top)} L${r2(left + w)} ${r2(top)} L${r2(left + w - inset)} ${r2(y + s)} L${r2(left + inset)} ${r2(y + s)} Z`,
        ),
        rect("h-basket-edge", left, top, w, Math.max(1.5, 0.12 * s), 1),
      ];
    }
    case "tree": {
      const stem = Math.max(2, 0.16 * s);
      return [
        rect("h-tree-edge", cx - stem / 2, y + 0.55 * s, stem, 0.45 * s, 1),
        circle("h-tree", cx, y + 0.38 * s, 0.38 * s),
      ];
    }
    default:
      return [...holderFigures(holder, box, { edge: 2, trunk: Math.round(s / 5) })];
  }
}

/** The figures of a row's column: its holder's figure, smaller where its label is written under it. */
function columnOf(
  row: Row,
  g: Grid,
  top: number,
): { figures: Drawn[]; label: { x: number; y: number; size: number } | null } {
  const { s } = g;
  const cx = g.left + s.column / 2;
  const size = row.label === null ? 0 : Math.min(s.label, (s.column - 2) / reckon(row.label));
  const side = row.label === null ? g.thing : s.holder;
  const y = row.label === null ? top : top - s.pad / 2;
  const box: Box = { x: cx - side / 2, y, width: side, height: side };
  const figures = row.holder === null ? [] : smallHolder(row.holder, box, s.column - 2);
  if (row.label === null) return { figures, label: null };
  const labelY = row.holder === null ? top + g.thing / 2 : y + side + 0.6 * size;
  return { figures, label: { x: cx, y: labelY, size } };
}

/**
 * The stroke under each group's run of things in a row by kind, a line of it at a time, and the
 * group's label under it where the scene gives one.
 */
function runFigures(scene: Scene, laid: readonly LaidThing[], g: Grid): Drawn[] {
  const figures: Drawn[] = [];
  let run: LaidThing[] = [];
  const close = () => {
    const first = run[0];
    const last = run.at(-1);
    if (first === undefined || last === undefined) return;
    const x = first.picture.x + RUN.inset;
    const width = last.picture.x + last.picture.width - RUN.inset - x;
    const y = first.picture.y + first.picture.height + g.s.run.gap;
    figures.push(rect("run", x, y, width, RUN.height, RUN.height / 2));
    const label = scene.groups.find((one) => one.id === first.standing.group)?.label ?? null;
    if (label !== null) {
      const size = Math.min(g.s.run.size, (width + 2 * RUN.inset) / reckon(label));
      figures.push(words("run-label", x + width / 2, y + RUN.height + 0.6 * size + 1, size, label));
    }
    run = [];
  };
  for (const t of laid) {
    const last = run.at(-1);
    if (
      last !== undefined &&
      (last.standing.group !== t.standing.group || last.picture.y !== t.picture.y)
    ) {
      close();
    }
    run.push(t);
  }
  close();
  return figures;
}

/** The box round boxes. */
const around = (boxes: readonly Box[]): Box =>
  boxAround(
    boxes.flatMap((b) => [
      { x: b.x, y: b.y },
      { x: b.x + b.width, y: b.y + b.height },
    ]),
    0,
  );

/**
 * Whether the rows keep the room of a line of buttons under them: where the scene adds, or a group
 * keeps room for more things than it is given, as the steps of a lesson's key drawn with the pen
 * keep it for the step that taps.
 */
const keepsButtons = (scene: Scene): boolean =>
  scene.adds.length > 0 ||
  scene.deal !== null ||
  scene.pack !== null ||
  scene.year !== null ||
  scene.groups.some((group) => group.room > givenTotal(group));

/**
 * The buttons under the rows, each with the group it stands under: one for each pair add lets
 * join; deal's under the first group it deals from; pack's, and the one that takes a box back,
 * under the group it packs; year's
 * two, a year back at the left and one on at the right, under the first row, though they act on
 * every one.
 */
function buttonMoves(scene: Scene): { group: string; move: ButtonMove }[] {
  const { deal, pack, year } = scene;
  const first = scene.groups[0]?.id ?? "";
  return [
    ...scene.adds.map((add) => ({
      group: add.to,
      move: { add: { to: add.to, thing: add.thing } },
    })),
    ...(deal === null
      ? []
      : [{ group: deal.from[0] ?? "", move: { deal: { thing: deal.thing } } }]),
    ...(pack === null
      ? []
      : [
          { group: pack.group, move: { pack: { thing: pack.thing, size: pack.size } } },
          { group: pack.group, move: { undo: true } } as const,
        ]),
    ...(year === null
      ? []
      : ([-1, 1] as const).map((count) => ({ group: first, move: { year: { count } } }))),
  ];
}

/**
 * The boxes packed, each a frame round its line of the group's things, at the rows' own places:
 * each with what it holds, its frame, a faint ring at each place its last leaves empty, and past
 * its end the things packed so far, as the child counts on by boxes. Nothing where none is packed.
 */
function boxFrames(
  scene: Scene,
  packed: number,
  g: Grid,
  tops: readonly number[],
): { boxes: LaidBox[]; figures: Figure[] } {
  const { pack } = scene;
  if (pack === null) return { boxes: [], figures: [] };
  const { pad } = g.s;
  const { tally } = LINE_SIZES[g.on];
  const x = g.left + g.s.column;
  const width = pack.size * g.pitch;
  let sum = 0;
  const figures: Figure[] = [];
  const boxes = boxesOf(scene, packed).map((count, i): LaidBox => {
    const top = tops[i] as number;
    const box: Box = { x: x - 1, y: top - pad, width: width + 2, height: g.thing + 2 * pad };
    sum += count;
    const middle = top + g.thing / 2;
    figures.push(rect("box-packed", box.x, box.y, box.width, box.height, 6));
    for (let k = count; k < pack.size; k++) {
      figures.push(ring(x + (k + 0.5) * g.pitch, middle, g.thing));
    }
    const at = x + width + 1 + tally.width / 2;
    figures.push(words("tally", at, middle, tally.size, String(sum)));
    return { n: i + 1, count, box, sum };
  });
  return { boxes, figures };
}

/** A place with no thing: a faint ring, its middle and a thing's side given. */
const ring = (x: number, y: number, side: number): Drawn =>
  circle("place-left", x, y, LEFT_RING * side);

/**
 * A plate things are dealt onto, laid under the row it takes: as wide as the most things a round
 * after round brings it, at the step they stand apart, so that the plate reads as large as what
 * lies on it. In bands other rows lie between its lines, so each line has a plate of its own.
 */
function dealtPlate(
  scene: Scene,
  row: Row,
  g: Grid,
  tops: readonly number[],
  step: number,
): Drawn[] {
  const { pad } = g.s;
  const across = Math.min(row.perLine, Math.max(mostRounds(scene), row.places));
  const x = g.left + g.s.column - pad;
  const width = across * step + 2 * pad;
  const round = (g.thing + 2 * pad) / 2;
  const from = tops[0] as number;
  const spans = scene.rows === "bands" ? tops.map((y) => [y, y]) : [[from, tops.at(-1) ?? from]];
  return spans.flatMap(([first, last]) => {
    const y = (first as number) - pad;
    const height = (last as number) + g.thing + pad - y;
    return [
      rect("h-plate", x, y, width, height, round),
      rect("h-plate-edge", x + 3, y + 3, width - 6, height - 6, round - 3),
    ];
  });
}

/**
 * A pair's line, from the foot of the upper thing's picture to the head of the lower's, each at the
 * middle of its picture.
 */
function pairLine(upper: Box, lower: Box): Drawn {
  const x1 = r2(upper.x + upper.width / 2);
  const x2 = r2(lower.x + lower.width / 2);
  return path("pair", `M${x1} ${r2(upper.y + upper.height)} L${x2} ${r2(lower.y)}`);
}

/**
 * Where each line of each row starts, and the middle of the room between two bands: a row's lines
 * together, one row under another — a group of several lines apart from the next by the gap given
 * —, or, in bands, the first line of every row, then the second of those that have one, and on;
 * past a row's last line the room it keeps under it; and where a line after them all would start.
 */
function linesAt(
  counts: readonly number[],
  g: Grid,
  apart: number | null,
  gap: number,
  under: readonly number[],
): {
  readonly tops: readonly (readonly number[])[];
  readonly between: readonly number[];
  readonly end: number;
} {
  const tops = counts.map((): number[] => []);
  const between: number[] = [];
  let y = g.s.top;
  const lay = (row: number) => {
    const own = tops[row] as number[];
    own.push(y);
    y += g.s.row + (own.length === counts[row] ? (under[row] as number) : 0);
  };
  if (apart === null) {
    for (const [row, lines] of counts.entries()) {
      if (row > 0 && Math.max(lines, counts[row - 1] as number) > 1) y += gap;
      for (let k = 0; k < lines; k++) lay(row);
    }
    return { tops, between, end: y };
  }
  for (let k = 0; k < Math.max(...counts); k++) {
    if (k > 0) {
      between.push((y - g.s.row + g.thing + y + apart) / 2);
      y += apart;
    }
    for (const [row, lines] of counts.entries()) if (lines > k) lay(row);
  }
  return { tops, between, end: y };
}

/** How many years have passed; every row holds one more a year, so the first tells it. */
function yearsPassed(scene: Scene, counts: Counts): number {
  if (scene.year === null) return 0;
  const first = scene.groups[0]?.id ?? "";
  return totalOf(counts, first) - totalOf(countsOf(scene, {}), first);
}

/** What lies under the rows: the buttons by the group each stands under, the time, the options. */
interface Under {
  readonly buttons: ReadonlyMap<string, readonly LaidButton[]>;
  readonly time: Layout["time"];
  readonly figures: readonly Figure[];
  readonly options: ReturnType<typeof optionsUnder>;
}

/**
 * The buttons under the rows and the options: in lines of their own, or, where the scene deals or
 * packs, whose options no tap chooses, in one line with the buttons where they fit, so that both
 * stand in sight of the things on a phone. A button or an option a step hides leaves its room to
 * the others in place, and a line with nothing shown takes none; the time the years reach stays
 * written where its buttons are hidden, as a fork's option passes the years. `hosted`, on a child's
 * task whose touches the host takes, no button is laid, nor its room.
 */
function buttonsUnder(
  scene: Scene,
  width: number,
  top: number,
  on: Device,
  counts: Counts,
  hidden: readonly string[],
  hosted: boolean,
): Under {
  const sizes = SIZES[on];
  const buttons = new Map<string, LaidButton[]>();
  const years = yearsPassed(scene, counts);
  // On a child's task whose touches the host takes no button stands, and the time is written only
  // where the tutor passed a year.
  if (!keepsButtons(scene) || (hosted && years === 0)) {
    const options = optionsUnder(scene, width, top, sizes, hidden);
    return { buttons, time: null, figures: [], options };
  }
  const b = sizes.button;
  const moves = buttonMoves(scene);
  // The buttons of year stand apart by the room of the time written between them.
  const gap = scene.year === null ? b.gap : TIME[on].width;
  const wide = moves.map(({ move }) => ("undo" in move ? UNDO_WIDTH[on] : b.width));
  const total = wide.reduce((sum, w) => sum + w, 0) + Math.max(0, moves.length - 1) * gap;
  const y = top + b.above;
  // The options beside the buttons, at one height with them; under them where they take two lines.
  const rounds = scene.deal !== null || scene.pack !== null;
  const lead = total + sizes.option.gap;
  const level = y - sizes.option.above;
  const pills = rounds ? optionsUnder(scene, width, level, sizes, [], lead).laid : [];
  const [first, last] = [pills[0], pills.at(-1)];
  const beside = first !== undefined && first.box.y === last?.box.y;
  const start = beside ? first.box.x - lead : (width - total) / 2;
  const aged = hosted || hidesYears(scene, hidden);
  const gone = aged || hidesRounds(scene, hidden);
  const figures: Figure[] = [];
  if (!gone) {
    let x = start;
    for (const [i, { group, move }] of moves.entries()) {
      const box: Box = { x, y, width: wide[i] as number, height: b.height };
      const laid: LaidButton = { id: buttonId(move), move, box };
      buttons.set(group, [...(buttons.get(group) ?? []), laid]);
      figures.push(...buttonFigures(scene, laid));
      x += box.width + gap;
    }
  }
  const foot = y + b.height;
  const options = beside
    ? optionsUnder(scene, width, level, sizes, hidden, lead)
    : optionsUnder(scene, width, foot, sizes, hidden);
  // The time stays where it is written while an option shown keeps the line; with its buttons and
  // the options hidden it takes a line of its own, a low one.
  const line = aged && options.laid.length === 0 ? TIME[on].line : b.height;
  let time: Layout["time"] = null;
  if (scene.year !== null) {
    time = {
      years,
      x: width / 2,
      y: y + line / 2,
      size: TIME[on].size,
    };
  }
  const under = gone && !aged ? top : y + line;
  const bottom = Math.max(under, options.laid.length > 0 ? options.bottom : top);
  return { buttons, time, figures, options: { ...options, bottom } };
}

/**
 * The panel laid for a scene of the mode of rows at a width and the counts and the pairs of a
 * state: the rows top down, a line of buttons under them where kept, and the options but those a
 * lesson's step hides, by `hidden`; a row of a group keeps slots past its things and the places
 * they left for the solver's faded things, its spares. The boxes packed, as many as given, are
 * drawn round the things where they stand.
 */
export function rowsLayout(
  scene: Scene,
  width: number,
  counts: Counts,
  spares: readonly Spare[] = [],
  pairs: readonly (readonly [upper: string, lower: string])[] = [],
  hidden: readonly string[] = [],
  boxed = 0,
  hosted = false,
): Layout {
  const bands = scene.rows === "bands";
  const g = gridOf(scene, width);
  const { s, on } = g;
  const stood = standing(scene, counts);
  const came = cameOf(scene, counts, stood);
  const byKind = scene.by === "kind";
  const packing = packingOf(scene, counts);
  const rows = byKind
    ? kindRows(scene, counts, stood, s.perLine)
    : groupRows(scene, counts, stood, spares, packing, s.perLine);
  const back: Figure[] = [];
  const pictures: Figure[] = [];
  const front: Figure[] = [];
  const things: LaidThing[] = [];
  const left: LaidPlace[] = [];
  const laidRows: LaidRow[] = [];
  const laidGroups = new Map<
    string,
    Pick<LaidGroup, "box" | "label" | "slots" | "lines" | "copies">
  >();
  const copied = rows.map((row) => ((row.group?.copies ?? 1) > 1 ? s.copies.height : 0));
  const { tops, between, end } = linesAt(
    rows.map((row) => Math.ceil(row.places / row.perLine)),
    g,
    bands ? BAND_SIZES[on].apart : null,
    inLines(scene) ? LINE_SIZES[on].apart : 0,
    copied,
  );
  const bottom = byKind ? end : end - s.row + g.thing + s.pad;
  for (const y of between) {
    const x = g.left + s.pad;
    const to = g.left + s.column + g.area - s.pad;
    back.push(path("band", `M${r2(x)} ${r2(y)} L${r2(to)} ${r2(y)}`));
  }
  for (const [n, row] of rows.entries()) {
    const own = tops[n] as readonly number[];
    const top = own[0] as number;
    const { perLine } = row;
    const across = Math.min(row.places, perLine);
    const step = row.span === null ? g.pitch : Math.max(g.pitch, (row.span * g.area) / across);
    const slot = (i: number): Box => ({
      x: g.left + s.column + (i % perLine) * step,
      y: own[Math.floor(i / perLine)] as number,
      width: step,
      height: g.thing,
    });
    const picture = (i: number): Box => {
      const b = slot(i);
      return { x: b.x + (step - g.thing) / 2, y: b.y, width: g.thing, height: g.thing };
    };
    // A plate dealt onto lies under its row; any other holder's figure stands in the column.
    const dealt = row.holder === "plate" && (scene.deal?.to.includes(row.group?.id ?? "") ?? false);
    const column = columnOf(dealt ? { ...row, holder: null } : row, g, top);
    if (dealt) back.push(...dealtPlate(scene, row, g, own, step));
    back.push(...column.figures);
    // A pack of ten spans its places, all in one line, as packs start the group's row.
    const spanning = (i: number, n: number): Box => {
      const first = picture(i);
      const last = picture(i + n - 1);
      return { ...first, width: last.x + last.width - first.x };
    };
    const laid = row.things.map((st, i): LaidThing => {
      const thing = scene.things.get(st.thing) as Thing;
      const box = spanning(row.at[i] ?? i, placesOf(st, packing));
      return { standing: st, thing, picture: box, strip: [], box, came: came.get(st.part) ?? null };
    });
    for (const t of laid) {
      const { x, y, width: w, height: h } = t.picture;
      // Every thing on a plate dealt onto came there, so a tint would tell nothing and hide the plate.
      if (t.came !== null && !dealt)
        back.push(rect(`came ${t.came}`, x - 1, y - 1, w + 2, h + 2, 5));
      if (t.standing.hidden) front.push(...holderFigures("fence", t.box, { edge: 2, trunk: 0 }));
      else if (t.standing.ten) pictures.push(...packFigures(t.picture, t.thing.picture, packOf));
      else pictures.push(pictureFigure(t));
    }
    for (let i = row.used; i < row.used + row.left; i++) {
      const empty = picture(i);
      // The thing that stood there last was the row's next, past those that stand.
      const part = thingPart(row.group?.id ?? "", laid.length + i - row.used + 1);
      left.push({ part, group: row.group?.id ?? "", box: empty });
      back.push(ring(empty.x + empty.width / 2, empty.y + empty.height / 2, empty.width));
    }
    things.push(...laid);
    // The row's box round so many of its lines, from one of them on, and round what lies under all.
    const round = (from: number, count: number): Box => ({
      x: g.left,
      y: (own[from] as number) - s.pad,
      width: s.column + g.area,
      height:
        (count - 1) * s.row +
        g.thing +
        2 * s.pad +
        (from + count === own.length ? (copied[n] as number) : 0),
    });
    if (row.group !== null) {
      const box = round(0, bands ? 1 : own.length);
      const lines = bands ? own.slice(1).map((_, i) => round(i + 1, 1)) : [];
      const slots = Array.from({ length: row.places }, (_, i) => slot(i));
      // The words of its copies, centred under its things, in the room kept past its last line.
      const copies =
        row.group.copies === 1
          ? null
          : {
              count: row.group.copies,
              x: g.left + s.column + (across * step) / 2,
              y: (own.at(-1) as number) + g.thing + s.pad / 2 + s.copies.height / 2,
              size: s.copies.size,
            };
      laidGroups.set(row.group.id, { box, label: column.label, slots, lines, copies });
      if (column.label !== null && row.label !== null) {
        front.push(
          words("group-label", column.label.x, column.label.y, column.label.size, row.label),
          ...lines.map((line) =>
            words(
              "group-label again",
              column.label?.x ?? 0,
              line.y + line.height / 2,
              column.label?.size ?? 0,
              row.label ?? "",
            ),
          ),
        );
      }
    } else {
      const id = row.thing as string;
      laidRows.push({ id, thing: id, box: round(0, own.length) });
      if (scene.groups.length > 1) back.push(...runFigures(scene, laid, g));
    }
  }
  if (byKind) {
    // A group's part in rows by kind is the box round its things, which may span several rows; a
    // group that holds nothing has the first row's column, where no thing of another stands.
    const column: Box = {
      x: g.left,
      y: s.top - s.pad,
      width: s.column,
      height: g.thing + 2 * s.pad,
    };
    for (const group of scene.groups) {
      const own = things.filter((t) => t.standing.group === group.id);
      laidGroups.set(group.id, {
        box: own.length === 0 ? column : around(own.map((t) => t.box)),
        label: null,
        slots: own.map((t) => t.box),
        lines: [],
        copies: null,
      });
    }
  }
  const packedAt = tops[scene.groups.findIndex((group) => group.id === scene.pack?.group)] ?? [];
  const frames = boxFrames(scene, boxed, g, packedAt);
  back.push(...frames.figures);
  const under = buttonsUnder(scene, width, bottom, on, counts, hidden, hosted);
  const { buttons } = under;
  const groups = scene.groups.map((group, i): LaidGroup => {
    const laid = laidGroups.get(group.id);
    return {
      group,
      n: i + 1,
      box: laid?.box ?? { x: g.left, y: s.top, width: 0, height: 0 },
      label: laid?.label ?? null,
      buttons: buttons.get(group.id) ?? [],
      slots: laid?.slots ?? [],
      lines: laid?.lines ?? [],
      copies: laid?.copies ?? null,
    };
  });
  const { options, time } = under;
  const pictured = new Map(things.map((t) => [t.standing.part, t.picture] as const));
  for (const [upper, lower] of pairs) {
    const a = pictured.get(upper);
    const b = pictured.get(lower);
    if (a !== undefined && b !== undefined) back.push(pairLine(a, b));
  }
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    rows: laidRows,
    groups,
    things,
    left,
    boxes: frames.boxes,
    time,
    pairs,
    bar: null,
    options: options.laid,
    targets: targetsOf(groups, choosing(scene) ? options.laid : []),
    figures: [...back, ...pictures, ...front, ...under.figures, ...options.figures],
  };
}

/**
 * The panel laid for a scene at a width and the counts of a state, in its mode, rows or parts, with
 * the slots a group keeps for the solver's faded things, in rows the pairs the state joins and the
 * boxes it has packed, and without what a lesson's step hides.
 */
export const panelLayout = (
  scene: Scene,
  width: number,
  counts: Counts,
  spares: readonly Spare[] = [],
  pairs: readonly (readonly [upper: string, lower: string])[] = [],
  hidden: readonly string[] = [],
  boxed = 0,
  hosted = false,
): Layout =>
  inRows(scene)
    ? rowsLayout(scene, width, counts, spares, pairs, hidden, boxed, hosted)
    : layout(scene, width, counts, spares, hidden, hosted);

/**
 * A thing a tap has chosen to move, on a disc of the marks' violet under its picture, laid again
 * over the disc; a pack of ten laid again under a veil of that violet; nothing where no thing of
 * the layout is chosen or a fence hides it.
 */
export function pickedFigures(l: Layout, part: string | null, scene: Scene): Figure[] {
  const t = l.things.find((one) => one.standing.part === part);
  if (t === undefined || t.standing.hidden) return [];
  const { x, y, width: w, height: h } = t.picture;
  if (t.standing.ten) {
    return [...packFigures(t.picture, t.thing.picture, packOf), rect("picked", x, y, w, h, 4)];
  }
  const r = Math.min(w * 0.62, gridOf(scene, l.width).pitch / 2);
  return [circle("picked", x + w / 2, y + h / 2, r), pictureFigure(t)];
}
