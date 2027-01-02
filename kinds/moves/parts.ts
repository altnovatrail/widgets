// The parts of a scene of moves, each with its ID, which the widget's parts carry and a handle, a
// mark of the pen and a lesson's step name. Of jugs: the tap, each jug with the number of litres
// under it, the sink. Of a road: each mover, the gap between them and the button of a minute. Of
// each the log, its lines counted from the top, the first the state before any move, and in each
// line its numbers; or, where the scene tells two ways, the log of each. Of a road or a
// train with a riddle's row the numbers of the row stand in place of the button and the log. Of a
// river: the two banks, the boat, each rider with a place of its own among those of its sort, each
// two who may not be left together, and the button that crosses; of things turned over each of them, counted from the left, and the
// button that turns; and in a line of their logs who stood where and who crossed, or the row and
// how many stand up. Of a train: it, the bridge or the post it passes, a tunnel and a tree by the
// same names, the number of each length, places on its way and the button of a second; or in place
// of the bridge the other train with its length. Of a board each place a number was written at,
// counted from the left. Of beads each colour, each gap between two and its rest; of two days the two
// roads with their ends, the car and the one on foot, where they met, the piece of road not driven
// and the numbers told there, with the two buttons that move the place; of a river with its stream
// the bridge, what floats, the boats, the numbers told and the buttons of a minute and of the view.
// They follow the scene alone, never the state or the layout. A lesson's
// step may hide a number, so that a child finds it: of a jug, of the gap and of what a minute does
// to it, of a length, of a line, or a line's every number, of beads a gap or its rest, and any number
// told of two days or of a stream; and the places on a train's way.
import { type Bank, banks, inMinutes } from "./boat.js";
import { gaps } from "./counters.js";
import {
  type BoatScene,
  type CountersScene,
  type DaysScene,
  GAP,
  type Scene,
  type StreamScene,
  type TrainScene,
} from "./scene.js";
import type { Long } from "./trainScene.js";

export type Part =
  | {
      readonly id: string;
      readonly of: "tap" | "sink" | "gap" | "change" | "minute" | "log" | "boat" | "cross" | "turn";
    }
  | { readonly id: string; readonly of: "train" | "bridge" | "post" | "other" | "second" }
  | { readonly id: string; readonly of: "color"; readonly color: string }
  | { readonly id: string; readonly of: "between" | "left-over"; readonly gap: number }
  | { readonly id: string; readonly of: DaysPart | DaysNumber | StreamPart | StreamNumber }
  | { readonly id: string; readonly of: "rower"; readonly boat: string }
  | { readonly id: string; readonly of: "length"; readonly long: Long }
  | { readonly id: string; readonly of: "place"; readonly place: number }
  | { readonly id: string; readonly of: "bank"; readonly bank: Bank }
  | { readonly id: string; readonly of: "rider"; readonly rider: string }
  | { readonly id: string; readonly of: "apart"; readonly pair: number }
  | { readonly id: string; readonly of: "thing" | "tile"; readonly place: number }
  | { readonly id: string; readonly of: "jug" | "level"; readonly jug: string }
  | { readonly id: string; readonly of: "mover"; readonly mover: string }
  | { readonly id: string; readonly of: "way"; readonly way: string }
  | { readonly id: string; readonly of: "option"; readonly number: number }
  | {
      readonly id: string;
      readonly of: "line";
      readonly line: number;
      readonly way: string | null;
    }
  | {
      readonly id: string;
      readonly of: "number";
      readonly line: number;
      /**
       * The jug or the mover whose number it is, or `gap`; or what a river's or a row's line shows.
       */
      readonly column: string;
    };

export const TAP = "tap";
export const SINK = "sink";
export { GAP };
/** What a minute does to the gap, said under the road. */
export const CHANGE = "change";
export const MINUTE = "minute";
export const LOG = "log";
/** The boat, the button that takes it over and the one that turns things over. */
export const BOAT = "boat";
export const CROSS = "cross";
export const TURN = "turn";
/** The train, the bridge, the post or the other train it passes and the button of a second. */
export const TRAIN = "train";
export const BRIDGE = "bridge";
export const POST = "post";
export const OTHER = "other";
export const SECOND = "second";
/** The number of a length: the train's, the bridge's or the other train's. */
export const lengthPart = (long: Long): string => `${long}-length`;
/** A place on the train's way, counted from the left, from 1. */
export const placePart = (place: number): string => `place-${place}`;
/** The columns of a train's log: how far its front has gone, and how much of it is not off yet. */
export const FRONT = "front";
export const REST = "rest";
/** Beside another train, whose own column is `OTHER`: how much of the two has gone past the other. */
export const PASSED = "passed";
/** The columns of a board's log: the two wiped with their difference, the numbers left, their sum. */
export const PAIR = "pair";
export const LEFT = "left";
export const SUM = "sum";
/** The columns of the log of a river whose riders are told by their minutes, beside `SUM`. */
export const MINUTES = "minutes";
/** A colour of beads with their number, a gap between two colours and its rest, from 1. */
export const colorPart = (color: string): string => `color-${color}`;
export const gapPart = (gap: number): string => `gap-${gap}`;
export const restPart = (gap: number): string => `rest-${gap}`;
/**
 * Of two days: their roads, the home and the school of today's, the car, the one on foot, the place
 * they met and the piece of road the car did not drive; and the buttons that move the place nearer
 * to the school and farther from it.
 */
export const daysParts = [
  ...["usual", "today", "home", "school", "car", "walker", "meeting", "undriven"],
  ...["nearer", "farther"],
] as const;
export type DaysPart = (typeof daysParts)[number];
/** The numbers told there: how much sooner they are home, the clock where they met, how far it was. */
export const daysNumbers = ["sooner", "clock", "short"] as const;
export type DaysNumber = (typeof daysNumbers)[number];
/** Of a river with its stream: what floats, and the button that turns to the other view. */
export const streamParts = ["floats", "view"] as const;
export type StreamPart = (typeof streamParts)[number];
/** The numbers told there: the pace, the metres from the bridge, the minutes out, back and in all. */
export const streamNumbers = ["pace", "metres", "out", "back", "all"] as const;
export type StreamNumber = (typeof streamNumbers)[number];
export const rowerPart = (id: string): string => `boat-${id}`;
/** The columns of a log of things: the row as it stands, and how many of it stand up. */
export const ROW = "row";
export const UP = "up";
/**
 * A rider, by its sort and its place among those alike, from 1; and a thing by its place in the row.
 */
export const riderPart = (sort: string, n: number): string => `rider-${sort}-${n}`;
export const thingPart = (place: number): string => `thing-${place}`;
/** Two sorts of riders who may not be left together, by their pair's place in the scene, from 1. */
export const apartPart = (pair: number): string => `apart-${pair}`;
/** A place of a board, whatever number is written there now, from 1 at the left. */
export const tilePart = (place: number): string => `tile-${place}`;
export const jugPart = (id: string): string => `jug-${id}`;
export const levelPart = (id: string): string => `level-${id}`;
export const moverPart = (id: string): string => `mover-${id}`;
export const wayPart = (id: string): string => `way-${id}`;
/** A number of a riddle's row. */
export const optionPart = (n: number): string => `number-${n}`;
/** A line of the log, or of a way's, counted from 0 at the top. */
export const linePart = (line: number, way: string | null = null): string =>
  `${way === null ? LOG : wayPart(way)}.${line}`;
/** A number of a line of the log, by its column: a jug's or a mover's, or the gap's. */
export const numberPart = (line: number, column: string): string => `${linePart(line)}.${column}`;

/**
 * The columns of a scene's log, from the left: a jug or a mover by its ID, and the gap, `GAP`; on a
 * river who is on each bank after the crossing and, between them, who was aboard, or who was aboard
 * alone where crossings are told and nobody's place is; of things the row and how many stand up; of
 * a train how far its front has gone and how much of it is not off yet, or beside another how far
 * each has gone and how much of the two is past the other; of a board the two wiped, the numbers
 * left, but on two ways, whose logs are narrow, and their sum; of beads the two that went and how
 * many of each colour are left; on a river whose riders are told by their minutes who was aboard,
 * the minutes it took and those of all so far; of two days and of a stream none, for they keep no
 * log.
 */
export function columns(scene: Scene): readonly string[] {
  if (scene.mode === "days" || scene.mode === "stream") return [];
  if (scene.mode === "counters") {
    return [PAIR, ...scene.counters.colors.map(({ color }) => color)];
  }
  if (scene.mode === "boat" && inMinutes(scene.boat)) return [BOAT, MINUTES, SUM];
  if (scene.mode === "jugs") return scene.jugs.map(({ id }) => id);
  if (scene.mode === "road") return [...scene.road.movers.map(({ id }) => id), GAP];
  if (scene.mode === "things") return [ROW, UP];
  if (scene.mode === "train") {
    return scene.train.other === null ? [FRONT, REST] : [FRONT, OTHER, PASSED];
  }
  if (scene.mode === "board") return scene.ways === null ? [PAIR, LEFT, SUM] : [PAIR, SUM];
  const told = scene.ways !== null || scene.goal?.asks === "breaks";
  return told ? [BOAT] : ["near", BOAT, "far"];
}

/** Every rider of a river: its sort's place in the scene, and its own part. */
export const ridersOf = ({ boat }: BoatScene): readonly { sort: number; id: string }[] =>
  boat.riders.flatMap(({ id, count }, sort) =>
    Array.from({ length: count }, (_, n) => ({ sort, id: riderPart(id, n + 1) })),
  );

/**
 * The most lines of a log of beads or of crossings by their minutes, whose picture is tall, and of
 * each of two ways of beads: of a longer log the last lines are in sight.
 */
const FEW_LINES = 5;
const FEW_WAY_LINES = 6;

/** The lines of a way's log: as many as the longer way needs, so that both logs are of one height. */
export function wayLines(scene: Scene): number {
  const ways = "ways" in scene ? (scene.ways ?? []) : [];
  const all = Math.max(0, ...ways.map(({ moves }) => moves.length + 1));
  return scene.mode === "counters" ? Math.min(all, FEW_WAY_LINES) : all;
}

/** The lines the log of a scene with no ways has room for, its first among them. */
export function logLines(scene: Scene): number {
  const all = "log" in scene ? scene.log + 1 : 1;
  const tall = scene.mode === "counters" || (scene.mode === "boat" && inMinutes(scene.boat));
  return tall ? Math.min(all, FEW_LINES) : all;
}

/**
 * Whether a scene keeps a log of its own: none beside two ways or a riddle's row, of two days and of
 * a stream, nor of beads that are not changed.
 */
export function logs(scene: Scene): boolean {
  if (scene.mode === "days" || scene.mode === "stream") return false;
  if (scene.mode === "counters") return scene.ways === null && scene.moves.includes("change");
  return "ways" in scene ? scene.ways === null : scene.box === null;
}

/** Whether a step hides a number of a line: it alone, or its line whole. */
export const numberHidden = (hidden: ReadonlySet<string>, line: number, column: string): boolean =>
  hidden.has(linePart(line)) || hidden.has(numberPart(line, column));

/** The numbers of a riddle's row; none where the scene lays none. */
const guesses = (box: readonly number[] | null): Part[] =>
  (box ?? []).map((n) => ({ id: optionPart(n), of: "option", number: n }));

/** What a train passes: the other train or the bridge with its length, or the post. */
function passedBy({ bridge, other }: TrainScene["train"]): Part[] {
  if (other !== null) {
    return [
      { id: OTHER, of: "other" },
      { id: lengthPart("other"), of: "length", long: "other" },
    ];
  }
  return bridge === null
    ? [{ id: POST, of: "post" }]
    : [
        { id: BRIDGE, of: "bridge" },
        { id: lengthPart("bridge"), of: "length", long: "bridge" },
      ];
}

/** The train, what it passes with their lengths, the places on its way and the button. */
const passing = ({ train, box, second }: TrainScene): Part[] => [
  { id: TRAIN, of: "train" },
  { id: lengthPart("train"), of: "length", long: "train" },
  ...passedBy(train),
  ...train.places.map((_, i): Part => ({ id: placePart(i + 1), of: "place", place: i + 1 })),
  ...guesses(box),
  ...(second ? [{ id: SECOND, of: "second" } as const] : []),
];

/** The colours from the left, then the gaps and the rests the scene lays under them. */
const beaded = (scene: CountersScene): Part[] => [
  ...scene.counters.colors.map(({ color }): Part => ({ id: colorPart(color), of: "color", color })),
  ...(scene.gaps
    ? gaps.map((_, i): Part => ({ id: gapPart(i + 1), of: "between", gap: i + 1 }))
    : []),
  ...(scene.rests
    ? gaps.map((_, i): Part => ({ id: restPart(i + 1), of: "left-over", gap: i + 1 }))
    : []),
];

/** The two roads with all on them, the numbers told and the buttons. */
function twoDays(scene: DaysScene): Part[] {
  const left: ReadonlySet<DaysPart | DaysNumber> = new Set<DaysPart | DaysNumber>([
    ...(scene.walker === null ? (["walker"] as const) : []),
    ...(scene.days.usual === null ? (["clock"] as const) : []),
    ...(scene.meet ? [] : (["nearer", "farther"] as const)),
  ]);
  const all = [...daysParts.slice(0, -2), ...daysNumbers, ...daysParts.slice(-2)];
  return [
    ...all.filter((of) => !left.has(of)).map((of): Part => ({ id: of, of })),
    ...guesses(scene.box),
  ];
}

/** The numbers a river with its stream writes: what it tells or asks, and the minutes run. */
export const streamTold = ({ told, goal, floats, stream }: StreamScene): readonly StreamNumber[] =>
  streamNumbers.filter((of) => {
    if (of === "out" || of === "back") return stream.turns !== null;
    if (of === "all") return true;
    const asked = goal?.asks === "finds" && goal.of === of;
    return (asked || told.includes(of)) && (of === "pace" || floats !== null);
  });

const streamed = (scene: StreamScene): Part[] => [
  ...(scene.floats === null
    ? []
    : ([
        { id: BRIDGE, of: "bridge" },
        { id: "floats", of: "floats" },
      ] as const)),
  ...scene.stream.boats.map(({ id }): Part => ({ id: rowerPart(id), of: "rower", boat: id })),
  ...streamTold(scene).map((of): Part => ({ id: of, of })),
  ...guesses(scene.box),
  ...(scene.moves.includes("minute") ? [{ id: MINUTE, of: "minute" } as const] : []),
  ...(scene.moves.includes("view") ? [{ id: "view", of: "view" } as const] : []),
];

const pictured = (scene: Scene): Part[] => {
  if (scene.mode === "counters") return beaded(scene);
  if (scene.mode === "days") return twoDays(scene);
  if (scene.mode === "stream") return streamed(scene);
  if (scene.mode === "train") return passing(scene);
  if (scene.mode === "road") {
    return [
      ...scene.road.movers.map(({ id }): Part => ({ id: moverPart(id), of: "mover", mover: id })),
      { id: GAP, of: "gap" },
      ...(scene.gap ? [{ id: CHANGE, of: "change" } as const] : []),
      ...guesses(scene.box),
      ...(scene.minute ? [{ id: MINUTE, of: "minute" } as const] : []),
    ];
  }
  if (scene.mode === "boat") {
    return [
      ...banks.map((bank): Part => ({ id: bank, of: "bank", bank })),
      { id: BOAT, of: "boat" },
      ...ridersOf(scene).map(({ sort, id }): Part => {
        return { id, of: "rider", rider: scene.boat.riders[sort]?.id as string };
      }),
      ...scene.boat.apart.map((_, i): Part => ({ id: apartPart(i + 1), of: "apart", pair: i + 1 })),
      ...(scene.cross ? [{ id: CROSS, of: "cross" } as const] : []),
    ];
  }
  if (scene.mode === "things") {
    return [
      ...Array.from({ length: scene.things.count }, (_, i): Part => {
        return { id: thingPart(i + 1), of: "thing", place: i + 1 };
      }),
      ...(scene.turn ? [{ id: TURN, of: "turn" } as const] : []),
    ];
  }
  if (scene.mode === "board") {
    return scene.numbers.map((_, i) => ({ id: tilePart(i + 1), of: "tile", place: i + 1 }));
  }
  const jugs = scene.jugs.flatMap(({ id }): Part[] => [
    { id: jugPart(id), of: "jug", jug: id },
    { id: levelPart(id), of: "level", jug: id },
  ]);
  return scene.tap ? [{ id: TAP, of: "tap" }, ...jugs, { id: SINK, of: "sink" }] : jugs;
};

/** The parts a step may hide, but for the lines of a log: the numbers, and a train's places. */
const HIDES: ReadonlySet<Part["of"]> = new Set<Part["of"]>([
  ...(["level", "gap", "change", "length", "place", "between", "left-over"] as const),
  ...daysNumbers,
  ...streamNumbers,
]);

function logged(scene: Scene): Part[] {
  if ("ways" in scene && scene.ways !== null) {
    return scene.ways.flatMap(({ id: way }): Part[] => [
      { id: wayPart(way), of: "way", way },
      ...Array.from(
        { length: wayLines(scene) },
        (_, line): Part => ({ id: linePart(line, way), of: "line", line, way }),
      ),
    ]);
  }
  if (!logs(scene)) return [];
  const all: Part[] = [{ id: LOG, of: "log" }];
  for (let line = 0; line < logLines(scene); line++) {
    all.push({ id: linePart(line), of: "line", line, way: null });
    for (const column of columns(scene)) {
      all.push({ id: numberPart(line, column), of: "number", line, column });
    }
  }
  return all;
}

/**
 * Every part of the scene, in its order: the picture's from the left, then the log's from the top,
 * but the numbers and the places the step's hidden parts hide. Any other ID hides nothing: a line
 * hidden is there with its numbers asked.
 */
export function parts(scene: Scene, hidden: readonly string[] = []): Part[] {
  const gone = new Set(hidden);
  return [...pictured(scene), ...logged(scene)].filter((part) => {
    if (part.of === "number") return !numberHidden(gone, part.line, part.column);
    return !(HIDES.has(part.of) && gone.has(part.id));
  });
}
