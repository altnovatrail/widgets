// The lesson of equal groups, grade 2, on the panel of bars in its rows, in the engines, as the
// platform's host plays it at a phone's width: the lesson's stages laid by view, each hint of its
// data a call of highlight on its step's part; the boxes drawn round the lines of eggs by taps, no
// egg and no option moved from step to step; a fourth box refused in words, and the last one let be
// short on the next step; a box taken back by the arrow beside, down to the state the step opened
// on; the options that no tap chooses where the scene packs or deals, and those that one does on
// the riddle; the fork's cherries dealt out, each option in one move; and the tasks of Сам laid.
// Every state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, State } from "../kinds/bars/kind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "equal-groups-2-riddle"),
  key: vectorScene("bars", "equal-groups-2-key"),
  notebook: vectorScene("bars", "equal-groups-2-notebook"),
  fork: vectorScene("bars", "equal-groups-2-fork"),
  box: vectorScene("bars", "equal-groups-2-box"),
};

const own = [
  "equal-groups-pears-three-friends",
  "equal-groups-pencil-boxes-five",
  "equal-groups-apples-into-bags",
  "equal-groups-lake-boats",
] as const;

const packs = (count: number): Move => ({ pack: { count } });
const deals = (count: number): Move => ({ deal: { count } });
const tries = [deals(3), deals(8), deals(4)];

const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const chosen = options(3, 4, 5, 22);
const dealt = [...options(3, 8, 24, 27), "deal"];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [], hidden: [...chosen, "pack"] },
    { scene: "key", moves: [], hidden: chosen },
    { scene: "key", moves: [packs(3)] },
    { scene: "notebook", moves: [packs(3)] },
    {
      scene: "fork",
      moves: [],
      hidden: dealt,
      fork: tries.map((move, option) => ({ option, move })),
    },
    { scene: "fork", moves: [deals(8)], hidden: ["deal"] },
    { scene: "box", moves: [], hidden: options(4, 5, 16, 26) },
    { scene: "box", moves: [packs(4)] },
  ],
};

describe.each(engines())("the lesson of equal groups on bars in %s", (engine) => {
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

  test("chooses the riddle's answer by a tap, and lets it go", slow, async () => {
    await opened();
    await tapOn("option-4");
    expect(await last()).toEqual({ chosen: "4" });
    await tapOn("option-4");
    expect(await last()).toEqual({ chosen: null });
    await hinted("peaches");
  });

  test("packs the key's full boxes in place, and says why a fourth is refused", slow, async () => {
    await opened();
    await view({ step: 1 });
    const eggs = Array.from({ length: 22 }, (_, i) => `eggs-${i + 1}`);
    const laid = await places(eggs);
    expect(await places(["pack", "undo", ...chosen])).toEqual(Array(6).fill(undefined));
    await hinted("eggs-1");

    await view({ step: 2 });
    const buttons = await places(["pack", "undo"]);
    await tapOn("undo");
    expect(await words(".status")).toBe("There is nothing to undo here.");
    for (const packed of [1, 2, 3]) {
      await tapOn("pack");
      expect(await last()).toEqual({ packed });
      expect(await drawn("rect.box-packed")).toBe(packed);
    }
    expect(await words(".status")).toBe("Boxes packed: 3. In them: 18.");
    await tapOn("pack");
    expect(await words(".status")).toBe("Only 4 are left: a box holds 6.");
    expect(await last()).toEqual({ packed: 3 });
    // The arrow takes one box back, and the button packs it again.
    await tapOn("undo");
    expect(await last()).toEqual({ packed: 2 });
    expect(await words(".status")).toBe("Boxes packed: 2. In them: 12.");
    await tapOn("pack");
    expect(await last()).toEqual({ packed: 3 });
    expect(await places(eggs)).toEqual(laid);

    // Step 3 lays the same boxes with its options beside the buttons, which stay where they were.
    await view({ step: 3 });
    expect(await last()).toEqual({ packed: 3 });
    expect(await places(eggs)).toEqual(laid);
    expect(await places(["pack", "undo"])).toEqual(buttons);
    const { version } = await newest();
    await tapOn("option-4");
    expect((await newest()).version).toBe(version);
    await hinted("eggs-22");
  });

  test(
    "lets the notebook's last box be short, and takes back no box of a step before",
    slow,
    async () => {
      await opened();
      await view({ step: 4 });
      expect(await last()).toEqual({ packed: 3 });
      await tapOn("undo");
      expect(await last()).toEqual({ packed: 3 });
      await tapOn("pack");
      expect(await last()).toEqual({ packed: 4 });
      expect(await drawn("circle.place-left")).toBe(2);
      expect(await words(".status")).toBe("Boxes packed: 4. In them: 22.");
      await tapOn("pack");
      expect(await words(".status")).toBe("Everything is packed.");
      await tapOn("undo");
      expect(await last()).toEqual({ packed: 3 });
      await hinted("pack");
    },
  );

  test("deals the fork's cherries out, each option in one move", slow, async () => {
    await opened();
    await view({ step: 5 });
    const plates = ["a", "b", "c"];
    const laid = await places(plates);
    await hinted("basket");
    for (const [option, move] of tries.entries()) {
      await view({ step: 5, option });
      const rounds = "deal" in move ? move.deal.count : 0;
      expect(await last()).toEqual({ dealt: rounds });
      expect(await drawn("circle.place-left")).toBe(3 * rounds);
      expect(await places(plates)).toEqual(laid);
    }
    await view({ step: 6 });
    expect(await last()).toEqual({ dealt: 8 });
    const { version } = await newest();
    await tapOn("option-8");
    expect((await newest()).version).toBe(version);
    await hinted("a-8");
  });

  test("packs Шкатулка's full boxes, the peach left with none", slow, async () => {
    await opened();
    await view({ step: 7 });
    for (let n = 0; n < 4; n++) await tapOn("pack");
    expect(await last()).toEqual({ packed: 4 });
    await tapOn("pack");
    expect(await words(".status")).toBe("Only 1 is left: a box holds 5.");
    await view({ step: 8 });
    expect(await last()).toEqual({ packed: 4 });
    await hinted("peaches-21");
  });

  test.each(own)("lays the task of Сам %s, whose rows take no tap", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    const laid = await parts(tab());
    for (const group of scene.groups) expect(laid.has(group.id), group.id).toBe(true);
    await tapOn(...scene.groups.map((group) => group.id));
    expect(await states()).toEqual([]);
  });
});
