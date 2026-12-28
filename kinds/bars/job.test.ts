// The mode of a job of bars: what its reading refuses and why, each on a scene of the tests' own;
// the key against a sum of the shares of each hour in fractions; the cuts, the hours, their
// refusals and what a state from outside reads as; the parts done and undone; the graph's count of
// states and its work; and the parts with what a step hides of them.
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import {
  cutOf,
  doneAfter,
  hoursOf,
  hoursSupposed,
  type JobScene,
  type JobState,
  maxTogether,
} from "./job.ts";
import { type AnyMove, type AnyState, isJob } from "./modes.ts";
import { offered, parts } from "./parts.ts";

type Json = Record<string, unknown>;

const one = (alone: number, more: Json = {}) => ({ label: `Pump ${alone}`, alone, ...more });
const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));
const rate = (into: number, worker?: number): Json => ({ goal: { rate: { into, worker } } });

/** The key with members of its job in place of its own, and of its root. */
const withJob = (members: Json, root: Json = {}): Json =>
  JSON.parse(
    JSON.stringify({
      job: { workers: [one(4), one(12)], ...members },
      operations: { slice: { into: [4, 8, 12, 16] }, hour: {} },
      goal: { together: {} },
      ...root,
    }),
  ) as Json;
const cuts = (...into: number[]): Json => ({ operations: { slice: { into }, hour: {} } });

function read(scene: unknown): JobScene {
  const done = bars.read(scene);
  if (!done.ok || !isJob(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const plays = (scene: JobScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

describe("a scene of a job is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["that is no object", { job: 5 }, "/job", /object/],
    ["with none who do it", withJob({ workers: undefined }), "/job", /"workers" is missing/],
    ["with one who does it", withJob({ workers: [one(4)] }), "/job/workers", /2 to 3/],
    ["with one who is no object", withJob({ workers: [one(4), 1] }), "/job/workers/1", /object/],
    [
      "with a name longer than its line",
      withJob({ workers: [one(4), { label: "Seventeen letters", alone: 12 }] }),
      "/job/workers/1/label",
      /1 to 16/,
    ],
    [
      "with an hour alone",
      withJob({ workers: [one(4), one(1)] }),
      "/job/workers/1/alone",
      /2 to 24/,
    ],
    [
      "with a start at once told as late",
      withJob({ workers: [one(4), one(12, { late: 0 })] }),
      "/job/workers/1/late",
      /1 to 23/,
    ],
    [
      "with one who undoes told as none",
      withJob({ workers: [one(4), one(12, { drains: false })] }),
      "/job/workers/1/drains",
      /true/,
    ],
    [
      "with two who undo",
      withJob({ workers: [one(4), one(12, { drains: true }), one(6, { drains: true })] }),
      "/job/workers",
      /one at most/,
    ],
    [
      "with times that go into no small number of parts",
      withJob({ workers: [one(5), one(8)] }),
      "/job/workers",
      /36 at most/,
    ],
    [
      "with a job done past a whole hour",
      withJob({ workers: [one(2), one(3)] }),
      "/job/workers",
      /a whole time/,
    ],
    [
      "with one who undoes more than is done",
      withJob({ workers: [one(12), one(4, { drains: true })] }),
      "/job/workers",
      /never below nothing/,
    ],
    [
      "with a job done before the last one starts",
      withJob({ workers: [one(4), one(12, { late: 4 })] }),
      "/job/workers",
      /everyone at work/,
    ],
    [
      "with no one who starts at once",
      withJob({ workers: [one(4, { late: 2 }), one(12, { late: 2 })] }),
      "/job/workers",
      /starts at once/,
    ],
    [
      "with a colour the strips have not",
      withJob({ workers: [one(4, { color: "pink" }), one(12)] }),
      "/job/workers/0/color",
      /one of red, blue/,
    ],
    [
      "with a colour of one alone",
      withJob({ workers: [one(4, { color: "blue" }), one(12)] }),
      "/job/workers",
      /a colour of its own/,
    ],
    [
      "with one colour of two",
      withJob({ workers: [one(4, { color: "blue" }), one(12, { color: "blue" })] }),
      "/job/workers",
      /a colour of its own/,
    ],
    [
      "with a colour of one who undoes",
      withJob({
        workers: [one(4, { color: "blue" }), one(12, { color: "red", drains: true })],
      }),
      "/job/workers/1/color",
      /no colour of one who undoes/,
    ],
    ["with a time in weeks", withJob({ unit: "week" }), "/job/unit", /one of hour/],
    ["with a cut of its own beside slice", withJob({ into: 12 }), "/job/into", /beside slice/],
    [
      "with a cut of its own of no whole parts",
      withJob({ into: 8 }, { operations: { hour: {} } }),
      "/job/into",
      /multiple of 12/,
    ],
    ["with one cut to choose from", withJob({}, cuts(12)), "/operations/slice/into", /2 to 6/],
    ["with cuts out of order", withJob({}, cuts(12, 8)), "/operations/slice/into/1", /least up/],
    ["with a cut twice", withJob({}, cuts(12, 12)), "/operations/slice/into/1", /least up/],
    ["with a cut too thin", withJob({}, cuts(12, 37)), "/operations/slice/into/1", /2 to 36/],
    [
      "with no cut that serves",
      withJob({}, cuts(4, 8)),
      "/operations/slice/into",
      /multiple of 12/,
    ],
    [
      "with hours on a strip never cut",
      withJob({}, { operations: { hour: {} } }),
      "/operations/hour",
      /a cut beside it/,
    ],
    [
      "with a supposition where parts are asked",
      withJob({ into: 12 }, { operations: { suppose: {} }, ...rate(12) }),
      "/operations/suppose",
      /together beside it/,
    ],
    ["with two goals", withJob({}, { goal: { together: {}, rate: {} } }), "/goal", /one goal/],
    ["with no goal in it", withJob({}, { goal: {} }), "/goal", /one goal/],
    ["with parts of one it lacks", withJob({}, rate(12, 3)), "/goal/rate/worker", /1 to 2/],
    ["with parts of no whole number", withJob({}, rate(8)), "/goal/rate/into", /multiple of 12/],
    ["with parts of a cut it lacks", withJob({}, rate(24)), "/goal/rate/into", /the scene has/],
    [
      "with parts of a cut other than its own",
      withJob({ into: 12 }, { operations: undefined, ...rate(24) }),
      "/goal/rate/into",
      /the scene has/,
    ],
    [
      "with options none of which answers",
      withJob({ options: pills(4, 8) }),
      "/job/options",
      /the answer/,
    ],
    [
      "with an operation of another mode",
      withJob({}, { operations: { cut: {} } }),
      "/operations/cut",
      /no/,
    ],
  ])("%s", (_name, scene, path, message) => {
    const done = bars.read(scene);
    expect(done.ok).toBe(false);
    const errors = done.ok ? [] : done.errors;
    expect(errors.find((e) => e.path === path)?.message).toMatch(message);
  });
});

describe("the key of a job", () => {
  test("is that of the shares of each hour summed", { timeout: 60_000 }, () => {
    let [asked, apart] = [0, 0];
    // The whole in 720 720 grains, of which every time from 2 to 16 takes a whole number an hour.
    const grains = 720_720;
    const times = [2, 3, 4, 5, 6, 8, 9, 10, 12, 15];
    const others = [{}, { late: 1 }, { late: 3 }, { drains: true }, { drains: true, late: 2 }];
    for (const a of times) {
      for (const b of times) {
        for (const more of others as { late?: number; drains?: true }[]) {
          let [filled, hour] = [0, 0];
          while (filled < grains && filled >= 0 && hour < maxTogether) {
            hour += 1;
            filled += grains / a;
            if (hour > (more.late ?? 0)) filled += ((more.drains ? -1 : 1) * grains) / b;
          }
          const comes = filled === grains && hour > (more.late ?? 0);
          const done = bars.read(
            withJob({ workers: [one(a), one(b, more)] }, { operations: undefined }),
          );
          if (!done.ok) {
            expect(comes && done.errors[0]?.message.startsWith("a job done")).toBe(false);
            apart += 1;
            continue;
          }
          expect(comes).toBe(true);
          expect((done.scene as JobScene).answer).toBe(hour);
          asked += 1;
        }
      }
    }
    expect(asked).toBeGreaterThan(40);
    expect(apart).toBeGreaterThan(100);
  });

  test("is the time together, or the parts one does in an hour, or all of them", () => {
    const witness = { into: 12, each: [3, 1], time: 3 };
    const keyOf = (goal: Json) => prove(bars, withJob({}, goal), "0");
    expect(keyOf({})).toMatchObject({ key: 3, witness });
    expect(keyOf(rate(12, 1))).toMatchObject({ key: 3, witness });
    expect(keyOf(rate(12, 2))).toMatchObject({ key: 1, witness });
    expect(keyOf(rate(12))).toMatchObject({ key: 4, witness });
    const drain = withJob({ workers: [one(4), one(12, { drains: true })] }, rate(12));
    expect(prove(bars, drain, "0")).toMatchObject({ key: 2 });
    drain.goal = { rate: { into: 12, worker: 2 } };
    expect(prove(bars, drain, "0")).toMatchObject({ key: 1 });
  });
});

describe("a move on a job", () => {
  const scene = read(
    withJob(
      { options: pills(3, 8) },
      { operations: { slice: { into: [4, 8, 12, 16] }, hour: {}, suppose: {} } },
    ),
  );

  test.each<[string, unknown[], string]>([
    ["a cut it lacks", [{ slice: 6 }], "no-cut"],
    ["a cut by a word", [{ slice: "12" }], "not-a-move"],
    ["an hour before a cut", [{ hour: 1 }], "not-cut"],
    ["an hour of thirds of a part", [{ slice: 8 }, { hour: 1 }], "not-whole-2"],
    ["no hour", [{ slice: 12 }, { hour: 0 }], "not-a-move"],
    ["half an hour", [{ slice: 12 }, { hour: 0.5 }], "not-a-move"],
    ["hours past any job", [{ slice: 12 }, { hour: 25 }], "not-a-move"],
    ["an hour before the start", [{ slice: 12 }, { hour: -1 }], "not-begun"],
    ["an hour past the end", [{ slice: 12 }, { hour: 3 }, { hour: 1 }], "all-done"],
    ["two moves at once", [{ slice: 12, hour: 1 }], "not-a-move"],
    ["a move of no name", [{ turn: 1 }], "not-a-move"],
    ["a tap on a strip of amounts", [{ write: 5 }], "op-not-in-scene"],
    ["an option it lacks", [{ choose: "9" }], "no-option"],
    ["nothing supposed", [{ suppose: {} }], "not-a-move"],
    ["a time below one supposed", [{ suppose: { asked: 0 } }], "not-a-move"],
    ["an equal part supposed", [{ suppose: { unit: 1 } }], "not-in-scene"],
  ])("%s is refused", (_name, moves, reason) => {
    expect(plays(scene, ...moves)).toBe(reason);
  });

  test("whose first does no whole number of parts says that it is the first", () => {
    const other = read(withJob({ workers: [one(12), one(4)] }));
    expect(plays(other, { slice: 8 }, { hour: 1 })).toBe("not-whole-1");
  });

  test("cuts the strip and makes it whole again, the hours counted anew", () => {
    expect(bars.start(scene)).toEqual({ cut: null, hours: 0, supposed: null, chosen: null });
    expect(plays(scene, { slice: 12 }, { hour: 2 }, { slice: 16 })).toMatchObject({
      cut: 16,
      hours: 0,
    });
    expect(plays(scene, { slice: 12 }, { hour: 2 }, { slice: 12 })).toMatchObject({
      cut: null,
      hours: 0,
    });
  });

  test("meets the time by the hours, the parts of an hour by the cut, either by the option", () => {
    const met = [1, 2, 3].filter((n) =>
      bars.meets(scene, plays(scene, { slice: 12 }, { hour: n }) as JobState),
    );
    expect(met).toEqual([3]);
    const wrong = plays(scene, { slice: 12 }, { hour: 3 }, { choose: "8" }) as JobState;
    expect(bars.meets(scene, wrong)).toBe(false);
    expect(bars.meets(scene, plays(scene, { choose: "3" }) as JobState)).toBe(true);
    const both = read(withJob({}, rate(12)));
    expect(bars.meets(both, plays(both, { slice: 12 }) as JobState)).toBe(true);
    expect(bars.meets(both, plays(both, { slice: 8 }) as JobState)).toBe(false);
    const told = read(withJob({ into: 12 }, { operations: undefined, ...rate(12) }));
    expect(bars.meets(told, {})).toBe(false);
  });

  test("lets hours supposed go, which meet nothing", () => {
    const tried = plays(scene, { slice: 12 }, { hour: 1 }, { suppose: { asked: 3 } }) as JobState;
    expect(tried).toEqual({ cut: 12, hours: 1, supposed: { asked: 3 }, chosen: null });
    expect([hoursSupposed(scene, tried), bars.meets(scene, tried)]).toEqual([3, false]);
    expect(plays(scene, { suppose: { asked: 3 } }, { choose: "3" })).toMatchObject({
      supposed: null,
      chosen: "3",
    });
  });

  test("is refused on a scene that does not play it, and a scene with no goal asks nothing", () => {
    const still = read(withJob({}, { operations: undefined, goal: undefined }));
    expect([bars.start(still), bars.moves(still, {})]).toEqual([{}, []]);
    expect([bars.meets(still, {}), bars.asks?.(still)]).toEqual([false, { key: "fewest" }]);
    for (const move of [{ slice: 12 }, { hour: 1 }, { suppose: { asked: 2 } }, { choose: "3" }]) {
      expect(plays(still, move)).toBe("op-not-in-scene");
    }
  });

  test("reads from outside what the moves reach alone", () => {
    for (const state of [null, {}, { cut: 6 }, { cut: "12" }]) {
      expect(cutOf(scene, state as JobState)).toBeNull();
    }
    for (const state of [
      { cut: null, hours: 2 },
      { cut: 8, hours: 2 },
      { cut: 12, hours: 4 },
      { cut: 12, hours: -1 },
      { cut: 12, hours: 1.5 },
    ]) {
      expect(hoursOf(scene, state)).toBe(0);
    }
    for (const supposed of [3, { asked: 0 }, { asked: 10_001 }, { unit: 3 }, null]) {
      expect(hoursSupposed(scene, { supposed } as unknown as JobState)).toBeNull();
    }
  });

  test("makes a graph of a state for each hour of a cut that serves, within the kind's limits", () => {
    // The longest job, 24 hours, with the most cuts that serve and the most options.
    const longest = withJob(
      { workers: [one(18), one(18), one(9, { drains: true })], options: pills(1, 2, 3, 4, 5, 6) },
      { ...cuts(2, 3, 9, 12, 18, 36), goal: undefined },
    );
    expect(bars.read(longest).ok).toBe(false);
    const slow = withJob(
      { workers: [one(12), one(24, { drains: true })], options: pills(24, 2, 3, 4, 5, 6) },
      cuts(2, 3, 4, 5, 6, 24),
    );
    const graph = stateGraph(bars, slow, "0");
    if (!graph.ok) throw new Error("no graph");
    expect(read(slow).time).toBe(24);
    expect(graph.graph.nodes.length).toBe((1 + 5 + 25) * 7);
    expect(graph.graph.nodes.length).toBeLessThan(limit);
    expect(graph.graph.work).toBeLessThan(workLimit / 10);
  });
});

describe("the parts done of a job", () => {
  const told = (scene: Json, hours: number, into: number, most = 100) => {
    const { done, undone } = doneAfter(read(scene), into, hours, most);
    return [done.map(({ worker, hour }) => `${worker + 1}.${hour}`).join(" "), undone];
  };

  test("lie hour by hour, each one's after the one before", () => {
    expect(told(withJob({}), 2, 12)).toEqual(["1.1 1.1 1.1 2.1 1.2 1.2 1.2 2.2", 0]);
    expect(told(withJob({}), 0, 12)).toEqual(["", 0]);
  });

  test("lose from the end what one undoes, and nothing before a late one starts", () => {
    const drain = withJob({ workers: [one(4), one(12, { drains: true })] });
    expect(told(drain, 2, 12)).toEqual(["1.1 1.1 1.2 1.2", 1]);
    const late = withJob({ workers: [one(10), one(15, { late: 5 })] }, { operations: undefined });
    expect(told(late, 1, 30)).toEqual(["1.1 1.1 1.1", 0]);
    expect(told(late, 6, 30)[0]).toMatch(/1\.6 1\.6 1\.6 2\.6 2\.6$/);
  });

  test("are counted no further than asked", () => {
    expect(doneAfter(read(withJob({})), 12, 10_000, 24).done).toHaveLength(24);
  });
});

describe("the parts of a job", () => {
  const scene = read(withJob({ options: pills(3, 8) }));
  const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);

  test("are those who do it, the strip, the parts of its finest cut, the buttons and the hours", () => {
    expect(ids()).toEqual([
      ...["worker-1", "worker-2", "job"],
      ...Array.from({ length: 16 }, (_, i) => `job-${i + 1}`),
      ...["asked", "slice-4", "slice-8", "slice-12", "slice-16", "hour-back", "hours", "hour"],
      ...["option-3", "option-8"],
    ]);
    const bare = read(withJob({}, { operations: undefined, goal: undefined }));
    expect(parts(bare).map(({ id }) => id)).toEqual(["worker-1", "worker-2", "job"]);
    expect(offered(scene)).toEqual(["option-3", "option-8"]);
  });

  test("lose the number asked, a button, the hours and an option a step hides, and no strip", () => {
    const hidden = ["asked", "slice-4", "hour-back", "hours", "hour", "option-3"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    expect(ids(["worker-1", "job", "job-1"])).toEqual(ids());
  });
});
