// Grade 4's lesson of clocks that go more wrong with every hour on the panel of cycle, in the
// engines, as the platform's host plays it, on an iPad's panel and on a phone's: every part a step
// taps or hints reported, the taps' a finger's; the clocks, the table and the buttons in one place
// through the key's five steps and the fork's two; the hours by taps of the two buttons to the
// states the lesson writes, and none of them on a step of a pick; the fork's wrong times laid
// orange on the wrong clock and in its line, gone with the right option and at the second step; and
// the tasks of Сам on the dial by the child's own turns. Every state is held to what the kind's
// rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { five, hourMinutes } from "../kinds/cycle/dial.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move } from "../kinds/cycle/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scenes = {
  riddle: vectorScene("cycle", "clocks-4-riddle"),
  key_hour: vectorScene("cycle", "clocks-4-key-hour"),
  key: vectorScene("cycle", "cycle-drift-key"),
  fork: vectorScene("cycle", "clocks-4-fork"),
  back: vectorScene("cycle", "clocks-4-back"),
  box: vectorScene("cycle", "clocks-4-box"),
};
const hop = (by: number): Move => ({ hop: { by } });
const supposed = (time: string): Move => ({ suppose: { by: 6, time } });
const buttons = ["back", "on"];

/** The lesson's steps: what the view lays, the parts a tap lands on and the step's hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly taps?: readonly string[];
  readonly hint?: readonly string[];
}[] = [
  { scene: "riddle", taps: ["p", "q", "s"] },
  { scene: "key_hour", taps: buttons, hint: ["on"] },
  { scene: "key", moves: [hop(1)], hint: ["line-1"] },
  { scene: "key", moves: [hop(2)], hint: ["line-2"] },
  { scene: "key", moves: [hop(2)], hint: ["line-2"] },
  { scene: "key", moves: [hop(2)], taps: buttons, hint: ["right"] },
  { scene: "fork", hint: ["right"] },
  { scene: "back", moves: [hop(6)], hint: ["line-7"] },
  { scene: "box", taps: buttons, hint: ["right"] },
];
const [HOUR, PICK, CHECK, FORK, BACK, BOX] = [1, 2, 5, 6, 7, 8];
const forks: Readonly<Record<number, readonly Move[]>> = {
  [FORK]: [supposed("12:55"), hop(6), supposed("1:30")],
  // The wrong options of the way back play no move, and the right one the hour after the view's.
  [BACK]: [hop(1)],
};
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [] }, step) => ({
    scene,
    moves,
    ...(forks[step] === undefined
      ? {}
      : { fork: forks[step].map((move, option) => ({ option, move })) }),
  })),
};
const still = ["right", "wrong", "back", "on", ...[0, 1, 2, 3, 4, 5, 6, 7].map((n) => `line-${n}`)];

describe.each(engines())("grade 4's lesson of clocks on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios(
    "cycle",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const written = async () =>
    (await widgetFrame(tab())).locator("text.table-text").allTextContents();

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])(
    "lays every step's parts, its taps a finger's, the clocks and the table in place, on %s",
    slow,
    async (_, width) => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), width);
      await quiet(tab());
      const places: unknown[] = [];
      for (const [step, { taps = [], hint: shown }] of steps.entries()) {
        if (step > 0) await view({ step });
        await learnerMoves(taps.length > 0);
        const laid = await parts(tab());
        for (const id of taps) {
          const part = laid.get(id);
          expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        }
        if (step > 0) {
          places.push(
            still.map((id) => {
              const { x, y, width: across, height } = laid.get(id) ?? {};
              return { id, x, y, across, height };
            }),
          );
        }
        if (shown === undefined) continue;
        const version = (await last())?.version ?? 0;
        expect(await hint(shown, version, step + 1)).toEqual({ outcome: "done", version });
      }
      expect(places).toHaveLength(steps.length - 1);
      for (const place of places) expect(place).toEqual(places[0]);
    },
  );

  test(
    "goes to the hours the steps expect by taps, and by none on a pick's step",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      const runs = [
        [HOUR, "key_hour", 0, ["on", "on", "back"], ["1", "12:00", "12:10"]],
        [CHECK, "key", 2, ["on", "on", "on", "on", "back"], ["5", "4:00", "4:50"]],
        [BOX, "box", 0, ["on", "on", "on"], ["3", "11:00", "11:15"]],
      ] as const;
      for (const [step, name, from, taps, line] of runs) {
        await view({ step });
        await learnerMoves(true);
        const { version, state } = await last();
        expect(state).toEqual({ hops: from });
        const before = (await states()).length;
        await tapOn(...taps);
        const moves = taps.map((id) => hop(id === "on" ? 1 : -1));
        const scene = sceneOf(cycle, scenes[name]);
        expect((await states()).slice(before).map((m) => m.params)).toEqual(
          reports(cycle, scene, { hops: from }, version, moves),
        );
        expect((await written()).slice(-3)).toEqual(line);
      }
      await view({ step: PICK });
      await learnerMoves(false);
      const stood = await last();
      await tapOn("on", "back");
      expect(await last()).toEqual(stood);
    },
  );

  test("lays the fork's wrong times orange, and the right hours with none", slow, async () => {
    await open({ mode: "child", segment });
    const laid = async () => [
      await drawn("circle.off-rim"),
      ...(await written()).slice(-3).filter((_, i) => i > 0),
    ];
    const off = async () => (await widgetFrame(tab())).locator("text.off-text").allTextContents();
    await view({ step: FORK });
    expect((await last()).state).toEqual({ hops: 0, supposed: null });
    await view({ step: FORK, option: 0 });
    expect([await drawn("circle.off-rim"), await off()]).toEqual([1, ["12:55"]]);
    await view({ step: FORK, option: 2 });
    expect([await drawn("circle.off-rim"), await off()]).toEqual([1, ["1:30"]]);
    await view({ step: FORK, option: 1 });
    expect(await off()).toEqual([]);
    expect(await laid()).toEqual([0, "1:00", "12:30"]);
    // The second step stands where the right option left the clocks, and goes one hour on.
    await view({ step: BACK });
    expect(await laid()).toEqual([0, "1:00", "12:30"]);
    await view({ step: BACK, option: 0 });
    expect(await laid()).toEqual([0, "2:00", "1:25"]);
  });

  test("takes the child's own turns on the tasks of Сам at a phone's width", slow, async () => {
    for (const [name, minutes] of [
      ["alarm-clock-beach-day", five],
      ["fox-photo-at-night", five],
      ["ship-cabin-apart", hourMinutes],
      ["tower-seen-from-park", hourMinutes],
    ] as const) {
      const scene = vectorScene("cycle", `clocks-cycle-${name}`);
      await open({ scene, mode: "child" });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      const button = minutes === five ? "A-on" : "A-on-hour";
      await tapOn(button, button);
      const read = sceneOf(cycle, scene);
      const move: Move = { hop: { clock: "A", by: 1, minutes } };
      expect(
        (await states()).map((m) => m.params),
        name,
      ).toEqual(reports(cycle, read, cycle.start(read), 0, [move, move]));
      await frameWidth(tab(), wide);
    }
  });
});
