// The lesson of making groups equal, grade 2, on the panel of bars in its rows in bands of ten, in
// the engines, as the platform's host plays it: the lesson's stages laid by view, each hint of its
// data a call of highlight on its step's part; step 1's pairs joined place by place by taps, a
// shell of another place refused in words and the shell chosen kept; step 3's shell given, the
// place it left still a part with its box, and nothing moved that a step before ringed; every
// state a step answers in words of its own reached by the learner's taps; the fork's boxes of ten
// passed whole; Шкатулка's plates made even, a plate no way leads to refused in words and the
// choice let go, a tap on a row's second line a tap on the row; and the four tasks of Сам laid.
// Every state is held to what the kind's rules give in Node, and every message to the protocol.
import { describe, expect, test } from "vitest";
import { frameWidth } from "../drawing/play.engines.ts";
import { things as bars } from "../kinds/bars/index.ts";
import type { Move, Scene, State } from "../kinds/bars/kind.ts";
import { engines, parts, played, quiet, tap } from "./harness.ts";
import { at, scenarios, sceneOf, slow, vectorScene } from "./scenarios.engines.ts";

// The lesson's scenes: the key's rows pair for steps 1 and 2 and give for steps 3 and 4.
const given = {
  riddle: vectorScene("bars", "compare-groups-2-riddle"),
  key: vectorScene("bars", "compare-groups-2-key"),
  give: vectorScene("bars", "compare-groups-2-give"),
  fork: vectorScene("bars", "compare-groups-2-fork"),
  box: vectorScene("bars", "compare-groups-2-box"),
};
const read = (name: keyof typeof given): Scene => sceneOf(bars, given[name]);

// The tasks of Сам that play no move, their answer the task's own; the fourth passes a box of ten.
const own = [
  "compare-groups-birds-fly-across",
  "compare-groups-stones-for-a-path",
  "compare-groups-strawberry-boxes-even",
] as const;

const gone = (from: string, to: string, count: number, thing: string): Move => ({
  move: { from, to, count, thing },
});
const joined = [1, 2, 3, 4, 5, 6].map((n) => ({
  pair: { things: [`ben-${n}`, `ann-${n}`] as [string, string] },
}));
const shell = gone("ann", "ben", 1, "shell");
// The fork's options: two boxes from Raj, one, and one from Eva.
const tries = [
  gone("raj", "eva", 20, "crayon"),
  gone("raj", "eva", 10, "crayon"),
  gone("eva", "raj", 10, "crayon"),
];
const evened = [gone("a", "b", 5, "biscuit"), gone("a", "c", 2, "biscuit")];

/** The state the kind's rules give after the moves, from the scene's start. */
const reached = (name: keyof typeof given, moves: readonly Move[]): State =>
  moves.reduce<State>(
    (state, move, i) => played(bars, read(name), state, move, at(i)),
    bars.start(read(name)),
  );

const segment = {
  scenes: given,
  steps: [
    { scene: "riddle", moves: [] },
    { scene: "key", moves: [] },
    { scene: "key", moves: joined },
    { scene: "give", moves: [] },
    { scene: "give", moves: [shell] },
    { scene: "fork", moves: [], fork: tries.map((move, option) => ({ option, move })) },
    { scene: "fork", moves: [tries[1]] },
    { scene: "box", moves: [] },
    { scene: "box", moves: evened },
  ],
};

describe.each(engines())("the lesson of making groups equal on bars in %s", (engine) => {
  const { tab, open, states, view, hint, drawn, tapOn, words } = scenarios("bars", engine, "keys");
  const newest = async () =>
    ((await states()).at(-1)?.params ?? { version: 0 }) as { version: number; state?: State };
  const last = async () => (await newest()).state;
  let batch = 0;
  const hinted = async (part: string) => {
    const { version } = await newest();
    batch += 1;
    expect(await hint([part], version, batch), part).toEqual({ outcome: "done", version });
    expect(await drawn("rect.mark.highlight"), part).toBe(1);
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
  // Things given one at a time, each two taps: one on a thing of a row, one on the other row.
  const give = async (from: string, to: string, count = 1) => {
    for (let n = 0; n < count; n++) await tapOn(`${from}-1`, to);
  };

  test(
    "joins step 1's pairs by taps, place by place, in the words of a refusal",
    slow,
    async () => {
      await opened();
      await tapOn("option-12");
      expect(await last()).toEqual({ chosen: "12" });
      await hinted("a");

      await view({ step: 1 });
      await hinted("ann-1");
      await tapOn("ben-1", "ann-2");
      expect(await words(".status")).toBe("Join two things in the same place.");
      expect(await drawn(".picked")).toBe(1);
      // The shell stays chosen, so the right one joins it.
      await tapOn("ann-1");
      for (const n of [2, 3, 4, 5]) await tapOn(`ann-${n}`, `ben-${n}`);
      // Five of the six pairs, then the six with an option chosen, then let go.
      expect(await last()).toEqual(reached("key", joined.slice(0, 5)));
      await tapOn("ben-6", "ann-6", "option-8");
      expect(await last()).toEqual(reached("key", [...joined, { choose: "8" }]));
      await tapOn("option-8");
      const paired = reached("key", joined);
      expect(await last()).toEqual(paired);
      expect(await drawn("path.pair")).toBe(6);

      // Step 2 lays the same lines; step 3 the same places, its lines gone.
      await view({ step: 2 });
      expect(await last()).toEqual(paired);
      expect(await drawn("path.pair")).toBe(6);
      await hinted("ann-7");
    },
  );

  test("gives step 3's shell by taps, the place it left still a part", slow, async () => {
    await opened();
    await view({ step: 2 });
    const before = await parts(tab());
    await view({ step: 3 });
    await hinted("ann-14");
    const ringed = ["ann-7", "ann-10", "ann-11", "ann-14", "option-4"];
    const boxes = (all: typeof before) => ringed.map((id) => all.get(id));
    const strip = (all: typeof before) =>
      boxes(all).map((p) => p && { x: p.x, y: p.y, width: p.width, height: p.height });
    expect(strip(await parts(tab()))).toEqual(strip(before));

    // One, the step's state, with an option chosen and let go; two; then four, the rows the same.
    await give("ann", "ben");
    expect(await last()).toEqual(reached("give", [shell]));
    expect(await drawn("circle.place-left")).toBe(1);
    expect(strip(await parts(tab()))).toEqual(strip(before));
    await tapOn("option-4");
    expect(await last()).toEqual(reached("give", [shell, { choose: "4" }]));
    await tapOn("option-4");
    await give("ann", "ben");
    expect(await last()).toEqual(reached("give", [shell, shell]));
    await give("ann", "ben", 2);
    expect(await last()).toEqual(reached("give", [shell, shell, shell, shell]));

    // Back to the start and the wrong way: a tap on Ann's second line is a tap on her row.
    await view({ step: 3 });
    await tapOn("ben-1", "ann-12");
    expect(await last()).toEqual(reached("give", [gone("ben", "ann", 1, "shell")]));

    await view({ step: 4 });
    expect(await last()).toEqual(reached("give", [shell]));
    expect(strip(await parts(tab()))).toEqual(strip(before));
    await hinted("ann-7");
  });

  test("passes the fork's boxes whole, by view and by taps", slow, async () => {
    await opened();
    await view({ step: 5 });
    await hinted("raj");
    for (const [option, move] of tries.entries()) {
      await view({ step: 5, option });
      expect(await last()).toEqual(reached("fork", [move]));
    }
    await view({ step: 6 });
    expect(await last()).toEqual(reached("fork", [tries[1] as Move]));
    await hinted("eva-p2");
    await tapOn("eva-p1", "raj");
    expect(await last()).toEqual(reached("fork", []));
  });

  test("makes Шкатулка's plates even by taps, and says a plate no way leads to", slow, async () => {
    await opened();
    await view({ step: 7 });
    await hinted("a-17");
    // Two plates alike, then the third alone filled up, then all three.
    await give("a", "b", 6);
    expect(await last()).toEqual(reached("box", [gone("a", "b", 6, "biscuit")]));
    await view({ step: 7 });
    await give("a", "c", 2);
    expect(await last()).toEqual(reached("box", [gone("a", "c", 2, "biscuit")]));
    const held = await last();
    await tapOn("b-1", "c");
    expect(await words(".status")).toBe("Things can't go that way here.");
    expect(await drawn(".picked")).toBe(0);
    expect(await last()).toEqual(held);
    // Plate A goes on in the second band, and a tap there, past its last biscuit, is one on it.
    await tapOn("b-1");
    const [eighth, eleventh] = await parts(tab()).then((all) => [all.get("a-8"), all.get("a-11")]);
    if (eighth === undefined || eleventh === undefined) throw new Error("no biscuits");
    await tap(tab(), { ...eighth, y: eleventh.y, height: eleventh.height });
    // The click comes back before WebKit has the state on the port.
    await quiet(tab());
    expect(await last()).toEqual(
      reached("box", [gone("a", "c", 2, "biscuit"), gone("b", "a", 1, "biscuit")]),
    );
    await give("a", "b", 6);
    expect(await last()).toEqual(reached("box", evened));
    await tapOn("option-7");
    expect(await last()).toEqual(reached("box", [...evened, { choose: "7" }]));

    await view({ step: 8 });
    expect(await last()).toEqual(reached("box", evened));
    expect(await drawn("rect.came.moved")).toBe(7);
    await hinted("b-6");
  });

  test.each(own)("lays the task of Сам %s, whose rows take no tap", slow, async (name) => {
    await open({ scene: vectorScene("bars", name), mode: "child" });
    await narrowed();
    const scene = sceneOf(bars, vectorScene("bars", name));
    const laid = await parts(tab());
    for (const group of scene.groups) expect(laid.has(group.id), group.id).toBe(true);
    await tapOn(...scene.groups.map((group) => group.id));
    expect(await states()).toEqual([]);
  });

  test("passes the box of ten of the task of Сам of the lemons by two taps", slow, async () => {
    const scene = vectorScene("bars", "compare-groups-lemon-box-given");
    await open({ scene, mode: "child" });
    await narrowed();
    await tapOn("lila-p1", "jonas");
    const read = sceneOf(bars, scene);
    const given = gone("lila", "jonas", 10, "lemon");
    expect(await last()).toEqual(played(bars, read, bars.start(read), given, at(0)));
  });
});
