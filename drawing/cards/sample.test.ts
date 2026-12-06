// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector of the kind draws, and each draws a thing that no other of the sample does,
// so a new member of the scene or a tap with no vector of the sample fails here, and so does a
// sample that grows past what it needs.
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { isDrawn, PLAYED_AT, SAMPLE, type Sampled, things } from "./sample.ts";

sampleOfEngines<Sampled>(
  new URL("../../kinds/cards/vectors/", import.meta.url),
  SAMPLE,
  PLAYED_AT,
  things,
);

const signs = [
  { id: "colour", label: "colour", values: [{ id: "blue", label: "blue" }] },
  { id: "size", label: "size", values: [{ id: "big", label: "big" }] },
];
const card = (id: string) => ({ id, signs: { colour: "blue", size: "big" } });

describe("what a vector draws", () => {
  test("reads the creatures and their words, the options, the table and how a tap chooses", () => {
    expect([
      ...things({
        scene: {
          signs,
          groups: [{ id: "g", cards: [card("A")] }],
          options: [{ id: "o", label: "?" }],
          choose: { many: true },
          table: { columns: [{ id: "big", label: "big", sign: "size", is: "big" }] },
        },
        start: { state: { chosen: [] } },
        sequences: [],
      }),
    ]).toEqual(["creatures", "words", "options", "table", "choose many"]);
  });

  test("names the taps played to a state: on a card or an option, adding to many, letting go", () => {
    const played = (many: boolean) =>
      things({
        scene: {
          signs,
          groups: [{ id: "g", cards: [card("A"), card("B")] }],
          options: [{ id: "o", label: "?" }],
          choose: many ? { many: true } : {},
        },
        start: { state: { chosen: [] } },
        sequences: [
          [
            { move: { choose: "A" }, state: { chosen: ["A"] } },
            { move: { choose: "o" }, state: { chosen: ["A", "o"] } },
            { move: { choose: "o" }, state: { chosen: ["A"] } },
            { move: { choose: "B" } },
          ],
        ],
      });
    expect([...played(true)].filter((t) => t.startsWith("tap"))).toEqual([
      "tap on a card",
      "tap that adds to many",
      "tap on an option",
      "tap that lets go",
    ]);
    expect(played(false).has("tap that adds to many")).toBe(false);
  });

  test("reads things in holders side by side, and leaves a holder of creatures undrawn", () => {
    const thing = (id: string) => ({
      id,
      picture: "apple",
      signs: { colour: "blue", size: "big" },
    });
    const drawn = things({
      scene: {
        signs,
        groups: [
          { id: "A", holder: "basket", cards: [thing("a1")] },
          { id: "B", holder: "plate", cards: [thing("b1")] },
        ],
      },
      start: { state: { chosen: [] } },
      sequences: [],
    });
    expect([...drawn]).toEqual(["things", "holders", "holders side by side"]);
    expect(isDrawn({ scene: { groups: [{ holder: "basket", cards: [card("A")] }] } })).toBe(false);
    expect(isDrawn({ scene: { groups: [{ holder: "basket", cards: [thing("a")] }] } })).toBe(true);
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    expect(things({ scene: { signs, groups: [] }, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});
