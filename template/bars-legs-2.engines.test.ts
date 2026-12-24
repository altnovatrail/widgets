// The lesson of heads, legs and wheels, grade 2, on the panel of bars in its mode of parts, in the
// engines, as the platform's host plays it at a phone's width: the lesson's stages laid by view,
// each hint of its data a call of highlight on its step's part; no head, cell or gap moved from the
// key's bars to its numbers, though its button is hidden on the steps before; two legs given to a
// head by each tap of «+2», one too many taken back by a tap on a head that has grown; the fork's
// three ways to give the socks out; and the tasks of Сам laid, what a tap put there taken back, down
// to the scene as given and no further. Every state is held to what the kind's rules give in
// Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, State } from "../kinds/bars/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "legs-and-ears-2-riddle"),
  key: vectorScene("bars", "legs-and-ears-2-key"),
  notebook: vectorScene("bars", "legs-and-ears-2-notebook"),
  fork: vectorScene("bars", "legs-and-ears-2-fork"),
  box: vectorScene("bars", "legs-and-ears-2-box"),
  spread: vectorScene("bars", "legs-and-ears-2-box-notebook"),
};

const own = [
  "legs-and-ears-ladybirds-under-a-leaf",
  "legs-and-ears-ducks-and-sheep-barn",
  "legs-and-ears-hens-and-rabbits-garden",
  "legs-and-ears-goats-and-hens-farm",
] as const;

const grow = (count: number): Move => ({ grow: { in: "fence", count } });
// The fork's tries: two more to every head, to half of them, to one and then the next.
const tries = [grow(8), grow(4), grow(3)];
const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const [keyed, forked, boxed] = [options(4, 6, 8, 14), options(3, 5, 6, 11), options(3, 6, 12, 15)];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: [...keyed, "grow-fence"] },
    { scene: "notebook", moves: [], hidden: keyed },
    { scene: "notebook", moves: [grow(4)] },
    {
      scene: "fork",
      moves: [],
      hidden: [...forked, "grow-fence"],
      fork: tries.map((move, option) => ({ option, move })),
    },
    { scene: "fork", moves: [grow(3)], hidden: ["grow-fence"] },
    { scene: "box", moves: [], hidden: [...boxed, "grow-fence"] },
    { scene: "spread", moves: [], hidden: boxed },
    { scene: "spread", moves: [grow(6)] },
  ],
};

describe.each(engines())("the lesson of heads, legs and wheels on bars in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("bars", engine, "keys");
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
  const rabbits = (n: number) => ({
    counts: { fence: { hen: 10 - n, rabbit: n } },
    chosen: null,
  });

  test("chooses the riddle's answer by a tap, and lets it go", slow, async () => {
    await opened();
    await tapOn("option-6");
    expect(await last()).toEqual({ chosen: "6" });
    await tapOn("option-6");
    expect(await last()).toEqual({ chosen: null });
    await hinted("fence");
  });

  test(
    "grows the key's heads and takes one back, nothing moved from step to step",
    slow,
    async () => {
      await opened();
      await view({ step: 1 });
      // What a step's bar or loop is put on: the heads' line, every cell and every gap.
      const kept = [
        "fence",
        "whole",
        ...Array.from({ length: 28 }, (_, i) => String(i + 1)),
        ...Array.from({ length: 27 }, (_, i) => `${i + 1}-${i + 2}`),
      ];
      const laid = await places(kept);
      expect(laid).not.toContain(undefined);
      expect(await places(["grow-fence", ...keyed])).toEqual(Array(5).fill(undefined));
      await hinted("fence-1");
      await hinted("21");

      await view({ step: 2 });
      expect(await places(kept)).toEqual(laid);
      await hinted("grow-fence");
      for (const n of [1, 2, 3, 4, 5]) {
        await tapOn("grow-fence");
        expect(await last()).toEqual(rabbits(n));
      }
      expect(await drawn("rect.cell.over")).toBe(2);
      expect(await places(kept)).toEqual(laid);
      // Any head that has grown takes the last one's two legs back; a plain one takes no tap.
      await tapOn("fence-1");
      expect(await last()).toEqual(rabbits(4));
      expect(await words(".status")).toBe("Fence, grown: 4. Filled: 28 of 28.");
      const { version } = await newest();
      await tapOn("fence-10");
      expect((await newest()).version).toBe(version);

      await view({ step: 3 });
      expect(await last()).toEqual(rabbits(4));
      expect(await places(kept)).toEqual(laid);
      expect(await places(keyed)).not.toContain(undefined);
      await hinted("fence");
    },
  );

  test("gives out the fork's socks, each option in one move", slow, async () => {
    await opened();
    await view({ step: 4 });
    const kept = ["fence", "1", "22", "whole"];
    const laid = await places(kept);
    await hinted("whole");
    for (const [option, over] of [
      [0, 10],
      [1, 2],
      [2, 0],
    ] as const) {
      await view({ step: 4, option });
      const { grow: played } = tries[option] as { grow: { count: number } };
      const { count } = played;
      expect(await last()).toEqual({
        counts: { fence: { dog: count, girl: 8 - count } },
        chosen: null,
      });
      expect(await drawn("rect.cell.over")).toBe(over);
      expect(await places(kept)).toEqual(laid);
    }
    await view({ step: 5 });
    expect(await places(kept)).toEqual(laid);
    expect(await places(forked)).not.toContain(undefined);
    await hinted("fence");
  });

  test("gives out Шкатулка's socks by six taps, one too many taken back", slow, async () => {
    await opened();
    await view({ step: 6 });
    const kept = ["fence", "18-19", "30", "whole"];
    const laid = await places(kept);
    await hinted("fence-1");
    await view({ step: 7 });
    await hinted("grow-fence");
    for (let n = 0; n < 7; n++) await tapOn("grow-fence");
    await tapOn("fence-3");
    const six = { counts: { fence: { cat: 6, duck: 3 } }, chosen: null };
    expect(await last()).toEqual(six);
    await view({ step: 8 });
    expect(await last()).toEqual(six);
    expect(await places(kept)).toEqual(laid);
    await hinted("fence");
  });

  test.each(own)("lays the task of Сам %s", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    const laid = await parts(tab());
    for (const group of scene.groups) expect(laid.has(group.id), group.id).toBe(true);
    expect(laid.has(String(scene.whole)), "the bar's last cell").toBe(true);
    await tapOn(scene.grow ? "grow-fence" : "add-bush-ladybird");
    expect(await states()).toHaveLength(1);
    await tapOn(scene.grow ? "fence-1" : "bush-1");
    expect(await last()).toEqual(bars.start(scene));
    // Nothing goes back past the start: a plain head and a thing the scene gives take no tap.
    await tapOn(scene.grow ? "fence-1" : "grass-1");
    expect(await states()).toHaveLength(2);
  });
});
