// The lesson of what stays the same, grade 5, on the panel of bars over two ratios of one story, in
// the engines, as the platform's host plays it at a phone's width: the riddle's guess by a tap; the
// key's five steps on one scene, the cards that cut in sight on the second alone and nothing moving
// as they come and go; the cut looked for by taps, each state a step answers in words of its own on
// the way, the one it expects and the finer one, which matches too; the fork's numbers, each playing
// the cut it stands for from the view's own state, whatever the learner cut before; the riddle's dogs
// cut again; and the tasks of Сам laid. Each hint of the lesson's data is a call of highlight on its
// step's parts. Every state is held to what the kind's rules give in Node, and every message to the
// protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { splitPart } from "../kinds/bars/ratioParts.ts";
import { engines, parts, quiet } from "./harness.ts";
import { scenarios, slow, vectorScene } from "./scenarios.engines.ts";

const lesson = (name: string) => vectorScene("bars", `ratio-sharing-5-${name}`);

const given = {
  riddle: lesson("riddle"),
  key: lesson("key"),
  shells: lesson("shells"),
  box: lesson("box"),
};

/** The tasks of Сам, each with the parts its panel lays. */
const own: readonly (readonly [string, readonly string[]])[] = [
  ["flutes-in-a-parade", ["singers", "drummers", "flutes", "brace-1", "brace-2"]],
  ["pigeons-leave-a-roof", ["before-pigeons", "before-gulls", "after-pigeons", "after-gulls"]],
  ["boats-between-harbours", ["before-east", "before-west", "after-east", "after-west"]],
  ["oak-and-pine-by-a-mill", ["before-oak", "before-pine", "after-oak", "after-pine"]],
];

const cards = (["before", "after"] as const).flatMap((row) =>
  [1, 2, 3, 4, 5].map((into) => splitPart(row, into)),
);
const cut = (row: "before" | "after", into: number) => ({ split: { row, into } });
const at = (before: number, after: number) => ({ split: { before, after } });
const halved = [cut("before", 2)];
const dogsHalved = [cut("after", 2)];

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    // The key: what stays, the cut, how many parts came, how many in one, how many at first.
    { scene: "key", moves: [], hidden: cards },
    { scene: "key", moves: [] },
    { scene: "key", moves: halved, hidden: cards },
    { scene: "key", moves: halved, hidden: cards },
    { scene: "key", moves: halved, hidden: cards },
    {
      scene: "shells",
      moves: [],
      // The first number, 42, is answered in words: it cuts nothing.
      fork: [2, 3].map((into, i) => ({ option: i + 1, move: cut("after", into) })),
    },
    { scene: "shells", moves: [cut("after", 3)], hidden: cards },
    { scene: "box", moves: [] },
    { scene: "box", moves: dogsHalved, hidden: cards },
    { scene: "box", moves: dogsHalved, hidden: cards },
  ],
};

describe.each(engines())("the lesson of what stays the same on two ratios in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: unknown };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (...ids: readonly string[]) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint(ids, version, batch), ids.join()).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), ids.join()).toBe(ids.length);
  };
  // The panel of a phone, 298 CSS px wide.
  const narrowed = async () => {
    await frameWidth(tab(), "298px");
    await quiet(tab());
  };
  const opened = async () => {
    batch = 0;
    await open({ mode: "child", segment });
    await narrowed();
  };
  /** Where the parts named lie, those a step hides as none. */
  const places = async (ids: readonly string[]) => {
    const all = await parts(tab());
    return ids.map((id) => {
      const p = all.get(id);
      return p === undefined ? undefined : [p.x, p.y, p.width, p.height];
    });
  };
  const none = (ids: readonly string[]) => ids.map(() => undefined);
  /** The cards tapped in turn, each with the state it leads to and whether the rows match there. */
  const cutByTaps = async (
    ...taps: readonly (readonly ["before" | "after", number, ReturnType<typeof at>, boolean])[]
  ) => {
    for (const [row, into, state, matches] of taps) {
      await tapOn(splitPart(row, into));
      expect(await last()).toEqual(state);
      expect(await drawn("text.brace-number:not(.asked)")).toBe(matches ? 1 : 0);
    }
  };

  test("chooses the riddle's guess by a tap, and lets it go", slow, async () => {
    await opened();
    await hinted("before");
    for (const [id, chosen] of [
      ["9", "9"],
      ["6", "6"],
      ["6", null],
    ] as const) {
      await tapOn(`option-${id}`);
      expect(await last()).toEqual({ chosen });
    }
  });

  test(
    "cuts the key's parts until blue matches, and moves nothing from step to step",
    slow,
    async () => {
      await opened();
      await view({ step: 1 });
      const still = ["before", "after", "change", "asked"];
      const stood = await places(still);
      expect(stood).not.toContain(undefined);
      expect(await places(cards)).toEqual(none(cards));
      await hinted("change");

      await view({ step: 2 });
      expect(await places(still)).toEqual(stood);
      for (const [, , width, height] of (await places(cards)) as number[][]) {
        expect(width).toBeGreaterThanOrEqual(24);
        expect(height).toBeGreaterThanOrEqual(24);
      }
      await hinted("before-blue", "after-blue");
      await cutByTaps(
        ["after", 2, at(1, 2), false],
        ["after", 1, at(1, 1), false],
        ["before", 3, at(3, 1), false],
        ["before", 4, at(4, 1), false],
        ["after", 2, at(4, 2), true],
        ["after", 1, at(4, 1), false],
        ["before", 2, at(2, 1), true],
      );
      expect(await places(still)).toEqual(stood);

      for (const [step, ...ids] of [
        [3, "before-red", "after-red"],
        [4, "after-red"],
        [5, "before"],
      ] as const) {
        await view({ step });
        expect(await places(still)).toEqual(stood);
        expect(await places(cards)).toEqual(none(cards));
        expect(await drawn("text.brace-number:not(.asked)")).toBe(1);
        await hinted(...ids);
      }
    },
  );

  test(
    "tries the fork's numbers from the view's own state, whatever was cut before",
    slow,
    async () => {
      await opened();
      await view({ step: 6 });
      const still = ["before", "after", "change", "asked", ...cards];
      const stood = await places(still);
      expect(stood).not.toContain(undefined);
      await hinted("change");
      // The cards stay in sight: a cut of the learner's own, then a number, tried in any order.
      await tapOn(splitPart("after", 3));
      expect(await last()).toEqual(at(1, 3));
      for (const [option, into] of [
        [1, 2],
        [2, 3],
        [1, 2],
      ] as const) {
        await view({ step: 6, option });
        expect(await last()).toEqual(at(1, into));
        expect(await drawn("text.brace-number:not(.asked)")).toBe(into === 3 ? 1 : 0);
        expect(await places(still)).toEqual(stood);
        await tapOn(splitPart("before", 2));
        expect(await last()).toEqual(at(2, into));
      }
      await view({ step: 7 });
      expect(await places(still.slice(0, 4))).toEqual(stood.slice(0, 4));
      expect(await places(cards)).toEqual(none(cards));
      await hinted("before", "after");
    },
  );

  test(
    "cuts the dogs' parts again in Шкатулка, and lays the cut for its questions",
    slow,
    async () => {
      await opened();
      await view({ step: 8 });
      const still = ["before", "after", "change", "asked"];
      const stood = await places(still);
      await hinted("before-dogs", "after-dogs");
      await cutByTaps(
        ["before", 2, at(2, 1), false],
        ["after", 4, at(2, 4), true],
        ["before", 1, at(1, 4), false],
        ["after", 3, at(1, 3), false],
        ["after", 2, at(1, 2), true],
      );
      for (const step of [9, 10]) {
        await view({ step });
        expect(await places(still)).toEqual(stood);
        expect(await places(cards)).toEqual(none(cards));
        expect(await drawn("text.brace-number:not(.asked)")).toBe(1);
      }
      await hinted("after-dogs");
    },
  );

  test.each(own)("lays the task of Сам %s, whose strips take no tap", slow, async (name, ids) => {
    await open({ scene: vectorScene("bars", `ratio-sharing-${name}`), mode: "child" });
    await narrowed();
    expect(await places(ids)).not.toContain(undefined);
    await tapOn(...ids);
    expect(await states()).toEqual([]);
  });
});
