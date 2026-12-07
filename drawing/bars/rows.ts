// Where the panel of bars lays a scene of the mode of rows, in CSS pixels, from the scene, the width
// and the counts of a state: top down, a row for each group, or for each kind where the scene's rows
// are by kind, its holder's small figure and its label in a column at its left, its things side by
// side, every row breaking into lines alike so that a thing of one row stands over its pair in the
// next; aligned rows in the same columns from the left, a spread row's things spread over its span
// of the width; a thing that came past what the scene gives its group in the tint of how it came,
// added or moved, and the places things have left as faint rings; in rows by kind a stroke under
// each group's run with its label; under the rows the buttons that add, and the options as pills.
// What a state chooses is shown.ts's. Nothing here names the DOM.

import { type Counts, type Standing, standing } from "../../kinds/bars/counts.js";
import type { Group, Scene, Thing } from "../../kinds/bars/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import { type Box, boxAround } from "../frame.js";
import { type Holder, holderFigures } from "../holders.js";
import { circle, type Drawn, rect, words } from "../line/shapes.js";
import {
  addPart,
  buttonFigures,
  type Came,
  type Figure,
  type LaidButton,
  type LaidGroup,
  type LaidThing,
  type Layout,
  optionsUnder,
  pictureFigure,
  SIZES,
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

/** The stroke under a group's run in a row by kind: its height, and how far in from the run's ends. */
const RUN = { height: 1.5, inset: 2 };

/** A place left is a ring of this part of a thing's side across. */
const LEFT_RING = 0.42;

/** Whether a scene lays the mode of rows, which this module lays. */
export const inRows = (scene: Scene): boolean => scene.rows !== null;

/** How many of a kind the scene gives a group. */
const givenOf = (group: Group | undefined, thing: string): number =>
  group?.items.find(([id]) => id === thing)?.[1] ?? 0;

/** How many things the scene gives a group, of every kind. */
const givenTotal = (group: Group): number => group.items.reduce((sum, [, n]) => sum + n, 0);

/** How many of each kind a group holds fewer than the scene gives it, by group, then by kind. */
function goneOf(scene: Scene, counts: Counts): Map<string, Map<string, number>> {
  const gone = new Map<string, Map<string, number>>();
  for (const [id, kinds] of counts) {
    const group = scene.groups.find((g) => g.id === id);
    const fewer = new Map<string, number>();
    for (const [thing, n] of kinds) {
      const less = givenOf(group, thing) - n;
      if (less > 0) fewer.set(thing, less);
    }
    gone.set(id, fewer);
  }
  return gone;
}

/**
 * How each thing that stands past what the scene gives its group came there, by its part, read off
 * the counts against the scene's, as the state carries no history: of each kind a group holds more
 * of than given, those past the given in the order they stand, moved first — as many as left the
 * groups a way of move leads from to this one, each of them spent once —, the rest added.
 */
export function cameOf(
  scene: Scene,
  counts: Counts,
  stood: readonly Standing[],
): ReadonlyMap<string, Came> {
  const gone = goneOf(scene, counts);
  const came = new Map<string, Came>();
  for (const [group, kinds] of counts) {
    const from = scene.ways.filter((way) => way.to === group).map((way) => way.from);
    for (const [thing, n] of kinds) {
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
  readonly holder: Holder | null;
  readonly label: string | null;
  readonly things: readonly Standing[];
  /** The places it lays: its things, the places they left, and the room its group keeps. */
  readonly places: number;
  /** How many places past its things the things that left it stood in. */
  readonly left: number;
  /** The part of the things' width a spread row takes; null where the rows are aligned. */
  readonly span: number | null;
}

/** A row for each group, its things as they stand, each place a thing left, its room kept. */
function groupRows(scene: Scene, counts: Counts, stood: readonly Standing[]): Row[] {
  return scene.groups.map((group) => {
    const things = stood.filter((st) => st.group === group.id);
    const left = leftOf(scene, counts, group.id);
    return {
      group,
      holder: group.holder,
      label: group.label,
      things,
      places: Math.max(group.room, givenTotal(group), things.length + left, 1),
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
      holder,
      label: null,
      things,
      places: Math.max(things.length, 1),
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

function gridOf(width: number): Grid {
  const on = device(width);
  const s = ROW_SIZES[on];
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
  const figures =
    row.holder === null
      ? []
      : [...holderFigures(row.holder, box, { edge: 2, trunk: Math.round(side / 5) })];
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
  scene.adds.length > 0 || scene.groups.some((group) => group.room > givenTotal(group));

/**
 * The panel laid for a scene of the mode of rows at a width and the counts of a state: the rows top
 * down, a line of buttons under them where kept, and the options.
 */
export function rowsLayout(scene: Scene, width: number, counts: Counts): Layout {
  const g = gridOf(width);
  const { s, on } = g;
  const stood = standing(scene, counts);
  const came = cameOf(scene, counts, stood);
  const byKind = scene.by === "kind";
  const rows = byKind ? kindRows(scene, counts, stood) : groupRows(scene, counts, stood);
  const back: Figure[] = [];
  const pictures: Figure[] = [];
  const front: Figure[] = [];
  const things: LaidThing[] = [];
  const left: Box[] = [];
  const laidGroups = new Map<string, { box: Box; label: LaidGroup["label"]; slots: Box[] }>();
  let top = s.top;
  let bottom = top;
  for (const row of rows) {
    const across = Math.min(row.places, s.perLine);
    const step = row.span === null ? g.pitch : Math.max(g.pitch, (row.span * g.area) / across);
    const slot = (i: number): Box => ({
      x: g.left + s.column + (i % s.perLine) * step,
      y: top + Math.floor(i / s.perLine) * s.row,
      width: step,
      height: g.thing,
    });
    const picture = (i: number): Box => {
      const b = slot(i);
      return { x: b.x + (step - g.thing) / 2, y: b.y, width: g.thing, height: g.thing };
    };
    const lines = Math.ceil(row.places / s.perLine);
    const column = columnOf(row, g, top);
    back.push(...column.figures);
    const laid = row.things.map((st, i): LaidThing => {
      const thing = scene.things.get(st.thing) as Thing;
      const box = picture(i);
      return { standing: st, thing, picture: box, strip: [], box, came: came.get(st.part) ?? null };
    });
    for (const t of laid) {
      const { x, y, width: w, height: h } = t.picture;
      if (t.came !== null) back.push(rect(`came ${t.came}`, x - 1, y - 1, w + 2, h + 2, 5));
      if (t.standing.hidden) front.push(...holderFigures("fence", t.box, { edge: 2, trunk: 0 }));
      else pictures.push(pictureFigure(t));
    }
    for (let i = row.things.length; i < row.things.length + row.left; i++) {
      const ring = picture(i);
      left.push(ring);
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
    if (row.group !== null) {
      const box: Box = {
        x: g.left,
        y: top - s.pad,
        width: s.column + g.area,
        height: (lines - 1) * s.row + g.thing + 2 * s.pad,
      };
      const slots = Array.from({ length: row.places }, (_, i) => slot(i));
      laidGroups.set(row.group.id, { box, label: column.label, slots });
      if (column.label !== null && row.label !== null) {
        front.push(
          words("group-label", column.label.x, column.label.y, column.label.size, row.label),
        );
      }
    } else if (scene.groups.length > 1) {
      back.push(...runFigures(scene, laid, g));
    }
    const last = top + (lines - 1) * s.row;
    bottom = byKind ? last + s.row : last + g.thing + s.pad;
    top += lines * s.row;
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
      });
    }
  }
  let y = bottom;
  const buttons = new Map<string, LaidButton[]>();
  const buttonFigs: Figure[] = [];
  if (keepsButtons(scene)) {
    const b = SIZES[on].button;
    const total = scene.adds.length * b.width + Math.max(0, scene.adds.length - 1) * b.gap;
    scene.adds.forEach((add, i) => {
      const laid: LaidButton = {
        id: addPart(add.to, add.thing),
        move: { add: { to: add.to, thing: add.thing } },
        box: {
          x: (width - total) / 2 + i * (b.width + b.gap),
          y: y + b.above,
          width: b.width,
          height: b.height,
        },
      };
      buttons.set(add.to, [...(buttons.get(add.to) ?? []), laid]);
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
    };
  });
  const options = optionsUnder(scene, width, y, SIZES[on]);
  return {
    device: on,
    width,
    height: options.bottom + s.top,
    groups,
    things,
    left,
    bar: null,
    options: options.laid,
    targets: targetsOf(groups, options.laid),
    figures: [...back, ...pictures, ...front, ...buttonFigs, ...options.figures],
  };
}

/**
 * A thing a tap has chosen to move, on a disc of the marks' violet under its picture, laid again
 * over the disc; nothing where no thing of the layout is chosen or a fence hides it.
 */
export function pickedFigures(l: Layout, part: string | null): Figure[] {
  const t = l.things.find((one) => one.standing.part === part);
  if (t === undefined || t.standing.hidden) return [];
  const { x, y, width: w, height: h } = t.picture;
  const r = Math.min(w * 0.62, gridOf(l.width).pitch / 2);
  return [circle("picked", x + w / 2, y + h / 2, r), pictureFigure(t)];
}
