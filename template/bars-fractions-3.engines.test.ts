// The lesson of parts of a whole, grade 3, on the panel of bars over strips, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess, a word, by a tap; the lesson's
// stages laid by view, each hint of its data a call of highlight on its step's part; a third cut and
// crossed out by taps, whichever part is tapped, and given back; what is left cut again with the bar
// in its place, each wrong state a step names reached by taps, a cut too early refused in words; the
// fork's three suppositions, each option in one move, the brace of the 12 ringed by the wrong ones;
// Шкатулка's three cuts; and the tasks of Сам laid, their bars uncut. Every state is held to what
// the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { bars } from "../kinds/bars/index.ts";
import { isStrips } from "../kinds/bars/modes.ts";
import type { StripsMove, StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("bars", "fractions-3-riddle"),
  third: vectorScene("bars", "fractions-3-third"),
  rest: vectorScene("bars", "fractions-3-rest"),
  fork: vectorScene("bars", "fractions-3-fork"),
  whole: vectorScene("bars", "fractions-3-whole"),
  box: vectorScene("bars", "fractions-3-box"),
};

/** The tasks of Сам, with the parts each lays: a brace over a cut not made yet is none. */
const own = [
  ["fractions-parcel-van-noon", ["parcels", "brace-1"], ["brace-2"]],
  ["fractions-cows-drink-in-evening", ["water", "brace-1"], ["brace-2"]],
  ["fractions-trees-watered-twice", ["trees", "brace-1"], ["brace-2"]],
  ["fractions-boats-more-blue", ["red", "blue", "brace-1", "brace-2"], []],
] as const;

const cut = (bar: string): StripsMove => ({ cut: { bar, count: 1 } });
const take = (bar: string): StripsMove => ({ take: { bar, count: 1 } });
const cuts = (bar: string, count: number): readonly StripsMove[] =>
  Array.from({ length: count }, () => [cut(bar), take(bar)]).flat();
const tries: readonly StripsMove[] = [3, 4, 12].map((unit) => ({ suppose: { unit } }));

const options = (...labels: readonly number[]) => labels.map((label) => `option-${label}`);
const third = options(30, 60, 87);
const rest = options(20, 30, 40, 57);
const sheets = options(8, 12, 16);

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "third", moves: [], hidden: third },
    { scene: "third", moves: cuts("buttons", 1) },
    { scene: "rest", moves: cuts("buttons", 1), hidden: rest },
    { scene: "rest", moves: cuts("buttons", 2) },
    { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
    { scene: "whole", moves: [] },
    { scene: "box", moves: [], hidden: sheets },
    { scene: "box", moves: cuts("paper", 3) },
  ],
};

describe.each(engines())("the lesson of parts of a whole on strips in %s", (engine) => {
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
  /** Taps the parts named in turn, each tap to the parts taken at each cut it leaves. */
  const taps = async (bar: string, ...each: readonly (readonly [string, readonly number[]])[]) => {
    for (const [part, taken] of each) {
      await tapOn(part);
      expect(await last(), part).toEqual({ cuts: { [bar]: taken }, chosen: null });
    }
  };

  test("chooses the riddle's guess by a tap on a word, and lets it go", slow, async () => {
    await opened();
    await tapOn("option-ines");
    expect(await last()).toEqual({ chosen: "ines" });
    await tapOn("option-ines");
    expect(await last()).toEqual({ chosen: null });
    await tapOn("option-same");
    expect(await last()).toEqual({ chosen: "same" });
    await hinted("paper");
  });

  test("cuts the key's third, whichever part is tapped, then waits for the 60", slow, async () => {
    await opened();
    await view({ step: 1 });
    const strip = await places("buttons", "brace-1");
    const row = await places("cut-buttons", "undo");
    expect(await places(...third, "brace-2")).toEqual(none([...third, "brace-2"]));
    await hinted("cut-buttons");
    await taps(
      "buttons",
      ["cut-buttons", [0]],
      ["buttons-1-3", [1]],
      ["buttons-1-2", [2]],
      ["buttons-1-1", [1]],
    );
    expect(await drawn(".strip-cross")).toBe(1);
    expect(await places("buttons", "brace-1", "cut-buttons", "undo")).toEqual([...strip, ...row]);
    const [asked] = await places("brace-2");
    expect(asked).toBeDefined();
    await tapOn("cut-buttons");
    expect(await words(".status")).toBe("Everything is cut already.");

    await view({ step: 2 });
    expect(await last()).toEqual({ cuts: { buttons: [1] }, chosen: null });
    expect(await places("buttons", "brace-1", "brace-2")).toEqual([...strip, asked]);
    await hinted("buttons-1-1");
    for (const id of ["30", "87", "60"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ cuts: { buttons: [1] }, chosen: id });
    }
  });

  test("cuts only what is left, the bar in its place, and gives a part back", slow, async () => {
    await opened();
    await view({ step: 2 });
    const strip = await places("buttons", "brace-1", "buttons-1-1");
    await view({ step: 3 });
    expect(await places("buttons", "brace-1", "buttons-1-1")).toEqual(strip);
    expect(await places(...rest, "option-60")).toEqual(none([...rest, "option-60"]));
    await hinted("cut-buttons");
    // The trap, a third of all again; it given back; then a cut before Maya has taken a part.
    await taps("buttons", ["buttons-1-3", [2]], ["buttons-1-2", [1]], ["buttons-1-1", [0]]);
    await tapOn("cut-buttons");
    expect(await words(".status")).toBe("First cross out a part that is taken.");
    await taps(
      "buttons",
      ["buttons-1-1", [1]],
      ["cut-buttons", [1, 0]],
      ["buttons-2-3", [1, 1]],
      ["buttons-2-3", [1, 2]],
      ["buttons-2-1", [1, 1]],
      ["undo", [1, 2]],
      ["undo", [1, 1]],
    );
    const small = await places("buttons-2-1", "buttons-2-2", "buttons-2-3");
    for (const part of small) expect(part?.[2]).toBeGreaterThanOrEqual(24);

    await view({ step: 4 });
    expect(await last()).toEqual({ cuts: { buttons: [1, 1] }, chosen: null });
    expect(await places("buttons", "brace-1", "buttons-1-1")).toEqual(strip);
    expect(await places("buttons-2-1", "buttons-2-2", "buttons-2-3")).toEqual(small);
    await hinted("buttons-2-1");
    for (const id of ["30", "20", "57", "40"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ cuts: { buttons: [1, 1] }, chosen: id });
    }
  });

  test("supposes one part of the fork, and rings the 12 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 5 });
    const laid = await places("stickers", "stickers-1", "brace-1");
    expect(await drawn("text.brace-number.asked")).toBe(0);
    await hinted("stickers-1");
    for (const [option, broken] of [1, 0, 1].entries()) {
      await view({ step: 5, option });
      const move = tries[option] as Extract<StripsMove, { suppose: unknown }>;
      expect(await last()).toEqual({ supposed: move.suppose });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await drawn("text.strip-number.trying")).toBe(4);
      expect(await places("stickers", "stickers-1", "brace-1")).toEqual(laid);
    }
    // The bar stands clean again, and nothing says one part.
    await view({ step: 6 });
    expect(await places("stickers", "stickers-1", "brace-1")).toEqual(laid);
    expect(await drawn("text.strip-number")).toBe(0);
    expect(await drawn("text.brace-number.asked")).toBe(1);
    await hinted("stickers");
    for (const id of ["15", "4", "48", "16"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("cuts Шкатулка's paper three times, a part taken of each cut", slow, async () => {
    await opened();
    await view({ step: 7 });
    const strip = await places("paper", "brace-1");
    await hinted("cut-paper");
    await taps("paper", ["cut-paper", [0]]);
    await tapOn("cut-paper");
    expect(await words(".status")).toBe("First cross out a part that is taken.");
    await taps(
      "paper",
      ["paper-1-2", [1]],
      ["cut-paper", [1, 0]],
      ["paper-2-1", [1, 1]],
      ["cut-paper", [1, 1, 0]],
      ["paper-3-2", [1, 1, 1]],
    );
    expect(await places("paper", "brace-1")).toEqual(strip);
    const thirds = await places("paper-1-1", "paper-2-1", "paper-3-1");
    // The three parts taken are as long as each other, and wide enough for a finger.
    for (const part of thirds) {
      expect(part?.[2]).toBeCloseTo(thirds[0]?.[2] ?? 0, 0);
      expect(part?.[2]).toBeGreaterThanOrEqual(24);
    }
    await view({ step: 8 });
    expect(await last()).toEqual({ cuts: { paper: [1, 1, 1] }, chosen: null });
    expect(await places("paper-1-1", "paper-2-1", "paper-3-1")).toEqual(thirds);
    await hinted("paper-1-1");
    for (const id of ["12", "16", "8"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ cuts: { paper: [1, 1, 1] }, chosen: id });
    }
  });

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (...task) => {
    const [name, laid, waiting] = task;
    await open({ scene: vectorScene("bars", name), mode: "child", learner_moves: false });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    expect(isStrips(scene)).toBe(true);
    expect(await places(...laid)).not.toContain(undefined);
    // No button is laid, for the host takes every touch of a task: the cut is the pen's.
    const [bar] = laid;
    const gone = [...waiting, `cut-${bar}`, "undo"];
    expect(await places(...gone)).toEqual(none(gone));
    await tapOn(...laid);
    expect(await states()).toEqual([]);
  });
});
