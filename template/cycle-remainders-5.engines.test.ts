// Grade 5's lesson of remainders that stand in place of the numbers on the panel of cycle, in the
// engines, as the platform's host plays it, on an iPad's panel and on a phone's: every part a step
// presses or hints reported, the buttons a finger's; the ring in one place through the key's two
// steps of a sum and three of a product; the jumps by presses to the states the lesson expects, and
// none of them on a step of a pick; the fork's answers, 13 a tag for no place of the ring and 1 a
// place ringed, gone at the step after it; and the rings and the week of the tasks of Сам, which
// have no button. Every state is held to what the kind's rules give in Node, and every message to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { cycle } from "../kinds/cycle/index.ts";
import type { Move } from "../kinds/cycle/kind.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

const scenes = {
  key_sum: vectorScene("cycle", "cycle-ring-key-sum"),
  key_product: vectorScene("cycle", "cycle-ring-key-product"),
  fork: vectorScene("cycle", "remainders-5-fork"),
  box: vectorScene("cycle", "remainders-5-box"),
};
const jumps = (...sizes: readonly number[]): Move[] => sizes.map((by) => ({ jump: { by } }));
const five = [7, 7, 7, 7, 7];

/** The lesson's steps: what the view lays, the parts a press lands on and the step's hint. */
const steps: readonly {
  readonly scene: keyof typeof scenes;
  readonly laid?: readonly number[];
  readonly presses?: readonly string[];
  readonly hint?: readonly string[];
}[] = [
  { scene: "key_sum", laid: [7], presses: ["jump-7", "jump-5"], hint: ["place-7"] },
  { scene: "key_sum", laid: [7, 5], hint: ["place-0"] },
  { scene: "key_product", presses: ["jump-7"], hint: ["jumps"] },
  { scene: "key_product", laid: five, hint: ["jumps"] },
  { scene: "key_product", laid: five },
  { scene: "fork", hint: ["place-0"] },
  { scene: "fork", laid: [7, 4, 2], hint: ["place-5", "place-0"] },
  { scene: "box", laid: [4], presses: ["jump-4", "jump-3"], hint: ["place-4"] },
  { scene: "box", laid: [4, 3] },
];
const [SUM, PRODUCT, PICK, FORK, FILL, BOX] = [0, 2, 3, 5, 6, 7];
const answers = [13, 5, 1];
const segment = {
  scenes,
  steps: steps.map(({ scene, laid = [] }, step) => ({
    scene,
    moves: jumps(...laid),
    ...(step === FORK
      ? { fork: answers.map((answer, option) => ({ option, move: { suppose: { answer } } })) }
      : {}),
  })),
};

describe.each(engines())("grade 5's lesson of remainders on cycle in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios(
    "cycle",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: unknown };
  const written = async (look: string) =>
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
      for (const [step, { scene, presses = [], hint: shown }] of steps.entries()) {
        if (step > 0) await view({ step });
        await learnerMoves(presses.length > 0);
        const laid = await parts(tab());
        for (const id of presses) {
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
    "jumps to the states the steps expect by presses, and by none on a pick's step",
    slow,
    async () => {
      await open({ mode: "child", segment });
      await frameWidth(tab(), "298px");
      const runs = [
        [PRODUCT, "key_product", [], five, "8"],
        [SUM, "key_sum", [7], [5], "3"],
        [BOX, "box", [4], [3], "2"],
      ] as const;
      for (const [step, name, laid, more, place] of runs) {
        await view({ step });
        await learnerMoves(true);
        const { version, state } = await last();
        expect(state).toEqual({ jumps: laid });
        const before = (await states()).length;
        await tapOn(...more.map((by) => `jump-${by}`));
        const scene = sceneOf(cycle, scenes[name]);
        expect((await states()).slice(before).map((m) => m.params)).toEqual(
          reports(cycle, scene, { jumps: laid }, version, jumps(...more)),
        );
        await expect.poll(() => written("place-text.now")).toEqual([place]);
      }
      await view({ step: PICK });
      await learnerMoves(false);
      const stood = await last();
      await tapOn("jump-7", "place-8");
      expect(await last()).toEqual(stood);
    },
  );

  test("holds each answer of the fork against the count, and none after it", slow, async () => {
    await open({ mode: "child", segment });
    const off = async () => [await drawn(".off-rim"), await written("off-text")];
    for (const [option, answer] of answers.entries()) {
      await view({ step: FORK, option });
      expect((await last()).state).toEqual({ jumps: [7, 4, 2], supposed: answer });
      await expect.poll(() => written("place-text.now")).toEqual(["5"]);
      expect(await off(), `${answer}`).toEqual([answer === 1 ? 1 : 0, answer === 13 ? ["13"] : []]);
    }
    await view({ step: FILL });
    expect((await last()).state).toEqual({ jumps: [7, 4, 2], supposed: null });
    expect(await off()).toEqual([0, []]);
  });

  test("lays the tasks of Сам bare, with nothing to press", slow, async () => {
    for (const [name, count] of [
      ["puppet-theatre-benches", 7],
      ["chairs-after-the-concert", 7],
      ["weather-station-in-the-ice", 16],
      ["glass-tiles-for-a-wall", 11],
    ] as const) {
      await open({ scene: vectorScene("cycle", `remainders-cycle-${name}`), mode: "child" });
      const wide = await frameWidth(tab(), "298px");
      await quiet(tab());
      expect([...(await parts(tab())).keys()], name).toHaveLength(count);
      expect(await written("place-text.now"), name).toEqual([]);
      await frameWidth(tab(), wide);
    }
  });
});
