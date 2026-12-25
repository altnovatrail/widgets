// The lesson of several equal parts, grade 4, on the panel of bars over strips, in the engines, as
// the platform's host plays it at a phone's width: the riddle's guess, a number, by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part; two
// fifths cut and crossed out by taps, whichever parts are tapped, the 48 standing over what is left
// only while just two are gone, and each wrong state the step names; the bar in its place from step
// to step, each with options of its own; the fork's three suppositions, each option in one move, the
// brace of the 120 ringed by the wrong ones; Шкатулка's two thirds; and the tasks of Сам laid. Every
// state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { StripsMove, StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "fractions-4-riddle"),
  lanterns: vectorScene("bars", "fractions-4-lanterns"),
  known: vectorScene("bars", "fractions-4-known"),
  part: vectorScene("bars", "fractions-4-part"),
  fork: vectorScene("bars", "fractions-4-fork"),
  whole: vectorScene("bars", "fractions-4-whole"),
  stars: vectorScene("bars", "fractions-4-stars"),
};

/** The tasks of Сам, with the parts each lays. */
const own = [
  ["fractions-sailing-boats-in-harbour", ["boats", "boats-9", "brace-1", "brace-2"]],
  ["fractions-red-tulips-in-bed", ["red", "yellow", "brace-1", "brace-2"]],
  ["fractions-lamps-on-a-string", ["yellow", "blue", "brace-1", "brace-2"]],
  ["fractions-boat-trip-still-to-go", ["trip", "trip-8", "brace-1", "brace-2"]],
] as const;

/** A whole cut once and two of its parts taken, as the later steps of a stage open. */
const cutTwo = (bar: string): readonly StripsMove[] => [
  { cut: { bar, count: 1 } },
  { take: { bar, count: 2 } },
];
const tries: readonly StripsMove[] = [120, 15, 40].map((unit) => ({ suppose: { unit } }));

const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const numbers = options(32, 64, 80, 240);
const totals = options(10, 30, 40, 60);
const scissors = ["cut-lanterns", "undo"];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "lanterns", moves: [], hidden: numbers },
    { scene: "known", moves: cutTwo("lanterns"), hidden: ["cut-lanterns"] },
    { scene: "part", moves: cutTwo("lanterns"), hidden: ["cut-lanterns"] },
    { scene: "lanterns", moves: cutTwo("lanterns"), hidden: ["cut-lanterns"] },
    { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
    { scene: "whole", moves: [] },
    { scene: "stars", moves: [], hidden: totals },
    { scene: "stars", moves: cutTwo("stars"), hidden: ["cut-stars"] },
  ],
};

describe.each(engines())("the lesson of several equal parts on strips in %s", (engine) => {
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
  /** Where the parts named lie, those a step hides or no cut has made as none. */
  const places = async (...ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const none = (ids: readonly string[]) => ids.map(() => undefined);
  /** Taps the parts named in turn, each to the parts taken it leaves, and the known brace's stand. */
  const taps = async (bar: string, ...each: readonly (readonly [string, number])[]) => {
    for (const [part, taken] of each) {
      await tapOn(part);
      expect(await last(), part).toEqual({ cuts: { [bar]: [taken] }, chosen: null });
      const [brace] = await places("brace-2");
      expect(brace !== undefined, `the known number at ${taken} taken`).toBe(taken === 2);
    }
  };
  /** Taps the options by their numbers in turn, each to the state with it chosen. */
  const chooses = async (state: StripsState, ...each: readonly number[]) => {
    for (const n of each) {
      await tapOn(`option-${n}`);
      expect(await last()).toEqual({ ...state, chosen: String(n) });
    }
  };

  test("chooses the riddle's guess by a tap on a number, and lets it go", slow, async () => {
    await opened();
    await chooses({}, 60, 30);
    await tapOn("option-30");
    expect(await last()).toEqual({ chosen: null });
    await hinted("window");
  });

  test(
    "crosses out two fifths, whichever are tapped, and only then says the 48",
    slow,
    async () => {
      await opened();
      await view({ step: 1 });
      const laid = await places("lanterns", "brace-1", ...scissors);
      expect(await places(...numbers, "brace-2")).toEqual(none([...numbers, "brace-2"]));
      await hinted("cut-lanterns");
      await taps(
        "lanterns",
        ["cut-lanterns", 0],
        ["lanterns-1-4", 1],
        ["lanterns-1-5", 2],
        ["lanterns-1-3", 3],
        ["lanterns-1-4", 4],
        ["lanterns-1-5", 5],
        ["lanterns-1-1", 4],
        ["lanterns-1-2", 3],
        ["lanterns-1-3", 2],
      );
      expect(await drawn(".strip-cross")).toBe(2);
      expect(await places("lanterns", "brace-1", ...scissors)).toEqual(laid);
      await tapOn("cut-lanterns");
      expect(await words(".status")).toBe("Everything is cut already.");
    },
  );

  test("asks the key's three numbers on one bar, each step's its own", slow, async () => {
    await opened();
    await view({ step: 1 });
    const strip = await places("lanterns", "brace-1");
    const cut = { cuts: { lanterns: [2] } };
    const asks = [
      [2, "brace-2", [5, 2, 3]],
      [3, "lanterns-1-3", [48, 24, 16]],
      [4, "lanterns", [240, 64, 32, 80]],
    ] as const;
    let known: unknown;
    for (const [step, part, each] of asks) {
      await view({ step });
      expect(await last()).toEqual({ ...cut, chosen: null });
      expect(await places("lanterns", "brace-1")).toEqual(strip);
      expect(await places(...scissors)).toEqual(none(scissors));
      const [brace] = await places("brace-2");
      expect(brace).toBeDefined();
      expect(brace).toEqual(known ?? brace);
      known = brace;
      await hinted(part);
      await chooses(cut, ...each);
    }
  });

  test("supposes one part of the fork, and rings the 120 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 5 });
    const laid = await places("cards", "cards-1", "brace-1");
    expect(await drawn("text.brace-number.asked")).toBe(0);
    await hinted("brace-1");
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 5, option });
      const move = tries[option] as Extract<StripsMove, { suppose: unknown }>;
      expect(await last()).toEqual({ supposed: move.suppose });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(8);
      expect(await places("cards", "cards-1", "brace-1")).toEqual(laid);
    }
    // The bar stands clean again, and nothing says one part.
    await view({ step: 6 });
    expect(await places("cards", "cards-1", "brace-1")).toEqual(laid);
    expect(await drawn("text.strip-number")).toBe(0);
    expect(await drawn("text.brace-number.asked")).toBe(1);
    await hinted("cards");
    await chooses({}, 960, 160, 40, 320);
  });

  test("crosses out Шкатулка's two thirds, then asks how many stars", slow, async () => {
    await opened();
    await view({ step: 7 });
    const strip = await places("stars", "brace-1");
    expect(await places(...totals)).toEqual(none(totals));
    await hinted("cut-stars");
    await taps(
      "stars",
      ["cut-stars", 0],
      ["stars-1-3", 1],
      ["stars-1-2", 2],
      ["stars-1-3", 3],
      ["stars-1-1", 2],
    );
    await view({ step: 8 });
    const cut = { cuts: { stars: [2] } };
    expect(await last()).toEqual({ ...cut, chosen: null });
    expect(await places("stars", "brace-1")).toEqual(strip);
    await hinted("brace-2");
    await chooses(cut, 60, 40, 10, 30);
  });

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (name, laid) => {
    await open({ scene: vectorScene("bars", name), mode: "child", learner_moves: false });
    await narrowed();
    expect(await places(...laid)).not.toContain(undefined);
    expect(await drawn("text.brace-number.asked")).toBe(1);
    await tapOn(...laid);
    expect(await states()).toEqual([]);
  });
});
