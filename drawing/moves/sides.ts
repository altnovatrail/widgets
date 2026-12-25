// Who of those alike stands where, on a river and in a row of things turned over, worked out with no
// DOM. A state counts them alone, since which of two rabbits went over changes nothing of what can
// come; the panel shows each, so a child must see the one tapped go and the others stay. So the
// panel remembers which ones each of its moves took, and walks from the state the trail starts at
// through its moves; a move of another hand — the tutor's, a lesson's step, a way told — takes the
// first of those alike.
import type { Aboard, Bank } from "../../kinds/moves/boat.js";
import { laidOf, type Move, type State, standingOf, upOf } from "../../kinds/moves/kind.js";
import { ridersOf } from "../../kinds/moves/parts.js";
import type { BoatScene, Scene, ThingsScene } from "../../kinds/moves/scene.js";
import type { Turned } from "../../kinds/moves/things.js";
import type { Seen } from "./rows.js";

/** A scene of things that each stand on one of two sides: riders on a bank, things of a row. */
export type SidesScene = BoatScene | ThingsScene;

export const onSides = (scene: Scene): scene is SidesScene =>
  scene.mode === "boat" || scene.mode === "things";

/** Whether each rider is on the far bank, or each thing of the row stands up, in their order. */
export type Sides = readonly boolean[];

/** Those a move of the learner's took, by their places in that order; none for another's move. */
export type Picks = readonly (readonly number[] | undefined)[];

/** Where all stand once a move is made, and those it took; none took for the first. */
export interface Stage {
  readonly sides: Sides;
  /** The bank the boat stands at; of things, no bank. */
  readonly boat: Bank | null;
  readonly took: readonly number[];
}

/** Where each stands at a state no move led to: the first of those alike are the ones over. */
export function sidesAt(scene: SidesScene, state: State): Stage {
  if (scene.mode === "boat") {
    const { far, boat } = standingOf(scene, state);
    const seen = far.map(() => 0);
    const sides = ridersOf(scene).map(({ sort }) => {
      seen[sort] = (seen[sort] as number) + 1;
      return (seen[sort] as number) <= (far[sort] as number);
    });
    return { sides, boat, took: [] };
  }
  const { count, up } = scene.things;
  const now = upOf(scene, state);
  const sides = Array.from({ length: count }, (_, i) =>
    now === up.length ? up.includes(i + 1) : i < now,
  );
  return { sides, boat: null, took: [] };
}

/** What a move asks for, of each place: how many of those alike it belongs with, and its share. */
type Wants = { readonly of: (place: number) => string | null; readonly count: Map<string, number> };

/** How many a move takes, each place under the name of those alike it may be taken from. */
function wantsOf(scene: SidesScene, { sides, boat }: Stage, move: Move): Wants | undefined {
  if (scene.mode === "boat") {
    if (!("cross" in move)) return undefined;
    const aboard: Aboard = move.cross;
    const riders = ridersOf(scene);
    const id = (place: number) => scene.boat.riders[riders[place]?.sort as number]?.id as string;
    return {
      of: (place) => (sides[place] === (boat === "far") ? id(place) : null),
      count: new Map(Object.entries(aboard)),
    };
  }
  if (!("turn" in move)) return undefined;
  const turned: Turned = move.turn;
  return {
    of: (place) => (sides[place] ? "up" : "down"),
    count: new Map([
      ["up", turned.up],
      ["down", turned.down],
    ]),
  };
}

/** Whether those picked are just what a move asks for. */
function fits({ of, count }: Wants, picked: readonly number[]): boolean {
  const left = new Map(count);
  for (const place of picked) {
    const name = of(place);
    if (name === null) return false;
    left.set(name, (left.get(name) ?? 0) - 1);
  }
  return [...left.values()].every((n) => n === 0);
}

/**
 * Those a move takes from where all stand: the ones picked for it where they are what it asks for,
 * else the first of each kind of those alike, any of `held` before the others.
 */
export function takenBy(
  scene: SidesScene,
  stage: Stage,
  move: Move,
  picked?: readonly number[],
  held: readonly number[] = [],
): readonly number[] {
  const wants = wantsOf(scene, stage, move);
  if (wants === undefined) return [];
  if (picked !== undefined && fits(wants, picked)) return picked;
  const left = new Map(wants.count);
  const places = stage.sides.map((_, i) => i);
  const taken = [...held, ...places.filter((i) => !held.includes(i))].filter((place) => {
    const name = wants.of(place);
    const some = name === null ? 0 : (left.get(name) ?? 0);
    if (some > 0) left.set(name as string, some - 1);
    return some > 0;
  });
  return taken.sort((a, b) => a - b);
}

/** Where all stand after each of some moves, the stage before them first. */
export function walk(
  scene: SidesScene,
  from: Stage,
  moves: readonly Move[],
  picks: Picks = [],
): readonly Stage[] {
  const stages = [from];
  moves.forEach((move, i) => {
    const before = stages.at(-1) as Stage;
    const took = takenBy(scene, before, move, picks[i]);
    stages.push({
      sides: before.sides.map((side, place) => (took.includes(place) ? !side : side)),
      boat: before.boat === null ? null : before.boat === "near" ? "far" : "near",
      took,
    });
  });
  return stages;
}

/** The moves of a trail that take riders over or turn things. */
export const sideMoves = ({ trail }: Pick<Seen, "trail">): readonly Move[] =>
  (trail?.moves ?? []).map(({ move }) => move).filter((move) => !("lay" in move));

/** Where all stood at each line of the learner's own log, the state it starts from first. */
export const madeStages = (
  scene: SidesScene,
  seen: Pick<Seen, "state" | "trail">,
  picks: Picks,
): readonly Stage[] =>
  walk(scene, sidesAt(scene, seen.trail?.from ?? seen.state), sideMoves(seen), picks);

/** Where all stand at each line of a way told, from the scene's start. */
export function wayStages(scene: SidesScene, way: string): readonly Stage[] {
  const start = sidesAt(scene, {});
  if (scene.mode === "boat") {
    const told = scene.ways?.find(({ id }) => id === way);
    return walk(
      scene,
      start,
      (told?.moves ?? []).map((cross) => ({ cross })),
    );
  }
  const told = scene.ways?.find(({ id }) => id === way);
  return walk(
    scene,
    start,
    (told?.moves ?? []).map((turn) => ({ turn })),
  );
}

/** The lines the picture stands at the end of: the last way laid, or the learner's own moves. */
export function stagesNow(
  scene: SidesScene,
  seen: Pick<Seen, "state" | "trail">,
  picks: Picks,
): readonly Stage[] {
  const way = scene.ways === null ? undefined : laidOf(scene, seen.state).at(-1);
  if (way !== undefined) return wayStages(scene, way);
  return scene.ways === null
    ? madeStages(scene, seen, picks)
    : [sidesAt(scene, seen.trail?.from ?? {})];
}

/** The move those picked make from where all stand. */
export function moveOf(scene: SidesScene, stage: Stage, picked: readonly number[]): Move {
  if (scene.mode === "things") {
    const up = picked.filter((place) => stage.sides[place]).length;
    return { turn: { up, down: picked.length - up } };
  }
  const riders = ridersOf(scene);
  const cross = scene.boat.riders.map(({ id }, sort) => {
    return [id, picked.filter((place) => riders[place]?.sort === sort).length] as const;
  });
  return { cross: Object.fromEntries(cross.filter(([, count]) => count > 0)) };
}
