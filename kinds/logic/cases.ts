// The tellers of a scene of logic as a problem of the core of constraints, the cases of its table
// and the answer of its goal: a variable for the place of the prize, where one is hidden, and one
// for each sentence, 1 where it is true and 0 where it is false; for each sentence the constraint
// that it is true exactly where what it says holds; and the rule's count of true sentences, of all
// or, where each teller says two, of each teller's. A case supposed lays what these give of each
// sentence, as a child ticks and crosses a row of the table, and names the first that breaks. A
// count of liars supposed is read into the sentences of counts first, each then true or false by
// itself, and held against the liars they make last.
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
import {
  type Case,
  type Counted,
  casesOf,
  HALF_TRUE,
  isCount,
  type Plain,
  plainOf,
  type Says,
  sentencesOf,
  TRUE_COUNT,
  type Truth,
  type TruthQuestion,
} from "./truth.js";

/**
 * What a case breaks: the rule; the count of liars supposed, which the sentences do not make; a
 * teller whose sentence cannot be as the case makes it; or the pair of a teller's two sentences, by
 * the teller, which come out alike.
 */
export type Break =
  | { readonly rule: true }
  | { readonly count: true }
  | { readonly teller: string }
  | { readonly pair: string };

/** A case tried: what it gives of each sentence, and the first thing it breaks. */
export interface Tried {
  readonly case: Case;
  /** Each sentence in the row's order: true, false, or null where the case leaves it open. */
  readonly truths: readonly (boolean | null)[];
  readonly breaks: Break | null;
}

/** The answer of a goal of tellers: the item of the box, or two worlds that answer apart. */
export type TruthAnswer =
  { readonly told: string } | { readonly untold: readonly [Solution, Solution] };

/** A world the sentences are read in: the teller with the prize, and which sentences are true. */
interface World {
  readonly prize: number;
  readonly truths: readonly boolean[];
  /** The count of liars supposed, which a sentence of a count is held against; else the world's own. */
  readonly lying?: number | undefined;
}

/**
 * Whether what the teller at the index says holds in the world. A teller is a liar or a knight, and
 * is spoken of as one, only where each says one sentence, whose place among them is the teller's.
 */
function saysHolds(says: Says, own: number, world: World, index: (id: string) => number): boolean {
  const parts = plainOf(says).map((part) => plainHolds(part, own, world, index));
  return "or" in says ? parts.includes(true) : !parts.includes(false);
}

/** Whether a plain thing the teller at the index says holds in the world. */
function plainHolds(
  says: Plain,
  own: number,
  world: World,
  index: (id: string) => number,
): boolean {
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
  if (isCount(says)) {
    const count = world.truths.length;
    const liars = world.lying ?? world.truths.filter((truth) => !truth).length;
    const of = (said: Counted) =>
      "liars" in said ? liars - said.liars : count - liars - said.knights;
    return "at-least" in says ? of(says["at-least"]) >= 0 : of(says) === 0;
  }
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

/** A constraint, and what a case breaks that leaves it no world. */
interface Held {
  readonly constraint: Constraint;
  readonly broken: Break;
}

/**
 * The scene's sentences and its rule as the core takes them: each sentence's constraint in the row's
 * order, then the rule, where it is a count of all, or each teller's pair.
 */
interface Model {
  readonly domains: readonly (readonly number[])[];
  readonly held: readonly Held[];
  /** The variable of the first sentence. */
  readonly first: number;
}

/** Every way to take a value from each domain, in the order of the core's search. */
const ways = (domains: readonly (readonly number[])[]): number[][] =>
  domains.reduce<number[][]>(
    (rows, domain) => rows.flatMap((row) => domain.map((value) => [...row, value])),
    [[]],
  );

/** The rule's count of true sentences, or of each teller's two, as the core takes it; none where it counts none. */
function ruleOf(truth: Truth, first: number): readonly Held[] {
  const { is } = truth.rule;
  const all = sentencesOf(truth).map((sentence, i) => ({ ...sentence, variable: first + i }));
  if (is === "knights-liars") return [];
  if (is === HALF_TRUE) {
    return truth.tellers.flatMap(({ id, sentences }, own): Held[] => {
      const variables = all.filter((s) => s.own === own).map((s) => s.variable);
      const constraint = { kind: "sum", variables, total: 1 } as const;
      return sentences.length === 0 ? [] : [{ constraint, broken: { pair: id } }];
    });
  }
  const count = {
    "all-false": 0,
    "one-true": 1,
    "one-false": all.length - 1,
    [TRUE_COUNT]: truth.rule.count as number,
  };
  const variables = all.map((s) => s.variable);
  return [{ constraint: { kind: "sum", variables, total: count[is] }, broken: { rule: true } }];
}

/** The scene's model, a count of liars supposed read into the sentences of counts where one is given. */
function modelOf(truth: Truth, lying?: number): Model {
  const { tellers } = truth;
  const first = truth.prize === null ? 0 : 1;
  const all = sentencesOf(truth);
  const domains = [...(first === 1 ? [tellers.map((_, i) => i)] : []), ...all.map(() => [0, 1])];
  const index = (id: string) => tellers.findIndex((t) => t.id === id);
  const sayings = all.map(({ says, own }, at): Held => {
    const parts = plainOf(says);
    // The sentences whose truth this one is read by, itself among them.
    const heard = all.flatMap((other, i) =>
      i === at ||
      parts.some(
        (part) =>
          ("of" in part && other.own === index(part.of)) ||
          ("neighbours" in part && Math.abs(other.own - own) === 1) ||
          (isCount(part) && lying === undefined),
      )
        ? [i]
        : [],
    );
    const ofPrize = parts.some((part) => "prize" in part);
    const variables = [...(ofPrize ? [0] : []), ...heard.map((i) => first + i)];
    const rows = ways(variables.map((v) => domains[v] as readonly number[])).filter((row) => {
      const value = (variable: number) => row[variables.indexOf(variable)];
      const world = {
        prize: ofPrize ? (value(0) as number) : -1,
        truths: all.map((_, i) => value(first + i) === 1),
        lying,
      };
      return saysHolds(says, own, world, index) === world.truths[at];
    });
    return {
      constraint: { kind: "together", variables, rows },
      broken: { teller: (tellers[own] as { id: string }).id },
    };
  });
  return { domains, held: [...sayings, ...ruleOf(truth, first)], first };
}

/** The scene's tellers as a problem of the core of constraints. */
export function problemOf(truth: Truth): Problem {
  const { domains, held } = modelOf(truth);
  return { domains, constraints: held.map(({ constraint }) => constraint) };
}

/**
 * What a case gives. The prize is put in its teller, or a teller's sentence made true or false —
 * the others' the other way where the rule counts one —, and the sentences are added in the order
 * of the row, then the rule, or each teller's pair: each that leaves no world breaks and is left
 * out of what the rest is read by, so that a broken row still has its ticks and crosses. The first
 * that breaks is named. A count supposed fixes no sentence: each of a count is true or false by it,
 * the rest follow, and the last held is that so many are false.
 */
export function tryCase(truth: Truth, tried: Case): Tried {
  const {
    domains,
    held: sentences,
    first,
  } = modelOf(truth, tried.is === "lie" ? tried.count : undefined);
  const model = tried.is === "lie" ? [...sentences, lyingOf(domains, tried.count)] : sentences;
  const fixed = fixedBy(truth, tried, domains, first);
  const held: Constraint[] = [];
  let left: readonly (readonly number[])[] = fixed;
  let breaks: Break | null = null;
  for (const { constraint, broken } of model) {
    const derived = derive(
      { domains: fixed, constraints: [...held, constraint] },
      constraintsLimit,
    );
    // At most nine variables of five values: the derivation is far within any limit.
    if ("undecided" in derived || derived.end === "contradiction") {
      breaks ??= broken;
      continue;
    }
    held.push(constraint);
    left = derived.domains;
  }
  const truths = sentencesOf(truth).map((_, i) => {
    const values = left[first + i] as readonly number[];
    return values.length === 1 ? values[0] === 1 : null;
  });
  return { case: tried, truths, breaks };
}

/** That so many of the sentences are false, with no prize beside them. */
const lyingOf = (domains: Model["domains"], count: number): Held => ({
  constraint: {
    kind: "sum",
    variables: domains.map((_, i) => i),
    total: domains.length - count,
  },
  broken: { count: true },
});

/** The values each variable may take once a case lays its own: none laid by a count. */
function fixedBy(
  truth: Truth,
  tried: Case,
  domains: Model["domains"],
  first: number,
): Model["domains"] {
  if (tried.is === "lie") return domains;
  const at = truth.tellers.findIndex((t) => t.id === tried.teller);
  const sure = Number(tried.is === "true");
  const open = truth.rule.is === "knights-liars" || truth.rule.is === TRUE_COUNT;
  return domains.map((domain, variable) => {
    if (tried.is === "in") return variable === 0 ? [at] : domain;
    if (variable === first + at) return [sure];
    return open ? domain : [1 - sure];
  });
}

/** Every case of the table tried, in its order. */
export const casesTried = (truth: Truth): readonly Tried[] =>
  casesOf(truth).map((tried) => tryCase(truth, tried));

/** The worlds in which every sentence is true or false as it says, and the rule holds. */
export function worldsOf(truth: Truth): readonly Solution[] {
  const solved = solve(problemOf(truth), constraintsLimit, true);
  // At most 160 worlds are tried, or 1024 of two sentences each, far within any limit.
  return "undecided" in solved ? [] : solved.solutions;
}

/** The sentences true in a world, by their order. */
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
    truths: Object.fromEntries(
      sentencesOf(truth).map((s, i) => [s.key, truths[i] as boolean | null]),
    ),
    breaks: breaks === null ? null : partBroken(breaks),
  }));

/** The part of what a case breaks: the rule, or a teller's sentence or its two; or the count supposed. */
const partBroken = (breaks: Break): string => {
  if ("rule" in breaks) return "rule";
  if ("count" in breaks) return "count";
  return `says:${"pair" in breaks ? breaks.pair : breaks.teller}`;
};

/**
 * A world as the witness writes it: the teller with the prize, and the tellers who are liars, whom
 * tellers of one true sentence and one false are none of.
 */
export function worldJson(truth: Truth, world: Solution): Json {
  const ids = truth.tellers.map((t) => t.id);
  const truths = truthsIn(truth, world);
  return {
    ...(truth.prize === null ? {} : { prize: ids[world[0] as number] as string }),
    ...(truth.rule.is === HALF_TRUE ? {} : { liars: ids.filter((_, i) => !truths[i]) }),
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
