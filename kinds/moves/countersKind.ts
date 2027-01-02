// How beads of three colours are played: two of two colours go and one or two of the third come, and
// under each gap its rest is written, a tap each. What the kind asks of a mode of its own file.
import { isObject } from "../../cores/json.js";
import type { Json } from "../../cores/kind.js";
import { aloneIn, type Counts, change, gapOf, gaps, restOf, stepOf } from "./counters.js";
import {
  type Changed,
  type CountersScene,
  changeBeads,
  countsAt,
  maxBeads,
  type Rest,
  readChanged,
} from "./countersScene.js";
import { colorPart } from "./parts.js";
import { laidOf, type Move, type Rules, refuse, type State } from "./state.js";

/** The rest written under each gap; null for none yet. */
export type Written = readonly (number | null)[];

const NOTHING: Written = gaps.map(() => null);

/** How many beads of each colour there are at a state; from outside, what is no such is the start. */
export function beadsOf({ counters }: CountersScene, state: State): Counts {
  const beads: unknown = isObject(state) ? state.beads : undefined;
  if (!isObject(beads)) return countsAt(counters);
  const counts = counters.colors.map(({ color }) => {
    const n = beads[color];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= maxBeads ? n : -1;
  });
  return counts.includes(-1) ? countsAt(counters) : counts;
}

/** The rests written at a state; from outside, what is no rest counts as none. */
export function writtenOf({ counters }: CountersScene, state: State): Written {
  const rests: unknown = isObject(state) ? state.rests : undefined;
  if (!Array.isArray(rests)) return NOTHING;
  const most = stepOf(counters.gives);
  return gaps.map((_, i) => {
    const n: unknown = rests[i];
    return typeof n === "number" && Number.isInteger(n) && n >= 0 && n < most ? n : null;
  });
}

/** A state of beads: the rests only where the scene plays them, the ways laid where it tells two. */
export const beadsState = (
  scene: CountersScene,
  counts: Counts,
  written: Written,
  laid: readonly string[],
): State => ({
  beads: Object.fromEntries(
    scene.counters.colors.map(({ color }, i) => [color, counts[i] as number]),
  ),
  ...(scene.moves.includes("rest") ? { rests: written } : {}),
  ...(scene.ways === null ? {} : { laid }),
});

/** The colours of two places of the scene. */
const named = ({ counters }: CountersScene, [a, b]: readonly [number, number]): Changed => [
  counters.colors[a]?.color as Changed[0],
  counters.colors[b]?.color as Changed[1],
];

function readRest(value: unknown, most: number): Rest | undefined {
  if (!isObject(value) || Object.keys(value).length !== 2) return undefined;
  const { gap, is } = value;
  const within = (n: unknown, least: number, top: number): n is number =>
    typeof n === "number" && Number.isInteger(n) && n >= least && n <= top;
  return within(gap, 1, gaps.length) && within(is, 0, most - 1) ? { gap, is } : undefined;
}

export const countersRules: Rules<CountersScene> = {
  start: (scene) => beadsState(scene, countsAt(scene.counters), NOTHING, []),

  play(scene, state, move) {
    const laid = laidOf(scene, state);
    const counts = beadsOf(scene, state);
    if (Object.hasOwn(move, "rest")) {
      const rest = readRest(move.rest, stepOf(scene.counters.gives));
      if (rest === undefined) return refuse("not-a-move");
      if (!scene.moves.includes("rest")) return refuse("op-not-in-scene");
      const written = writtenOf(scene, state);
      if (written[rest.gap - 1] === rest.is) return refuse("same");
      const now = written.map((n, i) => (i === rest.gap - 1 ? rest.is : n));
      return { ok: true, state: beadsState(scene, counts, now, laid) };
    }
    const two = readChanged(move);
    if (two === undefined) return refuse("not-a-move");
    if (!scene.moves.includes("change")) return refuse("op-not-in-scene");
    const after = changeBeads(scene.counters, counts, two);
    // The rests written were those of the gaps before.
    return typeof after === "string"
      ? refuse(after)
      : { ok: true, state: beadsState(scene, after, NOTHING, laid) };
  },

  moves(scene, state) {
    const counts = beadsOf(scene, state);
    const { gives } = scene.counters;
    const taken = gaps.filter((two) => typeof change(counts, two, gives) !== "string");
    const written = writtenOf(scene, state);
    const all: readonly Move[] = gaps.flatMap((_, i) =>
      Array.from({ length: stepOf(gives) }, (_, is) => ({ rest: { gap: i + 1, is } })).filter(
        ({ rest }) => written[i] !== rest.is,
      ),
    );
    return [
      ...(scene.moves.includes("change")
        ? taken.map((two): Move => ({ change: named(scene, two) }))
        : []),
      ...(scene.moves.includes("rest") ? all : []),
    ];
  },

  meets(scene, state) {
    const { goal, counters } = scene;
    const counts = beadsOf(scene, state);
    if (goal === null) return false;
    if (goal.asks === "beads") return goal.counts.every((n, i) => n === counts[i]);
    if (goal.asks === "rests") {
      const written = writtenOf(scene, state);
      return gaps.every((two, i) => written[i] === restOf(counts, two, counters.gives));
    }
    const alone = aloneIn(counts);
    if (goal.asks === "which") return alone !== undefined;
    return alone !== undefined && (goal.color === null || goal.color === alone);
  },

  asks(scene) {
    const { goal, counters } = scene;
    if (goal?.asks !== "which") return { key: "fewest" };
    const counts = countsAt(counters);
    const color = (place: number) => counters.colors[place]?.color as string;
    const ways = [...goal.can].map(([place, way]): [string, Json] => [
      color(place),
      way.map((two) => ({ change: named(scene, two) as readonly string[] })),
    ]);
    return {
      key: "parts",
      parts: [...goal.can.keys()].map((place) => colorPart(color(place))),
      witness: {
        gaps: gaps.map((two) => gapOf(counts, two)),
        ways: Object.fromEntries(ways),
      },
    };
  },
};
