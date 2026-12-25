// The lesson of equal groups, grade 3, on the panel of bars over strips, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess by a tap; the lesson's stages laid
// by view, each hint of its data a call of highlight on its step's part; the trays turned into the
// buns with the strip in its place; the bags and the tins cut off by taps, one more refused in
// words, and the part left over a finger wide; the fork's three suppositions, each option in one
// move, the brace of the 60 ringed by the wrong ones and the "?" left asking by the right one; and
// the tasks of Сам laid. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips, isThings } from "../kinds/bars/modes.ts";
import type { StripsMove, StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "equal-groups-3-riddle"),
  trays: vectorScene("bars", "equal-groups-3-trays"),
  bags: vectorScene("bars", "equal-groups-3-bags"),
  fork: vectorScene("bars", "equal-groups-3-fork"),
  box: vectorScene("bars", "equal-groups-3-box"),
  tins: vectorScene("bars", "equal-groups-3-tins"),
};

const own = [
  "equal-groups-fish-into-big-tanks",
  "equal-groups-goats-that-stay",
  "equal-groups-camp-minibuses",
  "equal-groups-carrots-for-how-many-days",
] as const;

const cuts = (bar: string, count: number): StripsMove => ({ cut: { bar, count } });
const tries: readonly StripsMove[] = [
  { suppose: { asked: 64 } },
  { suppose: { asked: 20 } },
  { suppose: { unit: 20 } },
];

const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const bagsAsked = options(7, 8, 9, 35);
const tinsAsked = options(3, 4, 5, 40);
const pens = options(20, 64, 140, 420);

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "trays", moves: [] },
    { scene: "bags", moves: [], hidden: bagsAsked },
    { scene: "bags", moves: [cuts("buns", 7)], hidden: [...bagsAsked, "cut-buns"] },
    { scene: "bags", moves: [cuts("buns", 7)], hidden: ["cut-buns"] },
    {
      scene: "fork",
      moves: [],
      hidden: pens,
      fork: tries.map((move, option) => ({ option, move })),
    },
    { scene: "fork", moves: [] },
    { scene: "box", moves: [] },
    { scene: "tins", moves: [], hidden: tinsAsked },
    { scene: "tins", moves: [cuts("crayons", 4)], hidden: ["cut-crayons"] },
  ],
};

describe.each(engines())("the lesson of equal groups on strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: StripsState };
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
  const places = async (...ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await tapOn("option-4");
    expect(await last()).toEqual({ chosen: "4" });
    await tapOn("option-4");
    expect(await last()).toEqual({ chosen: null });
    expect(await places("brace-1")).toEqual([undefined]);
    await hinted("boxes");
  });

  test("turns the trays into the buns in their place, and cuts the bags off", slow, async () => {
    await opened();
    await view({ step: 1 });
    const strip = await places("trays", "brace-1");
    await hinted("trays");

    await view({ step: 2 });
    expect(await places("buns", "brace-1")).toEqual(strip);
    expect(await places(...bagsAsked)).toEqual([undefined, undefined, undefined, undefined]);
    const buttons = await places("cut-buns", "undo");
    await hinted("cut-buns");
    for (let n = 1; n <= 7; n++) await tapOn("cut-buns");
    expect(await last()).toEqual({ cuts: { buns: 7 }, chosen: null });
    await tapOn("cut-buns");
    expect(await words(".status")).toBe("Only 1 is left: a piece holds 5.");
    await tapOn("undo");
    expect(await last()).toEqual({ cuts: { buns: 6 }, chosen: null });
    await tapOn("cut-buns");
    expect(await places("buns", "brace-1", "cut-buns", "undo")).toEqual([...strip, ...buttons]);

    // Step 3 waits for the part left over, which a finger takes; step 4 for the bags.
    await view({ step: 3 });
    expect(await last()).toEqual({ cuts: { buns: 7 }, chosen: null });
    expect(await places("buns", "brace-1", "cut-buns", "undo")).toEqual([
      ...strip,
      undefined,
      undefined,
    ]);
    const [rest] = await places("buns-rest");
    expect(rest?.[2]).toBeGreaterThanOrEqual(23.5);
    await hinted("buns");
    await view({ step: 4 });
    expect(await places("buns", "brace-1", "buns-rest")).toEqual([...strip, rest]);
    await hinted("buns-rest");
  });

  test("supposes each option of the fork, the right one with the 140 unsaid", slow, async () => {
    await opened();
    await view({ step: 5 });
    const laid = await places("three", "seven", "brace-1", "brace-2");
    await hinted("three");
    const seen = [
      { broken: 1, asks: "64", units: 0 },
      { broken: 1, asks: "20", units: 0 },
      { broken: 0, asks: "?", units: 10 },
    ];
    for (const [option, move] of tries.entries()) {
      await view({ step: 5, option });
      expect(await last()).toEqual({
        supposed: "suppose" in move ? move.suppose : null,
        chosen: null,
      });
      const now = seen[option];
      expect(await drawn("rect.strip-broken")).toBe(now?.broken);
      expect(await drawn("text.strip-number.trying")).toBe(now?.units);
      const asks = now?.asks === "?" ? "text.brace-number.asked" : "text.brace-number.trying";
      expect(await words(asks)).toBe(now?.asks);
      expect(await places("three", "seven")).toEqual(laid.slice(0, 2));
    }
    await view({ step: 6 });
    expect(await drawn("text.strip-number.trying")).toBe(0);
    await tapOn("option-140");
    expect(await last()).toEqual({ supposed: null, chosen: "140" });
  });

  test("cuts Шкатулка's crayons into tins, 40 of them left", slow, async () => {
    await opened();
    await view({ step: 7 });
    const strip = await places("boxes", "brace-1");
    await hinted("boxes");
    await view({ step: 8 });
    expect(await places("crayons", "brace-1")).toEqual(strip);
    for (let n = 0; n < 4; n++) await tapOn("cut-crayons");
    expect(await last()).toEqual({ cuts: { crayons: 4 }, chosen: null });
    await tapOn("cut-crayons");
    expect(await words(".status")).toBe("Only 40 are left: a piece holds 50.");
    await view({ step: 9 });
    expect(await last()).toEqual({ cuts: { crayons: 4 }, chosen: null });
    await hinted("crayons-rest");
  });

  test.each(own)("lays the task of Сам %s, whose panel takes no tap", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    const laidOut = isStrips(scene) ? scene.strips : isThings(scene) ? scene.groups : [];
    const ids = laidOut.map(({ id }) => id);
    expect(ids).not.toEqual([]);
    const laid = await parts(tab());
    for (const id of ids) expect(laid.has(id), id).toBe(true);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});
