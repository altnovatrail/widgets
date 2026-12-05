// The supposition of the gears' ways: the move and its state, what it lays and the first gear that
// breaks the rule, going out from the driver, and the schema that says the same.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { Way } from "./gears.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { formOf } from "./suppose.ts";
import { supposedWaysOf, waysSupposition } from "./ways.ts";

const at = { version: 0, seed: "0" };
const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};
const gearsLine = (gears: Json, places = 6) =>
  read({ line: { places, first: 1, gears }, operations: { turn: {}, suppose: {} } });

const [cw, acw, still] = ["clockwise", "anticlockwise", "still"] as const;
// The fork of the lesson of alternation: six gears, gear 1 clockwise, gear 4 not touching gear 3.
const fork = gearsLine({ driver: 1, way: cw, apart: [3] });
const suppose = (...ways: Way[]): Move => ({ suppose: { ways } });

describe("a supposition of the gears' ways", () => {
  test("is the form of a line of gears, before any other", () => {
    expect(formOf(fork.line)).toBe("ways");
    const things = read({
      line: {
        places: 2,
        things: { red: { bead: "red" } },
        holds: ["red", "?"],
        gears: { driver: 1 },
      },
      operations: { suppose: {} },
    });
    expect(formOf(things.line)).toBe("ways");
  });

  test("keeps the ways supposed last, nothing else changed, and the same again as it is", () => {
    const first = line.play(fork, line.start(fork), suppose(cw, cw, cw, cw, cw, cw), at);
    expect(first).toEqual({
      ok: true,
      state: { posts: [], turns: {}, supposed: { ways: [cw, cw, cw, cw, cw, cw] } },
    });
    if (!first.ok) return;
    expect(line.play(fork, first.state, suppose(cw, cw, cw, cw, cw, cw), at)).toEqual(first);
  });

  test("refuses what names no way for each gear", () => {
    const refusal = (move: Json) => {
      const played = line.play(fork, line.start(fork), move as Move, at);
      return played.ok ? "taken" : played.reason;
    };
    const moves: Json[] = [
      { suppose: { ways: [cw, acw] } },
      { suppose: { ways: [cw, acw, cw, still, still, "back"] } },
      { suppose: { ways: "clockwise" } },
      { suppose: { part: ["red"] } },
      { suppose: { ways: [cw, acw, cw, still, still, still], at: 1 } },
      { suppose: [cw] },
    ];
    for (const move of moves) {
      expect(refusal(move), JSON.stringify(move)).toBe("no-ways");
    }
  });

  test("reads a state from outside the kind, counting none of what names no ways", () => {
    const ways = [cw, acw, cw, still, still, still];
    expect(supposedWaysOf(fork.line, { posts: [], supposed: { ways } })).toEqual(ways);
    for (const supposed of [null, { ways: [cw] }, { ways, x: 1 }, { part: ["red"] }] as Json[]) {
      expect(supposedWaysOf(fork.line, { posts: [], supposed }), JSON.stringify(supposed)).toBe(
        null,
      );
    }
    const beads = read({
      line: { places: 2, things: { red: { bead: "red" } }, holds: ["red", "?"] },
      operations: { suppose: {} },
    });
    expect(supposedWaysOf(beads.line, { posts: [], supposed: { ways: [cw, acw] } })).toBeNull();
  });
});

describe("what a supposition of ways gives", () => {
  test("breaks the fork's options at gear 2, at gear 4 and nowhere", () => {
    const all = waysSupposition(fork.line, [cw, cw, cw, cw, cw, cw]);
    expect(all.laid).toEqual([1, 2, 3, 4, 5, 6].map((place) => ({ place, way: cw })));
    expect(all).toMatchObject({ breaks: 2, wants: acw });
    expect(waysSupposition(fork.line, [cw, acw, cw, acw, cw, acw])).toMatchObject({
      breaks: 4,
      wants: still,
    });
    expect(waysSupposition(fork.line, [cw, acw, cw, still, still, still])).toMatchObject({
      breaks: null,
      wants: null,
    });
  });

  test("goes out from the driver both ways, the nearer gear first, the lower place of two", () => {
    // Gear D on place 4 turns, its way not told; C and E touch it.
    const told = gearsLine({ driver: 4 }).line;
    expect(waysSupposition(told, [acw, cw, acw, cw, acw, cw]).breaks).toBeNull();
    expect(waysSupposition(told, [cw, cw, cw, acw, acw, acw])).toMatchObject({
      breaks: 5,
      wants: cw,
    });
    expect(waysSupposition(told, [cw, cw, acw, acw, acw, acw])).toMatchObject({
      breaks: 3,
      wants: cw,
    });
    expect(waysSupposition(told, [acw, cw, cw, acw, cw, cw]).breaks).toBe(2);
    expect(waysSupposition(told, [acw, cw, acw, cw, acw, acw]).breaks).toBe(6);
  });

  test("breaks at the driver supposed against its way given, or still where none is", () => {
    expect(waysSupposition(fork.line, [acw, cw, acw, still, still, still])).toMatchObject({
      breaks: 1,
      wants: cw,
    });
    const told = gearsLine({ driver: 4 }).line;
    expect(waysSupposition(told, [acw, cw, acw, still, acw, cw])).toMatchObject({
      breaks: 4,
      wants: null,
    });
  });

  test("wants still of a gear past a gap that turns, and a turn of one that touches a turner", () => {
    const apart = gearsLine({ driver: 2, way: acw, apart: [2] }, 4).line;
    expect(waysSupposition(apart, [cw, acw, still, still]).breaks).toBeNull();
    expect(waysSupposition(apart, [still, acw, still, still])).toMatchObject({
      breaks: 1,
      wants: cw,
    });
    expect(waysSupposition(apart, [cw, acw, cw, still])).toMatchObject({ breaks: 3, wants: still });
  });

  test("takes only a way for each gear of a line of gears", () => {
    expect(() => waysSupposition(fork.line, [cw, acw])).toThrow();
    const beads = read({
      line: { places: 2, things: { red: { bead: "red" } }, holds: ["red", "?"] },
      operations: { suppose: {} },
    });
    expect(() => waysSupposition(beads.line, [cw, acw])).toThrow();
  });

  test("is no move the search tries", () => {
    const moves = line.moves(fork, line.start(fork));
    expect(moves.some((move) => Object.hasOwn(move, "suppose"))).toBe(false);
  });
});

describe("the schema of a supposition of ways", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const sceneValid = ajv.compile({ $ref: id });

  test("takes a supposition on a line of gears, and its moves and states", () => {
    const scene = { line: { places: 3, gears: { driver: 1 } }, operations: { suppose: {} } };
    expect(sceneValid(scene)).toBe(true);
    expect(line.read(scene).ok).toBe(true);
    expect(moveValid(suppose(cw, acw, still))).toBe(true);
    expect(stateValid({ posts: [], turns: {}, supposed: { ways: [cw, acw, still] } })).toBe(true);
    for (const move of [
      { suppose: { ways: [] } },
      { suppose: { ways: ["back"] } },
      { suppose: { ways: [cw], part: ["red"] } },
    ]) {
      expect(moveValid(move), JSON.stringify(move)).toBe(false);
    }
    expect(stateValid({ posts: [], supposed: { ways: ["back"] } })).toBe(false);
  });
});
