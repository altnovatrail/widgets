// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Every move the panel plays has its handle.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import { PLAYED_AT, SAMPLE, type Sampled, things, UNHANDLED } from "./sample.ts";

const folder = new URL("../../kinds/cipher/vectors/", import.meta.url);
const vectorOf = (file: string): Sampled =>
  JSON.parse(readFileSync(new URL(`${file}.json`, folder), "utf8")) as Sampled;

sampleOfEngines<Sampled>(folder, SAMPLE, PLAYED_AT, things);

describe("what a vector draws", () => {
  test("reads the key's columns, the signs, the note and the word with their slots, and the box", () => {
    expect([...things({ ...vectorOf("cipher-cases"), sequences: [] })]).toEqual([
      "a key in one column",
      "a dot",
      "a dash",
      "a note with slots",
      "a word with slots",
      "the words to choose",
    ]);
    expect([...things(vectorOf("ciphers-card-cake-colours"))]).toEqual(
      expect.arrayContaining(["a key in two columns", "a shape", "a word", "the strips to choose"]),
    );
    expect([...things(vectorOf("cipher-look"))]).toEqual(
      expect.arrayContaining(["an arrow", "a note"]),
    );
    expect([...things(vectorOf("ciphers-number-code-frog"))]).toContain("a digit");
    expect([...things(vectorOf("cipher-key-write"))]).toContain(
      "the row of options that takes no tap",
    );
    expect([...things(vectorOf("cipher-key-encode"))]).not.toContain(
      "the row of options that takes no tap",
    );
    expect([...things(vectorOf("cipher-fork-top"))]).toEqual(
      expect.arrayContaining(["a smudged sign", "a supposition"]),
    );
  });

  test("names the taps played to a state, from the vector's start", () => {
    const played = [
      ...things({
        ...vectorOf("cipher-cases"),
        sequences: [
          [
            { move: { fill: { at: "read-1", line: "key-1" } }, state: { read: { "1": "key-1" } } },
            { move: { fill: { at: "read-1", line: "key-2" } }, state: { read: { "1": "key-2" } } },
            { move: { fill: { at: "read-1", line: "key-2" } }, state: { read: { "1": "key-2" } } },
            {
              move: { fill: { at: "write-1", line: "key-3" } },
              state: { written: { "1": "key-3" } },
            },
            { move: { choose: "ant" }, state: { chosen: "ant" } },
            { move: { choose: "tan" }, state: { chosen: "tan" } },
            { move: { choose: "tan" }, state: { chosen: null } },
            { move: { choose: "ant" } },
            { move: { suppose: "ant" }, state: { chosen: null, supposed: "ant" } },
          ],
        ],
      }),
    ];
    for (const tap of [
      "a fill under a code",
      "a fill in place of another",
      "the same fill again",
      "a fill under a letter",
      "choose",
      "choose in place of another",
      "a choice let go",
      "a supposition",
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take, or with no start", () => {
    const cases = vectorOf("cipher-cases");
    expect(things({ scene: cases.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
  });
});

describe("the handles", () => {
  test("name no move the panel plays with no handle: its handles file has each", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/cipher/cipher.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual([]);
    for (const move of ["fill", "choose", "suppose"]) expect(names, move).toContain(move);
  });
});
