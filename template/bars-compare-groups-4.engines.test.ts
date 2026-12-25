// The lesson of one measure for three, grade 4, on the panel of bars over three strips, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's parts; a
// number written in every equal part of the three strips by a tap, Nora's 4 keeping its own, each
// wrong one a step answers in words of its own before the right one, which meets the scene's goal;
// the scene that tells the part laid where the scene before it stood, so that a ring stays on its
// piece; the fork's three suppositions, the brace of the 85 ringed by the two that break it; and the
// tasks of Сам laid. Every state is held to what the kind's rules give in Node, and every message to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "compare-groups-4-riddle"),
  key: vectorScene("bars", "compare-groups-4-key"),
  planes: vectorScene("bars", "compare-groups-4-planes"),
  fork: vectorScene("bars", "compare-groups-4-fork"),
  badges: vectorScene("bars", "compare-groups-4-badges"),
  box: vectorScene("bars", "compare-groups-4-box"),
  stones: vectorScene("bars", "compare-groups-4-stones"),
};

const own = [
  "compare-groups-fish-of-little-tiles",
  "compare-groups-a-week-of-skipping",
  "compare-groups-paths-through-the-wood",
  "compare-groups-sunflower-seeds-in-packets",
] as const;

const numbers = (...ns: readonly number[]) => ns.map((n) => `number-${n}`);
const options = (...ns: readonly number[]) => ns.map((n) => `option-${n}`);
const toKey = numbers(7, 12, 14, 28);
const toBox = numbers(8, 9, 18, 24);
const reasons = options(9, 24, 27, 36);
const tries = [17, 15, 25];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: what Nora's strip is made of, the piece in the way, the 84, the 7 parts.
    { scene: "key", moves: [], hidden: toKey },
    { scene: "key", moves: [] },
    { scene: "planes", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((unit, option) => ({ option, move: { suppose: { unit } } })),
    },
    { scene: "badges", moves: [] },
    { scene: "box", moves: [], hidden: toBox },
    { scene: "box", moves: [] },
    { scene: "stones", moves: [] },
    { scene: "stones", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of one measure for three on strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: StripsState };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (...ids: readonly string[]) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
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
  const none = (ids: readonly string[]) => ids.map(() => undefined);
  const chosenByTaps = async (...ids: readonly string[]) => {
    for (const id of ids) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  };
  /** The numbers tapped in turn, each written in the equal parts, the strips' own numbers beside them. */
  const writtenByTaps = async (written: number, ...ns: readonly number[]) => {
    for (const n of ns) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(written);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await chosenByTaps("24");
    await tapOn("option-24");
    expect(await last()).toEqual({ chosen: null });
    await hinted("zip");
  });

  test(
    "writes the key's part past Nora's 4, and nothing moves to the end of it",
    slow,
    async () => {
      await opened();
      const units = ["tim-1", "leo-1", "leo-2", "leo-3", "nora-1", "nora-2", "nora-3"];
      const all = [...units, "nora-more", "brace-1", "brace-2"];
      await view({ step: 1 });
      const stood = await places(all);
      expect(stood).not.toContain(undefined);
      expect(await places(toKey)).toEqual(none(toKey));
      // The piece in the way takes a finger on a phone's panel too.
      const more = (await parts(tab())).get("nora-more");
      expect(more?.width).toBeGreaterThanOrEqual(24);
      await hinted("nora-more", "brace-1");
      await hinted("tim", "leo", "nora");

      await view({ step: 2 });
      expect(await places(all)).toEqual(stood);
      await hinted("tim-1");
      await writtenByTaps(8, 28, 14, 7, 12);

      // The options stand where the numbers stood, and a ring of step 2 on its piece.
      await view({ step: 3 });
      expect(await places(all)).toEqual(stood);
      expect(await drawn("text.strip-number")).toBe(8);
      await hinted("nora");
      await chosenByTaps("36", "12", "48", "40");
    },
  );

  test("supposes each way of the fork, and rings the 85 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 4 });
    const strips = ["ava", "ben", "zoe", "zoe-more", "brace-1", "brace-2"];
    const laid = await places(strips);
    expect(laid).not.toContain(undefined);
    await hinted("zoe-more");
    for (const [option, broken] of [1, 0, 1].entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ supposed: { unit: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(5);
      // The ? still asks: Ben's number is the next step's.
      expect(await drawn("text.brace-number.asked")).toBe(1);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 5 });
    expect(await places(strips)).toEqual(laid);
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await hinted("ben");
    await chosenByTaps("34", "15", "40", "30");
  });

  test("writes a part of the robots' in Шкатулка, and asks for Dot's", slow, async () => {
    await opened();
    const strips = ["zip-1", "dot-1", "dot-2", "dot-3", "max-1", "max-4", "brace-1", "brace-2"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    await view({ step: 6 });
    expect(await places(strips)).toEqual(stood);
    expect(await places(toBox)).toEqual(none(toBox));
    await hinted("zip", "dot", "max");
    await view({ step: 7 });
    await hinted("zip-1");
    await writtenByTaps(8, 24, 18, 8, 9);
    await view({ step: 8 });
    expect(await places(strips)).toEqual(stood);
    await hinted("dot");
    await chosenByTaps("9", "24", "36", "27");
    await view({ step: 9 });
    expect(await places(strips)).toEqual(stood);
    expect(await places(reasons)).toEqual(none(reasons));
  });

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    if (!isStrips(scene)) throw new Error("a scene of strips");
    const ids = [...scene.strips.map(({ id }) => id), "brace-1", "brace-2"];
    expect(await places(ids)).not.toContain(undefined);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});
