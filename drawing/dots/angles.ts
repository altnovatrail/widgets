// Where the panel of dots lays points and lines with angles marked, in CSS pixels, from the scene
// and the width alone: the picture as large as the room holds, its points and every stretch of its
// lines, those not drawn yet among them; the arc of each angle, wider where another lies within it;
// and the words, each where it is clear of the lines and of the words before it — a point's name past
// the lines that meet there, an angle's number on the line that halves it, a length beside its side —,
// with room for the widest a state or the tutor may write there, so that no state moves a word.
// Nothing here names the DOM: what a state shows of it is anglesShown.ts's, and what a
// finger taps of it is anglesTaps.ts's.
import {
  type Angles,
  anglePart,
  cornerAt,
  type Ray,
  sideOn,
  sidesOf,
  stretchesOf,
  stretchesOn,
  turnTo,
} from "../../kinds/dots/angles.js";
import type { Scene } from "../../kinds/dots/kind.js";
import type { Device } from "../cards/picture.js";
import { type Box, boxAround, boxRound, type Point } from "../frame.js";
import { wordsWidth } from "../line/words.js";
import {
  ALONG,
  arcPoints,
  between,
  crosses,
  type LaidAngles,
  type LaidCorner,
  type LaidLength,
  type LaidSide,
  long,
  off,
  towards,
  wayTo,
} from "./anglesForm.js";
import { apart, LEAST, targetsOf } from "./anglesTaps.js";
import {
  answerOf,
  isSquare,
  lengthSaid,
  markedOf,
  mayWrite,
  sidePart,
  wordsOf,
} from "./anglesWords.js";
import { boxAt, Clear, TIGHT } from "./clear.js";
import { band } from "./geometry.js";
import { laySum, sumRoom } from "./under.js";

/** The sizes of the picture by the device, and its height over a row of options. */
const SIZE = {
  phone: { room: { width: 288, height: 206 }, over: 176, type: 14, name: 14, arc: 17, ring: 9 },
  ipad: { room: { width: 480, height: 340 }, over: 282, type: 18, name: 18, arc: 25, ring: 12 },
} as const;
type Sizes = (typeof SIZE)[Device];

/** How far apart the arcs of one angle lie, and how much an arc grows round an angle within its own. */
const BETWEEN_ARCS = 4;
/** The band along a side that a mark is read against, and the one a finger taps it in. */
const BAND = 12;
const TAP = 24;
/** Half a tick across a side. */
const TICK = 6;
/** Half the room of a line's arrowheads. */
const ARROW = 8;
/** How far past its arc an angle's number stands before it goes outside the angle. */
const PAST = 34;
/** How much further out than its arc an option's angles lie in an angle, and every other of them. */
const FAN = 1.9;
export const FAN_STEP = 4;
/** An angle so narrow has its arc further out, where the arc is long enough to see. */
const NARROW = 35;

/** The sides of every triangle of the picture, as its lines have them. */
const trianglesSides = ({ lines, triangles }: Angles): string[] => [
  ...new Set(
    triangles.flatMap(({ points: [a, b, c] }) =>
      [`${a}${b}`, `${b}${c}`, `${a}${c}`].map((side) => sideOn(lines, side) as string),
    ),
  ),
];

/** The picture at a scale, its points from a corner of its own, before it is set in the panel. */
type Pictured = Omit<
  LaidAngles,
  "angles" | "goal" | "panel" | "sum" | "answer" | "taps" | "bottom"
> & {
  readonly box: Box;
};

function pictured(scene: Scene, angles: Angles, s: Sizes, scale: number): Pictured {
  const at = new Map(
    angles.points.map(({ name, x, y }) => [name, { x: x * scale, y: y * scale }] as const),
  );
  const named = (name: string | undefined): Point => at.get(name as string) as Point;
  const lines = angles.lines.map((line) => [...line].map(named));
  const clear = new Clear();
  for (const line of lines) clear.line(line);

  const ways = angles.lines.map((line) => wayTo(named(line[0]), named(line.at(-1))));
  const wayOf = ({ line, forward }: Ray) => (ways[line] as number) + (forward ? 0 : 180);
  const marked = markedOf(scene, angles).map((one) => {
    const [from, to] = [wayOf(one.rays[0]), wayOf(one.rays[1])];
    return { ...one, vertex: named(one.at[1]), from, turn: turnTo(from, to) };
  });
  const holds = (one: (typeof marked)[number], way: number) => {
    const turn = turnTo(one.from, way) * Math.sign(one.turn);
    return turn > 1 && turn < Math.abs(one.turn) - 1;
  };
  const reach = ({ line, forward }: Ray, middle: string | undefined) => {
    const names = angles.lines[line] as string;
    const i = names.indexOf(middle as string);
    return long(named(middle), named(names[forward ? i + 1 : i - 1]));
  };
  /** The directions of the lines that leave a point. */
  const raysAt = (name: string): number[] =>
    angles.lines.flatMap((line, i) => {
      const on = line.indexOf(name);
      return on === -1
        ? []
        : [
            ...(on > 0 ? [(ways[i] as number) + 180] : []),
            ...(on < line.length - 1 ? [ways[i] as number] : []),
          ];
    });
  const square = (corner: number | null) => corner !== null && isSquare(angles, corner);
  /** The arc of each angle: further out in a narrow one, and round every angle marked within it. */
  const radii = marked.map((one) => {
    const nested = marked.filter(
      (other) =>
        other !== one &&
        other.at[1] === one.at[1] &&
        Math.abs(other.turn) < Math.abs(one.turn) - 1 &&
        holds(one, other.from + other.turn / 2),
    ).length;
    const arc = Math.abs(one.turn) < NARROW ? s.arc * 1.5 : s.arc;
    const most = Math.min(...one.rays.map((ray) => reach(ray, one.at[1]))) * 0.55;
    // The square of a right angle stays within the arcs of the angles that share its corner.
    return Math.min(arc + (nested > 0 && !square(one.corner) ? s.arc * 0.7 : 0), most);
  });
  const arcsOf = (corner: number | null): number => {
    if (corner === null) return 1;
    if (square(corner)) return 0;
    const group = angles.alike.findIndex((one) => one.includes(corner));
    // Angles of no group have one arc, so that a group of two arcs is told from them.
    return group === -1
      ? 1
      : angles.corners.length > (angles.alike[0] as readonly number[]).length
        ? group + 2
        : group + 1;
  };
  for (const [i, one] of marked.entries()) {
    if (one.corner !== null)
      clear.line(arcPoints(one.vertex, one.from, one.turn, (radii[i] as number) + BETWEEN_ARCS));
  }

  const ticks = angles.equal.flatMap((group, i) => group.map((side) => ({ side, count: i + 1 })));
  const counted = new Map(ticks.map(({ side, count }) => [side, count] as const));
  const allSides = [...new Set([...sidesOf(angles), ...counted.keys()])];
  /** The first of some places along a side that is no point of its line, where a tick would be lost. */
  const offPoints = (side: string, places: readonly number[]) => {
    const tried = places.map((t) => between(named(side[0]), named(side[1]), t));
    const clearAt = (place: Point) => [...at.values()].every((point) => long(point, place) > 9);
    return tried.find(clearAt) ?? (tried[0] as Point);
  };
  const halfway = (side: string) => offPoints(side, ALONG);
  /** Where a learner's tick, or an option's, goes on a side: past the scene's own. */
  const ownOf = (side: string) =>
    counted.has(side) ? offPoints(side, [0.66, 0.34, 0.76]) : halfway(side);
  const played = [
    ...(scene.plays.has("tick") ? stretchesOf(angles) : []),
    ...(scene.plays.has("suppose") ? trianglesSides(angles) : []),
  ];
  const ticked = [...[...counted.keys()].map(halfway), ...played.map(ownOf)];
  for (const at of ticked) clear.box(boxAround([at], TICK + 1));

  const parallel = angles.parallel.flatMap((group, i) =>
    group.map((line) => {
      const on = lines[line] as readonly Point[];
      // On what is drawn of the line from the first, so that no arrowhead stands on nothing.
      const drawn = stretchesOn(angles.lines[line] as string).filter(
        (one) => !angles.ahead.includes(one),
      );
      const [a, b] = [named(drawn[0]?.[0]), named(drawn.at(-1)?.[1])];
      const way = ways[line] as number;
      const along = Math.abs(turnTo(ways[group[0] as number] as number, way)) > 90;
      const places = ALONG.map((t) => between(a, b, t));
      const at =
        places.find(
          (place) =>
            on.every((point) => long(point, place) > 14) &&
            ticked.every((tick) => long(tick, place) > 16),
        ) ?? (places[0] as Point);
      clear.box(boxAround([at], ARROW));
      return { at, way: along ? way + 180 : way, count: i + 1 };
    }),
  );

  // A point's name goes where its lines leave the most room, and into an angle marked last of all.
  const height = (type: number) => type * 0.86;
  const points = angles.points.map(({ name }) => {
    const vertex = named(name);
    const rays = raysAt(name);
    const around = Array.from({ length: 24 }, (_, i) => i * 15)
      .map((way) => {
        const free = Math.min(...rays.map((ray) => Math.abs(turnTo(ray, way))));
        const held = marked.some(
          (one) => one.corner !== null && one.at[1] === name && holds(one, way),
        );
        return { way, free: Math.min(free, 100) - (held ? 90 : 0) };
      })
      .sort((a, b) => b.free - a.free);
    const size = { width: wordsWidth(name, s.name), height: height(s.name) };
    const places = [s.name * 0.8, s.name * 0.95, s.name * 1.15].flatMap((by) =>
      around.slice(0, 12).map(({ way }) => off(vertex, way, by)),
    );
    const label = clear.take(places, size) as Point;
    return { name, at: vertex, label, box: boxRound(boxAround([vertex], 4), boxAt(label, size)) };
  });

  // The narrower first, so that an angle within another keeps its number within itself.
  const placed = new Map<number, LaidCorner>();
  const byTurn = [...marked.entries()].sort(([, a], [, b]) => Math.abs(a.turn) - Math.abs(b.turn));
  for (const [i, one] of byTurn) {
    const radius = radii[i] as number;
    const { vertex, from, turn, corner, value } = one;
    const size = {
      width: Math.max(...mayWrite(scene, angles, one).map((text) => wordsWidth(text, s.type)), 0),
      height: height(s.type),
    };
    const arcs = arcsOf(corner);
    const past = radius + Math.max(0, arcs - 1) * BETWEEN_ARCS + 2;
    const most = Math.max(past + PAST, Math.min(...one.rays.map((ray) => reach(ray, one.at[1]))));
    /** Whether no other line of the picture lies between the corner and a place within it. */
    const near = (at: Point) => {
      const way = wayTo(vertex, at);
      const start = off(vertex, way, 2);
      return !lines.some((line, i) =>
        one.rays.some((ray) => ray.line === i) || line.some((point) => long(point, vertex) < 1)
          ? false
          : line.slice(1).some((b, j) => crosses(start, at, line[j] as Point, b)),
      );
    };
    const within = function* (least: number, last: number): Generator<Point> {
      for (let by = least; by < last; by += 2) {
        for (const part of [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]) {
          const way = towards(from + turn * part);
          const half = (Math.abs(way.x) * size.width + Math.abs(way.y) * size.height) / 2;
          yield off(vertex, from + turn * part, by + half);
        }
      }
    };
    const sign = Math.sign(turn);
    /** Past a side of the angle, but not past another line from its corner. */
    const beside = function* (): Generator<Point> {
      for (let by = past; by < past + 20; by += 2) {
        for (const aside of [14, 22, 30, 40, 52, 66]) {
          for (const [side, to] of [
            [from, -sign],
            [from + turn, sign],
          ] as const) {
            const way = side + to * aside;
            const barred = raysAt(one.at[1] as string).some((ray) => {
              const by = turnTo(side, ray) * to;
              return by > 1 && by < aside + 12;
            });
            const out = towards(way);
            const half = (Math.abs(out.x) * size.width + Math.abs(out.y) * size.height) / 2;
            if (!barred) yield off(vertex, way, by + half - radius * 0.4);
          }
        }
      }
    };
    // Along the line that halves the angle first, then nearer one of its sides; where the angle is too
    // narrow to hold it near its corner, or another line cuts it off, past a side; else a little
    // closer to the lines, or further in.
    const inner = [...within(past, past + PAST)].filter(near);
    const label =
      size.width === 0
        ? off(vertex, from + turn / 2, radius)
        : (clear.find(inner, size) ??
          clear.find(beside(), size) ??
          clear.find(inner, size, TIGHT) ??
          (clear.take(within(past, most), size) as Point));
    const sector = [vertex, ...arcPoints(vertex, from, turn, past + 2)];
    const round = boxAround(sector, 0);
    placed.set(i, {
      at: one.at,
      id: anglePart(one.at),
      vertex,
      from,
      turn,
      radius,
      arcs,
      label,
      size,
      words: corner === null ? "" : wordsOf(scene, angles, corner),
      value,
      sector,
      shape: sector,
      box: size.width === 0 ? round : boxRound(round, boxAt(label, size)),
      target: round,
      marked: corner !== null,
    });
  }
  const corners = marked.map((_, i) => placed.get(i) as LaidCorner);

  // The picture's middle, which a length stands on the far side of its own side from.
  const all = [...at.values()];
  const round = boxAround(all, 0);
  const middle = { x: round.x + round.width / 2, y: round.y + round.height / 2 };
  const answer = answerOf(scene, angles);
  const { goal } = scene;
  const asked =
    goal !== null && "angles" in goal && "side" in goal.angles ? goal.angles.side : undefined;
  const written = [
    ...angles.lengths.map(({ side, length }) => ({
      side,
      words: lengthSaid(length, angles.unit),
      most: lengthSaid(length, angles.unit),
    })),
    ...(asked === undefined ? [] : [{ side: asked, words: "?", most: answer?.words ?? "?" }]),
  ];
  const stretches = new Set(stretchesOf(angles));
  // A length of several stretches together stands past a line of its own beside them all, laid after
  // the lengths of one stretch each, which it clears.
  const isRun = ({ side }: { readonly side: string }) => !stretches.has(side);
  const inOrder = [...written.filter((one) => !isRun(one)), ...written.filter(isRun)];
  const lengths = inOrder.map(({ side, words, most }): LaidLength => {
    let [a, b] = [named(side[0]), named(side[1])];
    const size = { width: wordsWidth(most, s.type), height: height(s.type) };
    const way = wayTo(a, b);
    const ways = [way - 90, way + 90].sort((one, other) => {
      const far = (by: number) => long(off(between(a, b, 0.5), by, 1), middle);
      return far(other) - far(one);
    });
    const beside = isRun({ side })
      ? ways
          .flatMap((out) => [20, 24, 28, 32, 36].map((by) => ({ out, by })))
          .find(({ out, by }) => !clear.through(off(a, out, by), off(b, out, by)))
      : undefined;
    if (beside !== undefined) {
      const { out, by } = beside;
      [a, b] = [off(a, out, by), off(b, out, by)];
      ways.splice(0, 2, out);
      clear.line([a, b]);
    }
    const run = beside === undefined ? null : ([a, b] as const);
    const places = function* (): Generator<Point> {
      for (const gaps of [
        [5, 8, 11],
        [16, 21, 26],
      ]) {
        for (const out of ways) {
          const to = towards(out);
          const half = (Math.abs(to.x) * size.width + Math.abs(to.y) * size.height) / 2;
          for (const t of ALONG) {
            for (const gap of gaps) yield off(between(a, b, t), out, gap + half);
          }
        }
      }
    };
    return { side, at: clear.take(places(), size) as Point, size, words, run };
  });

  const sides = allSides.map((side): LaidSide => {
    const [from, to] = [named(side[0]), named(side[1])];
    const outline = band(from, to, BAND);
    const half = halfway(side);
    return {
      side,
      id: sidePart(side),
      from,
      to,
      stretch: stretches.has(side),
      ticks: counted.get(side) ?? 0,
      middle: half,
      own: ownOf(side),
      outline,
      shape: band(from, to, TAP),
      target: boxAround([half], LEAST / 2),
    };
  });

  const box = [
    ...points.map((point) => point.box),
    ...corners.filter((one) => one.marked || one.size.width > 0).map((one) => one.box),
    ...lengths.map((one) => boxAt(one.at, one.size)),
    ...lengths.flatMap(({ run }) => (run === null ? [] : [boxAround(run, TICK)])),
  ].reduce(boxRound, boxAround(all, 2));
  const taps = targetsOf(scene, sides, corners, (one) => {
    const rays = marked.find(({ at }) => at === one.at)?.rays ?? [];
    return Math.min(...rays.map((ray) => reach(ray, one.at[1])));
  });
  return {
    type: s.type,
    name: s.name,
    points,
    sides: taps.sides,
    corners: taps.corners,
    lengths,
    parallel,
    regular: angles.regular.map((figure) => [...figure].map(named)),
    box,
  };
}

/** A thing of the picture moved with it: every point and box in it, whatever holds them. */
function moved<Thing>(thing: Thing, by: Point): Thing {
  if (typeof thing !== "object" || thing === null) return thing;
  if (Array.isArray(thing)) return thing.map((one) => moved(one, by)) as Thing;
  const entries = Object.entries(thing).map(([name, value]) => [
    name,
    typeof value === "number" && (name === "x" || name === "y")
      ? value + by[name]
      : moved(value, by),
  ]);
  return Object.fromEntries(entries) as Thing;
}

/** How far from its corner an option's angles reach that are laid in an angle, at the most. */
export const fanned = ({ radius }: Pick<LaidCorner, "radius">): number => radius * FAN + FAN_STEP;

/** The picture of a scene of angles from a height down; null on any other scene. */
export function layAngles(
  scene: Scene,
  on: Device,
  edge: number,
  width: number,
  top: number,
): LaidAngles | null {
  const { angles } = scene;
  if (angles === null) return null;
  const s = SIZE[on];
  const room = {
    width: Math.min(s.room.width, width - 2 * edge),
    height: scene.box.length > 0 ? s.over : s.room.height,
  };
  const drawn = boxAround(angles.points, 0);
  // The words round the points take a room of their own that no scale tells, so the scale is found
  // by laying the picture, a little smaller each time until it fits.
  let scale = Math.min(room.width / drawn.width, room.height / Math.max(drawn.height, 1));
  let laid = pictured(scene, angles, s, scale);
  for (let tries = 0; tries < 40; tries++) {
    if (laid.box.width <= room.width && laid.box.height <= room.height) break;
    const over = Math.max(laid.box.width / room.width, laid.box.height / room.height);
    scale /= Math.max(1.01, 1 + (over - 1) * 0.9);
    laid = pictured(scene, angles, s, scale);
  }
  const { box, ...picture } = laid;
  const by = { x: (width - box.width) / 2 - box.x, y: top - box.y };
  const answer = answerOf(scene, angles);
  const sums = scene.plays.has("suppose") || (answer !== null && answer.sum !== null);
  const set = moved(picture, by);
  // An option's angles may pass the one they are laid in, and turn under it.
  const asksAngle = scene.goal !== null && "angles" in scene.goal && "angle" in scene.goal.angles;
  const fans =
    scene.plays.has("suppose") && asksAngle ? set.corners.filter((one) => one.marked) : [];
  const foot = Math.max(top + box.height, ...fans.map((one) => one.vertex.y + fanned(one) + 2));
  // One finger taps all of them or none: a picture too dense for it is solved with the pen.
  const played = (["prolong", "carry", "tick", "fill"] as const).filter((n) => scene.plays.has(n));
  const reached = [
    ...(scene.plays.has("carry") || scene.plays.has("fill")
      ? set.corners.filter((one) => one.marked).map((one) => one.target)
      : []),
    ...(scene.plays.has("prolong") || scene.plays.has("tick")
      ? set.sides.filter((side) => side.stretch).map((side) => side.target)
      : []),
  ];
  const taps = apart(reached) ? played : [];
  const bottom = foot + (sums ? sumRoom(s.type) : 0);
  return {
    ...set,
    angles,
    goal: scene.goal !== null && "angles" in scene.goal ? scene.goal.angles : null,
    panel: { x: edge, y: top, width: width - 2 * edge, height: foot - top },
    sum: sums ? laySum(s.type, edge, width, foot) : null,
    answer,
    taps: new Set(taps),
    bottom,
  };
}

/** The angle an ID of a part names, among those laid. */
export const cornerLaid = (laid: LaidAngles, at: string): LaidCorner | undefined => {
  const marked = cornerAt(laid.angles, at);
  const spelled = laid.angles.corners[marked]?.at ?? at;
  const other = [...spelled].reverse().join("");
  return laid.corners.find((one) => one.at === spelled || one.at === other);
};
