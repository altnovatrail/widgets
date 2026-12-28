// What a state of a table of matches lays on the panel of tree, worked out with no DOM over its
// layout: in the two cells of a match the points it gives each of its teams, a draw's tinted, a
// result the statement tells on grey; at each row's right the team's points so far, and under them
// those of all; the points told in their own column; a "?" in place of the points a goal asks, until
// a whole table is laid; and, where a whole table is to keep what is told, a ring round each number
// told that a full one does not. The solver's showings: the table that answers in green, and the
// matches still to turn ringed. And the parts, with what each shows, and the taps.

import type { Move, Scene, State } from "../../kinds/tree/kind.js";
import {
  cellPart,
  DRAW,
  DRAWS,
  isFull,
  type Matches,
  pointsIn,
  pointsOf,
  type Results,
  TOTAL,
  unmet,
} from "../../kinds/tree/matches.js";
import { type MatchesScene, tableIn } from "../../kinds/tree/matchesPlay.js";
import { usual } from "../cards/picture.js";
import type { Stamp } from "../cells/flatThings.js";
import type { Box } from "../frame.js";
import { type Drawn, rect, words } from "../line/shapes.js";
import type { StagePart } from "../panel.js";
import { chosenFigures, optionParts, optionTaps } from "./board.js";
import { boardWords, choiceLabel, saidOf } from "./boardText.js";
import { type LaidCell, MATCH_SIZES, type MatchesLayout } from "./matchesLayout.js";
import type { Language } from "./text.js";

type Table = Scene & MatchesScene;

/** Whether a scene holds a whole table to what is told: a fork's tables, or a table to fill by it. */
const holdsToTold = ({ lay, goal }: Table): boolean =>
  lay || (goal?.matches === "fill" && goal.draws === null && goal.total === null);

/** The points a state shows that a table does not keep, by the parts of the numbers told. */
const brokenIn = (scene: Table, table: Results): readonly string[] =>
  holdsToTold(scene) ? unmet(scene.matches, table) : [];

/**
 * The points shown of a team, or of all where null: "?" where the goal asks them, the points of a
 * team only until every match has a result; none while no match of it has one.
 */
function pointsShown(scene: Table, table: Results, team: string | null): string {
  const { goal, matches } = scene;
  if (team === null && goal?.matches === "total") return "?";
  if (
    team !== null &&
    goal?.matches === "points" &&
    goal.team === team &&
    !isFull(matches, table)
  ) {
    return "?";
  }
  const points = pointsOf(matches, table, team);
  return points === null ? "" : String(points);
}

/** What a cell shows of a table: the points of its row's team, and how the look names them. */
function shownIn(matches: Matches, table: Results, { match, team }: LaidCell) {
  const points = pointsIn(matches, table, match, team);
  if (points === null) return null;
  const drawn = table.get(match.id) === DRAW;
  const kind = drawn ? "draw" : points === 0 ? "loss" : "win";
  return { points, kind } as const;
}

/** Words in the middle of a box, smaller where they would pass it. */
const inside = (look: string, { x, y, width, height }: Box, size: number, text: string): Drawn =>
  words(look, x + width / 2, y + height / 2, Math.min(size, width / (usual(text) + 0.2)), text);

const roundOf = ({ x, y, width, height }: Box, look: string): Drawn =>
  rect(look, x + 3, y + 2, width - 6, height - 4, 8);

/** The words over the columns, the row of all and the draws told. */
function wordsOf(l: MatchesLayout, scene: Table, lang: Language): Drawn[] {
  const w = boardWords(lang);
  const t = MATCH_SIZES[l.device];
  const { all, over, draws } = l;
  const figures = [
    inside("over-points", over.points, t.words, w.points),
    ...(over.told === null ? [] : [inside("over-points told", over.told, t.words, w.told)]),
    words("all-together", all.x + 2, all.y + all.height / 2, t.name, w.all),
  ];
  if (draws !== null) {
    figures.push(
      inside("draws-told", draws.box, t.name, `${w.draws}: ${scene.matches.told.draws}`),
    );
  }
  return figures;
}

/** What a state lays over the layout. */
export function matchesFigures(
  l: MatchesLayout,
  scene: Table,
  state: State,
  lang: Language,
): { figures: Drawn[]; stamps: Stamp[] } {
  const { matches } = scene;
  const table = tableIn(scene, state);
  const t = MATCH_SIZES[l.device];
  const broken = brokenIn(scene, table);
  const figures: Drawn[] = [];
  for (const row of l.teams) {
    for (const cell of row.cells) {
      const { x, y, width, height } = cell.box;
      const shown = shownIn(matches, table, cell);
      const told = matches.results.has(cell.match.id) ? " told" : "";
      figures.push(
        rect(`match${told}${shown?.kind === "draw" ? " draw" : ""}`, x, y, width, height),
      );
      if (shown !== null) {
        figures.push(inside(`match-face ${shown.kind}`, cell.box, t.number, String(shown.points)));
      }
    }
    figures.push(inside("points", row.points.box, t.number, pointsShown(scene, table, row.team)));
    if (row.told !== null) {
      const given = String(matches.told.points.get(row.team));
      figures.push(inside("points told", row.told.box, t.number, given));
      if (broken.includes(row.team)) figures.push(roundOf(row.told.box, "unmet"));
    }
  }
  figures.push(inside("points all", l.total.box, t.number, pointsShown(scene, table, null)));
  if (l.told !== null) {
    figures.push(inside("points told", l.told.box, t.number, String(matches.told.total)));
    if (broken.includes(TOTAL)) figures.push(roundOf(l.told.box, "unmet"));
  }
  if (l.draws !== null && broken.includes(DRAWS)) {
    const { x, y, width, height } = l.draws.box;
    const wide = Math.min(width, 8 * t.name);
    const at = { x: x + (width - wide) / 2, y, width: wide, height };
    figures.push(roundOf(at, "unmet"));
  }
  figures.push(...wordsOf(l, scene, lang), ...chosenFigures(l, scene, state));
  return { figures: figures.filter((one) => one.el !== "text" || one.text !== ""), stamps: [] };
}

/** Every part the panel reports at a state, in the keys' order, as the kind gives them. */
export function matchesPartsOf(
  l: MatchesLayout,
  scene: Table,
  state: State,
  lang: Language,
): StagePart[] {
  const w = boardWords(lang);
  const { matches } = scene;
  const table = tableIn(scene, state);
  const broken = brokenIn(scene, table);
  const name = (team: string) => choiceLabel(scene.things, team, lang);
  const count = (team: string | null): string => {
    const shown = pointsShown(scene, table, team);
    return shown === "?" ? w.asked : shown;
  };
  return [
    ...l.teams.flatMap(({ id, team, head, cells, points, told }): StagePart[] => [
      { id, label: name(team), look: "", box: head },
      ...cells.map((cell) => {
        const shown = shownIn(matches, table, cell);
        const other = cell.match.teams.find((one) => one !== team) as string;
        const look = shown === null ? w.unplayed : `${w[shown.kind]}, ${shown.points}`;
        const given = matches.results.has(cell.match.id) && w.told;
        return {
          id: cell.id,
          label: `${name(team)} – ${name(other)}`,
          look: saidOf(look, given),
          box: cell.box,
        };
      }),
      { id: points.id, label: `${name(team)}, ${w.points}`, look: count(team), box: points.box },
      ...(told === null
        ? []
        : [
            {
              id: told.id,
              label: `${name(team)}, ${w.points}, ${w.told}`,
              look: saidOf(String(matches.told.points.get(team)), broken.includes(team) && w.unmet),
              box: told.box,
            },
          ]),
    ]),
    { id: l.total.id, label: `${w.all}, ${w.points}`, look: count(null), box: l.total.box },
    ...(l.told === null
      ? []
      : [
          {
            id: l.told.id,
            label: `${w.all}, ${w.points}, ${w.told}`,
            look: saidOf(String(matches.told.total), broken.includes(TOTAL) && w.unmet),
            box: l.told.box,
          },
        ]),
    ...(l.draws === null
      ? []
      : [
          {
            id: l.draws.id,
            label: `${w.draws}, ${w.told}`,
            look: saidOf(String(matches.told.draws), broken.includes(DRAWS) && w.unmet),
            box: l.draws.box,
          },
        ]),
    ...optionParts(l, scene, state, lang),
  ];
}

/** The taps: each cell of a match the statement does not tell, where the scene plays turn; the options. */
export function matchesTaps(
  l: MatchesLayout,
  scene: Table,
): { id: string; box: Box; move: Move }[] {
  const cells = scene.turn ? l.teams.flatMap((row) => row.cells) : [];
  return [
    ...cells
      .filter(({ match }) => !scene.matches.results.has(match.id))
      .map(({ id, box, match }) => ({ id, box, move: { turn: match.id } })),
    ...optionTaps(l, scene),
  ];
}

/** A table that answers, in green: the points in every cell the state leaves empty or has other. */
export function tableShown(
  l: MatchesLayout,
  scene: Table,
  state: State,
  results: Results,
): Drawn[] {
  const { matches } = scene;
  const table = tableIn(scene, state);
  const size = MATCH_SIZES[l.device].number;
  return l.teams.flatMap(({ cells }) =>
    cells.flatMap((cell) => {
      const shown = shownIn(matches, results, cell);
      if (shown === null || table.get(cell.match.id) === results.get(cell.match.id)) return [];
      const { x, y, width, height } = cell.box;
      return [
        rect("match", x, y, width, height),
        inside("match-face shown", cell.box, size, String(shown.points)),
      ];
    }),
  );
}

/** The points a table that answers gives the team of a cell. */
export const answerFace = (matches: Matches, results: Results, cell: LaidCell): string =>
  String(shownIn(matches, results, cell)?.points ?? "");

/** Both cells of a match, as a showing rings it. */
export const cellsOf = (matches: Matches, id: string): readonly string[] => {
  const match = matches.list.find((one) => one.id === id);
  return match === undefined ? [] : [id, cellPart(match.teams[1], match.teams[0])];
};
