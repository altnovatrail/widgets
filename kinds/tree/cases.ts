// The three modes of equal cases beside the modes of kinds/tree/kind.ts: a scene that gives
// partners, middle or throws is read, played and judged here by its mode's own rules, and every
// other scene by the kind it stands beside, so that one kind tree holds them all. Each mode's goal
// asks a number read off the scene, which no state answers, or a state the fewest taps reach, whose
// every form the proof names for a lesson's step. A fork's option supposes how the cases are
// counted, suppose, which no goal reads: the same again lets it go, and so does any other move.
import { array, isObject, object, pointer, string } from "../../cores/json.js";
import type { Ask, Kind, Played, Read, SceneError } from "../../cores/kind.js";
import {
  type CasesClaim,
  type CasesMode,
  type CasesMove,
  type CasesMoveName,
  type CasesRules,
  type CasesState,
  casesClaims,
  casesModes,
  casesMoves,
} from "./casesForms.js";
import { type Move, type Scene, type State, UNANSWERED } from "./kind.js";
import { type MiddleScene, middleRules, readMiddle } from "./middle.js";
import { type PartnersScene, partnersRules, readPartners } from "./partners.js";
import { readThings, type Thing, treeless } from "./scene.js";
import { readThrows, type ThrowsScene, throwsRules } from "./throws.js";

export type CasesScene = PartnersScene | MiddleScene | ThrowsScene;
/** A scene of tree in one of these modes. */
export type WithCases = Scene & { readonly cases: CasesScene };
export const inCases = (scene: Pick<Scene, "cases">): scene is WithCases => scene.cases !== null;

/** The rules of a scene's own mode. */
function rulesOf({ mode }: CasesScene): CasesRules<CasesScene> {
  const rules = { partners: partnersRules, middle: middleRules, throws: throwsRules }[mode];
  return rules as unknown as CasesRules<CasesScene>;
}

/** How a state supposes the cases counted, or null. */
export function supposedIn(scene: CasesScene, state: unknown): CasesClaim | null {
  const value: unknown = isObject(state) ? state.supposed : undefined;
  return mayClaim(scene, value) && scene.plays.has("suppose") ? value : null;
}

/** Whether a fork's option can count a scene so. */
export const mayClaim = (scene: CasesScene, claim: unknown): claim is CasesClaim =>
  (casesClaims[scene.mode] as readonly unknown[]).includes(claim) &&
  rulesOf(scene).claims(scene, claim as CasesClaim);

/** What a state holds of a mode beside a claim; whatever one from outside names, one a tap reaches. */
export const casesHeld = (scene: CasesScene, state: unknown): CasesState =>
  rulesOf(scene).held(scene, state);

/** The next moves toward a goal of a state, and whether a state meets it; no moves where a number is asked. */
export function towardGoal(
  scene: CasesScene,
  state: unknown,
): { readonly next: readonly CasesMove[]; readonly met: boolean } {
  const [rules, held] = [rulesOf(scene), casesHeld(scene, state)];
  return { next: rules.toward(scene, held), met: rules.meets(scene, held) };
}

const withClaim = (scene: CasesScene, held: CasesState, supposed: CasesClaim | null): CasesState =>
  scene.plays.has("suppose") ? { ...held, supposed } : held;

function playCases(scene: CasesScene, state: unknown, move: unknown): Played<CasesState> {
  const [name, ...more] = isObject(move) ? Object.keys(move) : [];
  if (!isObject(move) || name === undefined || more.length > 0) {
    return { ok: false, reason: "not-a-move" };
  }
  if (!scene.plays.has(name as CasesMoveName)) return { ok: false, reason: "op-not-in-scene" };
  const held = casesHeld(scene, state);
  const value = move[name];
  if (name === "suppose") {
    if (typeof value !== "string") return { ok: false, reason: "not-a-move" };
    if (!mayClaim(scene, value)) return { ok: false, reason: "no-claim" };
    const again = supposedIn(scene, state) === value;
    return { ok: true, state: withClaim(scene, held, again ? null : value) };
  }
  const next = rulesOf(scene).play(scene, held, name as CasesMoveName, value);
  if (typeof next === "string") return { ok: false, reason: next };
  return { ok: true, state: withClaim(scene, next, null) };
}

/** The moves a scene plays, each of its mode. */
function readPlays(
  value: unknown,
  mode: CasesMode,
  errors: SceneError[],
): ReadonlySet<CasesMoveName> {
  const own: readonly string[] = casesMoves[mode];
  const plays = new Set<CasesMoveName>();
  if (value === undefined) return plays;
  for (const [i, item] of (array(value, "/moves", errors, 1, own.length) ?? []).entries()) {
    const path = pointer("/moves", i);
    const name = string(item, path, errors, own, `one of ${own.join(", ")}`);
    if (name === undefined) continue;
    if (plays.has(name as CasesMoveName)) errors.push({ path, message: "a move named once" });
    plays.add(name as CasesMoveName);
  }
  return plays;
}

const readers = { partners: readPartners, middle: readMiddle, throws: readThrows } as const;

/** The mode of a scene given, by the first member of its own it holds; none of another mode's. */
export const modeOf = (input: unknown): CasesMode | undefined =>
  isObject(input) ? casesModes.find((mode) => Object.hasOwn(input, mode)) : undefined;

/** A scene of one of these modes as its schema has it, or every error it names. */
function readCases(input: unknown, mode: CasesMode): Read<Scene> {
  const errors: SceneError[] = [];
  const root = object(input, "", errors, [mode], ["things", "moves", "goal"]);
  if (root === undefined) return { ok: false, errors };
  const things =
    root.things === undefined ? new Map<string, Thing>() : readThings(root.things, errors);
  const plays = readPlays(root.moves, mode, errors);
  const cases = things === undefined ? null : readers[mode](root, errors, things, plays);
  if (things === undefined || cases === null || errors.length > 0) return { ok: false, errors };
  const scene = { ...treeless(new Set()), things, options: null, goal: null, cases };
  return { ok: true, scene: { ...scene, ...UNANSWERED } };
}

/** The kind tree with the modes of equal cases beside its others. */
export function withCases(kind: Kind<Scene, State, Move>): Kind<Scene, State, Move> {
  return {
    limit: kind.limit,
    workLimit: kind.workLimit,

    read(input: unknown): Read<Scene> {
      const mode = modeOf(input);
      return mode === undefined ? kind.read(input) : readCases(input, mode);
    },

    start: (scene: Scene): State =>
      inCases(scene)
        ? withClaim(scene.cases, casesHeld(scene.cases, null), null)
        : kind.start(scene),

    play: (scene, state, move, at) =>
      inCases(scene) ? playCases(scene.cases, state, move) : kind.play(scene, state, move, at),

    // The one next move toward a state the goal asks, in the scene's order, so that the states of a
    // graph are as many as the taps; none where a number is asked.
    moves: (scene, state) =>
      inCases(scene) ? towardGoal(scene.cases, state).next : kind.moves(scene, state),

    graphState(scene: Scene, state: State): State {
      if (!inCases(scene)) return kind.graphState?.(scene, state) ?? state;
      return supposedIn(scene.cases, state) === null ? state : { ...state, supposed: null };
    },

    hasGoal: (scene) => (inCases(scene) ? scene.cases.goal !== null : kind.hasGoal(scene)),

    meets: (scene, state) =>
      inCases(scene) ? towardGoal(scene.cases, state).met : kind.meets(scene, state),

    asks(scene: Scene): Ask<State> {
      if (inCases(scene)) return rulesOf(scene.cases).asks(scene.cases) as Ask<State>;
      return kind.asks?.(scene) ?? { key: "fewest" };
    },
  };
}
