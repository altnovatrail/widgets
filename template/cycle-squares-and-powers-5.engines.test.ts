// Grade 5's lesson of last digits on the panel of cycle, in the engines, as the platform's host
// plays it, on an iPad's panel and on a phone's: every part a step presses or hints reported, the
// buttons a finger's, the ring in one place through the five steps of the key; the ring written and
// counted by presses to the states the lesson expects, and by none on a step of a pick; the fork's
// answers, 0 a tag for no place of the ring and 7 a place ringed, gone at the step after it; and the
// rings of the tasks of Сам, which stand unwritten with no button. Every state is held to what the
// kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move } from "../kinds/cycle/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scenes = {
  key: vectorScene("cycle", "squares-and-powers-5-key"),
  fork: vectorScene("cycle", "squares-and-powers-5-fork"),
  fork_next: vectorScene("cycle", "squares-and-powers-5-fork-next"),
  box: vectorScene("cycle", "squares-and-powers-5-box"),
};
const buttons = {
  times: { times: 1 },
  round: { jump: { rounds: 1 } },
  on: { jump: { by: 1 } },
} as const satisfies Record<string, Move>;
type Button = keyof typeof buttons;
const presses = (times: number, round: number, on: number): Button[] => [
  ...Array<Button>(times).fill("times"),
  ...Array<Button>(round).fill("round"),
  ...Array<Button>(on).fill("on"),
];
const written: readonly Button[] = presses(5, 0, 0);

/** The lesson's steps: what the view plays, the buttons a press lands on and the step's hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly moves?: readonly Move[];
  readonly presses?: readonly Button[];
  readonly hint?: readonly string[];
}[] = [
  { scene: "key", hint: ["times"] },
  { scene: "key", presses: ["times"], hint: ["times"] },
  { scene: "key", moves: written.map((id) => buttons[id]), hint: ["place-1", "place-4"] },
  { scene: "key", moves: written.map((id) => buttons[id]), hint: ["place-1"] },
  {
    scene: "key",
    moves: written.map((id) => buttons[id]),
    presses: ["round", "on"],
    hint: ["place-4"],
  },
  { scene: "fork", hint: ["place-1"] },
  { scene: "fork_next", moves: [{ jump: { rounds: 10 } }], hint: ["place-4"] },
  { scene: "box", presses: ["times", "round", "on"], hint: ["times"] },
  { scene: "box", moves: presses(5, 2, 2).map((id) => buttons[id]) },
];
const [WRITE, PICK, COUNT, FORK, MORE, BOX] = [1, 3, 4, 5, 6, 7];
const answers = [7, 1, 0];
const segment = {
  scenes,
  steps: steps.map(({ scene, moves = [] }, step) => ({
    scene,
    moves,
    ...(step === FORK
      ? { fork: answers.map((answer, option) => ({ option, move: { suppose: { answer } } })) }
      : {}),
  })),
};

describe.each(engines())("grade 5's lesson of last digits on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios(
    "cycle",
    engine,
    "bar",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const texts = async (look: string) =>
    (await widgetFrame(tab())).locator(`text.${look}`).allTextContents();

  test.each([
    ["an iPad's panel", "640px"],
    ["a phone's panel", "298px"],
  ])(
    "lays every step's parts, its buttons a finger's, each scene's ring in place, on %s",
    slow,
    async (_, width) => {
      await open({ mode: "child", language: "ru", segment });
      await frameWidth(tab(), width);
      await quiet(tab());
      const places = new Map<string, unknown>();
      for (const [step, { scene, presses: pressed = [], hint: shown }] of steps.entries()) {
        if (step > 0) await view({ step });
        await learnerMoves(pressed.length > 0);
        const laid = await parts(tab());
        for (const id of pressed) {
          const part = laid.get(id);
          expect(part?.width, `${step} ${id}`).toBeGreaterThanOrEqual(24);
          expect(part?.height, `${step} ${id}`).toBeGreaterThanOrEqual(24);
        }
        const place = [...laid].map(([id, { x, y, width: across, height }]) => {
          return { id, x, y, across, height };
        });
        expect(place, `${step}`).toEqual(places.get(scene) ?? place);
        places.set(scene, place);
        if (shown === undefined) continue;
        const version = (await last())?.version ?? 0;
        expect(await hint([...shown], version, step + 1)).toEqual({ outcome: "done", version });
      }
      expect(places.size).toBe(4);
    },
  );

  test(
    "writes and counts to the states the steps expect by presses, and by none on a pick's step",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      const runs = [
        [WRITE, "key", written, { times: 0, count: 0 }, ["3", "9", "7", "1"], "0", []],
        [COUNT, "key", presses(0, 8, 2), { times: 5, count: 0 }, ["3", "9", "7", "1"], "34", ["9"]],
        [BOX, "box", presses(5, 2, 2), { times: 0, count: 0 }, ["2", "4", "8", "6"], "10", ["4"]],
      ] as const;
      for (const [step, name, made, from, digits, counted, now] of runs) {
        await view({ step });
        await learnerMoves(true);
        // A view that plays nothing changes no state, so the first step's start is not sent.
        const { version, state } = (await last()) ?? { version: 0, state: from };
        expect(state).toEqual(from);
        const before = (await states()).length;
        await tapOn(...made);
        expect((await states()).slice(before).map((m) => m.params)).toEqual(
          reports(
            cycle,
            sceneOf(cycle, scenes[name]),
            from,
            version,
            made.map((id) => buttons[id]),
          ),
        );
        await expect.poll(() => texts("place-text")).toEqual(digits);
        expect(await texts("place-text.now")).toEqual(now);
        expect(await texts("count-now")).toEqual([counted]);
      }
      await view({ step: PICK });
      await learnerMoves(false);
      const stood = await last();
      await tapOn("round", "on");
      expect(await last()).toEqual(stood);
    },
  );

  test("holds each answer of the fork against the count, and none after it", slow, async () => {
    await open({ mode: "child", segment });
    const off = async () => [await drawn(".off-rim"), await texts("off-text")];
    for (const [option, answer] of answers.entries()) {
      await view({ step: FORK, option });
      expect((await last()).state).toEqual({ count: 40, supposed: answer });
      await expect.poll(() => texts("place-text.now")).toEqual(["1"]);
      expect(await off(), `${answer}`).toEqual([answer === 7 ? 1 : 0, answer === 0 ? ["0"] : []]);
    }
    await view({ step: MORE });
    expect((await last()).state).toEqual({ count: 40 });
    await expect.poll(() => texts("place-text.now")).toEqual(["1"]);
    expect(await off()).toEqual([0, []]);
  });

  test("lays the rings of the tasks of Сам unwritten, with nothing to press", slow, async () => {
    for (const [name, taken] of [
      ["list-of-fours", 45],
      ["splitting-bubbles", 300],
      ["one-digit-lock", 35],
      ["three-magic-pots", 75],
    ] as const) {
      const scene = vectorScene("cycle", `squares-and-powers-cycle-${name}`);
      await open({ scene, mode: "child", learner_moves: false });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      const laid = [...(await parts(tab())).keys()];
      expect(
        laid.filter((id) => !id.startsWith("place-")),
        name,
      ).toEqual([]);
      expect(
        (await texts("place-text")).filter((text) => text !== ""),
        name,
      ).toEqual([]);
      expect(await texts("count-now"), name).toEqual(["0"]);
      expect(await texts("caption"), name).toEqual([`of ${taken}`]);
      await frameWidth(tab(), wide);
    }
  });
});
