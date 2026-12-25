// What the solver's showings of balance lay, with no DOM: the pans and options they ring, two
// showings of one version as one, their marks within an option and round a pan, the chain laid
// faded on the row's places that do not hold it already, and on rows of shapes and numbers each
// shape's number and the number asked written where the state does not hold them.
import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene, State } from "../../kinds/balance/kind.ts";
import {
  answerShown,
  joined,
  showingMarks,
  shownItems,
  shownRow,
  stepsShown,
  valuesShown,
} from "./answer.ts";
import { layout } from "./layout.ts";
import { drawnItems, rowsHeldOf } from "./rowShowing.ts";
import type { LaidRows } from "./rows.ts";
import { heldOf, inPlace, markBox, partBoxes } from "./showing.ts";

const vector = (name: string): Scene => {
  const given = JSON.parse(
    readFileSync(new URL(`../../kinds/balance/vectors/${name}.json`, import.meta.url), "utf8"),
  ) as { scene: unknown };
  const r = balance.read(given.scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

test("reads what the balances tell and the answer off the scene, or why there is none", () => {
  const key = vector("balance-lesson-key");
  expect(stepsShown(key)).toEqual({
    pans: ["b1-left", "b2-right"],
    options: [],
    row: ["drum", "teddy-bear", "bell"],
  });
  expect(answerShown(key)).toEqual({ pans: [], options: [], row: ["drum", "teddy-bear", "bell"] });
  expect(answerShown(vector("balance-toys-order"))).toEqual({
    pans: [],
    options: ["option-robot"],
    row: [],
  });
  expect(answerShown(vector("balance-gift-or-teddy"))).toMatchObject({
    options: ["option-untold"],
  });
  expect(answerShown(vector("balance-order-cases"))).toBe("no-goal");
  expect(answerShown(vector("balance-carrots-rabbit"))).toBe("no-option");
  expect(stepsShown(vector("balance-carrots-rabbit"))).toBe("no-steps");
});

test("joins two showings of one version, each part once and the later row", () => {
  const steps = { pans: ["b1-left"], options: [], row: ["drum", "bell"] };
  const answer = { pans: [], options: ["option-bell"], row: [] };
  expect(joined(steps, answer)).toEqual({
    pans: ["b1-left"],
    options: ["option-bell"],
    row: ["drum", "bell"],
  });
  expect(joined(steps, { ...steps, row: ["bell", "drum"] })).toEqual({
    pans: ["b1-left"],
    options: [],
    row: ["bell", "drum"],
  });
});

test("rings a lower pan just round it and an option that answers within its pill", () => {
  const key = vector("balance-lesson-key");
  const l = layout(key, 306, "en");
  const boxes = partBoxes(key, l, "en");
  const marks = showingMarks({ pans: ["b2-right"], options: ["option-bell"], row: [] });
  expect(marks).toEqual([
    { id: "b2-right", kind: "lower" },
    { id: "option-bell", kind: "answer" },
  ]);
  const pan = boxes.get("b2-right") as { x: number; y: number; width: number; height: number };
  expect(markBox("b2-right", pan, "lower")).toMatchObject({ x: pan.x - 1, width: pan.width + 2 });
  const option = boxes.get("option-bell") as { x: number; height: number };
  const within = markBox("option-bell", option as never, "answer");
  expect(within).toMatchObject({ x: option.x + 4, height: option.height - 8 });
  expect(within.r).toBe(option.height / 2 - 4);
  // A balance that breaks a supposition is ringed past the lower pan's ring, whose pan reaches its
  // box's edge.
  const balanceBox = boxes.get("b2") as { x: number };
  expect(markBox("b2", balanceBox as never, "break").x).toBeLessThan(
    markBox("b2-right", pan, "lower").x - 2.5,
  );
});

test("lays the chain faded on each place that does not hold its thing already", () => {
  const key = vector("balance-lesson-key");
  const l = layout(key, 640, "en");
  const state: State = { chosen: null, order: { "1": "drum", "2": "bell" } };
  const told = shownRow(key, heldOf(key, state), stepsShown(key) as never, l);
  expect(told.map((t) => [t.id, t.shown])).toEqual([
    ["order-2", key.things.get("teddy-bear")],
    ["order-3", key.things.get("bell")],
  ]);
  const place = l.row?.places[1]?.box;
  expect(told[0]?.place).toEqual(place);
  expect(told[0]?.box).toEqual(inPlace(place as never));
  expect(shownRow(key, heldOf(key, state), { pans: [], options: [], row: [] }, l)).toEqual([]);
});

test("reads each shape's number and the number asked off rows of shapes and numbers, in the order the rows tell them", () => {
  const key = vector("shape-sums-lesson-key");
  const values = valuesShown(key);
  expect(values).toEqual({ pans: [], options: [], row: [], values: { circle: 4, star: 7 } });
  expect(Object.keys((values as { values: object }).values)).toEqual(["circle", "star"]);
  // The key asks the shapes' numbers written, which no tap on the box meets: 7 is not ringed.
  expect(answerShown(key)).toEqual({ pans: [], options: [], row: [], asked: 7 });
  expect(answerShown(vector("shape-sums-lesson-own"))).toMatchObject({
    options: ["number-9"],
    asked: 9,
  });
  expect(stepsShown(key)).toBe("no-steps");
  expect(valuesShown(vector("balance-lesson-key"))).toBe("no-values");
  // A scene of moves on rows, with no box: the number asked is its key, and no number is ringed.
  expect(answerShown(vector("shape-sums-triangle-then-star"))).toEqual({
    pans: [],
    options: [],
    row: [],
    asked: 9,
  });
  expect(valuesShown(vector("shape-sums-triangle-then-star"))).toMatchObject({
    values: { triangle: 4, star: 9 },
  });
});

test('writes at the "?" of every scene of moves on rows the number its key proves', {
  timeout: 60_000,
}, () => {
  const folder = new URL("../../kinds/balance/vectors/", import.meta.url);
  let read = 0;
  for (const file of readdirSync(folder).filter((f) => f.startsWith("shape-sums-"))) {
    const given = JSON.parse(readFileSync(new URL(file, folder), "utf8")) as {
      scene: unknown;
      proof?: { key?: unknown };
    };
    const r = balance.read(given.scene);
    const proved = given.proof?.key;
    if (!r.ok || r.scene.moves.length === 0 || !Array.isArray(proved)) continue;
    expect((answerShown(r.scene) as { asked?: number }).asked, file).toBe(proved[0]);
    read += 1;
  }
  expect(read).toBeGreaterThan(15);
});

test("refuses rows that tell no shape one row at a time", () => {
  const read = balance.read({
    things: {
      circle: { shape: "circle", color: "blue" },
      square: { shape: "square", color: "red" },
    },
    balances: [
      {
        left: [
          { thing: "circle", count: 2 },
          { thing: "square", count: 5 },
        ],
        right: [{ number: 38 }],
        tilt: "level",
      },
      {
        left: [{ thing: "circle", count: 3 }, { thing: "square" }],
        right: [{ number: 18 }],
        tilt: "level",
      },
    ],
    moves: ["off", "swap", "share"],
    goal: { weight: [{ thing: "circle" }] },
  });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  expect(valuesShown(read.scene)).toBe("no-values");
  expect(answerShown(read.scene)).toBe("no-value");
});

test("joins the shapes' numbers of one showing with the number asked of another", () => {
  const values = { pans: [], options: [], row: [], values: { circle: 4 } };
  const answer = { pans: [], options: ["number-7"], row: [], asked: 7 };
  expect(joined(values, answer)).toEqual({
    pans: [],
    options: ["number-7"],
    row: [],
    values: { circle: 4 },
    asked: 7,
  });
  expect(joined(answer, { pans: [], options: [], row: [] })).toEqual(answer);
});

test('writes a shape\'s number in every copy that does not hold it, struck as the state leaves it, and the number asked at the "?"', () => {
  const fork = vector("shape-sums-lesson-fork");
  const laid = layout(fork, 640, "en").rows as LaidRows;
  const state = {
    chosen: null,
    values: { square: 7 },
    taken: { "1": { square: 1 } },
    supposed: null,
  };
  const shown = { pans: [], options: [], row: [], values: { square: 7 }, asked: 7 };
  // Each square holds its 7 already: only the "?" is written.
  expect(
    shownItems(fork, laid, rowsHeldOf(fork, state), shown).map((i) => [i.id, i.shown]),
  ).toEqual([["row-2-right-1", { number: 7 }]]);
  const wrong = rowsHeldOf(fork, { ...state, values: { square: 3 } });
  const written = shownItems(fork, laid, wrong, shown);
  expect(written.map((i) => [i.id, i.look])).toEqual([
    ["row-1-left-1", ""],
    ["row-1-left-2", "struck"],
    ["row-1-right-1", "struck"],
    ["row-2-left-1", ""],
    ["row-2-right-1", ""],
  ]);
  expect(written[0]?.shown).toEqual({ look: fork.things.get("square"), written: 7 });
  expect(shownItems(fork, laid, wrong, { pans: [], options: [], row: [] })).toEqual([]);
});

test("reads a thing named as a member every object has as any other", () => {
  const circle = { thing: "circle" };
  const odd = { thing: "constructor" };
  const given = {
    things: {
      circle: { shape: "circle", color: "blue" },
      constructor: { shape: "star", color: "yellow" },
    },
    balances: [
      { left: [circle, odd], right: [{ number: 11 }], tilt: "level" },
      { left: [{ ...circle, count: 2 }], right: [{ number: 8 }], tilt: "level" },
    ],
    box: [3, 4, 7, 8, 11, 15],
    goal: { values: [odd] },
  };
  const r = balance.read(given);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  const laid = layout(r.scene, 640, "en").rows as LaidRows;
  const held = rowsHeldOf(r.scene, { chosen: null, values: { circle: 4 }, taken: {} });
  const shown = { pans: [], options: [], row: [], values: { circle: 4 } };
  expect(shownItems(r.scene, laid, held, shown)).toEqual([]);
  const written = drawnItems(r.scene, laid, held).filter(
    (item) => "look" in item.shown && item.shown.written !== null,
  );
  expect(written.map((item) => item.id)).toEqual(["row-1-left-1", "row-2-left-1", "row-2-left-2"]);
});
