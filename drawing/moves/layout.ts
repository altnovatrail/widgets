// Where the panel of moves lays a scene, in CSS pixels, from the scene and the width, top to
// bottom. On jugs: the tap, the jugs from the left on one floor and the sink, each jug as high as
// the litres it takes make it on one scale, what it takes written over its rim and what it holds
// under it. On a road: a lane for each of the two, the line of the road between them with the gap
// on it, each one's name and pace beyond its lane, a line for the tutor's words on a minute, and
// the button that runs one, the undo and reset beside it; or, for a riddle's guess, a row of
// numbers and no log. A river and a row of things turned over are sidesLayout.ts's, a train
// trainLayout.ts's, a board of numbers boardLayout.ts's, and beads of three colours, two days and a
// stream those of the like names. Then the log, or the logs of two ways side
// by side. The room is the scene's alone, so nothing moves as the log fills but the two on their
// road. What a state lays on it is shown.ts's.
import { logs as keepsLog, logLines, wayLines } from "../../kinds/moves/parts.js";
import { placeAt, type Road } from "../../kinds/moves/road.js";
import type { JugScene, RoadScene, Scene } from "../../kinds/moves/scene.js";
import { type Device, device } from "../cards/picture.js";
import type { Box, Point } from "../frame.js";
import { type LaidPill, type PillSizes, pillsUnder } from "../panel.js";
import { type BoardSizes, type LaidBoard, layBoard } from "./boardLayout.js";
import { type CountersSizes, type LaidCounters, layCounters } from "./countersLayout.js";
import { type DaysSizes, type LaidDays, layDays } from "./daysLayout.js";
import type { Foot } from "./foot.js";
import { type LaidLog, type LogSizes, layLog } from "./logLayout.js";
import { onSides } from "./sides.js";
import { type LaidButton, type LaidSides, laySides, type SidesSizes } from "./sidesLayout.js";
import { type LaidStream, layStream, type StreamSizes } from "./streamLayout.js";
import { type LaidTrain, layTrain, type TrainSizes } from "./trainLayout.js";

/** The sizes of the panel on a phone and on an iPad, in CSS px. */
export interface Sizes {
  readonly edge: number;
  readonly top: number;
  /** The room between the picture and the log. */
  readonly above: number;
  /**
   * The jugs: the height of the tallest, on two ways too, and the least of any, a jug's width at
   * most, the room between two, the side of the tap and the sink, and the lines and types of what a
   * jug takes, over it, and what it holds, under it.
   */
  readonly jugs: {
    readonly tall: number;
    readonly tallOnWays: number;
    readonly least: number;
    readonly width: number;
    readonly gap: number;
    readonly kit: number;
    readonly takes: number;
    readonly takesSize: number;
    readonly holds: number;
    readonly holdsSize: number;
  };
  /**
   * The road: a mover's picture, the band between the lanes that holds the gap, a line of a mover's
   * name and pace and its type, the gap's type, the button's height, width and type and the least
   * width beside the undo and reset, the room these take and stand from it, and the numbers of a
   * riddle's row.
   */
  readonly road: {
    readonly picture: number;
    readonly band: number;
    readonly line: number;
    readonly size: number;
    readonly gapSize: number;
    readonly button: number;
    readonly buttonWidth: number;
    readonly buttonSize: number;
    readonly buttonLeast: number;
    readonly undo: number;
    readonly undoGap: number;
    readonly pills: PillSizes;
  };
  readonly sides: SidesSizes;
  readonly train: TrainSizes;
  readonly board: BoardSizes;
  readonly counters: CountersSizes;
  readonly days: DaysSizes;
  readonly stream: StreamSizes;
  readonly log: LogSizes;
}

export const SIZES: Readonly<Record<Device, Sizes>> = {
  phone: {
    edge: 0,
    top: 8,
    above: 12,
    jugs: {
      ...{ tall: 120, tallOnWays: 76, least: 28, width: 62, gap: 14, kit: 44 },
      ...{ takes: 22, takesSize: 14, holds: 26, holdsSize: 18 },
    },
    road: {
      ...{ picture: 44, band: 30, line: 20, size: 13, gapSize: 16 },
      ...{ button: 36, buttonWidth: 160, buttonLeast: 96, buttonSize: 15, undo: 180, undoGap: 8 },
      pills: { above: 4, height: 40, least: 48, pad: 12, size: 18, gap: 8 },
    },
    sides: {
      ...{ widest: 420, least: 104, face: 42, tag: 15, tagSize: 12, seat: 36, hull: 22 },
      ...{ loadSize: 12, apart: 28, cell: 50, line: 8, above: 10 },
    },
    train: {
      ...{ ends: 15, widest: 420, pace: 26, size: 13, length: 26, lengthSize: 14, lengthRoom: 64 },
      ...{ train: 32, bridge: 26, roof: 12, flag: 24, note: 32 },
    },
    board: { tile: 46, gap: 6, pad: 8, size: 20 },
    counters: {
      ...{ pitch: 16, pad: 6, gap: 8, number: 22, numberSize: 18, words: 16, wordsSize: 12 },
      ...{ above: 4, between: 26, mini: 12, rest: 44, restRead: 24, restWidth: 40, size: 16 },
    },
    days: {
      ...{ widest: 420, line: 18, size: 12.5, numberSize: 15, end: 34, mover: 30, lanes: 8 },
      ...{ between: 8, above: 6 },
    },
    stream: {
      ...{ widest: 420, views: 30, viewsWidth: 260, line: 20, size: 13, numberSize: 15 },
      ...{ lane: 34, mover: 30, name: 14, bank: 14, arrow: 14, gap: 4, above: 6 },
    },
    log: {
      ...{
        head: 26,
        row: 24,
        size: 15,
        small: 12,
        index: 24,
        minutes: 34,
        clock: 42,
        sign: 20,
        arrow: 14,
        picture: 22,
      },
      ...{ widest: 420, between: 8, title: 16, titleSize: 13 },
    },
  },
  ipad: {
    edge: 8,
    top: 12,
    above: 18,
    jugs: {
      ...{ tall: 170, tallOnWays: 130, least: 36, width: 92, gap: 30, kit: 64 },
      ...{ takes: 28, takesSize: 18, holds: 34, holdsSize: 24 },
    },
    road: {
      ...{ picture: 60, band: 38, line: 26, size: 16, gapSize: 20 },
      ...{ button: 44, buttonWidth: 200, buttonLeast: 96, buttonSize: 17, undo: 200, undoGap: 12 },
      pills: { above: 8, height: 48, least: 60, pad: 16, size: 22, gap: 12 },
    },
    sides: {
      ...{ widest: 600, least: 150, face: 62, tag: 20, tagSize: 15, seat: 54, hull: 30 },
      ...{ loadSize: 15, apart: 40, cell: 72, line: 12, above: 14 },
    },
    train: {
      ...{ ends: 20, widest: 720, pace: 34, size: 17, length: 32, lengthSize: 18, lengthRoom: 84 },
      ...{ train: 50, bridge: 40, roof: 16, flag: 32, note: 42 },
    },
    board: { tile: 66, gap: 12, pad: 12, size: 28 },
    counters: {
      ...{ pitch: 27, pad: 10, gap: 24, number: 30, numberSize: 24, words: 22, wordsSize: 15 },
      ...{ above: 6, between: 36, mini: 18, rest: 52, restRead: 34, restWidth: 60, size: 22 },
    },
    days: {
      ...{ widest: 640, line: 26, size: 16, numberSize: 20, end: 56, mover: 48, lanes: 12 },
      ...{ between: 16, above: 12 },
    },
    stream: {
      ...{ widest: 720, views: 40, viewsWidth: 360, line: 28, size: 17, numberSize: 20 },
      ...{ lane: 52, mover: 48, name: 20, bank: 20, arrow: 22, gap: 8, above: 12 },
    },
    log: {
      ...{
        head: 34,
        row: 30,
        size: 18,
        small: 14,
        index: 36,
        minutes: 46,
        clock: 58,
        sign: 26,
        arrow: 20,
        picture: 28,
      },
      ...{ widest: 440, between: 20, title: 20, titleSize: 16 },
    },
  },
};

/** The room between two jugs' parts, where the ring round the one chosen lies. */
const APART = 8;

/** The least side of what a tap acts on. */
export const TARGET = 24;

export interface LaidJug {
  readonly id: string;
  /** The jug with what is written over and under it: what a tap lands on. */
  readonly box: Box;
  readonly body: Box;
  /** The lines over the rim and under the floor. */
  readonly takes: Box;
  readonly holds: Box;
}

export interface LaidJugs {
  readonly tap: Box | null;
  readonly sink: Box | null;
  readonly jugs: readonly LaidJug[];
}

export interface LaidLane {
  readonly id: string;
  /** The top of the lane its picture goes along. */
  readonly y: number;
  /** The line of its name and pace. */
  readonly line: Box;
}

export interface LaidRoad {
  /** The road's line between its ends, where a mover's middle goes. */
  readonly from: number;
  readonly to: number;
  readonly band: Box;
  readonly lanes: readonly [LaidLane, LaidLane];
  /** The line for the tutor's words on what a minute does. */
  readonly note: Box;
  readonly button: Box | null;
  /**
   * The right end of the undo and reset beside the button, at their middle height; null with no
   * button, or on a panel too narrow for the three, where they are a bar over it.
   */
  readonly undo: Point | null;
  readonly options: LaidOptions;
}

/** The numbers of a riddle's row. */
type LaidOptions = readonly LaidPill<Numbered>[];

/** A number of a riddle's row, with its label. */
export interface Numbered {
  readonly number: number;
  readonly label: string;
}

export interface Layout {
  readonly device: Device;
  readonly width: number;
  readonly height: number;
  readonly jugs: LaidJugs | null;
  readonly road: LaidRoad | null;
  readonly sides: LaidSides | null;
  readonly train: LaidTrain | null;
  readonly board: LaidBoard | null;
  /** The picture of a mode whose drawing has files of its own. */
  readonly own: LaidCounters | LaidDays | LaidStream | null;
  readonly logs: readonly LaidLog[];
}

/**
 * The jugs with the tap and the sink from a top, centred in the width on one floor; lower over two
 * ways, whose logs are to be seen whole with the jugs on a phone's sheet.
 */
function layJugs(scene: JugScene, width: number, s: Sizes): { laid: LaidJugs; bottom: number } {
  const j = s.jugs;
  const room = width - 2 * s.edge;
  const count = scene.jugs.length;
  const kit = scene.tap ? 2 * (j.kit + j.gap) : 0;
  const own = Math.min(j.width, (room - kit - (count - 1) * j.gap) / count);
  const all = kit + count * own + (count - 1) * j.gap;
  const largest = Math.max(...scene.jugs.map(({ capacity }) => capacity));
  const tall = scene.ways === null ? j.tall : j.tallOnWays;
  const floor = s.top + j.takes + tall;
  let x = (width - all) / 2;
  const stand = (y: number): Box => {
    const box = { x, y, width: j.kit, height: j.kit };
    x += j.kit + j.gap;
    return box;
  };
  const tap = scene.tap ? stand(floor - j.kit) : null;
  const jugs = scene.jugs.map(({ id, capacity }): LaidJug => {
    const height = Math.max(j.least, (capacity / largest) * tall);
    const body = { x, y: floor - height, width: own, height };
    x += own + j.gap;
    // Short of the next jug's, so that the ring round the jug chosen lies on no other.
    const wide = own + j.gap - APART;
    const left = body.x - (wide - own) / 2;
    const over = { x: left, y: body.y - j.takes, width: wide, height: j.takes };
    const under = { x: over.x, y: floor, width: wide, height: j.holds };
    return {
      id,
      body,
      takes: over,
      holds: under,
      box: { x: over.x, y: over.y, width: wide, height: j.takes + height + j.holds },
    };
  });
  const sink = scene.tap ? stand(floor - j.kit) : null;
  return { laid: { tap, sink, jugs }, bottom: floor + j.holds };
}

/**
 * The button that makes a move from a top, with the undo and reset beside it: in the middle where
 * they leave it room, alone on a panel too narrow for them.
 */
function layButton(width: number, top: number, s: Sizes): LaidButton & { readonly bottom: number } {
  const r = s.road;
  const right = width - s.edge;
  const free = right - r.undo - r.undoGap;
  const beside = free - s.edge >= r.buttonLeast;
  const own = beside ? Math.min(r.buttonWidth, free - s.edge) : r.buttonWidth;
  const middle = (width - own) / 2;
  const x = beside ? Math.min(middle, free - own) : middle;
  return {
    button: { x, y: top, width: own, height: r.button },
    undo: beside ? { x: right, y: top + r.button / 2 } : null,
    bottom: top + r.button,
  };
}

/** A riddle's row of numbers from a top; nothing where the scene lays none. */
function layGuesses(
  box: readonly number[] | null,
  width: number,
  top: number,
  s: Sizes,
): { readonly options: LaidOptions; readonly bottom: number } {
  const numbers = box?.map((number) => ({ number, label: String(number) })) ?? null;
  const { laid, bottom } = pillsUnder(numbers, width, s.edge, top, s.road.pills);
  return { options: laid, bottom };
}

/**
 * The road from a top: a lane, the line between the two, the other lane, then the words and the
 * button with the undo and reset beside it, the button in the middle where they leave it room, alone
 * on a panel too narrow for them; or a riddle's row of numbers.
 */
function layRoad(
  scene: RoadScene,
  width: number,
  s: Sizes,
  hosted: boolean,
): { laid: LaidRoad; bottom: number } {
  const r = s.road;
  const [a, b] = scene.road.movers;
  const across = (y: number, height: number): Box => ({
    x: s.edge,
    y,
    width: width - 2 * s.edge,
    height,
  });
  const upper = s.top + r.line;
  const band = across(upper + r.picture, r.band);
  const lower = band.y + r.band;
  const under = lower + r.picture;
  const note = across(under + r.line, r.line);
  let bottom = note.y + note.height;
  const run = scene.minute && !hosted ? layButton(width, bottom, s) : null;
  bottom = run?.bottom ?? bottom;
  const { options, bottom: foot } = layGuesses(scene.box, width, bottom, s);
  bottom = foot;
  return {
    laid: {
      from: s.edge + r.picture / 2,
      to: width - s.edge - r.picture / 2,
      band,
      lanes: [
        { id: a.id, y: upper, line: across(s.top, r.line) },
        { id: b.id, y: lower, line: across(under, r.line) },
      ],
      note,
      button: run?.button ?? null,
      undo: run?.undo ?? null,
      options,
    },
    bottom,
  };
}

/** Where a mover's middle stands on the laid road at a minute, whole or a part of one. */
export function middleAt(l: LaidRoad, road: Road, lane: 0 | 1, minute: number): number {
  const [low, high] = [Math.floor(minute), Math.ceil(minute)];
  const mover = road.movers[lane];
  const place = placeAt(mover, low) + (placeAt(mover, high) - placeAt(mover, low)) * (minute - low);
  return l.from + ((l.to - l.from) * place) / road.length;
}

/**
 * The logs under a top: the scene's own, centred, or the two ways' side by side; none under a
 * riddle's row, and of two days and of a stream, which keep none.
 */
function layLogs(scene: Scene, width: number, top: number, s: Sizes): LaidLog[] {
  const room = width - 2 * s.edge;
  if ("ways" in scene && scene.ways !== null) {
    const own = (room - s.log.between) / 2;
    const lines = wayLines(scene);
    return scene.ways.map((way, i) =>
      layLog(
        scene,
        way,
        { x: s.edge + i * (own + s.log.between), y: top, width: own },
        lines,
        s.log,
      ),
    );
  }
  if (!keepsLog(scene)) return [];
  const own = Math.min(room, s.log.widest);
  const at = { x: (width - own) / 2, y: top, width: own };
  return [layLog(scene, null, at, logLines(scene), s.log)];
}

/** Whether a tap on a button makes the moves of a scene, but for a road's. */
function buttoned(scene: Scene): boolean {
  if (scene.mode === "boat") return scene.cross;
  if (scene.mode === "things") return scene.turn;
  if (scene.mode === "train") return scene.second;
  if (scene.mode === "days") return scene.meet;
  return scene.mode === "stream" && scene.moves.includes("minute");
}

/** The picture of a mode whose drawing has files of its own, from the top. */
function layOwn(scene: Scene, width: number, s: Sizes, hosted: boolean) {
  const button = buttoned(scene) && !hosted;
  const foot =
    (box: readonly number[] | null) =>
    (y: number): Foot =>
      button
        ? { ...layButton(width, y, s), options: [] }
        : { button: null, undo: null, ...layGuesses(box, width, y, s) };
  if (scene.mode === "counters") return layCounters(scene, width, s.top, s.edge, s.counters);
  if (scene.mode === "days") {
    return layDays(scene, width, s.top, s.edge, s.days, foot(scene.box));
  }
  return scene.mode === "stream"
    ? layStream(scene, width, s.top, s.edge, s.stream, hosted, foot(scene.box))
    : null;
}

/**
 * The panel laid for a scene at a width and, `hosted`, on a child's task whose touches the host
 * takes, without the button that makes a move and its room.
 */
export function layout(scene: Scene, width: number, hosted = false): Layout {
  const on = device(width);
  const s = SIZES[on];
  const jugs = scene.mode === "jugs" ? layJugs(scene, width, s) : null;
  const road = scene.mode === "road" ? layRoad(scene, width, s, hosted) : null;
  const button = buttoned(scene) && !hosted ? (y: number) => layButton(width, y, s) : null;
  const sides = onSides(scene) ? laySides(scene, width, s.top, s.edge, s.sides, button) : null;
  const train =
    scene.mode === "train"
      ? layTrain(
          scene,
          width,
          s.top,
          s.train,
          button ?? ((y) => layGuesses(scene.box, width, y, s)),
        )
      : null;
  const board = scene.mode === "board" ? layBoard(scene, width, s.top, s.edge, s.board) : null;
  const own = layOwn(scene, width, s, hosted);
  const picture = (jugs ?? road ?? sides ?? train ?? board ?? own)?.bottom ?? 0;
  const logs = layLogs(scene, width, picture + s.above, s);
  const bottom = Math.max(picture, ...logs.map(({ box }) => box.y + box.height));
  return {
    device: on,
    width,
    height: bottom + s.top,
    jugs: jugs?.laid ?? null,
    road: road?.laid ?? null,
    sides: sides?.laid ?? null,
    train: train?.laid ?? null,
    board: board?.laid ?? null,
    own: own?.laid ?? null,
    logs,
  };
}
