// What the solver's showings of balance lay, with no DOM: the pans and options they ring, two
// showings of one version as one, their marks within an option and round a pan, and the chain laid
// faded on the row's places that do not hold it already.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { balance } from "../../kinds/balance/index.ts";
import type { Scene, State } from "../../kinds/balance/kind.ts";
import { answerShown, joined, showingMarks, shownRow, stepsShown } from "./answer.ts";
import { layout } from "./layout.ts";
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
