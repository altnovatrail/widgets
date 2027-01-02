// The lesson of decimals, grade 6, on the panel of bars over a point moved, in the engines, as the
// platform's host plays it at a phone's width: the riddle's guess by a tap; the shares of the
// difference painted by a tap, the number of one share written in all ten, with nothing else moved
// through the key's steps; the fork's three numbers supposed, the two wrong ones ringed; each number
// with a comma in Russian and a point in English; and the tasks of Сам. Every state is held to what
// the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { bars } from "../kinds/bars/index.ts";
import type { TenfoldState } from "../kinds/bars/tenfold.ts";
import { engines, widgetFrame } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `decimals-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  shares: lesson("key-shares"),
  key: lesson("key"),
  ten: lesson("key-ten"),
  fork: lesson("fork"),
};
const numbers = [3, 34, 306, 340].map((n) => `number-${n}`);
const shares = Array.from({ length: 10 }, (_, i) => `ten-${i + 1}`);
const tries = [220, 198, 180];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "shares", moves: [] },
    { scene: "key", moves: [{ mark: 9 }] },
    { scene: "ten", moves: [{ mark: 9 }, { write: 34 }] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
  ],
};

describe.each(engines())("the lesson of decimals, grade 6, in %s", (engine) => {
  const host = scenarios("bars", engine, "keys");
  const { tab, open, states, view, drawn, tapOn } = host;
  const { last, hinted, narrowed, opened, places, fingers } = phone<TenfoldState>(host, segment);
  const written = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();

  test("chooses the riddle's guess by a tap", slow, async () => {
    await opened();
    await hinted("one", "ten", "told");
    for (const id of ["10", "15"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("paints the shares of the difference and writes one in all ten", slow, async () => {
    await opened();
    await view({ step: 1 });
    const stay = ["one", "ten", "told", ...shares];
    const stood = await places(stay);
    expect(stood).not.toContain(undefined);
    await fingers(shares);
    await tapOn("ten-1");
    expect(await last()).toEqual({ marked: 10, chosen: null });
    await tapOn("ten-2");
    expect(await last()).toEqual({ marked: 9, chosen: null });
    expect(await drawn("rect.strip-more")).toBe(9);
    await hinted("marked", "told");
    await view({ step: 2 });
    expect(await places(stay)).toEqual(stood);
    await fingers(numbers);
    for (const n of [340, 34]) {
      await tapOn(`number-${n}`);
      expect(await last()).toEqual({ marked: 9, written: n });
    }
    expect(await written("strip-number")).toEqual(Array(11).fill("3.4"));
    await view({ step: 3 });
    expect(await places(stay)).toEqual(stood);
    await tapOn("option-340");
    expect(await last()).toEqual({ marked: 9, written: 34, chosen: "340" });
  });

  test("supposes each number of the fork, the wrong ones ringed", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ supposed: { asked: tries[option] } });
      expect(await drawn(".strip-broken")).toBe(broken);
    }
  });

  test("writes a decimal by the language's own point", slow, async () => {
    for (const [language, says] of [
      ["ru", "1,5"],
      ["en", "1.5"],
    ] as const) {
      await open({ scene: given.riddle, mode: "child", language });
      await narrowed();
      expect(await written("option-face")).toContain(says);
    }
  });

  test("solves a task of Сам of two places, and lays one that takes no tap", slow, async () => {
    const two = [
      ["ten-2", "number-25"],
      [{ mark: 99 }, { write: 25 }],
    ] as const;
    await solved(bars, host, lesson("own-two"), two[0], [...two[1]], true, "own-two");
    await open({ scene: lesson("own-price"), mode: "child" });
    await narrowed();
    const ids = ["one", "ten", "told", "asked"];
    expect(await places(ids)).not.toContain(undefined);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});
