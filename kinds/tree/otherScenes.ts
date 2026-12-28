// A scene of the kind tree in the two modes that lay no tree and no coins: places, each with its
// choices, one branch drawn for all like it; and a table of matches, each team against each. The
// things, the options and the moves are read as a scene of ways reads its own; what is of a mode
// alone is read by kinds/tree/choices.ts and kinds/tree/matches.ts. The reading finds no answer but
// the counts a table follows from: what a goal asks is the kind's.
import { object } from "../../cores/json.js";
import type { Read, SceneError } from "../../cores/kind.js";
import { type Choices, mayFrame, readChoices, readChoicesGoal } from "./choices.js";
import { type Matches, readMatches, readMatchesGoal } from "./matches.js";
import {
  type Goal,
  type MoveName,
  readLabel,
  readMoves,
  readOptions,
  readThings,
  type Scene,
  treeless,
} from "./scene.js";

/** The moves of each of the modes. */
export const placesMoves = ["open", "same", "suppose", "choose"] as const;
export const matchesMoves = ["turn", "lay", "choose"] as const;

/** What a scene of either mode gives beside its mode's own member. */
interface Rest {
  readonly options: Scene["options"] | undefined;
  readonly moves: Set<MoveName> | undefined;
}

function readRest(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  own: readonly MoveName[],
): Rest {
  // An option of these modes shows no things: their answers are numbers.
  const options = root.options === undefined ? null : readOptions(root.options, errors, new Map());
  const moves = readMoves(root.moves, errors);
  for (const name of moves ?? []) {
    if (!own.includes(name)) {
      errors.push({ path: "/moves", message: `${name} is no move of this mode` });
    }
  }
  if (moves?.has("choose") === true && root.options === undefined) {
    errors.push({ path: "/moves", message: "choose only where the scene lays options" });
  }
  return { options, moves };
}

/** A goal of the mode alone, by the member the mode's own scene has. */
function readOwnGoal(
  root: { readonly [member: string]: unknown },
  errors: SceneError[],
  mode: "choices" | "matches",
  read: (value: unknown, path: string) => Goal | undefined,
): Goal | null | undefined {
  if (root.goal === undefined) return null;
  const members = object(root.goal, "/goal", errors, [mode]);
  return members === undefined ? undefined : read(members[mode], `/goal/${mode}`);
}

/**
 * What a scene of places may not play or ask: same where the ends of one set cannot be framed, in one
 * order alone or in more than a panel holds; the orders of a set where it stands in one alone; open
 * asked where the scene plays none; and the frame asked where it plays no same.
 */
function placesErrors(
  choices: Choices | undefined,
  moves: ReadonlySet<MoveName> | undefined,
  goal: Goal | null | undefined,
): SceneError[] {
  if (choices === undefined || moves === undefined) return [];
  const errors: SceneError[] = [];
  const shared = "where every place has the same choices, each used up once taken";
  if (moves.has("same") && !mayFrame(choices)) {
    errors.push({ path: "/moves", message: `same only ${shared}, three places at most` });
  }
  if (goal?.choices === "orders" && choices.orders === 1) {
    errors.push({ path: "/goal/choices/ask", message: `orders only ${shared}` });
  }
  for (const name of ["open", "same"] as const) {
    if (goal?.choices === name && !moves.has(name)) {
      errors.push({ path: "/goal/choices/ask", message: `${name} only where the scene plays it` });
    }
  }
  return errors;
}

/** A scene of places as its schema has it, or every error it names. */
export function readPlacesScene(input: { readonly [member: string]: unknown }): Read<Scene> {
  const errors: SceneError[] = [];
  const known = ["things", "options", "moves", "goal"];
  const root = object(input, "", errors, ["choices"], known) ?? input;
  const things = root.things === undefined ? new Map() : readThings(root.things, errors);
  const choices = readChoices(root.choices, errors, things, readLabel);
  const { options, moves } = readRest(root, errors, placesMoves);
  const goal = readOwnGoal(root, errors, "choices", (value, path) =>
    readChoicesGoal(value, path, errors, choices),
  );
  errors.push(...placesErrors(choices, moves, goal));
  if (
    things === undefined ||
    choices === undefined ||
    options === undefined ||
    moves === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { ...treeless(moves), things, options, choices, goal } };
}

/** What a scene of matches may not ask: a table to fill where no move fills it. */
function matchesErrors(
  matches: Matches | undefined,
  moves: ReadonlySet<MoveName> | undefined,
  goal: Goal | null | undefined,
): SceneError[] {
  if (matches === undefined || goal?.matches !== "fill" || moves?.has("turn") !== false) return [];
  return [{ path: "/goal/matches/ask", message: "fill only where the scene plays turn" }];
}

/** A scene of a table of matches as its schema has it, or every error it names. */
export function readMatchesScene(input: { readonly [member: string]: unknown }): Read<Scene> {
  const errors: SceneError[] = [];
  const root =
    object(input, "", errors, ["things", "matches"], ["options", "moves", "goal"]) ?? input;
  const things = readThings(root.things, errors);
  const matches = readMatches(root.matches, errors, things);
  const { options, moves } = readRest(root, errors, matchesMoves);
  const goal = readOwnGoal(root, errors, "matches", (value, path) =>
    readMatchesGoal(value, path, errors, matches),
  );
  errors.push(...matchesErrors(matches, moves, goal));
  if (
    things === undefined ||
    matches === undefined ||
    options === undefined ||
    moves === undefined ||
    goal === undefined ||
    errors.length > 0
  ) {
    return { ok: false, errors };
  }
  return { ok: true, scene: { ...treeless(moves), things, options, matches, goal } };
}
