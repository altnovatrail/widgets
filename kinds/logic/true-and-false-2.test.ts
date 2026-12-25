// Grade 2's lesson of true and false on its scene vectors, step by step: the parts its taps mark
// and its hints name, with the row of options hidden and shown; the marks its steps of ticks
// expect, each held to what the case gives of the sentence, and the rows it crosses out to those
// that break; the fork's three options, each one case supposed, with what the panel lays for it,
// and the fourth case, which fits no better; the riddle and Шкатулка of one content; no sentence of
// a person that says left or right; and the four tasks of Сам, each met by its key alone.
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
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: unknown;
    }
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

const riddle = sceneOf("true-and-false-2-riddle");
const key = sceneOf("true-and-false-2-key");
const fork = sceneOf("true-and-false-2-fork");
const box = sceneOf("true-and-false-2-cases");
const rule = { rule: true };

describe("the lesson's parts", () => {
  test.each([
    ["the riddle", riddle, ["says:nico"]],
    [
      "the key",
      key,
      [
        ...["rule", "says:c1", "says:c2", "says:c3"],
        ...["row:in-c1", "row:in-c2", "head:in-c1", "head:in-c2", "head:in-c3"],
        ...["c1", "c2", "c3"].flatMap((row) =>
          ["c1", "c2", "c3"].map((c) => `cell:in-${row}:${c}`),
        ),
      ],
    ],
    ["the fork", fork, ["rule"]],
    [
      "Шкатулка",
      box,
      [
        ...["row:true-nico", "row:false-nico"],
        ...["true", "false"].flatMap((is) =>
          ["nico", "emi", "hugo"].map((c) => `cell:${is}-nico:${c}`),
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
});

describe("the marks of the steps", () => {
  test("of the key are what each chest gives, the two rows crossed out those that break the rule", () => {
    expect(cases(key)).toEqual({
      "in-c1": ["✗✓✓", rule],
      "in-c2": ["✓✗✗", null],
      "in-c3": ["✓✓✗", rule],
    });
  });

  test("of Шкатулка are both cases of Nico, the second broken on Hugo's own words", () => {
    expect(cases(box)).toEqual({
      "true-nico": ["✓✗✗", null],
      "false-nico": ["✗✓✓", { teller: "hugo" }],
    });
  });

  test("Шкатулка asks the riddle again, its table alone added", () => {
    expect(truthOf(box)).toEqual(truthOf(riddle));
    expect([riddle.table, box.table]).toEqual([false, true]);
    expect(box.box).toEqual(riddle.box);
  });
});

describe("the fork", () => {
  test("lays each option by one case: two who lie, two who lie, Lulu alone; and Enzo's fits no better", () => {
    expect(cases(fork)).toEqual({
      "in-romy": ["✓✗✓✗", rule],
      "in-toni": ["✗✓✗✓", rule],
      "in-lulu": ["✗✓✓✓", null],
      "in-enzo": ["✗✗✓✗", rule],
    });
    for (const id of ["in-romy", "in-toni", "in-lulu"]) {
      expect(play(fork, { suppose: { case: id } })).toEqual({
        chosen: null,
        supposed: { case: id },
      });
    }
  });
});

describe("the answers", () => {
  test.each([
    ["true-and-false-2-riddle", "nico", 4],
    ["true-and-false-2-key", "c2", 3],
    ["true-and-false-2-fork", "lulu", 3],
    ["true-and-false-2-cases", "nico", 4],
    ["true-and-false-robot-doors", "d3", 4],
    ["true-and-false-drum-one-lying", "ren", 4],
    ["true-and-false-nobody-lies-ken", "set-k-r", 4],
    ["true-and-false-rocket-two-fit", "untold", 4],
  ] as const)("%s is met by %s alone of its options", (name, right, others) => {
    const scene = sceneOf(name);
    const proof = right === "untold" ? "untold" : [`box-${right}`];
    expect(proofJson(prove(logic, given(name), "0"))).toMatchObject({ key: proof });
    const met = scene.box.filter((id) => logic.meets(scene, play(scene, { choose: id })));
    expect(met).toEqual([right]);
    expect(scene.box).toHaveLength(others + 1);
  });

  test("the options of the tasks of Сам stand in the order of their words, the one in words last", () => {
    for (const name of ["drum-one-lying", "nobody-lies-ken", "robot-doors", "rocket-two-fit"]) {
      const scene = sceneOf(`true-and-false-${name}`);
      const { tellers, sets } = truthOf(scene);
      const words = scene.box.slice(0, -1).map((id) => {
        const teller = tellers.find((t) => t.id === id)?.label;
        return teller ?? sets.find((set) => set.id === id)?.words;
      });
      expect(words, name).toEqual([...words].sort());
      expect(scene.words.has(scene.box.at(-1) as never), name).toBe(true);
    }
  });
});

describe("a person's sentence", () => {
  // The people face the learner, who may read "left of me" as the speaker's own left hand.
  test("says left or right in no scene of the lesson", () => {
    for (const name of ["2-riddle", "2-cases", "2-fork", "drum-one-lying", "nobody-lies-ken"]) {
      const { look, tellers } = truthOf(sceneOf(`true-and-false-${name}`));
      expect(look).toBe("people");
      for (const { says, text } of tellers.flatMap((t) => t.sentences)) {
        expect(says, name).not.toHaveProperty("prize", "left");
        expect(says, name).not.toHaveProperty("prize", "right");
        expect(text, name).not.toMatch(/\b(left|right)\b/);
      }
    }
  });
});
