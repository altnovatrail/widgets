// Grade 3's lesson of true and false on its scene vectors, step by step: the parts its taps mark
// and its hints name, with the row of options hidden and shown, and the square of each child of the
// key; the marks its steps expect, each held to what the core's worlds give — the one pair that can
// never both tell the truth, the children who tell it whichever of the two lies, and both rows of
// Шкатулка; the fork's two options played as a case supposed, each two who tell the truth, and what
// its third says in words; the riddle and Шкатулка of one content; no sentence of a person that says
// left or right; and the four tasks of Сам, each met by its key alone.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { casesTried } from "./cases.ts";
import { logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import type { Truth } from "./truth.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`./vectors/true-and-false-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const r = logic.read(given(name));
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const truthOf = (scene: Scene): Truth => {
  if (scene.truth === null) throw new Error("no tellers");
  return scene.truth;
};
const play = (scene: Scene, move: Move): State => {
  const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
  if (!played.ok) throw new Error(played.reason);
  return played.state;
};
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
/** Each case with its sentences as ticks and crosses in the row's order, and what it breaks. */
const cases = (scene: Scene) =>
  Object.fromEntries(
    casesTried(truthOf(scene)).map(({ case: tried, truths, breaks }) => [
      tried.id,
      [truths.map((is) => (is === null ? "?" : is ? "✓" : "✗")).join(""), breaks],
    ]),
  );
/** The rows of a scene's cases as texts of signs, without what breaks. */
const rows = (scene: Scene) => Object.values(cases(scene)).map(([signs]) => [...(signs as string)]);

const riddle = sceneOf("3-riddle");
const key = sceneOf("3-key");
const fork = sceneOf("3-fork");
const box = sceneOf("3-cases");
const rule = { rule: true };
const four = ["otto", "ines", "rudi", "mimi"];

describe("the lesson's parts", () => {
  test.each([
    ["the riddle", riddle, ["says:nico"]],
    ["the key", key, ["rule", ...four.flatMap((id) => [`says:${id}`, `mark:${id}`])]],
    ["the fork", fork, ["rule", "says:romy"]],
    [
      "Шкатулка",
      box,
      [
        "row:true-nico",
        ...["true", "false"].flatMap((is) =>
          ["nico", "emi", "toni", "yumi"].map((c) => `cell:${is}-nico:${c}`),
        ),
      ],
    ],
  ] as const)(
    "of %s: every part a step marks or a hint shows, the options on their step",
    (_, scene, taken) => {
      const shut = ids(scene, ["box"]);
      expect(shut).toEqual(expect.arrayContaining([...taken]));
      expect(shut.filter((id) => id.startsWith("box"))).toEqual([]);
      const items = scene.box.map((id) => `box-${id}`);
      expect(ids(scene).slice(-items.length - 1)).toEqual(["box", ...items]);
    },
  );

  test("have squares for the marks in the key alone, where no table takes them", () => {
    const squares = [riddle, key, fork, box].map(
      (scene) => ids(scene).filter((id) => id.startsWith("mark:")).length,
    );
    expect(squares).toEqual([0, 4, 0, 0]);
  });
});

describe("the marks of the key", () => {
  test("are held to its four cases, Rudi's alone within the rule", () => {
    expect(cases(key)).toEqual({
      "in-otto": ["✗✓✓✗", rule],
      "in-ines": ["✓✗✓✗", rule],
      "in-rudi": ["✓✓✗✓", null],
      "in-mimi": ["✓✗✓✗", rule],
    });
  });

  test("ring the one pair of sentences that are never true together, nor ever false together", () => {
    const pairs = four.flatMap((a, i) => four.slice(i + 1).map((b, j) => [a, b, i, i + 1 + j]));
    const never = pairs.filter(([, , i, j]) =>
      rows(key).every((row) => !(row[i as number] === "✓" && row[j as number] === "✓")),
    );
    expect(never.map(([a, b]) => [a, b])).toEqual([["rudi", "mimi"]]);
    expect(rows(key).every((row) => row[2] !== row[3])).toBe(true);
  });

  test("tick Otto and Ines, the two outside the ring, since it holds the one lie", () => {
    const oneLie = rows(key).filter((row) => row.filter((sign) => sign === "✗").length === 1);
    expect(oneLie.map((row) => row.slice(0, 2))).toEqual([["✓", "✓"]]);
  });
});

describe("Шкатулка", () => {
  test("has both cases of Nico in its table, the first broken on Yumi's own words", () => {
    expect(cases(box)).toEqual({
      "true-nico": ["✓✗✗✓", { teller: "yumi" }],
      "false-nico": ["✗✓✓✗", null],
    });
  });

  test("asks the riddle again, its table alone added", () => {
    expect(truthOf(box)).toEqual(truthOf(riddle));
    expect([riddle.table, box.table]).toEqual([false, true]);
    expect(box.box).toEqual(riddle.box);
  });
});

describe("the fork", () => {
  test("lays its two wrong options as cases, two who tell the truth in each", () => {
    expect(cases(fork)).toEqual({
      "in-hugo": ["✗✗✓✓", rule],
      "in-enzo": ["✓✗✗✓", rule],
      "in-lulu": ["✓✓✗✓", rule],
      "in-romy": ["✓✗✗✗", null],
    });
    for (const id of ["in-hugo", "in-enzo"]) {
      const supposed = play(fork, { suppose: { case: id } });
      expect(supposed).toEqual({ chosen: null, supposed: { case: id } });
      expect(logic.meets(fork, supposed)).toBe(false);
    }
  });

  test("says true in its third: Hugo or Lulu tells the truth, never both, while Enzo and Lulu may both lie", () => {
    expect(rows(fork).every((row) => row[0] !== row[2])).toBe(true);
    expect(rows(fork).some((row) => row[1] === "✗" && row[2] === "✗")).toBe(true);
  });
});

const tasks = [
  ["umbrella-two-signs-agree", "d4"],
  ["bell-in-a-row-of-boxes", "b2"],
  ["zak-says-all-three-lie", "set-m-k"],
  ["four-robots-and-one-count", "set-b-f"],
] as const;

describe("the answers", () => {
  test.each([
    ["3-riddle", "emi-toni", 3],
    ["3-key", "rudi", 4],
    ["3-fork", "romy", 4],
    ["3-cases", "emi-toni", 3],
    ...tasks.map(([name, right]) => [name, right, 4] as const),
  ] as const)("%s is met by %s alone of its options", (name, right, others) => {
    const scene = sceneOf(name);
    expect(proofJson(prove(logic, given(name), "0"))).toMatchObject({ key: [`box-${right}`] });
    const met = scene.box.filter((id) => logic.meets(scene, play(scene, { choose: id })));
    expect(met).toEqual([right]);
    expect(scene.box).toHaveLength(others + 1);
  });

  test("the options of the tasks of Сам stand in the order of their words, the one in words last", () => {
    for (const [name] of tasks) {
      const scene = sceneOf(name);
      const { tellers, sets } = truthOf(scene);
      const words = scene.box
        .filter((id) => !scene.words.has(id as never))
        .map((id) => [...tellers, ...sets].find((each) => each.id === id))
        .map((each) => (each !== undefined && "label" in each ? each.label : each?.words));
      expect(words, name).toEqual([...words].sort());
      expect(
        scene.box.findIndex((id) => scene.words.has(id as never)),
        name,
      ).toBe(scene.words.size === 0 ? -1 : scene.box.length - 1);
    }
  });
});

describe("a person's sentence", () => {
  // The people face the learner, who may read "left of me" as the speaker's own left hand.
  test("says left or right in no scene of the lesson", () => {
    const people = ["3-riddle", "3-key", "3-fork", "3-cases", tasks[2][0], tasks[3][0]];
    for (const name of people) {
      const { look, tellers } = truthOf(sceneOf(name));
      expect(look, name).toBe("people");
      for (const { text } of tellers.flatMap((t) => t.sentences))
        expect(text, name).not.toMatch(/\b(left|right)\b/);
    }
  });
});
