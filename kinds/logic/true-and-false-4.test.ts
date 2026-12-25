// Tellers of two sentences each, one true and one false, as grade 4's lesson of true and false gives
// them, and sentences of two parts: the scene and its refusals, the teller who says nothing, the
// parts, the cases with the pair each breaks, and the solver's work on the most the kind takes.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { casesTried, problemOf, worldsOf } from "./cases.ts";
import { logic } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { parts } from "./parts.ts";
import { sentencesOf, type Truth } from "./truth.ts";

type Node = Record<string, Json>;
const given = (name: string): Node =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: Node;
    }
  ).scene;
const readOf = (scene: unknown): Scene => {
  const r = logic.read(scene);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (scene: unknown): string[] => {
  const r = logic.read(scene);
  return r.ok ? [] : r.errors.map((e) => e.path);
};
const truthOf = (scene: unknown): Truth => readOf(scene).truth as Truth;
/** Each case with its sentences as ticks and crosses in the row's order, and what it breaks. */
const cases = (truth: Truth) =>
  Object.fromEntries(
    casesTried(truth).map(({ case: tried, truths, breaks }) => [
      tried.id,
      [truths.map((is) => (is === null ? "?" : is ? "✓" : "✗")).join(""), breaks],
    ]),
  );

const key = given("true-and-false-4-key");
const told = key.truth as Node;
const tellers = told.tellers as Node[];
/** The key with a member of its tellers' part changed, or with one of its tellers. */
const withTruth = (change: Record<string, unknown>): Json =>
  JSON.parse(JSON.stringify({ ...key, truth: { ...told, ...change } })) as Json;
const withTeller = (i: number, change: Record<string, unknown>): Json =>
  withTruth({ tellers: tellers.map((t, j) => (j === i ? { ...t, ...change } : t)) });
const here = { text: "I have the bell.", says: { prize: "here" } };

describe("a scene of tellers of two sentences", () => {
  test("keeps each sentence by its teller and its place, and none of the one who says nothing", () => {
    const truth = truthOf(key);
    expect(truth.tellers.map((t) => t.sentences.length)).toEqual([2, 2, 2, 0]);
    expect(sentencesOf(truth).map((s) => [s.key, s.own])).toEqual([
      ["ann:1", 0],
      ["ann:2", 0],
      ["ben:1", 1],
      ["ben:2", 1],
      ["cem:1", 2],
      ["cem:2", 2],
    ]);
  });

  test("has a part for each pair, for each sentence and its square, and none of the silent", () => {
    const ids = parts(readOf(key), ["box"]).map((p) => p.id);
    const speakers = ["ann", "ben", "cem"];
    const places = speakers.flatMap((id) => [`${id}:1`, `${id}:2`]);
    expect(new Set(ids)).toEqual(
      new Set([
        "rule",
        ...[...speakers, "dot"].map((id) => `teller:${id}`),
        ...[...speakers, ...places].map((id) => `says:${id}`),
        ...places.map((id) => `mark:${id}`),
      ]),
    );
    expect(new Set(ids).size).toBe(ids.length);
    const table = parts(readOf(given("true-and-false-4-table")), ["box"]).map((p) => p.id);
    expect(table.filter((id) => id.startsWith("col:"))).toEqual(places.map((id) => `col:${id}`));
    expect(table.filter((id) => id.startsWith("cell:"))).toHaveLength(4 * 6);
  });

  test.each<[string, Json, string]>([
    [
      "one sentence of a teller",
      withTeller(0, { sentences: [here] }),
      "/truth/tellers/0/sentences",
    ],
    ["three", withTeller(0, { sentences: [here, here, here] }), "/truth/tellers/0/sentences"],
    [
      "a sentence of who is a liar",
      withTeller(0, { sentences: [here, { text: "Ben lies.", says: { is: "liar", of: "ben" } }] }),
      "/truth/tellers/0/sentences/1/says",
    ],
    [
      "a sentence of two parts",
      withTeller(0, {
        sentences: [
          here,
          { text: "It is.", says: { or: [{ prize: "left" }, { prize: "right" }] } },
        ],
      }),
      "/truth/tellers/0/sentences/1/says",
    ],
    [
      "a sentence of a teller the scene lacks",
      withTeller(0, { sentences: [here, { text: "Eve.", says: { prize: "in", at: "eve" } }] }),
      "/truth/tellers/0/sentences/1/says/at",
    ],
    [
      "a sentence too long for half a row",
      withTeller(0, { sentences: [here, { text: "a".repeat(41), says: { prize: "here" } }] }),
      "/truth/tellers/0/sentences/1/text",
    ],
    [
      "a sentence beside the two",
      withTeller(3, { text: "I have it.", says: { prize: "here" } }),
      "/truth/tellers/3/text",
    ],
    [
      "nobody who speaks",
      withTruth({ tellers: tellers.map(({ sentences: _, ...t }) => t) }),
      "/truth/tellers",
    ],
    ["no prize", withTruth({ prize: undefined }), "/truth/prize"],
    ["a goal of liars", { ...key, goal: { which: "liars" } }, "/goal"],
    [
      "two sentences under another rule",
      withTruth({ rule: { is: "one-true", text: "Exactly one sentence is true." } }),
      "/truth/tellers/0/sentences",
    ],
  ])("is refused with %s", (_, scene, path) => {
    const at = errorsOf(scene);
    expect(at.some((p) => p === path || p.startsWith(`${path}/`))).toBe(true);
  });
});

describe("the cases of the lesson", () => {
  test("of the key break at the first teller whose two come out alike, Ann's alone fits", () => {
    const truth = truthOf(key);
    expect(cases(truth)).toEqual({
      "in-ann": ["✓✗✓✗✗✓", null],
      "in-ben": ["✗✓✗✗✓✗", { pair: "ben" }],
      "in-cem": ["✗✗✓✓✓✓", { pair: "ann" }],
      "in-dot": ["✗✗✓✗✓✓", { pair: "ann" }],
    });
    expect(cases(truthOf(given("true-and-false-4-table")))).toEqual(cases(truth));
  });

  test("of the fork break at each child who is asked about but the one with the key", () => {
    expect(cases(truthOf(given("true-and-false-4-fork")))).toEqual({
      "in-mia": ["✗✓✗✓✗✓", null],
      "in-tom": ["✓✗✓✓✗✗", { pair: "tom" }],
      "in-zoe": ["✓✓✗✗✓✗", { pair: "mia" }],
    });
  });

  test("of the riddle strike Cem out, who does not say a word, and leave the other two", () => {
    const scene = given("true-and-false-4-riddle");
    expect(cases(truthOf(scene))).toEqual({
      "in-ann": ["✓✗", null],
      "in-ben": ["✗✓", null],
      "in-cem": ["✗✗", { pair: "ann" }],
    });
    // No child is a liar where every one says something true, so a world names none.
    expect(proofJson(prove(logic, scene, "0"))).toMatchObject({
      key: "untold",
      witness: { worlds: [{ prize: "ann" }, { prize: "ben" }] },
    });
  });

  test.each([
    ["true-and-false-4-riddle", "untold"],
    ["true-and-false-4-key", "ann"],
    ["true-and-false-4-table", "ann"],
    ["true-and-false-4-fork", "mia"],
    ["logic-tellers-pairs-four", "ada"],
    ["logic-tellers-pairs-boxes", "a"],
    ["logic-tellers-and-or", "ola"],
    ["logic-tellers-or-boxes", "b"],
  ])("%s is met by %s alone", (name, answer) => {
    const scene = readOf(given(name));
    const met = scene.box.filter((item) => {
      const move: Move = { choose: item };
      const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
      return played.ok && logic.meets(scene, played.state);
    });
    expect(met).toEqual([answer]);
  });
});

describe("a sentence of two parts", () => {
  const scene = given("logic-tellers-and-or");
  const truth = scene.truth as Node;
  const saying = (says: Json) => ({
    ...scene,
    truth: {
      ...truth,
      tellers: (truth.tellers as Node[]).map((t, i) => (i === 0 ? { ...t, says } : t)),
    },
  });

  test("stands by both with an and, by one with an or", () => {
    expect(cases(truthOf(scene))).toEqual({
      "true-ned": ["✓✗✗", { teller: "ola" }],
      "false-ned": ["✗✓✗", null],
    });
    // The bell in either of two boxes makes the first sign true.
    expect(cases(truthOf(given("logic-tellers-or-boxes")))).toEqual({
      "in-a": ["✗✓✓", { rule: true }],
      "in-b": ["✓✗✗", null],
      "in-c": ["✓✓✗", { rule: true }],
    });
  });

  test.each<[string, Json, string]>([
    ["one part", { and: [{ is: "liar", of: "ola" }] }, "/truth/tellers/0/says/and"],
    [
      "both joints",
      { and: [{ knights: 1 }, { liars: 2 }], or: [{ knights: 1 }, { liars: 2 }] },
      "/truth/tellers/0/says",
    ],
    [
      "a part of two parts",
      { and: [{ knights: 1 }, { or: [{ knights: 1 }, { liars: 2 }] }] },
      "/truth/tellers/0/says/and/1",
    ],
    [
      "a part of a teller the scene lacks",
      { or: [{ knights: 1 }, { is: "liar", of: "zed" }] },
      "/truth/tellers/0/says/or/1/of",
    ],
    [
      "a part of a prize none hides",
      { or: [{ prize: "here" }, { knights: 1 }] },
      "/truth/tellers/0/says/or/0",
    ],
  ])("is refused with %s", (_, says, path) => {
    expect(errorsOf(saying(says)).some((p) => p.startsWith(path))).toBe(true);
  });
});

describe("the solver's work", () => {
  test("on four tellers of two sentences each is far under the core's limit", () => {
    const truth = truthOf(given("logic-tellers-pairs-four"));
    const problem = problemOf(truth);
    // The place of the prize and eight sentences: 1024 worlds, of which the sentences keep four.
    expect(problem.domains.map((d) => d.length)).toEqual([4, ...Array(8).fill(2)]);
    const solved = solve(problem, constraintsLimit, true);
    expect(solved.work).toBeLessThan(constraintsLimit / 1000);
    expect(worldsOf(truth)).toHaveLength(1);
  });
});
