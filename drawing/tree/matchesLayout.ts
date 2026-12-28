// Where the panel of tree lays a table of matches, in CSS pixels, from the scene and the width
// alone: the head, each team's picture over its column — or its number, where a team is a name
// alone, whose row then opens with that number —, and the words over the points; a row for each
// team, its picture or its name, a cell for its match with each other and a grey one for itself,
// its points and, where the statement tells any, those told; the row of all together; the line of
// the draws told; the options; and at the foot the room of the working of the answer, only while
// the solver shows it. No state moves anything. What a state lays is matchesShown.ts's. Nothing
// here names the DOM.

import type { Scene } from "../../kinds/tree/kind.js";
import {
  cellPart,
  DRAWS,
  type Match,
  matchAt,
  pointsPart,
  TOLD_TOTAL,
  TOTAL,
  teamPart,
  toldPart,
} from "../../kinds/tree/matches.js";
import type { MatchesScene } from "../../kinds/tree/matchesPlay.js";
import type { Thing } from "../../kinds/tree/scene.js";
import { type Device, device, reckon } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import { type Board, footAt, LINE, stampIn } from "./board.js";
import { isTag, layOptions, SIZES } from "./layout.js";

interface TableSizes {
  /** The head's height, a row's, and the widest and the least column of a match. */
  readonly head: number;
  readonly row: number;
  readonly cell: number;
  /** A team's picture, the type of its name and of its number, and the most room a name takes. */
  readonly thing: number;
  readonly name: number;
  readonly names: number;
  /** The columns of the points, the type of the numbers and that of the words over them. */
  readonly points: number;
  readonly number: number;
  readonly words: number;
  /** The line of the draws told. */
  readonly draws: number;
}

export const MATCH_SIZES: Readonly<Record<Device, TableSizes>> = {
  phone: {
    head: 26,
    row: 30,
    cell: 34,
    thing: 24,
    name: 14,
    names: 100,
    points: 40,
    number: 16,
    words: 11,
    draws: 22,
  },
  ipad: {
    head: 38,
    row: 44,
    cell: 58,
    thing: 36,
    name: 18,
    names: 140,
    points: 64,
    number: 22,
    words: 15,
    draws: 30,
  },
};

/** A cell of the table, by its part: the match it is of and the team of its row. */
export interface LaidCell {
  readonly id: string;
  readonly match: Match;
  readonly team: string;
  readonly box: Box;
}

/** A team's row: its head, its cells, its points and those told of it. */
export interface LaidTeam {
  readonly id: string;
  readonly team: string;
  readonly head: Box;
  readonly cells: readonly LaidCell[];
  readonly points: { readonly id: string; readonly box: Box };
  readonly told: { readonly id: string; readonly box: Box } | null;
}

export interface MatchesLayout extends Board {
  readonly teams: readonly LaidTeam[];
  /** The row of all together: the room of its words, the points now and the points told. */
  readonly all: Box;
  readonly total: { readonly id: string; readonly box: Box };
  readonly told: { readonly id: string; readonly box: Box } | null;
  readonly draws: { readonly id: string; readonly box: Box } | null;
  /** The columns' words: over the points now and over those told. */
  readonly over: { readonly points: Box; readonly told: Box | null };
}

/** What a team's row writes: nothing beside a picture, or its number where the columns go by them. */
const nameOf = (thing: Thing, n: number, numbered: boolean): string => {
  if (!numbered) return "";
  return "name" in thing && isTag(thing) ? `${n} ${thing.name}` : String(n);
};

/** The least a column of a match, of the points and of the teams narrows to on a narrow panel. */
const LEAST = { cell: 24.2, points: 26, first: 44 } as const;

/**
 * The columns of a table of `n` teams in a room: a match's as wide as the device has it, or to its
 * least; past that the points' to theirs, then the teams', whose names shrink with it, and last the
 * matches' again.
 */
function columnsOf(
  room: number,
  n: number,
  after: number,
  wanted: number,
  t: TableSizes,
): { readonly first: number; readonly cell: number; readonly points: number } {
  const cell = Math.min(t.cell, Math.max(LEAST.cell, (room - wanted - after * t.points) / n));
  const points = Math.max(LEAST.points, Math.min(t.points, (room - n * cell - wanted) / after));
  const least = Math.min(wanted, LEAST.first);
  const first = Math.max(least, Math.min(wanted, room - n * cell - after * points));
  return { first, points, cell: Math.min(cell, (room - first - after * points) / n) };
}

/** The panel laid for a table of matches at a width, with the foot's room where `foot`. */
export function matchesLayout(
  scene: Scene & MatchesScene,
  width: number,
  foot = false,
  hidden: readonly string[] = [],
): MatchesLayout {
  const on = device(width);
  const s = SIZES[on];
  const t = MATCH_SIZES[on];
  const { matches } = scene;
  const n = matches.teams.length;
  const looks = matches.teams.map((id) => scene.things.get(id) as Thing);
  const numbered = looks.some(isTag);
  const names = looks.map((look, i) => nameOf(look, i + 1, numbered));
  const picture = t.thing + 4;
  const { points, total } = matches.told;
  const given = points.size > 0 || total !== null;
  const after = given ? 2 : 1;
  const wide = looks.map(
    (look, i) => (isTag(look) ? 6 : picture) + reckon(names[i] as string) * t.name,
  );
  const wanted = Math.min(t.names, Math.max(...wide));
  const { first, cell, points: pitch } = columnsOf(width - 2 * s.edge, n, after, wanted, t);
  const across = first + n * cell + pitch * after;
  const left = (width - across) / 2;
  const grid: Box = {
    x: left + first,
    y: s.top + t.head,
    width: n * cell,
    height: n * t.row,
  };
  const right = grid.x + grid.width;
  const figures: Drawn[] = [];
  const stamps: Stamp[] = [];
  const teams = matches.teams.map((team, i): LaidTeam => {
    const y = grid.y + i * t.row;
    const look = looks[i] as Thing;
    const head: Box = { x: left, y, width: first, height: t.row };
    const name = names[i] as string;
    const own = isTag(look) ? 0 : picture;
    if (own > 0) {
      // Beside its number, where the columns go by numbers, else by its cells.
      const x = numbered ? left + 1.2 * t.name : left + first - own;
      const square: Box = { x, y, width: own, height: t.row };
      stamps.push(stampIn(look, "", square, t.thing));
    }
    if (name !== "") {
      const space = first - own - 4;
      const size = Math.min(t.name, space / reckon(name));
      figures.push(words("team-name row", left + 2, y + t.row / 2, size, name));
    }
    const over: Box = { x: grid.x + i * cell, y: s.top, width: cell, height: t.head };
    if (numbered) {
      const x = over.x + cell / 2;
      figures.push(words("team-name", x, over.y + t.head / 2, t.name, String(i + 1)));
    } else stamps.push(stampIn(look, "", over, Math.min(t.thing, cell - 2, t.head - 2)));
    figures.push(rect("self", over.x, y, cell, t.row, 0));
    const cells = matches.teams.flatMap((other, k): LaidCell[] => {
      if (other === team) return [];
      const id = cellPart(team, other);
      const box: Box = { x: grid.x + k * cell, y, width: cell, height: t.row };
      return [{ id, match: matchAt(matches, id) as Match, team, box }];
    });
    const column = (k: number): Box => ({
      x: right + k * pitch,
      y,
      width: pitch,
      height: t.row,
    });
    return {
      id: teamPart(team),
      team,
      head,
      cells,
      points: { id: pointsPart(team), box: column(0) },
      told: points.has(team) ? { id: toldPart(team), box: column(1) } : null,
    };
  });
  const foots = grid.y + grid.height;
  const column = (k: number, y: number, height: number): Box => ({
    x: right + k * pitch,
    y,
    width: pitch,
    height,
  });
  let bottom = foots + t.row;
  let draws: MatchesLayout["draws"] = null;
  if (matches.told.draws !== null) {
    draws = { id: DRAWS, box: { x: left, y: bottom, width: across, height: t.draws } };
    bottom += t.draws;
  }
  const options = layOptions(scene, width, bottom, s, hidden, foot);
  bottom = options.bottom;
  return {
    device: on,
    width,
    height: bottom + (foot ? LINE[on].height + s.top : 0) + s.top,
    teams,
    all: { x: left, y: foots, width: first + grid.width, height: t.row },
    total: { id: TOTAL, box: column(0, foots, t.row) },
    told: total === null ? null : { id: TOLD_TOTAL, box: column(1, foots, t.row) },
    draws,
    over: { points: column(0, s.top, t.head), told: given ? column(1, s.top, t.head) : null },
    options: options.laid,
    figures: [...figures, ...options.figures],
    stamps: [...stamps, ...options.stamps],
    foot: foot ? footAt(bottom + s.top, width, on) : null,
  };
}
