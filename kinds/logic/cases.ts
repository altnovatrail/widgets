// The tellers of a scene of logic as a problem of the core of constraints, the cases of its table
// and the answer of its goal: a variable for the place of the prize, where one is hidden, and one
// for each teller, 1 where its sentence is true and 0 where it is false; for each teller the
// constraint that its sentence is true exactly where what it says holds; and the rule's count of
// true sentences. A case supposed lays what these give of each sentence, as a child ticks and
// crosses a row of the table, and names the first that breaks.
import {
  type Constraint,
  constraintsLimit,
  derive,
  type Problem,
  type Solution,
  solve,
} from "../../cores/constraints.js";
import { isObject } from "../../cores/json.js";
import type { Json, SceneError } from "../../cores/kind.js";
import { UNTOLD } from "../line/things.js";
import { NONE, type Scene } from "./scene.js";
import { type Case, casesOf, type Says, type Truth, type TruthQuestion } from "./truth.js";

/** What a case breaks: the rule, or a teller whose sentence cannot be as the case makes it. */
export type Break = { readonly rule: true } | { readonly teller: string };

/** A case tried: what it gives of each sentence, and the first thing it breaks. */
export interface Tried {
  readonly case: Case;
  /** Each teller's sentence in the row's order: true, false, or null where the case leaves it open. */
  readonly truths: readonly (boolean | null)[];
  readonly breaks: Break | null;
}

/** The answer of a goal of tellers: the item of the box, or two worlds that answer apart. */
export type TruthAnswer =
  | { readonly told: string }
  | { readonly untold: readonly [Solution, Solution] };

/** A world the sentences are read in: the teller with the prize, and which sentences are true. */
interface World {
  readonly prize: number;
  readonly truths: readonly boolean[];
}

/** Whether what the teller at the index says holds in the world. */
function saysHolds(says: Says, own: number, world: World, index: (id: string) => number): boolean {
  if ("prize" in says) {
    switch (says.prize) {
      case "here":
        return world.prize === own;
      case "not-here":
        return world.prize !== own;
      case "left":
        return world.prize < own;
      case "right":
        return world.prize > own;
      case "next":
        return Math.abs(world.prize - own) === 1;
      default:
        return (world.prize === index(says.at)) === (says.prize === "in");
    }
  }
  if ("is" in says) return world.truths[index(says.of)] === (says.is === "knight");
  const knights = world.truths.filter((truth) => truth).length;
  if ("knights" in says) return knights === says.knights;
  if ("liars" in says) return world.truths.length - knights === says.liars;
  const beside = world.truths.filter((_, i) => Math.abs(i - own) === 1);
  const some = { liar: beside.includes(false), knight: beside.includes(true) };
  switch (says.neighbours) {
    case "liars":
      return !some.knight;
    case "knights":
      return !some.liar;
    case "a-liar":
      return some.liar;
    case "a-knight":
      return some.knight;
    case "mixed":
      return some.liar && some.knight;
  }
}

/** The scene's sentences and its rule as the core takes them, the rule last, where it is a count. */
interface Model {
  readonly domains: readonly (readonly number[])[];
  /** Each teller's constraint, in the row's order. */
  readonly sayings: readonly Constraint[];
  readonly rule: Constraint | null;
  /** The variable of the first teller. */
  readonly first: number;
}

/** Every way to take a value from each domain, in the order of the core's search. */
const ways = (domains: readonly (readonly number[])[]): number[][] =>
  domains.reduce<number[][]>(
    (rows, domain) => rows.flatMap((row) => domain.map((value) => [...row, value])),
    [[]],
  );

function modelOf(truth: Truth): Model {
  const { tellers } = truth;
  const first = truth.prize === null ? 0 : 1;
  const places = tellers.map((_, i) => i);
  const domains = [...(first === 1 ? [places] : []), ...tellers.map(() => [0, 1])];
  const index = (id: string) => tellers.findIndex((t) => t.id === id);
  const sayings = tellers.map(({ says }, own): Constraint => {
    // The tellers whose truth the sentence is read by, its own among them.
    const heard = places.filter(
      (i) =>
        i === own ||
        ("of" in says && i === index(says.of)) ||
        ("neighbours" in says && Math.abs(i - own) === 1) ||
        "liars" in says ||
        "knights" in says,
    );
    const variables = [...("prize" in says ? [0] : []), ...heard.map((i) => first + i)];
    const rows = ways(variables.map((at) => domains[at] as readonly number[])).filter((row) => {
      const value = (variable: number) => row[variables.indexOf(variable)];
      const world = {
        prize: "prize" in says ? (value(0) as number) : -1,
        truths: places.map((i) => value(first + i) === 1),
      };
      return saysHolds(says, own, world, index) === world.truths[own];
    });
    return { kind: "together", variables, rows };
  });
  const count = { "all-false": 0, "one-true": 1, "one-false": tellers.length - 1 };
  const { is } = truth.rule;
  const rule: Constraint | null =
    is === "knights-liars"
      ? null
      : { kind: "sum", variables: places.map((i) => first + i), total: count[is] };
  return { domains, sayings, rule, first };
}

/** The scene's tellers as a problem of the core of constraints. */
export function problemOf(truth: Truth): Problem {
  const { domains, sayings, rule } = modelOf(truth);
  return { domains, constraints: [...sayings, ...(rule === null ? [] : [rule])] };
}

/**
 * What a case gives. The prize is put in its teller, or a teller's sentence made true or false —
 * the others' the other way where the rule counts one —, and the sentences are added in the order
 * of the row, then the rule: each that leaves no world breaks and is left out of what the rest is
 * read by, so that a broken row still has its ticks and crosses. The first that breaks is named.
 */
export function tryCase(truth: Truth, tried: Case): Tried {
  const { domains, sayings, rule, first } = modelOf(truth);
  const at = truth.tellers.findIndex((t) => t.id === tried.teller);
  const sure = Number(tried.is === "true");
  const fixed = domains.map((domain, variable) => {
    if (tried.is === "in") return variable === 0 ? [at] : domain;
    if (variable === first + at) return [sure];
    return rule === null ? domain : [1 - sure];
  });
  const held: Constraint[] = [];
  let left: readonly (readonly number[])[] = fixed;
  let breaks: Break | null = null;
  const add = (constraint: Constraint, broken: Break): void => {
    const derived = derive(
      { domains: fixed, constraints: [...held, constraint] },
      constraintsLimit,
    );
    // At most five variables of four values: the derivation is far within any limit.
    if ("undecided" in derived || derived.end === "contradiction") {
      breaks ??= broken;
      return;
    }
    held.push(constraint);
    left = derived.domains;
  };
  sayings.forEach((saying, i) => {
    add(saying, { teller: (truth.tellers[i] as { id: string }).id });
  });
  if (rule !== null) add(rule, { rule: true });
  const truths = truth.tellers.map((_, i) => {
    const values = left[first + i] as readonly number[];
    return values.length === 1 ? values[0] === 1 : null;
  });
  return { case: tried, truths, breaks };
}

/** Every case of the table tried, in its order. */
export const casesTried = (truth: Truth): readonly Tried[] =>
  casesOf(truth).map((tried) => tryCase(truth, tried));

/** The worlds in which every sentence is true or false as it says, and the rule holds. */
export function worldsOf(truth: Truth): readonly Solution[] {
  const solved = solve(problemOf(truth), constraintsLimit, true);
  // At most 64 worlds are tried, far within any limit.
  return "undecided" in solved ? [] : solved.solutions;
}

/** The sentences true in a world, by the tellers' order. */
export function truthsIn(truth: Truth, world: Solution): readonly boolean[] {
  return world.slice(truth.prize === null ? 0 : 1).map((value) => value === 1);
}

/** What the question answers in a world: the tellers it names, or a count as the box's card. */
function answeredIn(truth: Truth, question: TruthQuestion, world: Solution): string {
  if ("where" in question) return (truth.tellers[world[0] as number] as { id: string }).id;
  const [asked, ids] = [
    "which" in question ? question.which : question["how-many"],
    truth.tellers.map((t) => t.id),
  ];
  const of = truthsIn(truth, world).flatMap((is, i) =>
    is === (asked === "knights") ? [ids[i] as string] : [],
  );
  if ("how-many" in question) return String(of.length);
  if (of.length < 2) return of[0] ?? NONE;
  return truth.sets.find((set) => set.of.join() === of.join())?.id ?? of.join();
}

/**
 * The answer of the scene's goal, null where it asks none, or undefined with its error added:
 * sentences no world fits, and a box that lacks the answer — a teller, a set of them, "none" where
 * no teller is of the sort asked, the card of a count, or "It cannot be told" where two worlds
 * answer apart.
 */
export function truthAnswer(
  truth: Truth,
  question: TruthQuestion | null,
  box: readonly string[],
  errors: SceneError[],
): TruthAnswer | null | undefined {
  const worlds = worldsOf(truth);
  const [world] = worlds;
  if (world === undefined) {
    errors.push({ path: "/truth/tellers", message: "sentences that some case and the rule fit" });
    return undefined;
  }
  if (question === null) return null;
  const told = answeredIn(truth, question, world);
  const other = worlds.find((w) => answeredIn(truth, question, w) !== told);
  if (other !== undefined) {
    if (box.includes(UNTOLD)) return { untold: [world, other] };
    errors.push({
      path: "/box",
      message: `the row of options, holding "${UNTOLD}", the answer where two worlds that fit the sentences answer apart`,
    });
    return undefined;
  }
  if (box.includes(told)) return { told };
  errors.push({
    path: "/box",
    message: "the row of options, holding the answer the sentences give",
  });
  return undefined;
}

/** The cases as the witness of a key writes them: each sentence true or false, and what breaks. */
export const casesJson = (truth: Truth): Json =>
  casesTried(truth).map(({ case: tried, truths, breaks }) => ({
    case: tried.id,
    truths: Object.fromEntries(truth.tellers.map((t, i) => [t.id, truths[i] as boolean | null])),
    breaks: breaks === null ? null : "rule" in breaks ? "rule" : `says:${breaks.teller}`,
  }));

/** A world as the witness writes it: the teller with the prize, and the tellers who are liars. */
export function worldJson(truth: Truth, world: Solution): Json {
  const ids = truth.tellers.map((t) => t.id);
  const truths = truthsIn(truth, world);
  return {
    ...(truth.prize === null ? {} : { prize: ids[world[0] as number] as string }),
    liars: ids.filter((_, i) => !truths[i]),
  };
}

/** The case a move or a state names, or why it names none. */
export function caseSupposed(truth: Truth, value: unknown): Case | "no-case" {
  if (!isObject(value) || Object.keys(value).length !== 1) return "no-case";
  return casesOf(truth).find((c) => c.id === value.case) ?? "no-case";
}

/**
 * The case supposed in a state, or null: a case the scene lacks, or one on a scene that supposes
 * none, which a state reported from outside the kind may hold, counts as none.
 */
export function caseIn(scene: Pick<Scene, "truth" | "suppose">, state: unknown): Case | null {
  if (scene.truth === null || !scene.suppose || !isObject(state)) return null;
  const supposed = caseSupposed(scene.truth, state.supposed);
  return typeof supposed === "string" ? null : supposed;
}
