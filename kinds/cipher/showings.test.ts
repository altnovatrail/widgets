import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit } from "../../cores/constraints.ts";
import { stateGraph } from "../../cores/search.ts";
import { cipher, limit, workLimit } from "./index.ts";
import type { Scene } from "./kind.ts";
import { answer, lookups } from "./showings.ts";

const sceneOf = (input: unknown): Scene => {
  const r = cipher.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const vector = (name: string): unknown =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
  ).scene;

const read = (name: string): Scene => sceneOf(vector(name));

// Each code or letter with its one line, by their numbers.
const one = (row: "note" | "word", ...lines: number[]) =>
  lines.map((line, i) => ({ at: `${row}-${i + 1}`, lines: [`key-${line}`] }));
const laid = (row: "note" | "word", ...lines: number[]) =>
  lines.map((line, i) => ({ at: `${row}-${i + 1}`, line: `key-${line}` }));

describe("show_lookup", () => {
  test("reads each code of the note with its line, in order", () => {
    expect(lookups(read("cipher-riddle"))).toEqual(one("note", 1, 2, 3));
    expect(lookups(read("cipher-key-read"))).toEqual(one("note", 1, 2, 3, 4));
  });

  test("reads each letter of the word after the note's codes", () => {
    expect(lookups(read("cipher-key-write"))).toEqual([
      ...one("note", 1, 2, 3, 4),
      ...one("word", 3, 4, 2, 6),
    ]);
    expect(lookups(read("ciphers-bell-shapes"))).toEqual(one("word", 1, 2, 3, 3));
  });

  test("fixes a smudged code by the goal's word, or leaves it every line it may be", () => {
    const fork = vector("cipher-fork-pot") as Record<string, unknown>;
    expect(lookups(sceneOf(fork))).toEqual(one("note", 3, 2, 1));
    const { goal: _, ...open } = fork;
    expect(lookups(sceneOf(open))?.[1]).toEqual({
      at: "note-2",
      lines: ["key-1", "key-2", "key-3", "key-4", "key-5"],
    });
  });

  test("reads the code to mend as the line one sign from it", () => {
    expect(lookups(read("ciphers-mend-lamp"))).toEqual(one("note", 1, 2, 3, 4));
  });

  test("ends at a code no line has, lays none past the limit, none with no note or word", () => {
    const stray = sceneOf({
      signs: { up: { arrow: "up" }, down: { arrow: "down" }, left: { arrow: "left" } },
      key: [
        { value: "U", code: ["up"] },
        { value: "D", code: ["down"] },
      ],
      note: [["up"], ["left"], ["down"]],
    });
    expect(lookups(stray)).toEqual([...one("note", 1), { at: "note-2", lines: [] }]);
    expect(lookups(read("cipher-key-write"), 0)).toEqual([]);
    const { note: _, ...bare } = vector("cipher-look") as Record<string, unknown>;
    expect(lookups(sceneOf(bare))).toBeNull();
  });
});

describe("show_answer", () => {
  test("lays each letter under its code and frames the word the note says", () => {
    expect(answer(read("cipher-riddle"))).toEqual({
      laid: laid("note", 1, 2, 3),
      framed: "box-sun",
      count: null,
    });
    expect(answer(read("cipher-fork-pot"))).toMatchObject({ framed: "box-pot" });
    expect(answer(read("ciphers-mend-lamp"))).toMatchObject({ framed: "box-lamp" });
  });

  test("lays each code under its letter and frames the strip that writes the word", () => {
    expect(answer(read("cipher-key-encode"))).toEqual({
      laid: [...laid("note", 1, 2, 3, 4), ...laid("word", 5, 2, 3, 4)],
      framed: "box-a",
      count: null,
    });
    expect(answer(read("cipher-key-write"))?.framed).toBeNull();
  });

  test("gives the count of the goal length", () => {
    expect(answer(read("ciphers-bell-shapes"))).toEqual({
      laid: laid("word", 1, 2, 3, 3),
      framed: null,
      count: 9,
    });
  });

  test("lays no code of more lines than one, none past the limit, none with no note", () => {
    const { goal: _, ...open } = vector("cipher-fork-pot") as Record<string, unknown>;
    expect(answer(sceneOf(open))?.laid).toEqual([laid("note", 3)[0], laid("note", 3, 2, 1)[2]]);
    expect(answer(read("cipher-riddle"), 0)).toEqual({
      laid: [],
      framed: "box-sun",
      count: null,
    });
    const { note: __, ...bare } = vector("cipher-look") as Record<string, unknown>;
    expect(answer(sceneOf(bare))).toBeNull();
  });
});

describe("the limits of the brief", () => {
  // A key of six lines, each a code of three signs; four codes of three signs, both rows of slots
  // and a box of six: the largest note, word and box a scene holds, for each goal on a note.
  const words = (...texts: string[]) => texts.map((text) => ({ id: text.toLowerCase(), text }));
  const base = {
    signs: { a: { mark: "dot" }, b: { mark: "dash" }, c: { digit: 1 } },
    key: ["aaa", "aab", "abb", "bbb", "ccc", "acb"].map((code, i) => ({
      value: "ABCDEF"[i],
      code: [...code],
    })),
    note: [
      ["a", "a", "a"],
      ["a", "a", "b"],
      ["a", "b", "b"],
      ["b", "b", "b"],
    ],
    read: true,
    word: "FACE",
    write: true,
  };
  const codes = (...texts: string[]) => texts.map((text) => [...text]);
  const largest = {
    decode: {
      ...base,
      box: words("ABCD", "DCBA", "FACE", "CAFE", "BEAD", "DEAF"),
      goal: { decode: true },
    },
    "could-be": {
      ...base,
      note: codes("aa?", "?bb", "c?c", "a?b"),
      box: words("ABCD", "DCBA", "FACE", "CAFE", "BEAD", "ADEF"),
      goal: { "could-be": true },
    },
    mend: {
      ...base,
      note: codes("aaa", "aab", "abb", "cbc"),
      box: words("ABCD", "DCBA", "FACE", "CAFE", "BEAD", "ABCE"),
      goal: { mend: true },
    },
    encode: {
      ...base,
      box: [
        "acbaaaabbccc",
        "abbaaaacbccc",
        "aabcccaaabbb",
        "aaaaababbbbb",
        "bbbabbaababb",
        "acbaaaabbcca",
      ].map((strip, i) => ({
        id: "abcdef"[i] as string,
        strip: codes(...(strip.match(/.../g) ?? [])),
      })),
      goal: { encode: true },
    },
  };

  test("hold each goal's largest graph within the kind's limits", () => {
    const states = { decode: 1798, "could-be": 230, mend: 902, encode: 1792 };
    for (const [goal, scene] of Object.entries(largest)) {
      const graph = stateGraph(cipher, scene, "0");
      if (!graph.ok) throw new Error(graph.undecided);
      expect(graph.graph.nodes.length).toBe(states[goal as keyof typeof states]);
      expect(graph.graph.nodes.length).toBeLessThan(limit / 2);
      expect(graph.graph.work).toBeLessThan(workLimit / 2);
    }
  });

  test("lay each showing of the largest within a small part of the core's limit of work", () => {
    const small = constraintsLimit / 10_000;
    const fixed = (scene: unknown) => lookups(sceneOf(scene), small)?.map((l) => l.lines.length);
    expect(fixed(largest.decode)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(fixed(largest["could-be"])).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(fixed(largest.mend)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(answer(sceneOf(largest.encode), small)).toMatchObject({ framed: "box-a" });
    expect(answer(sceneOf(largest.mend), small)?.laid).toHaveLength(8);
  });
});
