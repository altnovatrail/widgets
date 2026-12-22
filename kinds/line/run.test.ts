// The run of places a fork supposes on an open row of things — the names it takes in, the moves and
// states read and refused, the schema's —, and the words under a row's ends, a member no rule reads.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { runNamed, runSupposition } from "./run.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { supposedAtOf, supposedOf, supposedRunOf } from "./suppose.ts";

const at = { version: 0, seed: "0" };
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const given = (name: string): { line: Record<string, unknown> } =>
  JSON.parse(readFileSync(new URL(`./vectors/${name}.json`, import.meta.url), "utf8")).scene;
const fork = read(given("ordering-2-fork"));
const suppose = (run: Json, more = {}): Move => ({ suppose: { run, ...more } });
const played = (scene: Scene, move: Move, state = line.start(scene)) =>
  line.play(scene, state, move, at);

describe("a run of places supposed", () => {
  test("takes in the named things that stand on it, its ends among them", () => {
    expect(runSupposition(fork.line, [6, 14])).toEqual({ from: 6, to: 14, named: [] });
    expect(runSupposition(fork.line, [6, 15]).named).toEqual([15]);
    expect(runSupposition(fork.line, [5, 15]).named).toEqual([5, 15]);
    expect(runSupposition(fork.line, [5, 5]).named).toEqual([5]);
  });

  test("is kept in the state alone, the next taking its place, and the same one no change", () => {
    const first = played(fork, suppose([6, 15]));
    expect(first).toEqual({ ok: true, state: { posts: [], supposed: { run: [6, 15] } } });
    if (!first.ok) return;
    expect(played(fork, suppose([6, 14]), first.state)).toEqual({
      ok: true,
      state: { posts: [], supposed: { run: [6, 14] } },
    });
    const again = played(fork, suppose([6, 15]), first.state);
    expect(again.ok && again.state).toBe(first.state);
    // A part supposed on the same row takes its place, and is no run.
    const part = played(fork, { suppose: { part: ["girl"] } }, first.state);
    expect(part.ok && supposedRunOf(fork.line, part.state)).toBeNull();
    expect(supposedOf(fork.line, first.state)).toBeNull();
    expect(supposedAtOf(fork.line, first.state)).toBeNull();
  });

  test("is refused off the row, the wrong way round, as no pair or beside another form", () => {
    const refusals: [Json, string][] = [
      [[6, 21], "no-place"],
      [[-1, 4], "no-place"],
      [[2.5, 4], "no-place"],
      [["6", 14], "no-place"],
      [[14, 6], "no-run"],
      [[6], "no-run"],
      [[6, 7, 8], "no-run"],
      ["6-14", "no-run"],
      [null, "no-run"],
    ];
    for (const [run, reason] of refusals) {
      expect(played(fork, suppose(run)), JSON.stringify(run)).toEqual({ ok: false, reason });
    }
    expect(played(fork, suppose([6, 14], { at: 6 }))).toEqual({ ok: false, reason: "no-run" });
    expect(played(fork, suppose([6, 14], { part: ["bo"] }))).toMatchObject({ reason: "no-part" });
  });

  test("ends on no place the row's lines leave out, and on no ring", () => {
    const beads = { red: { bead: "red" }, blue: { bead: "blue" } };
    const holds = Array.from({ length: 12 }, (_, i) => (i % 2 === 0 ? "red" : "blue"));
    const row = { places: 12, first: 1, things: beads, holds };
    const lines = { each: 4, omit: { from: 5, to: 8 } };
    const lined = read({ line: { ...row, lines }, operations: { suppose: {} } }).line;
    expect(runNamed(lined, { run: [2, 6] })).toBe("left-out");
    expect(runNamed(lined, { run: [7, 10] })).toBe("left-out");
    expect(runNamed(lined, { run: [2, 10] })).toEqual([2, 10]);
    const ring = read({ line: { ...row, closed: true }, operations: { suppose: {} } }).line;
    expect(runNamed(ring, { run: [2, 6] })).toBe("no-run");
  });

  test("counts for none in a state from outside that names no run, or on a line of posts", () => {
    for (const supposed of [
      null,
      [6, 14],
      { run: [6] },
      { run: [6, 99] },
      { run: [6, 14], x: 1 },
    ]) {
      const state = { posts: [], supposed: supposed as Json };
      expect(supposedRunOf(fork.line, state), JSON.stringify(supposed)).toBeNull();
    }
    const posts = read({ line: { places: 9, posts: [1, 3] }, operations: { suppose: {} } }).line;
    expect(supposedRunOf(posts, { posts: [], supposed: { run: [1, 3] } })).toBeNull();
  });
});

describe("the words under a row's ends", () => {
  const row = given("ordering-2-key").line;
  const scene = (more: Record<string, unknown>) => ({ line: { ...row, ...more }, operations: {} });
  const errors = (input: unknown) => {
    const r = line.read(input);
    return r.ok ? [] : r.errors.map((e) => e.path);
  };

  test("are read where the scene asks them, and left out otherwise", () => {
    expect(read(scene({})).line.endWords).toBe(true);
    expect(read(scene({ end_words: undefined })).line.endWords).toBe(false);
    expect(read(scene({ end_words: false })).line.endWords).toBe(false);
    expect(errors(scene({ end_words: "yes" }))).toEqual(["/line/end_words"]);
  });

  test("stand on an open row of things alone, no name on an end, as the schema and the reading say", () => {
    const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
    ajv.addSchema(lineSchema(registry));
    const valid = ajv.compile({ $ref: `${schemaId(registry.version)}` });
    expect(valid(scene({})), JSON.stringify(valid.errors)).toBe(true);
    // Each member the schema refuses beside the words, the reading refuses too.
    const beside = [
      { closed: true },
      { vertical: true },
      { posts: [2] },
      { lines: { each: 8 } },
      { story: [{ joins: "boat" }] },
      { gears: { driver: 0 } },
    ];
    for (const more of beside) {
      expect(errors(scene(more)), JSON.stringify(more)).toContain("/line/end_words");
      expect(valid(scene(more)), JSON.stringify(more)).toBe(false);
    }
    expect(valid(scene({ holds: undefined }))).toBe(false);
    // The rest the reading alone tells: room past the row, a name on an end.
    const things = { ...(row.things as object), ann: { picture: "girl", name: "Ann" } };
    const holds = row.holds as string[];
    expect(errors(scene({ room: 18 }))).toEqual(["/line/end_words"]);
    expect(errors(scene({ things, holds: ["ann", ...holds.slice(1)] }))).toEqual([
      "/line/end_words",
    ]);
    expect(errors(scene({ things, holds: [...holds.slice(0, -1), "ann"] }))).toEqual([
      "/line/end_words",
    ]);
    expect(errors(scene({ things, holds: [holds[0], "ann", ...holds.slice(2)] }))).toEqual([]);
    // An end place given nothing takes a name of the line's, and nothing else.
    const open = [null, ...holds.slice(1)];
    expect(errors(scene({ things, holds: open }))).toEqual(["/line/end_words"]);
    expect(errors(scene({ holds: open }))).toEqual([]);
  });
});
