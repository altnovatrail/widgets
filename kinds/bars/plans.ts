// The mode of two plans of bars: the same things shared out in two ways, so many each and some left
// over, or so many each and some missing. Each plan is a strip of a group for each of those who get
// them, the two one under the other. A learner lays one more of those who get, or one fewer, in both
// plans at once, group; the strips end alike where both use one number of things. A learner taps an
// option too, choose; suppose tries a number of those who get at the "?", as a fork's option plays
// it, no tap: both strips are laid for it, and what lies between their ends is told. The goal, plan,
// asks how many get, how many things there are, how many more one gets in the larger plan or all of
// them together, worked out from the scene, whatever a move reaches: a state meets it where the
// option chosen is that number, or, with none chosen, where both strips end alike.
import {
  array,
  integer,
  isObject,
  type Members,
  object,
  pointer,
  string,
} from "../../cores/json.js";
import type { Ask, Played, Read, SceneError } from "../../cores/kind.js";
import { answeringOf, choosing, chosenIn } from "./choice.js";
import { type Option, readLabel, readOptions } from "./scene.js";

/** The most things one gets, the most left over or missing, and the most who get them. */
export const maxEach = 12;
export const maxOver = 40;
export const maxWho = 12;

/** The longest name of those who get and of the things: a phone writes one beside two buttons. */
export const maxPlanLabel = 14;

/** What the goal asks: who get, the things, how many more one gets, and how many more all get. */
export const planAsks = ["who", "what", "each", "gap"] as const;
export type PlanAsk = (typeof planAsks)[number];

/** A plan: so many each, and what is left over, or, below 0, missing. */
export interface Plan {
  readonly each: number;
  readonly over: number;
}

/**
 * A scene of two plans as the kind reads it: `least` the fewest who get for whom both plans still
 * have a thing, `count` how many get, `things` how many things there are. `answer` is the number the
 * goal asks, `answering` the option whose ID it is.
 */
export interface PlansScene {
  readonly who: string;
  readonly what: string;
  readonly shares: readonly [Plan, Plan];
  readonly least: number;
  readonly count: number;
  readonly things: number;
  readonly options: readonly Option[] | null;
  readonly groups: boolean;
  readonly suppose: boolean;
  readonly goal: PlanAsk | null;
  readonly answer: number | null;
  readonly answering: string | null;
}

/** For how many the strips are laid, on a scene that plays group; one supposed; the option. */
export type PlansState = {
  readonly laid?: number;
  readonly supposed?: { readonly asked: number } | null;
  readonly chosen?: string | null;
};

/** So many more who get in both plans, or fewer below 0; a number supposed; a tap on an option. */
export type PlansMove =
  | { readonly group: number }
  | { readonly suppose: { readonly asked: number } }
  | { readonly choose: string };

const refuse = (reason: string): Played<PlansState> => ({ ok: false, reason });

const isWhole = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value);

/** How many things a plan has where so many get. */
export const thingsIn = ({ each, over }: Plan, who: number): number => each * who + over;

/** How many groups each strip lays at its start with no one counted, its middle left out. */
export const untoldFirst = 2;

/** How many it lays at its end then: those something is missing of, or one. */
export const untoldLast = ({ each, over }: Plan): number =>
  over < 0 ? Math.ceil(-over / each) : 1;

/** For how many the strips are laid; what no move reaches counts as the start. */
export function laidFor(scene: PlansScene, state: PlansState): number {
  const value: unknown = isObject(state) ? state.laid : undefined;
  return scene.groups && isWhole(value) && value >= scene.least && value <= maxWho
    ? value
    : scene.least;
}

/** The number a state holds supposed at the "?"; beside an option chosen, none. */
export function whoSupposed(scene: PlansScene, state: PlansState): number | null {
  if (!scene.suppose || chosenIn(scene, state) !== null || !isObject(state)) return null;
  const value: unknown = state.supposed;
  const asked: unknown = isObject(value) ? value.asked : undefined;
  return isWhole(asked) && asked >= scene.least && asked <= maxWho ? asked : null;
}

/** A state of the scene: a member for what it plays, so that one position is one JSON. */
const stateOf = (
  scene: PlansScene,
  laid: number,
  chosen: string | null,
  supposed: number | null = null,
): PlansState => ({
  ...(scene.groups ? { laid } : {}),
  ...(scene.suppose ? { supposed: supposed === null ? null : { asked: supposed } } : {}),
  ...(scene.options === null ? {} : { chosen }),
});

/** Why the strips are not laid for so many, or null. */
const outside = (scene: PlansScene, who: number): string | null => {
  if (who > maxWho) return "no-room";
  return who < scene.least ? "too-few" : null;
};

/** Plays a move on a scene of two plans; a number supposed is let go by every other move. */
export function playPlans(
  scene: PlansScene,
  state: PlansState,
  move: PlansMove,
): Played<PlansState> {
  const m: unknown = move;
  if (!isObject(m) || Object.keys(m).length !== 1) return refuse("not-a-move");
  const [laid, chosen] = [laidFor(scene, state), chosenIn(scene, state)];
  if (Object.hasOwn(m, "group")) {
    if (!scene.groups) return refuse("op-not-in-scene");
    if (!isWhole(m.group) || m.group === 0 || Math.abs(m.group) >= maxWho) {
      return refuse("not-a-move");
    }
    const why = outside(scene, laid + m.group);
    return why === null ? { ok: true, state: stateOf(scene, laid + m.group, chosen) } : refuse(why);
  }
  if (Object.hasOwn(m, "suppose")) {
    if (!scene.suppose) return refuse("op-not-in-scene");
    const { suppose } = m;
    if (!isObject(suppose) || Object.keys(suppose).length !== 1) return refuse("not-a-move");
    // The equal part a scene of strips supposes is none of this mode's.
    if (Object.hasOwn(suppose, "unit")) return refuse("not-in-scene");
    if (!isWhole(suppose.asked) || suppose.asked < 1) return refuse("not-a-move");
    const why = outside(scene, suppose.asked);
    return why === null
      ? { ok: true, state: stateOf(scene, laid, null, suppose.asked) }
      : refuse(why);
  }
  if (!Object.hasOwn(m, "choose")) return refuse("not-a-move");
  const done = choosing(scene, chosen, m.choose);
  if (typeof done === "string") return refuse(done);
  return { ok: true, state: stateOf(scene, laid, done.chosen) };
}

/** One more who gets, one fewer, and each option. */
export const plansMoves = (scene: PlansScene): readonly PlansMove[] => [
  ...(scene.groups ? [{ group: 1 }, { group: -1 }] : []),
  ...(scene.options ?? []).map((option): PlansMove => ({ choose: option.id })),
];

export const plansStart = (scene: PlansScene): PlansState => stateOf(scene, scene.least, null);

/** The state the scene's graph holds in place of one with a supposition: the same with none. */
export const plansGraphState = (scene: PlansScene, state: PlansState): PlansState =>
  whoSupposed(scene, state) === null
    ? state
    : stateOf(scene, laidFor(scene, state), chosenIn(scene, state));

export function plansMeet(scene: PlansScene, state: PlansState): boolean {
  if (scene.goal === null || whoSupposed(scene, state) !== null) return false;
  const chosen = chosenIn(scene, state);
  if (chosen !== null) return chosen === scene.answering;
  return scene.groups && laidFor(scene, state) === scene.count;
}

/** How many more one gets in the larger plan, and how many more all of them together. */
const gapsOf = ({ shares: [a, b] }: Pick<PlansScene, "shares">) => ({
  each: Math.abs(a.each - b.each),
  gap: Math.abs(a.over - b.over),
});

/** The goal's key, a number, and what shows it: the two gaps, who get, and the things. */
export function plansAsk(scene: PlansScene): Ask<PlansState> {
  const { answer, count, things } = scene;
  if (answer === null) return { key: "fewest" };
  return { key: "value", value: answer, witness: { ...gapsOf(scene), who: count, what: things } };
}

const at = "/plans";

function readPlan(value: unknown, path: string, errors: SceneError[]): Plan | undefined {
  const members = object(value, path, errors, ["each"], ["left", "short"]);
  if (members === undefined) return undefined;
  const each = integer(members.each, pointer(path, "each"), errors, 1, maxEach);
  const { left, short } = members;
  if (left !== undefined && short !== undefined) {
    errors.push({ path, message: "left or short, not both" });
    return undefined;
  }
  const over = [left, short].map((n, i) =>
    n === undefined ? 0 : integer(n, pointer(path, i === 0 ? "left" : "short"), errors, 0, maxOver),
  );
  const [more, fewer] = over;
  if (each === undefined || more === undefined || fewer === undefined) return undefined;
  return { each, over: more - fewer };
}

function readShares(value: unknown, errors: SceneError[]): PlansScene["shares"] | undefined {
  const path = pointer(at, "shares");
  const [first, second] = (array(value, path, errors, 2, 2) ?? []).map((item, i) =>
    readPlan(item, pointer(path, i), errors),
  );
  return first === undefined || second === undefined ? undefined : [first, second];
}

/** What the two plans come to, or undefined with why they come to nothing. */
function worked(
  shares: PlansScene["shares"],
  errors: SceneError[],
): Pick<PlansScene, "least" | "count" | "things"> | undefined {
  const path = pointer(at, "shares");
  const [a, b] = shares;
  if (a.each === b.each) {
    errors.push({ path, message: "two plans that give each another number" });
    return undefined;
  }
  const count = (b.over - a.over) / (a.each - b.each);
  if (!Number.isInteger(count) || count < 1 || count > maxWho) {
    const message = `plans that use as many things for 1 to ${maxWho} who get them`;
    errors.push({ path, message });
    return undefined;
  }
  const things = thingsIn(a, count);
  if (things < 1) {
    errors.push({ path, message: "a thing at least to share out" });
    return undefined;
  }
  let least = count;
  while (least > 1 && shares.every((plan) => thingsIn(plan, least - 1) >= 1)) least -= 1;
  return { least, count, things };
}

function readGoal(value: unknown, errors: SceneError[]): PlanAsk | null {
  if (value === undefined) return null;
  const path = pointer("/goal", "plan");
  const members = object(value, "/goal", errors, ["plan"]);
  const plan = members && object(members.plan, path, errors, ["of"]);
  if (plan === undefined) return null;
  const message = `one of ${planAsks.join(", ")}`;
  return (string(plan.of, pointer(path, "of"), errors, planAsks, message) ?? null) as PlanAsk;
}

/** The operations: group, by which the learner lays more or fewer; suppose, where who is asked. */
function readOperations(value: unknown, goal: PlanAsk | null, errors: SceneError[]) {
  const path = "/operations";
  const members = value === undefined ? {} : object(value, path, errors, [], ["group", "suppose"]);
  for (const name of ["group", "suppose"] as const) {
    if (members?.[name] !== undefined) object(members[name], pointer(path, name), errors, []);
  }
  const suppose = members?.suppose !== undefined;
  if (suppose && goal !== "who") {
    errors.push({ path: pointer(path, "suppose"), message: "a goal that asks who beside it" });
  }
  return { groups: members?.group !== undefined, suppose };
}

/**
 * A scene of two plans read, or every error it names: of its form, or of its numbers — two plans
 * that never use as many things, options none of which is the answer.
 */
export function readPlans(input: unknown): Read<PlansScene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, ["plans"], ["operations", "goal"]);
  const must = ["who", "what", "shares"];
  const members: Members | undefined = root && object(root.plans, at, errors, must, ["options"]);
  if (root === undefined || members === undefined) return { ok: false, errors };
  const who = readLabel(members.who, pointer(at, "who"), errors, maxPlanLabel);
  const what = readLabel(members.what, pointer(at, "what"), errors, maxPlanLabel);
  const shares = readShares(members.shares, errors);
  const options =
    members.options === undefined
      ? null
      : (readOptions(members.options, errors, pointer(at, "options")) ?? null);
  const goal = readGoal(root.goal, errors);
  const operations = readOperations(root.operations, goal, errors);
  if (errors.length > 0 || shares === undefined || who === undefined || what === undefined) {
    return { ok: false, errors };
  }
  const comes = worked(shares, errors);
  if (comes === undefined) return { ok: false, errors };
  const answers = { ...gapsOf({ shares }), who: comes.count, what: comes.things };
  const answer = goal === null ? null : answers[goal];
  const answering = answeringOf(options, answer, pointer(at, "options"), errors);
  if (operations.groups && goal !== null && comes.least === comes.count) {
    // The start would meet a goal the learner has not touched.
    const message = "more who get than the fewest the strips are laid for";
    errors.push({ path: pointer("/operations", "group"), message });
  }
  const ends = untoldFirst + Math.max(...shares.map(untoldLast));
  if (!operations.groups && comes.count <= ends) {
    // The panel would lay more groups than there are.
    const message = `more than ${ends} who get, where group lays no one more`;
    errors.push({ path: pointer(at, "shares"), message });
  }
  if (errors.length > 0) return { ok: false, errors };
  const scene = { who, what, shares, ...comes, options, ...operations, goal, answer, answering };
  return { ok: true, scene };
}
