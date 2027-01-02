// The lesson of clever counting, grade 6, on the panel of bars over pieces that double, in the
// engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// helper put in front, and one that is no twin of the first piece refused in words; the whole row
// closed by taps from the left to one piece, with nothing else moved through the key's steps; the
// fork's three sums supposed, the two wrong ones ringed; and the tasks of Сам laid, the coins closed
// and the parts of one whole written as fractions. Every state is held to what the kind's rules give
// in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import type { DoublingMove, DoublingState } from "../kinds/bars/doubling.ts";
import { bars } from "../kinds/bars/index.ts";
import { engines } from "./harness.ts";
import { phone, solved } from "./lessons.engines.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `clever-counting-6-${name}`);
const given = {
  riddle: lesson("riddle"),
  helper: lesson("key-helper"),
  key: lesson("key"),
  fork: lesson("fork"),
};

const helpers = [1, 5, 10].map((n) => `help-${n}`);
const joints = Array.from({ length: 6 }, (_, i) => `close-${i + 1}`);
const options = ["option-320", "option-315", "option-155"];
const closed = joints.map((_, i): DoublingMove => ({ close: i + 1 }));
const tries = [192, 191, 186];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "helper", moves: [] },
    { scene: "key", moves: [{ help: 5 }], hidden: [...options, "asked", ...helpers] },
    { scene: "key", moves: [{ help: 5 }, ...closed], hidden: [...helpers, ...joints] },
    {
      scene: "fork",
      moves: [],
      fork: tries.map((asked, option) => ({ option, move: { suppose: { asked } } })),
    },
  ],
};

describe.each(engines())("the lesson of clever counting, grade 6, in %s", (engine) => {
  const host = scenarios("bars", engine, "keys");
  const { states, view, drawn, tapOn } = host;
  const { last, hinted, opened, places, none, fingers } = phone<DoublingState>(host, segment);

  test("chooses the riddle's guess by a tap", slow, async () => {
    await opened();
    await hinted("piece-1", "piece-5");
    for (const id of ["32", "31"]) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen: id });
    }
  });

  test("puts a helper in front, and lays the key with nothing moved", slow, async () => {
    await opened();
    await view({ step: 1 });
    const pieces = Array.from({ length: 6 }, (_, i) => `piece-${i + 1}`);
    const stood = await places([...pieces, "helper"]);
    expect(stood).not.toContain(undefined);
    await fingers(helpers);
    for (const helper of [1, 5]) {
      await tapOn(`help-${helper}`);
      expect(await last()).toEqual({ helper });
    }
    await hinted("helper", "piece-1");
    await view({ step: 2 });
    expect(await places([...pieces, "helper"])).toEqual(stood);
    expect(await places([...helpers, ...options])).toEqual(none([...helpers, ...options]));
  });

  test("closes the row from the left into one piece", slow, async () => {
    await opened();
    await view({ step: 2 });
    await fingers(joints);
    const { length } = await states();
    await tapOn("close-3");
    expect((await states()).length).toBe(length);
    for (const [i, id] of joints.entries()) {
      await tapOn(id);
      expect(await last(), id).toEqual({ helper: 5, closed: i + 1, chosen: null });
    }
    expect(await drawn("rect.strip-unit")).toBe(1);
    await hinted("piece-6");
    await view({ step: 3 });
    await fingers(options);
    await tapOn("option-315");
    expect(await last()).toEqual({ helper: 5, closed: 6, chosen: "315" });
  });

  test("supposes each sum of the fork, the wrong ones ringed", slow, async () => {
    await opened();
    await view({ step: 4 });
    for (const [option, broken] of [1, 1, 0].entries()) {
      await view({ step: 4, option });
      expect(await last()).toEqual({ supposed: { asked: tries[option] } });
      expect(await drawn(".strip-broken")).toBe(broken);
    }
    await hinted("piece-5", "asked");
  });

  test.each([
    ["own-coins", 3, 10],
    ["own-parts", 1, 6],
  ] as const)("closes the task of Сам %s whole", slow, async (name, helper, count) => {
    const all = Array.from({ length: count }, (_, i) => i + 1);
    const ids = [`help-${helper}`, ...all.map((n) => `close-${n}`)];
    const moves: DoublingMove[] = [{ help: helper }, ...all.map((close) => ({ close }))];
    await solved(bars, host, lesson(name), ids, moves, true, name);
  });
});
