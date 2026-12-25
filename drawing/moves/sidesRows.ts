// The lines of a river's log and of a row's, worked out with no DOM: where all stood at first, then
// after each move of the learner's, of the crossings the goal tells, or of a way once it is laid;
// and under them the moves of the answer. A boat that comes back with nobody aboard, as a way may
// tell for the mistake it is, has a line of its own with no number, so that the numbers count only
// what was thought of as crossings.
import { atStart } from "../../kinds/moves/boat.js";
import { laidOf, type Move } from "../../kinds/moves/kind.js";
import { ridersOf } from "../../kinds/moves/parts.js";
import type { LaidLog } from "./logLayout.js";
import type { Moment } from "./motion.js";
import { inSight, type Seen } from "./rows.js";
import type { Showing } from "./showings.js";
import {
  madeStages,
  type Picks,
  type SidesScene,
  type Stage,
  sidesAt,
  walk,
  wayStages,
} from "./sides.js";

export interface SideRow {
  /** Its number, 0 for where all stood at first; null for a boat that came back by itself. */
  readonly n: number | null;
  readonly stage: Stage;
  /** Where the boat came from; null at first and of things. */
  readonly from: Stage["boat"];
  readonly answer: boolean;
}

const rowsFrom = (stages: readonly Stage[], first: number, answer: boolean): readonly SideRow[] => {
  let n = first;
  return stages.map((stage, i) => {
    const alone = i > 0 && stage.boat !== null && stage.took.length === 0;
    if (i > 0 && !alone) n += 1;
    return { n: alone ? null : n, stage, from: stages[i - 1]?.boat ?? null, answer };
  });
};

/** The crossings a goal tells, whose first broken rule it asks; none on any other goal. */
export const crossingsTold = (scene: SidesScene): readonly Move[] =>
  scene.goal?.asks === "breaks" ? scene.goal.moves.map((cross) => ({ cross })) : [];

/** The lines of the scene's own log: those made or told, then those of the answer. */
function ownRows(
  scene: SidesScene,
  seen: Seen,
  picks: Picks,
  showing: Showing | undefined,
): readonly SideRow[] {
  const told = crossingsTold(scene);
  if (told.length > 0) {
    return walk(scene, sidesAt(scene, {}), told).map((stage, n, all) => ({
      n,
      stage,
      from: all[n - 1]?.boat ?? null,
      answer: false,
    }));
  }
  const stages = madeStages(scene, seen, picks);
  const made = rowsFrom(stages, 0, false);
  const path = showing?.answer?.path ?? [];
  const still = walk(
    scene,
    stages.at(-1) as Stage,
    path.map(({ move }) => move),
  );
  return [...made, ...rowsFrom(still, stages.length - 1, true).slice(1)];
}

/** The lines a laid log shows, each in its slot from the top. */
export function sideRows(
  scene: SidesScene,
  seen: Seen,
  log: LaidLog,
  over: {
    readonly picks?: Picks | undefined;
    readonly moment?: Moment | undefined;
    readonly showing?: Showing | undefined;
  },
): readonly SideRow[] {
  const back = over.moment?.way === log.way ? (over.moment?.back ?? 0) : 0;
  if (log.way !== null) {
    const rows = rowsFrom(wayStages(scene, log.way), 0, false);
    const laid = laidOf(scene, seen.state).includes(log.way);
    return laid ? rows.slice(0, rows.length - back) : rows.slice(0, 1);
  }
  const rows = ownRows(scene, seen, over.picks ?? [], over.showing);
  return inSight(rows.slice(0, rows.length - back), log.rows.length);
}

/** Where all stand as a state tells it: how many of each of those alike, and the boat's bank. */
function standing(scene: SidesScene, { sides, boat }: Stage): string {
  if (scene.mode === "things") return String(sides.filter(Boolean).length);
  const far = [...atStart(scene.boat).far];
  ridersOf(scene).forEach(({ sort }, i) => {
    if (sides[i]) far[sort] = (far[sort] as number) + 1;
  });
  return `${far.join(" ")} ${boat}`;
}

/**
 * The line of a river's log that all stood at before as they stand now, by its number, the last of
 * them, which the log keeps in sight longest: a crossing back to it gained nothing. Undefined of
 * things, whose rows come back as a rule, and where the line is new.
 */
export function stoodBefore(scene: SidesScene, seen: Seen): number | undefined {
  if (scene.mode === "things" || scene.ways !== null) return undefined;
  const all = madeStages(scene, seen, []).map((stage) => standing(scene, stage));
  const at = all.slice(0, -1).lastIndexOf(all.at(-1) as string);
  return at < 0 ? undefined : at;
}
