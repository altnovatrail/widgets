// The mode of two plans of bars: what its reading refuses and why, each on a scene of the tests'
// own; the key against a count of the things each number of those who get would need; the moves,
// their refusals and what a state from outside reads as; the graph's count of states and its work;
// and the parts with what a step hides of them.
import { describe, expect, test } from "vitest";
import { prove, stateGraph } from "../../cores/search.ts";
import { bars, limit, workLimit } from "./index.ts";
import { type AnyMove, type AnyState, isPlans } from "./modes.ts";
import { offered, parts } from "./parts.ts";
import { laidFor, maxWho, type PlansScene, type PlansState, whoSupposed } from "./plans.ts";

type Json = Record<string, unknown>;

const left = (each: number, n: number) => ({ each, left: n });
const short = (each: number, n: number) => ({ each, short: n });
const pills = (...ids: number[]) => ids.map((n) => ({ id: `${n}`, label: `${n}` }));
const asking = (of: string): Json => ({ goal: { plan: { of } } });

/** The key with members of its plans in place of its own, and of its root. */
const withPlans = (members: Json, root: Json = {}): Json =>
  JSON.parse(
    JSON.stringify({
      plans: { who: "Children", what: "Sweets", shares: [left(5, 8), short(7, 6)], ...members },
      operations: { group: {} },
      ...asking("who"),
      ...root,
    }),
  ) as Json;

function read(scene: unknown): PlansScene {
  const done = bars.read(scene);
  if (!done.ok || !isPlans(done.scene)) throw new Error(JSON.stringify(done));
  return done.scene;
}

const plays = (scene: PlansScene, ...moves: unknown[]) => {
  let now: AnyState = bars.start(scene);
  for (const move of moves) {
    const done = bars.play(scene, now, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) return done.reason;
    now = done.state;
  }
  return now;
};

describe("a scene of two plans is refused", () => {
  test.each<[string, Json, string, RegExp]>([
    ["that is no object", { plans: 5 }, "/plans", /object/],
    ["with no name of the things", withPlans({ what: undefined }), "/plans", /"what" is missing/],
    [
      "with a name longer than a phone writes beside two buttons",
      withPlans({ who: "Fifteen letters" }),
      "/plans/who",
      /1 to 14/,
    ],
    ["with one plan", withPlans({ shares: [left(5, 8)] }), "/plans/shares", /exactly 2/],
    [
      "with a plan of no number each",
      withPlans({ shares: [{ left: 8 }, short(7, 6)] }),
      "/plans/shares/0",
      /"each" is missing/,
    ],
    [
      "with thirteen each",
      withPlans({ shares: [left(5, 8), short(13, 6)] }),
      "/plans/shares/1/each",
      /1 to 12/,
    ],
    [
      "with what is left over below nothing",
      withPlans({ shares: [left(5, -1), short(7, 6)] }),
      "/plans/shares/0/left",
      /0 to 40/,
    ],
    [
      "with both left over and missing",
      withPlans({ shares: [{ each: 5, left: 8, short: 1 }, short(7, 6)] }),
      "/plans/shares/0",
      /not both/,
    ],
    [
      "with as many each in both",
      withPlans({ shares: [left(5, 8), left(5, 1)] }),
      "/plans/shares",
      /another number/,
    ],
    [
      "with no whole number of those who get",
      withPlans({ shares: [left(5, 8), short(7, 5)] }),
      "/plans/shares",
      /1 to 12/,
    ],
    [
      "with plans that never meet",
      withPlans({ shares: [left(5, 1), left(7, 8)] }),
      "/plans/shares",
      /1 to 12/,
    ],
    [
      "with thirteen who get",
      withPlans({ shares: [left(5, 8), short(6, 5)] }),
      "/plans/shares",
      /1 to 12/,
    ],
    [
      "with nothing to share out",
      withPlans({ shares: [short(5, 10), short(7, 14)] }),
      "/plans/shares",
      /a thing at least/,
    ],
    [
      "with options none of which answers",
      withPlans({ options: pills(6, 8) }),
      "/plans/options",
      /the answer/,
    ],
    ["with a goal of another mode", withPlans({}, { goal: { value: {} } }), "/goal", /"plan"/],
    ["with a goal of nothing it asks", withPlans({}, asking("left")), "/goal/plan/of", /one of/],
    [
      "with a supposition where another number is asked",
      withPlans({}, { operations: { suppose: {} }, ...asking("gap") }),
      "/operations/suppose",
      /asks who/,
    ],
    [
      "with an operation of another mode",
      withPlans({}, { operations: { cut: {} } }),
      "/operations/cut",
      /no/,
    ],
    [
      "with fewer who get than the ends of a strip lay, no one counted",
      withPlans({ shares: [left(5, 4), left(7, 0)] }, { operations: undefined }),
      "/plans/shares",
      /more than 3 who get/,
    ],
    [
      "with strips that end alike from the start",
      withPlans({ shares: [left(2, 3), short(7, 2)] }),
      "/operations/group",
      /than the fewest/,
    ],
  ])("%s", (_name, scene, path, message) => {
    const done = bars.read(scene);
    expect(done.ok).toBe(false);
    const errors = done.ok ? [] : done.errors;
    expect(errors.find((e) => e.path === path)?.message).toMatch(message);
  });
});

describe("the key of two plans", () => {
  test("is that of the things counted for every number of those who get", {
    timeout: 60_000,
  }, () => {
    let [asked, apart] = [0, 0];
    const overs = [-20, -6, -1, 0, 1, 8, 17];
    const planOf = (each: number, over: number) =>
      over < 0 ? short(each, -over) : left(each, over);
    for (let a = 1; a <= 12; a++) {
      for (let b = 1; b <= 12; b++) {
        for (const c of overs) {
          for (const d of overs) {
            // Counted, so that a few may get.
            const shares = [planOf(a, c), planOf(b, d)];
            const fits = Array.from({ length: maxWho }, (_, i) => i + 1).filter(
              (n) => a * n + c === b * n + d && a * n + c > 0,
            );
            const done = bars.read(withPlans({ shares }, { goal: undefined }));
            expect(done.ok, JSON.stringify(shares)).toBe(a !== b && fits.length === 1);
            if (!done.ok) {
              apart += 1;
              continue;
            }
            const { count, things } = done.scene as PlansScene;
            expect([count, things]).toEqual([fits[0], a * (fits[0] as number) + c]);
            asked += 1;
          }
        }
      }
    }
    expect(asked).toBeGreaterThan(300);
    expect(apart).toBeGreaterThan(1000);
  });

  test("is who get, the things, or how many more one or all of them get", () => {
    const witness = { each: 2, gap: 14, who: 7, what: 43 };
    for (const [of, key] of Object.entries({ who: 7, what: 43, each: 2, gap: 14 })) {
      expect(prove(bars, withPlans({}, asking(of)), "0")).toMatchObject({ key, witness });
    }
  });
});

describe("a move on two plans", () => {
  const scene = read(
    withPlans({ options: pills(6, 7) }, { operations: { group: {}, suppose: {} } }),
  );

  test.each<[string, unknown, string]>([
    ["of none more", { group: 0 }, "not-a-move"],
    ["of half a one", { group: 1.5 }, "not-a-move"],
    ["of twelve at once", { group: 12 }, "not-a-move"],
    ["of a word", { group: "1" }, "not-a-move"],
    ["of two moves", { group: 1, choose: "7" }, "not-a-move"],
    ["of no name", { turn: 1 }, "not-a-move"],
    ["of nothing", null, "not-a-move"],
    ["below the fewest", { group: -1 }, "too-few"],
    ["of an operation of strips", { cut: { bar: "all", count: 1 } }, "op-not-in-scene"],
    ["of an option it lacks", { choose: "9" }, "no-option"],
    ["of a number supposed of nothing", { suppose: 7 }, "not-a-move"],
    ["of a number supposed below one", { suppose: { asked: 0 } }, "not-a-move"],
    ["of two numbers supposed", { suppose: { asked: 7, unit: 1 } }, "not-a-move"],
    ["of an equal part supposed", { suppose: { unit: 1 } }, "not-in-scene"],
    ["of more supposed than the panel lays", { suppose: { asked: 13 } }, "no-room"],
  ])("%s is refused", (_name, move, reason) => {
    expect(plays(scene, move)).toBe(reason);
  });

  test("lays one more in both plans, up to twelve, and meets the goal where both end alike", () => {
    expect(bars.start(scene)).toEqual({ laid: 1, supposed: null, chosen: null });
    expect(plays(scene, { group: 11 })).toMatchObject({ laid: 12 });
    expect(plays(scene, { group: 11 }, { group: 1 })).toBe("no-room");
    const met = Array.from({ length: maxWho - 1 }, (_, i) => i + 1).filter((n) =>
      bars.meets(scene, plays(scene, { group: n }) as PlansState),
    );
    expect(met).toEqual([6]);
    // An option chosen answers in place of the strips.
    expect(bars.meets(scene, plays(scene, { group: 6 }, { choose: "6" }) as PlansState)).toBe(
      false,
    );
    expect(bars.meets(scene, plays(scene, { choose: "7" }) as PlansState)).toBe(true);
  });

  test("starts at the fewest for whom something is there in both plans", () => {
    const pears = read(withPlans({ shares: [short(6, 4), short(8, 20)] }));
    expect([pears.least, pears.count, pears.things]).toEqual([3, 8, 44]);
    expect(plays(pears, { group: -1 })).toBe("too-few");
  });

  test("lets a number supposed go, which meets nothing", () => {
    const tried = plays(scene, { group: 2 }, { suppose: { asked: 7 } }) as PlansState;
    expect(tried).toEqual({ laid: 3, supposed: { asked: 7 }, chosen: null });
    expect([whoSupposed(scene, tried), bars.meets(scene, tried)]).toEqual([7, false]);
    expect(plays(scene, { suppose: { asked: 7 } }, { group: 1 })).toMatchObject({ supposed: null });
    const pears = read(
      withPlans({ shares: [short(6, 4), short(8, 20)] }, { operations: { suppose: {} } }),
    );
    expect(plays(pears, { suppose: { asked: 2 } })).toBe("too-few");
  });

  test("is refused on a scene that does not play it, and a scene with no goal asks nothing", () => {
    const still = read(withPlans({}, { operations: undefined, goal: undefined }));
    expect(bars.start(still)).toEqual({});
    expect(bars.moves(still, {})).toEqual([]);
    expect(bars.meets(still, {})).toBe(false);
    expect(bars.asks?.(still)).toEqual({ key: "fewest" });
    for (const move of [{ group: 1 }, { suppose: { asked: 2 } }, { choose: "7" }]) {
      expect(plays(still, move)).toBe("op-not-in-scene");
    }
  });

  test("reads from outside what the moves reach alone", () => {
    for (const state of [null, {}, { laid: 0 }, { laid: 13 }, { laid: 2.5 }, { laid: "7" }]) {
      expect(laidFor(scene, state as PlansState)).toBe(1);
    }
    for (const supposed of [7, { asked: 13 }, { asked: 0 }, { unit: 7 }, null]) {
      expect(whoSupposed(scene, { supposed } as unknown as PlansState)).toBeNull();
    }
    expect(whoSupposed(scene, { supposed: { asked: 7 }, chosen: "7" })).toBeNull();
  });

  test("makes a graph of a state for each count and each option, within the kind's limits", () => {
    const options = pills(2, 3, 4, 5, 6, 7);
    const graph = stateGraph(bars, withPlans({ options }), "0");
    if (!graph.ok) throw new Error("no graph");
    expect(graph.graph.nodes.length).toBe(maxWho * 7);
    expect(graph.graph.nodes.length).toBeLessThan(limit);
    expect(graph.graph.work).toBeLessThan(workLimit / 10);
  });
});

describe("the parts of two plans", () => {
  const scene = read(withPlans({ options: pills(6, 7) }));
  const ids = (hidden: readonly string[] = []) => parts(scene, hidden).map(({ id }) => id);

  test("are each plan, its groups and its end, the number asked, the count and the options", () => {
    const groups = (k: number) => Array.from({ length: maxWho }, (_, i) => `plan-${k}-${i + 1}`);
    expect(ids()).toEqual([
      ...["plan-1", ...groups(1), "left-1", "plan-2", ...groups(2), "short-2"],
      ...["asked", "fewer", "count", "more", "option-6", "option-7"],
    ]);
    const bare = read(
      withPlans({ shares: [left(4, 12), { each: 7 }] }, { operations: undefined, goal: undefined }),
    );
    expect(parts(bare).map(({ id }) => id)).toEqual([
      ...["plan-1", "plan-1-1", "plan-1-2", "left-1", "plan-2", "plan-2-1", "plan-2-2"],
    ]);
    expect(offered(scene)).toEqual(["option-6", "option-7"]);
  });

  test("lose the number asked, a button, the count and an option a step hides, and no strip", () => {
    const hidden = ["asked", "fewer", "count", "more", "option-6"];
    expect(ids(hidden)).toEqual(ids().filter((id) => !hidden.includes(id)));
    expect(ids(["plan-1", "plan-1-1", "left-1"])).toEqual(ids());
  });
});
