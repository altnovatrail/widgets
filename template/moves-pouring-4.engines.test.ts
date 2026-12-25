// Grade 4's lesson of crossings on the panel of moves, in the engines, as the platform's host plays
// it: the key's bear and three rabbits, its four tapped steps on one scene, each going on from the
// crossings of those before, its log of four lines beside the start pushing the first ones out; the
// box's three friends; and the raft of the tasks of Сам, seven penguins on it by threes. The fork's
// two ways are `moves-sides-4.engines.test.ts`'s, the riddle's cards the kind's `cards`. The states
// themselves are the kind's in Node, `kinds/moves/pouring-4.test.ts`; every message the widget
// sends is held to the protocol.
import { describe, expect, test } from "vitest";
import type { Move } from "../kinds/moves/kind.ts";
import { engines, widgetFrame } from "./harness.ts";
import { longest, scenarios, vectorScene } from "./scenarios.engines.ts";

const cross = (aboard: Record<string, number>): Move => ({ cross: aboard });
const [bear, one, two] = [cross({ bear: 1 }), cross({ rabbit: 1 }), cross({ rabbit: 2 })];
const rabbit = (...of: number[]) => of.map((n) => `rider-rabbit-${n}`);

describe.each(engines())("grade 4's crossings on moves in %s", (engine) => {
  const { tab, open, states, view, undo, hint, tapOn, words } = scenarios("moves", engine);
  const last = async () => (await states()).at(-1)?.params as { state: unknown };
  const said = () => words("p.bar-said");
  const lines = async () => (await widgetFrame(tab())).locator("text.log-n").allTextContents();

  test(
    "takes a bear and three rabbits over in the key's steps, then three friends",
    longest,
    async () => {
      const way = [two, one, bear, one, two, one, two];
      await open({
        mode: "child",
        segment: {
          scenes: {
            key: vectorScene("moves", "pouring-4-key"),
            box: vectorScene("moves", "moves-boat-riddle"),
          },
          steps: [
            ...[0, 1, 2, 4, 7].map((n) => ({ scene: "key", moves: way.slice(0, n) })),
            { scene: "box", moves: [] },
          ],
        },
      });
      // Two rabbits over, one back.
      expect(await hint(rabbit(1, 2, 3), 0, 1)).toMatchObject({ outcome: "done" });
      await tapOn(...rabbit(1, 2), "cross");
      expect((await last()).state).toEqual({ far: { bear: 0, rabbit: 2 }, boat: "far" });
      await view({ step: 1 });
      await tapOn(...rabbit(1), "cross");
      expect((await last()).state).toEqual({ far: { bear: 0, rabbit: 1 }, boat: "near" });

      // The bear over; then back, as he alone may not leave; then the rabbit from over there instead.
      await view({ step: 2 });
      await tapOn("rider-bear-1", "cross");
      expect((await last()).state).toEqual({ far: { bear: 1, rabbit: 1 }, boat: "far" });
      await tapOn("rider-bear-1", "cross");
      expect(await said()).toBe("The log has this line already: #2.");
      await undo();
      await tapOn(...rabbit(2), "cross");
      expect((await last()).state).toEqual({ far: { bear: 1, rabbit: 0 }, boat: "near" });
      expect(await lines()).toEqual(["0", "1", "2", "3", "4"]);

      // All three rabbits over, by whichever two go.
      await view({ step: 3 });
      await tapOn(...rabbit(3, 1), "cross", ...rabbit(3), "cross", ...rabbit(2, 3), "cross");
      expect((await last()).state).toEqual({ far: { bear: 1, rabbit: 3 }, boat: "far" });
      expect(await lines()).toEqual(["3", "4", "5", "6", "7"]);
      await view({ step: 4 });
      expect(await lines()).toEqual(["3", "4", "5", "6", "7"]);

      await view({ step: 5 });
      const friend = (n: number) => `rider-friend-${n}`;
      await tapOn(friend(1), friend(2), "cross", friend(1), "cross", friend(1), friend(3), "cross");
      expect((await last()).state).toEqual({ far: { friend: 3 }, boat: "far" });
    },
  );

  test("takes seven penguins over by threes", longest, async () => {
    await open({ mode: "child", scene: vectorScene("moves", "pouring-4-penguin-raft") });
    const penguins = (...of: number[]) => [...of.map((n) => `rider-penguin-${n}`), "cross"];
    await tapOn(...penguins(1, 4, 7), ...penguins(4), ...penguins(2, 3, 4), ...penguins(2));
    await tapOn(...penguins(2, 5, 6));
    expect((await last()).state).toEqual({ far: { penguin: 7 }, boat: "far" });
  });
});
