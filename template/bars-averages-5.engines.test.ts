// The lesson of the mean that knows the sum, grade 5, on the panel of bars over strips, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap, the
// braces that tie its two strips hidden; the lesson's stages laid by view, each hint of its data a
// call of highlight on its step's parts; the brace of the four hives hidden until the learner has
// found what they give, and nothing moved as it comes; the five hives a tap rings, each a finger's;
// the fork's three suppositions of the mean, the brace of the 90 ringed by the two that break it;
// the other hive's number written by a tap, each wrong one a step answers in words of its own; and
// the tasks of Сам laid. Every state is held to what the kind's rules give in Node, and every
// message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import type { StripsState } from "../kinds/bars/stripsKind.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `averages-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  key: lesson("key"),
  sums: lesson("sums"),
  lift: lesson("lift"),
  fork: lesson("fork"),
  nine: lesson("nine"),
  box: lesson("box"),
};

const own = [
  "averages-singers-and-their-conductor",
  "averages-heaviest-pumpkin-on-the-cart",
  "averages-sixth-tower-of-blocks",
  "averages-thinner-book-on-the-shelf",
] as const;

const numbers = [2, 8, 10, 11].map((n) => `number-${n}`);
const units = (strip: string, n: number) =>
  Array.from({ length: n }, (_, k) => `${strip}-${k + 1}`);
const tries = [11, 10, 45];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [], hidden: ["brace-2", "brace-3"] },
    // The key: what the four give, whom the new mean counts, what all give, the fifth, why so many.
    { scene: "key", moves: [], hidden: ["brace-1", "brace-3"] },
    { scene: "key", moves: [], hidden: ["brace-3"] },
    { scene: "key", moves: [], hidden: ["brace-3"] },
    { scene: "sums", moves: [], hidden: ["brace-4"] },
    { scene: "lift", moves: [], hidden: ["brace-3"] },
    {
      scene: "fork",
      moves: [],
      hidden: ["brace-3", "brace-4"],
      fork: tries.map((unit, option) => ({ option, move: { suppose: { unit } } })),
    },
    { scene: "nine", moves: [], hidden: ["brace-1", "brace-3", "brace-4"] },
    { scene: "box", moves: [], hidden: ["brace-2", "brace-3", ...numbers] },
    { scene: "box", moves: [], hidden: ["brace-3"] },
    { scene: "box", moves: [{ write: 8 }], hidden: ["brace-3", ...numbers] },
  ],
};

describe.each(engines())("the lesson of the mean on strips in %s", (engine) => {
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
  /** That each part named is there, a finger wide and high. */
  const fingers = async (ids: readonly string[]) => {
    for (const [i, box] of (await places(ids)).entries()) {
      expect(box?.[2], ids[i]).toBeGreaterThanOrEqual(24);
      expect(box?.[3], ids[i]).toBeGreaterThanOrEqual(24);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    expect(await places(["brace-2", "brace-3"])).toEqual(none(["brace-2", "brace-3"]));
    await hinted("two", "even");
    for (const id of ["10", "11", "2", "8"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
    await tapOn("option-8");
    expect(await last()).toEqual({ chosen: null });
  });

  test("shows the four hives' brace once it is found, and nothing moves", slow, async () => {
    await opened();
    await view({ step: 1 });
    const hives = [...units("hives", 4), "hives-more"];
    const stood = await places([...hives, "brace-2"]);
    expect(stood).not.toContain(undefined);
    await fingers(hives);
    expect(await places(["brace-1", "brace-3"])).toEqual(none(["brace-1", "brace-3"]));
    await hinted(...units("hives", 4));
    for (const step of [2, 3]) {
      await view({ step });
      expect(await places([...hives, "brace-2"])).toEqual(stood);
      expect(await places(["brace-1"])).not.toContain(undefined);
      expect(await places(["brace-3"])).toEqual([undefined]);
      await hinted("hives");
    }
    // The fifth hive's step keeps the strip where it stood, the even shares under it.
    await view({ step: 4 });
    const five = [...units("five", 4), "five-more"];
    expect(await places([...five, "brace-2"])).toEqual(stood);
    expect(await places([...units("even", 5), "brace-3"])).not.toContain(undefined);
    expect(await places(["brace-4"])).toEqual([undefined]);
    await hinted("five-more");
    await view({ step: 5 });
    expect(await places(five)).toEqual(stood.slice(0, -1));
    await hinted(...units("five", 4));
  });

  test("supposes each way of the fork, and rings the 90 the wrong ones break", slow, async () => {
    await opened();
    await view({ step: 6 });
    const strips = ["small", "large", ...units("nine", 9), "brace-1", "brace-2"];
    const laid = await places(strips);
    expect(laid).not.toContain(undefined);
    expect(await places(["brace-3", "brace-4"])).toEqual(none(["brace-3", "brace-4"]));
    await hinted("brace-2");
    for (const [option, broken] of [1, 0, 1].entries()) {
      await view({ step: 6, option });
      expect(await last()).toEqual({ supposed: { unit: tries[option] } });
      expect(await drawn("rect.strip-broken")).toBe(broken);
      expect(await places(strips)).toEqual(laid);
    }
    await view({ step: 7 });
    expect(await places(strips.slice(0, -2))).toEqual(laid.slice(0, -2));
    await hinted("small", "large");
  });

  test("writes the other hive's number in Шкатулка, and keeps it for why", slow, async () => {
    await opened();
    await view({ step: 8 });
    const strips = ["two", "two-1", "two-more", "even", "brace-1"];
    const stood = await places(strips);
    expect(stood).not.toContain(undefined);
    expect(await places(numbers)).toEqual(none(numbers));
    // The 12 and the two shares of 10 alone: nobody has told the other hive's number yet.
    expect(await drawn("text.strip-number")).toBe(3);
    await hinted("even");
    await view({ step: 9 });
    expect(await places(strips)).toEqual(stood);
    await fingers(numbers);
    await hinted("two-1");
    for (const n of [10, 11, 2, 8]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ written: n });
    }
    await view({ step: 10 });
    expect(await places(strips)).toEqual(stood);
    expect(await places(numbers)).toEqual(none(numbers));
    expect(await drawn("text.strip-number")).toBe(4);
  });

  test.each(own)("lays the task of Сам %s, no part crossed out", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const ids = ["before", "after", "brace-1", "brace-2"];
    expect(await places(ids)).not.toContain(undefined);
    expect(await drawn(".strip-cross")).toBe(0);
    await tapOn("before", "brace-1", "brace-2");
    expect(await states()).toEqual([]);
    await tapOn("after-1-2");
    expect(await drawn(".strip-cross")).toBe(1);
  });
});
