// The matches of the kind tree's mode of a tournament: three to six teams, each playing each other
// once, a win giving three points or two and a draw one to each team. A match is two cells of the
// table, the row of each team, and goes by its two teams in the scene's order, "bee.cat". The count
// of the matches, the points of all and the draws follow from the number of teams alone; the points
// of one team follow from what is told of the others by every table that keeps it, found on the core
// of constraints.
import { type Constraint, constraintsLimit, solve, tell } from "../../cores/constraints.js";
import { array, integer, isObject, map, object, pointer, string } from "../../cores/json.js";
import type { SceneError } from "../../cores/kind.js";
import type { Thing } from "./scene.js";

export const minTeams = 3;
export const maxTeams = 6;

/** The most characters of a team that is a name alone, which a phone still writes in its row. */
export const maxTeamName = 9;

/** The most tables a table to fill is tried against, and the most work the core does to list them. */
export const maxTables = 200;
export const tablesWork = 1_000_000;

/** The points of a win that a scene may give; a draw gives each team one. */
export const wins = [2, 3] as const;

/** A match drawn, in place of the winner's ID, which no team may have. */
export const DRAW = "draw";

/** The word no team's ID may be. */
export const reservedTeams = [DRAW] as const;

/** A match by its part, with its two teams in the scene's order. */
export interface Match {
  readonly id: string;
  readonly teams: readonly [string, string];
}

/** The results of matches by their parts: the winner's ID, or a draw; a match not played has none. */
export type Results = ReadonlyMap<string, string>;

export interface Matches {
  readonly teams: readonly string[];
  readonly win: number;
  /** Every match, row by row: a team against each after it. */
  readonly list: readonly Match[];
  /** Whether each match begins won by the team named first, and none is ever without a result. */
  readonly won: boolean;
  /** The results the statement tells, which no move changes. */
  readonly results: Results;
  readonly told: {
    readonly total: number | null;
    readonly draws: number | null;
    readonly points: ReadonlyMap<string, number>;
  };
}

/** What a goal of the matches asks. */
export const matchesAsks = ["matches", "total", "draws", "points", "fill"] as const;
export type MatchesAsk = (typeof matchesAsks)[number];

/** A goal of the matches: the team whose points it asks, and the draws or the total it goes by. */
export type MatchesGoal = {
  readonly matches: MatchesAsk;
  readonly team: string | null;
  readonly draws: number | null;
  readonly total: number | null;
  readonly ways?: undefined;
  readonly coins?: undefined;
  readonly choices?: undefined;
};

/** The parts: a team's row head, its points, those told of it, and the points of all, now and told. */
export const teamPart = (id: string): string => `team-${id}`;
export const pointsPart = (id: string): string => `points-${id}`;
export const toldPart = (id: string): string => `told-${id}`;
export const TOTAL = "total";
export const TOLD_TOTAL = "told";
export const DRAWS = "draws";

/** The cell of a match in the row of one of its teams. */
export const cellPart = (row: string, against: string): string => `${row}.${against}`;

/** The match of a cell, whichever of its two it is. */
export const matchAt = (matches: Matches, part: string): Match | undefined =>
  matches.list.find(({ id, teams: [a, b] }) => id === part || cellPart(b, a) === part);

/** The points a match gives one of its teams, or null where it has no result. */
export function pointsIn(matches: Matches, results: Results, match: Match, team: string) {
  const result = results.get(match.id);
  if (result === undefined) return null;
  if (result === DRAW) return 1;
  return result === team ? matches.win : 0;
}

/** The points of a team, or of all where none is named; null while none of its matches has a result. */
export function pointsOf(matches: Matches, results: Results, team: string | null): number | null {
  let sum: number | null = null;
  for (const match of matches.list) {
    for (const one of match.teams) {
      if (team !== null && one !== team) continue;
      const points = pointsIn(matches, results, match, one);
      if (points !== null) sum = (sum ?? 0) + points;
    }
  }
  return sum;
}

export const drawsIn = (results: Results): number =>
  [...results.values()].filter((result) => result === DRAW).length;

/** Whether every match has a result. */
export const isFull = (matches: Matches, results: Results): boolean =>
  matches.list.every(({ id }) => results.has(id));

/** The points of all with so many draws: a draw gives two in place of a win's. */
export const totalWith = (matches: Matches, draws: number): number =>
  matches.list.length * matches.win - draws * (matches.win - 2);

/** The points of all the scene tells, in one number or by those of every team; null for neither. */
export function totalTold({ teams, told }: Pick<Matches, "teams" | "told">): number | null {
  if (told.total !== null || told.points.size < teams.length) return told.total;
  return [...told.points.values()].reduce((sum, n) => sum + n, 0);
}

/** The draws the scene tells, in their number or by the points of all; null where it tells neither. */
export function drawsTold(matches: Matches): number | null {
  const { draws } = matches.told;
  if (draws !== null) return draws;
  const total = totalTold(matches);
  if (total === null || matches.win === 2) return null;
  return totalWith(matches, 0) - total;
}

/** What a full table does not keep of what is told: a team's points by its ID, the total, the draws. */
export function unmet(matches: Matches, results: Results): string[] {
  if (!isFull(matches, results)) return [];
  const { points, total, draws } = matches.told;
  return [
    ...[...points].filter(([id, n]) => pointsOf(matches, results, id) !== n).map(([id]) => id),
    ...(total !== null && pointsOf(matches, results, null) !== total ? [TOTAL] : []),
    ...(draws !== null && drawsIn(results) !== draws ? [DRAWS] : []),
  ];
}

/**
 * The tables that keep what is told, as a problem of the core of constraints: for each match the
 * points it gives its first team and its second and whether it is a draw, three variables that take
 * the three results together; and last the points of a team where one is asked.
 */
function problemOf(matches: Matches, asked: string | null) {
  const { list, win, told, results } = matches;
  const rows = [
    [win, 0, 0],
    [1, 1, 1],
    [0, win, 0],
  ];
  const at = (match: number, of: number) => 3 * match + of;
  const domains = list.flatMap(() => [
    [0, 1, win],
    [0, 1, win],
    [0, 1],
  ]);
  const constraints: Constraint[] = [];
  list.forEach(({ id, teams: [a] }, i) => {
    constraints.push({ kind: "together", variables: [at(i, 0), at(i, 1), at(i, 2)], rows });
    const result = results.get(id);
    if (result === undefined) return;
    const values = [result === DRAW ? 1 : result === a ? win : 0];
    constraints.push({ kind: "in", variable: at(i, 0), values });
  });
  const cells = (team: string): number[] =>
    list.flatMap(({ teams }, i) => (teams.includes(team) ? [at(i, teams.indexOf(team))] : []));
  for (const [team, total] of told.points) {
    constraints.push({ kind: "sum", variables: cells(team), total });
  }
  const draws = drawsTold(matches);
  if (draws !== null) {
    constraints.push({ kind: "sum", variables: list.map((_, i) => at(i, 2)), total: draws });
  }
  if (asked !== null) {
    const variable = domains.length;
    domains.push(Array.from({ length: win * (matches.teams.length - 1) + 1 }, (_, n) => n));
    const terms = [
      ...cells(asked).map((v) => ({ variable: v, factor: 1 })),
      { variable, factor: -1 },
    ];
    constraints.push({ kind: "linear", terms, relation: "equal", total: 0 });
  }
  return { domains, constraints };
}

/** The table a solution of the problem is. */
function tableOf(matches: Matches, solution: readonly number[]): Results {
  return new Map(
    matches.list.map(({ id, teams: [a, b] }, i) => {
      if (solution[3 * i + 2] === 1) return [id, DRAW] as const;
      return [id, solution[3 * i] === 0 ? b : a] as const;
    }),
  );
}

/** Every table that keeps what is told; null where there are too many to try one by one. */
export function tablesTold(matches: Matches): Results[] | null {
  const found = solve(problemOf(matches, null), tablesWork, true);
  if ("undecided" in found || found.solutions.length > maxTables) return null;
  return found.solutions.map((s) => tableOf(matches, s));
}

/** Whether no table keeps what is told: neither the results nor the numbers told may deny another. */
function isDenied(matches: Matches): boolean {
  const found = solve(problemOf(matches, null), constraintsLimit);
  return !("undecided" in found) && found.solutions.length === 0;
}

/**
 * The points of a team on every table that keeps what is told, with the first such table; "untold"
 * where two tables give it different points, "none" where no table keeps what is told, "limit" past
 * the core's limit of work.
 */
export function pointsTold(
  matches: Matches,
  team: string,
): { readonly points: number; readonly table: Results } | "untold" | "none" | "limit" {
  const problem = problemOf(matches, team);
  const told = tell(problem, { variable: problem.domains.length - 1 }, constraintsLimit);
  if ("undecided" in told) return "limit";
  if (told.outcome !== "told") return told.outcome;
  const first = solve(problem, constraintsLimit);
  const solution = "undecided" in first ? undefined : first.solutions[0];
  if (solution === undefined) return "limit";
  return { points: told.value, table: tableOf(matches, solution) };
}

/** Results from outside, by the parts of matches: each a winner of its match or a draw. */
export function readResults(
  matches: Pick<Matches, "list">,
  value: unknown,
): { readonly results: Results } | { readonly at: string; readonly reason: string } {
  const results = new Map<string, string>();
  for (const [id, result] of Object.entries(isObject(value) ? value : {})) {
    const match = matches.list.find((one) => one.id === id);
    if (match === undefined) return { at: id, reason: "no-match" };
    if (typeof result !== "string" || !(result === DRAW || match.teams.includes(result))) {
      return { at: id, reason: "no-result" };
    }
    results.set(id, result);
  }
  return { results };
}

/** Whether a team is a name alone too long for its row. */
const isLong = (thing: Thing | undefined): boolean =>
  thing !== undefined &&
  "name" in thing &&
  !("picture" in thing) &&
  [...thing.name].length > maxTeamName;

/** The teams: things of the scene, every one of them, each once. */
function readTeams(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): string[] | undefined {
  const path = "/matches/teams";
  const items = array(value, path, errors, minTeams, maxTeams);
  if (items === undefined) return undefined;
  const before = errors.length;
  const teams: string[] = [];
  for (const [i, id] of items.entries()) {
    const at = pointer(path, i);
    if (typeof id !== "string" || (things !== undefined && !things.has(id))) {
      errors.push({ path: at, message: "a thing of the scene" });
    } else if (teams.includes(id)) {
      errors.push({ path: at, message: "a team named once" });
    } else if ((reservedTeams as readonly string[]).includes(id)) {
      errors.push({ path: at, message: `a team by another ID than ${DRAW}` });
    } else if (isLong(things?.get(id))) {
      errors.push({
        path: at,
        message: `a team that is a name alone has at most ${maxTeamName} characters`,
      });
    } else {
      teams.push(id);
    }
  }
  for (const id of things?.keys() ?? []) {
    if (errors.length === before && !teams.includes(id)) {
      errors.push({ path: pointer("/things", id), message: "a thing that is a team" });
    }
  }
  return errors.length > before ? undefined : teams;
}

/** The points told of the teams, by their IDs. */
function readPoints(
  value: unknown,
  errors: SceneError[],
  teams: readonly string[],
  most: number,
): Map<string, number> {
  const path = "/matches/told/points";
  const points = new Map<string, number>();
  if (value === undefined) return points;
  for (const [id, n] of Object.entries(map(value, path, errors) ?? {})) {
    const at = pointer(path, id);
    if (!teams.includes(id)) errors.push({ path: at, message: "a team of the table" });
    const read = integer(n, at, errors, 0, most);
    if (read !== undefined) points.set(id, read);
  }
  return points;
}

/**
 * The table of a scene: its teams, the points of a win, whether every match begins won, the results
 * told and what is told beside them. A total and a count of draws are refused where they are not
 * one the table can come to, or do not go together, and so is all that no table keeps at once.
 */
export function readMatches(
  value: unknown,
  errors: SceneError[],
  things: ReadonlyMap<string, Thing> | undefined,
): Matches | undefined {
  const path = "/matches";
  const before = errors.length;
  const members = object(value, path, errors, ["teams", "win"], ["won", "results", "told"]);
  if (members === undefined) return undefined;
  const teams = readTeams(members.teams, errors, things);
  const { win } = members;
  if (win !== 2 && win !== 3) errors.push({ path: `${path}/win`, message: "2 or 3 points" });
  const won = members.won ?? false;
  if (typeof won !== "boolean") errors.push({ path: `${path}/won`, message: "true or false" });
  if (errors.length > before || teams === undefined) return undefined;
  const list = teams.flatMap((a, i) =>
    teams.slice(i + 1).map((b): Match => ({ id: cellPart(a, b), teams: [a, b] })),
  );
  let results: Results = new Map();
  if (members.results !== undefined) {
    const at = `${path}/results`;
    const read = readResults({ list }, map(members.results, at, errors));
    if ("results" in read) results = read.results;
    else {
      const message =
        read.reason === "no-match"
          ? "a match by its teams' IDs in their order, joined by a dot"
          : "the winner's ID, or draw";
      errors.push({ path: pointer(at, read.at), message });
    }
  }
  const at = `${path}/told`;
  const told =
    members.told === undefined
      ? {}
      : object(members.told, at, errors, [], ["total", "draws", "points"]);
  if (told === undefined) return undefined;
  const base = { teams, win: win as number, list, won: won === true, results };
  const plain = { ...base, told: { total: null, draws: null, points: new Map<string, number>() } };
  const all = list.length;
  const draws =
    told.draws === undefined ? null : integer(told.draws, `${at}/draws`, errors, 0, all);
  const least = totalWith(plain, all);
  const most = totalWith(plain, 0);
  const total =
    told.total === undefined ? null : integer(told.total, `${at}/total`, errors, least, most);
  const points = readPoints(told.points, errors, teams, base.win * (teams.length - 1));
  if (errors.length > before) return undefined;
  if (typeof draws === "number" && typeof total === "number" && totalWith(plain, draws) !== total) {
    errors.push({ path: `${at}/total`, message: "the points of all that so many draws leave" });
    return undefined;
  }
  const read = { ...base, told: { total: total ?? null, draws: draws ?? null, points } };
  if (isDenied(read)) {
    errors.push({ path: at, message: "numbers and results that one table keeps together" });
    return undefined;
  }
  return read;
}

/**
 * A goal of the matches: beside points the team, beside total and fill the draws it goes by, and
 * beside fill the points of all, in place of the draws.
 */
export function readMatchesGoal(
  value: unknown,
  path: string,
  errors: SceneError[],
  matches: Matches | undefined,
): MatchesGoal | undefined {
  const members = object(value, path, errors, ["ask"], ["team", "draws", "total"]);
  if (members === undefined) return undefined;
  const said = `one of ${matchesAsks.join(", ")}`;
  const ask = string(members.ask, pointer(path, "ask"), errors, matchesAsks, said);
  if (ask === undefined || matches === undefined) return undefined;
  const before = errors.length;
  const beside: Readonly<Record<string, readonly string[]>> = {
    team: ["points"],
    draws: ["total", "fill"],
    total: ["fill"],
  };
  for (const [name, asks] of Object.entries(beside)) {
    if (members[name] !== undefined && !asks.includes(ask)) {
      errors.push({ path: pointer(path, name), message: `only beside ${asks.join(" or ")}` });
    }
  }
  if (members.draws !== undefined && members.total !== undefined) {
    errors.push({ path, message: "the draws or the points of all, one of them" });
  }
  const { team } = members;
  if (ask === "points" && (typeof team !== "string" || !matches.teams.includes(team))) {
    errors.push({ path: pointer(path, "team"), message: "a team of the table" });
  }
  const all = matches.list.length;
  const draws =
    members.draws === undefined
      ? null
      : integer(members.draws, pointer(path, "draws"), errors, 0, all);
  const [least, most] = [totalWith(matches, all), totalWith(matches, 0)];
  const total =
    members.total === undefined
      ? null
      : integer(members.total, pointer(path, "total"), errors, least, most);
  if (errors.length > before) return undefined;
  return {
    matches: ask as MatchesAsk,
    team: typeof team === "string" ? team : null,
    draws: draws ?? null,
    total: total ?? null,
  };
}
