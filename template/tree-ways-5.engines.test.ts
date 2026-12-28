// The fifth year's lesson of ways on the panel of tree, in the engines, as the platform's host plays
// it at a phone's width, in Russian: its stages laid by view — the riddle's covers, the key's flag
// with one place open, its places opened by taps, the frame of one set laid by a tap, the fork's
// three counts of the bags, Шкатулка's covers —, each hint of its data a call of highlight; the
// places standing still from the key's first step to its last; and every part a tap means a
// finger's. Then the four tasks of Сам, the choices of every place laid, with no button and no
// number to choose, and no tap a move.
// Every state is held to what the kind's rules give in Node, and every message the widget sends to
// the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { tree } from "../kinds/tree/index.ts";
import type { Move } from "../kinds/tree/kind.ts";
import { type Box, engines, parts, quiet } from "./harness.ts";
import {
  longest,
  reports,
  scenarios,
  sceneOf,
  slow,
  statesOf,
  vectorScene,
} from "./scenarios.engines.ts";

const given = {
  riddle: vectorScene("tree", "enumeration-5-riddle"),
  first: vectorScene("tree", "enumeration-5-key-first"),
  opened: vectorScene("tree", "enumeration-5-key-open"),
  key: vectorScene("tree", "enumeration-5-key"),
  frame: vectorScene("tree", "enumeration-5-key-frame"),
  orders: vectorScene("tree", "enumeration-5-key-orders"),
  fork: vectorScene("tree", "enumeration-5-fork"),
  box: vectorScene("tree", "enumeration-5-box"),
};
type Name = keyof typeof given;
const read = (name: Name) => sceneOf(tree, given[name]);
const numbers = (name: Name) => (read(name).options ?? []).map((option) => `option-${option.id}`);

const openNext: Move = { open: true };
const same: Move = { same: true };
const suppose = (by: string) => ({ suppose: by }) as Move;
const all = [openNext, openNext];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "first", moves: [] },
    { scene: "opened", moves: [] },
    { scene: "key", moves: all },
    { scene: "frame", moves: all },
    { scene: "orders", moves: [...all, same] },
    {
      scene: "fork",
      moves: [],
      fork: ["ends", "sets", "added"].map((by, option) => ({ option, move: suppose(by) })),
    },
    { scene: "fork", moves: [suppose("sets")] },
    { scene: "box", moves: [] },
    { scene: "box", moves: [], hidden: numbers("box") },
  ],
};

/** The tasks of Сам, each with how many choices each of its places lays. */
const tasks = [
  ["cut-page-creatures", [6, 6, 6, 6]],
  ["sailing-club-flags", [6, 6, 6, 6]],
  ["railway-wagon-numbers", [4, 10, 10, 10]],
  ["ship-lamp-signals", [9, 9, 9]],
] as const;

describe.each(engines())("the fifth year's lesson of ways on tree in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, learnerMoves } = scenarios(
    "tree",
    engine,
    "keys",
  );
  const laid = async () => parts(tab());
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  let batch = 0;
  /** A hint at a version: each part it names is there, and the hint lays its ring. */
  const hinted = async (version: number, ...ids: readonly string[]) => {
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBeGreaterThan(0);
  };
  /** The first place's choices stand where they stood. */
  const kept = (before: ReadonlyMap<string, Box>, now: ReadonlyMap<string, Box>) => {
    for (const [id, box] of before)
      if (id.startsWith("place-")) expect(now.get(id), id).toEqual(box);
  };
  /** That each part named is there, a finger wide and high. */
  const fingers = (now: ReadonlyMap<string, Box>, ids: readonly string[]) => {
    for (const id of ids) {
      expect(now.get(id)?.width, id).toBeGreaterThanOrEqual(24);
      expect(now.get(id)?.height, id).toBeGreaterThanOrEqual(24);
    }
  };

  test(
    "lays the stages by view, its hints as highlights, the places opened and the set framed by taps, the fork's counts by its options",
    longest,
    async () => {
      batch = 0;
      await open({ language: "ru", mode: "child", segment });
      await narrowed();

      // Загадка: a guess by a tap.
      fingers(await laid(), numbers("riddle"));
      await hinted(0, "place-1.fox");
      await tapOn("option-7");

      // Ключ, step 1: the host takes the taps, the button keeps its room.
      await learnerMoves(false);
      await view({ step: 1 });
      const first = await laid();
      fingers(first, [...numbers("first"), "open"]);
      expect(first.has("place-2.green")).toBe(false);
      await hinted(2, "place-1.red");
      await tapOn("open");

      // Step 2: two taps open the two places, and one more plays nothing.
      await learnerMoves(true);
      await view({ step: 2 });
      const closed = await laid();
      kept(first, closed);
      await hinted(3, "open");
      await tapOn("open", "open", "open");
      const opened = await laid();
      kept(closed, opened);
      expect(opened.has("place-3.blue")).toBe(true);

      // Step 3: its four numbers under the places.
      await learnerMoves(false);
      await view({ step: 3 });
      const counted = await laid();
      kept(opened, counted);
      fingers(counted, numbers("key"));
      await hinted(6, "place-1", "place-2");

      // Step 4: the frame by a tap; step 5: its numbers under the frame.
      await learnerMoves(true);
      await view({ step: 4 });
      const bare = await laid();
      kept(counted, bare);
      fingers(bare, ["same"]);
      expect(bare.has("order-1")).toBe(false);
      await hinted(7, "same");
      await tapOn("same");
      const framed = await laid();
      kept(bare, framed);
      for (const n of [1, 2, 3, 4, 5, 6]) expect(framed.has(`order-${n}`)).toBe(true);
      await learnerMoves(false);
      await view({ step: 5 });
      const asked = await laid();
      kept(framed, asked);
      fingers(asked, numbers("orders"));
      await hinted(9, "order-1", "order-2");

      // Развилка: each option's count, worked out from the step's own position.
      await view({ step: 6 });
      const bag = await laid();
      await hinted(10, "place-1.red", "place-2.green", "place-3.blue");
      for (const option of [0, 1, 2]) {
        await view({ step: 6, option });
        kept(bag, await laid());
      }
      await view({ step: 7 });
      kept(bag, await laid());
      await hinted(14, "order-1");

      // Шкатулка: the covers again, then no number under them.
      await view({ step: 8 });
      const box = await laid();
      fingers(box, numbers("box"));
      await hinted(15, "place-1.fox");
      await view({ step: 9 });
      // The same position with its numbers gone is no new state.
      const why = await laid();
      kept(box, why);
      expect([...why.keys()].filter((id) => id.startsWith("option-"))).toEqual([]);

      const walk = (step: number) => ({ by: "walkthrough", step });
      const viewed = (version: number, name: Name, moves: readonly Move[], event: object) => {
        const on = read(name);
        return { version, state: statesOf(tree, on, moves).at(-1) ?? tree.start(on), event };
      };
      const framedFrom = statesOf(tree, read("frame"), all).at(-1) ?? tree.start(read("frame"));
      expect((await states()).map((m) => m.params)).toEqual([
        ...reports(tree, read("riddle"), tree.start(read("riddle")), 0, [{ choose: "7" }]),
        viewed(2, "first", [], walk(1)),
        viewed(3, "opened", [], walk(2)),
        ...reports(tree, read("opened"), tree.start(read("opened")), 3, all),
        viewed(6, "key", all, walk(3)),
        viewed(7, "frame", all, walk(4)),
        ...reports(tree, read("frame"), framedFrom, 7, [same]),
        viewed(9, "orders", [...all, same], walk(5)),
        viewed(10, "fork", [], walk(6)),
        viewed(11, "fork", [suppose("ends")], { ...walk(6), option: 0 }),
        viewed(12, "fork", [suppose("sets")], { ...walk(6), option: 1 }),
        viewed(13, "fork", [suppose("added")], { ...walk(6), option: 2 }),
        viewed(14, "fork", [suppose("sets")], walk(7)),
        viewed(15, "box", [], walk(8)),
      ]);
    },
  );

  test(
    "lays every place of each task of Сам on a phone's panel, with nothing to tap",
    slow,
    async () => {
      for (const [name, choices] of tasks) {
        await open({
          scene: vectorScene("tree", `enumeration-5-${name}`),
          mode: "child",
          learner_moves: false,
        });
        await narrowed();
        const now = [...(await laid()).keys()];
        choices.forEach((count, i) => {
          const own = now.filter((id) => id.startsWith(`place-${i + 1}.`));
          expect(own, `${name}, place ${i + 1}`).toHaveLength(count);
        });
        expect(now.filter((id) => /^(option-|open|same|set|order-)/.test(id))).toEqual([]);
        await tapOn(...now.filter((id) => id.startsWith("place-1.")).slice(0, 2));
        expect(await states(), name).toEqual([]);
      }
    },
  );
});
