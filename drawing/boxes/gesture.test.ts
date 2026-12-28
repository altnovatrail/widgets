// What a touch means on the panel of boxes: the targets in the keys' order with their moves, the
// scenes the learner's undo and reset lie over, every move of every vector made by taps on the part
// a lesson's next tap marks, each a target 24 by 24 whose move the rules take and which plays to
// the vector's state, and the words after a tap.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { bag as boxes } from "../../kinds/boxes/index.ts";
import type { Move, State } from "../../kinds/boxes/kind.ts";
import { filledBox, movedParts, type Target, tapSaid, taps, targets, undoes } from "./gesture.ts";
import { layout } from "./layout.ts";
import { partsOf } from "./shown.ts";
import { named, PANEL, vectors, WIDTHS } from "./vectors.fixture.ts";

const key = named("boxes-unlucky-key");
const bag = named("boxes-sure-key");
const cases = named("cases");
const at = { version: 1, seed: "0" };

describe("the targets", () => {
  test("are the rows with their colours, the button and the options, in the keys' order", () => {
    const l = layout(cases, PANEL);
    expect(
      targets(l, cases, { out: { white: 1 }, chosen: null }).map((t) => [t.id, t.move]),
    ).toEqual([
      ["in-red", { out: "red" }],
      ["in-green", { out: "green" }],
      ["draw", { draw: 1 }],
      ...["2", "3", "4", "5", "6", "7"].map((id) => [`option-${id}`, { choose: id }]),
    ]);
  });

  test("are the bag and the button, a draw each, where the scene plays draw and not out", () => {
    const l = layout(bag, PANEL);
    expect(targets(l, bag, { out: {} }).map((t) => [t.id, t.move])).toEqual([
      ["bag", { draw: 1 }],
      ["draw", { draw: 1 }],
    ]);
    expect(targets(l, bag, { out: { red: 4, blue: 3, yellow: 2 } })).toEqual([]);
  });

  test("mark the part a move's taps land on: the row, the button, the option", () => {
    expect(movedParts({ move: { out: "blue" } })).toEqual(["in-blue"]);
    expect(movedParts({ move: { draw: 3 } })).toEqual(["draw"]);
    expect(movedParts({ move: { choose: "7" } })).toEqual(["option-7"]);
  });

  test("count a tap a move, but a draw of n balls, n taps of the button", () => {
    expect(taps({ out: "red" })).toBe(1);
    expect(taps({ choose: "7" })).toBe(1);
    expect(taps({ draw: 4 })).toBe(4);
  });
});

type Step = { readonly move: Move; readonly state?: State };
const folder = new URL("../../kinds/boxes/vectors/", import.meta.url);
const raw = readdirSync(folder)
  .filter((file) => file.endsWith(".json"))
  .sort((a, b) => Number(a > b) - Number(a < b))
  .map((file) => ({
    file,
    vector: JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
      scene: unknown;
      start?: { state: State };
      sequences: readonly (readonly Step[])[];
    },
  }))
  .filter(({ vector }) => vector.start !== undefined);

describe("the learner's undo and reset", () => {
  test("lie over a scene a tap plays a move on, and over no bag to look at or to solve with the pen", {
    timeout: 60_000,
  }, () => {
    // The riddle takes balls and chooses, the key and Шкатулка take balls, the fork draws.
    for (const file of [
      "boxes-sure-riddle",
      "boxes-sure-lucky",
      "boxes-lesson-sure-to-get-fork",
      "boxes-lesson-sure-to-get-box",
      "sure-to-get-jar-orange-pumpkin",
    ]) {
      expect(undoes(named(file)), file).toBe(true);
    }
    expect(undoes({ out: false, draw: null, choose: true })).toBe(true);
    expect(vectors.filter(({ scene }) => !undoes(scene)).map(({ file }) => file)).toEqual([
      "boxes-look.json",
      "sure-to-get-5-three-friends.json",
    ]);
  });
});

describe("every vector's moves", () => {
  test("are taps on the part a lesson's next tap marks, 24 by 24, playing to the vector's state", {
    timeout: 60_000,
  }, () => {
    let played = 0;
    for (const { file, vector } of raw) {
      const read = boxes.read(vector.scene);
      if (!read.ok) continue;
      const scene = read.scene;
      for (const width of WIDTHS) {
        const l = layout(scene, width);
        for (const sequence of vector.sequences) {
          let state = vector.start?.state as State;
          for (const step of sequence) {
            if (step.state === undefined) continue;
            for (let tap = 0; tap < taps(step.move); tap++) {
              const [id] = movedParts(step);
              const target = targets(l, scene, state).find((t) => t.id === id);
              expect(target, `${file} at ${width}: ${JSON.stringify(step.move)}`).toBeDefined();
              const t = target as Target;
              expect(t.box.width, `${file}: ${id}`).toBeGreaterThanOrEqual(24);
              expect(t.box.height, `${file}: ${id}`).toBeGreaterThanOrEqual(24);
              const next = boxes.play(scene, state, t.move, at);
              expect(next.ok, `${file}: ${id}`).toBe(true);
              if (next.ok) state = next.state;
              played++;
            }
            expect(state, `${file} at ${width}`).toEqual(step.state);
          }
        }
      }
    }
    expect(played).toBeGreaterThan(100);
  });
});

describe("what the panel says after a tap", () => {
  const said = (
    scene: typeof key,
    target: Target,
    before: State,
    after: State,
    lang: "en" | "ru",
  ) => tapSaid(target, scene, before, after, partsOf(layout(scene, PANEL), scene, after, lang));
  const row = { id: "in-red", box: { x: 0, y: 0, width: 24, height: 24 } };

  test("is the box a ball went to as it stands, in either language", () => {
    const out = { ...row, move: { out: "red" } } as const;
    expect(said(key, out, { out: { red: 1 } }, { out: { red: 2 } }, "en")).toBe("red box, 2 balls");
    expect(said(key, out, { out: {} }, { out: { red: 1 } }, "ru")).toBe(
      "красная коробка, шаров: 1",
    );
  });

  test("tells which colour a draw gave, by the box it filled", () => {
    const draw = { id: "draw", box: row.box, move: { draw: 1 } } as const;
    expect(said(bag, draw, { out: { red: 4 } }, { out: { red: 4, yellow: 1 } }, "en")).toBe(
      "yellow box, 1 ball",
    );
    expect(filledBox(bag, { out: { red: 4 } }, { out: { red: 4 } })).toBeUndefined();
    expect(said(bag, draw, { out: { red: 4 } }, { out: { red: 4 } }, "en")).toBe("");
  });

  test("is the option chosen, or let go", () => {
    const choose = { id: "option-4", box: row.box, move: { choose: "4" } } as const;
    expect(said(cases, choose, { out: {}, chosen: null }, { out: {}, chosen: "4" }, "en")).toBe(
      "4, chosen",
    );
    expect(said(cases, choose, { out: {}, chosen: "4" }, { out: {}, chosen: null }, "en")).toBe(
      "4",
    );
  });
});
