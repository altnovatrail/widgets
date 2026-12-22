// A line drawn as a log or a pole: its reading and what the kind refuses beside it, the schema held
// to that reading, its parts, the cuts a fork supposes on it, and the lesson of posts and gaps —
// every move and state its steps play, expect or hold wrong, on the scenes it names.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { cutsSupposition, supposedCutsOf } from "./log.ts";
import { parts } from "./parts.ts";
import { registry } from "./registry.ts";
import { lineSchema } from "./schema.ts";

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const vector = (name: string): Scene => {
  const file = new URL(`./vectors/posts-and-gaps-2-${name}.json`, import.meta.url);
  return read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
};
const play = (scene: Scene, moves: readonly Move[]): State =>
  moves.reduce<State>((state, move) => {
    const next = line.play(scene, state, move, { version: 0, seed: "0" });
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, line.start(scene));
const refused = (scene: Scene, move: unknown) => {
  const next = line.play(scene, line.start(scene), move as Move, { version: 0, seed: "0" });
  return next.ok ? undefined : next.reason;
};
const cut = (...places: number[]): Move[] => places.map((at) => ({ cut: { at } }));
const supposed = (cuts: number): Move => ({ suppose: { cuts } });
const schema = lineSchema(registry);
const accepts: (input: unknown) => boolean = new Ajv2020({ strict: false }).compile(schema);
const ids = (scene: Scene, hidden: readonly string[] = []) =>
  parts(scene, hidden).map((part) => part.id);

describe("a line drawn as a log or a pole", () => {
  const log = (more: object = {}, operations: Json = { cut: {} }) => ({
    line: { places: 5, body: "log", ...more },
    operations,
  });

  test("is read by its name, no body where left out", () => {
    expect(read(log()).line.body).toBe("log");
    expect(read(log({ body: "pole" })).line.body).toBe("pole");
    expect(read({ line: { places: 5 }, operations: {} }).line.body).toBeNull();
    expect(errorsOf(log({ body: "plank" }))[0]?.path).toBe("/line/body");
  });

  test.each<[string, object]>([
    ["of more places than a phone holds", { places: 13 }],
    ["round", { closed: true }],
    ["upright", { vertical: true }],
    ["with posts", { posts: [0, 4] }],
    ["with a unit over a gap", { unit: "m" }],
    ["with numbers", { numbers: "front" }],
    ["with room to grow", { room: 8 }],
    ["with things on it", { things: { a: { card: 1 } }, holds: ["a", null, null, null, null] }],
  ])("is refused %s, by the kind and by the schema", (_, more) => {
    expect(errorsOf(log(more)).map((error) => error.path)).toContain("/line/body");
    expect(accepts(log(more))).toBe(false);
  });

  test.each(["post", "jump", "fill"])("plays no %s, by the kind and by the schema", (name) => {
    const options: Json = name === "jump" ? { from: 0, step: 1 } : {};
    const scene = log({}, { [name]: options });
    expect(errorsOf(scene).map((error) => error.path)).toContain(`/operations/${name}`);
    expect(accepts(scene)).toBe(false);
  });

  test("gives its lines as parts, no gap between them, and a pole its ends alone", () => {
    expect(ids(read(log()))).toEqual(["0", "1", "2", "3", "4"]);
    expect(ids(read(log({ body: "pole" })))).toEqual(["0", "4"]);
    expect(ids(vector("key"), ["box"])).toEqual(["0", "1", "2", "3", "4", "5", "6", "7", "8"]);
  });
});

describe("the cuts supposed of a log", () => {
  const fork = vector("fork");
  const bare = line.start(fork);

  test("lie from its first end on, one left whole or one past its last line", () => {
    expect(cutsSupposition(fork.line, bare, 7)).toEqual({
      laid: [1, 2, 3, 4, 5, 6],
      whole: null,
      past: 7,
    });
    expect(cutsSupposition(fork.line, bare, 6)).toEqual({
      laid: [1, 2, 3, 4, 5, 6],
      whole: null,
      past: null,
    });
    expect(cutsSupposition(fork.line, bare, 5)).toEqual({
      laid: [1, 2, 3, 4, 5],
      whole: 6,
      past: null,
    });
  });

  test("take a line sawn already as cut, never as left whole", () => {
    const sawn = { posts: [], cuts: [2, 6] };
    expect(cutsSupposition(fork.line, sawn, 5)).toEqual({
      laid: [1, 3, 4, 5],
      whole: null,
      past: null,
    });
    expect(cutsSupposition(fork.line, sawn, 1)).toEqual({ laid: [1], whole: 3, past: null });
  });

  test("are kept as supposed, the next in their place, and saw nothing", () => {
    expect(play(fork, [supposed(7), supposed(6)])).toEqual({ posts: [], supposed: { cuts: 6 } });
    const state = play(fork, [supposed(6)]);
    expect(line.play(fork, state, supposed(6), { version: 1, seed: "0" })).toEqual({
      ok: true,
      state,
    });
    expect(supposedCutsOf(fork.line, state)).toBe(6);
  });

  test("are refused where they name no count, and read as none from outside the kind", () => {
    for (const cuts of [0, -1, 1.5, "6", 102]) {
      expect(refused(fork, { suppose: { cuts } }), String(cuts)).toBe("no-cuts");
      expect(supposedCutsOf(fork.line, { posts: [], supposed: { cuts } } as never)).toBeNull();
    }
    expect(refused(fork, { suppose: { gaps: 6 } })).toBe("no-cuts");
    expect(refused(fork, { suppose: { cuts: 6, more: 1 } })).toBe("no-cuts");
    expect(refused(fork, { cut: { at: 1 } })).toBe("op-not-in-scene");
    const plain = read({ line: { places: 5 }, operations: {} }).line;
    expect(supposedCutsOf(plain, { posts: [], supposed: { cuts: 2 } } as never)).toBeNull();
  });

  test("need a log or a pole, and let each cut's minutes stand with no cut to play", () => {
    const scene = (body?: string) => ({
      line: { places: 5, each: { cut: 4 }, ...(body === undefined ? {} : { body }) },
      operations: { suppose: {} },
    });
    expect(errorsOf(scene("log"))).toEqual([]);
    expect(accepts(scene("log"))).toBe(true);
    expect(errorsOf(scene()).map((error) => error.path)).toEqual(["/operations/suppose"]);
    expect(accepts(scene())).toBe(false);
  });
});

describe("the lesson of posts and gaps", () => {
  const [key, back, answer] = ["key", "key-back", "fork-answer"].map(vector) as [
    Scene,
    Scene,
    Scene,
  ];
  const met = (scene: Scene, ...places: number[]) => line.meets(scene, play(scene, cut(...places)));

  test("expects states that meet their scenes' goals, in whatever order the log is sawn", () => {
    expect(play(key, cut(1, 2, 3, 4, 5, 6, 7))).toEqual({ posts: [], cuts: [1, 2, 3, 4, 5, 6, 7] });
    expect(play(key, cut(4, 7, 1, 6, 2, 5, 3))).toEqual({ posts: [], cuts: [1, 2, 3, 4, 5, 6, 7] });
    expect(met(key, 1, 2, 3, 4, 5, 6, 7)).toBe(true);
    expect(play(back, cut(1, 2, 3, 4))).toEqual({ posts: [], cuts: [1, 2, 3, 4] });
    expect(met(back, 1, 2, 3, 4)).toBe(true);
    expect(met(answer, 1, 2, 3, 4, 5, 6)).toBe(true);
  });

  test("holds wrong states its scenes reach, none of which meets the goal", () => {
    expect(line.start(key)).toEqual({ posts: [], cuts: [] });
    for (const places of [[], [1, 2, 3, 4, 5, 6], [2, 5]]) {
      expect(met(key, ...places), places.join()).toBe(false);
    }
    for (const places of [[], [1, 2, 3], [1, 2, 3, 4, 5]]) {
      expect(met(back, ...places), places.join()).toBe(false);
    }
  });

  test("refuses a cut at an end of the log and at a line sawn already", () => {
    expect(refused(key, { cut: { at: 0 } })).toBe("end");
    expect(refused(key, { cut: { at: 8 } })).toBe("end");
    const again = line.play(key, play(key, cut(3)), { cut: { at: 3 } }, { version: 1, seed: "0" });
    expect(again).toEqual({ ok: false, reason: "cut" });
  });

  test("takes the riddle's guess among its options", () => {
    const riddle = vector("riddle");
    expect(play(riddle, [{ choose: "n55" }])).toMatchObject({ chosen: "n55" });
  });
});
