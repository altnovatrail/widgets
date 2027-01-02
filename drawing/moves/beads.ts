// How many beads of each colour stood at each line of a log, worked out with no DOM: from where the
// learner's own changes began, or along a way told. A rest written is a move of the trail too, but
// no line of the log, for it changes no bead.
import { type Counts, gaps, type Two } from "../../kinds/moves/counters.js";
import { beadsOf } from "../../kinds/moves/countersKind.js";
import { changeBeads, countsAt, placeOf } from "../../kinds/moves/countersScene.js";
import { laidOf, type Move } from "../../kinds/moves/kind.js";
import type { CountersScene } from "../../kinds/moves/scene.js";
import type { LaidLog } from "./logLayout.js";
import type { Moment } from "./motion.js";
import { inSight, type Seen } from "./rows.js";
import type { Showing } from "./showings.js";

/** The beads after a change, or at first: how many of each colour, and the two colours that went. */
export interface Stand {
  readonly counts: Counts;
  readonly two: Two | null;
}

type Trailed = Pick<Seen, "state" | "trail">;

/** The place of the third colour, which two others are changed for. */
export const thirdOf = ([a, b]: Two): number => 3 - a - b;

const sorted = (a: number, b: number): Two => (a < b ? [a, b] : [b, a]);

/** The beads some moves leave, those before them first; a move that changes none is passed over. */
function changeAlong(
  { counters }: CountersScene,
  from: Counts,
  moves: readonly Move[],
): readonly Stand[] {
  const stands: Stand[] = [{ counts: from, two: null }];
  for (const move of moves) {
    if (!("change" in move)) continue;
    const { counts } = stands.at(-1) as Stand;
    const after = changeBeads(counters, counts, move.change);
    if (typeof after === "string") continue;
    const [a, b] = move.change.map((color) => placeOf(counters, color)) as [number, number];
    stands.push({ counts: after, two: sorted(a, b) });
  }
  return stands;
}

/** The learner's own changes of a view. */
export const changesMade = ({ trail }: Pick<Seen, "trail">): readonly Move[] =>
  (trail?.moves ?? []).map(({ move }) => move).filter((move) => "change" in move);

const madeStands = (scene: CountersScene, view: Trailed): readonly Stand[] =>
  changeAlong(scene, beadsOf(scene, view.trail?.from ?? view.state), changesMade(view));

const wayStands = (scene: CountersScene, way: string): readonly Stand[] =>
  changeAlong(
    scene,
    countsAt(scene.counters),
    (scene.ways?.find(({ id }) => id === way)?.moves ?? []).map((change) => ({ change })),
  );

/** The beads the picture stands at the end of: the last way laid, or the learner's own changes. */
export function standsNow(scene: CountersScene, view: Trailed): readonly Stand[] {
  if (scene.ways === null) return madeStands(scene, view);
  const way = laidOf(scene, view.state).at(-1);
  return way === undefined
    ? [{ counts: countsAt(scene.counters), two: null }]
    : wayStands(scene, way);
}

/** A line of a log of beads. */
export interface BeadRow extends Stand {
  readonly n: number;
  readonly answer: boolean;
}

const rowsFrom = (stands: readonly Stand[], first: number, answer: boolean): readonly BeadRow[] =>
  stands.map((stand, i) => ({ ...stand, n: first + i, answer }));

/** The lines a laid log shows, each in its slot from the top, the last ones where they are more. */
export function beadRows(
  scene: CountersScene,
  view: Trailed,
  log: Pick<LaidLog, "way" | "rows">,
  over: {
    readonly moment?: Moment | undefined;
    readonly showing?: Showing | undefined;
  } = {},
): readonly BeadRow[] {
  const back = over.moment?.way === log.way ? (over.moment?.back ?? 0) : 0;
  if (log.way !== null) {
    const rows = rowsFrom(wayStands(scene, log.way), 0, false);
    const laid = laidOf(scene, view.state).includes(log.way);
    return inSight(rows.slice(0, laid ? rows.length - back : 1), log.rows.length);
  }
  const stands = madeStands(scene, view);
  const path = (over.showing?.answer?.path ?? []).map(({ move }) => move);
  const still = changeAlong(scene, (stands.at(-1) as Stand).counts, path).slice(1);
  const rows = [...rowsFrom(stands, 0, false), ...rowsFrom(still, stands.length, true)];
  return inSight(rows.slice(0, rows.length - back), log.rows.length);
}

/**
 * The line that held the beads as they stand now before, by its number, the last of them, which the
 * log keeps in sight longest; undefined where the last line is new.
 */
export function stoodAt(scene: CountersScene, view: Trailed): number | undefined {
  if (scene.ways !== null) return undefined;
  const all = madeStands(scene, view).map(({ counts }) => counts.join());
  const at = all.slice(0, -1).lastIndexOf(all.at(-1) as string);
  return at < 0 ? undefined : at;
}

/** The two colours a gap stands between, by its place from 1. */
export const twoOf = (gap: number): Two => gaps[gap - 1] as Two;
