// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/balance/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const pic = (picture: string) => ({ picture, name: picture });
const scene = {
  things: { kite: pic("kite"), bus: pic("bus"), dot: { bead: "red" } },
  balances: [
    { left: [{ thing: "kite" }], right: [{ thing: "bus" }], tilt: "right" },
    { left: [{ thing: "dot", count: 2 }], right: [{ thing: "kite" }], tilt: "level" },
  ],
  options: ["kite", "bus", "dot", "same", "untold"],
  words: { same: "They weigh the same", untold: "It cannot be told" },
  order: { places: 3 },
  suppose: true,
  goal: { which: "heaviest" },
};
const state = (chosen: string | null, order: object, supposed: string | null) => ({
  chosen,
  order,
  supposed,
});

describe("what a vector draws", () => {
  test("reads the balances, the things, the options, the row, the supposition and the goal", () => {
    expect([...things({ scene, start: {}, sequences: [] })]).toEqual([
      "balances side by side",
      "tipped balance",
      "a thing: picture",
      "level balance",
      "copies on a pan",
      "a thing: bead",
      "a thing's option with its name",
      "a thing's option",
      "a word's option, the scene's words",
      "row of the chain",
      "supposition",
      "goal which",
    ]);
  });

  test("names the taps played to a state", () => {
    const played = things({
      scene,
      start: {},
      sequences: [
        [
          { move: { choose: "kite" }, state: state("kite", {}, null) },
          { move: { choose: "bus" }, state: state("bus", {}, null) },
          { move: { choose: "bus" }, state: state(null, {}, null) },
          { move: { order: { at: 1, thing: "bus" } }, state: state(null, { 1: "bus" }, null) },
          { move: { order: { at: 1, thing: "kite" } }, state: state(null, { 1: "kite" }, null) },
          { move: { suppose: { thing: "kite" } }, state: state(null, { 1: "kite" }, "kite") },
          { move: { suppose: { thing: "bus" } }, state: state(null, { 1: "kite" }, "bus") },
          { move: { choose: "plane" } },
        ],
      ],
    });
    expect([...played].filter((t) => !t.startsWith("a ") && !t.startsWith("bal"))).toEqual(
      expect.arrayContaining([
        "choose",
        "choose in place of another",
        "tap that lets go",
        "order",
        "order in place of another",
        "supposition broken",
        "suppose",
      ]),
    );
  });

  test("is nothing for a vector the kind does not take, with no start, or of moves", () => {
    expect(things({ scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    const moves = { ...scene, moves: ["off"] };
    expect(isDrawn({ scene: moves })).toBe(false);
    expect(isDrawn({ scene })).toBe(true);
    expect(isDrawn({ scene: null })).toBe(true);
    expect(things({ scene: moves, start: {}, sequences: [] }).size).toBe(0);
  });

  test("reads one balance under another, a card and a shape", () => {
    const tall = {
      things: { a: { card: 3 }, b: { shape: "star", color: "blue" } },
      balances: [
        { left: [{ thing: "a", count: 5 }], right: [{ thing: "b" }], tilt: "left" },
        { left: [{ thing: "a" }], right: [{ thing: "b" }], tilt: "left" },
      ],
      options: ["a", "b"],
      goal: { which: "heaviest" },
    };
    const read = things({ scene: tall, start: {}, sequences: [] });
    expect(read.has("balances one under another")).toBe(true);
    expect(read.has("a thing: card")).toBe(true);
    expect(read.has("a thing: shape")).toBe(true);
  });
});
