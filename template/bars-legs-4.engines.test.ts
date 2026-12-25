// The lesson of what gives and what takes away, grade 4, on the panel of bars over points, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part; the
// nine balls of the key in their places from step to step, the points now and the total hidden
// where the step does not ask of them; the misses made by taps from the one the view lays, up to
// the one too many the panel refuses in words, and given back; the fork's two ways a move plays;
// the numbers a step asks; and the tasks of Сам, a card swapped and given back, the quiz in two
// lines of ten. Every state is held to what the kind's rules give in Node, and every message to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isPoints } from "../kinds/bars/modes.ts";
import type { PointsMove, PointsState } from "../kinds/bars/points.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "legs-and-ears-4-riddle"),
  suppose: vectorScene("bars", "legs-and-ears-4-suppose"),
  lost: vectorScene("bars", "legs-and-ears-4-lost"),
  cost: vectorScene("bars", "legs-and-ears-4-cost"),
  give: vectorScene("bars", "legs-and-ears-4-key"),
  count: vectorScene("bars", "legs-and-ears-4-count"),
  fork: vectorScene("bars", "legs-and-ears-4-fork"),
  fork_count: vectorScene("bars", "legs-and-ears-4-fork-count"),
  box_lost: vectorScene("bars", "legs-and-ears-4-box-lost"),
  box_cost: vectorScene("bars", "legs-and-ears-4-box-cost"),
  box_misses: vectorScene("bars", "legs-and-ears-4-box-misses"),
};

const own = [
  "legs-and-ears-lift-in-tall-tower",
  "legs-and-ears-children-at-rain-barrel",
  "legs-and-ears-dominoes-for-beans",
  "legs-and-ears-animal-quiz-four-left-out",
] as const;

const swap = (count: number): PointsMove => ({ swap: { count } });
const numbers = ["sum", "total"];
const reasons = ["option-1", "option-2", "option-3", "option-5"];
// The fork's ways: 15 by the 3 a wrong answer does not bring, and by the 5 it costs; the third has
// words alone.
const tries = [swap(5), swap(3)];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "suppose", moves: [], hidden: numbers },
    { scene: "lost", moves: [] },
    { scene: "cost", moves: [swap(1)], hidden: numbers },
    { scene: "give", moves: [swap(1)] },
    { scene: "count", moves: [swap(4)] },
    { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
    { scene: "fork_count", moves: [swap(3)] },
    { scene: "box_lost", moves: [], hidden: numbers },
    { scene: "box_cost", moves: [] },
    { scene: "box_misses", moves: [] },
    { scene: "box_misses", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of what gives and takes away on points in %s", (engine) => {
  const { tab, open, states, view, hint, shows, mode, drawn, tapOn, words } = scenarios(
    "bars",
    engine,
    "keys",
  );
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: PointsState };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (part: string) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint([part], version, batch), part).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), part).toBe(1);
  };
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const opened = async () => {
    batch = 0;
    await open({ mode: "child", segment });
    await narrowed();
  };
  /** Where the parts named lie, those a step hides or no card stands at as none. */
  const places = async (ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const chosen = async (...ids: readonly number[]) => {
    for (const id of ids) {
      await tapOn(`option-${id}`);
      expect(await last()).toMatchObject({ chosen: String(id) });
    }
  };

  test("chooses the riddle's guess by a tap, on rings that lie covered", slow, async () => {
    await opened();
    expect(await places(["head-5", "hit-1"])).toEqual([expect.any(Array), undefined]);
    await tapOn("head-1");
    expect(await states()).toEqual([]);
    await chosen(3, 2);
    await tapOn("option-2");
    expect(await last()).toEqual({ chosen: null });
    await hinted("total");
  });

  test("asks the key's numbers on nine balls that lie where they lay", slow, async () => {
    await opened();
    await view({ step: 1 });
    const kept = ["hit", "miss", ...[1, 2, 3, 4, 5].map((n) => `hit-${n}`)];
    const laid = await places(kept);
    expect(laid).not.toContain(undefined);
    expect(await places(numbers)).toEqual([undefined, undefined]);
    await hinted("hit");
    await chosen(45, 15, 63, 54);
    await view({ step: 2 });
    expect(await places(kept)).toEqual(laid);
    const line = await places(numbers);
    expect(line).not.toContain(undefined);
    await hinted("total");
    await chosen(26, 32, 80, 28);
    await view({ step: 3 });
    expect(await last()).toEqual({ swapped: 1, chosen: null });
    expect(await places([...kept, ...numbers])).toEqual([...laid, undefined, undefined]);
    await hinted("miss");
    await chosen(6, 1, 5, 7);
    await view({ step: 4 });
    expect(await places([...kept, ...numbers])).toEqual([...laid, ...line]);
    await view({ step: 5 });
    expect(await places([...kept, ...numbers, "miss-4"])).toEqual([
      ...laid,
      ...line,
      expect.any(Array),
    ]);
    await hinted("hit");
    await chosen(4, 6, 3, 5);
  });

  test("makes the misses one a tap from the one laid, and refuses the eighth", slow, async () => {
    await opened();
    await view({ step: 4 });
    expect(await last()).toEqual({ swapped: 1 });
    await hinted("hit");
    await tapOn("miss-1");
    expect(await last()).toEqual({ swapped: 0 });
    for (const swapped of [1, 2, 3, 4, 5]) {
      await tapOn("hit-1");
      expect(await last()).toEqual({ swapped });
    }
    await tapOn("miss-2");
    expect(await last()).toEqual({ swapped: 4 });
    expect(await words("rect.cell + text")).toBe("26");
    await tapOn("hit-1", "hit-1", "hit-1");
    expect(await last()).toEqual({ swapped: 7 });
    const { version } = await newest();
    await tapOn("hit-1");
    expect((await newest()).version).toBe(version);
    expect(await words("p.bar-said")).toBe("There is not enough left to take away.");
  });

  test("shares the fork's points two ways, then asks for the wrong answers", slow, async () => {
    await opened();
    await view({ step: 6 });
    const kept = ["right", "wrong", "right-1", "right-6", ...numbers];
    const laid = await places(kept);
    await hinted("wrong");
    for (const [option, [swapped, points]] of [
      [5, "8"],
      [3, "18"],
    ].entries()) {
      await view({ step: 6, option });
      expect(await last()).toEqual({ swapped });
      expect(await words("rect.cell + text")).toBe(points);
      expect(await places(kept)).toEqual(laid);
    }
    await view({ step: 7 });
    expect(await places(kept)).toEqual(laid);
    await hinted("wrong");
    await chosen(8, 5, 15, 3);
  });

  test("asks Шкатулка's three numbers on rings that stay where they were", slow, async () => {
    await opened();
    await view({ step: 8 });
    const kept = ["hit", "miss", ...[1, 2, 3, 4, 5].map((n) => `hit-${n}`)];
    const laid = await places(kept);
    expect(laid).not.toContain(undefined);
    expect(await places(numbers)).toEqual([undefined, undefined]);
    await hinted("hit");
    await chosen(15, 7, 22, 8);
    for (const [step, ids] of [
      [9, [3, 2, 7, 4]],
      [10, [3, 1, 5, 2]],
    ] as const) {
      await view({ step });
      expect(await places(kept)).toEqual(laid);
      expect(await places(numbers)).not.toContain(undefined);
      await hinted("miss");
      await chosen(...ids);
    }
    await view({ step: 11 });
    expect(await places([...kept, ...reasons])).toEqual([...laid, ...reasons.map(() => undefined)]);
  });

  test.each(own)("lays the task of Сам %s, a card swapped and given back", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    if (!isPoints(scene)) throw new Error("a scene of points");
    const [first, second] = scene.kinds;
    const all = await parts(tab());
    expect([all.has("sum"), all.has("total")]).toEqual([false, true]);
    expect(await drawn("rect.point-card")).toBe(scene.free + (scene.kept?.count ?? 0));
    const lines = new Set(
      Array.from({ length: scene.free }, (_, i) => all.get(`${first.id}-${i + 1}`)?.y),
    );
    expect(lines.size).toBe(scene.free > 12 ? 2 : 1);
    await tapOn(`${first.id}-${scene.free}`);
    expect(await last()).toEqual({ swapped: 1 });
    await tapOn(`${second.id}-1`);
    expect(await last()).toEqual({ swapped: 0 });
    expect(await states()).toHaveLength(2);
  });

  test("shows the answer beside its kind in grown-up mode", slow, async () => {
    await open({ scene: vectorScene("bars", own[3]), mode: "child" });
    await narrowed();
    await mode("grown_up");
    expect(await shows(0, 1, [{ handle: "show_answer" }], ["text.brace-number.answer"])).toEqual([
      1,
    ]);
    expect(await words("text.brace-number.answer")).toBe("17");
  });
});
