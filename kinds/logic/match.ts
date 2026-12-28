// The match of a scene of logic as a problem of the core of constraints, and the answer of its goal
// read off the scene with no search: a variable for each name, in the order of who, whose values
// are the things or the places of a row, by their index in what; a constraint for each pair the
// scene gives, each clue and each pair of names, which never have one thing, so that a step of the
// derivation names the clue it follows from and reads as a child's mark in the table — a cross
// where a name loses a thing, a tick where one is left. The problem is line's of names on places
// by clues, made by the same code. On several lists a name has a variable for each, and a clue of two
// things joins every name's two of its lists, so that a cross of one table gives a cross of another.
// A clue of a condition joins the two names it speaks of: where the first of them has it, a mark of
// the second follows, and where the second cannot have what it gives, a mark of the first.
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
  conditionHeld,
  isConditional,
  isJoined,
  type Joined,
  joinedHeld,
  type Lists,
  listAt,
  listOfBox,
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
 * tables together, in which no name can still have both. No clue's ID, which has no space.
 */
export const TABLES = "the tables";

/**
 * The answer of the goal: the item of the box that answers, a member or, for a name's place, the
 * card of its number, with the steps; or two matches.
 */
export type Answer =
  | { readonly told: string; readonly steps: readonly Step[] }
  | { readonly untold: readonly [Solution, Solution] };

type Groups = Lists & Pick<Scene, "who" | "given" | "clues">;

/** A name in one of the lists, by the list's index: a variable of the match, whose value is a thing of the list. */
export interface Variable {
  readonly name: string;
  readonly list: number;
}

/** The variables of the scene's match, in their order: every name in the first list, then in the next. */
export const variablesOf = (scene: Lists & Pick<Groups, "who">): readonly Variable[] =>
  listsOf(scene).flatMap((_, list) => scene.who.map((m) => ({ name: m.id, list })));

/** The list a clue on names speaks of: two names of a row stand on the first, its places. */
export const listOfClue = (scene: Lists, clue: Clue): number =>
  "places" in clue ? listAt(scene, clue.places[0] ?? 0) : 0;

/** The things of each list by their indexes among the things of all, the values of its variables. */
export const valuesOf = (scene: Lists): readonly (readonly number[])[] =>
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
 * given and one thing to each name are line's problem of names on places, a name in a list past the
 * first a name of its own there. On several lists a clue of two things is a constraint on each
 * name's variables of its two, and a condition's on the two variables it speaks of, each in the
 * clue's place in the statement's order; and on several lists the names of a
 * list are held apart all at once, not by pairs, so that a thing goes to the one name left for it
 * with no try, as a child ticks the last empty cell of a column.
 */
export function matchBy(
  scene: Groups,
  variables: readonly Variable[],
  domains: readonly (readonly number[])[],
): Match {
  // No ID holds a space, so a name in a list past the first is no other name.
  const called = (name: string, list: number) => (list === 0 ? name : `${name} ${list}`);
  const things = thingsOf(scene);
  const index = (thing: string) => things.findIndex((m) => m.id === thing);
  const named = scene.clues.flatMap((clue): Clue[] => {
    if (isJoined(clue) || isConditional(clue)) return [];
    if (!("places" in clue)) return [clue];
    return [{ ...clue, name: called(clue.name, listOfClue(scene, clue)) }];
  });
  const line = cluesProblem(
    variables.map((v) => called(v.name, v.list)),
    domains,
    [...scene.given].map(([name, thing]) => [name, index(thing)] as const),
    named,
  );
  const several = scene.second.length > 0;
  const conditions = scene.clues.filter(isConditional);
  if (!several && conditions.length === 0) return line;
  const order = new Map(
    [GIVEN, ...scene.clues.map((clue) => clue.id), ONE_EACH].map((id, i) => [id, i]),
  );
  const constraints = line.problem.constraints
    .map((constraint, i) => ({ constraint, clue: line.clues[i] as string }))
    .filter(({ constraint }) => !several || constraint.kind !== "distinct");
  for (const list of several ? listsOf(scene).keys() : []) {
    const of = variables.flatMap((v, i) => (v.list === list ? [i] : []));
    constraints.push({ constraint: { kind: "distinct", variables: of }, clue: ONE_EACH });
  }
  const variable = (name: string, list: number) =>
    variables.findIndex((v) => v.name === name && v.list === list);
  for (const clue of scene.clues.filter(isJoined)) {
    const [one, other] = [listAt(scene, clue.first), listAt(scene, clue.second)];
    for (const { id } of scene.who) {
      const both = [variable(id, one), variable(id, other)];
      constraints.push({
        constraint: { kind: "together", variables: both, rows: rowsOf(scene, clue) },
        clue: clue.id,
      });
    }
  }
  const values = valuesOf(scene);
  for (const clue of conditions) {
    const [whens, thens] = [clue.when, clue.gives].map((said) => {
      const list = listOfClue(scene, said);
      return { at: variable(said.name, list), values: values[list] as readonly number[] };
    }) as [End, End];
    const rows = whens.values.flatMap((when) =>
      thens.values.flatMap((then) => (conditionHeld(clue, when, then) ? [[when, then]] : [])),
    );
    constraints.push({
      constraint: { kind: "together", variables: [whens.at, thens.at], rows },
      clue: clue.id,
    });
  }
  constraints.sort((a, b) => (order.get(a.clue) as number) - (order.get(b.clue) as number));
  return {
    problem: { domains, constraints: constraints.map((c) => c.constraint) },
    clues: constraints.map((c) => c.clue),
  };
}

/** A variable a condition speaks of, by its index, with every thing or place its name may have. */
interface End {
  readonly at: number;
  readonly values: readonly number[];
}

/** The things one name may have of the clue's two lists, by their indexes, where the clue holds. */
function rowsOf(scene: Groups, clue: Joined): readonly (readonly [number, number])[] {
  const values = valuesOf(scene);
  const first = values[listAt(scene, clue.first)] as readonly number[];
  const second = values[listAt(scene, clue.second)] as readonly number[];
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
 * place a name holds, on several lists of the list the row of options is of; or what of another list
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
  const list = listOfBox(scene);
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
 * What a clue says of two things of two lists, one of each, the lesser first: at once, or two clues
 * by a thing of the third list, where the owl goes with the red cap and the red cap is third.
 */
interface Fact {
  readonly form: "with" | "not-with";
  readonly first: number;
  readonly second: number;
  /** The clues it stands on, by their IDs. */
  readonly by: readonly string[];
}

/** What a clue of things says of two of them: itself, or that its thing goes with none but the several. */
function pairsSaid(scene: Groups, clue: Joined) {
  if (clue.form !== "with-one-of") return [clue];
  const { id, thing, among } = clue;
  const list = valuesOf(scene)[listAt(scene, among[0] as number)] as readonly number[];
  return list
    .filter((value) => !among.includes(value))
    .map((value) => ({
      id,
      form: "not-with" as const,
      first: Math.min(thing, value),
      second: Math.max(thing, value),
    }));
}

/**
 * What the clues of two things say of the things of two lists: those of the two themselves, in the
 * statement's order, then those of either with the third list, taken together: two things that go
 * with one thing go together; two of which one goes with a thing and the other never does, or that
 * go with two things of the third list, never do.
 */
function factsOf(scene: Groups, one: number, other: number): readonly Fact[] {
  const joined = scene.clues
    .filter(isJoined)
    .flatMap((clue) => pairsSaid(scene, clue))
    .map((clue) => ({ clue, lists: [listAt(scene, clue.first), listAt(scene, clue.second)] }));
  const direct = joined
    .filter(({ lists }) => lists.includes(one) && lists.includes(other))
    .map(({ clue }): Fact => ({ ...clue, by: [clue.id] }));
  /** The clues of a list with the third, each with its thing there and its thing of the list. */
  const toThird = (list: number) =>
    joined
      .filter(({ lists }) => lists.includes(list) && !lists.includes(one + other - list))
      .map(({ clue, lists }) => ({
        ...clue,
        ends: lists[0] === list ? [clue.first, clue.second] : [clue.second, clue.first],
      }));
  const through = toThird(one).flatMap((a) =>
    toThird(other).flatMap((b): Fact[] => {
      const [with1, with2] = [a.form === "with", b.form === "with"];
      const same = a.ends[1] === b.ends[1];
      if (!(same ? with1 || with2 : with1 && with2)) return [];
      const [first, second] = [a.ends[0] as number, b.ends[0] as number].sort((x, y) => x - y);
      return [
        {
          form: same && with1 && with2 ? "with" : "not-with",
          first: first as number,
          second: second as number,
          by: [a.id, b.id],
        },
      ];
    }),
  );
  return [...direct, ...through];
}

/**
 * The list a goal on what goes with a thing asks: of two lists the other than the thing's, of three
 * the one the row of options holds.
 */
const listAsked = (scene: Lists & Pick<Scene, "boxGroup">, mine: number): number =>
  scene.third.length === 0 ? 1 - mine : listOfBox(scene);

/**
 * What of another list goes with a thing. The core is asked it as one variable more, past the
 * names', whose value the name with the thing has too: the fruit in the green bowl may be told where
 * its owner is not. The derivation is the names' own, as the tables take it, and ends with a
 * step of that variable, which the clues of two things and the tables together leave one value;
 * where they leave it more, it is the derivation of the core with that variable, which tries them.
 */
function askWith(scene: Scene, thing: string): Asked {
  const things = thingsOf(scene);
  const asked = things.findIndex((t) => t.id === thing);
  const mine = listAt(scene, asked);
  const values = valuesOf(scene);
  const other = listAsked(scene, mine);
  const others = values[other] as readonly number[];
  const { problem, clues } = matchOf(scene);
  const names = scene.who.length;
  const goes = problem.domains.length;
  // What the clues of two things say of the thing asked, they say of the variable at once.
  const outright = factsOf(scene, mine, other).flatMap((fact) => {
    if (fact.first !== asked && fact.second !== asked) return [];
    const values = [fact.first === asked ? fact.second : fact.first];
    const kind = fact.form === "with" ? "in" : "out";
    return [{ by: fact.by, constraint: { kind, variable: goes, values } as Constraint }];
  });
  const rows = (values[mine] as readonly number[]).flatMap((has) =>
    others.flatMap((its) =>
      others.flatMap((q) => (has !== asked || its === q ? [[has, its, q]] : [])),
    ),
  );
  const links = scene.who.map(
    (_, i): Constraint => ({
      kind: "together",
      variables: [i + mine * names, i + other * names, goes],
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
  const last = lastStep(scene, asked, other, own.domains, goes);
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
  outright: readonly Pick<Fact, "by">[],
): Step {
  if ("tried" in step) {
    return { ...step, tried: step.tried.map((inner) => reasoned(inner, clues, outright)) };
  }
  const by = step.by.flatMap((index) => {
    if (index < clues.length) return index;
    const said = outright[index - clues.length];
    return said === undefined ? clues.length : said.by.map((id) => clues.indexOf(id));
  });
  return { ...step, by: [...new Set(by)].sort((a, b) => a - b) };
}

/**
 * The step that leaves a thing one thing of the list asked, by the things each name has left in the
 * two tables: lost, what a clue, or two by a thing of the third list, keeps from it, and what no
 * name that may have the one may have; undefined where more than one stays. Its reasons are the
 * constraints of those clues, by their index, and the tables' together, past the last constraint of
 * the match.
 */
function lastStep(
  scene: Groups,
  asked: number,
  list: number,
  domains: readonly (readonly number[])[],
  variable: number,
): Step | undefined {
  const mine = listAt(scene, asked);
  const names = scene.who.length;
  const match = matchOf(scene);
  const facts = factsOf(scene, mine, list);
  const by = new Set<number>();
  const lost: number[] = [];
  const left: number[] = [];
  for (const other of valuesOf(scene)[list] as readonly number[]) {
    const [first, second] = mine < list ? [asked, other] : [other, asked];
    const fact = facts.find((f) => !joinedHeld(f, first, second));
    const open = scene.who.some(
      (_, i) =>
        domains[i + mine * names]?.includes(asked) && domains[i + list * names]?.includes(other),
    );
    if (fact === undefined && open) {
      left.push(other);
      continue;
    }
    lost.push(other);
    if (fact === undefined) by.add(match.clues.length);
    else for (const id of fact.by) by.add(match.clues.indexOf(id));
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
  scene: Lists & Pick<Scene, "who" | "question">,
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
 * A solution as the pairs it makes, by the name's ID to the thing's, on several lists to its thing of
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
