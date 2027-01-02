// What a learner does with the half circles of a scene of dots, and what a goal asks of them: on a
// figure of squared paper, arcs.ts, a bulge is moved into a hollow; on a line, halves.ts, a
// dividing point is moved and a half circle's length written. Every length and area is exact, π its
// sign, and a goal whose answer a box holds asks a whole number, or a whole number of π.
import { compare, type Fraction, fraction } from "../../cores/arith.js";
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import {
  type Arcs,
  type ArcsSupposed,
  arcsArea,
  countedArea,
  countedText,
  everyOne,
  type FitMove,
  type Fitted,
  fitsOn,
  fittedOf,
  mayFill,
  numbersOf,
  plainArea,
  playFit,
  supposedArcs,
} from "./arcs.js";
import {
  allArcs,
  arcsOf,
  type Dots,
  dotsOf,
  type Halves,
  type HalvesMove,
  type HalvesSide,
  type HalvesSupposed,
  halvesSides,
  nextArc,
  openArcs,
  ordersOf,
  piecesOf,
  playArc,
  playShift,
  shiftsOn,
  sidesOf,
  spanOf,
  supposedHalves,
  type Written,
  wayText,
  writtenArcs,
} from "./halves.js";
import { piText, sumOf } from "./pi.js";

export type Rounds = Arcs | Halves;

/** The members of a scene that draw half circles, and the operations no other picture has. */
const roundsGrounds = ["arcs", "halves"] as const;
type RoundsGround = (typeof roundsGrounds)[number];
export const roundsOperations = ["fit", "shift", "arc"] as const;
export type RoundsOperation = (typeof roundsOperations)[number];

/** What a goal asks of half circles, by the name of its one member, but the area of a figure. */
export const roundsGoals = ["compare", "fitted", "way", "pieces", "written"] as const;
export type RoundsGoalName = "area" | (typeof roundsGoals)[number];
/** Each goal by the pictures it is of. */
export const goalGrounds: Readonly<Record<RoundsGoalName, readonly RoundsGround[]>> = {
  area: ["arcs"],
  compare: ["arcs", "halves"],
  fitted: ["arcs"],
  way: ["halves"],
  pieces: ["halves"],
  written: ["halves"],
};

/** The most orders of the pieces asked, each of which answers. */
export const maxOrders = 60;
export const compared = ["more", "less", "same"] as const;

export type RoundsGoal =
  | { readonly area: true }
  | { readonly compare: true }
  | { readonly fitted: readonly number[] }
  | { readonly way: string }
  | { readonly pieces: readonly number[]; readonly side: HalvesSide }
  | { readonly written: true };

/**
 * What a state holds of the picture: the bulges moved, where the points stand, and the lengths
 * written.
 */
export interface Turned {
  readonly fitted: Fitted;
  readonly dots: Dots;
  readonly arcs: Written;
}

export type RoundsMove = FitMove | HalvesMove;
export type RoundsSupposed = ArcsSupposed | HalvesSupposed;

type Plays = { has(name: RoundsOperation | "choose" | "suppose"): boolean };
type Box = readonly number[];

const noDots: Dots = { above: null, below: null };
const unturned: Turned = { fitted: [], dots: noDots, arcs: [] };

/** What a state holds of the picture, each thing only where the scene plays its operation. */
export function turnedOf(
  rounds: Rounds | null,
  plays: Plays,
  box: Box,
  state: { readonly [member: string]: unknown },
): Turned {
  if (rounds === null) return unturned;
  if (rounds.of === "arcs") {
    return { ...unturned, fitted: fittedOf(rounds, plays.has("fit") ? state.fitted : undefined) };
  }
  return {
    fitted: [],
    dots: dotsOf(rounds, plays.has("shift") ? state.dots : undefined),
    arcs: writtenArcs(rounds, box, plays.has("arc") ? state.arcs : undefined),
  };
}

/** The sides' points as a state's JSON: a side with no half circles has none. */
export const dotsJson = (dots: Dots): Readonly<Partial<Record<HalvesSide, readonly number[]>>> =>
  Object.fromEntries(sidesOf(dots).map((side) => [side, dots[side]]));

/** A move of the picture's own, or the code of its refusal. */
export function playRounds(
  rounds: Rounds,
  turned: Turned,
  box: Box,
  name: RoundsOperation | "back",
  value: unknown,
): Turned | string {
  if (rounds.of === "arcs") {
    const fitted = playFit(rounds, turned.fitted, name === "back" ? "back" : "fit", value);
    return typeof fitted === "string" ? fitted : { ...turned, fitted };
  }
  if (name === "shift") {
    const dots = playShift(rounds, turned.dots, value);
    return typeof dots === "string" ? dots : { ...turned, dots };
  }
  const arcs = playArc(rounds, turned.arcs, box, value);
  return typeof arcs === "string" ? arcs : { ...turned, arcs };
}

/** How an option reads the picture, or the code of its refusal. */
export const supposedRounds = (
  rounds: Rounds,
  value: Readonly<Record<string, unknown>>,
): RoundsSupposed | string =>
  rounds.of === "arcs" ? supposedArcs(rounds, value) : supposedHalves(rounds, value);

/**
 * The half circles a way asked goes along, as the points stand: a side's, one alone, or every one,
 * there and back.
 */
export const onWay = (halves: Halves, way: string, dots: Dots = halves.dots) =>
  allArcs(halves, dots).filter(({ part, side }) => way === "both" || way === side || way === part);

const wayLength = (halves: Halves, way: string): Fraction =>
  sumOf(onWay(halves, way).map(({ pi }) => pi));

/** The pieces asked of the one side whose points move, from the shortest. */
function readPieces(
  value: unknown,
  path: string,
  halves: Halves,
  errors: SceneError[],
): RoundsGoal | undefined {
  const [side, ...more] = halvesSides.filter((one) => (halves.dots[one] ?? []).length > 0);
  const refused = (message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  if (side === undefined || more.length > 0) return refused("dividing points on one side alone");
  const count = (halves.dots[side] as readonly number[]).length + 1;
  const items = array(value, path, errors, count, count);
  if (items === undefined) return undefined;
  const read = items.map((one, i) => integer(one, pointer(path, i), errors, 1, halves.length));
  if (read.includes(undefined)) return undefined;
  const pieces = (read as number[]).sort((a, b) => a - b);
  if (pieces.reduce((all, one) => all + one, 0) !== halves.length) {
    return refused(`pieces that make the line, ${halves.length}`);
  }
  if (pieces.join() === piecesOf(halves, halves.dots, side).join()) {
    return refused("other pieces than the line begins with");
  }
  return ordersOf(pieces).length > maxOrders
    ? refused(`pieces of at most ${maxOrders} orders, each of which answers`)
    : { pieces, side };
}

function readWay(
  value: unknown,
  path: string,
  halves: Halves,
  errors: SceneError[],
): RoundsGoal | undefined {
  const sides = sidesOf(halves.dots);
  const ways = [
    ...sides,
    ...(sides.length === 2 ? ["both"] : []),
    ...allArcs(halves, halves.dots).map(({ part }) => part),
  ];
  const way = string(value, path, errors, ways, "above, below or both, or a half circle of them");
  if (way === undefined) return undefined;
  const length = wayLength(halves, way);
  if (length.den === 1) return { way };
  errors.push({ path, message: `a whole number of π: it comes to ${piText(length)}` });
  return undefined;
}

/**
 * A goal of half circles; undefined with its error added where it is ill formed or asks what the
 * picture has not.
 */
export function readRoundsGoal(
  name: RoundsGoalName,
  value: unknown,
  rounds: Rounds | null | undefined,
  errors: SceneError[],
): RoundsGoal | undefined {
  const path = pointer("/goal", name);
  if (name === "area" || name === "compare" || name === "written") {
    if (object(value, path, errors, []) === undefined) return undefined;
    if (name === "compare" && rounds?.of === "halves" && sidesOf(rounds.dots).length < 2) {
      errors.push({ path, message: "half circles above and below, whose ways it compares" });
      return undefined;
    }
    if (name === "area") return { area: true };
    return name === "compare" ? { compare: true } : { written: true };
  }
  if (rounds === null || rounds === undefined) return undefined;
  if (rounds.of === "halves") {
    return name === "way"
      ? readWay(value, path, rounds, errors)
      : readPieces(value, path, rounds, errors);
  }
  const fitted = numbersOf(value, rounds.hollows.length);
  if (fitted === undefined || fitted.length === 0) {
    errors.push({ path, message: "hollows of the figure by their numbers, each once" });
    return undefined;
  }
  if (!mayFill(rounds, fitted)) {
    errors.push({ path, message: "hollows with a bulge of its own radius for each" });
    return undefined;
  }
  return { fitted };
}

type Answer =
  | { readonly value: number; readonly witness: { readonly [member: string]: Json } }
  | { readonly parts: readonly string[]; readonly witness: { readonly [member: string]: Json } };

/** What answers a goal that asks a number, or which of two is more; null where a move does. */
export function roundsAnswer(
  rounds: Rounds,
  goal: RoundsGoal,
  errors: SceneError[],
): Answer | null | undefined {
  if (rounds.of === "halves") {
    if ("compare" in goal) {
      // The line is one, and a side's way is half a π as long wherever its points stand.
      const way = (side: HalvesSide) =>
        wayText(arcsOf(rounds, rounds.dots, side).map(({ pi }) => pi));
      return { parts: ["same"], witness: { above: way("above"), below: way("below") } };
    }
    if (!("way" in goal)) return null;
    const pieces = onWay(rounds, goal.way).map(({ pi }) => pi);
    return { value: wayLength(rounds, goal.way).num, witness: { sum: wayText(pieces) } };
  }
  if ("area" in goal) return arcsArea(rounds, errors);
  if (!("compare" in goal)) return null;
  const all = everyOne(rounds);
  const { pi } = countedArea(rounds, all);
  const is = compare(pi, fraction(0));
  return {
    parts: [is === 0 ? "same" : is > 0 ? "more" : "less"],
    witness: { sum: countedText(rounds, all) },
  };
}

/** Whether what a state holds of the picture meets a goal by itself. */
export function meetsTurned(rounds: Rounds, turned: Turned, goal: RoundsGoal): boolean {
  if (rounds.of === "arcs") {
    return "fitted" in goal && goal.fitted.every((hollow) => turned.fitted[hollow - 1] !== null);
  }
  if ("pieces" in goal) {
    return piecesOf(rounds, turned.dots, goal.side).join() === goal.pieces.join();
  }
  return "written" in goal && nextArc(rounds, turned.arcs) === undefined;
}

/**
 * Every move the solver tries: those that lead to a goal, and from one order of the pieces asked to
 * the others.
 */
export const waysOn = (rounds: Rounds, turned: Turned, goal: RoundsGoal): RoundsMove[] =>
  rounds.of === "halves" && "pieces" in goal
    ? shiftsOn(rounds, turned.dots, goal.side, goal.pieces)
    : turnsOn(rounds, turned, goal);

/** Every move of the picture's own that leads to a goal not met yet, each way there. */
export function turnsOn(rounds: Rounds, turned: Turned, goal: RoundsGoal): RoundsMove[] {
  if (meetsTurned(rounds, turned, goal)) return [];
  if (rounds.of === "arcs") {
    return "fitted" in goal ? fitsOn(rounds, turned.fitted, goal.fitted) : [];
  }
  if ("pieces" in goal) return shiftsOn(rounds, turned.dots, goal.side, goal.pieces);
  const next = "written" in goal ? nextArc(rounds, turned.arcs) : undefined;
  return next === undefined ? [] : [next];
}

/**
 * What the operations and the goals of half circles need of the scene, each refused where it is
 * missing. The box is null where the scene has no numbers, and empty where it was not read.
 */
export function checkRounds(
  rounds: Rounds | null | undefined,
  plays: Plays,
  box: Box | null,
  goal: RoundsGoal | null,
  refuse: (name: RoundsOperation, message: string) => void,
  errors: SceneError[],
): void {
  for (const [name, operation, what] of [
    ["fitted", "fit", "moves a bulge there"],
    ["pieces", "shift", "moves the points"],
    ["written", "arc", "writes the lengths"],
  ] as const) {
    if (goal !== null && name in goal && !plays.has(operation)) {
      errors.push({ path: `/goal/${name}`, message: `the operation ${operation}, which ${what}` });
    }
  }
  if (plays.has("fit") && rounds?.of !== "arcs") {
    if (rounds !== undefined)
      refuse("fit", "a figure with half circles, a bulge of which it moves");
  } else if (plays.has("fit") && rounds?.of === "arcs") {
    const any = fitsOn(
      rounds,
      fittedOf(rounds, []),
      rounds.hollows.map((_, i) => i + 1),
    );
    if (rounds.sheet === null || any.length === 0) {
      refuse("fit", "a sheet with a bulge and a hollow of one radius");
    }
  }
  if (goal !== null && ("fitted" in goal || "pieces" in goal) && plays.has("choose")) {
    // Its key counts the states that meet it, and each number chosen beside them would be another.
    const message = "no choose beside a goal that a move of the picture answers";
    errors.push({ path: "/operations/choose", message });
  }
  if (rounds === undefined) return;
  const halves = rounds?.of === "halves" ? rounds : null;
  for (const name of (["shift", "arc"] as const).filter((one) => plays.has(one))) {
    if (halves === null) refuse(name, "a line with half circles on its pieces");
  }
  if (halves === null) return;
  if (plays.has("shift")) checkShift(halves, plays, goal, refuse);
  if (plays.has("arc")) checkArc(halves, plays, box, goal, refuse);
}

function checkShift(
  halves: Halves,
  plays: Plays,
  goal: RoundsGoal | null,
  refuse: (name: RoundsOperation, message: string) => void,
): void {
  const moved = halvesSides.filter((side) =>
    (halves.dots[side] ?? []).some((_, i) => {
      const [least, most] = spanOf(halves, halves.dots, side, i + 1);
      return most > least;
    }),
  );
  if (moved.length === 0) refuse("shift", "a dividing point with another place to go to");
  if (plays.has("arc")) {
    refuse("shift", "no arc beside it: a length written would be of a piece gone");
  }
  if (plays.has("suppose")) {
    refuse("shift", "no suppose beside it: an option's lengths are of the pieces as they stand");
  }
  if (moved.some((side) => halves.told.some((part) => part.startsWith(side)))) {
    refuse("shift", "no length told of a side whose points move");
  }
  const way = goal !== null && "way" in goal ? goal.way : "";
  if (way.includes("-") && moved.some((side) => way.startsWith(side))) {
    refuse("shift", "a way of more than one half circle asked of a side whose points move");
  }
}

function checkArc(
  halves: Halves,
  plays: Plays,
  box: Box | null,
  goal: RoundsGoal | null,
  refuse: (name: RoundsOperation, message: string) => void,
): void {
  const open = openArcs(halves);
  const whole = open.filter(({ pi }) => pi.den === 1);
  if (box === null) refuse("arc", "the scene's box, whose numbers it writes");
  if (plays.has("choose")) refuse("arc", "no choose beside it: a tap on the box is its own");
  if (whole.length === 0) refuse("arc", "a half circle on an even piece, its length not told");
  if (goal === null || !("written" in goal)) return;
  const half = open.find(({ pi }) => pi.den !== 1);
  if (half !== undefined) {
    refuse("arc", `even pieces alone under its goal: ${half.part} has ${piText(half.pi)}`);
  }
  const lacking =
    box === null || box.length === 0 ? undefined : whole.find(({ pi }) => !box.includes(pi.num));
  if (lacking !== undefined)
    refuse("arc", `a box that holds ${lacking.pi.num}, of ${lacking.part}`);
}

/** What an option's lengths come to, as the sum the picture writes. */
export function supposedText(rounds: Rounds, supposed: RoundsSupposed): string {
  if (rounds.of === "arcs") return countedText(rounds, (supposed as ArcsSupposed).counted);
  const { taken } = supposed as HalvesSupposed;
  return wayText(halvesSides.flatMap((side) => (taken[side] ?? []).map(takenLength)));
}

/** A length an option takes, from the text the state holds it as. */
export function takenLength(text: string): Fraction {
  const [num, den] = text.split("/").map(Number);
  return fraction(num as number, den ?? 1);
}

/**
 * The sum the answer of a goal writes: of a figure, its area; of a line, the way asked, or the two
 * ways compared, as its points stand. Null where a goal asks none.
 */
export function answerText(
  rounds: Rounds,
  goal: RoundsGoal,
  dots: Dots | undefined = rounds.of === "halves" ? rounds.dots : undefined,
): string | null {
  if (rounds.of === "arcs") {
    if ("area" in goal) return plainText(rounds);
    return "compare" in goal ? countedText(rounds, everyOne(rounds)) : null;
  }
  if ("way" in goal) return wayText(onWay(rounds, goal.way, dots).map(({ pi }) => pi));
  if (!("compare" in goal)) return null;
  const ways = halvesSides.map((side) => onWay(rounds, side, dots).map(({ pi }) => pi));
  const sums = [...ways.map((way) => way.map(piText).join(" + ")), piText(sumOf(ways[0] ?? []))];
  return sums.filter((one, i) => one !== sums[i - 1]).join(" = ");
}

/** The figure's own area as a product: what its half circles leave, where they cancel. */
const plainText = (arcs: Arcs): string => {
  const { sheet, triangle } = arcs;
  const area = plainArea(arcs).num;
  return sheet === null
    ? `${triangle?.[0]} × ${triangle?.[1]} ÷ 2 = ${area}`
    : `${sheet[0]} × ${sheet[1]} = ${area}`;
};
