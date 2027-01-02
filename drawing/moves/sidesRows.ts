// The lines of a river's log and of a row's, worked out with no DOM: where all stood at first, then
// after each move of the learner's, of the crossings the goal tells, or of a way once it is laid;
// and under them the moves of the answer. A boat that comes back with nobody aboard, as a way may
// tell for the mistake it is, has a line of its own with no number, so that the numbers count only
// what was thought of as crossings.
import { atStart, inMinutes } from "../../kinds/moves/boat.js";
import { laidOf, type Move, standingOf } from "../../kinds/moves/kind.js";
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
  /**
   * The minutes the crossing took and those of all so far, where the riders are told by theirs; null
   * where they are not.
   */
  readonly minutes: { readonly took: number; readonly sum: number } | null;
}

/** The minutes a crossing takes by those aboard; null where the riders are not told by theirs. */
function takes(scene: SidesScene, took: Stage["took"]): number | null {
  if (scene.mode === "things" || !inMinutes(scene.boat)) return null;
  const riders = ridersOf(scene);
  const each = took.map((i) => scene.boat.riders[riders[i]?.sort as number]?.minutes ?? 0);
  return Math.max(0, ...each);
}

/** The lines of stages one after another, the first numbered as told, after so many minutes. */
function rowsFrom(
  scene: SidesScene,
  stages: readonly Stage[],
  { first = 0, gone = 0, answer = false } = {},
): readonly SideRow[] {
  let n = first;
  let sum = gone;
  return stages.map((stage, i) => {
    const alone = i > 0 && stage.boat !== null && stage.took.length === 0;
    if (i > 0 && !alone) n += 1;
    const took = takes(scene, i === 0 ? [] : stage.took);
    sum += took ?? 0;
    const minutes = took === null ? null : { took, sum };
    return { n: alone ? null : n, stage, from: stages[i - 1]?.boat ?? null, answer, minutes };
  });
}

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
    return rowsFrom(scene, walk(scene, sidesAt(scene, {}), told)).map((row, n) => ({ ...row, n }));
  }
  const stages = madeStages(scene, seen, picks);
  const from = scene.mode === "boat" ? standingOf(scene, seen.trail?.from ?? seen.state) : null;
  const made = rowsFrom(scene, stages, { gone: from?.minutes ?? 0 });
  const path = showing?.answer?.path ?? [];
  const still = walk(
    scene,
    stages.at(-1) as Stage,
    path.map(({ move }) => move),
  );
  const last = { first: stages.length - 1, gone: made.at(-1)?.minutes?.sum ?? 0, answer: true };
  return [...made, ...rowsFrom(scene, still, last).slice(1)];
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
    const rows = rowsFrom(scene, wayStages(scene, log.way));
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
 * things, whose rows come back as a rule, of riders told by their minutes, whose lines say the time
 * gone by and never come again, and where the line is new.
 */
export function stoodBefore(scene: SidesScene, seen: Seen): number | undefined {
  if (scene.mode === "things" || scene.ways !== null || inMinutes(scene.boat)) return undefined;
  const all = madeStages(scene, seen, []).map((stage) => standing(scene, stage));
  const at = all.slice(0, -1).lastIndexOf(all.at(-1) as string);
  return at < 0 ? undefined : at;
}
