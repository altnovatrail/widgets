// Three lists of things, each name one thing of each, one of them the places of a queue, as grade 4's
// lesson of ordering gives them: the scene and its refusals, the parts of the three tables, the
// derivation that carries a cross and a tick from any table into any other, the question of what goes
// with a thing by a thing of the list between, the fork's supposition whose ring lies in another
// table, and the solver's work on the most the kind takes. The lesson's marks and the four tasks of
// Сам are read on their scene vectors.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { constraintsLimit, derive, solve } from "../../cores/constraints.ts";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { logic } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { matchOf, TABLES } from "./match.ts";
import { parts } from "./parts.ts";
import { listAt, listsOf, thingsOf } from "./scene.ts";
import { pairsSupposed, supposition } from "./suppose.ts";

const given = (name: string): Record<string, Json> =>
  (
    JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")) as {
      scene: Record<string, Json>;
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
interface StepJson {
  readonly name?: string;
  readonly thing?: string;
  readonly left: readonly string[];
  readonly lost: readonly string[];
  readonly by?: readonly string[];
  readonly tried?: readonly StepJson[];
}
const proofOf = (scene: unknown) =>
  proofJson(prove(logic, scene, "0")) as unknown as {
    readonly key: Json;
    readonly witness: { readonly steps: readonly StepJson[] };
  };

const key = given("ordering-4-key");
const { goal: _, box: __, clues: ___, ...lists } = key;
const names = (...all: string[]) => all.map((name) => ({ id: name.toLowerCase(), name }));
/** What goes with a thing, asked with an option of every thing of the list that answers. */
const goes = (asked: string, box: string[], clues: readonly Json[]) => ({
  ...lists,
  clues,
  words: { untold: "It cannot be told" },
  box: [...box, "untold"],
  goal: { match: { with: asked } },
});
const places = ["first", "second", "third"];

describe("a scene of three lists", () => {
  test("counts a clue's things over the three lists, and each thing is of its own", () => {
    const scene = readOf(key);
    expect(thingsOf(scene).map((t) => t.id)).toEqual(
      "cat dog owl red blue white first second third".split(" "),
    );
    expect(listsOf(scene).map((list) => list.length)).toEqual([3, 3, 3]);
    expect(thingsOf(scene).map((__, i) => listAt(scene, i))).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
    expect(scene.clues.slice(0, 2)).toEqual([
      { id: "owl-red", form: "with", first: 2, second: 3 },
      { id: "red-third", form: "with", first: 3, second: 8 },
    ]);
  });

  test("joins the first list and the last at once, whichever a clue names first", () => {
    const turned = goes("cat", places, [{ id: "a", thing: "first", "not-with": "cat" }]);
    expect(readOf(turned).clues).toEqual([{ id: "a", form: "not-with", first: 0, second: 6 }]);
  });

  const four = {
    who: names("Ida", "Jo", "Kai", "Lev"),
    what: ["cat", "dog", "owl", "fox"].map((id) => ({ id, picture: id })),
    second: ["red", "blue", "white", "green"].map((id) => ({ id, bead: id })),
    third: [1, 2, 3, 4].map((card) => ({ id: `p-${card}`, card })),
  };
  test.each<[string, Record<string, unknown>, string[]]>([
    ["with no second", { second: undefined }, ["/third"]],
    ["of fewer things", { third: (key.third as Json[]).slice(1) }, ["/third"]],
    ["of four names", { ...four, clues: [{ id: "a", who: "ida", has: "cat" }] }, ["/third"]],
    ["with an ID of the second", { third: key.second as Json }, ["/third/0/id"]],
    ["with no table", { table: false }, ["/table"]],
    ["with a pair given", { given: { ida: "first" } }, ["/given"]],
    ["with slots", { operations: { fill: { into: "who" } } }, ["/operations/fill"]],
    ["of a box of two lists", { box: ["cat", "first"] }, ["/box"]],
  ])("is refused %s", (__, change, paths) => {
    const { goal: ____, ...rest } = key;
    const scene = { ...rest, ...change };
    expect(errorsOf(JSON.parse(JSON.stringify(scene)))).toEqual(expect.arrayContaining(paths));
  });

  test.each<[string, Json, string]>([
    ["two things of the last list", { id: "a", thing: "first", with: "third" }, "/clues/0/with"],
    [
      "things of two lists",
      { id: "a", who: "ida", "one-of": ["red", "first"] },
      "/clues/0/one-of/1",
    ],
    ["a thing no list has", { id: "a", thing: "fifth", with: "red" }, "/clues/0/thing"],
  ])("refuses a clue of %s", (__, clue, path) => {
    expect(errorsOf({ ...key, clues: [clue] })).toContain(path);
  });

  test("asks what goes with a thing of the list the row of options holds, never the thing's own", () => {
    const { clues, words, goal } = given("logic-thirds-with");
    const asked = (box: string[]) => ({ ...lists, clues, words, goal, box }) as unknown;
    const bare = (box: string[]) => JSON.parse(JSON.stringify(asked(box)));
    expect(errorsOf(bare(places))).toEqual([]);
    expect(errorsOf(bare(["red", "blue"]))).toEqual([]);
    expect(errorsOf(bare(["cat", "dog"]))).toEqual(["/box"]);
    expect(errorsOf(bare(["ida", "jo"]))).toEqual(["/box"]);
  });

  test("has a row through the three tables, a column and a cell for each thing of any", () => {
    const ids = parts(readOf(key), ["box"]).map((p) => p.id);
    const things = "cat dog owl red blue white first second third".split(" ");
    const who = ["ida", "jo", "kai"];
    expect(ids).toEqual([
      ...[...who, ...things].map((id) => `head:${id}`),
      ...who.map((id) => `row:${id}`),
      ...things.map((id) => `col:${id}`),
      ...who.flatMap((name) => things.map((id) => `cell:${name}:${id}`)),
    ]);
  });
});

describe("the derivation through the three tables", () => {
  const { key: told, witness } = proofOf(key);
  const steps = witness.steps;
  const end = (name: string) =>
    steps.filter((s) => s.name === name && s.left.length === 1).map((s) => s.left[0]);

  test("fills every table of the key with no try", () => {
    expect(told).toEqual(["box-jo"]);
    expect(steps.every((s) => s.by !== undefined)).toBe(true);
    expect(end("ida").sort()).toEqual(["blue", "dog", "second"]);
    expect(end("jo").sort()).toEqual(["cat", "first", "white"]);
    expect(end("kai").sort()).toEqual(["owl", "red", "third"]);
  });

  test("carries a cross from the caps into the pets and into the places, and a tick back", () => {
    const by = (clue: string) => steps.filter((s) => s.by?.includes(clue));
    // Ida's cap is blue, so she has no owl and is not third; the dog is hers, so she is not first.
    expect(by("owl-red").some((s) => s.name === "ida" && s.lost.includes("owl"))).toBe(true);
    expect(by("red-third").some((s) => s.name === "ida" && s.lost.includes("third"))).toBe(true);
    expect(by("dog-not-first").some((s) => s.name === "ida" && s.lost.includes("first"))).toBe(
      true,
    );
    expect(by("owl-red").some((s) => s.name === "jo" && s.lost.includes("owl"))).toBe(true);
  });

  test("answers of any list, whose a thing is and what a name has", () => {
    const whose = (thing: string) => proofOf({ ...key, goal: { match: { whose: thing } } }).key;
    expect(["cat", "blue", "second"].map(whose)).toEqual([["box-jo"], ["box-ida"], ["box-ida"]]);
    const asks = (name: string, box: string[]) =>
      proofOf({ ...key, box, goal: { match: { what: name } } }).key;
    expect(asks("kai", ["cat", "dog", "owl"])).toEqual(["box-owl"]);
    expect(asks("kai", ["red", "blue", "white"])).toEqual(["box-red"]);
    expect(asks("kai", places)).toEqual(["box-third"]);
  });
});

describe("what goes with a thing by a thing of the list between", () => {
  const withRed = (form: "with" | "not-with", thing: string): Json => ({
    id: `${thing}-${form}-red`,
    thing,
    [form]: "red",
  });

  test("is told by two clues in one step, each named", () => {
    const { key: told, witness } = proofOf(given("logic-thirds-with"));
    expect(told).toEqual(["box-third"]);
    expect(witness.steps.at(-1)).toEqual({
      thing: "owl",
      lost: ["first", "second"],
      left: ["third"],
      by: ["owl-red", "third-red"],
    });
  });

  test("is struck out where one goes with the thing between and the other never does", () => {
    const { key: told, witness } = proofOf(
      goes("owl", places, [
        withRed("with", "owl"),
        withRed("not-with", "first"),
        withRed("not-with", "second"),
      ]),
    );
    expect(told).toEqual(["box-third"]);
    expect(witness.steps.at(-1)?.by).toEqual(
      expect.arrayContaining(["owl-with-red", "first-not-with-red", "second-not-with-red"]),
    );
  });

  test("is struck out where the two go with two things of the list between", () => {
    const { witness } = proofOf(
      goes("owl", places, [
        withRed("with", "owl"),
        { id: "first-blue", thing: "first", with: "blue" },
        { id: "second-white", thing: "second", with: "white" },
      ]),
    );
    const last = witness.steps.at(-1);
    expect([last?.thing, last?.left]).toEqual(["owl", ["third"]]);
    expect(last?.by).toEqual(["owl-with-red", "first-blue", "second-white"]);
    expect(last?.by).not.toContain(TABLES);
  });

  test("stays open where neither goes with the thing between", () => {
    const clues = [withRed("not-with", "owl"), withRed("not-with", "first")];
    expect(proofOf(goes("owl", places, clues)).key).toBe("untold");
  });
});

describe("the fork's supposition", () => {
  const fork = readOf(given("ordering-4-fork"));
  const supposed = (pairs: Record<string, string>) => {
    const read = pairsSupposed(fork, { pairs });
    if (typeof read === "string") throw new Error(read);
    return supposition(fork, read);
  };

  test("of the mouse Eva's rings her places, two tables away from the mouse", () => {
    expect(supposed({ eva: "mouse" }).breaks).toEqual({
      clue: "green-first",
      rings: [
        ["eva", "second"],
        ["eva", "third"],
      ],
      stranded: "eva",
    });
  });

  test("of the mouse Sam's rings his purple ball, in the table beside", () => {
    expect(supposed({ sam: "mouse" }).breaks).toEqual({
      clue: "mouse-green",
      rings: [["sam", "purple"]],
      stranded: "sam",
    });
  });

  test("of the mouse Leo's holds every clue and leaves the other two toys open", () => {
    const { breaks, derived } = supposed({ leo: "mouse" });
    expect(breaks).toBeNull();
    expect(derived).toEqual(
      expect.arrayContaining([
        ["leo", "green"],
        ["leo", "first"],
        ["sam", "purple"],
        ["eva", "orange"],
      ]),
    );
    expect(derived).toHaveLength(4);
  });

  test("waits for the clue about the frog, which would show whose the fox is", () => {
    const { clues, goal: _, ...asked } = given("ordering-4-fork-answer");
    const { clues: fewer, operations: __, ...rest } = given("ordering-4-fork");
    expect(rest).toEqual(asked);
    expect(fewer).toEqual((clues as { id: string }[]).filter((c) => c.id !== "eva-not-frog"));
    const all = readOf({ ...given("ordering-4-fork"), clues: clues as Json });
    const read = pairsSupposed(all, { pairs: { leo: "mouse" } });
    if (typeof read === "string") throw new Error(read);
    expect(supposition(all, read).derived).toContainEqual(["eva", "fox"]);
  });
});

describe("the lesson's marks", () => {
  /** What the clues leave each name, "name thing", and whether it is the one thing left of its list. */
  const leftOf = (name: string): ReadonlyMap<string, boolean> => {
    const scene = readOf(given(name));
    const end = derive(matchOf(scene).problem, constraintsLimit);
    if ("undecided" in end) throw new Error("undecided");
    const things = thingsOf(scene).map((t) => t.id);
    return new Map(
      end.domains.flatMap((d, i) =>
        d.map((thing) => [`${scene.who[i % 3]?.id} ${things[thing]}`, d.length === 1] as const),
      ),
    );
  };

  // The marks of the brief's steps 2 to 4, each ticks and crosses, a name with a thing.
  const steps = [
    [["ida blue"], ["ida red", "ida white", "ida owl", "ida third"]],
    [
      ["kai third", "kai red", "kai owl"],
      ["jo third", "jo red", "jo owl"],
    ],
    [
      ["ida dog", "jo cat", "ida second", "jo first"],
      ["ida cat", "jo dog", "ida first", "jo second"],
    ],
  ] as const;

  test("of Ключ are what its clues leave each name, on cells of the tables, none twice", () => {
    const left = leftOf("ordering-4-key");
    const ticks = steps.flatMap(([yes]) => [...yes]);
    const crosses = steps.flatMap(([, no]) => [...no]);
    expect(ticks.map((pair) => left.get(pair))).toEqual(ticks.map(() => true));
    expect(crosses.filter((pair) => left.has(pair))).toEqual([]);
    const all = [...ticks, ...crosses];
    expect(new Set(all).size).toBe(all.length);
    const cells = new Set(parts(readOf(key)).map((p) => p.id));
    for (const pair of all) expect(cells).toContain(`cell:${pair.replace(" ", ":")}`);
  });

  test("of Шкатулка tell the columns of the kite, the green scarf and second place whole, and no other toy", () => {
    const left = leftOf("ordering-4-riddle");
    for (const thing of ["kite", "green", "second"]) {
      const column = ["pia", "tom", "nils"].map((name) => left.get(`${name} ${thing}`));
      expect(column, thing).toEqual([undefined, undefined, true]);
    }
    expect(["robot", "drum"].map((toy) => left.get(`pia ${toy}`))).toEqual([false, false]);
  });
});

describe("the answers", () => {
  test.each([
    ["ordering-4-riddle", "nils"],
    ["ordering-4-key", "jo"],
    ["ordering-4-fork-answer", "orange"],
    ["ordering-toy-wheels-race-gate", "tractor"],
    ["ordering-toy-boats-ivo-sail", "fox"],
    ["ordering-football-shoes-drinks", "lucia"],
    ["ordering-trip-home-magnet-open", "untold"],
    ["logic-thirds-dog", "dev"],
    ["logic-thirds-with", "third"],
    ["logic-thirds-untold", "untold"],
  ])("of %s: %s alone meets it", (name, answer) => {
    const scene = readOf(given(name));
    const met = scene.box.filter((item) => {
      const move: Move = { choose: item };
      const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
      return played.ok && logic.meets(scene, played.state);
    });
    expect(met).toEqual([answer]);
  });

  test("need every clue of the lesson's scenes: with one left out the question is open", () => {
    for (const name of ["ordering-4-riddle", "ordering-4-key", "ordering-4-fork-answer"]) {
      const scene = given(name);
      const clues = scene.clues as { id: string }[];
      const box = (scene.box as string[]).filter((item) => item !== "untold");
      for (const { id } of clues) {
        const open = {
          ...scene,
          clues: clues.filter((c) => c.id !== id),
          words: { untold: "It cannot be told" },
          box: [...box, "untold"],
        };
        expect(proofOf(open).key, `${name} without ${id}`).toBe("untold");
      }
    }
  });

  test("take the core far less than its limit of work, on all 216 matches of three lists", () => {
    // Six clues that rule nothing out by themselves: the most a search does is every match.
    const loose = goes("cat", places, [
      { id: "a-1", thing: "cat", "not-with": "red" },
      { id: "a-2", thing: "dog", "not-with": "first" },
      { id: "a-3", thing: "red", "not-with": "third" },
      { id: "a-4", thing: "owl", "not-with": "blue" },
      { id: "a-5", who: "ida", not: "second" },
      { id: "a-6", who: "jo", not: "dog" },
    ]);
    const { problem } = matchOf(readOf(loose));
    expect(problem.domains).toHaveLength(9);
    const solved = solve(problem, constraintsLimit, true);
    expect(solved.work).toBeLessThan(constraintsLimit / 100);
    const free = solve(
      { ...problem, constraints: problem.constraints.filter((c) => c.kind === "distinct") },
      constraintsLimit,
      true,
    );
    expect("undecided" in free ? 0 : free.solutions.length).toBe(216);
    expect(free.work).toBeLessThan(constraintsLimit / 100);
    expect(proofOf(loose).key).toBe("untold");
    // Three tables add no state: an option chosen, or none.
    const graph = stateGraph(logic, loose, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(5);
  });
});
