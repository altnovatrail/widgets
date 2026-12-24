// The lesson of patterns of grade 3 by the kind's rules: every part a step of the lesson takes a
// tap on is one of its scene; of each step's options one alone answers, and each wrong one is no
// number of the answer; the fork's three places supposed; and the keys of the four tasks solved
// alone, each at the options of its task.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { boxPart, parts } from "./parts.ts";
import { numberOf } from "./pattern.ts";
import { placeSupposition } from "./suppose.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/patterns-3-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const ids = (name: string) => parts(sceneOf(name)).map((part) => part.id);
const gaps = ["1-2", "2-3", "3-4", "4-5"];
/** The numbers of a scene's options, by their parts. */
const options = (name: string) =>
  sceneOf(name).line.box.map((id) => [
    boxPart(id),
    numberOf(sceneOf(name).line.things.get(id))?.number,
  ]);

describe("the key", () => {
  test("rings the squares of stage 2 that stage 1 lacks, none drawn apart from the others", () => {
    const squares = parts(sceneOf("key-squares")).filter((part) => part.of === "square");
    const of = (place: number) => squares.flatMap((p) => (p.place === place ? [p.id] : []));
    const stays = ["1-1", "2-1", "3-1", "4-1"];
    expect(of(1)).toEqual(stays.map((square) => `square-1-${square}`));
    expect([...of(2)].sort()).toEqual(
      [...stays, "2-2", "3-2", "4-2"].map((square) => `square-2-${square}`).sort(),
    );
    const second = sceneOf("key-squares").line.things.get("s2");
    expect(second !== undefined && "figure" in second && second.figure.join("")).not.toContain("+");
  });

  test("hops the four gaps to stage 5, then takes one of the options, on rows alike", () => {
    for (const name of ["key-times", "key"]) {
      expect(ids(name)).toEqual(expect.arrayContaining(gaps));
      expect(proofOf(name)).toMatchObject({ key: 46, witness: { rule: { step: 3 } } });
    }
    const [times, squares] = [sceneOf("key-times").line, sceneOf("key").line];
    expect(times.holds).toEqual(squares.holds);
    for (const id of ["s1", "s2", "s3"])
      expect(times.things.get(id)).toEqual(squares.things.get(id));
    // 14 steps to stage 15, a stage too many, and 15 squares by threes; then 4 and 14 steps of 3.
    expect(options("key-times")).toEqual([
      ["box-c14", 15 - 1],
      ["box-c15", 15],
      ["box-c45", 15 * 3],
    ]);
    expect(options("key")).toEqual([
      ["box-c43", 4 + 13 * 3],
      ["box-c45", 15 * 3],
      ["box-c46", 4 + 14 * 3],
      ["box-c49", 4 + 15 * 3],
    ]);
  });
});

describe("the riddle and the last stage", () => {
  test("ask stage 41 of the letter H, 167, among one row of options and the steps to it", () => {
    for (const name of ["riddle", "box-times", "box"]) {
      expect(proofOf(name), name).toMatchObject({ key: 167, witness: { rule: { step: 4 } } });
      expect(sceneOf(name).line.holds).toEqual(["h1", "h2", "h3"]);
    }
    expect(options("box-times")).toEqual([
      ["box-c4", 4],
      ["box-c40", 41 - 1],
      ["box-c41", 41],
    ]);
    const cards = [
      ["box-c164", 41 * 4],
      ["box-c167", 7 + 40 * 4],
      ["box-c171", 7 + 41 * 4],
    ];
    expect(options("riddle")).toEqual(cards);
    expect(options("box")).toEqual(cards);
    const riddle = sceneOf("riddle");
    const guess = (id: string) => {
      const played = line.play(
        riddle,
        line.start(riddle),
        { choose: id },
        { version: 0, seed: "0" },
      );
      return played.ok && line.meets(riddle, played.state);
    };
    expect(["c164", "c167", "c171"].map(guess)).toEqual([false, true, false]);
  });
});

describe("the fork", () => {
  test("supposes places 2, 1 and 10, the four numbers before the last laid and its own not", () => {
    const fork = sceneOf("fork");
    const laid = (at: number) =>
      placeSupposition(fork.line, line.start(fork), at).laid.map(({ thing }) =>
        numberOf(fork.line.things.get(thing)),
      );
    expect(laid(2)).toEqual([]);
    expect(laid(1)).toEqual([]);
    expect(laid(10).map((shown) => shown?.number)).toEqual([19, 22, 25, 28]);
    // The last of them is a key of a task solved alone: its ID does not say it.
    expect([...fork.line.things.keys()].join(" ")).not.toContain("28");
    expect(ids("fork")).toEqual(expect.arrayContaining(["box-c31", "box-c32", "box-c34"]));
  });

  test("has 31 for its answer, and not 32 or 34", () => {
    expect(proofOf("fork-answer")).toMatchObject({ key: 31 });
    expect(options("fork-answer")).toEqual(options("fork"));
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["floor-blue-border", 28, [28, 24, 32, 36, 48], { step: 4 }],
    ["animal-book", 113, [108, 113, 104, 118, 122], { step: 9 }],
    ["new-words", 21, [18, 20, 21, 22, 120], { step: 6 }],
    ["vine-leaves", 86, [40, 56, 65, 76, 86], { step: 3, grows: 3 }],
  ])("%s has %i among its options once", (name, key, offered, rule) => {
    expect(proofOf(name)).toMatchObject({ key, witness: { rule } });
    expect(offered.filter((option) => option === key)).toHaveLength(1);
  });

  test("count the blue tiles of the floor and leave the white ones out", () => {
    expect(proofOf("floor-blue-border")).toMatchObject({ witness: { row: [8, 12, 16] } });
  });
});
