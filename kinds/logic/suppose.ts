// A supposition of logic, the move of a fork whose options are guesses rather than acts on the
// scene: `suppose {pairs}`, one or more pairs of a name with a thing or a place, kept under
// "supposed", which changes nothing else. The panel lays what it gives: the pairs supposed, the
// pairs the core of constraints derives from them with the pairs the scene gives, and the first
// clue, in the statement's order, that the supposition breaks by itself or that leaves a name with
// no thing or place, with the places or the cells it rings. On several lists a pair is of any, and
// what it breaks may lie in another table. A learner makes no supposition by a
// tap: the lesson's fork plays it by its option.
import { constraintsLimit, derive, type Step } from "../../cores/constraints.js";
import { isObject } from "../../cores/json.js";
import { type Clue, clueHeld, ONE_EACH } from "../line/clues.js";
import { listOfClue, matchBy, type Variable, valuesOf, variablesOf } from "./match.js";
import {
  type Conditional,
  conditionHeld,
  isConditional,
  isJoined,
  type Joined,
  joinedHeld,
  type Lists,
  listAt,
  type Scene,
  type SceneClue,
  thingsOf,
} from "./scene.js";

/** The pairs supposed, by the name's ID to the thing's or the place's, the names sorted. */
export type Pairs = { readonly [name: string]: string };

/**
 * The pairs a move or a state names: one or more, each a name of who with a member of what, by
 * their IDs, no member of a pair the scene gives and no thing twice; or why it names none.
 */
export function pairsSupposed(
  scene: Lists & Pick<Scene, "who" | "given">,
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
    if (!scene.who.some((m) => m.id === name) || !thingsOf(scene).some((m) => m.id === thing)) {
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
   * in the order of who, on several lists the first's before the next's: each name neither given nor
   * supposed that has one thing or place left. Where the supposition breaks a clue, none but the one
   * thing or place a clue gives the name left with nothing, though another name hold it: what the
   * ring lies on.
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
  if ("other" in clue) return [clue.name, clue.other];
  return "name" in clue ? [clue.name] : [clue.front, clue.back];
}

/** The scene as far as a supposition reads it. */
type Supposing = Lists & Pick<Scene, "who" | "given" | "clues">;

/** A name with a thing or a place by its index among the things of every list. */
type Fixed = readonly [name: string, thing: number];

/**
 * The names a clue rings where the pairs given and supposed break it by themselves, each with what
 * it has, or none where they do not: a clue on names, once every name of it has a thing of the
 * clue's list; a clue of two things, once each of the two is some name's; a condition, once each of
 * its names has a thing or a place.
 */
function brokenBy(scene: Supposing, clue: SceneClue, fixed: readonly Fixed[]): readonly Fixed[] {
  if (isConditional(clue)) return brokenCondition(scene, clue, fixed);
  if (isJoined(clue)) {
    // A name is supposed with one thing alone, so none breaks one of several by itself: the core does.
    if (clue.form === "with-one-of") return [];
    const held = fixed.filter(([, thing]) => thing === clue.first || thing === clue.second);
    const one = new Set(held.map(([name]) => name)).size === 1;
    return held.length === 2 && one !== (clue.form === "with") ? held : [];
  }
  const list = listOfClue(scene, clue);
  const held = namesIn(clue).flatMap((name) =>
    fixed.filter(([n, thing]) => n === name && listAt(scene, thing) === list),
  );
  if (held.length < namesIn(clue).length) return [];
  const has = new Map(held);
  return clueHeld(clue, (name) => has.get(name) as number)[0] ? [] : held;
}

/** What each end of a condition has, where it breaks: the first holds and the second does not. */
function brokenCondition(
  scene: Supposing,
  clue: Conditional,
  fixed: readonly Fixed[],
): readonly Fixed[] {
  const [when, then] = [clue.when, clue.gives].map((said) =>
    fixed.find(
      ([name, thing]) => name === said.name && listAt(scene, thing) === listOfClue(scene, said),
    ),
  );
  if (when === undefined || then === undefined) return [];
  return conditionHeld(clue, when[1], then[1]) ? [] : [when, then];
}

/**
 * A condition as what it asks of the name it left with nothing: the core takes a member from the
 * second only once the first surely holds, so the second is asked outright, and from the first only
 * once the second surely fails, so the first is refused.
 */
function askedOf(scene: Lists, { when, gives }: Conditional, stranded: Variable): Clue {
  const ends = (said: Conditional["when"]) =>
    said.name === stranded.name && listOfClue(scene, said) === stranded.list;
  return ends(gives) ? gives : { ...when, form: when.form === "at" ? "not" : "at" };
}

/** The other of a clue's two lists than one of them. */
function otherOf(scene: Lists, clue: Joined, list: number): number {
  const first = listAt(scene, clue.first);
  return first === list ? listAt(scene, clue.second) : first;
}

/** Whether a clue of two things refuses a thing to a name that may still have these of its other list. */
const parted = (clue: Joined, value: number, others: readonly number[]): boolean =>
  !others.some((other) =>
    value < other ? joinedHeld(clue, value, other) : joinedHeld(clue, other, value),
  );

/**
 * What a supposition gives on the scene, the pairs one that pairsSupposed took. First, the clues in
 * the statement's order held against the pairs supposed and given, each whose names all have one:
 * the first broken rings each of its names' places or cells, as Mae in house 3 next to Una rings
 * houses 3 and 4. Else the core of constraints derives from them: the names neither given nor
 * supposed, its first variables, have the members no pair holds, and each name given or supposed
 * its one. The core refuses the first variable it can, so the name left with none is a free one,
 * never the name supposed whose clue leaves it so. Where a name is left with none, the first clue
 * of the statement that took a member from it rings what breaks: the members it had that the clue
 * refuses against what the other names keep, as Mae in house 2 leaves Teo, not next to Mae, no house
 * and rings houses 1 and 3, and as the star supposed Sara's rings the green notebook, hers, on which
 * no star is; or, where another name holds every member a clue gives it, those, as the moon
 * supposed Sara's rings Arjun's moon; or the one member a clue gives it, where another refuses it.
 * The one member a clue gives is derived either way, so that the ring lies on what the statement
 * tells. Where no clue of the statement took one, ONE_EACH rings every member it had. Else each name
 * left with one member is derived. A derivation past the limit of work derives nothing and breaks
 * nothing.
 */
export function supposition(
  scene: Supposing,
  pairs: Pairs,
  workLimit = constraintsLimit,
): Supposition {
  const things = thingsOf(scene);
  const index = (member: string) => things.findIndex((m) => m.id === member);
  const pair = ([name, value]: Fixed): Pair => [name, (things[value] as { id: string }).id];
  const fixed = [...scene.given, ...Object.entries(pairs)].map(
    ([name, member]): Fixed => [name, index(member)],
  );
  const laid = scene.who.flatMap((m) =>
    Object.hasOwn(pairs, m.id) ? [[m.id, pairs[m.id] as string] as Pair] : [],
  );
  for (const clue of scene.clues) {
    const broken = brokenBy(scene, clue, fixed);
    if (broken.length === 0) continue;
    return {
      laid,
      derived: [],
      breaks: { clue: clue.id, rings: broken.map(pair), stranded: null },
    };
  }
  const thingOf = (v: Variable) =>
    fixed.find(([name, thing]) => name === v.name && listAt(scene, thing) === v.list)?.[1];
  const every = variablesOf(scene);
  const free = every.filter((v) => thingOf(v) === undefined);
  const variables = [...free, ...every.filter((v) => thingOf(v) !== undefined)];
  const held = new Set(fixed.map(([, thing]) => thing));
  const open = valuesOf(scene).map((values) => values.filter((value) => !held.has(value)));
  const domains = variables.map((v) => {
    const thing = thingOf(v);
    return thing === undefined ? (open[v.list] as readonly number[]) : [thing];
  });
  const match = matchBy(scene, variables, domains);
  const derived = derive(match.problem, workLimit);
  if ("undecided" in derived) return { laid, derived: [], breaks: null };
  if (derived.end === "contradiction") {
    const last = derived.steps[derived.steps.length - 1] as Step;
    const stranded = variables[last.variable] as Variable;
    const took = new Set(
      derived.steps.flatMap((step) =>
        step.variable === last.variable && "by" in step
          ? step.by.map((i) => match.clues[i] as string)
          : [],
      ),
    );
    // Every clue of the statement that took a member from the name, in the statement's order.
    const taking = scene.clues
      .filter((c) => took.has(c.id))
      .map((c) => (isConditional(c) ? askedOf(scene, c, stranded) : c));
    const had = domains[last.variable] as readonly number[];
    const kept = (name: string, list: number) =>
      derived.domains[
        variables.findIndex((v) => v.name === name && v.list === list)
      ] as readonly number[];
    const refuses = (clue: Clue | Joined, value: number): boolean => {
      if (isJoined(clue)) {
        const other = otherOf(scene, clue, stranded.list);
        return parted(clue, value, kept(stranded.name, other));
      }
      // The clue refuses a member where no member the other name keeps meets it with that one.
      const other = namesIn(clue).find((name) => name !== stranded.name);
      if (other === undefined) return !clueHeld(clue, () => value)[0];
      return !kept(other, stranded.list).some(
        (w) => clueHeld(clue, (name) => (name === stranded.name ? value : w))[0],
      );
    };
    const breaks = (clue: string, rings: readonly number[]) => ({
      clue,
      rings: rings.map((value) => pair([stranded.name, value])),
      stranded: stranded.name,
    });
    const gives = taking.flatMap((c) => (c.form === "at" && c.name === stranded.name ? [c] : []));
    // Other names hold every member a clue gives the name: those are ringed, whoever has them.
    const lost = gives.find((c) => !c.places.some((value) => had.includes(value)));
    if (lost !== undefined) {
      const { id, places } = lost;
      const told = places.length === 1 ? places.map((value) => pair([stranded.name, value])) : [];
      return { laid, derived: told, breaks: breaks(id, places) };
    }
    // The one member a clue gives the name, refused by another: that one, not what the first rules
    // out, whichever of the two the statement says first.
    for (const { id, places } of gives) {
      const [value, more] = places;
      if (value === undefined || more !== undefined) continue;
      const against = taking.find((c) => c.id !== id && refuses(c, value));
      if (against === undefined) continue;
      return { laid, derived: [pair([stranded.name, value])], breaks: breaks(against.id, [value]) };
    }
    // A guard: a name left with none has lost a member to a clue of the statement in every scene
    // tried, since one each alone leaves as many members as free names; ONE_EACH stands where not.
    const [first] = taking;
    return {
      laid,
      derived: [],
      breaks:
        first === undefined
          ? breaks(ONE_EACH, had)
          : breaks(
              first.id,
              had.filter((value) => refuses(first, value)),
            ),
    };
  }
  // The names' own order, the first list's before the next's, whichever were free.
  const left = every.flatMap((v) => {
    const at = free.indexOf(v);
    const domain = at === -1 ? [] : (derived.domains[at] as readonly number[]);
    return domain.length === 1 ? [pair([v.name, domain[0] as number])] : [];
  });
  return { laid, derived: left, breaks: null };
}
