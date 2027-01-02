// What a learner does with the angles of a picture, a scene of dots: leads a side on past its end,
// prolong; carries an angle that is known to one equal to it whatever the numbers are, carry; ticks
// a side as equal to another ticked, tick; and writes an angle's number, fill. An option of a fork
// lays angles one after another into one of them, to see whether they fill it, or ticks two sides
// and shows the angles across from them, which are equal only where the sides are. The goals, what
// answers them, and the one move that leads to each are here too.
import { fractionText } from "../../cores/arith.js";
import { isObject, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import {
  type Angles,
  type AnglesGoal,
  cornerAt,
  cornerPattern,
  type Joined,
  type Ray,
  sideOn,
  sidePattern,
  stretchesBy,
  stretchesOf,
  stretchesOn,
  type Worked,
} from "./angles.js";
import { stretchPart } from "./pieces.js";

/** The operations of a picture of angles, in the order of the state's members. */
export const angleOperations = ["prolong", "carry", "tick", "fill"] as const;
export type AngleOperation = (typeof angleOperations)[number];

/** What a goal asks of a picture of angles, by the name of its one member. */
export const angleGoals = ["angle", "side", "equal-sides", "prolong", "carry"] as const;
export type AngleGoalName = (typeof angleGoals)[number];

/** The most angles an option lays one after another, and the widest they come to: once round. */
export const maxLaid = 4;
export const maxTurn = 360;

/**
 * What a state holds of the picture: the stretches led on, the angles carried, each with the one it was
 * carried to, the sides ticked, each in the scene's order, and for each angle marked the number written
 * on it.
 */
export type Carried = { readonly from: string; readonly to: string };

export interface Marks {
  readonly led: readonly string[];
  readonly carried: readonly Carried[];
  readonly ticked: readonly string[];
  readonly filled: readonly (number | null)[];
}

/** The members of a state that hold the marks, each where the scene plays its operation. */
export type MarksState = Partial<Marks>;

export type AnglesMove =
  | { readonly prolong: string }
  | { readonly carry: Carried }
  | { readonly tick: string }
  | { readonly fill: { readonly at: string; readonly degrees: number } };

/** How an option reads the picture: angles laid into one of them, or two sides taken for equal. */
export type AnglesSupposed =
  | { readonly laid: { readonly in: string; readonly degrees: readonly number[] } }
  | { readonly equal: readonly [string, string] };

type Plays = { has(name: AngleOperation): boolean };

export const unmarked = (angles: Angles | null): Marks => ({
  led: [],
  carried: [],
  ticked: [],
  filled: angles?.corners.map(() => null) ?? [],
});

/** The things of a list a value from outside names, in the list's order, each once. */
const among = (things: readonly string[], value: unknown): string[] =>
  Array.isArray(value) ? things.filter((thing) => value.includes(thing)) : [];

/** Whether an angle is to be found: neither its degrees nor a letter is told of it. */
const isOpen = (angles: Angles, corner: number): boolean =>
  angles.corners[corner]?.degrees === null && angles.corners[corner]?.letter === null;

/** The angles told that are equal to one whatever the numbers are, by their places. */
export const equalTold = (angles: Angles, corner: number): number[] =>
  angles.corners.flatMap((_, i) =>
    i !== corner && angles.classes[i] === angles.classes[corner] && !isOpen(angles, i) ? [i] : [],
  );

/** The angles an equal one can be carried to, as the scene spells them. */
const carriable = (angles: Angles): string[] =>
  angles.corners.flatMap(({ at }, i) =>
    isOpen(angles, i) && equalTold(angles, i).length > 0 ? [at] : [],
  );

/** The angles carried, by the one each was carried to, in the scene's order: the last of each counts. */
const carriedOn = (angles: Angles, carried: readonly unknown[]): Carried[] =>
  carriable(angles).flatMap((to) => {
    const on = cornerAt(angles, to);
    const from = equalTold(angles, on).map((i) => angles.corners[i]?.at);
    const last = carried
      .filter((one) => isObject(one) && one.to === to && from.includes(one.from as string))
      .at(-1) as Carried | undefined;
    return last === undefined ? [] : [{ from: last.from, to }];
  });

/** The angle carried to one, if any. */
export const carriedTo = ({ carried }: Pick<Marks, "carried">, at: string): string | undefined =>
  carried.find(({ to }) => to === at)?.from;

/**
 * What a state holds marked on the picture. From outside the kind, a mark on what the scene has not
 * counts as none, and so does a number the box lacks or on an angle that has one already.
 */
export function marksOf(
  angles: Angles | null,
  plays: Plays,
  box: readonly number[],
  state: unknown,
): Marks {
  if (angles === null || !isObject(state)) return unmarked(angles);
  const held = (name: AngleOperation, things: readonly string[], value: unknown) =>
    plays.has(name) ? among(things, value) : [];
  const carried =
    plays.has("carry") && Array.isArray(state.carried) ? carriedOn(angles, state.carried) : [];
  const filled: unknown = plays.has("fill") ? state.filled : undefined;
  return {
    led: held("prolong", angles.ahead, state.led),
    carried,
    ticked: held("tick", stretchesOf(angles), state.ticked),
    filled: angles.corners.map(({ at, degrees }, i) => {
      const number: unknown = Array.isArray(filled) ? filled[i] : null;
      return degrees === null &&
        carriedTo({ carried }, at) === undefined &&
        box.includes(number as number)
        ? (number as number)
        : null;
    }),
  };
}

/** The marks as a state holds them: a member for each operation the scene plays. */
export const marksState = (plays: Plays, marks: Marks): MarksState => ({
  ...(plays.has("prolong") ? { led: marks.led } : {}),
  ...(plays.has("carry") ? { carried: marks.carried } : {}),
  ...(plays.has("tick") ? { ticked: marks.ticked } : {}),
  ...(plays.has("fill") ? { filled: marks.filled } : {}),
});

/** The stretches not drawn yet: those ahead of a line that has not been led on. */
export const unled = ({ ahead }: Angles, led: readonly string[]): string[] =>
  ahead.filter((stretch) => !led.includes(stretch));

/** The point at the far end of a stretch ahead, which is drawn with it. */
const tipOf = (angles: Angles, stretch: string): string =>
  (angles.lines.some((line) => line.endsWith(stretch)) ? stretch[1] : stretch[0]) as string;

/** The points not drawn yet: each at the far end of a stretch not led on. */
export const unledPoints = (angles: Angles, led: readonly string[]): string[] =>
  unled(angles, led).map((stretch) => tipOf(angles, stretch));

/** The stretches not led on yet that hide an angle: its point is at the end of one, or a side along it. */
function hiding(angles: Angles, led: readonly string[], corner: number): string[] {
  const { at, rays } = angles.corners[corner] as Angles["corners"][number];
  const middle = at[1] as string;
  const along = ({ line, forward }: Ray) => {
    const names = angles.lines[line] as string;
    const i = names.indexOf(middle);
    return forward ? names.slice(i, i + 2) : names.slice(i - 1, i + 1);
  };
  const needed = rays.map(along);
  return unled(angles, led).filter(
    (stretch) => needed.includes(stretch) || tipOf(angles, stretch) === middle,
  );
}

/** Whether an angle lies at a point, or along a stretch, that is not drawn yet. */
export const isUnled = (angles: Angles, led: readonly string[], corner: number): boolean =>
  hiding(angles, led, corner).length > 0;

/** The stretches ahead on the line of a side, where two points of a line name one. */
function aheadOf(angles: Angles, side: unknown): string[] | undefined {
  if (typeof side !== "string" || side.search(new RegExp(sidePattern)) === -1) return undefined;
  const on = sideOn(angles.lines, side);
  if (on === undefined) return undefined;
  const line = angles.lines.find((one) => sideOn([one], on) !== undefined) as string;
  return angles.ahead.filter((stretch) => line.includes(stretch));
}

/** The stretch drawn that a tap leads on along one ahead: the nearest to it on its line. */
function drawnBy(angles: Angles, ahead: string): string {
  const line = angles.lines.find((one) => one.includes(ahead)) as string;
  const on = stretchesOn(line);
  const at = on.indexOf(ahead);
  return on
    .filter((one) => !angles.ahead.includes(one))
    .reduce((a, b) => (Math.abs(on.indexOf(b) - at) < Math.abs(on.indexOf(a) - at) ? b : a));
}

function prolong(angles: Angles, marks: Marks, side: unknown): Marks | string {
  const ahead = aheadOf(angles, side);
  if (ahead === undefined) return "no-side";
  if (ahead.length === 0) return "nothing-ahead";
  if (ahead.every((stretch) => marks.led.includes(stretch))) return "led";
  return { ...marks, led: among(angles.ahead, [...marks.led, ...ahead]) };
}

/** An object of two members of these names and no other; undefined where a value is none. */
const pairOf = (value: unknown, names: readonly [string, string]) =>
  isObject(value) && Object.keys(value).length === 2 && names.every((n) => Object.hasOwn(value, n))
    ? value
    : undefined;

/**
 * An angle known carried to one equal to it, whichever of the two is named first; carried there
 * already, it is taken away, and carried from another, that one's number takes the place.
 */
function carry(angles: Angles, marks: Marks, value: unknown): Marks | string {
  const read = pairOf(value, ["from", "to"]);
  if (read === undefined) return "not-a-move";
  const named = [cornerAt(angles, read.from), cornerAt(angles, read.to)] as [number, number];
  if (named.includes(-1)) return "no-corner";
  if (named[0] === named[1]) return "itself";
  if (named.some((corner) => isUnled(angles, marks.led, corner))) return "not-led";
  const spelled = (corner: number) => angles.corners[corner]?.at as string;
  const [from, to] = isOpen(angles, named[0]) ? [named[1], named[0]] : named;
  if (isOpen(angles, from)) return "no-angle";
  if (!isOpen(angles, to)) return "known";
  if (angles.classes[from] !== angles.classes[to]) return "not-equal";
  const one = { from: spelled(from), to: spelled(to) };
  const again = carriedTo(marks, one.to) === one.from;
  const others = marks.carried.filter((other) => other.to !== one.to);
  const carried = again ? others : carriedOn(angles, [...others, one]);
  const filled = marks.filled.map((number, i) => (i === to ? null : number));
  return { ...marks, carried, filled };
}

function tick(angles: Angles, marks: Marks, side: unknown): Marks | string {
  const stretches = stretchesOf(angles);
  const on = stretches.find((one) => one === side || `${one[1]}${one[0]}` === side);
  if (on === undefined) return "no-side";
  if (unled(angles, marks.led).includes(on)) return "not-led";
  const ticked = marks.ticked.includes(on)
    ? marks.ticked.filter((one) => one !== on)
    : among(stretches, [...marks.ticked, on]);
  return { ...marks, ticked };
}

/** A number written on an angle in place of the one there; the very number there is let go. */
function fill(
  angles: Angles,
  marks: Marks,
  box: readonly number[],
  value: unknown,
): Marks | string {
  const read = pairOf(value, ["at", "degrees"]);
  if (read === undefined) return "not-a-move";
  const corner = cornerAt(angles, read.at);
  if (corner === -1) return "no-corner";
  const { at, degrees } = angles.corners[corner] as Angles["corners"][number];
  if (degrees !== null || carriedTo(marks, at) !== undefined) return "known";
  if (isUnled(angles, marks.led, corner)) return "not-led";
  const number = read.degrees as number;
  if (!box.includes(number)) return "not-in-box";
  const filled = [...marks.filled];
  filled[corner] = filled[corner] === number ? null : number;
  return { ...marks, filled };
}

/** The marks a move leads to, or the code of its refusal. */
export function mark(
  angles: Angles,
  marks: Marks,
  box: readonly number[],
  name: AngleOperation,
  value: unknown,
): Marks | string {
  if (name === "prolong") return prolong(angles, marks, value);
  if (name === "carry") return carry(angles, marks, value);
  return name === "tick" ? tick(angles, marks, value) : fill(angles, marks, box, value);
}

/** The three points joined two by two of which two sides are sides, with the angles across from them. */
export function acrossFrom(
  angles: Angles,
  [a, b]: readonly [string, string],
):
  | { readonly at: readonly [string, string]; readonly degrees: readonly (number | null)[] }
  | undefined {
  const sides = ({ points }: Joined) =>
    points.map((_, i) =>
      points
        .filter((_p, j) => j !== i)
        .sort()
        .join(""),
    );
  const key = (side: string) => [...side].sort().join("");
  for (const one of angles.triangles) {
    const places = [a, b].map((side) => sides(one).indexOf(key(side))) as [number, number];
    if (places.includes(-1) || places[0] === places[1]) continue;
    const at = places.map((i) => {
      const [from, to] = one.points.filter((_, j) => j !== i) as [string, string];
      return `${from}${one.points[i]}${to}`;
    }) as [string, string];
    return { at, degrees: places.map((i) => one.degrees[i] ?? null) };
  }
  return undefined;
}

/**
 * How an option reads the picture, each angle and side as the scene spells it: angles one after
 * another in one that is marked, or two sides of a triangle whose angles are settled; else the code
 * of its refusal.
 */
export function supposedAngles(
  angles: Angles,
  value: Readonly<Record<string, unknown>>,
): AnglesSupposed | string {
  const laid = pairOf(value.laid, ["in", "degrees"]);
  if (laid !== undefined) {
    const corner = cornerAt(angles, laid.in);
    const { degrees } = laid;
    if (!Array.isArray(degrees) || degrees.length === 0 || degrees.length > maxLaid) {
      return "not-a-move";
    }
    const turns = degrees.every((one) => Number.isInteger(one) && one >= 1 && one < 180);
    if (!turns || degrees.reduce((a, b) => a + b, 0) > maxTurn) return "not-a-move";
    return corner === -1
      ? "no-corner"
      : { laid: { in: angles.corners[corner]?.at as string, degrees: [...degrees] } };
  }
  const equal: unknown = value.equal;
  if (!Array.isArray(equal) || equal.length !== 2) return "not-a-move";
  const sides = equal.map((side) =>
    typeof side === "string" && side.search(new RegExp(sidePattern)) !== -1
      ? sideOn(angles.lines, side)
      : undefined,
  );
  const [a, b] = sides;
  if (a === undefined || b === undefined) return "no-side";
  const pair = [a, b].sort() as [string, string];
  return acrossFrom(angles, pair)?.degrees.every((one) => one !== null)
    ? { equal: pair }
    : "no-triangle";
}

/** What a goal's answer is made of, as its witness: the numbers told, how many times each, and the rest. */
const workedJson = ({ terms, rest }: Worked): { readonly [member: string]: Json } => ({
  told: terms.map(({ of }) => of),
  times: terms.map(({ by }) => fractionText(by)),
  rest: fractionText(rest),
});

/**
 * A goal of a picture of angles, its angle or side as the scene spells it; undefined with its error
 * added where it is ill formed or the picture, where it was read, cannot be asked it.
 */
export function readAnglesGoal(
  name: AngleGoalName,
  value: unknown,
  angles: Angles | null | undefined,
  errors: SceneError[],
): AnglesGoal | undefined {
  const path = pointer("/goal", name);
  const refused = (message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  const ofAngle = name === "angle" || name === "carry";
  const three = ofAngle || name === "equal-sides";
  const what = three ? 'three points, as "BAC"' : 'two points of one line, as "AB"';
  const pattern = new RegExp(three ? cornerPattern : sidePattern);
  const asked = string(value, path, errors, pattern, what);
  if (asked === undefined || angles === undefined || angles === null) return undefined;
  if (ofAngle) {
    const corner = cornerAt(angles, asked);
    const at = angles.corners[corner]?.at;
    if (at === undefined) return refused("an angle of the corners marked");
    if (name === "carry") {
      return carriable(angles).includes(at)
        ? { carry: at }
        : refused("an angle not told that is equal to one told, whatever its number");
    }
    return angles.corners[corner]?.degrees === null
      ? { angle: at }
      : refused("an angle whose degrees are not told");
  }
  if (name === "equal-sides") {
    const points = [...asked];
    const joined = angles.triangles.find((one) => points.every((p) => one.points.includes(p)));
    const { equal } = joined ?? { equal: null };
    return equal?.every((side) => stretchesOf(angles).includes(onLine(angles, side)))
      ? { equalSides: joined?.points.join("") as string }
      : refused("three points joined two by two, just two of whose sides are equal");
  }
  const side = sideOn(angles.lines, asked);
  if (side === undefined) return refused("two points of one line of the scene");
  if (name === "prolong") {
    return aheadOf(angles, side)?.length
      ? { prolong: side }
      : refused("a side with a stretch ahead of it, not drawn yet");
  }
  return angles.lengths.some((one) => one.side === side)
    ? refused("a side whose length is not told")
    : { side };
}

const onLine = (angles: Angles, side: string): string => sideOn(angles.lines, side) as string;

/** The two sides of a triangle that are equal, as the picture's lines spell them, in its order. */
export const equalSidesOf = (angles: Angles, points: string): string[] => {
  const joined = angles.triangles.find((one) => one.points.join("") === points);
  return among(
    stretchesOf(angles),
    joined?.equal?.map((side) => onLine(angles, side)),
  );
};

/** What the angle or the side a goal asks comes to, and undefined of any other goal. */
export function askedOf(angles: Angles, goal: AnglesGoal): Worked | null | undefined {
  if ("angle" in goal) return angles.worked[cornerAt(angles, goal.angle)] ?? null;
  return "side" in goal
    ? (angles.sides.find(({ side }) => side === goal.side)?.worked ?? null)
    : undefined;
}

/** What answers a goal of an angle or a side: its number; of two equal sides, their parts. */
export function anglesAnswer(
  angles: Angles,
  goal: AnglesGoal,
  errors: SceneError[],
):
  | { readonly value: number; readonly witness: { readonly [member: string]: Json } }
  | { readonly parts: readonly string[]; readonly witness: { readonly [member: string]: Json } }
  | null
  | undefined {
  if ("equalSides" in goal) {
    const sides = equalSidesOf(angles, goal.equalSides);
    const across = acrossFrom(angles, sides as [string, string]);
    const parts = sides.map((side) => stretchPart(side[0] as string, side[1] as string));
    return { parts, witness: { sides, across: [...(across?.degrees ?? [])] } };
  }
  const worked = askedOf(angles, goal);
  if (worked === undefined) return null;
  if (worked?.value.den === 1) return { value: worked.value.num, witness: workedJson(worked) };
  const what = "angle" in goal ? "an angle" : "a side";
  errors.push({
    path: `/goal/${"angle" in goal ? "angle" : "side"}`,
    message:
      worked === null
        ? `${what} that what the scene tells settles`
        : `${what} of a whole number: it comes to ${fractionText(worked.value)}`,
  });
  return undefined;
}

/** What the operations of the picture need of it, each refused where it is missing. */
export function checkAngles(
  angles: Angles | null | undefined,
  plays: { has(name: AngleOperation | "choose" | "suppose"): boolean },
  boxed: boolean,
  goal: AnglesGoal | null,
  refuse: (name: AngleOperation, message: string) => void,
  errors: SceneError[],
): void {
  if (plays.has("prolong") && plays.has("tick")) {
    refuse("prolong", "no tick beside it: a tap on a side is its own");
  }
  if (plays.has("fill") && !boxed) refuse("fill", "the scene's box, whose numbers it writes");
  else if (plays.has("fill") && plays.has("choose")) {
    refuse("fill", "no choose beside it: a tap on the box writes a number on the angle tapped");
  }
  if (goal !== null && "equalSides" in goal && !plays.has("tick")) {
    errors.push({
      path: "/goal/equal-sides",
      message: "the operation tick, which marks the sides",
    });
  }
  for (const name of ["prolong", "carry"] as const) {
    if (goal !== null && name in goal && !plays.has(name)) {
      errors.push({
        path: `/goal/${name}`,
        message: `the operation ${name}, which is the move asked`,
      });
    }
  }
  if (angles === null || angles === undefined) return;
  if (plays.has("prolong") !== angles.ahead.length > 0) {
    if (plays.has("prolong")) refuse("prolong", "a stretch ahead of a side, which it draws");
    else {
      const message = "the operation prolong, which leads a side on along it";
      errors.push({ path: "/angles/ahead", message });
    }
  }
  if (plays.has("carry") && carriable(angles).length === 0) {
    refuse("carry", "an angle told and one not told that are equal, whatever the number");
  }
  if (plays.has("fill") && angles.corners.every(({ degrees }) => degrees !== null)) {
    refuse("fill", "an angle whose degrees are not told");
  }
}

/** The lines to lead on before some angles are drawn, each by a stretch ahead on it. */
function toLead(angles: Angles, led: readonly string[], corners: readonly number[]): string[] {
  const ahead = corners.flatMap((corner) => hiding(angles, led, corner));
  const line = (stretch: string) => angles.lines.findIndex((one) => one.includes(stretch));
  return ahead.filter((one, i) => ahead.findIndex((other) => line(other) === line(one)) === i);
}

/**
 * The angle told that is carried to one the shortest way: of those equal to it, the one the fewest
 * lines hide, with the stretches that lead them on.
 */
export function sourceOf(
  angles: Angles,
  led: readonly string[],
  to: number,
): { readonly corner: number; readonly ahead: readonly string[] } | undefined {
  return equalTold(angles, to)
    .map((corner) => ({ corner, ahead: toLead(angles, led, [to, corner]) }))
    .sort((a, b) => a.ahead.length - b.ahead.length)[0];
}

/** The stretches not drawn yet that the answer of a goal stands on, whole lines of them. */
export function neededFor(angles: Angles, led: readonly string[], goal: AnglesGoal): string[] {
  const corner = "angle" in goal ? goal.angle : "carry" in goal ? goal.carry : undefined;
  const on = cornerAt(angles, corner);
  const named =
    "prolong" in goal
      ? [goal.prolong]
      : "side" in goal
        ? stretchesBy(angles, goal.side).filter((one) => unled(angles, led).includes(one))
        : "carry" in goal
          ? (sourceOf(angles, led, on)?.ahead ?? [])
          : "angle" in goal
            ? toLead(angles, led, [on])
            : [];
  const lines = named.flatMap((side) => aheadOf(angles, side) ?? []);
  return unled(angles, led).filter((one) => lines.includes(one));
}

/** The one move that leads to the goal by the picture's own operations; none on any other goal. */
export function nextMark(
  angles: Angles,
  plays: Plays,
  marks: Marks,
  goal: AnglesGoal,
): AnglesMove[] {
  const lead = (ahead: string): AnglesMove => ({ prolong: drawnBy(angles, ahead) });
  const spelled = (corner: number) => angles.corners[corner]?.at as string;
  if (meetsMark(angles, plays, marks, goal)) return [];
  if ("prolong" in goal) {
    const ahead = aheadOf(angles, goal.prolong)?.find((one) => !marks.led.includes(one));
    return ahead === undefined ? [] : [lead(ahead)];
  }
  if ("equalSides" in goal) {
    const equal = equalSidesOf(angles, goal.equalSides);
    const wrong = marks.ticked.find((one) => !equal.includes(one));
    const next = equal.find((one) => !marks.ticked.includes(one)) ?? wrong;
    return next === undefined ? [] : [{ tick: next }];
  }
  if ("carry" in goal) {
    const from = sourceOf(angles, marks.led, cornerAt(angles, goal.carry));
    if (from === undefined) return [];
    const [ahead] = from.ahead;
    return [
      ahead === undefined ? { carry: { from: spelled(from.corner), to: goal.carry } } : lead(ahead),
    ];
  }
  if (!("angle" in goal) || !plays.has("fill")) return [];
  const [ahead] = toLead(angles, marks.led, [cornerAt(angles, goal.angle)]);
  if (ahead !== undefined) return [lead(ahead)];
  // A letter carried there is no number, and is taken back to make room for one.
  const from = carriedTo(marks, goal.angle);
  if (from !== undefined) return [{ carry: { from, to: goal.angle } }];
  return [{ fill: { at: goal.angle, degrees: askedOf(angles, goal)?.value.num as number } }];
}

/**
 * Whether the marks alone meet a goal: the move made, the two sides ticked, the angle's number
 * written there or carried to it, where the scene has it written.
 */
export function meetsMark(angles: Angles, plays: Plays, marks: Marks, goal: AnglesGoal): boolean {
  if ("prolong" in goal) {
    return (aheadOf(angles, goal.prolong) ?? []).every((stretch) => marks.led.includes(stretch));
  }
  if ("carry" in goal) return carriedTo(marks, goal.carry) !== undefined;
  if ("equalSides" in goal) {
    return marks.ticked.join() === equalSidesOf(angles, goal.equalSides).join();
  }
  if (!("angle" in goal) || !plays.has("fill")) return false;
  const from = carriedTo(marks, goal.angle);
  if (from !== undefined) return angles.corners[cornerAt(angles, from)]?.degrees !== null;
  const filled = marks.filled[cornerAt(angles, goal.angle)] ?? null;
  return filled !== null && filled === askedOf(angles, goal)?.value.num;
}
