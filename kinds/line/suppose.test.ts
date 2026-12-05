import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { supposedOf, supposition } from "./suppose.ts";
import { ASKED } from "./things.ts";

const at = { version: 0, seed: "0" };
const beads = { red: { bead: "red" }, blue: { bead: "blue" }, yellow: { bead: "yellow" } };

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

// The fork of the lesson of patterns: a necklace of eight read clockwise from the top.
const necklace = read({
  line: {
    places: 8,
    first: 1,
    closed: true,
    things: beads,
    holds: ["red", "blue", "yellow", "yellow", "red", "blue", "yellow", ASKED],
    box: ["red", "blue", "yellow"],
  },
  operations: { fill: {}, suppose: {} },
});
const suppose = (...part: string[]): Move => ({ suppose: { part } });

const play = (scene: Scene, moves: readonly Move[]): State => {
  let state = line.start(scene);
  for (const move of moves) {
    const played = line.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};

const refusal = (move: Json) => {
  const played = line.play(necklace, line.start(necklace), move as Move, at);
  return played.ok ? "taken" : played.reason;
};

describe("a supposition", () => {
  test("starts as none, and keeps the part supposed last, nothing else changed", () => {
    expect(line.start(necklace)).toEqual({ posts: [], filled: {}, supposed: null });
    const filled = play(necklace, [{ fill: { at: 8, thing: "red" } }]);
    expect(play(necklace, [{ fill: { at: 8, thing: "red" } }, suppose("red", "blue")])).toEqual({
      ...filled,
      supposed: { part: ["red", "blue"] },
    });
    expect(play(necklace, [suppose("red", "blue"), suppose("red", "blue", "yellow")])).toEqual({
      posts: [],
      filled: {},
      supposed: { part: ["red", "blue", "yellow"] },
    });
  });

  test("leaves the state as it is where the same part is supposed again", () => {
    const state = play(necklace, [suppose("red", "blue")]);
    const again = line.play(necklace, state, suppose("red", "blue"), at);
    expect(again).toEqual({ ok: true, state });
  });

  test("refuses what names no part of 1 to 4 things, and a thing the line lacks", () => {
    expect(refusal({ suppose: { part: [] } })).toBe("no-part");
    expect(refusal({ suppose: { part: ["red", "red", "red", "red", "red"] } })).toBe("no-part");
    expect(refusal({ suppose: { part: "red" } })).toBe("no-part");
    expect(refusal({ suppose: { part: [1] } })).toBe("no-part");
    expect(refusal({ suppose: { part: ["red"], at: 1 } })).toBe("no-part");
    expect(refusal({ suppose: ["red"] })).toBe("no-part");
    expect(refusal({ suppose: { part: ["red", "green"] } })).toBe("no-thing");
  });

  test("is no move the search tries", () => {
    const moves = line.moves(necklace, line.start(necklace));
    expect(moves.some((move) => Object.hasOwn(move, "suppose"))).toBe(false);
  });

  test("needs things the line gives on its places", () => {
    const errors = (lineOf: unknown) => {
      const r = line.read({ line: lineOf, operations: { suppose: {} } });
      return r.ok ? [] : r.errors;
    };
    const message = "things the line gives on its places, against which a part is supposed";
    expect(errors({ places: 3, things: beads })).toEqual([
      { path: "/operations/suppose", message },
    ]);
    expect(errors({ places: 2, things: beads, holds: [ASKED, null] })).toEqual([
      { path: "/operations/suppose", message },
    ]);
    expect(errors({ places: 2, things: beads, holds: [ASKED, "red"] })).toEqual([]);
    expect(line.read({ line: { places: 2 }, operations: { suppose: { part: [] } } }).ok).toBe(
      false,
    );
  });

  test("is refused beside a goal, since the search lists none of its moves", () => {
    const scene = {
      line: {
        places: 5,
        things: beads,
        holds: ["red", "blue", "red", "blue", ASKED],
        box: ["red"],
      },
      operations: { fill: {}, suppose: {} },
      goal: { pattern: { ask: "thing" } },
    };
    const r = line.read(scene);
    expect(r.ok ? [] : r.errors).toEqual([
      {
        path: "/operations/suppose",
        message:
          "an operation the search lists no move of, which a scene with a goal may not allow",
      },
    ]);
    expect(line.read({ ...scene, operations: { fill: {} } }).ok).toBe(true);
  });

  test("reads a state from outside the kind, counting none of what names no part", () => {
    const l = necklace.line;
    expect(supposedOf(l, { posts: [], supposed: { part: ["blue"] } })).toEqual(["blue"]);
    const states: readonly Json[] = [
      null,
      "red",
      { part: [] },
      { part: ["green"] },
      { part: ["red"], x: 1 },
    ];
    for (const supposed of states)
      expect(supposedOf(l, { posts: [], supposed }), JSON.stringify(supposed)).toBeNull();
    expect(supposedOf(l, { posts: [] })).toBeNull();
  });
});

describe("what a supposition gives", () => {
  const l = necklace.line;
  const laid = (part: string[]) => supposition(l, part);

  test("breaks at the first place whose given thing differs, as each wrong option of the fork", () => {
    expect(laid(["red", "blue"])).toEqual({
      laid: [
        { place: 1, thing: "red" },
        { place: 2, thing: "blue" },
        { place: 3, thing: "red" },
      ],
      breaks: 3,
      puts: "red",
    });
    expect(laid(["red", "blue", "yellow"])).toMatchObject({ breaks: 4, puts: "red" });
  });

  test("goes round to the place to fill where every given thing agrees, laying nothing there", () => {
    const right = laid(["red", "blue", "yellow", "yellow"]);
    expect(right.breaks).toBeNull();
    expect(right.puts).toBeNull();
    expect(right.laid.map(({ place }) => place)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(right.laid.at(-1)).toEqual({ place: 7, thing: "yellow" });
  });

  test("skips the places to fill on an open row, and counts the part from the line's first place", () => {
    const row = read({
      line: { places: 5, first: 3, things: beads, holds: [ASKED, "blue", null, "blue", "red"] },
      operations: { suppose: {} },
    }).line;
    expect(supposition(row, ["red", "blue"])).toEqual({
      laid: [
        { place: 4, thing: "blue" },
        { place: 6, thing: "blue" },
        { place: 7, thing: "red" },
      ],
      breaks: null,
      puts: null,
    });
    expect(supposition(row, ["blue"]).breaks).toBe(7);
  });

  test("goes on round a ring past its first place, so a part the ring cannot hold breaks at the join", () => {
    const ring = (holds: readonly (string | null)[]) =>
      read({
        line: { places: holds.length, first: 1, closed: true, things: beads, holds },
        operations: { suppose: {} },
      }).line;
    const seven = supposition(ring(["red", "blue", "red", "blue", "red", "blue", ASKED]), [
      "red",
      "blue",
    ]);
    expect(seven.laid).toHaveLength(6);
    expect(seven).toMatchObject({ breaks: 1, puts: "blue" });
    const six = ring(["red", "blue", "red", "blue", "red", "blue"]);
    expect(supposition(six, ["red", "blue", "red", "blue"])).toMatchObject({
      breaks: null,
      puts: null,
    });
    expect(supposition(six, ["red", "blue", "red"])).toMatchObject({ breaks: 4, puts: "red" });
  });
});

describe("the schema of a supposition", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const sceneValid = ajv.compile({ $ref: id });

  test("takes the moves and states the rules make, and no other", () => {
    const given = { places: 2, things: beads, holds: ["red", ASKED], box: ["red"] };
    expect(sceneValid({ line: given, operations: { suppose: {} } })).toBe(true);
    expect(sceneValid({ line: given, operations: { suppose: { part: [] } } })).toBe(false);
    // What the reading refuses of the rest of the scene, the schema says too.
    expect(sceneValid({ line: { places: 2 }, operations: { suppose: {} } })).toBe(false);
    expect(
      sceneValid({ line: { ...given, holds: [ASKED, null] }, operations: { suppose: {} } }),
    ).toBe(false);
    const goal = { pattern: { ask: "thing" } };
    expect(sceneValid({ line: given, operations: { fill: {} }, goal })).toBe(true);
    expect(sceneValid({ line: given, operations: { fill: {}, suppose: {} }, goal })).toBe(false);
    expect(moveValid(suppose("red", "blue", "yellow", "yellow"))).toBe(true);
    expect(stateValid(play(necklace, [suppose("red", "blue")]))).toBe(true);
    expect(stateValid(line.start(necklace))).toBe(true);
    for (const move of [
      { suppose: { part: [] } },
      { suppose: { part: ["a", "b", "c", "d", "e"] } },
      { suppose: { part: ["Red"] } },
      { suppose: { part: ["red"], at: 1 } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ posts: [], supposed: { part: ["red"], at: 1 } })).toBe(false);
    expect(stateValid({ posts: [], supposed: "red" })).toBe(false);
  });
});
