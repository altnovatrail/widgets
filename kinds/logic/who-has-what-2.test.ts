// Grade 2's lesson of who has what on its scene vectors, step by step: the parts its taps mark and
// its hints name, with the row of options hidden and shown; the marks its steps of ticks expect,
// each held to the one match of the scene; the fork's three options, each one supposition, with
// what the table lays for it; and the four tasks of Сам, each met by its key alone.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { parts } from "./parts.ts";
import { pairsSupposed, supposition } from "./suppose.ts";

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
const play = (scene: Scene, move: Move): State => {
  const played = logic.play(scene, logic.start(scene), move, { version: 0, seed: "0" });
  if (!played.ok) throw new Error(played.reason);
  return played.state;
};
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);
/** What a supposition of pairs lays on a scene: every pair, supposed and derived, and what breaks. */
const supposed = (scene: Scene, pairs: Record<string, string>) => {
  const read = pairsSupposed(scene, { pairs });
  if (typeof read === "string") throw new Error(read);
  const { laid, derived, breaks } = supposition(scene, read);
  return { match: new Map([...laid, ...derived]), breaks };
};

const riddle = sceneOf("who-has-what-2-riddle");
const key = sceneOf("who-has-what-2-key");
const fork = sceneOf("who-has-what-2-fork");
const answer = sceneOf("who-has-what-2-fork-answer");

const cells = (scene: Scene) =>
  scene.who.flatMap((n) => scene.what.map((t) => `cell:${n.id}:${t.id}`));

describe("the lesson's parts", () => {
  test.each([
    ["the riddle", riddle, ["col:bus", "col:tractor", "row:pablo"]],
    ["the key", key, ["row:olga", "col:drum", "row:dan", "col:kite"]],
    ["the fork", fork, ["col:fish", "row:mateo"]],
    ["the fork's answer", answer, ["row:mateo"]],
  ] as const)(
    "of %s: every cell to tick, each hint's row or column, the options on their step",
    (_, scene, hints) => {
      const items = scene.box.map((id) => `box-${id}`);
      const shut = ids(scene, ["box"]);
      expect(shut).toEqual(expect.arrayContaining([...cells(scene), ...hints]));
      expect(shut.filter((id) => id.startsWith("box"))).toEqual([]);
      expect(ids(scene).slice(-5)).toEqual(["box", ...items]);
    },
  );
});

describe("the marks of the steps of ticks", () => {
  // Each step's ticks and crosses, a name with a thing.
  const steps = {
    "the key's clues": [
      key,
      { olga: "kite" },
      ["finn drum"],
      ["olga lantern", "dan lantern", "dan kite"],
    ],
    "what Finn's tick closes": [
      key,
      { olga: "kite" },
      [],
      ["finn lantern", "finn book", "finn kite", "olga drum", "dan drum", "chloe drum"],
    ],
    "the key's chain": [
      key,
      { olga: "kite" },
      ["dan book", "olga kite", "chloe lantern"],
      ["olga book", "chloe book", "chloe kite"],
    ],
    "the riddle's clues": [
      riddle,
      { ellie: "bus" },
      ["sofia car"],
      ["ellie tractor", "pablo tractor", "pablo bus"],
    ],
  } as const;

  test.each(Object.entries(steps))(
    "%s are true of the one match",
    (_, [scene, right, ticks, crosses]) => {
      const { match, breaks } = supposed(scene, right);
      expect(breaks).toBeNull();
      expect(match.size).toBe(4);
      const holds = (pair: string) => {
        const [name, thing] = pair.split(" ") as [string, string];
        expect(ids(scene)).toContain(`cell:${name}:${thing}`);
        return match.get(name) === thing;
      };
      expect(ticks.map(holds)).toEqual(ticks.map(() => true));
      expect(crosses.map(holds)).toEqual(crosses.map(() => false));
    },
  );

  test("of the key fill its table whole, no cell marked twice", () => {
    const marked = Object.values(steps)
      .filter(([scene]) => scene === key)
      .flatMap(([, , ticks, crosses]) => [...ticks, ...crosses]);
    expect(marked).toHaveLength(16);
    expect(new Set(marked).size).toBe(16);
  });
});

describe("the fork", () => {
  test("lays each option by one supposition: her clue broken, Amara left with nothing, all that follows", () => {
    const rings = [["amara", "fish"]];
    expect(supposed(fork, { amara: "fish" }).breaks).toEqual({
      clue: "amara-no-fish",
      rings,
      stranded: null,
    });
    // The first name with nothing left in the order of the rows is Amara, whom the words name.
    expect(supposed(fork, { ilse: "dog" }).breaks).toEqual({
      clue: "amara-no-fish",
      rings,
      stranded: "amara",
    });
    const right = supposed(fork, { amara: "dog" });
    expect(right.breaks).toBeNull();
    expect(Object.fromEntries(right.match)).toEqual({
      mateo: "parrot",
      felipe: "cat",
      amara: "dog",
      ilse: "fish",
    });
  });
});

describe("the answers", () => {
  test.each([
    ["who-has-what-2-riddle", "ellie", 3],
    ["who-has-what-2-key", "olga", 3],
    ["who-has-what-2-fork-answer", "dog", 3],
    ["who-has-what-farm-leila-feeds", "goat", 4],
    ["who-has-what-dress-up-lucia", "scarf", 4],
    ["who-has-what-pie-two-cakes", "suri", 4],
    ["who-has-what-houses-felix-left-end", "felix", 4],
  ] as const)("%s is met by %s alone of its options", (name, right, others) => {
    const scene = sceneOf(name);
    expect(proofJson(prove(logic, given(name), "0"))).toMatchObject({ key: [`box-${right}`] });
    const met = scene.box.filter((id) => logic.meets(scene, play(scene, { choose: id })));
    expect(met).toEqual([right]);
    expect(scene.box).toHaveLength(others + 1);
  });
});
