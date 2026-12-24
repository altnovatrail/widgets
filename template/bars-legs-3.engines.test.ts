// The lesson of two kinds together, grade 3, on the panel of bars in its mode of parts, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part; the
// twelve heads of the key where they stood from step to step, swapped one a tap up to the one too
// many the panel refuses, and swapped back by a tap on a head; the fork's three ways to share the
// socks left over; the numbers a step asks; and the tasks of Сам, three of them of heads told by
// cards, grown and taken back, the solver's showings on them. Every state is held to what the
// kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, State } from "../kinds/bars/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "legs-and-ears-3-riddle"),
  suppose: vectorScene("bars", "legs-and-ears-3-suppose"),
  change: vectorScene("bars", "legs-and-ears-3-change"),
  give: vectorScene("bars", "legs-and-ears-3-give"),
  count: vectorScene("bars", "legs-and-ears-3-count"),
  fork: vectorScene("bars", "legs-and-ears-3-fork"),
  fork_count: vectorScene("bars", "legs-and-ears-3-fork-count"),
  box_left: vectorScene("bars", "legs-and-ears-3-box-left"),
  box_change: vectorScene("bars", "legs-and-ears-3-box-change"),
};

const own = [
  "legs-and-ears-stools-and-chairs-hall",
  "legs-and-ears-paper-stars-window",
  "legs-and-ears-ant-and-mouse-puppets",
  "legs-and-ears-short-and-long-trains",
] as const;

const grow = (count: number): Move => ({ grow: { in: "fence", count } });
// The fork's ways: 24 by all 6 legs, by the 4 a swap adds, and all 42 socks by 6.
const tries = [grow(4), grow(6), grow(7)];
const hidden = ["grow-fence"];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "suppose", moves: [] },
    { scene: "change", moves: [] },
    { scene: "give", moves: [] },
    { scene: "count", moves: [grow(5)], hidden },
    { scene: "fork", moves: [], hidden, fork: tries.map((move, option) => ({ option, move })) },
    { scene: "fork_count", moves: [grow(6)], hidden },
    { scene: "box_left", moves: [] },
    { scene: "box_change", moves: [] },
    { scene: "riddle", moves: [] },
  ],
};

describe.each(engines())("the lesson of two kinds together on bars in %s", (engine) => {
  const { tab, open, states, view, hint, shows, mode, drawn, tapOn, words } = scenarios(
    "bars",
    engine,
    "keys",
  );
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: State };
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
  /** Where the parts named lie, those a step hides as none. */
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
  const ladybirds = (n: number) => ({ counts: { fence: { frog: 12 - n, ladybird: n } } });

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await chosen(6, 5);
    await tapOn("option-5");
    expect(await last()).toEqual({ chosen: null });
    await hinted("fence");
  });

  test("asks the key's numbers on twelve heads that stand where they stood", slow, async () => {
    await opened();
    await view({ step: 1 });
    // The plain heads' boxes: one that has grown is a line of legs taller.
    const kept = ["fence", ...Array.from({ length: 7 }, (_, i) => `fence-${i + 6}`)];
    const laid = await places(kept);
    expect(laid).not.toContain(undefined);
    await hinted("fence");
    await chosen(16, 24, 72, 48);
    await view({ step: 2 });
    expect(await places(kept)).toEqual(laid);
    await hinted("fence-1");
    await chosen(6, 1, 10, 2);
    await view({ step: 3 });
    expect(await places(kept)).toEqual(laid);
    await view({ step: 4 });
    expect(await places([...kept, ...hidden])).toEqual([...laid, undefined]);
    await hinted("fence");
    await chosen(7, 6, 10, 5);
    expect(await last()).toEqual({ ...ladybirds(5), chosen: "5" });
  });

  test("swaps the key's frogs one a tap, up to all twelve and no further", slow, async () => {
    await opened();
    await view({ step: 3 });
    await hinted("grow-fence");
    const kept = ["1", "58", "whole", "grow-fence"];
    const laid = await places(kept);
    await tapOn(...Array(6).fill("grow-fence"));
    expect(await last()).toEqual(ladybirds(6));
    // A sixth swap runs 2 cells past the 58, in the room kept for it.
    expect(await drawn("rect.cell.over")).toBe(2);
    expect(await places(kept)).toEqual(laid);
    await tapOn("fence-2");
    expect(await last()).toEqual(ladybirds(5));
    expect(await words(".status")).toBe("Fence, grown: 5. Filled: 58 of 58.");
    await tapOn(...Array(7).fill("grow-fence"));
    expect(await last()).toEqual(ladybirds(12));
    expect(await drawn("rect.cell.over")).toBe(14);
    const { version } = await newest();
    await tapOn("grow-fence");
    expect((await newest()).version).toBe(version);
    expect(await words("p.bar-said")).toBe("Every head has grown already.");
  });

  test("shares the fork's socks three ways, then asks for the ducks", slow, async () => {
    await opened();
    await view({ step: 5 });
    const kept = ["fence", "1", "42", "whole"];
    const laid = await places(kept);
    await hinted("fence-1");
    for (const [option, [count, over]] of [
      [4, 0],
      [6, 0],
      [7, 4],
    ].entries()) {
      await view({ step: 5, option });
      expect(await last()).toEqual({
        counts: { fence: { duck: 9 - (count as number), ladybird: count } },
      });
      expect(await drawn("rect.cell.over")).toBe(over);
      expect(await drawn("rect.tint")).toBe(18 + 4 * (count as number));
      expect(await places(kept)).toEqual(laid);
    }
    await view({ step: 6 });
    expect(await places(["fence", ...hidden])).toEqual([laid[0], undefined]);
    await hinted("fence");
    await chosen(6, 5, 2, 3);
  });

  test("asks Шкатулка's three numbers on heads that stay where they were", slow, async () => {
    await opened();
    const kept = ["fence", ...Array.from({ length: 8 }, (_, i) => `fence-${i + 1}`)];
    const laid = await places(kept);
    for (const [step, part, ids] of [
      [7, "fence", [28, 16, 36, 20]],
      [8, "fence-1", [6, 1, 2, 4]],
      [9, "fence", [6, 3, 10, 5]],
    ] as const) {
      await view({ step });
      expect(await places(kept)).toEqual(laid);
      await hinted(part);
      await chosen(...ids);
    }
  });

  test.each(own)(
    "lays the task of Сам %s, a thing swapped and swapped back",
    slow,
    async (name) => {
      await open({ scene: vectorScene("bars", name), mode: "child" });
      await narrowed();
      const scene = sceneOf(bars, vectorScene("bars", name));
      const group = scene.groups[0]?.id ?? "";
      const laid = await parts(tab());
      expect(laid.has(String(scene.whole)), "the bar's last cell").toBe(true);
      const cards = await drawn("rect.cards-frame");
      expect(cards).toBe(name === "legs-and-ears-ant-and-mouse-puppets" ? 0 : 1);
      if (cards === 1) expect(await drawn(".thing rect.card")).toBe(scene.groups[0]?.heads?.count);
      await tapOn(`grow-${group}`);
      expect(await states()).toHaveLength(1);
      await tapOn(`${group}-1`);
      expect(await last()).toEqual(bars.start(scene));
      await tapOn(`${group}-1`);
      expect(await states()).toHaveLength(2);
    },
  );

  test("shows the count in steps and the answer on cards in grown-up mode", slow, async () => {
    await open({ scene: vectorScene("bars", own[0]), mode: "child" });
    await narrowed();
    await mode("grown_up");
    const calls = [{ handle: "show_steps" }, { handle: "show_answer" }];
    expect(await shows(0, 1, calls, ["rect.shown-badge", "rect.mark.answer"])).toEqual([9, 5]);
  });
});
