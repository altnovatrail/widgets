// Grade 4's lesson of the weekdays that come five times on the panel of cycle, in the engines, as
// the platform's host plays it, on an iPad's panel and on a phone's: every part a step taps or
// hints reported and large enough for a finger; the page of the key in its place through its five
// steps; the 1st unmoved by a tap on a date of the first row or on a heading while the host takes
// the touches, and moved by the same tap once the learner makes the moves, the 29th and the 30th
// going with their dates, together or parted over the end of a week; the fork's options from the
// four weeks its view opens on; and the tasks of Сам played by taps at a phone's width. Every state
// is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move } from "../kinds/cycle/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scenes = {
  riddle: vectorScene("cycle", "cycle-month-wheel"),
  key: vectorScene("cycle", "cycle-month-key-dates"),
  fork: vectorScene("cycle", "cycle-month-five-times"),
  box: vectorScene("cycle", "cycle-month-riddle"),
};

const days = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const heads = days.map((day) => `head-${day}`);
const dates = Array.from({ length: 30 }, (_, i) => String(i + 1));
const over = ["29", "30"];
const begin = (day: string): Move => ({ begin: day });
const suppose = (length: number): Move => ({ suppose: { length } });
const lengths = [28, 29, 30];

/** The lesson's steps: what the view lays, the parts a tap lands on and the step's hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly taps?: readonly string[];
  readonly hint: readonly string[];
}[] = [
  { scene: "riddle", taps: days, hint: ["sheet-wed"] },
  { scene: "key", hint: ["1"] },
  { scene: "key", taps: dates, hint: ["28"] },
  { scene: "key", hint: over },
  { scene: "key", taps: heads, hint: ["head-mon", "head-sun"] },
  { scene: "key", moves: [begin("mon")], taps: heads, hint: ["30"] },
  { scene: "fork", moves: [suppose(28)], hint: ["29"] },
  { scene: "box", taps: dates, hint: ["28"] },
  { scene: "box", taps: heads, hint: over },
];
const [RING, LAY, OTHER, FORK] = [2, 4, 5, 6];
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [] }, step) => ({
    scene,
    moves,
    ...(step === FORK
      ? { fork: lengths.map((length, option) => ({ option, move: suppose(length) })) }
      : {}),
  })),
};

const boxOf = ({ x, y, width, height }: Box) => ({ x, y, width, height });

describe.each(engines())("grade 4's lesson of the weekdays five times on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios(
    "cycle",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => boxOf(laid.get(id) as Box));
  };

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])(
    "lays every step's parts, a finger's each, its page in place, on %s",
    slow,
    async (_, width) => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), width);
      await quiet(tab());
      const pages: unknown[] = [];
      for (const [step, { scene, taps = [], hint: shown }] of steps.entries()) {
        if (step > 0) await view({ step });
        const laid = await parts(tab());
        for (const id of taps) {
          const part = laid.get(id);
          expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        }
        const version = (await last())?.version ?? 0;
        expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
        if (scene === "key") pages.push(await boxesOf([...heads, "week-1", "week-6"]));
      }
      expect(pages).toHaveLength(OTHER);
      for (const page of pages) expect(page).toEqual(pages[0]);
    },
  );

  test(
    "leaves the 1st where it stands while the host takes the touches, and moves it by the same taps after",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      const firstRow = ["1", "2", "3"];
      // Steps of rings: the host's taps go to the parts, and the page plays none of them.
      await view({ step: RING });
      await learnerMoves(false);
      const { version } = await last();
      const stood = await boxesOf(dates);
      await tapOn(...firstRow, ...heads, ...over);
      expect((await last()).version).toBe(version);
      expect(await boxesOf(dates)).toEqual(stood);

      // The step that lays the 1st: the 29th and the 30th go with it, parted under Sunday.
      await view({ step: LAY });
      await learnerMoves(true);
      expect(await boxesOf(dates)).toEqual(stood);
      const before = (await states()).length;
      const from = (await last()).version;
      const column = (day: string) => days.indexOf(day);
      const cells = await boxesOf(["week-5", "week-6"]);
      const at = async (first: string, on: readonly (readonly [string, number])[]) => {
        await tapOn(`head-${first}`);
        const headed = await boxesOf(heads);
        const laid = await boxesOf(over);
        for (const [i, [day, week]] of on.entries()) {
          expect(laid[i]?.x, `${first} ${over[i]}`).toBe(headed[column(day)]?.x);
          expect(laid[i]?.y, `${first} ${over[i]}`).toBe(cells[week - 5]?.y);
        }
      };
      await at("sun", [
        ["sun", 5],
        ["mon", 6],
      ]);
      await at("mon", [
        ["mon", 5],
        ["tue", 5],
      ]);
      const key = sceneOf(cycle, scenes.key);
      expect((await states()).slice(before).map((m) => m.params)).toEqual(
        reports(cycle, key, cycle.start(key), from, [begin("sun"), begin("mon")]),
      );
      expect(JSON.stringify((await last()).state)).toBe('{"first":"mon"}');

      // The last step rings a heading: the 1st stays under Monday.
      await view({ step: OTHER });
      await learnerMoves(false);
      const { version: laid } = await last();
      await tapOn("head-tue", "head-wed", "1");
      expect(await last()).toMatchObject({ version: laid, state: { first: "mon" } });
    },
  );

  test("lays each of the fork's options from the four weeks its view opens on", slow, async () => {
    await open({ mode: "child", segment });
    await view({ step: FORK });
    expect((await last()).state).toEqual({ supposed: 28 });
    const off = async () => [await drawn("text.missing"), await drawn("text.extra")];
    expect(await off()).toEqual([1, 0]);
    const laid: number[][] = [];
    for (const option of lengths.keys()) {
      await view({ step: FORK, option });
      expect((await last()).state).toEqual({ supposed: lengths[option] });
      laid.push(await off());
    }
    expect(laid).toEqual([
      [1, 0],
      [0, 0],
      [0, 1],
    ]);
  });

  test("takes the child's own taps on the tasks of Сам at a phone's width", slow, async () => {
    const back: Move = { hop: { by: -1 } };
    const tasks: readonly (readonly [string, readonly string[], readonly Move[]])[] = [
      ["first-strawberries", ["back"], [back]],
      ["bees-fly-out-after-snow", ["back", "back"], [back, back]],
      ["rabbit-fed-at-weekends", ["head-sat", "head-sun"], [begin("sat"), begin("sun")]],
      ["library-ten-evenings-month", ["head-fri", "head-thu"], [begin("fri"), begin("thu")]],
    ];
    for (const [name, taps, moves] of tasks) {
      const scene = vectorScene("cycle", `calendar-cycle-${name}`);
      await open({ scene, mode: "child" });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      await tapOn(...taps);
      const read = sceneOf(cycle, scene);
      expect(
        (await states()).map((m) => m.params),
        name,
      ).toEqual(reports(cycle, read, cycle.start(read), 0, moves));
      await frameWidth(tab(), wide);
    }
  });
});
