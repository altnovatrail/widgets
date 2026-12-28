// Grade 5's two lessons on the panel of boxes, in the engines, as the platform's host plays them. Of
// the sure number of things shared out: the riddle's number, the key's three rounds and the four
// things left by taps, a fourth round refused with its words and no change, the fewest things for a
// sure number, the fork's two numbers played by view. Of the largest and the smallest: the boxes up
// to eight laid by the buttons of five and one, a box kept below the next one, the one thing left
// put into the fullest, the fork's rows from the emptiest box, one past the total, and the example
// laid after them; the solver's showings over both. The gloves of a pair are taken out by the hand.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { boxes } from "../kinds/boxes/index.ts";
import type { AnyMove, AnyState } from "../kinds/boxes/modes.ts";
import { engines, widgetFrame } from "./harness.ts";
import {
  longest,
  type Reported,
  reports,
  scenarios,
  sceneOf,
  slow,
  vectorScene,
} from "./scenarios.engines.ts";

const spread = {
  riddle: vectorScene("boxes", "sure-to-get-5-riddle"),
  key: vectorScene("boxes", "sure-to-get-5-key"),
  enough: vectorScene("boxes", "sure-to-get-5-key-enough"),
  fork: vectorScene("boxes", "sure-to-get-5-fork"),
};
const heaps = {
  eight: vectorScene("boxes", "largest-smallest-5-key-eight"),
  example: vectorScene("boxes", "largest-smallest-5-key-example"),
  fork: vectorScene("boxes", "largest-smallest-5-fork"),
  after: vectorScene("boxes", "largest-smallest-5-fork-example"),
};

/** The buttons that lay so many things into each box, the fullest box first, five at once and one. */
const layHeaps = (held: readonly number[]): readonly [string, AnyMove][] =>
  held
    .map((n, i) => ({ n, box: i + 1 }))
    .reverse()
    .flatMap(({ n, box }) => [
      ...Array.from({ length: Math.floor(n / 5) }, (): [string, AnyMove] => [
        `give5-${box}`,
        { give: { box, count: 5 } },
      ]),
      ...Array.from({ length: n % 5 }, (): [string, AnyMove] => [
        `give-${box}`,
        { give: { box, count: 1 } },
      ]),
    ]);

describe.each(engines())("grade 5's lessons on boxes in %s", (engine) => {
  const { tab, open, states, view, hint, shows, tapOn, undo, learnerMoves } = scenarios(
    "boxes",
    engine,
  );
  const done = (version: number) => ({ outcome: "done", version });
  const said = async () => (await widgetFrame(tab())).locator(".bar-said").textContent();
  const sent = async () => (await states()).map((m) => m.params);

  /** What the taps of moves on a scene report from a state. */
  const from = (scene: unknown, version: number, state: AnyState, moves: readonly AnyMove[]) =>
    reports(boxes, sceneOf(boxes, scene), state, version, moves);
  const laid = (
    version: number,
    state: AnyState,
    step: number,
    option?: number,
  ): Reported<AnyState> => ({
    version,
    state,
    event: { by: "walkthrough", step, ...(option === undefined ? {} : { option }) },
  });

  test(
    "shares things out: three rounds and the four left, a fourth round refused, 25 for a sure five, the fork's two numbers",
    longest,
    async () => {
      const none = { rounds: 0, more: 0 };
      const forks: readonly AnyMove[] = [{ suppose: { fullest: 6 } }, { suppose: { fullest: 7 } }];
      await open({
        mode: "child",
        segment: {
          scenes: spread,
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [] },
            { scene: "enough", moves: [] },
            { scene: "fork", moves: [], fork: forks.map((move, option) => ({ option, move })) },
          ],
        },
      });
      expect(await hint(["hand"], 0, 1)).toEqual(done(0));
      await tapOn("option-4", "option-5");

      // The key: a round too many is refused and changes nothing, its words under the panel.
      await view({ step: 1 });
      await tapOn("round", "round", "round");
      expect(await said()).toBe("");
      await tapOn("round");
      expect(await said()).toBe("Not enough left for every box.");
      expect(await hint(["hand"], 6, 2)).toEqual(done(6));
      await tapOn("put", "put", "put", "put");
      expect(await said()).toBe("");

      // Four rounds and one thing more: the showing of the answer adds what is not laid yet.
      await view({ step: 2 });
      await tapOn("round", "round", "round", "round");
      expect(
        await shows(15, 3, [{ handle: "show_answer" }], [".unit.faded", "rect.mark.answer"]),
      ).toEqual([1, 2]);
      await tapOn("put", "option-25");

      // The fork: 6 comes out even, 7 lacks one thing.
      await learnerMoves(false);
      await view({ step: 3 });
      await view({ step: 3, option: 0 });
      await view({ step: 3, option: 1 });
      expect(await (await widgetFrame(tab())).locator(".unit.asked").count()).toBe(1);

      const guesses: readonly AnyMove[] = [{ choose: "4" }, { choose: "5" }];
      const rounds = (n: number) => Array<AnyMove>(n).fill({ round: 1 });
      const puts = Array<AnyMove>(4).fill({ put: 1 });
      const empty = { rounds: 0, more: 0, supposed: null };
      expect(await sent()).toEqual([
        ...from(spread.riddle, 0, { chosen: null }, guesses),
        laid(3, none, 1),
        ...from(spread.key, 3, none, [...rounds(3), ...puts]),
        laid(11, { ...none, chosen: null }, 2),
        ...from(spread.enough, 11, { ...none, chosen: null }, [
          ...rounds(4),
          { put: 1 },
          { choose: "25" },
        ]),
        laid(18, empty, 3),
        laid(19, { rounds: 6, more: 0, supposed: 6 }, 3, 0),
        laid(20, { rounds: 6, more: 0, supposed: 7 }, 3, 1),
      ]);
    },
  );

  test(
    "lays heaps no two of which are alike: up to eight 30, the one left on the fullest, the fork's rows and the example",
    longest,
    async () => {
      const eight = [4, 5, 6, 7, 8];
      const forks: readonly AnyMove[] = [
        { suppose: { emptiest: 6 } },
        { suppose: { emptiest: 5 } },
      ];
      const first = layHeaps(eight);
      const last = layHeaps([5, 6, 7, 8]);
      await open({
        mode: "child",
        segment: {
          scenes: heaps,
          steps: [
            { scene: "eight", moves: [] },
            { scene: "example", moves: layHeaps(eight).flatMap(([, move]) => ones(move)) },
            { scene: "fork", moves: [], fork: forks.map((move, option) => ({ option, move })) },
            { scene: "after", moves: [] },
          ],
        },
      });
      // A box holds no more than the next: the emptiest first is refused.
      await tapOn("give-1");
      expect(await said()).toBe("Fewer on the left, more on the right.");
      await tapOn(...first.map(([id]) => id));
      const at = first.length;
      expect(await hint(["laid"], at, 1)).toEqual(done(at));

      // One thing is left, and the fourth box with it would be as full as the fifth.
      await view({ step: 1 });
      await tapOn("give-4");
      expect(await (await widgetFrame(tab())).locator("rect.alike").count()).toBe(2);
      await undo();
      await tapOn("give-5");

      await learnerMoves(false);
      await view({ step: 2 });
      await view({ step: 2, option: 0 });
      expect(await (await widgetFrame(tab())).locator(".laid-line").textContent()).toBe(
        "Laid 30 of 26, 4 too many",
      );
      await view({ step: 2, option: 1 });
      await learnerMoves(true);
      await view({ step: 3 });
      await tapOn(...last.map(([id]) => id));

      const none = { heaps: [0, 0, 0, 0, 0] };
      const four = { heaps: [0, 0, 0, 0] };
      const up = { heaps: eight };
      const v = at + 1;
      expect(await sent()).toEqual([
        ...from(
          heaps.eight,
          0,
          none,
          first.map(([, move]) => move),
        ),
        laid(v, up, 1),
        ...from(heaps.example, v, up, [{ give: { box: 4, count: 1 } }]),
        { version: v + 2, state: up, event: { by: "learner", rewind: "undo" } },
        ...from(heaps.example, v + 2, up, [{ give: { box: 5, count: 1 } }]),
        laid(v + 4, four, 2),
        laid(v + 5, { heaps: [6, 7, 8, 9] }, 2, 0),
        laid(v + 6, { heaps: [5, 6, 7, 8] }, 2, 1),
        laid(v + 7, four, 3),
        ...from(
          heaps.after,
          v + 7,
          four,
          last.map(([, move]) => move),
        ),
      ]);
    },
  );

  test("takes gloves out by the hand, their letters in the text language", slow, async () => {
    const scene = vectorScene("boxes", "sure-to-get-gloves");
    await open({ scene, mode: "grown_up", language: "ru" });
    const f = await widgetFrame(tab());
    // Three black left ones in the bag and their tag on the table, and two white ones and theirs.
    expect(await f.locator("text.hand-letter", { hasText: "Л" }).count()).toBe(7);
    await tapOn("in-black-left", "in-white-left", "in-black-right");
    expect((await sent()).at(-1)?.state).toEqual({
      out: { "black-left": 1, "black-right": 1, "white-left": 1 },
      chosen: null,
    });
  });
});

/** A button of five as so many things put one by one, for a scene that lets a tap move one alone. */
function ones(move: AnyMove): AnyMove[] {
  if (!("give" in move)) return [move];
  const { box, count } = move.give;
  return Array<AnyMove>(count).fill({ give: { box, count: 1 } });
}
