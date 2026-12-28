// A sheet cut apart, a scene of dots: a rectangle by its two lengths and one to four straight cuts
// from side to side, each at a whole place. Drawn apart, each cut is two sides more, one on either
// side of it, so the ways round all the parts together are the sheet's own and twice every cut; and
// how much more they make than the sheet's tells the length of a cut, where the cuts are alike. Told
// all together, they lead back to the sheet: to a side of it, or to its own way round. The sheet is
// drawn to scale, so a way its picture leaves blank is one the reading holds the goal to.
import { array, integer, object, pointer, string } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type BandColor, bandColors } from "./bands.js";
import { type Way, ways } from "./plane.js";

/** The fewest and the most cuts across a sheet. */
export const minCuts = 1;
export const maxCuts = 4;

/** The fewest parts they make, and the most: two cuts each way. */
export const minParts = 2;
export const maxParts = 9;

/** The greatest length of a sheet, and the greatest sum its parts' ways round may come to. */
export const maxSheet = 1_000;
export const maxWays = 10_000;

/**
 * How many times longer than the other a side of the sheet may be, and than the strip between two
 * cuts, or a cut and a side, that lie one beside the other: thinner still, a part is no more than a
 * line on a phone.
 */
export const maxAspect = 3;
export const maxStrips = 10;

/** The unit of a length as a plane figure takes it. */
export const sheetUnit = "^[^\\s0-9?]{1,4}$";

/** A cut: the way it runs and the place it stands at, from the left or from the top. */
export interface Cut {
  /** Its number from 1, in the scene's order. */
  readonly number: number;
  readonly way: Way;
  readonly at: number;
}

export interface Sheet {
  readonly across: number;
  readonly down: number;
  readonly unit: string | null;
  /** The ways whose length the picture does not write. */
  readonly blank: readonly Way[];
  readonly cuts: readonly Cut[];
  /** The colour of each part, by its number; null where all are the sheet's one. */
  readonly colors: readonly BandColor[] | null;
}

/** A part of the sheet, by its number from 1, in rows from the top, each from the left. */
export interface SheetPiece {
  readonly number: number;
  /** Its place among the columns and the rows of the parts, from 0. */
  readonly column: number;
  readonly row: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The most cuts of a way a sheet drawn apart has: each takes a gap a finger wide from the sheet's
 * room, which is lower than it is wide.
 */
export const maxApart: Readonly<Record<Way, number>> = { across: 2, down: 3 };

/** The part of the sheet, of the button that draws its parts apart, and of a cut. */
export const SHEET_PART = "sheet";
export const APART_BUTTON = "button-apart";
export const cutPart = (cut: number): string => `cut-${cut}`;

/** The two edges a cut makes, 1 to its left or above it and 2 past it, and a side of the sheet. */
export const cutEdgePart = (cut: number, edge: 1 | 2): string => `cut-${cut}:${edge}`;
export const sheetSides = ["top", "right", "bottom", "left"] as const;
export const sheetSidePart = (side: (typeof sheetSides)[number]): string => `edge-${side}`;

/** What is asked of the sheet itself: a side, by the way it runs, or its own way round. */
export const wholeAsks = [...ways, "round"] as const;
export type WholeAsk = (typeof wholeAsks)[number];

/** The names of a sheet's goals. */
export type SheetGoalName = "perimeters" | "cut" | "whole";

/**
 * What a goal asks of a sheet: all its parts' ways round, one's, the length of a cut, or the sheet
 * itself from the sum of all the ways round.
 */
export type SheetGoal =
  | { readonly perimeters: { readonly of: number | null } }
  | { readonly cut: { readonly of: number } | { readonly more: number } }
  | { readonly whole: { readonly sum: number; readonly ask: WholeAsk } };

/** How long a cut is: as the side it runs along. */
export const cutLength = (sheet: Pick<Sheet, "across" | "down">, cut: Pick<Cut, "way">): number =>
  sheet[cut.way];

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** The places the sheet's lines of a way stand at, its two sides among them. */
export function linesOf(sheet: Sheet, way: Way): number[] {
  const far = way === "down" ? sheet.across : sheet.down;
  const cuts = sheet.cuts.filter((cut) => cut.way === way).map((cut) => cut.at);
  return [0, ...cuts.sort((a, b) => a - b), far];
}

/** The parts the cuts make. */
export function sheetPieces(sheet: Sheet): SheetPiece[] {
  const [xs, ys] = [linesOf(sheet, "down"), linesOf(sheet, "across")];
  return ys.slice(1).flatMap((foot, row) =>
    xs.slice(1).map((right, column) => {
      const [x, y] = [xs[column] as number, ys[row] as number];
      const number = row * (xs.length - 1) + column + 1;
      return { number, column, row, x, y, width: right - x, height: foot - y };
    }),
  );
}

const roundOf = ({ width, height }: Pick<SheetPiece, "width" | "height">): number =>
  2 * (width + height);

function readCuts(
  value: unknown,
  size: Pick<Sheet, "across" | "down">,
  errors: SceneError[],
): Cut[] | undefined {
  const items = array(value, "/sheet/cuts", errors, minCuts, maxCuts);
  if (items === undefined) return undefined;
  const cuts: Cut[] = [];
  for (const [i, item] of items.entries()) {
    const at = pointer("/sheet/cuts", i);
    const members = object(item, at, errors, [], ways);
    if (members === undefined) return undefined;
    const [way, ...more] = ways.filter((one) => Object.hasOwn(members, one));
    if (way === undefined || more.length > 0) {
      errors.push({ path: at, message: 'one member, "across" or "down": the way the cut runs' });
      return undefined;
    }
    const far = way === "down" ? size.across : size.down;
    const place = integer(members[way], pointer(at, way), errors, 1, far - 1);
    if (place === undefined) return undefined;
    if (cuts.some((cut) => cut.way === way && cut.at === place)) {
      errors.push({ path: at, message: "a cut at a place of its own" });
      return undefined;
    }
    cuts.push({ number: i + 1, way, at: place });
  }
  return cuts;
}

function readBlank(value: unknown, errors: SceneError[]): Way[] | undefined {
  const items = array(value, "/sheet/blank", errors, 1, ways.length);
  if (items === undefined) return undefined;
  if (new Set(items).size < items.length || !items.every((one) => ways.includes(one as Way))) {
    errors.push({ path: "/sheet/blank", message: '"across" or "down", each once' });
    return undefined;
  }
  return ways.filter((way) => items.includes(way));
}

/** The colours of a sheet's parts, one for each; undefined with its error added where they are not. */
function readColors(value: unknown, parts: number, errors: SceneError[]): BandColor[] | undefined {
  const items = array(value, "/sheet/colors", errors, parts, parts);
  if (items === undefined) return undefined;
  const named = items.filter((one): one is BandColor => bandColors.includes(one as BandColor));
  if (named.length === items.length) return named;
  errors.push({ path: "/sheet/colors", message: `each one of ${bandColors.join(", ")}` });
  return undefined;
}

/**
 * A sheet read from a scene; undefined with its errors added where the schema refuses it, and where
 * two cuts stand at one place, a cut stands at a side or off the sheet, the sheet or a part of it is
 * too thin to be seen, or its parts' ways round come to more than a box holds.
 */
export function readSheet(value: unknown, errors: SceneError[]): Sheet | undefined {
  const members = object(
    value,
    "/sheet",
    errors,
    ["across", "down", "cuts"],
    ["unit", "blank", "colors"],
  );
  if (members === undefined) return undefined;
  const across = integer(members.across, "/sheet/across", errors, 2, maxSheet);
  const down = integer(members.down, "/sheet/down", errors, 2, maxSheet);
  const unit = Object.hasOwn(members, "unit")
    ? string(members.unit, "/sheet/unit", errors, new RegExp(sheetUnit), "a unit of 1 to 4 letters")
    : null;
  const blank = Object.hasOwn(members, "blank") ? readBlank(members.blank, errors) : [];
  if (across === undefined || down === undefined || unit === undefined || blank === undefined) {
    return undefined;
  }
  const cuts = readCuts(members.cuts, { across, down }, errors);
  if (cuts === undefined) return undefined;
  const plain: Sheet = { across, down, unit, blank, cuts, colors: null };
  const colors = Object.hasOwn(members, "colors")
    ? readColors(members.colors, sheetPieces(plain).length, errors)
    : null;
  if (colors === undefined) return undefined;
  const sheet: Sheet = { ...plain, colors };
  const long = Math.max(across, down);
  const thin = ways.some((way) => {
    const lines = linesOf(sheet, way);
    return lines.slice(1).some((at, i) => (at - (lines[i] as number)) * maxStrips < long);
  });
  const message =
    long > maxAspect * Math.min(across, down)
      ? `a sheet at most ${maxAspect} times as long as it is wide`
      : thin
        ? `parts each at least a ${maxStrips}th of the sheet's longer side`
        : waysRound(sheet) > maxWays
          ? `a sheet whose parts' ways round come to ${maxWays} at most`
          : undefined;
  if (message === undefined) return sheet;
  errors.push({ path: "/sheet", message });
  return undefined;
}

/** The ways round all the parts together. */
export const waysRound = (sheet: Sheet): number => sum(sheetPieces(sheet).map(roundOf));

/** The goal back from the sum of all the ways round; undefined with its errors added. */
function readWhole(value: unknown, errors: SceneError[]): SheetGoal | undefined {
  const members = object(value, "/goal/whole", errors, ["sum", "ask"], []);
  if (members === undefined) return undefined;
  const sum = integer(members.sum, "/goal/whole/sum", errors, 1, maxWays);
  const ask = wholeAsks.find((one) => one === members.ask);
  if (ask === undefined) {
    errors.push({ path: "/goal/whole/ask", message: `one of ${wholeAsks.join(", ")}` });
  }
  return sum === undefined || ask === undefined ? undefined : { whole: { sum, ask } };
}

/** A goal of a sheet, by its one member's name; undefined with its errors added where it is none. */
export function readSheetGoal(
  name: SheetGoalName,
  value: unknown,
  errors: SceneError[],
): SheetGoal | undefined {
  if (name === "whole") return readWhole(value, errors);
  const path = pointer("/goal", name);
  const members = object(value, path, errors, [], name === "cut" ? ["of", "more"] : ["of"]);
  if (members === undefined) return undefined;
  const has = (member: string) => Object.hasOwn(members, member);
  const read = (member: string) =>
    integer(members[member], pointer(path, member), errors, 1, maxWays);
  if (name === "perimeters") {
    const of = has("of") ? read("of") : null;
    return of === undefined ? undefined : { perimeters: { of } };
  }
  if (has("of") === has("more")) {
    errors.push({ path, message: 'one member, "of" or "more"' });
    return undefined;
  }
  const [of, more] = [has("of") ? read("of") : undefined, has("more") ? read("more") : undefined];
  if (of !== undefined) return { cut: { of } };
  return more === undefined ? undefined : { cut: { more } };
}

/**
 * The sum of all the ways round by the sides it is made of: the lines that run each way are the
 * sheet's two sides and each cut that way twice. With one length written, what it makes is told and
 * the rest are sides of the other; on a square with none written, all are sides of one length.
 */
export function sumBySides(sheet: Sheet): {
  readonly told: number | null;
  readonly sides: number;
  readonly side: number;
} {
  const lines = (way: Way) => 2 + 2 * sheet.cuts.filter((cut) => cut.way === way).length;
  const [first, ...rest] = sheet.blank;
  if (first === undefined || rest.length > 0) {
    return { told: null, sides: lines("across") + lines("down"), side: sheet.across };
  }
  const written = first === "down" ? "across" : "down";
  return { told: lines(written) * sheet[written], sides: lines(first), side: sheet[first] };
}

type SheetAnswer = {
  readonly value: number;
  readonly witness: { readonly [member: string]: Json };
};

/** The sheet itself, a side or its way round, from the sum of its parts' ways round. */
function wholeAnswer(
  sheet: Sheet,
  { sum: given, ask }: { readonly sum: number; readonly ask: WholeAsk },
  errors: SceneError[],
): SheetAnswer | undefined {
  const refused = (path: string, message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  if (ask === "round" ? sheet.blank.length === 0 : !sheet.blank.includes(ask)) {
    return refused(
      "/goal/whole/ask",
      "a length the picture leaves blank, or the way round it hides",
    );
  }
  if (sheet.blank.length === ways.length && sheet.across !== sheet.down) {
    return refused("/goal/whole", "a sheet with one of its lengths written, or a square");
  }
  const makes = waysRound(sheet);
  if (given !== makes) {
    return refused("/goal/whole/sum", `the ways round the parts of the sheet drawn: ${makes}`);
  }
  const { told, sides, side } = sumBySides(sheet);
  return {
    value: ask === "round" ? roundOf({ width: sheet.across, height: sheet.down }) : sheet[ask],
    witness: { sum: given, ...(told === null ? {} : { told }), sides, side },
  };
}

/** The answer of a goal of a sheet with its witness; undefined with its error added. */
export function sheetAnswer(
  sheet: Sheet,
  goal: SheetGoal,
  errors: SceneError[],
): SheetAnswer | undefined {
  if ("whole" in goal) return wholeAnswer(sheet, goal.whole, errors);
  const refused = (path: string, message: string) => {
    errors.push({ path, message });
    return undefined;
  };
  const lengths = sheet.cuts.map((cut) => cutLength(sheet, cut));
  if ("perimeters" in goal) {
    if (sheet.blank.length > 0) {
      return refused("/goal/perimeters", "a sheet with both its lengths written");
    }
    const parts = sheetPieces(sheet).map(roundOf);
    const { of } = goal.perimeters;
    if (of !== null && of > parts.length) {
      return refused("/goal/perimeters/of", `a part of the sheet: it has ${parts.length}`);
    }
    const whole = roundOf({ width: sheet.across, height: sheet.down });
    return {
      value: of === null ? sum(parts) : (parts[of - 1] as number),
      witness: { sheet: whole, cuts: lengths, parts },
    };
  }
  if ("of" in goal.cut) {
    const cut = sheet.cuts[goal.cut.of - 1];
    if (cut === undefined) {
      return refused("/goal/cut/of", `a cut of the sheet: it has ${sheet.cuts.length}`);
    }
    if (sheet.blank.includes(cut.way)) {
      return refused("/goal/cut/of", `a cut as long as a side written: ${cut.way} is blank`);
    }
    return { value: cutLength(sheet, cut), witness: { cut: cut.number, as: cut.way } };
  }
  const { more } = goal.cut;
  const [first] = sheet.cuts as [Cut];
  if (sheet.cuts.some((cut) => cut.way !== first.way)) {
    return refused("/goal/cut/more", "cuts that all run one way, each as long as the others");
  }
  if (!sheet.blank.includes(first.way)) {
    return refused(
      "/goal/cut/more",
      `a sheet that leaves ${first.way} blank: its length written there is the cut's`,
    );
  }
  const makes = 2 * sum(lengths);
  if (more !== makes) {
    return refused("/goal/cut/more", `how much more the sheet drawn makes: ${makes}`);
  }
  return {
    value: lengths[0] as number,
    witness: { more, sides: 2 * lengths.length },
  };
}

/** How much more than the sheet's its parts' ways round make, were each cut of one length. */
export const moreOf = (sheet: Sheet, length: number): number => 2 * sheet.cuts.length * length;

/**
 * Whether an option may take every cut for one length: the cuts run one way, and what they make
 * more is a number the panel writes.
 */
export const cutSupposed = (sheet: Sheet, length: unknown): length is number =>
  typeof length === "number" &&
  Number.isInteger(length) &&
  length >= 1 &&
  sheet.cuts.every((cut) => cut.way === sheet.cuts[0]?.way) &&
  moreOf(sheet, length) <= maxWays;
