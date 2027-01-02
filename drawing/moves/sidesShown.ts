// What a state of a river or of a row of things lays on the panel, worked out with no DOM over its
// layout: the riders on their banks and in the boat, or the things as they lie; the lines of the
// log, small pictures of who stood where and who crossed, or of the row with those a move turned
// tinted and how many stand up; every part with its label and what it shows; and what a tap acts
// on. At a moment of a motion the boat is on its way with those aboard, or the things turn.
import type { Bank, Rider } from "../../kinds/moves/boat.js";
import { laidOf, type Move } from "../../kinds/moves/kind.js";
import {
  apartPart,
  BOAT,
  CROSS,
  columns,
  LOG,
  linePart,
  MINUTES,
  numberHidden,
  numberPart,
  ROW,
  ridersOf,
  SUM,
  TURN,
  thingPart,
  UP,
  wayPart,
} from "../../kinds/moves/parts.js";
import type { BoatScene, ThingsScene } from "../../kinds/moves/scene.js";
import { between, inMiddle, type Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { PICTURES } from "../line/pictures.js";
import { type Drawn, rect } from "../line/shapes.js";
import type { Aimed } from "../panel.js";
import {
  ASKED,
  arrow,
  type Item,
  indexBox,
  type Over,
  roomed,
  type Told,
  tableItems,
  titleItems,
} from "./items.js";
import { type Layout, SIZES, type Sizes } from "./layout.js";
import { cellBox, type LaidColumn, type LaidLog } from "./logLayout.js";
import type { Seen } from "./rows.js";
import type { Showing } from "./showings.js";
import { type SidesScene, type Stage, stagesNow, takenBy } from "./sides.js";
import { faceAt, type LaidRiver, type LaidThings, SIGN, seated } from "./sidesLayout.js";
import {
  apartSign,
  hullFigures,
  loadBox,
  oarFigures,
  seatMarks,
  thingAt,
  thingTurning,
} from "./sidesPictures.js";
import { type SideRow, sideRows, stoodBefore } from "./sidesRows.js";
import {
  apartSaid,
  bankSaid,
  kilograms,
  liesSaid,
  loadSaid,
  minutesSaid,
  pictureOf,
  riderNames,
  sidesSaid,
  thingSaid,
  traitsSaid,
  turningSaid,
  vesselSaid,
} from "./sidesText.js";
import { type Language, said } from "./text.js";

/** A view of a river or of a row, its scene narrowed. */
type On<S extends SidesScene> = Omit<Seen, "scene"> & { readonly scene: S };

/** The parts of the riders or of the things, in their order. */
export const placeParts = (scene: SidesScene): readonly string[] =>
  scene.mode === "boat"
    ? ridersOf(scene).map(({ id }) => id)
    : Array.from({ length: scene.things.count }, (_, i) => thingPart(i + 1));

/** The places of the parts chosen, from the first. */
export const placesOf = (scene: SidesScene, chosen: readonly string[] = []): readonly number[] =>
  placeParts(scene).flatMap((id, place) => (chosen.includes(id) ? [place] : []));

/** Where all stand now. */
export const stageNow = (scene: SidesScene, seen: Seen, over: Pick<Over, "picks">): Stage =>
  stagesNow(scene, seen, over.picks ?? []).at(-1) as Stage;

/** The parts a move's taps land on: those it takes, any chosen already first, then its button. */
export function sidesMoved(
  scene: SidesScene,
  seen: Seen,
  move: Move,
  over: Pick<Over, "picks" | "chosen">,
): readonly string[] {
  const ids = placeParts(scene);
  const held = placesOf(scene, over.chosen);
  const taken = takenBy(scene, stageNow(scene, seen, over), move, undefined, held);
  return [...taken.map((place) => ids[place] as string), scene.mode === "boat" ? CROSS : TURN];
}

interface Riding {
  readonly rider: Rider;
  readonly picture: Stamp["figures"];
}

/** Each rider with its picture, in their order. */
const ridingOf = (scene: BoatScene): readonly Riding[] => {
  const riders = ridersOf(scene);
  return riders.map(({ sort }, i) => {
    const rider = scene.boat.riders[sort] as Rider;
    const n = i - riders.findIndex((other) => other.sort === sort);
    return { rider, picture: PICTURES[pictureOf(rider, n)] };
  });
};

const stampAt = (box: Box, picture: Stamp["figures"]): Stamp => ({
  look: "thing",
  box,
  figures: picture,
});

/** The box each of those aboard sits in, by its place, in a hull. */
function boxesAboard(
  scene: BoatScene,
  river: LaidRiver,
  hull: Box,
  aboard: readonly number[],
): ReadonlyMap<number, Box> {
  const riding = ridingOf(scene);
  const boxes = seated(
    river,
    hull,
    aboard.map((place) => riding[place]?.rider.takes ?? 1),
  );
  return new Map(aboard.map((place, i) => [place, boxes[i] as Box]));
}

/** The shares of a crossing's time at which all are aboard and the boat has reached the bank. */
const ABOARD = 0.2;
const OVER = 0.8;

const portion = (at: number, from: number, to: number): number =>
  Math.min(1, Math.max(0, (at - from) / (to - from)));

/** The stages a motion stands between, and the share of the way between them. */
function movingAt(stages: readonly Stage[], over: Pick<Over, "moment">) {
  const last = stages.length - 1;
  const at = Math.min(last, over.moment?.at[0] ?? last);
  const step = Math.floor(at);
  return { step, share: at - step, now: stages[step] as Stage, next: stages[step + 1] };
}

/** Where the hull lies and where each rider's picture does, still or on the way over. */
function afloat(
  seen: On<BoatScene>,
  river: LaidRiver,
  over: Over,
): { readonly hull: Box; readonly faces: readonly Box[] } {
  const { scene } = seen;
  const { step, share, now, next } = movingAt(stagesNow(scene, seen, over.picks ?? []), over);
  const bank = now.boat ?? "near";
  const home = (place: number, side: boolean): Box =>
    faceAt(river.places[side ? "far" : "near"][place] as Box, river.face);
  const ashore = now.sides.map((side, place) => home(place, side));
  if (next === undefined || share === 0) {
    const hull = river.hulls[bank];
    const chosen = over.moment === undefined ? placesOf(scene, over.chosen) : [];
    const aboard = boxesAboard(scene, river, hull, chosen);
    return { hull, faces: ashore.map((box, place) => aboard.get(place) ?? box) };
  }
  // Those the learner chose sit in the boat before it leaves; any other goes aboard first.
  const leaves = over.picks?.[step] === undefined || over.moment?.way !== null ? ABOARD : 0;
  const to = next.boat ?? "far";
  const hull = between(river.hulls[bank], river.hulls[to], portion(share, leaves, OVER));
  const aboard = boxesAboard(scene, river, hull, next.took);
  const faces = ashore.map((box, place) => {
    const seat = aboard.get(place);
    if (seat === undefined) return box;
    if (share < leaves) return between(box, seat, share / leaves);
    return between(seat, home(place, to === "far"), portion(share, OVER, 1));
  });
  return { hull, faces };
}

/** What stands under a rider's place: its weight, its minutes and the seats it takes, where told. */
function tagItems(scene: BoatScene, place: Box, rider: Rider, l: Layout, over: Over): Item[] {
  const s = SIZES[l.device].sides;
  const river = l.sides as LaidRiver;
  const items: Item[] = [];
  let y = place.y + 2 + river.face;
  if (rider.weighs !== null) {
    const line = { ...place, y, height: s.tag };
    items.push(roomed("tag", line, s.tagSize, kilograms(rider.weighs, over.lang)));
    y += s.tag;
  }
  if (rider.minutes !== null) {
    const line = { ...place, y, height: s.tag };
    items.push(roomed("tag", line, s.tagSize, minutesSaid(rider.minutes, over.lang)));
    y += s.tag;
  }
  if (scene.boat.riders.some(({ takes }) => takes > 1)) {
    const wide = s.tagSize * 0.8;
    items.push(...seatMarks(place.x + place.width / 2, y + s.tag / 2, rider.takes, wide));
  }
  return items;
}

/** The pairs who may not be left together: the two pictures with a crossed ring between them. */
function pairItems({ boat }: BoatScene, river: LaidRiver): Item[] {
  return boat.apart.flatMap((pair, i): Item[] => {
    const box = river.apart[i] as Box;
    const y = box.y + box.height / 2;
    const side = box.height - 4;
    const from = box.x + (box.width - side * (2 + SIGN)) / 2;
    const faces = pair.map((sort, j) => {
      const at = { x: from + j * side * (1 + SIGN), y: y - side / 2, width: side, height: side };
      return stampAt(at, PICTURES[pictureOf(boat.riders[sort] as Rider, 0)]);
    });
    const sign = apartSign(box.x + box.width / 2, y, side * SIGN);
    return [rect("apart", box.x, box.y, box.width, box.height, 8), ...faces, ...sign];
  });
}

/** The river with its banks, the boat and everybody where they stand, the pairs under it. */
function riverItems(seen: On<BoatScene>, river: LaidRiver, l: Layout, over: Over): Item[] {
  const { scene } = seen;
  const s = SIZES[l.device].sides;
  const { near, far } = river.banks;
  const { hull, faces } = afloat(seen, river, over);
  const { seats, carries, riders, look } = scene.boat;
  const riding = ridingOf(scene);
  const oars = riders.some(({ rows }) => !rows);
  const stage = stageNow(scene, seen, over);
  const chosen = over.moment === undefined ? placesOf(scene, over.chosen) : [];
  const items: Item[] = [
    rect("river", river.river.x, near.y, river.river.width, near.height, 0),
    rect("bank", near.x, near.y, near.width, near.height, 10),
    rect("bank", far.x, far.y, far.width, far.height, 10),
  ];
  // The lines under a rider stay on the bank it stands on while it sits in the boat.
  if (over.moment === undefined) {
    riding.forEach(({ rider }, place) => {
      const at = river.places[stage.sides[place] ? "far" : "near"][place] as Box;
      if (chosen.includes(place)) {
        const box = faceAt(at, river.face);
        items.push(rect("left", box.x, box.y, box.width, box.height, 8));
      }
      items.push(...tagItems(scene, at, rider, l, over));
    });
  }
  items.push(...hullFigures(hull, seats, river.seat, look));
  if (carries !== null) {
    items.push(roomed("load", loadBox(hull, look), s.loadSize, loadSaid(carries, over.lang)));
  }
  riding.forEach(({ rider, picture }, place) => {
    const box = faces[place] as Box;
    items.push(stampAt(box, picture));
    if (oars && rider.rows) items.push(...oarFigures(box));
  });
  items.push(...pairItems(scene, river));
  return items;
}

/** The picture of a thing in its cell. */
const thingBox = (cell: Box): Box => inMiddle(cell, Math.max(0, cell.width - 6));

/** The row of things as they lie, or on their way over. */
function rowItems(seen: On<ThingsScene>, laid: LaidThings, over: Over): Item[] {
  const { scene } = seen;
  const { look } = scene.things;
  const { share, now, next } = movingAt(stagesNow(scene, seen, over.picks ?? []), over);
  return laid.cells.map((cell, place): Item => {
    const up = now.sides[place] as boolean;
    const turns = share > 0 && next?.took.includes(place) === true;
    return turns
      ? thingTurning(thingBox(cell), look, up, share)
      : thingAt(thingBox(cell), look, up);
  });
}

/** What the button of a move says. */
const buttonSaid = (scene: SidesScene, lang: Language): string =>
  scene.mode === "boat" ? sidesSaid(lang).cross : turningSaid(scene, lang).turn;

/** The button that makes the move of those chosen. */
function buttonItems(scene: SidesScene, l: Layout, over: Over): Item[] {
  const button = l.sides?.button ?? null;
  if (button === null) return [];
  const { x, y, width, height } = button;
  const face = { ...button, x: x + 6, width: width - 12 };
  return [
    rect("button", x, y, width, height, height / 2),
    roomed("button-face", face, SIZES[l.device].road.buttonSize, buttonSaid(scene, over.lang)),
  ];
}

/** The head of a log over its columns. */
function headItems(scene: SidesScene, log: LaidLog, s: Sizes["log"], over: Over): Item[] {
  const w = sidesSaid(over.lang);
  const boat = scene.mode === "boat" ? vesselSaid(scene.boat, over.lang).boat : "";
  const { minutes, sum } = scene.ways === null ? w.minutes : w.minutesOnWays;
  const heads: Record<string, string> = {
    ...w.banks,
    [BOAT]: boat,
    [MINUTES]: minutes,
    [SUM]: sum,
  };
  const items: Item[] = [
    roomed(
      "log-head",
      { ...log.head, x: log.index.x - log.index.width / 2 + 1, width: log.index.width - 2 },
      s.small,
      said(over.lang).number,
    ),
  ];
  for (const column of log.columns) {
    const box = cellBox(log.head, column);
    if (scene.mode === "boat") {
      const room = { ...box, x: box.x + 2, width: box.width - 4 };
      items.push(roomed("log-head", room, s.small, heads[column.id] ?? ""));
    } else if (column.id === UP) {
      items.push(thingAt(inMiddle(box, Math.min(s.picture, box.width)), scene.things.look, true));
    }
  }
  return items;
}

/** Small pictures side by side about a middle, each a square of a side. */
const inLine = (x: number, y: number, side: number, count: number): readonly Box[] =>
  Array.from({ length: count }, (_, i) => ({
    x: x + (i - count / 2) * side,
    y: y - side / 2,
    width: side,
    height: side,
  }));

/** The side of a small picture of a rider in a log, one for all its lines whoever stands there. */
function miniSide(scene: BoatScene, log: LaidLog, s: Sizes["log"]): number {
  const all = ridersOf(scene).length;
  const pictured = log.columns.filter(({ id }) => id !== MINUTES && id !== SUM);
  const rooms = pictured.map(({ id, width }) =>
    id === BOAT ? (width - s.arrow - 6) / scene.boat.seats : (width - 4) / all,
  );
  return Math.min(s.row - 3, ...rooms);
}

/** Who stood on a bank after a crossing, who was aboard with the way the boat went, or how long. */
function crossedItems(
  scene: BoatScene,
  row: SideRow,
  column: LaidColumn,
  box: Box,
  side: number,
  s: Sizes["log"],
  over: Over,
): Item[] {
  if (column.id === MINUTES || column.id === SUM) return minuteItems(row, column, box, s);
  const riding = ridingOf(scene);
  const middle = box.y + box.height / 2;
  const { stage } = row;
  const pictures = (places: readonly number[], x: number): Item[] =>
    inLine(x, middle, side, places.length).map((at, i) =>
      stampAt(at, (riding[places[i] as number] as Riding).picture),
    );
  const places = stage.sides.map((_, i) => i);
  if (column.id !== BOAT) {
    const there = places.filter((i) => stage.sides[i] === (column.id === "far"));
    return pictures(there, column.x);
  }
  if (row.from === null) {
    // Where crossings alone are listed the first line says it is the start.
    return columns(scene).length > 1
      ? []
      : [roomed("log-head", cellBox(box, column), s.small, sidesSaid(over.lang).start)];
  }
  const back = row.from === "far";
  // Room for a full boat, so that the arrows of one way stand one under another.
  const full = side * scene.boat.seats;
  const free = row.minutes === null ? Math.max(full, 2 * s.row) : full;
  const ahead = back ? -1 : 1;
  const x = column.x - (ahead * s.arrow) / 2;
  const crossing = arrow(column.x + (ahead * free) / 2, middle, s.arrow, back);
  if (stage.took.length > 0) return [...pictures(stage.took, x), crossing];
  const wide = Math.max(free, column.width - s.arrow - 8);
  const room = { ...box, x: x - wide / 2, width: wide };
  return [roomed("alone", room, s.small, sidesSaid(over.lang).nobody), crossing];
}

/** The minutes a crossing took, none at the start, or those of all so far. */
function minuteItems(row: SideRow, column: LaidColumn, box: Box, s: Sizes["log"]): Item[] {
  const { took, sum } = row.minutes ?? { took: 0, sum: 0 };
  if (column.id === MINUTES && row.from === null) return [];
  const number = String(column.id === SUM ? sum : took);
  return [roomed(row.answer ? "num answer" : "num", cellBox(box, column), s.size, number)];
}

/** The row as it lay after a move, those turned tinted, or how many stand up. */
function turnedItems(
  scene: ThingsScene,
  row: SideRow,
  column: LaidColumn,
  box: Box,
  s: Sizes["log"],
): Item[] {
  const { stage } = row;
  if (column.id === UP) {
    const number = String(stage.sides.filter(Boolean).length);
    return [roomed(row.answer ? "num answer" : "num", cellBox(box, column), s.size, number)];
  }
  const side = Math.min(s.row - 3, (column.width - 4) / scene.things.count);
  return inLine(column.x, box.y + box.height / 2, side, scene.things.count).flatMap(
    (at, place): Item[] => {
      const thing = thingAt(at, scene.things.look, stage.sides[place] as boolean);
      if (!stage.took.includes(place)) return [thing];
      const tint: Drawn = rect("turned", at.x + 0.5, box.y + 2, side - 1, box.height - 4, 3);
      return [tint, thing];
    },
  );
}

/** A log as it stands: its title, its table, its head and its lines. */
function logItems(scene: SidesScene, seen: Seen, log: LaidLog, l: Layout, over: Over): Item[] {
  const s = SIZES[l.device].log;
  const rows = sideRows(scene, seen, log, over);
  const same = log.way === null && over.moment === undefined ? stoodBefore(scene, seen) : undefined;
  const last = rows.filter((row) => !row.answer).at(-1);
  const tints = rows.map((row) => {
    if (row.answer) return "row-answer";
    return same !== undefined && (row.n === same || row === last) ? "row-same" : null;
  });
  const items = [
    ...titleItems(log, s),
    ...tableItems(log, tints),
    ...headItems(scene, log, s, over),
  ];
  const side = scene.mode === "boat" ? miniSide(scene, log, s) : 0;
  rows.forEach((row, slot) => {
    const box = log.rows[slot] as Box;
    if (row.n !== null) items.push(roomed("log-n", indexBox(log, box), s.small, String(row.n)));
    for (const column of log.columns) {
      if (log.way === null && numberHidden(over.hidden, slot, column.id)) {
        items.push(roomed("num asked", cellBox(box, column), s.size, ASKED));
      } else {
        items.push(
          ...(scene.mode === "boat"
            ? crossedItems(scene, row, column, box, side, s, over)
            : turnedItems(scene, row, column, box, s)),
        );
      }
    }
  });
  return items;
}

/** Everything a view of a river or of a row lays under the marks, back to front. */
export function sidesItems(scene: SidesScene, seen: Seen, l: Layout, over: Over): Item[] {
  const { sides } = l;
  if (sides === null) return [];
  const picture =
    scene.mode === "boat"
      ? riverItems({ ...seen, scene }, sides as LaidRiver, l, over)
      : rowItems({ ...seen, scene }, sides as LaidThings, over);
  return [
    ...picture,
    ...buttonItems(scene, l, over),
    ...l.logs.flatMap((log) => logItems(scene, seen, log, l, over)),
  ];
}

/** The parts of the riders, the banks and the boat, each with what it shows. */
function riverParts(seen: On<BoatScene>, river: LaidRiver, over: Over): Map<string, Told> {
  const { scene } = seen;
  const { lang } = over;
  const w = vesselSaid(scene.boat, lang);
  const { sides, boat } = stageNow(scene, seen, over);
  const at = boat ?? "near";
  const hull = river.hulls[at];
  const aboard = boxesAboard(scene, river, hull, placesOf(scene, over.chosen));
  const names = riderNames(scene, lang);
  const there = (bank: Bank) =>
    names.filter((_, i) => !aboard.has(i) && sides[i] === (bank === "far")).join(", ");
  const { carries } = scene.boat;
  const load = carries === null ? [] : [loadSaid(carries, lang)];
  const top = Math.min(hull.y, ...[...aboard.values()].map(({ y }) => y));
  const parts = new Map<string, Told>([
    ["near", { label: bankSaid("near", lang), look: there("near"), box: river.banks.near }],
    ["far", { label: bankSaid("far", lang), look: there("far"), box: river.banks.far }],
    [
      BOAT,
      {
        label: [w.boat, ...load].join(", "),
        look: [bankSaid(at, lang), ...[...aboard.keys()].map((i) => names[i])].join(", "),
        box: { ...hull, y: top, height: hull.y + hull.height - top },
      },
    ],
  ]);
  const riding = ridingOf(scene);
  ridersOf(scene).forEach(({ id }, i) => {
    const { rider } = riding[i] as Riding;
    const bank = sides[i] ? "far" : "near";
    parts.set(id, {
      label: [names[i], ...traitsSaid(scene.boat, rider, lang)].join(", "),
      look: aboard.has(i) ? w.aboard : bankSaid(bank, lang),
      box: aboard.get(i) ?? (river.places[bank][i] as Box),
    });
  });
  scene.boat.apart.forEach((pair, i) => {
    const label = apartSaid(scene.boat, pair, lang);
    parts.set(apartPart(i + 1), { label, look: "", box: river.apart[i] as Box });
  });
  return parts;
}

function rowParts(seen: On<ThingsScene>, laid: LaidThings, over: Over): Map<string, Told> {
  const { scene } = seen;
  const { sides } = stageNow(scene, seen, over);
  return new Map(
    laid.cells.map((box, place) => [
      thingPart(place + 1),
      {
        label: thingSaid(scene, place + 1, over.lang),
        look: liesSaid(scene, sides[place] as boolean, over.lang),
        box,
      },
    ]),
  );
}

/** What a column of a line says to a screen reader. */
function columnSaid(scene: SidesScene, row: SideRow, column: string, over: Over): string {
  const { lang } = over;
  const { sides, took } = row.stage;
  if (scene.mode === "things") {
    const up = sides.flatMap((side, i) => (side ? [i + 1] : []));
    return column === UP ? String(up.length) : up.join(", ");
  }
  const { minutes } = row;
  if (column === SUM) return minutes === null ? "" : String(minutes.sum);
  if (column === MINUTES) return minutes === null || row.from === null ? "" : String(minutes.took);
  const names = riderNames(scene, lang);
  if (column !== BOAT) return names.filter((_, i) => sides[i] === (column === "far")).join(", ");
  if (row.from === null) return "";
  const aboard = took.map((i) => names[i]).join(", ") || sidesSaid(lang).nobody;
  return `${aboard} → ${bankSaid(row.stage.boat ?? "near", lang)}`;
}

/** What a column of a log holds, for a screen reader. */
function columnName(scene: SidesScene, column: string, over: Over): string {
  if (scene.mode === "things") {
    const up = liesSaid(scene, true, over.lang);
    return column === UP ? `${up}, ${said(over.lang).number}` : up;
  }
  if (column === MINUTES) return sidesSaid(over.lang).minutes.minutes;
  if (column === SUM) return sidesSaid(over.lang).minutes.sum;
  if (column !== BOAT) return bankSaid(column as Bank, over.lang);
  return vesselSaid(scene.boat, over.lang).boat;
}

/** The parts of a log: the whole, each line and each of its columns, with what they show. */
function logParts(scene: SidesScene, seen: Seen, log: LaidLog, over: Over): Map<string, Told> {
  const { lang } = over;
  const w = said(lang);
  const rows = sideRows(scene, seen, log, over);
  const way = scene.ways?.find(({ id }) => id === log.way);
  const made = rows.filter((row) => !row.answer && row.n !== null).at(-1)?.n ?? 0;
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
      return hides ? ASKED : columnSaid(scene, row, id, over);
    });
    const turned = row?.stage.took ?? [];
    const change =
      scene.mode === "boat" || turned.length === 0
        ? []
        : [`${turningSaid(scene, lang).turned} ${turned.map((i) => i + 1).join(", ")}`];
    const told = log.columns.flatMap(({ id }, i) => {
      const cell = cells[i] as string;
      return cell === "" || id === "near" || id === "far" || id === ROW ? [] : [cell];
    });
    parts.set(linePart(slot, log.way), { label, look: [...change, ...told].join(": "), box });
    if (log.way !== null) return;
    log.columns.forEach((column, i) => {
      const look = cells[i] === ASKED ? "" : (cells[i] as string);
      const name = columnName(scene, column.id, over);
      parts.set(numberPart(slot, column.id), {
        label: `${label}, ${name}`,
        look,
        box: cellBox(box, column),
      });
    });
  });
  return parts;
}

/** Every part of a river or of a row by its ID, with what it shows. */
export function sidesParts(
  scene: SidesScene,
  seen: Seen,
  l: Layout,
  over: Over,
): ReadonlyMap<string, Told> {
  const { sides } = l;
  const parts = new Map<string, Told>();
  if (sides === null) return parts;
  const picture =
    scene.mode === "boat"
      ? riverParts({ ...seen, scene }, sides as LaidRiver, over)
      : rowParts({ ...seen, scene }, sides as LaidThings, over);
  for (const [id, part] of picture) parts.set(id, part);
  if (sides.button !== null) {
    const id = scene.mode === "boat" ? CROSS : TURN;
    parts.set(id, { label: buttonSaid(scene, over.lang), look: "", box: sides.button });
  }
  for (const log of l.logs) {
    for (const [id, part] of logParts(scene, seen, log, over)) parts.set(id, part);
  }
  return parts;
}

/**
 * What a tap acts on, from the left and then down: each rider or thing, where a tap chooses them,
 * and the button that makes their move; or a way not laid yet.
 */
export function sidesTargets(scene: SidesScene, seen: Seen, l: Layout, over: Over): Aimed[] {
  const { sides } = l;
  if (sides === null) return [];
  const laid = laidOf(scene, seen.state);
  const ways = l.logs.flatMap(({ way, box }) =>
    way === null || laid.includes(way) ? [] : [{ id: wayPart(way), box }],
  );
  const plays = scene.mode === "boat" ? scene.cross : scene.turn;
  if (!plays) return ways;
  const parts = sidesParts(scene, seen, l, over);
  const button = scene.mode === "boat" ? CROSS : TURN;
  const taps = [...placeParts(scene), button].flatMap((id) => {
    const box = parts.get(id)?.box;
    return box === undefined ? [] : [{ id, box }];
  });
  return [...taps, ...ways];
}

/**
 * The parts the answer rings: the crossing that is the first to break a rule, the line all are
 * across at, or how many stand up at last.
 */
export function sidesAnswered(
  scene: SidesScene,
  seen: Seen,
  l: Layout,
  showing: Showing,
): readonly string[] {
  const [log] = l.logs;
  if (showing.answer === null || scene.goal === null || log === undefined) return [];
  if (scene.goal.asks === "breaks") return [linePart(scene.goal.first)];
  const slot = sideRows(scene, seen, log, { showing }).length - 1;
  if (scene.mode === "things") return [numberPart(slot, UP)];
  return [scene.goal.asks === "quickest" ? numberPart(slot, SUM) : linePart(slot)];
}
