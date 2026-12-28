// Grade 3's lesson of two unlucky handfuls on its scene vectors, by the lesson's brief: each step
// that waits on a table expects one its scene's goal takes, the largest there is, and every table
// it answers in words of its own is one the learner's taps reach on that scene; the numbers its
// steps offer are what the bag proves — the smaller handful's sum a trap, the larger's the answer —;
// the fork's draws keep the wish away; and the key's two scenes lay every part alike.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { bag as boxes } from "../../kinds/boxes/index.ts";
import type { Move, Scene, State } from "../../kinds/boxes/kind.ts";
import { jsonIn } from "../vectors.fixture.ts";
import { layout } from "./layout.ts";
import { partsOf } from "./shown.ts";
import { named, vectors, WIDTHS } from "./vectors.fixture.ts";

type Table = Readonly<Record<string, number>>;

const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);

/** The key a vector's scene is proved at, by the vector's name. */
const keyOf = (name: string) =>
  (proofJson(prove(boxes, jsonIn(folder, name) as Json, "0")) as { key: number }).key;

const sum = (table: Table) => Object.values(table).reduce((a, b) => a + b, 0);

/** The steps that wait on a table: what each lays first, expects and answers in its own words. */
const steps: readonly {
  readonly scene: string;
  readonly from: Table;
  readonly right: Table;
  readonly wrong: readonly Table[];
}[] = [
  {
    scene: "sure-to-get-3-key",
    from: {},
    right: { red: 6, blue: 1, green: 3 },
    wrong: [
      { red: 2, blue: 2 },
      { red: 6 },
      { red: 6, green: 3 },
      { red: 6, blue: 1 },
      { red: 6, blue: 2, green: 3 },
      { red: 1, blue: 4, green: 3 },
    ],
  },
  {
    scene: "sure-to-get-3-key-red",
    from: { green: 3 },
    right: { red: 1, blue: 4, green: 3 },
    wrong: [
      { blue: 4, green: 3 },
      { red: 2, blue: 2, green: 3 },
      { red: 2, blue: 4, green: 3 },
      { red: 6, blue: 1, green: 3 },
    ],
  },
  {
    scene: "sure-to-get-3-box",
    from: {},
    right: { green: 7, pink: 2 },
    wrong: [
      { pink: 8 },
      { green: 7 },
      { green: 7, pink: 1 },
      { green: 1, pink: 3 },
      { green: 7, pink: 3 },
    ],
  },
];

describe("a step that waits on a table", () => {
  test.each(steps)(
    "on $scene expects the largest its goal takes, each wrong one reached",
    ({ scene, from, right, wrong }) => {
      const read = named(scene);
      expect(boxes.meets(read, { out: right } as State)).toBe(true);
      expect(sum(right)).toBe(keyOf(scene));
      // Any ball more ends the handful: it is the ball the wish was short of.
      for (const move of boxes.moves(read, { out: right } as State)) {
        const next = boxes.play(read, { out: right } as State, move, { version: 0, seed: "0" });
        expect(next.ok && boxes.meets(read, next.state), JSON.stringify(move)).toBe(false);
      }
      const reached = vectors.find(({ file }) => file === `${scene}.json`)?.states ?? [];
      for (const out of [from, right, ...wrong]) expect(reached).toContainEqual({ out });
    },
  );
});

describe("the numbers the steps offer", () => {
  test("are the bag's: one more than the smaller handful a trap, than the larger the answer", () => {
    expect([keyOf("sure-to-get-3-key"), keyOf("sure-to-get-3-key-red")]).toEqual([10, 8]);
    expect(keyOf("sure-to-get-3-key-sure")).toBe(11);
    const riddle = named("sure-to-get-3-riddle");
    expect(riddle.options?.map((option) => option.id)).toEqual(["4", "9", "10", "15"]);
    expect([keyOf("sure-to-get-3-riddle"), keyOf("sure-to-get-3-box")]).toEqual([10, 9]);
  });

  test("of the fork leave the wish short but for the last", () => {
    const fork = named("sure-to-get-3-fork");
    const tables = [3, 4, 7].map((draw) => {
      const played = boxes.play(fork, boxes.start(fork), { draw } as Move, {
        version: 0,
        seed: "0",
      });
      return played.ok ? [played.state.out, boxes.meets(fork, played.state)] : played.reason;
    });
    expect(tables).toEqual([
      [{ yellow: 3 }, false],
      [{ yellow: 4 }, false],
      [{ yellow: 6, pink: 1 }, true],
    ]);
  });
});

test("the key's two scenes lay every part alike, so its box stands still from step to step", () => {
  const places = (scene: Scene, width: number) =>
    partsOf(layout(scene, width), scene, { out: { green: 3 } }, "en").map(({ id, box }) => [
      id,
      box,
    ]);
  for (const width of WIDTHS) {
    expect(places(named("sure-to-get-3-key-red"), width)).toEqual(
      places(named("sure-to-get-3-key"), width),
    );
  }
});
