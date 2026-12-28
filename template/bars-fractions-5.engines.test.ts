// The lesson of a part of the rest, grade 5, on the panel of bars over strips, in the engines, as
// the platform's host plays it at a phone's width: the riddle's guess, a number, by a tap; the
// lesson's stages laid by view, each hint of its data a call of highlight on its step's part; three
// eighths cut and crossed out by taps, then a third of what is left, the braces over the parts sold
// and over the tickets left standing only while just the told parts are gone, and the first cut
// changed and given back by the arrow; the bar in its place through the key's six steps, each with
// options of its own; the fork's three suppositions, each option in one move, the brace of the 20
// ringed by the wrong ones; Шкатулка's two cuts and how many are left; and the tasks of Сам laid,
// their bars cut already. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { StripsMove, StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `fractions-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  first: lesson("first"),
  tickets: lesson("tickets"),
  known: lesson("known"),
  rest: lesson("rest"),
  eighth: lesson("eighth"),
  whole: lesson("whole"),
  fork: lesson("balloons"),
  noon: lesson("noon"),
  nuts: lesson("nuts"),
  left: lesson("left"),
};

/** The tasks of Сам, with the parts each lays: the last small part of its bar and its braces. */
const own = [
  ["fractions-umbrellas-lost-things", ["umbrellas-2-4", "brace-1", "brace-2", "brace-4"]],
  ["fractions-dumplings-for-a-party", ["dumplings-2-4", "brace-1", "brace-2", "brace-3"]],
  ["fractions-hikers-three-paths", ["hikers-2-3", "brace-1", "brace-2", "brace-3"]],
  ["fractions-logs-three-evenings", ["logs-3-3", "brace-1", "brace-3", "brace-5"]],
] as const;

const monday: readonly StripsMove[] = [
  { cut: { bar: "tickets", count: 1 } },
  { take: { bar: "tickets", count: 3 } },
];
const tries = [120, 40, 60];
const scissors = ["cut-tickets", "undo"];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "first", moves: [], hidden: ["brace-1", "brace-2", "brace-3"] },
    { scene: "tickets", moves: monday, hidden: ["brace-4"] },
    { scene: "known", moves: [], hidden: ["brace-4"] },
    { scene: "rest", moves: [], hidden: ["brace-5"] },
    { scene: "eighth", moves: [], hidden: ["brace-4"] },
    { scene: "whole", moves: [] },
    {
      scene: "fork",
      moves: [],
      hidden: ["brace-4"],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
    { scene: "noon", moves: [] },
    { scene: "nuts", moves: [] },
    { scene: "left", moves: [] },
  ],
};

describe.each(engines())("the lesson of a part of the rest on strips in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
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
  /** Where a bar begins and how high it stands: one with buttons ends 8 px short of one without. */
  const corner = async (bar: string) => (await places(bar))[0]?.slice(0, 2);
  const stand = async (...ids: readonly string[]) =>
    (await places(...ids)).map((place) => place !== undefined);
  /** Taps the parts named in turn, each to the parts taken at every cut it leaves. */
  const taps = async (bar: string, ...each: readonly (readonly [string, readonly number[]])[]) => {
    for (const [part, taken] of each) {
      await tapOn(part);
      expect(await last(), part).toEqual({ cuts: { [bar]: taken } });
    }
  };
  /** Taps the options by their numbers in turn, each to the state with it chosen. */
  const chooses = async (...each: readonly number[]) => {
    for (const n of each) {
      await tapOn(`option-${n}`);
      expect(await last()).toEqual({ chosen: String(n) });
    }
  };

  test("chooses the riddle's guess by a tap on a number, and lets it go", slow, async () => {
    await opened();
    await hinted("bowl");
    await chooses(12, 8);
    await tapOn("option-8");
    expect(await last()).toEqual({ chosen: null });
  });

  test("crosses out three eighths, whichever are tapped", slow, async () => {
    await opened();
    await view({ step: 1 });
    const laid = await places("tickets", ...scissors);
    expect(await stand("brace-1", "brace-2", "brace-3", "brace-4")).toEqual([
      false,
      false,
      false,
      true,
    ]);
    await hinted("cut-tickets");
    await taps(
      "tickets",
      ["cut-tickets", [0]],
      ["tickets-1-5", [1]],
      ["tickets-1-8", [2]],
      ["tickets-1-6", [3]],
      ["tickets-1-7", [4]],
      ["tickets-1-1", [3]],
    );
    expect(await drawn(".strip-cross")).toBe(3);
    expect(await places("tickets", ...scissors)).toEqual(laid);
  });

  test("cuts only the rest the second time, and says its braces at the end", slow, async () => {
    await opened();
    await view({ step: 2 });
    const laid = await places("tickets", ...scissors);
    await hinted("cut-tickets");
    expect(await stand("brace-1", "brace-2", "brace-3")).toEqual([true, false, false]);
    // The first cut changed, given back by the arrow, and then the rest cut in 3.
    await taps(
      "tickets",
      ["tickets-1-8", [4]],
      ["undo", [3]],
      ["cut-tickets", [3, 0]],
      ["tickets-2-3", [3, 1]],
    );
    expect(await stand("brace-1", "brace-2", "brace-3")).toEqual([true, true, true]);
    await taps("tickets", ["tickets-2-3", [3, 2]]);
    expect(await stand("brace-2", "brace-3")).toEqual([false, false]);
    await taps("tickets", ["tickets-2-1", [3, 1]]);
    expect(await places("tickets", ...scissors)).toEqual(laid);
  });

  test("asks the key's four numbers on the bar cut already, each step's own", slow, async () => {
    await opened();
    await view({ step: 1 });
    const strip = await corner("tickets");
    expect(strip).toBeDefined();
    const asks = [
      [3, "brace-3", [1, 3, 2]],
      [4, "tickets-2-2", [300, 100, 50, 150]],
      [5, "brace-3", [20, 50, 30]],
      [6, "brace-4", [400, 180, 90, 240]],
    ] as const;
    for (const [step, part, each] of asks) {
      await view({ step });
      expect(await corner("tickets"), String(step)).toEqual(strip);
      expect(await stand(...scissors)).toEqual([false, false]);
      await hinted(part);
      await chooses(...each);
    }
  });

  test(
    "supposes each way back of the fork, and rings the 20 the wrong ones break",
    slow,
    async () => {
      await opened();
      await view({ step: 7 });
      const laid = await places("balloons", "brace-1", "brace-2", "brace-3", "brace-5");
      expect(laid).not.toContain(undefined);
      await hinted("brace-3");
      for (const [option, broken] of [1, 1, 0].entries()) {
        await view({ step: 7, option });
        expect(await last()).toEqual({ supposed: { asked: tries[option] } });
        expect(await drawn("rect.strip-broken")).toBe(broken);
        expect(await places("balloons", "brace-1", "brace-2", "brace-3", "brace-5")).toEqual(laid);
        expect(await stand("brace-4")).toEqual([false]);
      }
      await view({ step: 8 });
      expect(await drawn("rect.strip-broken")).toBe(0);
      await hinted("brace-4");
      await chooses(60, 20, 10, 30);
    },
  );

  test("cuts Шкатулка's nuts twice, then asks how many are left", slow, async () => {
    await opened();
    await view({ step: 9 });
    const laid = await corner("nuts");
    expect(laid).toBeDefined();
    await hinted("cut-nuts");
    await taps(
      "nuts",
      ["cut-nuts", [0]],
      ["nuts-1-2", [1]],
      ["cut-nuts", [1, 0]],
      ["nuts-2-2", [1, 1]],
    );
    expect(await stand("brace-1", "brace-2", "brace-3", "brace-4")).toEqual([
      true,
      true,
      true,
      true,
    ]);
    await view({ step: 10 });
    expect(await corner("nuts")).toEqual(laid);
    await hinted("nuts-2-3");
    await chooses(4, 12, 8);
  });

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (name, laid) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    expect(await places(...laid)).not.toContain(undefined);
    expect(await drawn("text.brace-number.asked")).toBe(1);
    await tapOn(...laid);
    expect(await states()).toEqual([]);
  });
});
