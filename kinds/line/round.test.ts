// A ring: what the scene draws of it beyond its places, the goals that ask who is opposite, next,
// landed on, counted out or moved by a turn, the places crossed out, and the clues of names round
// it. A refused scene is refused by the schema too, but for what it says a schema cannot.
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json, SceneError } from "../../cores/kind.ts";
import { proofJson, prove } from "../../cores/search.ts";
import { clueHeld } from "./clues.ts";
import { crossedOf, maxCrossed } from "./cross.ts";
import { line } from "./index.ts";
import { type Jumper, jumpsMade } from "./jump.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { registry } from "./registry.ts";
import { maxChords, maxShown, maxTurned } from "./ring.ts";
import { leaving, type RoundOptions } from "./round.ts";
import { lineSchema, schemaId } from "./schema.ts";

type Members = Record<string, Json>;

const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
ajv.addSchema(lineSchema(registry));
const valid = ajv.compile({ $ref: schemaId(registry.version) });

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  expect(valid(input)).toBe(true);
  return r.scene;
};
const errorsOf = (input: unknown): readonly SceneError[] => {
  const r = line.read(input);
  return r.ok ? [] : r.errors;
};
/** The one error of a scene, by its path and message; `schema` whether the schema refuses it too. */
const fault = (input: unknown, schema = true): [string, string] | undefined => {
  const [error, ...more] = errorsOf(input);
  expect(more).toEqual([]);
  expect(valid(input)).toBe(!schema);
  return error === undefined ? undefined : [error.path, error.message];
};

const cards = (...numbers: number[]) =>
  Object.fromEntries(numbers.map((card) => [`c${card}`, { card }]));
const animals = Object.fromEntries(
  ["cat", "dog", "owl", "pig", "koala", "monkey"].map((picture) => [picture, { picture }]),
);
const six = Object.keys(animals);

/** A ring of places numbered from 1, its options the cards of numbers, asked a goal. */
const ring = (places: number, goal: Json | undefined, more: Members = {}, play: Json = {}) => ({
  line: { places, first: 1, closed: true, ...more },
  operations: play,
  ...(goal === undefined ? {} : { goal }),
});
/** A ring of the six animals, each place holding one, the row of options holding the ones named. */
const party = (goal: Json, box: readonly string[] = six, more: Members = {}) =>
  ring(6, goal, { things: animals, holds: six, box: [...box], ...more }, { choose: {} });

const goalOf = (scene: Scene): RoundOptions => scene.goal?.options as RoundOptions;
const answer = (input: unknown) => goalOf(read(input)).answer;
const start = (scene: Scene): State => line.start(scene);
const play = (scene: Scene, ...moves: Move[]): State =>
  moves.reduce((state, move) => {
    const played = line.play(scene, state, move, { version: 0, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, start(scene));
const met = (scene: Scene, state: State): boolean =>
  scene.goal?.goal.meets(scene.line, scene.goal.options, state) ?? false;

describe("the place opposite", () => {
  test("is half the ring on, past the last place the first, or the thing on it", () => {
    expect(answer(ring(12, { opposite: { of: 9 } }))).toEqual({ place: 3 });
    expect(answer(ring(12, { opposite: { of: 3, ask: "place" } }))).toEqual({ place: 9 });
    expect(answer(party({ opposite: { of: 3, ask: "thing" } }))).toEqual({
      place: 6,
      thing: "monkey",
    });
    expect(goalOf(read(ring(12, { opposite: { of: 9 } }))).witness).toEqual({
      half: 6,
      across: [9, 3],
    });
  });

  test("tells the ring's places by two opposite ones, whichever stands first", () => {
    for (const pair of [
      [7, 25],
      [25, 7],
    ]) {
      expect(answer(ring(36, { opposite: { pair } }))).toEqual({ count: 36 });
    }
  });

  test("is met by the card of the number, or by the thing, chosen", () => {
    const more = { things: cards(2, 3, 4, 12), box: ["c2", "c3", "c4", "c12"] };
    const seats = read(ring(12, { opposite: { of: 9 } }, more, { choose: {} }));
    expect(met(seats, start(seats))).toBe(false);
    expect(met(seats, play(seats, { choose: "c4" }))).toBe(false);
    expect(met(seats, play(seats, { choose: "c3" }))).toBe(true);
    const count = read(ring(12, { opposite: { pair: [1, 7] } }, more, { choose: {} }));
    expect(met(count, play(count, { choose: "c12" }))).toBe(true);
    const toys = read(party({ opposite: { of: 1, ask: "thing" } }));
    expect(met(toys, play(toys, { choose: "pig" }))).toBe(true);
    expect(met(toys, play(toys, { choose: "owl" }))).toBe(false);
  });

  test("proves its answer with its witness", () => {
    const toys = party({ opposite: { of: 1, ask: "thing" } });
    expect(proofJson(prove(line, toys, "0"))).toMatchObject({ key: ["box-pig"] });
    const seats = ring(12, { opposite: { of: 9 } });
    expect(proofJson(prove(line, seats, "0"))).toMatchObject({
      key: 3,
      witness: { half: 6, across: [9, 3] },
    });
  });

  test("is refused on an odd ring, an open line, by two askings and by places not opposite", () => {
    const at = "/goal/opposite";
    const odd = "a ring of an even count of places, which has opposite ones";
    expect(fault(ring(9, { opposite: { of: 2 } }), false)).toEqual([at, odd]);
    const open = { line: { places: 6 }, operations: {}, goal: { opposite: { of: 2 } } };
    expect(fault(open, false)).toEqual([at, "a goal of a ring, a closed line"]);
    const asking = 'what the goal asks: the place opposite "of" one, or the places of a "pair"';
    const goals: Json[] = [{}, { of: 1, pair: [1, 4] }, { pair: [1, 4], ask: "place" }];
    for (const goal of goals) {
      expect(fault(ring(6, { opposite: goal }))).toEqual([at, asking]);
    }
    const apart = "two opposite places, half the ring's 6 places apart";
    expect(fault(ring(6, { opposite: { pair: [1, 3] } }), false)).toEqual([`${at}/pair`, apart]);
    expect(fault(ring(6, { opposite: { pair: [2, 2] } }))).toEqual([`${at}/pair`, apart]);
    expect(errorsOf(ring(6, { opposite: { pair: [1] } }))).toHaveLength(1);
    expect(errorsOf(ring(6, { opposite: { of: 7 } }))).toHaveLength(1);
  });

  test("asks a thing only where the ring gives one the row of options holds", () => {
    const at = "/goal/opposite/ask";
    const message =
      "a thing the ring gives on the place that answers, 4, and the row of options holds";
    const goal = { opposite: { of: 1, ask: "thing" } };
    expect(fault(party(goal, ["cat", "owl"]), false)).toEqual([at, message]);
    const holds = ["cat", "dog", "owl", null, "koala", "monkey"];
    expect(fault(party(goal, six, { holds }), false)).toEqual([at, message]);
    expect(fault(ring(6, { opposite: { of: 1, ask: "name" } }))).toEqual([
      at,
      "one of place, thing",
    ]);
  });
});

describe("the place next to one", () => {
  test("goes round past the last place, clockwise and back", () => {
    expect(answer(ring(9, { next_to: { of: 9, way: "clockwise" } }))).toEqual({ place: 1 });
    expect(answer(ring(9, { next_to: { of: 1, way: "anticlockwise" } }))).toEqual({ place: 9 });
    const beside = party({ next_to: { of: 6, way: "clockwise", ask: "thing" } });
    expect(answer(beside)).toEqual({ place: 1, thing: "cat" });
  });

  test("is refused with no way, with another, and with no place", () => {
    expect(fault(ring(9, { next_to: { of: 1, way: "left" } }))).toEqual([
      "/goal/next_to/way",
      "one of clockwise, anticlockwise",
    ]);
    expect(errorsOf(ring(9, { next_to: { of: 1 } }))).toHaveLength(1);
    expect(errorsOf(ring(9, { next_to: { of: 12, way: "clockwise" } }))).toHaveLength(1);
    const lone = party({ next_to: { of: 1, way: "clockwise", ask: "thing" } }, ["cat"]);
    expect(errorsOf(lone)).toHaveLength(1);
  });
});

describe("where a jumper lands", () => {
  const hops = { from: 7, step: 2, jumps: 3 };

  test("counts the places after the one it leaves, round past the last", () => {
    const scene = read(ring(9, { lands: hops }));
    expect(goalOf(scene)).toMatchObject({
      answer: { place: 4 },
      witness: { landed: [9, 2, 4] },
      given: { from: 7, way: "clockwise", step: 2 },
    });
    expect(answer(ring(9, { lands: { ...hops, way: "anticlockwise" } }))).toEqual({ place: 1 });
    expect(answer(party({ lands: { from: 1, step: 4, jumps: 2, ask: "thing" } }))).toEqual({
      place: 3,
      thing: "owl",
    });
  });

  test("is met by the jumper of the scene on the place, but never where it starts there", () => {
    const jump = { jump: { from: 7, step: 2 } };
    const scene = read(ring(9, { lands: hops }, {}, jump));
    expect(met(scene, play(scene, { jump: "forward" }, { jump: "forward" }))).toBe(false);
    const landed = play(scene, { jump: "forward" }, { jump: "forward" }, { jump: "forward" });
    expect(met(scene, landed)).toBe(true);
    // Five jumps of 2 round 5 places come home: the jumper stands there before it jumps.
    const home = read(
      ring(5, { lands: { from: 1, step: 2, jumps: 5 } }, {}, { jump: { from: 1, step: 2 } }),
    );
    expect(met(home, start(home))).toBe(false);
  });

  test("is refused beside a jumper that starts elsewhere or jumps by another step", () => {
    const jumping = (jump: Members) => ring(9, { lands: hops }, {}, { jump });
    expect(fault(jumping({ from: 4, step: 2 }), false)).toEqual([
      "/operations/jump/from",
      "the from of the goal lands, 7, whose jumps it makes",
    ]);
    expect(fault(jumping({ from: 7, step: 1 }), false)).toEqual([
      "/operations/jump/step",
      "the step of the goal lands, 2, whose jumps it makes",
    ]);
  });

  test("is refused by a step round the whole ring, no jump, too many, and a wrong way", () => {
    const wrong: Members[] = [
      { step: 9 },
      { step: 0 },
      { jumps: 0 },
      { jumps: 10001 },
      { way: "up" },
    ];
    for (const bad of wrong) {
      expect(errorsOf(ring(9, { lands: { ...hops, ...bad } }))).toHaveLength(1);
    }
    expect(errorsOf(ring(9, { lands: { from: 7 } })).length).toBeGreaterThan(0);
    expect(
      errorsOf(party({ lands: { from: 1, step: 1, jumps: 1, ask: "thing" } }, ["cat"])),
    ).toHaveLength(1);
  });
});

describe("the jumps a jumper has made", () => {
  const jumping = (jump: Members, places = 10): Members =>
    ring(places, undefined, {}, { jump: { from: 9, step: 1, trail: true, ...jump } });
  const made = (input: Json, at: number) => {
    const scene = read(input);
    return jumpsMade(scene.line, scene.operations[0]?.options as Jumper, at);
  };

  test("are told round a ring from its start and where it stands, a time round as none", () => {
    expect(made(jumping({}), 3)).toEqual([10, 1, 2, 3]);
    expect(made(jumping({}), 9)).toEqual([]);
    expect(made(jumping({ from: 6, step: 3 }, 11), 7)).toEqual([9, 1, 4, 7]);
    // Jumps of 2 round 10 places never come to a place the other way about.
    expect(made(jumping({ step: 2 }), 2)).toEqual([]);
    // On an open line they stop at its end.
    expect(made({ line: { places: 5 }, operations: { jump: { from: 1, step: 2 } } }, 2)).toEqual(
      [],
    );
  });

  test("are drawn round a ring alone, of a jumper that never jumps back", () => {
    const message = "the jumps drawn round a ring, of a jumper that never jumps back";
    expect(fault(jumping({ back: true }))).toEqual(["/operations/jump/trail", message]);
    const open = { line: { places: 9 }, operations: { jump: { from: 2, step: 1, trail: true } } };
    expect(fault(open)).toEqual(["/operations/jump/trail", message]);
    expect(fault(jumping({ trail: 1 }))).toEqual(["/operations/jump/trail", "true or false"]);
    expect(read(jumping({ trail: false, back: true })).operations[0]?.options).toMatchObject({
      trail: false,
    });
  });

  test("are several of one move, forward in a row, never as many as the places", () => {
    const scene = read(jumping({}));
    const play = (times: Json) =>
      line.play(scene, line.start(scene), { jump: times }, { version: 0, seed: "0" });
    expect(play({ times: 5 })).toMatchObject({ ok: true, state: { at: 4 } });
    expect(play({ times: 9 })).toMatchObject({ ok: true, state: { at: 8 } });
    const wrongs: Json[] = [{ times: 10 }, { times: 0 }, { times: "5" }, { times: 2, on: 1 }, {}];
    for (const wrong of [...wrongs, 5]) {
      expect(play(wrong), JSON.stringify(wrong)).toEqual({ ok: false, reason: "not-a-jump" });
    }
    // Drawn, they never bring the jumper to its start again, where it would seem to have made fewer.
    const from = (jump: Members, at: number, times: number, places = 10) => {
      const ringed = read(jumping(jump, places));
      const state = { ...line.start(ringed), at };
      return line.play(ringed, state, { jump: { times } }, { version: 0, seed: "0" });
    };
    expect(from({}, 6, 2)).toMatchObject({ ok: true, state: { at: 8 } });
    expect(from({}, 6, 3)).toEqual({ ok: false, reason: "not-a-jump" });
    expect(from({ from: 1, step: 2 }, 1, 2, 6)).toMatchObject({ ok: true, state: { at: 5 } });
    expect(from({ from: 1, step: 2 }, 1, 5, 6)).toEqual({ ok: false, reason: "not-a-jump" });
    expect(from({ from: 1, step: 2, trail: false }, 1, 5, 6)).toMatchObject({ state: { at: 5 } });
    // The search tries one jump alone.
    expect(line.moves(scene, line.start(scene))).toEqual([{ jump: "forward" }]);
    const open = read({ line: { places: 5 }, operations: { jump: { from: 1, step: 2 } } });
    const off = line.play(
      open,
      line.start(open),
      { jump: { times: 2 } },
      { version: 0, seed: "0" },
    );
    expect(off).toEqual({ ok: false, reason: "off-line" });
  });
});

describe("who leaves a circle counted out", () => {
  const eight = ring(8, { counted_out: { from: 1, step: 3 } }, {}, { cross_out: {} });

  test("leaves by the count over those still in, the start said one, either way round", () => {
    const scene = read(eight);
    expect(leaving(scene.line, 1, 3, "clockwise")).toEqual([3, 6, 1, 5, 2, 8, 4, 7]);
    expect(leaving(scene.line, 1, 3, "anticlockwise")).toEqual([7, 4, 1, 5, 8, 2, 6, 3]);
    expect(goalOf(scene).answer).toEqual({ place: 7 });
    expect(answer(ring(8, { counted_out: { from: 1, step: 3, nth: 4 } }))).toEqual({ place: 5 });
    expect(answer(ring(8, { counted_out: { from: 1, step: 3, way: "anticlockwise" } }))).toEqual({
      place: 3,
    });
  });

  test("is met by the places crossed out in any order, the last left never among them", () => {
    const cross = (...places: number[]): Move[] => places.map((at) => ({ cross_out: { at } }));
    const scene = read(eight);
    expect(met(scene, play(scene, ...cross(3, 6, 1, 5, 2, 8)))).toBe(false);
    expect(met(scene, play(scene, ...cross(8, 6, 1, 5, 2, 3, 4)))).toBe(true);
    expect(met(scene, play(scene, ...cross(8, 6, 1, 5, 2, 3, 7)))).toBe(false);
    const third = read(
      ring(8, { counted_out: { from: 1, step: 3, nth: 2 } }, {}, { cross_out: {} }),
    );
    expect(met(third, play(third, ...cross(3)))).toBe(false);
    expect(met(third, play(third, ...cross(6, 3)))).toBe(true);
  });

  test("is refused by a step of one, as many to leave as places, and a wrong way", () => {
    const goal = { from: 1, step: 3 };
    const wrong: Members[] = [{ step: 1 }, { nth: 8 }, { nth: 0 }, { way: "round" }, { from: 9 }];
    for (const bad of wrong) {
      expect(errorsOf(ring(8, { counted_out: { ...goal, ...bad } }))).toHaveLength(1);
    }
    expect(errorsOf(ring(8, { counted_out: {} })).length).toBeGreaterThan(0);
    const asked = party({ counted_out: { from: 1, step: 2, ask: "thing" } }, ["cat"]);
    expect(errorsOf(asked)).toHaveLength(1);
  });
});

describe("a place crossed out", () => {
  test("is crossed by a move and let in again by the same one, the places ascending", () => {
    const scene = read(ring(5, undefined, {}, { cross_out: {} }));
    expect(crossedOf(scene.line, start(scene))).toEqual([]);
    const two = play(scene, { cross_out: { at: 4 } }, { cross_out: { at: 2 } });
    expect(two.out).toEqual([2, 4]);
    expect(play(scene, { cross_out: { at: 4 } }, { cross_out: { at: 4 } }).out).toEqual([]);
    expect(line.play(scene, two, { cross_out: { at: 6 } }, { version: 2, seed: "0" })).toEqual({
      ok: false,
      reason: "no-place",
    });
    expect(line.moves(scene, two)).toHaveLength(5);
  });

  test("is a ring's of few places, with no parameters", () => {
    const at = "/operations/cross_out";
    const few = `a ring of at most ${maxCrossed} places`;
    expect(fault(ring(maxCrossed + 1, undefined, {}, { cross_out: {} }))).toEqual([at, few]);
    expect(fault({ line: { places: 5 }, operations: { cross_out: {} } })).toEqual([at, few]);
    expect(errorsOf(ring(5, undefined, {}, { cross_out: { at: 1 } }))).toHaveLength(1);
    expect(valid(ring(5, undefined, {}, { cross_out: { at: 1 } }))).toBe(false);
  });
});

describe("a ring after its turn", () => {
  const turned = (after: Json, more: Members = {}, box: readonly string[] = six) =>
    party({ turned: {} }, box, { after, ...more });

  test("moves every thing on by the turn the things told agree on", () => {
    const scene = read(turned(["?", null, null, "dog", null, null]));
    expect(goalOf(scene)).toMatchObject({
      answer: { place: null, thing: "koala" },
      witness: { turn: [2] },
    });
    expect(met(scene, play(scene, { choose: "koala" }))).toBe(true);
    expect(met(scene, play(scene, { choose: "dog" }))).toBe(false);
  });

  test("takes two turns that put the same thing on the place asked", () => {
    const holds = ["cat", "dog", "cat", "dog", "cat", "dog"];
    const both = read(turned(["?", "dog", null, null, null, null], { holds }, ["cat", "dog"]));
    expect(goalOf(both).witness).toEqual({ turn: [0, 2, 4] });
  });

  test("is refused where no turn fits, two disagree, and the options lack the thing", () => {
    const at = "/goal/turned";
    expect(fault(turned(["?", "cat", "owl", null, null, null]), false)).toEqual([
      at,
      "things after the turn that one turn of the ring puts there",
    ]);
    const two = { holds: ["cat", "cat", "owl", "pig", "koala", "monkey"] };
    for (const [after, more] of [
      [["?", "cat", null, null, null, null], two],
      [["?", null, null, null, null, null], {}],
    ] as const) {
      expect(fault(turned([...after], more), false)).toEqual([
        at,
        'things after the turn that tell the one thing on the "?"',
      ]);
    }
    expect(fault(turned(["?", null, null, "dog", null, null], {}, ["cat"]), false)).toEqual([
      at,
      'the row of options, holding the thing the turn puts on the "?"',
    ]);
    const none = 'a ring drawn again after its turn, one place of it the "?"';
    expect(fault(party({ turned: {} }), false)).toEqual([at, none]);
    expect(fault(turned([null, "cat", null, null, null, null]), false)).toEqual([at, none]);
    const open = { ...party({ turned: {} }), line: { places: 3 }, operations: {} };
    expect(fault(open, false)).toEqual([at, "a goal of a ring, a closed line"]);
  });

  test("is a ring of things alone, one item a place, one place asked", () => {
    const at = "/line/after";
    const some = ["?", null, null, "dog", null, null];
    expect(fault(turned([...some, null]), false)?.[0]).toBe(at);
    expect(fault(turned(["?", "?", null, "dog", null, null]), false)?.[1]).toBe(
      'one "?" at most after the turn',
    );
    expect(errorsOf(turned(["zebra", null, null, null, null, null]))[0]?.path).toBe(`${at}/0`);
    const bare = ring(4, undefined, { things: animals, after: [null, "cat", null, null] });
    expect(fault(bare)).toEqual([at, "a ring that holds things before its turn"]);
    const long = Array.from({ length: maxTurned + 1 }, () => "cat");
    const wide = { things: animals, holds: long, after: long };
    expect(fault(ring(maxTurned + 1, undefined, wide))?.[0]).toBe(at);
    const posts = { things: animals, holds: six, after: some, posts: [1] };
    expect(errorsOf(ring(6, undefined, posts)).map((error) => error.path)).toContain(at);
    expect(valid(ring(6, undefined, posts))).toBe(false);
    const filled = { ...party({ turned: {} }, six, { after: some }) };
    expect(fault({ ...filled, operations: { choose: {}, fill: {} } })).toEqual([
      "/operations/fill",
      "choose alone, on an unseen ring or one drawn again after its turn",
    ]);
  });
});

describe("an unseen ring", () => {
  const lake = (
    show: Json,
    more: Members = {},
    goal: Json = { opposite: { of: 22 } },
    play: Json = {},
  ) => ring(30, goal, { unseen: { show }, ...more }, play);

  test("shows the places it names, and answers with one it does not", () => {
    const scene = read(lake([22, 1]));
    expect(scene.line.unseen).toEqual([1, 22]);
    expect(goalOf(scene).answer).toEqual({ place: 7 });
  });

  test("is refused by a place twice, past its last, a thing or a goal on one it does not show", () => {
    const show = "/line/unseen/show";
    expect(fault(lake([1, 1, 22]))).toEqual([`${show}/1`, "a place named twice"]);
    expect(fault(lake([1, 22, 31]), false)?.[0]).toBe(`${show}/2`);
    expect(errorsOf(lake([]))).toHaveLength(1);
    expect(errorsOf(lake(Array.from({ length: maxShown + 1 }, (_, i) => 16 + i)))).toHaveLength(1);
    expect(errorsOf(ring(30, undefined, { unseen: true }))).toHaveLength(1);
    expect(fault(lake([1, 2]), false)).toEqual([
      "/goal/opposite/of",
      "a place the unseen ring shows",
    ]);
    const holds = Array.from({ length: 30 }, (_, i) => (i === 4 ? "cat" : null));
    expect(fault(lake([1, 22], { things: animals, holds }), false)?.[0]).toBe("/line/holds");
    expect(fault(lake([1, 22], { posts: [1] }))?.[0]).toBe("/line/unseen");
    expect(fault(lake([1, 22], {}, { opposite: { of: 22 } }, { post: {} }))?.[0]).toBe(
      "/operations/post",
    );
  });
});

describe("a line through a ring's middle", () => {
  test("joins two opposite places, in either order", () => {
    const scene = read(
      ring(10, undefined, {
        chords: [
          [6, 1],
          [2, 7],
        ],
      }),
    );
    expect(scene.line.chords).toEqual([
      [1, 6],
      [2, 7],
    ]);
  });

  test("is refused off the middle, twice, past the most, and to a place not shown", () => {
    const chords = (...lines: number[][]) => ring(10, undefined, { chords: lines });
    expect(fault(chords([1, 5]), false)?.[1]).toBe(
      "two opposite places, half the ring's places apart",
    );
    expect(fault(chords([1, 6], [6, 1]), false)?.[1]).toBe("a line of two places named twice");
    expect(errorsOf(chords([1]))).toHaveLength(1);
    const star = Array.from({ length: maxChords + 1 }, (_, i) => [i + 1, i + 9]);
    expect(errorsOf(ring(16, undefined, { chords: star }))).toHaveLength(1);
    const unseen = { unseen: { show: [1, 2] }, chords: [[1, 6]] };
    expect(fault(ring(10, undefined, unseen), false)?.[1]).toBe("two places the unseen ring shows");
  });

  test("and every other member of a ring is a round ring's alone", () => {
    const own = { unseen: { show: [1] }, chords: [[1, 3]], after: [null, null, null, null] };
    for (const [member, value] of Object.entries(own)) {
      const message = `${member} only of a round ring, a closed line with no sides`;
      const open = { line: { places: 4, first: 1, [member]: value }, operations: {} };
      expect(errorsOf(open)).toEqual([{ path: `/line/${member}`, message }]);
      expect(errorsOf(ring(4, undefined, { sides: [1, 1, 1, 1], [member]: value }))).toEqual([
        { path: `/line/${member}`, message },
      ]);
      expect(valid(ring(4, undefined, { sides: [1, 1, 1, 1], [member]: value }))).toBe(false);
    }
  });
});

describe("names round a ring", () => {
  const kid = (name: string) => ({ picture: "girl", name });
  const things = { ann: kid("Ann"), bea: kid("Bea"), cat: kid("Cat"), dot: kid("Dot") };
  const table = (clues: Json, holds: Json = ["ann", null, "?", null], more: Members = {}) =>
    ring(
      4,
      { order: { who: 3 } },
      { things, holds, box: ["bea", "cat", "dot"], clues, ...more },
      { choose: {} },
    );
  const opposite = { id: "opposite", opposite: ["cat", "ann"] };

  test("sit on its empty places too, and a clue tells who is on the one asked", () => {
    const scene = read(table([opposite]));
    expect(met(scene, play(scene, { choose: "cat" }))).toBe(true);
    expect(met(scene, play(scene, { choose: "bea" }))).toBe(false);
    // The queue supposed names every place hidden.
    const { line: seated } = table([opposite]);
    const tried = read({ line: seated, operations: { suppose: {} } });
    expect(play(tried, { suppose: { queue: ["bea", "cat", "dot"] } }).supposed).toEqual({
      queue: ["bea", "cat", "dot"],
    });
  });

  test("tell by every form of a pair, the last place next to the first", () => {
    const who = (...clues: Json[]) => {
      const scene = read(table(clues));
      return ["bea", "cat", "dot"].filter((id) => met(scene, play(scene, { choose: id })));
    };
    expect(
      who({ id: "a", "just-before": ["dot", "ann"] }, { id: "b", "just-before": ["ann", "bea"] }),
    ).toEqual(["cat"]);
    expect(who({ id: "a", "not-next-to": ["ann", "dot"] })).toEqual(["dot"]);
    expect(
      who({ id: "a", "next-to": ["ann", "dot"] }, { id: "b", opposite: ["dot", "bea"] }),
    ).toEqual(["cat"]);
    expect(
      who({ id: "a", "not-opposite": ["ann", "dot"] }, { id: "b", "not-opposite": ["ann", "bea"] }),
    ).toEqual(["cat"]);
  });

  test("hold by the ring's own neighbours, where a row's ends are none", () => {
    const at = (name: string) => ({ a: 1, b: 6, c: 4 })[name] as number;
    const pair = (form: "next-to" | "not-next-to" | "opposite" | "not-opposite", other: string) =>
      ({ id: "x", form, name: "a", other }) as const;
    expect(clueHeld(pair("next-to", "b"), at, 6)).toEqual([true, [1, 6]]);
    expect(clueHeld(pair("next-to", "b"), at)).toEqual([false, [1, 6]]);
    expect(clueHeld(pair("not-next-to", "b"), at, 6)[0]).toBe(false);
    expect(clueHeld(pair("opposite", "c"), at, 6)[0]).toBe(true);
    expect(clueHeld(pair("not-opposite", "c"), at, 6)[0]).toBe(false);
    expect(clueHeld(pair("opposite", "c"), at)[0]).toBe(false);
    expect(clueHeld(pair("not-opposite", "c"), at)[0]).toBe(true);
    expect(clueHeld({ id: "x", form: "just-before", front: "b", back: "a" }, at, 6)[0]).toBe(true);
  });

  test("sit on a ring with every place empty, which a supposition fills", () => {
    const { holds: empty, ...rest } = table(
      [
        { id: "a", name: "bea", at: [1] },
        { id: "b", opposite: ["bea", "cat"] },
      ],
      [null, null, null, null],
      { box: ["ann", "bea", "cat", "dot"] },
    ).line as Members;
    const queue = ["bea", "ann", "cat", "dot"];
    for (const holds of [empty, undefined]) {
      const scene = read({
        line: holds === undefined ? rest : { ...rest, holds },
        operations: { suppose: {} },
      });
      expect(play(scene, { suppose: { queue } }).supposed).toEqual({ queue });
    }
  });

  test("are refused on a ring with corners, which writes no name", () => {
    const sides = { sides: [1, 1, 1, 1] };
    const message = "names on an open line or a round ring, one with no sides";
    expect(errorsOf(table([opposite], undefined, sides))[0]).toEqual({
      path: "/line/clues",
      message,
    });
    expect(valid(table([opposite], undefined, sides))).toBe(false);
    const who = { holds: ["ann", "bea", "cat", "dot"], box: ["cat"], things, ...sides };
    const goal = { opposite: { of: 1, ask: "thing" } };
    expect(errorsOf(ring(4, goal, who, { choose: {} }))).toEqual([
      {
        path: "/goal/opposite/ask",
        message: "a thing with no name on a ring with corners, which writes none",
      },
    ]);
  });

  test("are refused by one before another, by an opposite an odd ring has not, and a place short", () => {
    const at = "/line/clues/0";
    expect(errorsOf(table([{ id: "a", before: ["ann", "cat"] }]))[0]).toEqual({
      path: `${at}/before`,
      message: "a clue of an open line: round a ring no name stands in front of another",
    });
    expect(valid(table([{ id: "a", before: ["ann", "cat"] }]))).toBe(false);
    const even = "a clue of a ring of an even count of places, where each has one opposite";
    const three = ring(3, undefined, {
      things,
      holds: ["ann", null, null],
      box: ["bea", "cat"],
      clues: [opposite],
    });
    expect(errorsOf(three)[0]).toEqual({ path: `${at}/opposite`, message: even });
    const row = { ...table([opposite]), line: { ...table([opposite]).line, closed: false } };
    expect(errorsOf(row)[0]).toEqual({ path: `${at}/opposite`, message: even });
    expect(
      errorsOf(table([{ id: "a", opposite: ["cat", "dot"] }], [null, "?", null, null]))[0]?.message,
    ).toBe(
      'one "?" or empty place of the ring for each name among the options that no place holds: 4 for 3',
    );
  });
});
