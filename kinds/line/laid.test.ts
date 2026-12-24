import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";

const kid = (picture: string, name: string) => ({ picture, name });
// The key of grade 3's lesson of ordering: Leo, Sam and Eva a chain, Leo not first, Kit given last.
const kites = {
  places: 6,
  things: {
    kite: { picture: "kite" },
    nia: kid("girl", "Nia"),
    leo: kid("boy", "Leo"),
    sam: kid("boy", "Sam"),
    eva: kid("girl", "Eva"),
    kit: kid("boy", "Kit"),
    untold: { words: "It cannot be told" },
  },
  holds: ["kite", "?", "?", "?", "?", "kit"],
  box: ["eva", "leo", "nia", "sam", "untold"],
  clues: [
    { id: "leo-sam", "just-before": ["leo", "sam"] },
    { id: "sam-eva", "just-before": ["sam", "eva"] },
    { id: "leo-not-first", name: "leo", not: [1] },
  ],
};
const laid = (options: Json, more: Record<string, Json> = {}, operations: Json = { fill: {} }) => ({
  line: { ...kites, ...more },
  operations,
  goal: { laid: options },
});
const chain = laid({ names: ["leo", "sam", "eva"] });

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const errorsOf = (input: unknown) => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
const play = (scene: Scene, moves: readonly Move[]): State => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};
const fill = (place: number, thing: string): Move => ({ fill: { at: place, thing } });
const right = [fill(2, "leo"), fill(3, "sam"), fill(4, "eva")];

describe("the goal of names laid", () => {
  test("is met by those names on their places, in any order, and nothing on another", () => {
    const scene = read(chain);
    const meets = (moves: readonly Move[]) => line.meets(scene, play(scene, moves));
    expect(meets([])).toBe(false);
    expect(meets(right.slice(1))).toBe(false);
    expect(meets(right)).toBe(true);
    expect(meets([...right].reverse())).toBe(true);
    expect(meets([...right, fill(1, "nia")])).toBe(false);
    expect(meets([fill(1, "leo"), fill(2, "sam"), fill(3, "eva")])).toBe(false);
    expect(meets([fill(2, "eva"), fill(3, "sam"), fill(4, "leo")])).toBe(false);
  });

  test("reads nothing of the thing chosen", () => {
    const scene = read(laid({ names: ["nia"] }, {}, { fill: {}, choose: {} }));
    for (const choose of ["nia", "untold"]) {
      expect(line.meets(scene, play(scene, [{ choose }]))).toBe(false);
      expect(line.meets(scene, play(scene, [{ choose }, fill(1, "nia")]))).toBe(true);
    }
  });

  test("asks the fewest moves that lay them, in the order of the names either way", () => {
    expect(proofJson(prove(line, chain, "0"))).toMatchObject({ key: 3 });
    expect(proofJson(prove(line, laid({ names: ["eva", "leo"] }), "0"))).toMatchObject({ key: 2 });
  });

  test("lays a name of a queue whose other names the clues leave open", () => {
    const open = laid({ names: ["leo"] }, { clues: [{ id: "leo", name: "leo", at: [3] }] });
    expect(proofJson(prove(line, open, "0"))).toMatchObject({ key: 1 });
  });

  test("names what it cannot ask", () => {
    expect(errorsOf(laid({}))).toEqual([
      { path: "/goal/laid", message: 'the member "names" is missing' },
    ]);
    expect(errorsOf(laid({ names: [] }))).toEqual([
      { path: "/goal/laid/names", message: "an array of at least 1 items" },
    ]);
    const hidden = 'a name hidden on a "?"';
    expect(errorsOf(laid({ names: ["kit", "kite", "untold", 7, "leo", "leo"] }))).toEqual([
      ...[0, 1, 2, 3].map((i) => ({ path: `/goal/laid/names/${i}`, message: hidden })),
      { path: "/goal/laid/names/5", message: "a name asked twice" },
    ]);
    const open = { clues: [{ id: "leo-sam", "just-before": ["leo", "sam"] }] };
    const never = { clues: [{ id: "leo-last", name: "leo", at: [5] }] };
    for (const clues of [open, never]) {
      expect(errorsOf(laid({ names: ["leo"] }, clues))).toEqual([
        { path: "/goal/laid/names/0", message: "a name the clues leave one place" },
      ]);
    }
    const { clues: _clues, ...bare } = { ...kites, box: ["leo", "sam", "untold"] };
    expect(errorsOf({ line: bare, operations: {}, goal: { laid: { names: ["leo"] } } })).toEqual([
      {
        path: "/goal/laid",
        message: 'one "?" on the line for each name among the options that no place holds: 4 for 2',
      },
    ]);
  });
});

describe("the schema of names laid", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const valid = ajv.compile({ $ref: schemaId(registry.version) });

  // A scene, whether the schema takes it, and whether the kind reads it.
  test.each([
    ["the chain", chain, true, true],
    ["no name", laid({ names: [] }), false, false],
    ["a name twice", laid({ names: ["leo", "leo"] }), false, false],
    ["a member more", laid({ names: ["leo"], who: 1 }), false, false],
    ["a name given on a place", laid({ names: ["kit"] }), true, false],
  ])("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(valid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });
});
