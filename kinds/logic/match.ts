// The match of a scene of logic as a problem of the core of constraints, and the answer of its goal
// read off the scene with no search: a variable for each name, in the order of who, whose values
// are the things or the places of a row, by their index in what; a constraint for each pair the
// scene gives, each clue and each pair of names, which never have one thing, so that a step of the
// derivation names the clue it follows from and reads as a child's mark in the table — a cross
// where a name loses a thing, a tick where one is left. The problem is line's of names on places
// by clues, made by the same code.
import {
  constraintsLimit,
  type Problem,
  type Solution,
  type Step,
  solve,
  tell,
} from "../../cores/constraints.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { cluesProblem } from "../line/queue.js";
import { UNTOLD } from "../line/things.js";
import type { Question, Scene } from "./scene.js";

/** The match of the scene as the core solves it. */
export interface Match {
  readonly problem: Problem;
  /** The clue each constraint stands for, by its index: an ID of the scene's clues, GIVEN or ONE_EACH. */
  readonly clues: readonly string[];
}

/**
 * The answer of the goal: the item of the box that answers, a member or, for a name's place, the
 * card of its number, with the steps; or two matches.
 */
export type Answer =
  | { readonly told: string; readonly steps: readonly Step[] }
  | { readonly untold: readonly [Solution, Solution] };

type Groups = Pick<Scene, "who" | "what" | "given" | "clues">;

/** The scene's match as a problem of the core of constraints. */
export function matchOf(scene: Groups): Match {
  const names = scene.who.map((m) => m.id);
  const index = (thing: string) => scene.what.findIndex((m) => m.id === thing);
  const values = scene.what.map((_, i) => i);
  return cluesProblem(
    names,
    names.map(() => values),
    [...scene.given].map(([name, thing]) => [name, index(thing)] as const),
    scene.clues,
  );
}

/**
 * What a question asks of the core: the name that holds a thing or a place, by the member's ID; or
 * the thing or the place a name holds, by the name's ID.
 */
function askedOf(question: Question): { holder?: string; name?: string } {
  if ("whose" in question) return { holder: question.whose };
  if ("at" in question) return { holder: question.at };
  if ("what" in question) return { name: question.what };
  return { name: question["place-of"] };
}

/**
 * The answer of the scene's goal by the core of constraints, or undefined with its error added:
 * clues no match fits, or that the core does not decide within its limit, and a box that lacks
 * the answer — the member, the card of the place's number, or "It cannot be told" where two
 * matches answer apart.
 */
export function answerOf(scene: Scene, errors: SceneError[]): Answer | undefined {
  const { question } = scene;
  if (question === null) return undefined;
  const match = matchOf(scene);
  const { holder, name } = askedOf(question as Question);
  const asked =
    holder !== undefined
      ? { holder: scene.what.findIndex((t) => t.id === holder) }
      : { variable: scene.who.findIndex((n) => n.id === name) };
  const told = tell(match.problem, asked, constraintsLimit);
  if ("undecided" in told) {
    errors.push({
      path: "/clues",
      message: "clues the core of constraints decides within its limit of work",
    });
    return undefined;
  }
  if (told.outcome === "none") {
    errors.push({ path: "/clues", message: "clues that some match fits" });
    return undefined;
  }
  if (told.outcome === "untold") {
    if (scene.box.includes(UNTOLD)) return { untold: told.solutions };
    errors.push({
      path: "/box",
      message: `the row of options, holding "${UNTOLD}", the answer where two matches that fit the clues answer apart`,
    });
    return undefined;
  }
  // A place's ID is its number, so the card of a name's place is the place's ID.
  const member =
    holder !== undefined
      ? (scene.who[told.value] as { id: string }).id
      : (scene.what[told.value] as { id: string }).id;
  if (!scene.box.includes(member)) {
    errors.push({ path: "/box", message: "the row of options, holding the answer the clues give" });
    return undefined;
  }
  return { told: member, steps: told.steps };
}

/**
 * Whether some match fits the clues of a scene with no goal that plays suppose, or false with its
 * error added: a fork whose clues no match fits, or that the core does not decide within its
 * limit, would break a clue whatever its options suppose.
 */
export function fits(scene: Groups, errors: SceneError[]): boolean {
  const solved = solve(matchOf(scene).problem, constraintsLimit);
  if ("undecided" in solved || solved.outcome === "none") {
    errors.push({
      path: "/clues",
      message: "clues that some match fits, within the core of constraints' limit of work",
    });
    return false;
  }
  return true;
}

/** A step of the derivation as the witness writes it: names, things, places and clues by their IDs. */
export function stepJson(scene: Groups, match: Match, step: Step): Json {
  const thing = (value: number) => (scene.what[value] as { id: string }).id;
  const json: Record<string, Json> = {
    name: (scene.who[step.variable] as { id: string }).id,
    lost: step.lost.map(thing),
    left: step.left.map(thing),
  };
  if ("by" in step) {
    json.by = [...new Set(step.by.map((index) => match.clues[index] as string))];
  } else {
    json.tried = step.tried.map((inner) => stepJson(scene, match, inner));
  }
  return json;
}

/** A solution as the pairs it makes, by the name's ID to the thing's, the names sorted. */
export function pairsOf(scene: Groups, solution: Solution): { [name: string]: string } {
  const pairs: { [name: string]: string } = {};
  const sorted = scene.who
    .map((name, i) => [name.id, (scene.what[solution[i] as number] as { id: string }).id] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [name, thing] of sorted) pairs[name] = thing;
  return pairs;
}
