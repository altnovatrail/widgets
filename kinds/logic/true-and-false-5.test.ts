// Tellers who say how many of them lie, exactly or at least, up to five of them, as grade 5's lesson of
// true and false gives them: a count supposed and what it makes of every sentence, held to every
// world by hand; a rule of so many true sentences; and the scenes the kind refuses.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { truthsIn, tryCase, worldsOf } from "./cases.ts";
import { logic } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { casesOf, type Truth, tellerCases } from "./truth.ts";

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
const truthOf = (scene: unknown): Truth => readOf(scene).truth as Truth;
const errorsOf = (scene: unknown): string[] => {
  const r = logic.read(scene);
  return r.ok ? [] : r.errors.map((e) => e.path);
};
const keyOf = (scene: unknown) => (proofJson(prove(logic, scene, "0")) as { key: Json }).key;
const withTruth = (scene: Node, change: Node): Node => ({
  ...scene,
  truth: { ...(scene.truth as Node), ...change },
});
/** Each count supposed: its sentences as ticks and crosses, and whether it fits. */
const counts = (truth: Truth) =>
  Object.fromEntries(
    casesOf(truth).map((tried) => {
      const { truths, breaks } = tryCase(truth, tried);
      return [tried.id, `${truths.map((is) => (is ? "✓" : "✗")).join("")}${breaks ? "" : " fits"}`];
    }),
  );
const told = (truth: Truth) => worldsOf(truth).map((world) => truthsIn(truth, world));

const key = given("true-and-false-5-key");
const fork = given("true-and-false-5-fork");

describe("a count of liars supposed", () => {
  test("makes each sentence of an exact count true or false, and fits where so many are false", () => {
    expect(counts(truthOf(key))).toEqual({
      "lie-0": "✗✗✗✗✗",
      "lie-1": "✓✗✗✗✗",
      "lie-2": "✗✓✗✗✗",
      "lie-3": "✗✗✓✓✗ fits",
      "lie-4": "✗✗✗✗✗",
      "lie-5": "✗✗✗✗✓",
    });
    expect(keyOf(key)).toBe(3);
  });

  test("makes each sentence of a least one true up to the count", () => {
    expect(counts(truthOf(fork))).toEqual({
      "lie-0": "✗✗✗✗",
      "lie-1": "✓✗✗✗",
      "lie-2": "✓✓✗✗ fits",
      "lie-3": "✓✓✓✗",
      "lie-4": "✓✓✓✓",
    });
    expect(keyOf(fork)).toBe(2);
  });

  test("breaks by the count itself, which no one sentence does, and names a teller where one does", () => {
    const five = casesOf(truthOf(key)).find((c) => c.id === "lie-5");
    expect(tryCase(truthOf(key), five as NonNullable<typeof five>).breaks).toEqual({ count: true });
  });

  test("is a move of the scene that asks counts, by a number of the tellers it has", () => {
    const scene = readOf(fork);
    const suppose = (id: string) =>
      logic.play(scene, logic.start(scene), { suppose: { case: id } } as Move, {
        version: 0,
        seed: "0",
      });
    expect(suppose("lie-4")).toMatchObject({ ok: true, state: { supposed: { case: "lie-4" } } });
    expect(suppose("lie-5").ok).toBe(false);
    expect(suppose("true-abi").ok).toBe(false);
  });

  test("is no row of a table, whose cases are a teller's", () => {
    expect(tellerCases(truthOf(key)).map((c) => c.id)).toEqual(["true-abi", "false-abi"]);
    expect(errorsOf({ ...key, table: true })).toContain("/truth/counts");
  });
});

describe("the worlds of tellers who count", () => {
  test("are those whose false sentences are as many as the sentences say", () => {
    // Of every way to tell five sentences true or false, the ones each sentence agrees with.
    const says = [1, 2, 2, 3, 4];
    const all = Array.from({ length: 32 }, (_, bits) =>
      says.map((_, i) => ((bits >> i) & 1) === 1),
    );
    const fits = all.filter((truths) => {
      const liars = truths.filter((is) => !is).length;
      return truths.every((is, i) => is === liars >= (says[i] as number));
    });
    expect(told(truthOf(given("true-and-false-5-at-least")))).toEqual(fits);
    expect(keyOf(given("true-and-false-5-at-least"))).toBe(3);
  });

  test("under a rule of a count have so many true sentences", () => {
    for (const name of ["true-and-false-5-two-right", "true-and-false-5-two-signs"]) {
      const worlds = told(truthOf(given(name)));
      expect(worlds, name).toHaveLength(1);
      expect(worlds[0]?.filter(Boolean), name).toHaveLength(2);
    }
  });
});

describe("a scene of tellers the kind refuses", () => {
  const two = given("true-and-false-5-two-right");
  const rule = (two.truth as Node).rule as Node;
  const tellers = (key.truth as Node).tellers as Node[];

  test.each<[string, Json, string[]]>([
    [
      "one true sentence by a count",
      withTruth(two, { rule: { ...rule, count: 1 } }),
      ["/truth/rule/count"],
    ],
    [
      "all but one by a count",
      withTruth(two, { rule: { ...rule, count: 3 } }),
      ["/truth/rule/count"],
    ],
    [
      "no count under its rule",
      withTruth(two, { rule: { is: "true-count", text: "Two are right." } }),
      ["/truth/rule"],
    ],
    ["counts that are not true", withTruth(key, { counts: false }), ["/truth/counts"]],
    [
      "six tellers",
      withTruth(key, { tellers: [...tellers, { ...tellers[0], id: "fay" }] as Json }),
      ["/truth/tellers"],
    ],
    [
      "a least of more than there are",
      withTruth(key, {
        tellers: [
          { ...tellers[0], says: { "at-least": { liars: 6 } } },
          ...tellers.slice(1),
        ] as Json,
      }),
      ["/truth/tellers/0/says/at-least/liars"],
    ],
  ])("has %s", (_, scene, paths) => {
    expect(errorsOf(scene)).toEqual(expect.arrayContaining(paths));
  });

  test("has a count under its rule of three tellers, or five of two sentences each", () => {
    const three = withTruth(two, { tellers: ((two.truth as Node).tellers as Json[]).slice(0, 3) });
    expect(errorsOf(three)).toContain("/truth/rule/count");
    const pairs = given("logic-tellers-pairs-marks");
    const told = pairs.truth as Node;
    const more = [...(told.tellers as Node[]), { id: "eve", label: "Eve" }] as Json;
    expect(errorsOf(withTruth(pairs, { tellers: more }))).toContain("/truth/tellers");
  });
});
