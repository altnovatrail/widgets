// The moves of the kind tree's mode of a tournament, and what its goals ask. A tap on a match gives
// it its next result, turn: won by its first team, drawn, won by its second, and none again, or, on
// a table that begins full, won by its first again. A fork's option lays a whole table at once, lay,
// which no tap makes. The results the statement tells never change. A number a goal asks is read off
// the scene, whatever the table holds; a table to fill is met by any that keeps what the goal names,
// or all that is told, and the solver tries the taps to the nearest such table alone, since the
// tables a learner may lay are four to the power of the matches.
import { isObject } from "../../cores/json.js";
import type { Json, Read } from "../../cores/kind.js";
import {
  DRAW,
  drawsIn,
  drawsTold,
  isFull,
  type Match,
  type Matches,
  matchAt,
  pointsTold,
  type Results,
  readResults,
  tablesTold,
  totalTold,
  totalWith,
  unmet,
} from "./matches.js";
import type { Scene } from "./scene.js";

/** A scene with a table of matches. */
export type MatchesScene = Scene & {
  readonly matches: Matches;
  readonly tables: readonly Results[];
};
export const inMatches = <S extends Scene & { readonly tables: readonly Results[] }>(
  scene: S,
): scene is S & MatchesScene => scene.matches !== null;

/** The results the learner may change: those of every match the statement does not tell. */
const free = (matches: Matches): readonly Match[] =>
  matches.list.filter(({ id }) => !matches.results.has(id));

/** The table as the scene gives it: what is told, and every other match won by its first team or open. */
export const givenTable = (matches: Matches): Results =>
  new Map(
    matches.list.flatMap(({ id, teams }) => {
      const told = matches.results.get(id);
      if (told !== undefined) return [[id, told] as const];
      return matches.won ? [[id, teams[0]] as const] : [];
    }),
  );

/** The table a state holds, with what is told; from outside, one no moves reach counts as the scene's. */
export function tableIn(scene: MatchesScene, state: unknown): Results {
  const { matches } = scene;
  const given = givenTable(matches);
  const value = isObject(state) ? state.results : undefined;
  if (!(scene.turn || scene.lay) || !isObject(value)) return given;
  const read = readResults(matches, value);
  if (!("results" in read)) return given;
  if ([...read.results.keys()].some((id) => matches.results.has(id))) return given;
  const table = new Map([...matches.results, ...read.results]);
  return matches.won && !isFull(matches, table) ? given : table;
}

/** The results of a table that are the learner's, in the order of the matches, as a state holds them. */
export function resultsJson(matches: Matches, table: Results): { readonly [match: string]: Json } {
  const own = free(matches).flatMap(({ id }) => {
    const result = table.get(id);
    return result === undefined ? [] : [[id, result] as const];
  });
  return Object.fromEntries(own);
}

/** The results a match goes round, from the one a table begins it with. */
const round = (matches: Matches, { teams: [a, b] }: Match): readonly (string | undefined)[] =>
  matches.won ? [a, DRAW, b] : [undefined, a, DRAW, b];

/** How many taps bring a match from one result to another. */
function tapsTo(matches: Matches, match: Match, from: string | undefined, to: string): number {
  const ring = round(matches, match);
  return (ring.indexOf(to) - ring.indexOf(from) + ring.length) % ring.length;
}

/** A table with a match at its next result. */
function turned(matches: Matches, table: Results, match: Match): Results {
  const ring = round(matches, match);
  const next = ring[(ring.indexOf(table.get(match.id)) + 1) % ring.length];
  const out = new Map(table);
  if (next === undefined) out.delete(match.id);
  else out.set(match.id, next);
  return out;
}

/**
 * A match given its next result, by either of its cells. Refused where the scene plays no turn; for
 * a part that is no match, `no-match`; and for one whose result the statement tells, `told`.
 */
export function turn(scene: MatchesScene, table: Results, part: unknown): Results | string {
  if (!scene.turn) return "op-not-in-scene";
  if (typeof part !== "string") return "not-a-move";
  const match = matchAt(scene.matches, part);
  if (match === undefined) return "no-match";
  if (scene.matches.results.has(match.id)) return "told";
  return turned(scene.matches, table, match);
}

/**
 * The table laid with the results given, in place of the learner's, each match left out as the
 * scene begins it. Refused where the scene plays no lay; for what names no match, `no-match`, or no
 * result of it, `no-result`; and for a match whose result the statement tells, `told`.
 */
export function lay(scene: MatchesScene, value: unknown): Results | string {
  if (!scene.lay) return "op-not-in-scene";
  if (!isObject(value)) return "not-a-move";
  const { matches } = scene;
  const read = readResults(matches, value);
  if (!("results" in read)) return read.reason;
  if ([...read.results.keys()].some((id) => matches.results.has(id))) return "told";
  return new Map([...givenTable(matches), ...read.results]);
}

/** The draws a goal of a table to fill names, by their number or by the points of all; null for none. */
function drawsAsked(scene: MatchesScene): number | null {
  const { goal, matches } = scene;
  if (goal?.matches === undefined) return null;
  if (goal.draws !== null) return goal.draws;
  return goal.total === null || matches.win === 2 ? null : totalWith(matches, 0) - goal.total;
}

/** Whether a goal of a table to fill names what the table is to come to, in place of what is told. */
const names = (scene: MatchesScene): boolean =>
  scene.goal?.matches !== undefined && (scene.goal.draws !== null || scene.goal.total !== null);

/** Whether a table meets a goal of a table to fill: full, and as the goal names it or as all is told. */
export function isFilled(scene: MatchesScene, table: Results): boolean {
  const { matches } = scene;
  if (!isFull(matches, table)) return false;
  if (!names(scene)) return unmet(matches, table).length === 0;
  const draws = drawsAsked(scene);
  return draws === null || drawsIn(table) === draws;
}

/**
 * The draws a table to fill comes to, those told among them; null where any number will do. Of no
 * use where the points of teams are told, whose tables the scene lists.
 */
const drawsToFill = (scene: MatchesScene): number | null =>
  names(scene) ? drawsAsked(scene) : drawsTold(scene.matches);

/** A match's nearest result that is no draw: its own, or the next it goes round to. */
function nearestWin(match: Match, result: string | undefined): string {
  if (result !== undefined && result !== DRAW) return result;
  return result === undefined ? match.teams[0] : match.teams[1];
}

/** How many taps bring the learner's matches of one table to those of another. */
const tapsBetween = (matches: Matches, table: Results, target: Results): number =>
  free(matches).reduce(
    (sum, match) =>
      sum + tapsTo(matches, match, table.get(match.id), target.get(match.id) as string),
    0,
  );

/**
 * The table that meets a goal to fill in the fewest taps from another: of every table that keeps
 * the points told, the nearest; and by a number of draws alone, as many of the learner's matches
 * drawn as it leaves, those that come nearest by it, and each other at its nearest win.
 */
export function targetFrom(scene: MatchesScene, table: Results): Results {
  const { matches, tables } = scene;
  if (tables.length > 0) {
    const taps = tables.map((one) => tapsBetween(matches, table, one));
    return tables[taps.indexOf(Math.min(...taps))] as Results;
  }
  const asked = drawsToFill(scene);
  const costs = free(matches).map((match) => {
    const result = table.get(match.id);
    const win = nearestWin(match, result);
    if (asked === null) return { match, win: result ?? win, more: 0 };
    const more = tapsTo(matches, match, result, DRAW) - tapsTo(matches, match, result, win);
    return { match, win, more };
  });
  const draws = new Set(
    [...costs]
      .sort((a, b) => a.more - b.more)
      .slice(0, (asked ?? 0) - (asked === null ? 0 : drawsIn(matches.results)))
      .map(({ match }) => match),
  );
  return new Map([
    ...matches.results,
    ...costs.map(({ match, win }) => [match.id, draws.has(match) ? DRAW : win] as const),
  ]);
}

/**
 * Every table a goal to fill is met by where the points of teams are told; no table listed where it
 * goes by a number of draws the learner's matches can come to; "none" where none meets it, and null
 * where there are too many to try.
 */
function tablesToFill(scene: MatchesScene): readonly Results[] | "none" | null {
  const { matches } = scene;
  if (!names(scene) && matches.told.points.size > 0) {
    const tables = tablesTold(matches);
    return tables?.length === 0 ? "none" : tables;
  }
  const asked = drawsToFill(scene);
  const left = (asked ?? 0) - drawsIn(matches.results);
  return asked !== null && (left < 0 || left > free(matches).length) ? "none" : [];
}

/** The matches, by their parts, that still differ from the nearest table that meets a goal to fill. */
export function stillToTurn(scene: MatchesScene, table: Results): string[] {
  const target = targetFrom(scene, table);
  return scene.matches.list
    .filter(({ id }) => table.get(id) !== target.get(id))
    .map(({ id }) => id);
}

/** What a goal reads off the scene: the number, its witness and the tables it goes by, where it does. */
export interface Answered {
  readonly count: number | null;
  readonly witness: { readonly [member: string]: Json } | null;
  readonly tables: readonly Results[];
}

const failed = (path: string, message: string): Read<Answered> => ({
  ok: false,
  errors: [{ path, message }],
});

/**
 * The answer of a goal of the matches: how many there are; the points of all with the draws the
 * goal or the scene names, or with any where a draw gives as many as a win; the draws from the
 * points told, of all or of every team; the points of a team, one number on every table that keeps
 * what is told; and of a table to fill, the one the fewest taps reach. Refused where the scene
 * leaves it open.
 */
export function matchesAnswer(scene: MatchesScene): Read<Answered> {
  const { goal, matches } = scene;
  if (goal?.matches === undefined)
    return { ok: true, scene: { count: null, witness: null, tables: [] } };
  const { list, teams, win, told } = matches;
  const numbered = (
    count: number,
    witness: { readonly [member: string]: Json },
  ): Read<Answered> => ({
    ok: true,
    scene: { count, witness, tables: [] },
  });
  const path = "/goal/matches";
  if (goal.matches === "matches") {
    return numbered(list.length, { teams: teams.length, each: teams.length - 1 });
  }
  if (goal.matches === "total") {
    const laid = drawsIn(matches.results);
    // With 2 points for a win any draws give the same total, so those of the results told will do.
    const draws = goal.draws ?? told.draws ?? (win === 2 ? laid : null);
    if (draws === null) {
      return failed(
        path,
        "the draws, in the goal or told, where a draw gives fewer points than a win",
      );
    }
    if (draws < laid || draws > laid + free(matches).length) {
      return failed(path, "draws that the results told leave room for");
    }
    const count = totalWith(matches, draws);
    if (told.total === count) return failed(path, "points of all that the scene does not tell");
    return numbered(count, { matches: list.length, win, draws });
  }
  if (goal.matches === "draws") {
    const total = totalTold(matches);
    if (win === 2 || total === null || told.draws !== null) {
      return failed(
        path,
        "the points of all or of every team told and no draws, where a draw gives fewer than a win",
      );
    }
    const all = totalWith(matches, 0);
    return numbered(all - total, { matches: list.length, all, total });
  }
  if (goal.matches === "points") {
    const team = goal.team as string;
    if (told.points.has(team)) return failed(`${path}/team`, "a team whose points are not told");
    const found = pointsTold(matches, team);
    if (typeof found === "string") {
      const message = {
        untold: "a team whose points are the same on every table that keeps what is told",
        none: "a table that keeps what is told",
        limit: "a table whose results are few enough to try",
      }[found];
      return failed(path, message);
    }
    const witness = { results: Object.fromEntries(found.table) };
    return { ok: true, scene: { count: found.points, witness, tables: [found.table] } };
  }
  const found = tablesToFill(scene);
  if (found === null) return failed(path, "a table whose results are few enough to try");
  if (found === "none") return failed(path, "a table that keeps what is asked");
  return { ok: true, scene: { count: null, witness: null, tables: found } };
}

/** The working of an answer as a line of numbers, "10 × 3 − 27 = 3"; null where a table shows it. */
export function workingOf(scene: MatchesScene): string | null {
  const { goal, matches } = scene;
  if (goal?.matches === undefined) return null;
  const { list, teams, win, told } = matches;
  const n = list.length;
  if (goal.matches === "matches") return `${teams.length} × ${teams.length - 1} ÷ 2 = ${n}`;
  if (goal.matches === "total") {
    const draws = goal.draws ?? told.draws ?? 0;
    const off = win === 2 || draws === 0 ? "" : ` − ${draws}`;
    return `${n} × ${win}${off} = ${totalWith(matches, draws)}`;
  }
  if (goal.matches === "draws") {
    const total = totalTold(matches) as number;
    return `${n} × ${win} − ${total} = ${totalWith(matches, 0) - total}`;
  }
  return null;
}
