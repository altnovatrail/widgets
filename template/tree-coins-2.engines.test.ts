// The second year's lesson of coins on the panel of tree, in the engines, as the platform's host
// plays it, in Russian: change counted up from the price. The riddle's number by a tap, with no undo
// and no reset over a scene no coin of which moves; the key's four steps on one scene, the numbers
// hidden until the last and nothing above them moved, step 2's tray to 40 after a coin of Ravi's
// given back by the widget's undo, step 3's on to 50 after a reset that keeps the view's coins; the
// solver's answer of change, its coins faded in the tray, the money counted on from the price under
// each; the fork's right option, which lays one coin, and its number; Шкатулка's tray to 40 and its
// number; and a task of Сам as a task's scene, a coin taken by a touch and the answer refused in
// child mode. Every state is held to what the kind's rules give in Node, and every message the
// widget sends to the protocol.
import { describe, expect, test } from "vitest";
import { tree } from "../kinds/tree/index.ts";
import type { Move, State } from "../kinds/tree/kind.ts";
import { engines, parts, widgetFrame } from "./harness.ts";
import { reports, scenarios, sceneOf, slow, statesOf, vectorScene } from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "coins-2-riddle"),
  key: vectorScene("tree", "coins-2-key"),
  fork: vectorScene("tree", "coins-2-fork"),
  box: vectorScene("tree", "coins-2-box"),
};
const till = (...values: number[]): Move[] => values.map((value) => ({ take: `strip-${value}` }));
const options = (...values: number[]) => values.map((value) => `option-${value}`);

const KEY = options(3, 14, 26, 50, 86);
const FORK = options(30, 32, 48, 68);
const BOX = options(4, 24, 36, 56);

const answer = "rect.mark.answer";
const faded = "g.thing.faded";
const counts = "text.tray-count:not(.shown)";
const going = "text.tray-count.shown";

describe.each(engines())("the lesson of change on tree in %s", (engine) => {
  const { tab, open, reply, states, view, learnerMoves, undo, reset, hint, drawn, tapOn, shows } =
    scenarios("tree", engine);
  const done = (version: number) => ({ outcome: "done", version });
  const last = async () => (await states()).at(-1)?.params as { version: number; state: State };
  const version = async () => (await last()).version;
  const boxesOf = async (ids: readonly string[]) => {
    const laid = await parts(tab());
    return ids.map((id) => laid.get(id));
  };
  const texts = async (selector: string) =>
    (await widgetFrame(tab())).locator(selector).allTextContents();

  test(
    "answers the riddle and counts the key's change up from the price, to the next ten and on to the money paid",
    slow,
    async () => {
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: { riddle: given.riddle, key: given.key },
          steps: [
            { scene: "riddle", moves: [] },
            { scene: "key", moves: [], hidden: KEY },
            { scene: "key", moves: [], hidden: KEY },
            { scene: "key", moves: till(2, 2), hidden: KEY },
            { scene: "key", moves: till(2, 2, 10) },
          ],
        },
      });
      // Загадка: the hint the tag; a number by a tap, and no bar, as no coin moves.
      expect(await hint(["tag-car"], 0, 1)).toEqual(done(0));
      expect(await drawn(".bar:not([hidden])")).toBe(0);
      await tapOn("option-36");
      expect((await last()).state).toEqual({ chosen: "36" });

      // Ключ, step 1, the marks': the numbers hidden; the hint Ravi's coin.
      await learnerMoves(false);
      await view({ step: 1 });
      const kept = ["tag-drum", "ravi.1", "strip-20", "strip-2", "tray", "tray.5"];
      const laid = await boxesOf(kept);
      expect(laid).not.toContain(undefined);
      expect(await boxesOf(KEY)).toEqual(KEY.map(() => undefined));
      expect(await hint(["ravi.1"], await version(), 2)).toEqual(done(await version()));

      // Step 2, the learner's: Ravi's coin goes to the tray, from which no change is shown, and
      // comes back by the widget's undo; 2 and 2 count to 38 and 40, the state the step expects.
      await learnerMoves(true);
      await view({ step: 2 });
      await tapOn("ravi.1");
      expect((await last()).state).toEqual({ taken: { ravi: [50] } });
      const [refused] = await reply({ version: await version(), batch: 3 }, [
        { handle: "show_answer" },
      ]);
      expect(refused?.result).toMatchObject({ outcome: "refused", reason: "other-payment" });
      await undo();
      await tapOn("strip-2", "strip-2");
      expect((await last()).state).toEqual({ taken: { strip: [2, 2] } });
      expect(await texts(counts)).toEqual(["38", "40"]);

      // Step 3 opens on that tray; 20 passes 50, the reset gives the view's two coins back, 10 goes on.
      await view({ step: 3 });
      await tapOn("strip-20");
      expect((await last()).state).toEqual({ taken: { strip: [20, 2, 2] } });
      await reset();
      expect((await last()).state).toEqual({ taken: { strip: [2, 2] } });
      await tapOn("strip-10");
      expect((await last()).state).toEqual({ taken: { strip: [10, 2, 2] } });
      expect(await texts(counts)).toEqual(["38", "40", "50"]);
      expect(tree.meets(sceneOf(tree, given.key), (await last()).state)).toBe(true);

      // Step 4, the marks': the numbers in sight under the tray, nothing above them moved.
      await learnerMoves(false);
      await view({ step: 4 });
      expect(await boxesOf(kept)).toEqual(laid);
      expect(await boxesOf(KEY)).not.toContain(undefined);
      expect(await hint(["tray"], await version(), 4)).toEqual(done(await version()));
    },
  );

  test(
    "shows the change faded in the tray, counted on from the price, and gone at the next coin",
    slow,
    async () => {
      await open({
        mode: "grown_up",
        language: "ru",
        segment: {
          scenes: { key: given.key },
          steps: [{ scene: "key", moves: [], hidden: KEY }],
        },
      });
      expect(await shows(0, 1, [{ handle: "show_answer" }], [faded, going, answer])).toEqual([
        3, 3, 0,
      ]);
      expect(await texts(going)).toEqual(["38", "40", "50"]);
      await tapOn("strip-2");
      expect(await drawn(`${faded}, ${going}`)).toBe(0);
      expect(await shows(1, 2, [{ handle: "show_answer" }], [faded, going])).toEqual([2, 2]);
      expect(await texts(counts)).toEqual(["38"]);
      expect(await texts(going)).toEqual(["40", "50"]);
      await tapOn("strip-20");
      const [refused] = await reply({ version: 2, batch: 3 }, [{ handle: "show_answer" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 2, reason: "other-payment" });
    },
  );

  test(
    "lays the fork's first coin and its number, and counts the riddle's change up in Шкатулка",
    slow,
    async () => {
      await open({
        mode: "child",
        language: "ru",
        segment: {
          scenes: { fork: given.fork, box: given.box },
          steps: [
            {
              scene: "fork",
              moves: [],
              hidden: FORK,
              fork: till(2).map((move) => ({ option: 1, move })),
            },
            { scene: "fork", moves: till(2) },
            { scene: "box", moves: [], hidden: BOX },
            { scene: "box", moves: till(2, 2, 20) },
          ],
        },
      });
      expect(await hint(["ravi.1"], 0, 1)).toEqual(done(0));
      await view({ step: 0, option: 1 });
      expect(await texts(counts)).toEqual(["20"]);
      expect((await last()).state).toEqual({ taken: { strip: [2] } });
      await view({ step: 1 });
      expect(await boxesOf(FORK)).not.toContain(undefined);

      const box = sceneOf(tree, given.box);
      await view({ step: 2 });
      expect(await hint(["tag-car"], await version(), 2)).toEqual(done(await version()));
      const from = await version();
      const before = (await states()).length;
      const moves = till(2, 2, 20);
      await tapOn("strip-2", "strip-2", "strip-20");
      expect((await states()).slice(before).map((m) => m.params)).toEqual(
        reports(tree, box, tree.start(box), from, moves),
      );
      expect((await last()).state).toEqual(statesOf(tree, box, moves).at(-1));
      expect(await texts(counts)).toEqual(["18", "20", "40"]);
      await view({ step: 3 });
      expect(await boxesOf(BOX)).not.toContain(undefined);
    },
  );

  test(
    "takes the change by touch on a task of Сам, whose answer child mode refuses to show",
    slow,
    async () => {
      await open({ scene: vectorScene("tree", "coins-2-own-kite"), mode: "child", language: "ru" });
      const [refused] = await reply({ version: 0, batch: 1 }, [{ handle: "show_answer" }]);
      expect(refused?.result).toEqual({ outcome: "refused", version: 0, reason: "not-allowed" });
      await tapOn("strip-2", "strip-20");
      expect(await texts(counts)).toEqual(["30", "50"]);
      expect((await last()).state).toEqual({ taken: { strip: [20, 2] } });
    },
  );
});
