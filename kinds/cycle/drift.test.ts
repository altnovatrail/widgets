// Two clocks that part: the wrong one's times by the minutes it gains or loses in an hour, the hops
// of both and the hours they go, a time supposed, the goals and the hours each counts, what a scene
// is refused for, and what the schema takes of it.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { timeText } from "./dial.ts";
import { type DriftClock, driftTime, maxDrift, maxDriftHours } from "./drift.ts";
import { type DriftState, driftHours, driftSupposed } from "./driftPlay.ts";
import { type DriftScene, maxApart } from "./driftScene.ts";
import { cycle } from "./index.ts";
import { type Move, onDial, onDrift, type State } from "./kind.ts";
import { parts } from "./parts.ts";
import { cycleSchema, schemaId, version } from "./schema.ts";

const both = { hop: {}, suppose: {} };
const drift = (more: object = {}, rest: object = {}) => ({
  drift: { face: "numbers", start: "11:00", gains: 10, ...more },
  operations: { hop: {} },
  ...rest,
});
const losing = (rest: object = {}) => ({
  drift: { face: "numbers", start: "8:00", loses: 5 },
  operations: both,
  ...rest,
});

const read = (input: unknown): DriftScene => {
  const r = cycle.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  if (!onDrift(r.scene)) throw new Error("no clocks that part, where these tests read them");
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = cycle.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: DriftScene, ...moves: Move[]): State =>
  moves.reduce((s: State, move) => {
    const played = cycle.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, cycle.start(scene));

const refusal = (scene: DriftScene, state: unknown, move: unknown) => {
  const played = cycle.play(scene, state as State, move as Move, at);
  return played.ok ? null : played.reason;
};

const proofOf = (input: unknown) => proofJson(prove(cycle, input, "0"));
const statesOf = (input: unknown): number => {
  const graph = stateGraph(cycle, input, "0");
  if (!graph.ok) throw new Error("no graph");
  return graph.graph.nodes.length;
};

describe("the times of two clocks that part", () => {
  const shows = (input: object, clock: DriftClock, hours: number) =>
    timeText(driftTime(read(input).drift, clock, hours));

  test("go on an hour each hour, the wrong one by its minutes more or less, round past 12", () => {
    expect([0, 1, 5].map((hours) => shows(drift(), "right", hours))).toEqual([
      "11:00",
      "12:00",
      "4:00",
    ]);
    expect([0, 1, 5].map((hours) => shows(drift(), "wrong", hours))).toEqual([
      "11:00",
      "12:10",
      "4:50",
    ]);
    expect([1, 4, 12].map((hours) => shows(losing(), "wrong", hours))).toEqual([
      "8:55",
      "11:40",
      "7:00",
    ]);
    // The clock that gains three minutes in an hour, by single minutes.
    expect(shows(drift({ start: "10:00", gains: 3 }), "wrong", 4)).toBe("2:12");
  });

  test("are of a scene of its own mode, whose clocks and lines are its parts", () => {
    const scene = read(drift({ within: 2 }));
    expect(onDial(scene)).toBe(false);
    expect(parts(scene).map((part) => part.id)).toEqual([
      "right",
      "right-short",
      "right-long",
      "wrong",
      "wrong-short",
      "wrong-long",
      "line-0",
      "line-1",
      "line-2",
      "back",
      "on",
    ]);
    expect(parts(read({ drift: drift().drift })).map((part) => part.id)).not.toContain("on");
  });
});

describe("the moves", () => {
  test("hop both clocks by whole hours, to the table's last line and back to the start", () => {
    const scene = read(drift({ within: 7 }));
    const hop = (by: number): Move => ({ hop: { by } });
    expect(play(scene, hop(5), hop(-2))).toEqual({ hops: 3 });
    expect(refusal(scene, { hops: 7 }, hop(1))).toBe("too-far");
    expect(refusal(scene, { hops: 0 }, hop(-1))).toBe("before-start");
    expect(refusal(scene, { hops: 0 }, hop(0))).toBe("not-a-move");
    expect(refusal(scene, { hops: 0 }, { suppose: { by: 1, time: "12:00" } })).toBe(
      "op-not-in-scene",
    );
    expect(refusal(scene, { hops: 0 }, { choose: "wrong" })).toBe("op-not-in-scene");
    // A state of another hand counts from the start.
    for (const state of [null, {}, { hops: 8 }, { hops: -1 }, { hops: "3" }]) {
      expect(driftHours(scene, state), JSON.stringify(state)).toBe(0);
    }
  });

  test("suppose the wrong clock at a time counted from the start, which the next hop takes away", () => {
    const scene = read(losing({ goal: { "wrong-at": { time: "12:00" } } }));
    const suppose = (by: number, time: string): Move => ({ suppose: { by, time } });
    const laid = play(scene, { hop: { by: 2 } }, suppose(4, "12:20"));
    expect(laid).toEqual({ hops: 4, supposed: "12:20" });
    expect(cycle.meets(scene, laid)).toBe(false);
    // The true time, supposed, is a fork's option too and meets nothing.
    expect(cycle.meets(scene, play(scene, suppose(4, "11:40")))).toBe(false);
    const gone = play(scene, suppose(3, "12:20"), { hop: { by: 1 } });
    expect(gone).toEqual({ hops: 4, supposed: null });
    expect(cycle.meets(scene, gone)).toBe(true);
    expect(refusal(scene, laid, suppose(-1, "7:00"))).toBe("before-start");
    expect(refusal(scene, laid, suppose(13, "7:00"))).toBe("too-far");
    expect(refusal(scene, laid, { suppose: { by: 4, time: "24:00" } })).toBe("not-a-move");
    expect(refusal(scene, laid, { suppose: { by: 4 } })).toBe("not-a-move");
    expect(driftSupposed(scene, { hops: 4, supposed: "noon" })).toBeNull();
  });
});

describe("a goal", () => {
  const goals: readonly (readonly [string, object, unknown, number])[] = [
    ["the wrong clock's time", drift({}, { goal: { "wrong-at": { time: "4:00" } } }), [4, 50], 5],
    ["the right time", drift({}, { goal: { "right-at": { time: "4:50" } } }), [4, 0], 5],
    ["the hours they part in", drift({}, { goal: { apart: { minutes: 50 } } }), 5, 5],
    ["a clock that falls behind", losing({ goal: { "wrong-at": { time: "12:00" } } }), [11, 40], 4],
    ["the hours of a whole turn", losing({ goal: { apart: { minutes: 60 } } }), 12, 12],
  ];
  test.each(goals)("asks %s, met at the hours it counts alone", (_, input, key, hours) => {
    const scene = read(input);
    expect(scene.hours).toBe(hours);
    expect(proofOf(input)).toMatchObject({ key, witness: { hours } });
    for (let hops = 0; hops <= maxDriftHours; hops++) {
      const state: DriftState = scene.supposes ? { hops, supposed: null } : { hops };
      expect(cycle.meets(scene, state), String(hops)).toBe(hops === hours);
    }
  });

  test("has a graph of an hour a state, with no supposition in it", () => {
    expect(statesOf(losing({ goal: { apart: { minutes: 20 } } }))).toBe(maxDriftHours + 1);
  });

  test("is refused where no hour of the table answers it", () => {
    const paths = (input: object) => errorsOf(input).map((error) => error.path);
    expect(paths(drift({}, { goal: { "wrong-at": { time: "4:10" } } }))).toEqual([
      "/goal/wrong-at/time",
    ]);
    expect(paths(drift({ within: 3 }, { goal: { "wrong-at": { time: "4:00" } } }))).toEqual([
      "/goal/wrong-at/time",
    ]);
    expect(paths(drift({}, { goal: { "right-at": { time: "4:51" } } }))).toEqual([
      "/goal/right-at/time",
    ]);
    expect(paths(drift({}, { goal: { apart: { minutes: 55 } } }))).toEqual(["/goal/apart/minutes"]);
    expect(paths(drift({}, { goal: {} }))).toEqual(["/goal"]);
    expect(
      paths(drift({}, { goal: { apart: { minutes: 10 }, "wrong-at": { time: "4:00" } } })),
    ).toEqual(["/goal"]);
  });
});

describe("a scene", () => {
  test("is refused what two clocks that part are not", () => {
    const paths = (input: object) => errorsOf(input).map((error) => error.path);
    expect(paths(drift({ gains: 21 }))).toEqual(["/drift/gains"]);
    expect(paths(drift({ gains: 0 }))).toEqual(["/drift/gains"]);
    expect(paths(drift({ loses: 5 }))).toEqual(["/drift"]);
    expect(paths({ drift: { face: "numbers", start: "11:00" } })).toEqual(["/drift"]);
    expect(paths(drift({ within: 13 }))).toEqual(["/drift/within"]);
    expect(paths(drift({ start: "13:00" }))).toEqual(["/drift/start"]);
    expect(paths(drift({ face: "roman" }))).toEqual(["/drift/face"]);
    expect(paths({ ...drift(), operations: { suppose: {} } })).toEqual(["/operations/suppose"]);
    expect(paths({ ...drift(), operations: { choose: {} } })).toEqual(["/operations/choose"]);
    expect(paths({ ...drift(), operations: { hop: { week: true } } })).toEqual([
      "/operations/hop/week",
    ]);
    expect(paths({ ...drift(), drift: "11:00" })).toEqual(["/drift"]);
    expect(paths({ ...drift(), wheel: {} }).length).toBeGreaterThan(0);
  });
});

describe("the schema", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cycleSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  const moveValid = ajv.compile({ $ref: `${schemaId(version)}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schemaId(version)}#/$defs/state` });

  test("takes every scene the kind reads, and refuses what no kind's scene is", () => {
    const taken = [
      drift(),
      drift({ gains: maxDrift, within: 1 }),
      losing({ goal: { "right-at": { time: "11:40" } } }),
      losing({ goal: { apart: { minutes: 60 } } }),
      { drift: drift().drift },
    ];
    for (const scene of taken) {
      expect(errorsOf(scene), JSON.stringify(scene)).toEqual([]);
      expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(true);
    }
    const refused = [
      drift({ gains: maxDrift + 1 }),
      drift({ loses: 5 }),
      { drift: { face: "numbers", start: "11:00" } },
      drift({ within: maxDriftHours + 1 }),
      { ...drift(), operations: { suppose: {} } },
      { ...drift(), operations: { begin: {} } },
      drift({}, { goal: { apart: { minutes: maxApart + 1 } } }),
      drift({}, { goal: { which: { time: "4:00" } } }),
      drift({}, { page: {} }),
    ];
    for (const scene of refused) {
      expect(errorsOf(scene), JSON.stringify(scene)).not.toEqual([]);
      expect(sceneValid(scene), JSON.stringify(scene)).toBe(false);
    }
  });

  test("takes the moves and the states of the two, and no others", () => {
    for (const move of [{ hop: { by: 1 } }, { suppose: { by: 4, time: "11:55" } }])
      expect(moveValid(move), JSON.stringify(move)).toBe(true);
    for (const move of [
      { suppose: { by: 4 } },
      { suppose: { by: 4, time: "0:55" } },
      { suppose: { by: 13, time: "11:55" } },
      { suppose: { time: "11:55" } },
    ])
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    for (const state of [{ hops: 0 }, { hops: 12, supposed: null }, { hops: 4, supposed: "11:55" }])
      expect(stateValid(state), JSON.stringify(state)).toBe(true);
    for (const state of [
      { hops: 4, supposed: "24:00" },
      { hops: 4, supposed: 5, more: 1 },
    ])
      expect(stateValid(state), JSON.stringify(state)).toBe(false);
  });
});
