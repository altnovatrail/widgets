// The lesson of ages and the gap, grade 4, on the panel of bars over strips, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess by a tap; the lesson's stages laid
// by view, each hint of its data a call of highlight on its step's parts; two ages in bars that keep
// their rows from the year of now to the year asked about; the brace of the gap hidden until its
// parts are found, and nothing moved as it comes; a number written in every part by a tap, each
// wrong one a step answers in words of its own before the right one; the fork's three suppositions,
// the brace of the 30 ringed by the two that break it; and the tasks of Сам laid. Every state is
// held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "ages-4-riddle"),
  ages: vectorScene("bars", "ages-4-ages"),
  key: vectorScene("bars", "ages-4-key"),
  years: vectorScene("bars", "ages-4-years"),
  fork: vectorScene("bars", "ages-4-fork"),
  ago: vectorScene("bars", "ages-4-ago"),
  box: vectorScene("bars", "ages-4-box"),
  tim: vectorScene("bars", "ages-4-tim"),
};

const own = [
  "ages-juan-and-gran-later",
  "ages-violin-teacher-and-jonas",
  "ages-kenji-and-daughter-aiko",
  "ages-tortoise-sami-and-parrot",
] as const;

const gap = ["brace-1", "brace-2", ...[12, 16, 19, 48].map((n) => `number-${n}`)];
const reasons = [10, 20, 26, 32].map((n) => `option-${n}`);
const tries = [10, 17, 15];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: the gap now, what it is in the other year and its parts, a part's number, the years.
    { scene: "ages", moves: [] },
    { scene: "key", moves: [], hidden: gap },
    { scene: "key", moves: [] },
    { scene: "years", moves: [] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((unit, option) => ({ option, move: { suppose: { unit } } })),
    },
    { scene: "ago", moves: [] },
    { scene: "box", moves: [], hidden: ["brace-1"] },
    { scene: "tim", moves: [] },
    { scene: "tim", moves: [], hidden: reasons },
  ],
};

describe.each(engines())("the lesson of ages and the gap on strips in %s", (engine) => {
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
  /** The rows of the strips named: where each lies from the top, and how high. */
  const rows = async (...ids: readonly string[]) =>
    (await places(ids)).map((place) => [place?.[1], place?.[3]]);
  const chosenByTaps = async (...ids: readonly string[]) => {
    for (const id of ids) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  };
  /** The numbers tapped in turn, each written in the equal parts, so many of them. */
  const writtenByTaps = async (units: number, ...ns: readonly number[]) => {
    for (const n of ns) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
      expect(await drawn("text.strip-number")).toBe(units);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await chosenByTaps("20");
    await tapOn("option-20");
    expect(await last()).toEqual({ chosen: null });
    await hinted("tim", "mum");
  });

  test("finds the key's gap now, then in the parts of the other year", slow, async () => {
    await opened();
    await view({ step: 1 });
    await hinted("brace-1");
    await chosenByTaps("57", "66", "52", "48");
    const lines = await rows("sam", "gran");
    expect(lines.flat()).not.toContain(undefined);

    const units = ["sam-1", "gran-1", "gran-2", "gran-3", "gran-4"];
    await view({ step: 2 });
    expect(await rows("sam", "gran")).toEqual(lines);
    const stood = await places(units);
    expect(stood).not.toContain(undefined);
    // Each part takes a finger's ring on a phone's panel.
    for (const place of stood) expect(place?.[2]).toBeGreaterThanOrEqual(24);
    expect(await places(gap)).toEqual(none(gap));
    expect(await drawn("path.strip-brace")).toBe(0);
    await hinted("sam", "gran");

    await view({ step: 3 });
    expect(await places(units)).toEqual(stood);
    expect(await drawn("path.strip-brace")).toBe(2);
    await hinted("brace-1");
    await writtenByTaps(5, 12, 19, 48, 16);

    await view({ step: 4 });
    expect(await rows("now", "then")).toEqual(lines);
    await hinted("brace-1");
    await chosenByTaps("16", "3", "25", "7");
  });

  test("supposes each way of the fork, and rings the 30 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 5 });
    const strips = ["nina-1", "dad-1", "dad-2", "dad-3", "brace-1"];
    const laid = await places(strips);
    expect(laid).not.toContain(undefined);
    await hinted("brace-1");
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 5, option });
      expect(await last()).toEqual({ supposed: { unit: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(4);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 6 });
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await hinted("brace-1");
    await chosenByTaps("15", "11", "36", "6");
  });

  test("writes the one part of the gap in Шкатулка, and asks for the years", slow, async () => {
    await opened();
    await view({ step: 7 });
    expect(await places(["brace-1"])).toEqual([undefined]);
    expect(await places(["mum-2", "brace-2"])).not.toContain(undefined);
    await hinted("mum-2");
    await writtenByTaps(3, 16, 13, 52, 26);
    await view({ step: 8 });
    const strips = ["now", "then", "brace-1"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    await hinted("brace-1");
    await chosenByTaps("26", "10", "32", "20");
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
