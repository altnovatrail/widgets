// Tellers of two sentences each, one true and one false, and sentences of two parts: the scene and its
// refusals, the teller who says nothing, the parts, the cases with the pair each breaks, and the
// solver's work on the most the kind takes; and grade 4's lesson of true and false on them, the marks
// of each step held to the cases, its fork's cases supposed, and the four tasks of Сам.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { casesTried, problemOf, worldsOf } from "./cases.ts";
import { logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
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

/** Four of whom one says nothing, a square for each sentence and no table. */
const key = given("logic-tellers-pairs-marks");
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
    // The silent have a row of the table, since the prize may be there, and no column.
    const table = parts(readOf(given("true-and-false-4-cases")), ["box"]).map((p) => p.id);
    expect(table.filter((id) => id.startsWith("col:"))).toEqual(["col:nora:1", "col:nora:2"]);
    expect(table.filter((id) => id.startsWith("cell:"))).toHaveLength(3 * 2);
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

describe("the cases of tellers of two sentences", () => {
  test("break at the first teller whose two come out alike, one alone fits", () => {
    expect(cases(truthOf(key))).toEqual({
      "in-ann": ["✓✗✓✗✗✓", null],
      "in-ben": ["✗✓✗✗✓✗", { pair: "ben" }],
      "in-cem": ["✗✗✓✓✓✓", { pair: "ann" }],
      "in-dot": ["✗✗✓✗✓✓", { pair: "ann" }],
    });
  });

  test("of one who speaks leave the prize untold between two, asked where it is", () => {
    const riddle = given("true-and-false-4-riddle");
    const words = { untold: "It cannot be told" };
    const box = [...(riddle.box as string[]), "untold"];
    const asked = { ...riddle, words, box, goal: { where: "prize" } };
    // No child is a liar where every one says something true, so a world names none.
    expect(proofJson(prove(logic, asked, "0"))).toMatchObject({
      key: "untold",
      witness: { worlds: [{ prize: "nora" }, { prize: "eli" }] },
    });
  });

  test.each([
    ["logic-tellers-pairs-marks", "ann"],
    ["true-and-false-4-key", "nora"],
    ["true-and-false-4-fork", "lena"],
    ["logic-tellers-pairs-four", "ada"],
    ["logic-tellers-pairs-boxes", "a"],
    ["logic-tellers-and-or", "ola"],
    ["logic-tellers-or-boxes", "b"],
    ["true-and-false-guitar-doors-one-with-or", "d4"],
    ["true-and-false-parrots-and-the-spoon", "tup"],
    ["true-and-false-raj-trusts-two-friends", "tia-eda"],
    ["true-and-false-uma-speaks-about-herself", "uma-kai"],
  ])("%s is met by %s alone", (name, answer) => {
    const scene = readOf(given(name));
    expect(proofJson(prove(logic, given(name), "0"))).toMatchObject({ key: [`box-${answer}`] });
    const met = scene.box.filter((item) => {
      const move: Move = { choose: item };
      const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
      return played.ok && logic.meets(scene, played.state);
    });
    expect(met).toEqual([answer]);
  });
});

/** The cells a learner fills of a row before the first pair alike ends it, each with its sign. */
const filled = (truth: Truth, id: string): string[] => {
  const tried = casesTried(truth).find(({ case: row }) => row.id === id);
  if (tried === undefined) throw new Error(`no ${id}`);
  const { breaks, truths } = tried;
  const all = sentencesOf(truth);
  const last =
    breaks !== null && "pair" in breaks
      ? all.findIndex((s) => s.key === `${breaks.pair}:2`)
      : all.length - 1;
  return all.slice(0, last + 1).map((s, j) => `cell:${id}:${s.key} ${truths[j] ? "✓" : "✗"}`);
};

describe("grade 4's lesson", () => {
  const read = (name: string): Scene => readOf(given(`true-and-false-4-${name}`));
  const [riddle, lesson, fork, box] = ["riddle", "key", "fork", "cases"].map(read) as [
    Scene,
    Scene,
    Scene,
    Scene,
  ];
  const idsOf = (scene: Scene) => new Set(parts(scene, []).map((p) => p.id));

  test("fills a row of the key as far as the first pair alike, and Nora's to its end", () => {
    const truth = truthOf(given("true-and-false-4-key"));
    expect(filled(truth, "in-eli")).toEqual([
      "cell:in-eli:nora:1 ✗",
      "cell:in-eli:nora:2 ✓",
      "cell:in-eli:eli:1 ✗",
      "cell:in-eli:eli:2 ✗",
    ]);
    expect(filled(truth, "in-tim")).toEqual(["cell:in-tim:nora:1 ✗", "cell:in-tim:nora:2 ✗"]);
    expect(filled(truth, "in-nora").map((cell) => cell.at(-1))).toEqual([..."✓✗✓✗✗✓"]);
    expect(Object.entries(cases(truth)).filter(([, [, breaks]]) => breaks !== null)).toEqual([
      ["in-eli", ["✗✓✗✗✓✗", { pair: "eli" }]],
      ["in-tim", ["✗✗✓✓✓✓", { pair: "nora" }]],
    ]);
  });

  test("has every part that a step's marks and its hints name", () => {
    const rows = ["in-nora", "in-eli", "in-tim"];
    const cells = (scene: Scene) =>
      rows.flatMap((id) => sentencesOf(scene.truth as Truth).map((s) => `cell:${id}:${s.key}`));
    const heads = rows.map((id) => `head:${id}`);
    const lines = rows.map((id) => `row:${id}`);
    for (const [scene, named] of [
      [riddle, ["says:nora", ...riddle.box.map((id) => `box-${id}`)]],
      [lesson, ["rule", ...heads, ...lines, ...cells(lesson), "box-nora", "box-untold"]],
      [fork, ["says:lena", "says:finn", "says:lena:2", "box-lena", "box-untold"]],
      [box, ["rule", ...lines, ...cells(box)]],
    ] as const) {
      const ids = idsOf(scene);
      expect(named.filter((id) => !ids.has(id))).toEqual([]);
    }
  });

  test("lets nothing but a choice be played in the riddle and the key, and no choice meet the riddle", () => {
    const suppose: Move = { suppose: { case: "in-eli" } };
    for (const scene of [riddle, lesson, box]) {
      const played = logic.play(scene, logic.start(scene), suppose, { version: 0, seed: "0" });
      expect(played.ok).toBe(false);
    }
    for (const id of riddle.box) {
      expect(logic.meets(riddle, { ...logic.start(riddle), chosen: id } as State)).toBe(false);
    }
  });

  test("lays the fork's two wrong options as cases, the pair believed both true, and leaves the way open", () => {
    expect(cases(fork.truth as Truth)).toEqual({
      "in-lena": ["✗✓✗✓✗✓", null],
      "in-finn": ["✓✗✓✓✗✗", { pair: "finn" }],
      "in-tess": ["✓✓✗✗✓✗", { pair: "lena" }],
    });
    // The right way: one of Lena's two is false with Lena and with Finn, never with Tess.
    const lena = Object.entries(cases(fork.truth as Truth)).map(([id, [signs]]) => [
      id,
      new Set((signs as string).slice(0, 2)).size === 2,
    ]);
    expect(lena).toEqual([
      ["in-lena", true],
      ["in-finn", true],
      ["in-tess", false],
    ]);
    for (const id of ["in-tess", "in-finn"]) {
      const move: Move = { suppose: { case: id } };
      const played = logic.play(fork, logic.start(fork), move, { version: 0, seed: "0" });
      expect(played).toMatchObject({ ok: true, state: { chosen: null, supposed: { case: id } } });
      expect(played.ok && logic.meets(fork, played.state)).toBe(false);
    }
  });

  test("asks the riddle again in its last stage, the table alone added, and rules Tim out", () => {
    expect(box.truth).toEqual(riddle.truth);
    expect([riddle.table, box.table]).toEqual([false, true]);
    expect(cases(box.truth as Truth)).toEqual({
      "in-nora": ["✓✗", null],
      "in-eli": ["✗✓", null],
      "in-tim": ["✗✗", { pair: "nora" }],
    });
  });

  test("tries the case each task of Сам turns on", () => {
    const of = (name: string) => cases(truthOf(given(`true-and-false-${name}`)));
    expect(of("guitar-doors-one-with-or")).toEqual({
      "in-d1": ["✗✗✗✗", { rule: true }],
      "in-d2": ["✓✓✗✗", { rule: true }],
      "in-d3": ["✓✗✗✓", { rule: true }],
      "in-d4": ["✗✗✓✗", null],
    });
    expect(of("parrots-and-the-spoon")).toEqual({
      "in-mip": ["✗✗✓✓✓✗✓✓", { pair: "mip" }],
      "in-tup": ["✗✓✗✓✗✓✗✓", null],
      "in-bop": ["✓✗✓✓✗✗✗✓", { pair: "tup" }],
      "in-fip": ["✗✗✓✗✗✗✗✗", { pair: "mip" }],
    });
    expect(of("raj-trusts-two-friends")).toEqual({
      "true-raj": ["✓✓✓✗", { teller: "cem" }],
      "false-raj": ["✗✓✗✓", null],
    });
    expect(of("uma-speaks-about-herself")).toEqual({
      "true-uma": ["✓✓✗✗", null],
      "false-uma": ["✗✓✗✗", { teller: "uma" }],
    });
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
