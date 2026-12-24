// Grade 3's lesson of nets on the panel of solids, in the engines, as the platform's host plays it:
// its stages laid by view with the row of options hidden where a step hides it, each hint of its
// data a call of highlight on its step's parts, the squares folded by taps to the very states the
// lesson writes, a tap that folds nothing answered on the line under the panel, no part shown moving
// from step to step of the key, and the fork's options played out as folds. Every message the
// widget sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move, State } from "../kinds/solids/kind.ts";
import { engines, parts } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("solids", `nets-3-${name}`);
const folds = (...ids: readonly string[]) => ids.map((fold): Move => ({ fold }));
const state = (folded: readonly string[], chosen: string | null = null) =>
  JSON.stringify({ painted: {}, chosen, eye: null, folded });
const walls = ["rocket", "boat", "cat"];
const closed = ["rocket", "owl", "boat", "cat", "umbrella"];
const stairs = ["cherries", "aeroplane", "bear", "fox", "balloon"];
const options = ["flag", "robot", "cake"];

describe.each(engines())("grade 3's lesson of nets on solids in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios(
    "solids",
    engine,
    "keys",
  );
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const now = async () => JSON.stringify((await last()).state);

  test(
    "lays the stages by view, no part of the key moving, and takes the taps to the states the lesson writes",
    longest,
    async () => {
      const hidden = ["box"];
      const closing = folds("bear", "balloon", "cherries", "fox", "aeroplane");
      await open({
        mode: "child",
        segment: {
          scenes: {
            riddle: lesson("riddle"),
            key: lesson("key"),
            fork: lesson("fork"),
            box: lesson("box"),
          },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden },
            { scene: "key", moves: folds(...walls), hidden },
            { scene: "key", moves: folds(...walls), hidden },
            { scene: "key", moves: folds(...walls, "owl", "umbrella") },
            {
              scene: "fork",
              moves: folds("snowman", "tent"),
              hidden,
              fork: options.map((fold, option) => ({ option, move: { fold } })),
            },
            { scene: "fork", moves: folds("snowman", "tent", "robot") },
            { scene: "box", moves: [], hidden },
            { scene: "box", moves: closing },
          ],
        },
      });
      let batch = 0;
      const hinted = async (step: number, ...ids: readonly string[]) => {
        await view({ step });
        const { version } = await last();
        batch += 1;
        expect(await hint(ids, version, batch), `step ${step}`).toEqual({
          outcome: "done",
          version,
        });
        expect(await drawn("rect.mark.highlight"), `step ${step}`).toBe(ids.length);
      };
      const boxes = async () => new Map(await parts(tab()));

      // Загадка: the net alone, a guess among four pictures.
      await tapOn("box-bear");
      expect((await last()).state).toEqual({ painted: {}, chosen: "bear", eye: null });
      expect((await boxes()).has("folded")).toBe(false);

      // Ключ: the walls folded, the squares that stand on no wall yet refused in words.
      await hinted(1, "net-house");
      const first = await boxes();
      expect(first.has("box")).toBe(false);
      await tapOn("net-owl");
      const refused = await words("p.bar-said");
      await tapOn("net-house");
      expect(await words("p.bar-said")).not.toBe(refused);
      expect(await now()).toBe(state([]));
      await tapOn("net-cat", "net-boat", "net-rocket");
      expect(await now()).toBe(state(walls));
      await hinted(2, "net-boat");
      expect(await now()).toBe(state(walls));
      await hinted(3, "folded");
      const third = await boxes();
      await tapOn("net-umbrella", "net-owl");
      expect(await now()).toBe(state(closed));
      await hinted(4, "folded");
      const fourth = await boxes();
      for (const [id, part] of first) {
        expect(third.get(id), id).toEqual(part);
        expect(fourth.get(id), id).toEqual(part);
      }
      await tapOn("box-umbrella");
      expect(await now()).toBe(state(closed, "umbrella"));

      // Развилка: each option a square folded beside the snowman and the tent.
      await hinted(5, "net-dog");
      const stands = [
        ["flag", "snowman", "tent"],
        ["snowman", "robot", "tent"],
        ["snowman", "cake", "tent"],
      ];
      for (const [option, folded] of stands.entries()) {
        await view({ step: 5, option });
        expect(await now(), options[option]).toBe(state(folded));
      }
      await hinted(6, "folded");
      await tapOn("box-robot");
      expect(await now()).toBe(state(["snowman", "robot", "tent"], "robot"));

      // Шкатулка: the riddle's stairs folded round the fir tree.
      await hinted(7, "net-fir-tree");
      await tapOn("net-balloon", "net-fox", "net-bear", "net-cherries", "net-aeroplane");
      expect(await now()).toBe(state(stairs));
      await hinted(8, "folded");
      expect(await now()).toBe(state(stairs));
      await tapOn("box-bear");
      expect(await now()).toBe(state(stairs, "bear"));
    },
  );
});
