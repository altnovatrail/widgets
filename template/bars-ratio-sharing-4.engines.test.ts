// The lesson of sharing in parts, grade 4, on the panel of bars over strips of which none is one
// part, in the engines, as the platform's host plays it at a phone's width: the riddle's guess by a
// tap; the lesson's stages laid by view, each hint of its data a call of highlight on its step's
// parts; the brace of the 42 hidden while the learner rings the parts it covers, and back in its
// place after; a number written in every part of both strips by a tap, each wrong one a step answers
// in words of its own before the right one; the scene that tells the part laid where the scene before
// it stood, so that a ring stays on its part; the fork's three suppositions, the brace of the 48
// ringed by the two that break it; and the tasks of Сам laid. Every state is held to what the kind's
// rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "ratio-sharing-4-riddle"),
  key: vectorScene("bars", "ratio-sharing-4-key"),
  tiles: vectorScene("bars", "ratio-sharing-4-tiles"),
  fork: vectorScene("bars", "ratio-sharing-4-fork"),
  stamps: vectorScene("bars", "ratio-sharing-4-stamps"),
  box: vectorScene("bars", "ratio-sharing-4-box"),
  nuts: vectorScene("bars", "ratio-sharing-4-nuts"),
};

const own = [
  "ratio-sharing-paper-cranes-of-two",
  "ratio-sharing-canoes-on-a-lake",
  "ratio-sharing-drink-in-a-barrel",
  "ratio-sharing-letters-and-parcels-in-a-van",
] as const;

const numbers = (...ns: readonly number[]) => ns.map((n) => `number-${n}`);
const options = (...ns: readonly number[]) => ns.map((n) => `option-${n}`);
const toKey = numbers(6, 14, 21, 42);
const sums = options(56, 70, 98, 112);
const reasons = options(10, 30, 35, 40);
const tries = [48, 6, 16];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: the extra parts, how to find one, its number, how many parts in all, the tiles.
    { scene: "key", moves: [], hidden: ["brace-1", ...toKey] },
    { scene: "key", moves: [], hidden: toKey },
    { scene: "key", moves: [] },
    { scene: "tiles", moves: [], hidden: sums },
    { scene: "tiles", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((unit, option) => ({ option, move: { suppose: { unit } } })),
    },
    { scene: "stamps", moves: [] },
    { scene: "box", moves: [] },
    { scene: "nuts", moves: [] },
    { scene: "nuts", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of sharing in parts on strips in %s", (engine) => {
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
  /** The numbers tapped in turn, each written in every part of both strips. */
  const writtenByTaps = async (units: number, ...ns: readonly number[]) => {
    for (const n of ns) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(units);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await chosenByTaps("35");
    await tapOn("option-35");
    expect(await last()).toEqual({ chosen: null });
    await hinted("tik", "tuk");
  });

  test("keeps the key's parts in place from the ring to the tiles in all", slow, async () => {
    await opened();
    const units = ["blue-1", "blue-2", ...[1, 2, 3, 4, 5].map((n) => `yellow-${n}`)];
    const all = [...units, "brace-2"];
    await view({ step: 1 });
    const stood = await places(all);
    expect(stood).not.toContain(undefined);
    // A part to ring takes a finger on a phone's panel too.
    for (const [, , width, height] of stood.slice(0, units.length) as number[][]) {
      expect(width).toBeGreaterThanOrEqual(24);
      expect(height).toBeGreaterThanOrEqual(24);
    }
    // The brace of the 42 would show which parts are extra.
    expect(await places(["brace-1", ...toKey])).toEqual(none(["brace-1", ...toKey]));
    await hinted("blue");

    await view({ step: 2 });
    expect(await places(all)).toEqual(stood);
    const ahead = await places(["brace-1"]);
    expect(ahead).not.toContain(undefined);
    await hinted("brace-1");

    await view({ step: 3 });
    expect(await places([...all, "brace-1"])).toEqual([...stood, ...ahead]);
    await hinted("yellow-3");
    await writtenByTaps(7, 42, 21, 6, 14);

    // The options stand where the numbers stood, and a ring of the first step on its part.
    await view({ step: 4 });
    expect(await places([...all, "brace-1"])).toEqual([...stood, ...ahead]);
    expect(await places(sums)).toEqual(none(sums));
    expect(await drawn("text.strip-number")).toBe(7);
    await hinted("brace-2");
    await view({ step: 5 });
    expect(await places([...all, "brace-1"])).toEqual([...stood, ...ahead]);
    await hinted("blue", "yellow");
    await chosenByTaps("70", "56", "112", "98");
  });

  test("supposes each way of the fork, and rings the 48 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 6 });
    const strips = ["nora", "emil", "nora-1", "nora-3", "emil-1", "emil-5", "brace-1"];
    const laid = await places(strips);
    expect(laid).not.toContain(undefined);
    await hinted("nora");
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 6, option });
      expect(await last()).toEqual({ supposed: { unit: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(8);
      // Nothing asks yet: Emil's number is the next step's.
      expect(await drawn("text.brace-number.asked")).toBe(0);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 7 });
    expect(await places(strips)).toEqual(laid);
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await hinted("emil");
    await chosenByTaps("48", "16", "128", "80");
  });

  test("writes a part of the nuts in Шкатулка, and asks for Tik's", slow, async () => {
    await opened();
    const strips = ["tik-1", "tik-3", "tuk-1", "tuk-4", "brace-1", "brace-2"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    await view({ step: 8 });
    expect(await places(strips)).toEqual(stood);
    await hinted("brace-1");
    await writtenByTaps(7, 35, 70, 7, 10);
    await view({ step: 9 });
    expect(await places(strips)).toEqual(stood);
    await hinted("tik");
    await chosenByTaps("10", "35", "40", "30");
    await view({ step: 10 });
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
