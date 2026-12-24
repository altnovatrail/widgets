// The lesson of posts and gaps of grade 3 by the kind's rules: every gap and card a step of the
// lesson takes a tap on is a part of its scene; of each step's options one alone answers, and each
// wrong one is the slip the lesson names; the fork's three counts of cuts supposed, and its minutes
// proved on a log that tells what a cut takes; and the keys of the four tasks solved alone, each
// among the options of its task.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Scene } from "./kind.ts";
import { parts } from "./parts.ts";

const given = (name: string): unknown =>
  (
    JSON.parse(
      readFileSync(new URL(`vectors/posts-and-gaps-3-${name}.json`, import.meta.url), "utf8"),
    ) as { scene: unknown }
  ).scene;
const sceneOf = (name: string): Scene => {
  const read = line.read(given(name));
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const proofOf = (name: string) => proofJson(prove(line, given(name), "0"));
const ids = (name: string) => parts(sceneOf(name)).map((part) => part.id);
const gaps = (last: number) => Array.from({ length: last - 1 }, (_, i) => `${i + 1}-${i + 2}`);
const cards = (...numbers: number[]) => numbers.map((n) => `box-n${n}`);

describe("the key", () => {
  test("lays all eleven gaps for the hops, and one row of cards for its three questions", () => {
    expect(ids("key")).toEqual(expect.arrayContaining(gaps(12)));
    // The gaps told and one gap; the gaps asked and the trees; the metres, a gap out, a gap over.
    expect(ids("key").filter((id) => id.startsWith("box-"))).toEqual(
      cards(5 - 1, 36 / 4, 12 - 1, 12, 9 * 10, 9 * 11, 9 * 12),
    );
    expect(proofOf("key")).toMatchObject({ key: 99, witness: { each: 9, gaps: 11 } });
  });

  test("tells what no one gap comes to, on its line or in a counter", () => {
    for (const name of ["riddle", "key", "box"]) {
      expect(sceneOf(name).line.braces?.runs.filter(({ to, from }) => to - from === 1)).toEqual([]);
      expect(JSON.stringify(line.start(sceneOf(name)))).not.toContain("length");
    }
  });
});

describe("the riddle and the last stage", () => {
  test("ask the same run on the same lanterns, 48, neither run from the first", () => {
    expect(sceneOf("box").line).toEqual(sceneOf("riddle").line);
    for (const name of ["riddle", "box"]) {
      expect(proofOf(name), name).toMatchObject({ key: 48, witness: { each: 8, gaps: 6 } });
      expect(sceneOf(name).line.braces?.runs.map((run) => run.from)).toEqual([2, 4]);
      expect(ids(name)).toEqual(expect.arrayContaining([...gaps(10), ...cards(8, 40, 48, 56)]));
    }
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
    expect(["n8", "n40", "n48", "n56"].map(guess)).toEqual([false, false, true, false]);
  });
});

describe("the fork", () => {
  test("supposes six, eight and seven cuts on the log its answer saws", () => {
    const fork = sceneOf("fork");
    expect(sceneOf("fork-answer").line).toEqual(fork.line);
    for (const cuts of [6, 8, 7]) {
      const played = line.play(
        fork,
        line.start(fork),
        { suppose: { cuts } },
        { version: 0, seed: "0" },
      );
      expect(played).toMatchObject({ ok: true, state: { supposed: { cuts } } });
    }
  });

  test("tells nothing of what a cut takes, and its minutes are 28 where a log does", () => {
    expect(JSON.stringify(given("fork-answer"))).not.toContain("each");
    expect(proofOf("fork-answer")).toEqual({ undecided: "no-goal" });
    expect(proofOf("fork-minutes")).toMatchObject({ key: (12 / 3) * (8 - 1) });
    expect(ids("fork-answer")).toEqual(
      expect.arrayContaining(cards(12 / 3, 7 * (12 / 4), 12 * 2, 7 * 4, 8 * 4)),
    );
  });
});

describe("the tasks solved alone", () => {
  test.each([
    ["cacti-gap", 20, [6, 20, 24, 113, 120], { each: 20, gaps: 1 }],
    ["stairs-to-floor-eight", 63, [9, 48, 54, 63, 72], { each: 9, gaps: 7 }],
    ["tulip-row", 180, [30, 120, 150, 180, 210], { each: 30, gaps: 6 }],
    ["round-lake", 420, [60, 300, 350, 360, 420], { each: 60, gaps: 7 }],
  ])("%s has %i among its options once", (name, key, offered, witness) => {
    expect(proofOf(name)).toMatchObject({ key, witness });
    expect(offered.filter((option) => option === key)).toHaveLength(1);
    // The panel is only to look at: it plays no move and lays no card of an option.
    expect(sceneOf(name).operations).toEqual([]);
    expect(sceneOf(name).line.box).toEqual([]);
  });
});
