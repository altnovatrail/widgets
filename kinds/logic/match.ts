// The match of a scene of logic as a problem of the core of constraints, and the answer of its goal
// read off the scene with no search: a variable for each name, in the order of who, whose values
// are the things or the places of a row, by their index in what; a constraint for each pair the
// scene gives, each clue and each pair of names, which never have one thing, so that a step of the
// derivation names the clue it follows from and reads as a child's mark in the table — a cross
// where a name loses a thing, a tick where one is left. The problem is line's of names on places
// by clues, made by the same code. On two lists a name has a variable for each, and a clue of two
// things joins every name's two, so that a cross of one table gives a cross of the other.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  type Solution,
  type Step,
  solve,
  type Told,
  tell,
} from "../../cores/constraints.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { type Clue, GIVEN, ONE_EACH } from "../line/clues.js";
import { cluesProblem } from "../line/queue.js";
import { UNTOLD } from "../line/things.js";
import {
  isJoined,
  type Joined,
  joinedHeld,
  listsOf,
  type Question,
  type Scene,
  thingsOf,
} from "./scene.js";

/** The match of the scene as the core solves it. */
export interface Match {
  readonly problem: Problem;
  /** The clue each constraint stands for, by its index: an ID of the scene's clues, GIVEN, ONE_EACH or TABLES. */
  readonly clues: readonly string[];
}

/**
 * What the last step of a goal on what goes with a thing stands on where no clue joins the two: the
 * two tables together, in which no name can still have both. No clue's ID, which has no space.
 */
export const TABLES = "the tables";

/**
 * The answer of the goal: the item of the box that answers, a member or, for a name's place, the
 * card of its number, with the steps; or two matches.
 */
export type Answer =
  | { readonly told: string; readonly steps: readonly Step[] }
  | { readonly untold: readonly [Solution, Solution] };

type Groups = Pick<Scene, "who" | "what" | "second" | "given" | "clues">;

/** A name in one of the lists, by the list's index: a variable of the match, whose value is a thing of the list. */
export interface Variable {
  readonly name: string;
  readonly list: number;
}

/** The variables of the scene's match, in their order: every name in the first list, then in the second. */
export const variablesOf = (scene: Pick<Groups, "who" | "what" | "second">): readonly Variable[] =>
  listsOf(scene).flatMap((_, list) => scene.who.map((m) => ({ name: m.id, list })));

/** The list a thing is of, by its index among the things of both. */
export const listAt = (scene: Pick<Groups, "what">, index: number): number =>
  index < scene.what.length ? 0 : 1;

/** The list a clue on names speaks of: neighbours stand on the first, a row of places. */
export const listOfClue = (scene: Pick<Groups, "what">, clue: Clue): number =>
  "places" in clue ? listAt(scene, clue.places[0] ?? 0) : 0;

/** The things of each list by their indexes among the things of both, the values of its variables. */
export const valuesOf = (scene: Pick<Groups, "what" | "second">): readonly (readonly number[])[] =>
  listsOf(scene).map((things, list) => things.map((_, i) => list * scene.what.length + i));

/** The scene's match as a problem of the core of constraints. */
export function matchOf(scene: Groups): Match {
  const variables = variablesOf(scene);
  const values = valuesOf(scene);
  return matchBy(
    scene,
    variables,
    variables.map((v) => values[v.list] as readonly number[]),
  );
}

/**
 * The match with its variables in an order and of the values given. The clues on names, the pairs
 * given and one thing to each name are line's problem of names on places, a name in the second list
 * a name of its own there. On two lists a clue of two things is a constraint on each name's two
 * variables, in the clue's place in the statement's order; and the names of a list are held apart
 * all at once, not by pairs, so that a thing goes to the one name left for it with no try, as a
 * child ticks the last empty cell of a column.
 */
export function matchBy(
  scene: Groups,
  variables: readonly Variable[],
  domains: readonly (readonly number[])[],
): Match {
  // No ID holds a space, so a name in the second list is no other name.
  const called = (name: string, list: number) => (list === 0 ? name : `${name} ${list}`);
  const things = thingsOf(scene);
  const index = (thing: string) => things.findIndex((m) => m.id === thing);
  const named = scene.clues.flatMap((clue): Clue[] => {
    if (isJoined(clue)) return [];
    if (!("places" in clue)) return [clue];
    return [{ ...clue, name: called(clue.name, listOfClue(scene, clue)) }];
  });
  const line = cluesProblem(
    variables.map((v) => called(v.name, v.list)),
    domains,
    [...scene.given].map(([name, thing]) => [name, index(thing)] as const),
    named,
  );
  if (scene.second.length === 0) return line;
  const order = new Map(
    [GIVEN, ...scene.clues.map((clue) => clue.id), ONE_EACH].map((id, i) => [id, i]),
  );
  const constraints = line.problem.constraints
    .map((constraint, i) => ({ constraint, clue: line.clues[i] as string }))
    .filter(({ constraint }) => constraint.kind !== "distinct");
  for (const list of [0, 1]) {
    const of = variables.flatMap((v, i) => (v.list === list ? [i] : []));
    constraints.push({ constraint: { kind: "distinct", variables: of }, clue: ONE_EACH });
  }
  const variable = (name: string, list: number) =>
    variables.findIndex((v) => v.name === name && v.list === list);
  for (const clue of scene.clues.filter(isJoined)) {
    for (const { id } of scene.who) {
      const both = [variable(id, 0), variable(id, 1)];
      constraints.push({
        constraint: { kind: "together", variables: both, rows: rowsOf(scene, clue) },
        clue: clue.id,
      });
    }
  }
  constraints.sort((a, b) => (order.get(a.clue) as number) - (order.get(b.clue) as number));
  return {
    problem: { domains, constraints: constraints.map((c) => c.constraint) },
    clues: constraints.map((c) => c.clue),
  };
}

/** The things one name may have of the two lists, by their indexes, where a clue of two things holds. */
function rowsOf(scene: Groups, clue: Joined): readonly (readonly [number, number])[] {
  const [first, second] = valuesOf(scene) as [readonly number[], readonly number[]];
  return first.flatMap((a) =>
    second.flatMap((b) => (joinedHeld(clue, a, b) ? [[a, b] as const] : [])),
  );
}

/** The answer of a scene of a question, by the core: the member's ID or two matches, or undecided or none. */
type Asked =
  | { readonly outcome: "told"; readonly told: string; readonly steps: readonly Step[] }
  | { readonly outcome: "untold"; readonly solutions: readonly [Solution, Solution] }
  | { readonly outcome: "none" }
  | { readonly undecided: "limit" };

/**
 * What the core answers to a question: the name that holds a thing or a place; the thing or the
 * place a name holds, on two lists of the list the row of options is of; or what of the other list
 * goes with a thing.
 */
function ask(scene: Scene, question: Question): Asked {
  if ("with" in question) return askWith(scene, question.with);
  const { problem } = matchOf(scene);
  const things = thingsOf(scene);
  const names = scene.who.map((m) => m.id);
  const holder = "whose" in question ? question.whose : "at" in question ? question.at : undefined;
  if (holder !== undefined) {
    const index = things.findIndex((t) => t.id === holder);
    const told = tell(problem, { holder: index }, constraintsLimit);
    return read(told, (variable) => names[variable % names.length] as string);
  }
  const name =
    "what" in question ? question.what : (question as { "place-of": string })["place-of"];
  const list = scene.boxGroup === "second" ? 1 : 0;
  const variable = names.indexOf(name) + list * names.length;
  const told = tell(problem, { variable }, constraintsLimit);
  return read(told, (value) => (things[value] as { id: string }).id);
}

/** An answer of the core as the scene's, its value read as a member's ID. */
function read(told: Told, member: (value: number) => string): Asked {
  if ("undecided" in told) return { undecided: told.undecided };
  if (told.outcome !== "told") return told;
  return { outcome: "told", told: member(told.value), steps: told.steps };
}

/**
 * What of the other list goes with a thing. The core is asked it as one variable more, past the
 * names', whose value the name with the thing has too: the fruit in the green bowl may be told where
 * its owner is not. The derivation is the names' own, as the two tables take it, and ends with a
 * step of that variable, which the clues of the two things and the tables together leave one value;
 * where they leave it more, it is the derivation of the core with that variable, which tries them.
 */
function askWith(scene: Scene, thing: string): Asked {
  const things = thingsOf(scene);
  const asked = things.findIndex((t) => t.id === thing);
  const mine = listAt(scene, asked);
  const values = valuesOf(scene);
  const others = values[1 - mine] as readonly number[];
  const { problem, clues } = matchOf(scene);
  const names = scene.who.length;
  const goes = problem.domains.length;
  // What a clue of two things says of the thing asked, it says of the variable at once.
  const outright = scene.clues.filter(isJoined).flatMap((clue) => {
    if (clue.first !== asked && clue.second !== asked) return [];
    const values = [clue.first === asked ? clue.second : clue.first];
    const kind = clue.form === "with" ? "in" : "out";
    return [{ clue: clue.id, constraint: { kind, variable: goes, values } as Constraint }];
  });
  const rows = (values[mine] as readonly number[]).flatMap((has) =>
    others.flatMap((other) =>
      others.flatMap((q) => (has !== asked || other === q ? [[has, other, q]] : [])),
    ),
  );
  const links = scene.who.map(
    (_, i): Constraint => ({
      kind: "together",
      variables: [i + mine * names, i + (1 - mine) * names, goes],
      rows,
    }),
  );
  const whole = {
    domains: [...problem.domains, others],
    constraints: [...problem.constraints, ...outright.map((o) => o.constraint), ...links],
  };
  const told = tell(whole, { variable: goes }, constraintsLimit);
  if ("undecided" in told) return { undecided: told.undecided };
  if (told.outcome === "none") return told;
  if (told.outcome === "untold") {
    const [first, second] = told.solutions;
    return { outcome: "untold", solutions: [first.slice(0, goes), second.slice(0, goes)] };
  }
  const answer = (things[told.value] as { id: string }).id;
  const own = derive(problem, constraintsLimit);
  if ("undecided" in own) return { undecided: own.undecided };
  const last = lastStep(scene, asked, own.domains, goes);
  return {
    outcome: "told",
    told: answer,
    steps:
      last === undefined
        ? told.steps.map((step) => reasoned(step, clues, outright))
        : [...own.steps, last],
  };
}

/**
 * A step of the problem with the thing's variable, its reasons as the match's constraints: a clue's
 * own for what it says of the thing outright, and the tables' together, past the last, for the rest.
 */
function reasoned(
  step: Step,
  clues: readonly string[],
  outright: readonly { readonly clue: string }[],
): Step {
  if ("tried" in step) {
    return { ...step, tried: step.tried.map((inner) => reasoned(inner, clues, outright)) };
  }
  const by = step.by.map((index) => {
    if (index < clues.length) return index;
    const said = outright[index - clues.length];
    return said === undefined ? clues.length : clues.indexOf(said.clue);
  });
  return { ...step, by: [...new Set(by)].sort((a, b) => a - b) };
}

/**
 * The step that leaves a thing one thing of the other list, by the things each name has left in the
 * two tables: lost, what a clue keeps from it, and what no name that may have the one may have;
 * undefined where more than one stays. Its reasons are the constraints of those clues, by their
 * index, and the tables' together, past the last constraint of the match.
 */
function lastStep(
  scene: Groups,
  asked: number,
  domains: readonly (readonly number[])[],
  variable: number,
): Step | undefined {
  const mine = listAt(scene, asked);
  const names = scene.who.length;
  const match = matchOf(scene);
  const by = new Set<number>();
  const lost: number[] = [];
  const left: number[] = [];
  for (const other of valuesOf(scene)[1 - mine] as readonly number[]) {
    const [first, second] = mine === 0 ? [asked, other] : [other, asked];
    const clue = scene.clues.find((c) => isJoined(c) && !joinedHeld(c, first, second));
    const open = scene.who.some(
      (_, i) =>
        domains[i + mine * names]?.includes(asked) &&
        domains[i + (1 - mine) * names]?.includes(other),
    );
    if (clue === undefined && open) {
      left.push(other);
      continue;
    }
    lost.push(other);
    by.add(clue === undefined ? match.clues.length : match.clues.indexOf(clue.id));
  }
  if (left.length !== 1) return undefined;
  return { variable, lost, left, by: [...by].sort((a, b) => a - b) };
}

/**
 * The clue each constraint a step of the scene's answer names stands for, by its index: the match's,
 * then the tables together, which the constraints past them all are.
 */
export const clueAt = (match: Match, index: number): string => match.clues[index] ?? TABLES;

/**
 * Whose step it is: a name's, by its place in who, in one of the lists; or, past the names', the
 * step of the thing the goal asks what goes with, by its ID.
 */
export function subjectOf(
  scene: Pick<Scene, "who" | "what" | "second" | "question">,
  variable: number,
): { readonly name: number } | { readonly thing: string } {
  const { question } = scene;
  if (variable < listsOf(scene).length * scene.who.length) {
    return { name: variable % scene.who.length };
  }
  return { thing: (question as { with: string }).with };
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
  const told = ask(scene, question as Question);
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
  if (!scene.box.includes(told.told)) {
    errors.push({ path: "/box", message: "the row of options, holding the answer the clues give" });
    return undefined;
  }
  return { told: told.told, steps: told.steps };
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
export function stepJson(scene: Scene, match: Match, step: Step): Json {
  const things = thingsOf(scene);
  const thing = (value: number) => (things[value] as { id: string }).id;
  const subject = subjectOf(scene, step.variable);
  const json: Record<string, Json> = {
    ...("thing" in subject
      ? { thing: subject.thing }
      : { name: (scene.who[subject.name] as { id: string }).id }),
    lost: step.lost.map(thing),
    left: step.left.map(thing),
  };
  if ("by" in step) {
    json.by = [...new Set(step.by.map((index) => clueAt(match, index)))];
  } else {
    json.tried = step.tried.map((inner) => stepJson(scene, match, inner));
  }
  return json;
}

/**
 * A solution as the pairs it makes, by the name's ID to the thing's, on two lists to its thing of
 * each, the names sorted.
 */
export function pairsOf(scene: Groups, solution: Solution): { [name: string]: string | string[] } {
  const things = thingsOf(scene);
  const pairs: { [name: string]: string | string[] } = {};
  const sorted = scene.who
    .map((name, i) => {
      const has = listsOf(scene).map((_, list) => {
        const value = solution[i + list * scene.who.length] as number;
        return (things[value] as { id: string }).id;
      });
      return [name.id, has.length === 1 ? (has[0] as string) : has] as const;
    })
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [name, thing] of sorted) pairs[name] = thing;
  return pairs;
}
