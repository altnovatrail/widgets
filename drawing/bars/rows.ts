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
// but for a kind in packs; a group standing for copies with "×5" in its column; in rows by kind a
// stroke under each group's run with its label; a line in the marks' violet between the two things
// of each pair a state joins, under their pictures; under the rows the boxes pack has filled, in a
// row of their own with room kept for the most it fills; under them the buttons that add, deal,
// pack or pass a year, the room of the time the years reach between the two of year, and the
// options as pills. What a state chooses is shown.ts's. Nothing here names the DOM.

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
}

/**
 * The brief's sizes: on a phone, whose panel is 298 wide, the label's column 36, up to ten things in
 * a line at a pitch of 26, each 24 by 24, the lines 40 apart; on an iPad, at the test host's 640, up
 * to twenty in a line at a pitch of 30, things 28.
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

/** The stroke under a group's run in a row by kind: its height, and how far in from the run's ends. */
const RUN = { height: 1.5, inset: 2 };

/**
 * The time the years reach, written between the buttons of year: its type, and the room it takes,
 * the longest, "22 года назад", within it as the widest of the devices' faces writes it.
 */
export const TIME: Readonly<Record<Device, { readonly size: number; readonly width: number }>> = {
  phone: { size: 14, width: 154 },
  ipad: { size: 17, width: 186 },
};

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

/** The places a box pack fills takes in a row: its things in two rows. */
const boxPlaces = (size: number): number => Math.ceil(size / 2);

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
): Row[] {
  return scene.groups.map((group) => {
    const things = stood.filter((st) => st.group === group.id);
    const left = leftOf(scene, counts, group.id);
    const { at, used } = startsOf(things, packing, (st) => packed(scene, st.thing));
    const copies = group.copies > 1 ? `×${group.copies}` : null;
    return {
      group,
      thing: null,
      holder: group.holder,
      label:
        copies === null
          ? group.label
          : [group.label, copies].filter((one) => one !== null).join(" "),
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
    };
  });
}

/**
 * A row for each kind the groups hold or may be given, in the order of their IDs, its things group
 * by group in the scene's order; at its left the holder every group shares, and none where they
 * differ.
 */
function kindRows(scene: Scene, counts: Counts, stood: readonly Standing[]): Row[] {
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

function gridOf(width: number, bands: boolean): Grid {
  const on = device(width);
  const s = (bands ? BAND_SIZES : ROW_SIZES)[on];
  // A panel narrower than the brief's lays the things closer and smaller.
  const pitch = Math.min(s.pitch, (width - 2 * s.edge - s.column) / s.perLine);
  const area = s.perLine * pitch;
  return {
    on,
    s,
    left: (width - (s.column + area)) / 2,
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
 * join; deal's under the first group it deals from, pack's under the first it packs from; year's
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
      : [{ group: pack.from[0] ?? "", move: { pack: { thing: pack.thing, size: pack.size } } }]),
    ...(year === null
      ? []
      : ([-1, 1] as const).map((count) => ({ group: first, move: { year: { count } } }))),
  ];
}

/** The boxes pack has filled at the counts: the things gone from its groups, a box's worth each. */
function boxesDone(scene: Scene, counts: Counts): number {
  const { pack } = scene;
  if (pack === null) return 0;
  const held = (id: string, kinds: readonly (readonly [string, number])[]) =>
    pack.from.includes(id) ? (kinds.find(([thing]) => thing === pack.thing)?.[1] ?? 0) : 0;
  const now = counts.reduce((n, [id, kinds]) => n + held(id, kinds), 0);
  const given = scene.groups.reduce((n, group) => n + held(group.id, group.items), 0);
  return Math.ceil((given - now) / pack.size);
}

/**
 * The row of the boxes pack fills under the rows of groups, from the top given: each box as many
 * places wide as half its size, none across a line's end, as many lines as the most boxes take; the
 * boxes the counts have filled, each with what it holds, and the row's figures — the column's box
 * and each box's things. Nothing where the scene plays no pack.
 */
function boxRow(
  scene: Scene,
  state: number,
  g: Grid,
  top: number,
): { boxes: LaidBox[]; figures: Figure[]; lines: number } {
  const { pack } = scene;
  if (pack === null) return { boxes: [], figures: [], lines: 0 };
  const { s } = g;
  const wide = boxPlaces(pack.size);
  const perLine = Math.max(1, Math.floor(s.perLine / wide));
  const most = Math.max(1, mostRounds(scene));
  const holds = boxesOf(scene, state);
  const boxes = holds.map((count, i): LaidBox => {
    const line = Math.floor(i / perLine);
    const x = g.left + s.column + (i % perLine) * wide * g.pitch + (g.pitch - g.thing) / 2;
    const width = (wide - 1) * g.pitch + g.thing;
    return { n: i + 1, count, box: { x, y: top + line * s.row, width, height: g.thing } };
  });
  const cx = g.left + s.column / 2;
  const side = g.thing;
  const figures: Figure[] = [
    ...smallHolder("box", { x: cx - side / 2, y: top, width: side, height: side }, s.column - 2),
    ...boxes.flatMap((b) =>
      packFigures(b.box, scene.things.get(pack.thing)?.picture ?? "egg", b.count, "box-packed"),
    ),
  ];
  return { boxes, figures, lines: Math.ceil(most / perLine) };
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
 * together, one row under another, or, in bands, the first line of every row, then the second of
 * those that have one, and on.
 */
function linesAt(
  counts: readonly number[],
  g: Grid,
  apart: number | null,
): { readonly tops: readonly (readonly number[])[]; readonly between: readonly number[] } {
  const tops = counts.map((): number[] => []);
  const between: number[] = [];
  let y = g.s.top;
  const lay = (row: number) => {
    tops[row]?.push(y);
    y += g.s.row;
  };
  if (apart === null) {
    for (const [row, lines] of counts.entries()) for (let k = 0; k < lines; k++) lay(row);
    return { tops, between };
  }
  for (let k = 0; k < Math.max(...counts); k++) {
    if (k > 0) {
      between.push((y - g.s.row + g.thing + y + apart) / 2);
      y += apart;
    }
    for (const [row, lines] of counts.entries()) if (lines > k) lay(row);
  }
  return { tops, between };
}

/**
 * The panel laid for a scene of the mode of rows at a width and the counts and the pairs of a
 * state: the rows top down, a line of buttons under them where kept, and the options but those a
 * lesson's step hides, by `hidden`; a row of a group keeps slots past its things and the places
 * they left for the solver's faded things, its spares.
 */
export function rowsLayout(
  scene: Scene,
  width: number,
  counts: Counts,
  spares: readonly Spare[] = [],
  pairs: readonly (readonly [upper: string, lower: string])[] = [],
  hidden: readonly string[] = [],
): Layout {
  const bands = scene.rows === "bands";
  const g = gridOf(width, bands);
  const { s, on } = g;
  const stood = standing(scene, counts);
  const came = cameOf(scene, counts, stood);
  const byKind = scene.by === "kind";
  const packing = packingOf(scene, counts);
  const rows = byKind
    ? kindRows(scene, counts, stood)
    : groupRows(scene, counts, stood, spares, packing);
  const back: Figure[] = [];
  const pictures: Figure[] = [];
  const front: Figure[] = [];
  const things: LaidThing[] = [];
  const left: LaidPlace[] = [];
  const laidRows: LaidRow[] = [];
  const laidGroups = new Map<string, Pick<LaidGroup, "box" | "label" | "slots" | "lines">>();
  const { tops, between } = linesAt(
    rows.map((row) => Math.ceil(row.places / s.perLine)),
    g,
    bands ? BAND_SIZES[on].apart : null,
  );
  const last = Math.max(...tops.flat());
  let bottom = byKind ? last + s.row : last + g.thing + s.pad;
  for (const y of between) {
    const x = g.left + s.pad;
    const to = g.left + s.column + g.area - s.pad;
    back.push(path("band", `M${r2(x)} ${r2(y)} L${r2(to)} ${r2(y)}`));
  }
  for (const [n, row] of rows.entries()) {
    const own = tops[n] as readonly number[];
    const top = own[0] as number;
    const across = Math.min(row.places, s.perLine);
    const step = row.span === null ? g.pitch : Math.max(g.pitch, (row.span * g.area) / across);
    const slot = (i: number): Box => ({
      x: g.left + s.column + (i % s.perLine) * step,
      y: own[Math.floor(i / s.perLine)] as number,
      width: step,
      height: g.thing,
    });
    const picture = (i: number): Box => {
      const b = slot(i);
      return { x: b.x + (step - g.thing) / 2, y: b.y, width: g.thing, height: g.thing };
    };
    const column = columnOf(row, g, top);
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
      if (t.came !== null) back.push(rect(`came ${t.came}`, x - 1, y - 1, w + 2, h + 2, 5));
      if (t.standing.hidden) front.push(...holderFigures("fence", t.box, { edge: 2, trunk: 0 }));
      else if (t.standing.ten) pictures.push(...packFigures(t.picture, t.thing.picture, packOf));
      else pictures.push(pictureFigure(t));
    }
    for (let i = row.used; i < row.used + row.left; i++) {
      const ring = picture(i);
      // The thing that stood there last was the row's next, past those that stand.
      const part = thingPart(row.group?.id ?? "", laid.length + i - row.used + 1);
      left.push({ part, group: row.group?.id ?? "", box: ring });
      back.push(
        circle(
          "place-left",
          ring.x + ring.width / 2,
          ring.y + ring.height / 2,
          LEFT_RING * ring.width,
        ),
      );
    }
    things.push(...laid);
    // The row's box round so many of its lines, from one of them on.
    const round = (from: number, count: number): Box => ({
      x: g.left,
      y: (own[from] as number) - s.pad,
      width: s.column + g.area,
      height: (count - 1) * s.row + g.thing + 2 * s.pad,
    });
    if (row.group !== null) {
      const box = round(0, bands ? 1 : own.length);
      const lines = bands ? own.slice(1).map((_, i) => round(i + 1, 1)) : [];
      const slots = Array.from({ length: row.places }, (_, i) => slot(i));
      laidGroups.set(row.group.id, { box, label: column.label, slots, lines });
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
      });
    }
  }
  // The boxes lie a row's pitch under the last line of things, as one more row of groups would.
  const boxTop = bottom - g.thing - s.pad + s.row;
  const packedRow = boxRow(scene, boxesDone(scene, counts), g, boxTop);
  back.push(...packedRow.figures);
  if (packedRow.lines > 0) bottom = boxTop + (packedRow.lines - 1) * s.row + g.thing + s.pad;
  let y = bottom;
  let time: Layout["time"] = null;
  const buttons = new Map<string, LaidButton[]>();
  const buttonFigs: Figure[] = [];
  if (keepsButtons(scene)) {
    const b = SIZES[on].button;
    const moves = buttonMoves(scene);
    // The buttons of year stand apart by the room of the time written between them.
    const gap = scene.year === null ? b.gap : TIME[on].width;
    const total = moves.length * b.width + Math.max(0, moves.length - 1) * gap;
    if (scene.year !== null) {
      // Every row holds one more a year, so the first tells how many have passed.
      const [age, given] = [counts, countsOf(scene, {})].map((at) =>
        totalOf(at, moves[0]?.group ?? ""),
      );
      const years = (age ?? 0) - (given ?? 0);
      time = { years, x: width / 2, y: y + b.above + b.height / 2, size: TIME[on].size };
    }
    moves.forEach(({ group, move }, i) => {
      const laid: LaidButton = {
        id: buttonId(move),
        move,
        box: {
          x: (width - total) / 2 + i * (b.width + gap),
          y: y + b.above,
          width: b.width,
          height: b.height,
        },
      };
      buttons.set(group, [...(buttons.get(group) ?? []), laid]);
      buttonFigs.push(...buttonFigures(scene, laid));
    });
    y += b.above + b.height;
  }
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
    };
  });
  const options = optionsUnder(scene, width, y, SIZES[on], hidden);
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
    boxes: packedRow.boxes,
    time,
    pairs,
    bar: null,
    options: options.laid,
    targets: targetsOf(groups, options.laid),
    figures: [...back, ...pictures, ...front, ...buttonFigs, ...options.figures],
  };
}

/**
 * The panel laid for a scene at a width and the counts of a state, in its mode, rows or parts, with
 * the slots a group keeps for the solver's faded things, in rows the pairs the state joins, and
 * without the options a lesson's step hides.
 */
export const panelLayout = (
  scene: Scene,
  width: number,
  counts: Counts,
  spares: readonly Spare[] = [],
  pairs: readonly (readonly [upper: string, lower: string])[] = [],
  hidden: readonly string[] = [],
): Layout =>
  inRows(scene)
    ? rowsLayout(scene, width, counts, spares, pairs, hidden)
    : layout(scene, width, counts, spares, hidden);

/**
 * A thing a tap has chosen to move, on a disc of the marks' violet under its picture, laid again
 * over the disc; a pack of ten laid again under a veil of that violet; nothing where no thing of
 * the layout is chosen or a fence hides it.
 */
export function pickedFigures(l: Layout, part: string | null, bands = false): Figure[] {
  const t = l.things.find((one) => one.standing.part === part);
  if (t === undefined || t.standing.hidden) return [];
  const { x, y, width: w, height: h } = t.picture;
  if (t.standing.ten) {
    return [...packFigures(t.picture, t.thing.picture, packOf), rect("picked", x, y, w, h, 4)];
  }
  const r = Math.min(w * 0.62, gridOf(l.width, bands).pitch / 2);
  return [circle("picked", x + w / 2, y + h / 2, r), pictureFigure(t)];
}
