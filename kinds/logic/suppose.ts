// A supposition of logic, the move of a fork whose options are guesses rather than acts on the
// scene: `suppose {pairs}`, one or more pairs of a name with a thing or a place, kept under
// "supposed", which changes nothing else. The panel lays what it gives: the pairs supposed, the
// pairs the core of constraints derives from them with the pairs the scene gives, and the first
// clue, in the statement's order, that the supposition breaks by itself or that leaves a name with
// no thing or place, with the places or the cells it rings. A learner makes no supposition by a
// tap: the lesson's fork plays it by its option.
import { constraintsLimit, derive, type Step } from "../../cores/constraints.js";
import { isObject } from "../../cores/json.js";
import { type Clue, clueHeld, ONE_EACH } from "../line/clues.js";
import { cluesProblem } from "../line/queue.js";
import type { Scene } from "./scene.js";

/** The pairs supposed, by the name's ID to the thing's or the place's, the names sorted. */
export type Pairs = { readonly [name: string]: string };

/**
 * The pairs a move or a state names: one or more, each a name of who with a member of what, by
 * their IDs, no member of a pair the scene gives and no thing twice; or why it names none.
 */
export function pairsSupposed(
  scene: Pick<Scene, "who" | "what" | "given">,
  value: unknown,
): Pairs | "no-pairs" | "no-member" | "given" | "twice" {
  if (!isObject(value) || Object.keys(value).length !== 1 || !isObject(value.pairs)) {
    return "no-pairs";
  }
  const entries = Object.entries(value.pairs);
  if (entries.length === 0 || entries.some(([, thing]) => typeof thing !== "string")) {
    return "no-pairs";
  }
  const given = [...scene.given.values()];
  for (const [name, thing] of entries as [string, string][]) {
    if (!scene.who.some((m) => m.id === name) || !scene.what.some((m) => m.id === thing)) {
      return "no-member";
    }
    if (scene.given.has(name) || given.includes(thing)) return "given";
  }
  const things = entries.map(([, thing]) => thing);
  if (new Set(things).size !== things.length) return "twice";
  const pairs: { [name: string]: string } = {};
  for (const [name, thing] of [...entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    pairs[name] = thing as string;
  }
  return pairs;
}

/**
 * The pairs supposed in a state, or null. A state reported from outside the kind may hold anything
 * under "supposed": what names no pairs the scene can take, or a supposition on a scene that allows
 * none, counts as none.
 */
export function supposedOf(scene: Scene, state: unknown): Pairs | null {
  if (!scene.suppose || !isObject(state)) return null;
  const pairs = pairsSupposed(scene, state.supposed);
  return typeof pairs === "string" ? null : pairs;
}

/** A name with a thing or a place, by their IDs. */
export type Pair = readonly [name: string, member: string];

/** What a supposition gives: the pairs it lays, those derived from it, and the clue it breaks. */
export interface Supposition {
  /** The pairs supposed, in the order of who. */
  readonly laid: readonly Pair[];
  /**
   * The pairs the core of constraints derives from the supposition and the pairs the scene gives,
   * in the order of who: each name neither given nor supposed that has one thing or place left.
   * None where the supposition breaks a clue.
   */
  readonly derived: readonly Pair[];
  /**
   * The first clue the supposition breaks, by its ID, with the places or the cells the panel rings,
   * each a name with a member of what, and the name left with no thing or place, or null where the
   * clue is broken by the pairs themselves; null where every clue holds.
   */
  readonly breaks: {
    readonly clue: string;
    readonly rings: readonly Pair[];
    readonly stranded: string | null;
  } | null;
}

/** The names a clue of names on places names. */
function namesIn(clue: Clue): readonly string[] {
  // A clue of logic is never of a queue's order, before or just-before, which name front and back.
  if ("other" in clue) return [clue.name, clue.other];
  return "name" in clue ? [clue.name] : [clue.front, clue.back];
}

/**
 * What a supposition gives on the scene, the pairs one that pairsSupposed took. First, the clues in
 * the statement's order held against the pairs supposed and given, each whose names all have one:
 * the first broken rings each of its names' places or cells, as Mae in house 3 next to Una rings
 * houses 3 and 4. Else the core of constraints derives from them: the names neither given nor
 * supposed, its first variables, have the members no pair holds, and each name given or supposed
 * its one. The core refuses the first variable it can, so the name left with none is a free one,
 * never the name supposed whose clue leaves it so. Where a name is left with none, the first clue
 * of the statement that took a member from it rings the members it had that the clue refuses
 * against what the other names keep, as Mae in house 2 leaves Teo, not next to Mae, no house and
 * rings houses 1 and 3; where no clue of the statement took one, ONE_EACH rings every member it
 * had. Else each name left with one member is derived. A derivation past the limit of work derives
 * nothing and breaks nothing.
 */
export function supposition(
  scene: Pick<Scene, "who" | "what" | "given" | "clues">,
  pairs: Pairs,
  workLimit = constraintsLimit,
): Supposition {
  const fixed = new Map([...scene.given, ...Object.entries(pairs)]);
  const index = (member: string) => scene.what.findIndex((m) => m.id === member);
  const member = (value: number) => (scene.what[value] as { id: string }).id;
  const laid = scene.who.flatMap((m) =>
    Object.hasOwn(pairs, m.id) ? [[m.id, pairs[m.id] as string] as Pair] : [],
  );
  for (const clue of scene.clues) {
    const names = namesIn(clue);
    if (!names.every((name) => fixed.has(name))) continue;
    if (clueHeld(clue, (name) => index(fixed.get(name) as string))[0]) continue;
    const rings = names.map((name) => [name, fixed.get(name) as string] as Pair);
    return { laid, derived: [], breaks: { clue: clue.id, rings, stranded: null } };
  }
  const free = scene.who.map((m) => m.id).filter((name) => !fixed.has(name));
  const names = [...free, ...scene.who.map((m) => m.id).filter((name) => fixed.has(name))];
  const held = new Set([...fixed.values()].map(index));
  const open = scene.what.map((_, i) => i).filter((i) => !held.has(i));
  const domains = names.map((name) =>
    fixed.has(name) ? [index(fixed.get(name) as string)] : open,
  );
  const given = [...scene.given].map(([name, thing]) => [name, index(thing)] as const);
  const match = cluesProblem(names, domains, given, scene.clues);
  const derived = derive(match.problem, workLimit);
  if ("undecided" in derived) return { laid, derived: [], breaks: null };
  if (derived.end === "contradiction") {
    const last = derived.steps[derived.steps.length - 1] as Step;
    const stranded = names[last.variable] as string;
    const took = new Set(
      derived.steps.flatMap((step) =>
        step.variable === last.variable && "by" in step
          ? step.by.map((i) => match.clues[i] as string)
          : [],
      ),
    );
    // A guard: a name left with none has lost a member to a clue of the statement in every scene
    // tried, since one each alone leaves as many members as free names; ONE_EACH stands where not.
    const clue = scene.clues.find((c) => took.has(c.id));
    const had = (domains[last.variable] as readonly number[]).filter((value) => {
      if (clue === undefined) return true;
      // The clue refuses a member where no member the other name keeps meets it with that one.
      const other = namesIn(clue).find((name) => name !== stranded);
      if (other === undefined) return !clueHeld(clue, () => value)[0];
      const kept = derived.domains[names.indexOf(other)] as readonly number[];
      return !kept.some((w) => clueHeld(clue, (name) => (name === stranded ? value : w))[0]);
    });
    const rings = had.map((value) => [stranded, member(value)] as Pair);
    return { laid, derived: [], breaks: { clue: clue?.id ?? ONE_EACH, rings, stranded } };
  }
  const one = new Map(
    free.flatMap((name, i) => {
      const left = derived.domains[i] as readonly number[];
      return left.length === 1 ? [[name, member(left[0] as number)] as const] : [];
    }),
  );
  const pairsDerived = scene.who.flatMap((m) =>
    one.has(m.id) ? [[m.id, one.get(m.id) as string] as Pair] : [],
  );
  return { laid, derived: pairsDerived, breaks: null };
}
