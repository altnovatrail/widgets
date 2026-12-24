// Grade 3's lesson of whole squares and halves on the panel of dots, in the engines, as the
// platform's host plays it: the riddle's fish answered by a tap and another; the boat of the key,
// whose steps of the lesson's own marks take no tap of the widget's, each view laying the halves
// joined again, and whose halves join by taps, a square that is no half and a half joined already
// refused in words; the fork's three ways of counting, each numbered on the paper, and its number
// with the count gone; the fish again as Шкатулка, its halves joined in another order to the same
// state; and the four tasks of Сам on a phone's panel, whose touches the host takes, with no undo
// over them. Each hint of the brief is a call of highlight on its step's part. Every state is held
// to what the kind's rules give in Node, and every message the widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { dots } from "../kinds/dots/index.ts";
import type { Move, State } from "../kinds/dots/kind.ts";
import { parts as partsOf } from "../kinds/dots/parts.ts";
import { engines, parts, quiet, widgetFrame } from "./harness.ts";
import {
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const vector = (name: string) => vectorScene("dots", `area-3-${name}`);
const given = {
  riddle: vector("riddle"),
  key: vector("key"),
  fork: vector("fork"),
  box: vector("box"),
};
type Name = keyof typeof given;
const read = (name: Name) => sceneOf(dots, given[name]);
const tasks = [
  "red-rocket-paint-pots",
  "wrapped-sweet-size",
  "cat-mask-gold-foil",
  "skateboard-ramp-side",
];

const join = (...pairs: readonly [string, string][]): readonly Move[] =>
  pairs.map(([one, other]): Move => ({ join: [`cell-${one}`, `cell-${other}`] }));
const boat = join(["1.4", "6.4"], ["3.1", "4.2"], ["2.5", "5.5"]);
const fish = join(["1.2", "2.1"], ["6.1", "6.4"], ["1.3", "2.4"]);
const fishOtherwise = join(["6.4", "1.2"], ["2.4", "2.1"], ["1.3", "6.1"]);
const counts: readonly Move[] = (["as-wholes", "in-twos", "left-out"] as const).map((halves) => ({
  suppose: { halves },
}));

describe.each(engines())("grade 3's lesson of whole squares and halves in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, words, tapOn, learnerMoves } = scenarios(
    "dots",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const start = (name: Name) => dots.start(read(name));
  const last = (name: Name, moves: readonly Move[]) =>
    statesOf(dots, read(name), moves).at(-1) as State;
  const said = () => words("p.bar-said");
  const tapped = (moves: readonly Move[]) =>
    tapOn(...moves.flatMap((move) => ("join" in move ? move.join : [])));
  const laid = (version: number, state: State, step: number, option?: number) => ({
    version,
    state,
    event: { by: "walkthrough", step, ...(option === undefined ? {} : { option }) },
  });

  test(
    "lays the lesson's stages by view, its hints as highlights, the halves joined by taps and the fork's counts",
    longest,
    async () => {
      const ready = await open({
        mode: "child",
        segment: {
          scenes: given,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: [], hidden: ["box"] },
            { scene: "key", moves: boat },
            { scene: "key", moves: boat },
            {
              scene: "fork",
              moves: [],
              hidden: ["box"],
              fork: counts.map((move, option) => ({ option, move })),
            },
            { scene: "fork", moves: [] },
            { scene: "box", moves: [], hidden: ["box"] },
            { scene: "box", moves: fish },
          ],
        },
      });
      expect(ready.result).toMatchObject({ kind: "dots", version: 0 });

      // The riddle: a number guessed, and another.
      expect(await hint(["cell-1.2"], 0, 1)).toEqual(done(0));
      await tapOn("box-20", "box-17");

      // The key's first step is the lesson's own marks: no tap of the widget's.
      await learnerMoves(false);
      await view({ step: 1 });
      expect(await hint(["cell-1.4"], 3, 2)).toEqual(done(3));
      expect((await parts(tab())).has("box")).toBe(false);

      // The halves: a whole square refused with one half chosen, then a half joined already.
      await learnerMoves(true);
      await view({ step: 2 });
      expect(await hint(["cell-1.4"], 3, 3)).toEqual(done(3));
      await tapOn("cell-1.4", "cell-3.4");
      expect(await said()).toBe("That square is not a half. Tap half a square.");
      await tapOn("cell-6.4");
      expect(await said()).toBe("");
      expect(await drawn(".made-square")).toBe(1);
      await tapOn("cell-1.4");
      expect(await said()).toBe("That half is joined already.");
      await tapped(boat.slice(1));
      expect(await drawn(".made-square")).toBe(3);

      // The two numbers are rung by the lesson over the squares made: the row stands, the state too.
      await learnerMoves(false);
      await view({ step: 3 });
      expect((await parts(tab())).has("box-3")).toBe(true);
      expect(await hint(["joined"], 6, 4)).toEqual(done(6));
      await view({ step: 4 });
      expect(await hint(["cell-3.2"], 6, 5)).toEqual(done(6));

      // The fork: each option's count on the paper, then the paper with no number on it.
      await view({ step: 5 });
      expect(await hint(["cell-1.2"], 7, 6)).toEqual(done(7));
      const numbered: number[] = [];
      for (const option of counts.keys()) {
        await view({ step: 5, option });
        numbered.push(await drawn(".counted"));
      }
      expect(numbered).toEqual([11, 11, 7]);
      await view({ step: 6 });
      expect(await drawn(".counted")).toBe(0);
      expect(await hint(["cell-2.1"], 11, 7)).toEqual(done(11));

      // Шкатулка: the fish's halves, paired in another way, make the state the last step lays.
      await learnerMoves(true);
      await view({ step: 7 });
      expect(await hint(["cell-1.2"], 12, 8)).toEqual(done(12));
      await tapped(fishOtherwise);
      await learnerMoves(false);
      await view({ step: 8 });
      expect(await hint(["joined"], 15, 9)).toEqual(done(15));

      expect(last("box", fishOtherwise)).toEqual(last("box", fish));
      const guesses: readonly Move[] = [{ choose: 20 }, { choose: 17 }];
      const suppositions = counts.map((move, option) =>
        laid(8 + option, last("fork", [move]), 5, option),
      );
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(dots, read("riddle"), start("riddle"), 0, guesses),
        laid(3, start("key"), 1),
        // Step 2 opens on the paper that stands, as steps 3, 4 and 8 do: no state is sent.
        ...reports(dots, read("key"), start("key"), 3, boat),
        laid(7, start("fork"), 5),
        ...suppositions,
        laid(11, start("fork"), 6),
        laid(12, start("box"), 7),
        ...reports(dots, read("box"), start("box"), 12, fishOtherwise),
      ]);
    },
  );

  test(
    "lays each task of Сам on a phone's panel whose touches the host takes, with no undo over it",
    slow,
    async () => {
      for (const name of tasks) {
        const scene = vector(name);
        await open({ scene, mode: "child", learner_moves: false });
        await frameWidth(tab(), "298px");
        await quiet(tab());
        const given = sceneOf(dots, scene);
        expect([...(await parts(tab())).keys()], name).toEqual(partsOf(given).map(({ id }) => id));
        const undo = (await widgetFrame(tab())).locator(".bar button.undo").first();
        expect(await undo.isVisible(), name).toBe(false);
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
