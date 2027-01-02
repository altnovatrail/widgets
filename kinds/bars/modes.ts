// The kind bars whole: things in groups and rows, of kind.ts, or a mode with a root member of its
// own — strips of amounts, of stripsKind.ts, heads that bring points or take them away, of
// points.ts, two ratios of one story, of ratio.ts, percents of a number as it stands, of
// percent.ts, two plans of one sharing out, of plans.ts, a job done by the hour, of job.ts, pieces
// that double, of doubling.ts, a point moved, of tenfold.ts, the least there can be, of least.ts, or a
// store that is refilled, of store.ts —, with one name, one schema and one pair of limits. A mode is a
// line of the table: the member of the root that gives it, the names of the moves it plays and its
// rules.
import { isObject } from "../../cores/json.js";
import type { Json, Kind, Played } from "../../cores/kind.js";
import {
  type DoublingMove,
  type DoublingScene,
  type DoublingState,
  doublingAsk,
  doublingGraphState,
  doublingMeets,
  doublingMoves,
  doublingStart,
  playDoubling,
  readDoubling,
} from "./doubling.js";
import {
  type JobMove,
  type JobScene,
  type JobState,
  jobAsk,
  jobGraphState,
  jobMeets,
  jobMoves,
  jobStart,
  playJob,
  readJob,
} from "./job.js";
import type { Move, Scene, State } from "./kind.js";
import {
  type LeastMove,
  type LeastScene,
  type LeastState,
  leastAsk,
  leastMeets,
  leastMoves,
  leastStart,
  playLeast,
  readLeast,
} from "./least.js";
import {
  type PercentMove,
  type PercentScene,
  type PercentState,
  percentAsk,
  percentGraphState,
  percentMeets,
  percentMoves,
  percentStart,
  playPercent,
  readPercent,
} from "./percent.js";
import {
  type PlansMove,
  type PlansScene,
  type PlansState,
  plansAsk,
  plansGraphState,
  plansMeet,
  plansMoves,
  plansStart,
  playPlans,
  readPlans,
} from "./plans.js";
import {
  type PointsMove,
  type PointsScene,
  type PointsState,
  playPoints,
  pointsAsk,
  pointsMeet,
  pointsMoves,
  pointsStart,
  readPoints,
} from "./points.js";
import {
  playRatio,
  type RatioMove,
  type RatioScene,
  type RatioState,
  ratioAsk,
  ratioMeets,
  ratioMoves,
  ratioStart,
  readRatio,
} from "./ratio.js";
import {
  playStore,
  readStore,
  type StoreMove,
  type StoreScene,
  type StoreState,
  storeAsk,
  storeGraphState,
  storeMeets,
  storeMoves,
  storeStart,
} from "./store.js";
import {
  playStrips,
  readStrips,
  type StripsMove,
  type StripsScene,
  type StripsState,
  stripsAsk,
  stripsGraphState,
  stripsMeet,
  stripsMoves,
  stripsStart,
} from "./stripsKind.js";
import {
  playTenfold,
  readTenfold,
  type TenfoldMove,
  type TenfoldScene,
  type TenfoldState,
  tenfoldAsk,
  tenfoldGraphState,
  tenfoldMeets,
  tenfoldMoves,
  tenfoldStart,
} from "./tenfold.js";

/** A scene of any mode, with its state and its moves. */
export type AnyScene =
  | Scene
  | StripsScene
  | PointsScene
  | RatioScene
  | PercentScene
  | PlansScene
  | JobScene
  | DoublingScene
  | TenfoldScene
  | LeastScene
  | StoreScene;
export type AnyState =
  | State
  | StripsState
  | PointsState
  | RatioState
  | PercentState
  | PlansState
  | JobState
  | DoublingState
  | TenfoldState
  | LeastState
  | StoreState;
export type AnyMove =
  | Move
  | StripsMove
  | PointsMove
  | RatioMove
  | PercentMove
  | PlansMove
  | JobMove
  | DoublingMove
  | TenfoldMove
  | LeastMove
  | StoreMove;

/** The modes with a root member of their own, by it. */
export type ModeName =
  | "strips"
  | "points"
  | "ratio"
  | "percent"
  | "plans"
  | "job"
  | "doubling"
  | "tenfold"
  | "least"
  | "store";

/** The rules of a mode, as the kind has them. */
type Rules<S, T extends Json, M extends Json> = Pick<
  Kind<S, T, M>,
  "read" | "start" | "play" | "moves" | "graphState" | "meets"
> &
  Required<Pick<Kind<S, T, M>, "asks">>;

/** A mode: the member its read scene alone has, the moves it plays but choose, and its rules. */
interface Mode {
  readonly own: string;
  readonly plays: readonly string[];
  readonly rules: Rules<AnyScene, AnyState, AnyMove>;
}

// The table holds every mode's rules by one type: each is called on its own scene alone, which
// modeOf tells.
const mode = <S extends AnyScene, T extends AnyState, M extends AnyMove>(
  own: Exclude<keyof S, number | symbol>,
  plays: readonly string[],
  rules: Rules<S, T, M>,
): Mode => ({ own, plays, rules: rules as unknown as Mode["rules"] });

const modes: Readonly<Record<ModeName, Mode>> = {
  strips: mode<StripsScene, StripsState, StripsMove>(
    "strips",
    ["cut", "take", "write", "suppose"],
    {
      read: readStrips,
      start: stripsStart,
      play: playStrips,
      moves: stripsMoves,
      graphState: stripsGraphState,
      meets: stripsMeet,
      asks: stripsAsk,
    },
  ),
  points: mode<PointsScene, PointsState, PointsMove>("kinds", ["swap"], {
    read: readPoints,
    start: pointsStart,
    play: playPoints,
    moves: pointsMoves,
    meets: pointsMeet,
    asks: pointsAsk,
  }),
  ratio: mode<RatioScene, RatioState, RatioMove>("sides", ["split"], {
    read: readRatio,
    start: ratioStart,
    play: playRatio,
    moves: ratioMoves,
    meets: ratioMeets,
    asks: ratioAsk,
  }),
  percent: mode<PercentScene, PercentState, PercentMove>(
    "changes",
    ["divide", "shift", "suppose"],
    {
      read: readPercent,
      start: percentStart,
      play: playPercent,
      moves: percentMoves,
      graphState: percentGraphState,
      meets: percentMeets,
      asks: percentAsk,
    },
  ),
  plans: mode<PlansScene, PlansState, PlansMove>("shares", ["group", "suppose"], {
    read: readPlans,
    start: plansStart,
    play: playPlans,
    moves: plansMoves,
    graphState: plansGraphState,
    meets: plansMeet,
    asks: plansAsk,
  }),
  job: mode<JobScene, JobState, JobMove>("workers", ["slice", "hour", "suppose"], {
    read: readJob,
    start: jobStart,
    play: playJob,
    moves: jobMoves,
    graphState: jobGraphState,
    meets: jobMeets,
    asks: jobAsk,
  }),
  doubling: mode<DoublingScene, DoublingState, DoublingMove>(
    "doubles",
    ["help", "close", "suppose"],
    {
      read: readDoubling,
      start: doublingStart,
      play: playDoubling,
      moves: doublingMoves,
      graphState: doublingGraphState,
      meets: doublingMeets,
      asks: doublingAsk,
    },
  ),
  tenfold: mode<TenfoldScene, TenfoldState, TenfoldMove>("bites", ["mark", "write", "suppose"], {
    read: readTenfold,
    start: tenfoldStart,
    play: playTenfold,
    moves: tenfoldMoves,
    graphState: tenfoldGraphState,
    meets: tenfoldMeets,
    asks: tenfoldAsk,
  }),
  least: mode<LeastScene, LeastState, LeastMove>("lines", ["lengthen", "lay"], {
    read: readLeast,
    start: leastStart,
    play: playLeast,
    moves: leastMoves,
    meets: leastMeets,
    asks: leastAsk,
  }),
  store: mode<StoreScene, StoreState, StoreMove>("stories", ["growth", "takers", "suppose"], {
    read: readStore,
    start: storeStart,
    play: playStore,
    moves: storeMoves,
    graphState: storeGraphState,
    meets: storeMeets,
    asks: storeAsk,
  }),
};

const modeNames = Object.keys(modes) as readonly ModeName[];

/** The moves of things in groups and rows; take is theirs and the strips', told by what it names. */
const ofThings = ["add", "take", "grow", "move", "pair", "deal", "pack", "year"];
/** What take names on strips alone, and in groups alone. */
const takesOf = { strips: "bar", things: "from" } as const;

/** The mode of a scene, or null for things in groups and rows. */
export const modeOf = (scene: AnyScene): ModeName | null =>
  modeNames.find((name) => modes[name].own in scene) ?? null;

/** Whether a scene lays strips. */
export const isStrips = (scene: AnyScene): scene is StripsScene => modeOf(scene) === "strips";
/** Whether a scene lays heads that bring points or take them away. */
export const isPoints = (scene: AnyScene): scene is PointsScene => modeOf(scene) === "points";
/** Whether a scene lays a ratio before a change and after it. */
export const isRatio = (scene: AnyScene): scene is RatioScene => modeOf(scene) === "ratio";
/** Whether a scene lays changes by percents. */
export const isPercent = (scene: AnyScene): scene is PercentScene => modeOf(scene) === "percent";
/** Whether a scene lays two plans of one sharing out. */
export const isPlans = (scene: AnyScene): scene is PlansScene => modeOf(scene) === "plans";
/** Whether a scene lays a job done by the hour. */
export const isJob = (scene: AnyScene): scene is JobScene => modeOf(scene) === "job";
/** Whether a scene lays pieces that double. */
export const isDoubling = (scene: AnyScene): scene is DoublingScene => modeOf(scene) === "doubling";
/** Whether a scene lays a number and the number its point moved makes. */
export const isTenfold = (scene: AnyScene): scene is TenfoldScene => modeOf(scene) === "tenfold";
/** Whether a scene lays strips that are at least so long. */
export const isLeast = (scene: AnyScene): scene is LeastScene => modeOf(scene) === "least";
/** Whether a scene lays a store that is refilled. */
export const isStore = (scene: AnyScene): scene is StoreScene => modeOf(scene) === "store";
/** Whether a scene lays things in groups or rows. */
export const isThings = (scene: AnyScene): scene is Scene => modeOf(scene) === null;

/** Every move some mode plays, by its name. */
const everyMove = new Set([...ofThings, ...modeNames.flatMap((name) => modes[name].plays)]);

/** Whether a move is one of another mode's, an operation this scene does not play. */
function isForeign(own: ModeName | null, move: unknown): boolean {
  if (!isObject(move)) return false;
  const plays = own === null ? ofThings : modes[own].plays;
  if ([...everyMove].some((name) => Object.hasOwn(move, name) && !plays.includes(name))) {
    return true;
  }
  const { take } = move;
  const member = own === null ? takesOf.strips : takesOf.things;
  return isObject(take) && Object.hasOwn(take, member);
}

const foreign: Played<never> = { ok: false, reason: "op-not-in-scene" };

/** The kind of things and every mode as one kind, each call answered by the scene's mode. */
export function withModes(things: Kind<Scene, State, Move>): Kind<AnyScene, AnyState, AnyMove> {
  const { limit, workLimit } = things;
  const thingsRules = mode<Scene, State, Move>("groups", ofThings, {
    read: (input) => things.read(input),
    start: (scene) => things.start(scene),
    play: (scene, state, move, at) => things.play(scene, state, move, at),
    moves: (scene, state) => things.moves(scene, state),
    meets: (scene, state) => things.meets(scene, state),
    asks: (scene) => things.asks?.(scene) ?? { key: "fewest" },
  }).rules;
  const rulesOf = (name: ModeName | null) => (name === null ? thingsRules : modes[name].rules);
  const of = (scene: AnyScene) => rulesOf(modeOf(scene));
  return {
    limit,
    workLimit,
    read: (input) => {
      const given = isObject(input) ? modeNames.find((name) => input[name] !== undefined) : null;
      return rulesOf(given ?? null).read(input);
    },
    start: (scene) => of(scene).start(scene),
    play: (scene, state, move, at) =>
      isForeign(modeOf(scene), move) ? foreign : of(scene).play(scene, state, move, at),
    moves: (scene, state) => of(scene).moves(scene, state),
    graphState: (scene, state) => of(scene).graphState?.(scene, state) ?? state,
    hasGoal: (scene) => scene.goal !== null,
    meets: (scene, state) => of(scene).meets(scene, state),
    asks: (scene) => of(scene).asks(scene),
  };
}
