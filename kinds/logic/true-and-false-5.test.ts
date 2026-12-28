// Tellers who say how many of them lie, exactly or at least, up to five of them, as grade 5's lesson of
// true and false gives them: a count supposed and what it makes of every sentence, held to every
// world by hand; a rule of so many true sentences; the lesson's Key as its steps lay it and the four
// tasks of Сам; and the scenes the kind refuses.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { truthsIn, tryCase, worldsOf } from "./cases.ts";
import { logic } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { parts } from "./parts.ts";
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

describe("the lesson's five, laid once for each step's number", () => {
  const plain = given("true-and-false-5-count");
  const squares = given("true-and-false-5-squares");
  /** The scene with its tellers under other IDs, as the lesson lays it again on empty squares. */
  const again = (scene: Node, more: string): Node =>
    withTruth(scene, {
      tellers: ((scene.truth as Node).tellers as Node[]).map((teller) => ({
        ...teller,
        id: `${teller.id}${more}`,
      })),
    });
  const partsOf = (scene: unknown) => parts(readOf(scene), []).map((part) => part.id);

  test("asks the same of tellers under any IDs, each with a square of its own or none", () => {
    for (const scene of [plain, again(squares, "-2"), again(squares, "-3"), again(plain, "-4")]) {
      expect(keyOf(scene)).toBe(3);
      expect(counts(truthOf(scene))).toEqual(counts(truthOf(key)));
    }
    expect(partsOf(plain).filter((id) => id.startsWith("mark:"))).toEqual([]);
    expect(partsOf(again(squares, "-3")).filter((id) => id.startsWith("mark:"))).toEqual(
      ["abi", "bo", "cy", "di", "ed"].map((id) => `mark:${id}-3`),
    );
  });

  test("supposes nothing itself: the ticks and crosses are the learner's", () => {
    const scene = readOf(squares);
    const move = { suppose: { case: "lie-2" } } as Move;
    expect(logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" }).ok).toBe(false);
  });
});

describe("the four tasks of Сам", () => {
  const worldsIn = (name: string) => told(truthOf(given(name)));
  const lying = (name: string) =>
    worldsIn(name).map((truths) => truths.flatMap((is, i) => (is ? [] : [i])));

  test.each<[string, string[], Json]>([
    ["foxes-and-the-bell", ["tib", "gub", "zob", "bip", "untold"], ["box-bip"]],
    ["two-quarrels-and-zak", ["1", "3", "2", "4", "untold"], 3],
    [
      "puppets-opposite-in-other-words",
      ["lou-yan", "tia", "tia-yan", "lou-kit", "yan-kit"],
      ["box-tia-yan"],
    ],
    [
      "statues-at-night",
      ["kai-nia", "max-kai-oz", "max-lin-nia", "oz-nia", "lin-nia"],
      ["box-lin-nia"],
    ],
  ])("%s takes one of its options and no other", (name, box, answer) => {
    const task = given(`true-and-false-${name}`);
    const scene = readOf(task);
    expect(scene.box).toEqual(box);
    expect(keyOf(task)).toEqual(answer);
    const right = box.filter((item) => {
      const next = logic.play(scene, logic.start(scene), { choose: item } as Move, {
        version: 0,
        seed: "0",
      });
      return next.ok && logic.meets(scene, next.state);
    });
    expect(right).toHaveLength(1);
  });

  test("two of them leave open who lies and yet have one answer, two name each liar", () => {
    // Zob or Bip lies; of each pair who quarrel one does; the rest are told to the last one.
    expect(lying("true-and-false-foxes-and-the-bell").sort()).toEqual([[2], [3]]);
    const five = lying("true-and-false-two-quarrels-and-zak");
    expect(five).toHaveLength(4);
    for (const liars of five) expect(liars).toHaveLength(2);
    expect(lying("true-and-false-puppets-opposite-in-other-words")).toEqual([[0, 2]]);
    expect(lying("true-and-false-statues-at-night")).toEqual([[3, 4]]);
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
