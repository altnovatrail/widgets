// The sample of scene vectors played in WebKit and Firefox: between them its vectors draw each
// thing that any vector the engines play draws, and each draws a thing that no other of the sample
// does, so a new member of the scene or a move with no vector of the sample fails here, and so does
// a sample that grows past what it needs. Beside it, what waits for the kind's handles: the moves
// the panel plays with no handle of the kind's own, and the fork's supposition, which no tap makes.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { sampleOfEngines } from "../sample.fixture.ts";
import {
  isPlayed,
  PLAYED_AT,
  SAMPLE,
  type Sampled,
  tapped,
  things,
  UNHANDLED,
  UNTAPPED,
} from "./sample.ts";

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
      "Pip's words",
    ]);
    expect([...things(vectorOf("ciphers-card-cake-colours"))]).toEqual(
      expect.arrayContaining(["a key in two columns", "a shape", "a word", "Pip's strips"]),
    );
    expect([...things(vectorOf("cipher-look"))]).toEqual(
      expect.arrayContaining(["an arrow", "a note"]),
    );
    expect([...things(vectorOf("ciphers-number-code-frog"))]).toContain("a digit");
    expect([...things(vectorOf("ciphers-rain-smudge-star"))]).toContain("a smudged sign");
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
    ]) {
      expect(played, tap).toContain(tap);
    }
  });

  test("is nothing for a vector the kind does not take, with no start, or not played", () => {
    const cases = vectorOf("cipher-cases");
    expect(things({ scene: cases.scene, sequences: [] }).size).toBe(0);
    expect(things({ scene: {}, start: {}, sequences: [] }).size).toBe(0);
    expect(things(vectorOf("cipher-fork-top")).size).toBe(0);
  });
});

describe("what waits for the kind's handles", () => {
  test("plays each sequence up to the fork's supposition, which no tap makes", () => {
    expect(UNTAPPED).toEqual(["suppose"]);
    const fill = { move: { fill: { at: "read-1", line: "key-1" } } };
    const suppose = { move: { suppose: "top" } };
    expect(tapped([[fill, suppose, fill], [suppose, fill], [fill]])).toEqual([[fill], [fill]]);
    expect(isPlayed(vectorOf("cipher-fork-top"))).toBe(false);
    expect(isPlayed(vectorOf("cipher-cases"))).toBe(true);
    expect(isPlayed({ sequences: [] })).toBe(true);
    expect(isPlayed({ sequences: [[{ move: "no move" }]] })).toBe(true);
  });

  test("names the moves the panel plays with no handle of the kind's own, none of which its handles file has", () => {
    const file = JSON.parse(
      readFileSync(new URL("../../kinds/cipher/cipher.handles.json", import.meta.url), "utf8"),
    ) as { handles: { name: string }[] };
    const names = file.handles.map((handle) => handle.name);
    expect(UNHANDLED).toEqual(["fill", "choose"]);
    for (const move of [...UNHANDLED, ...UNTAPPED]) expect(names, move).not.toContain(move);
  });
});
