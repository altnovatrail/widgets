// The mode of a store that is refilled of bars: its keys against the days passed one by one; what its
// reading refuses; what comes in and who is set apart, with their refusals; what a state from outside
// reads as; the graph's count of states; and the parts with what a step hides of them.
import { describe, expect, test } from "vitest";
import { stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isStore } from "./modes.ts";
import { parts } from "./parts.ts";
import { apartOf, daysSupposed, growthOf, type StoreScene, takenIn } from "./store.ts";

type Json = Record<string, unknown>;

const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));

function read(scene: unknown): StoreScene {
  const done = bars.read(scene);
  if (!done.ok || !isStore(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

/** The messages of what a scene is refused for, each after its path. */
const refused = (scene: unknown): string[] => {
  const done = bars.read(scene);
  return done.ok ? [] : done.errors.map(({ path, message }) => `${path}: ${message}`);
};

const plays = (scene: StoreScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

const graphOf = (scene: unknown) => {
  const graph = stateGraph(bars, scene, "0");
  if (!graph.ok) throw new Error("no graph");
  expect(graph.graph.nodes.length).toBeLessThanOrEqual(limit);
  expect(graph.graph.work).toBeLessThan(workLimit / 2);
  return graph.graph.nodes.length;
};

const pit = (members: Json = {}, root: Json = {}): Json => ({
  store: {
    label: "Pumps",
    stories: [
      { who: 6, days: 8 },
      { who: 9, days: 4 },
    ],
    who: 11,
    ...members,
  },
  operations: { growth: {}, takers: {} },
  goal: { supply: { of: "days" } },
  ...root,
});

/** In how many days nothing is left, each day passed by itself, or null where a day falls short. */
function passed(store: number, growth: number, who: number): number | null {
  let left = store;
  for (let day = 1; day <= 100; day++) {
    left += growth - who;
    if (left === 0) return day;
    if (left < 0) return null;
  }
  return null;
}

describe("a scene of a store that is refilled", () => {
  test("has the keys by the days passed one by one, and refuses a last story of no whole time", () => {
    let whole = 0;
    for (const growth of [0, 1, 3]) {
      for (let who = growth + 1; who <= 12; who++) {
        const scene = {
          store: { label: "Cows", first: 24, growth, who },
          goal: { supply: { of: "days" } },
        };
        const days = passed(24, growth, who);
        if (days === null) expect(refused(scene)[0]).toMatch(/^\/store\/who/);
        else {
          whole += 1;
          expect(bars.asks?.(read(scene))).toMatchObject({ value: days });
        }
      }
    }
    expect(whole).toBeGreaterThan(8);
  });

  test("tells the growth and the store from two stories in either order", () => {
    const stories = [
      { who: 9, days: 4 },
      { who: 6, days: 8 },
    ];
    for (const scene of [read(pit()), read(pit({ stories }))]) {
      expect([scene.growth, scene.first, scene.days]).toEqual([3, 24, 3]);
      for (const story of scene.stories) {
        expect(passed(24, 3, story.who)).toBe(story.days);
        expect(takenIn(story)).toBe(24 + 3 * story.days);
      }
    }
  });

  test("is refused for what no store is", () => {
    expect(refused({ store: 5 })).toHaveLength(1);
    expect(refused(pit({ label: "Fifteen letters" }))[0]).toMatch(/1 to 14/);
    expect(refused(pit({ stories: [5] }))[0]).toMatch(/^\/store\/stories\/0/);
    expect(refused(pit({ stories: [{ who: 0, days: 2 }], growth: 1 }))[0]).toMatch(/who/);
    const twice = [
      { who: 6, days: 8 },
      { who: 6, days: 8 },
    ];
    expect(refused(pit({ stories: twice }))[0]).toMatch(/^\/store\/stories/);
    const none = [
      { who: 3, days: 8 },
      { who: 3, days: 4 },
    ];
    expect(refused(pit({ stories: none }))[0]).toMatch(/takers who take more/);
    expect(refused(pit({ who: 3 }))[0]).toMatch(/^\/store\/who/);
    expect(refused(pit({ who: undefined })).length).toBeGreaterThan(0);
    expect(refused(pit({}, { operations: { takers: {} } }))[0]).toMatch(/growth beside it/);
  });

  test("meets its goal where the growth leaves one store, and as many are set apart", () => {
    const days = read(pit());
    expect(plays(days, { growth: 3 }, { takers: 3 })).toEqual({ growth: 3, apart: 3 });
    expect(bars.meets(days, { growth: 3, apart: 3 })).toBe(true);
    for (const state of [
      { growth: 2, apart: 2 },
      { growth: 3, apart: 2 },
    ]) {
      expect(bars.meets(days, state)).toBe(false);
    }
    const growth = read(pit({}, { goal: { supply: { of: "growth" } } }));
    expect(bars.meets(growth, { growth: 3, apart: 1 })).toBe(true);
    expect(plays(days, { growth: 6 })).toBe("no-store");
    expect(plays(days, { growth: -1 })).toBe("too-few");
    expect(plays(days, { takers: 11 })).toBe("no-one-left");
    expect(plays(days, { takers: 0 })).toBe("not-a-move");
  });

  test("reads from outside what the moves reach alone", () => {
    const scene = read(pit());
    for (const growth of [6, -1, 1.5, "3"]) expect(growthOf(scene, { growth })).toBe(0);
    for (const apart of [11, -1, "3"]) expect(apartOf(scene, { apart })).toBe(0);
    for (const state of [null, 3, { supposed: { asked: 3 } }]) {
      expect(daysSupposed(scene, state)).toBeNull();
    }
    const told = read({ store: { label: "Cows", first: 20, growth: 2, who: 7 } });
    expect([growthOf(told, { growth: 9 }), apartOf(told, { apart: 3 })]).toEqual([2, 0]);
  });

  test("makes a graph of at most 2730 states, with the most growth, takers and options", () => {
    const most = {
      store: {
        label: "Cows",
        stories: [
          { who: 15, days: 12 },
          { who: 18, days: 6 },
        ],
        who: 30,
        options: pills(1, 2, 3, 4, 5, 6),
      },
      operations: { growth: {}, takers: {}, suppose: {} },
      goal: { supply: { of: "days" } },
    };
    const scene = read(most);
    expect([scene.growth, scene.first, scene.most]).toEqual([12, 36, 12]);
    expect(graphOf(most)).toBe(13 * 30 * 7);
  });

  test("names its parts, less what a step hides", () => {
    const scene = read(pit({ options: pills(3, 4) }));
    const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);
    expect(ids()).toEqual([
      ...["story-1", "taken-1", "store-1", "story-2", "taken-2", "store-2", "last"],
      ...["growth-less", "growth", "growth-more", "apart-less", "apart", "apart-more"],
      ...["asked", "option-3", "option-4"],
    ]);
    const hidden = ["taken-1", "store-2", "growth-more", "apart", "asked", "option-4"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    expect(ids(["story-1", "last"])).toEqual(ids());
  });
});
