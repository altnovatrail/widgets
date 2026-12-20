// The strip of arrows a figure follows and the goal of where it lands, by the kind as the registry
// assembles it: what the scene vectors hold case by case, here rule by rule, with the errors of
// their reading and the schema held to it by Ajv.
import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { cells } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import { registry } from "./registry.ts";
import type { State } from "./sheet.ts";
import {
  maxArrows,
  maxFramed,
  maxItems,
  maxRepeat,
  type StripOptions,
  strip,
  stripFilled,
  stripWalk,
} from "./strip.ts";

const at = { version: 0, seed: "0" };

function read(input: unknown): Scene {
  const r = cells.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

const errors = (input: unknown) => {
  const r = cells.read(input);
  return r.ok ? [] : r.errors;
};

const proof = (input: unknown) => proofJson(prove(cells, input, "0"));

const play = (scene: Scene, state: State, move: unknown) => {
  const played = cells.play(scene, state, { strip: move } as Move, at);
  return played.ok ? played.state : played.reason;
};

/** A board of 3 by 3, a cat on C3, a hole on B2 and a wall between A3 and B3. */
const board = {
  rows: 3,
  cols: 3,
  holes: ["B2"],
  walls: [["A3", "B3"]],
  things: { cat: { picture: "cat" }, owl: { picture: "owl" } },
  holds: { C3: "cat", A2: "owl" },
};

const scene = (options: unknown, goal: unknown = { strip_end: {} }, sheet: unknown = board) => ({
  sheet,
  operations: { strip: options },
  ...(goal === null ? {} : { goal }),
});

const optionsOf = (s: Scene) => s.operations[0]?.options as StripOptions;

describe("the kind", () => {
  test("has the strip and the goal of where its figure lands in its registry", () => {
    expect(registry.operations.map((op) => op.name)).toContain("strip");
    expect(registry.goals.map((goal) => goal.name)).toContain("strip_end");
  });
});

describe("the strip", () => {
  test("is read with its frames repeated, in the order the arrows are done", () => {
    const s = read(
      scene(
        {
          from: "C1",
          figure: { picture: "bee" },
          arrows: ["up", { repeat: 2, arrows: ["right", "down"] }],
        },
        null,
        { rows: 3, cols: 4 },
      ),
    );
    const options = optionsOf(s);
    expect(options.arrows).toEqual(["up", "right", "down", "right", "down"]);
    expect(options.items).toEqual(["up", { repeat: 2, arrows: ["right", "down"] }]);
    expect(options.figure).toEqual({ picture: "bee" });
    expect(options.way).toEqual([8, 4, 5, 9, 10]);
    expect(options.blocked).toBe("off-sheet");
  });

  test("does the next arrow on each move, up to its end, and keeps the place on the strip", () => {
    const s = read(scene({ from: "A1", arrows: ["down", "down", "right", "right"] }));
    let state = cells.start(s);
    expect(state).toEqual({ marks: {}, strip_at: 0 });
    for (const place of [1, 2, 3, 4]) {
      expect(cells.moves(s, state)).toEqual([{ strip: {} }]);
      expect(cells.meets(s, state)).toBe(false);
      state = play(s, state, {}) as State;
      expect(state.strip_at).toBe(place);
    }
    expect(cells.meets(s, state)).toBe(true);
    expect(cells.moves(s, state)).toEqual([]);
    expect(play(s, state, {})).toBe("done");
  });

  test("refuses an arrow off the sheet, onto a hole or across a wall, and the figure stays", () => {
    const refusal = (from: string, arrows: string[]) => {
      const s = read(scene({ from, arrows }, null));
      return play(s, { marks: {}, strip_at: 0 }, {});
    };
    expect(refusal("A1", ["up"])).toBe("off-sheet");
    expect(refusal("A1", ["left"])).toBe("off-sheet");
    expect(refusal("C3", ["right"])).toBe("off-sheet");
    expect(refusal("C3", ["down"])).toBe("off-sheet");
    expect(refusal("A2", ["down"])).toBe("hole");
    expect(refusal("A3", ["down"])).toBe("wall");
    expect(refusal("B3", ["up"])).toBe("wall");
    const s = read(scene({ from: "A3", arrows: ["down"] }, null));
    expect(cells.moves(s, cells.start(s))).toEqual([]);
  });

  test("refuses a move with a member, and a state whose place the rules never reach", () => {
    const s = read(scene({ from: "A1", arrows: ["right", "right", "down"] }, null));
    expect(play(s, { marks: {}, strip_at: 0 }, { arrow: 1 })).toBe("not-a-move");
    expect(play(s, { marks: {}, strip_at: 0 }, 1)).toBe("not-a-move");
    // The third arrow crosses the wall, so a place past the second is never reached.
    for (const place of [3, -1, 1.5, "1", null]) {
      expect(play(s, { marks: {}, strip_at: place }, {})).toBe("no-strip");
      expect(cells.moves(s, { marks: {}, strip_at: place })).toEqual([]);
    }
    expect(play(s, { marks: {} }, {})).toBe("no-strip");
  });

  test("has a graph of one state for each place its figure reaches", () => {
    const graph = stateGraph(cells, scene({ from: "C1", arrows: ["right", "right"] }), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(3);
    // The longest strip, every frame full and done the most times, back and forth on two cells.
    const frame = {
      repeat: maxRepeat,
      arrows: Array(maxFramed / 2)
        .fill(["right", "left"])
        .flat(),
    };
    const longest = stateGraph(
      cells,
      scene({ from: "A1", arrows: Array(maxItems).fill(frame) }, null, { rows: 1, cols: 2 }),
      "0",
    );
    expect(longest.ok && longest.graph.nodes.length).toBe(maxArrows + 1);
  });

  test("names what it cannot read", () => {
    const at = "/operations/strip";
    expect(errors(scene({ from: "B2", arrows: ["up"] }, null))).toEqual([
      { path: `${at}/from`, message: "a cell that is not a hole" },
    ]);
    expect(errors(scene({ from: "Z9", arrows: [] }, null))).toEqual([
      { path: `${at}/from`, message: expect.any(String) },
      { path: `${at}/arrows`, message: `an array of 1 to ${maxItems} items` },
    ]);
    expect(errors(scene({ arrows: ["up"] }, null))).toEqual([
      { path: at, message: 'the member "from" is missing' },
    ]);
    expect(
      errors(
        scene(
          {
            from: "A1",
            figure: { picture: "dragon", faces: "us" },
            arrows: [{ repeat: maxRepeat + 1, arrows: ["up"] }, { arrows: ["up"] }, 3],
            color: "red",
          },
          null,
        ),
      ),
    ).toEqual([
      { path: `${at}/color`, message: "no member of this name is allowed here" },
      { path: `${at}/figure/faces`, message: "no member of this name is allowed here" },
      { path: `${at}/figure/picture`, message: expect.any(String) },
      { path: `${at}/arrows/0/repeat`, message: `a whole number from 2 to ${maxRepeat}` },
      { path: `${at}/arrows/1`, message: 'the member "repeat" is missing' },
      { path: `${at}/arrows/2`, message: "one of up, left, right, down" },
    ]);
    expect(
      errors(
        scene(
          {
            from: "A1",
            figure: { picture: "dragon" },
            arrows: [
              { repeat: 2, arrows: Array(maxFramed + 1).fill("up") },
              { repeat: 2, arrows: ["up", "north"] },
            ],
          },
          null,
        ),
      ),
    ).toEqual([
      { path: `${at}/figure/picture`, message: expect.any(String) },
      { path: `${at}/arrows/0/arrows`, message: `an array of 1 to ${maxFramed} items` },
      { path: `${at}/arrows/1/arrows/1`, message: "one of up, left, right, down" },
    ]);
  });
});

describe("a strip to fill", () => {
  const box = ["up", "down", "left", "right"];
  /** A sheet of 3 by 4 with no hole and no wall, as a lesson's cupboard. */
  const cupboard = { rows: 3, cols: 4 };
  const toFill = (arrows: unknown = [null, null], sheet: unknown = cupboard, boxed = box) =>
    read(scene({ from: "A3", arrows, box: boxed }, null, sheet));
  const fill = (at: unknown, arrow: unknown) => ({ fill: { at, arrow } });

  test("is read with its empty arrows and its box, and walks nowhere until it is filled", () => {
    const s = toFill([null, "left", null]);
    const options = optionsOf(s);
    expect(options.items).toEqual([null, "left", null]);
    expect(options.box).toEqual(box);
    expect(options.arrows).toEqual([]);
    expect(options.way).toEqual([2]);
    expect(options.blocked).toBeUndefined();
    expect(cells.start(s)).toEqual({ marks: {}, strip_at: 0, strip_filled: {} });
    expect(stripWalk(s.sheet, options, cells.start(s))).toBeUndefined();
    // A strip whose every arrow is given keeps no arrows put, and its walk is the scene's own.
    const given = read(scene({ from: "A1", arrows: ["down"] }, null));
    expect(cells.start(given)).toEqual({ marks: {}, strip_at: 0 });
    expect(stripWalk(given.sheet, optionsOf(given), cells.start(given))).toBe(optionsOf(given));
  });

  test("takes an arrow of the box on an empty arrow, in place of the one put there before", () => {
    const s = toFill();
    let state = cells.start(s);
    state = play(s, state, fill(2, "left")) as State;
    expect(state).toEqual({ marks: {}, strip_at: 0, strip_filled: { "2": "left" } });
    state = play(s, state, fill(1, "up")) as State;
    state = play(s, state, fill(1, "down")) as State;
    expect(state).toEqual({ marks: {}, strip_at: 0, strip_filled: { "1": "down", "2": "left" } });
    // The places in ascending order, whatever the order of the fills: one position, one JSON.
    expect(JSON.stringify(state.strip_filled)).toBe('{"1":"down","2":"left"}');
    expect(play(s, state, fill(1, "down"))).toBe(state);
    const walked = stripWalk(s.sheet, optionsOf(s), state);
    expect(walked).toEqual({ arrows: ["down", "left"], way: [2, 6, 5] });
  });

  test("does no arrow while one is empty, then walks the arrows put", () => {
    const s = toFill();
    let state = cells.start(s);
    expect(cells.moves(s, state)).toEqual([]);
    expect(play(s, state, {})).toBe("empty");
    state = play(s, state, fill(1, "down")) as State;
    expect(play(s, state, {})).toBe("empty");
    expect(cells.moves(s, state)).toEqual([]);
    state = play(s, state, fill(2, "left")) as State;
    expect(cells.moves(s, state)).toEqual([{ strip: {} }]);
    state = play(s, state, {}) as State;
    state = play(s, state, {}) as State;
    expect(state).toEqual({ marks: {}, strip_at: 2, strip_filled: { "1": "down", "2": "left" } });
    expect(cells.moves(s, state)).toEqual([]);
    expect(play(s, state, {})).toBe("done");
  });

  test("puts the figure back on the cell it starts on when a fill changes the strip", () => {
    const s = toFill();
    const walked = { marks: {}, strip_at: 2, strip_filled: { "1": "down", "2": "right" } };
    expect(play(s, walked, fill(2, "right"))).toBe(walked);
    expect(play(s, walked, fill(2, "left"))).toEqual({
      marks: {},
      strip_at: 0,
      strip_filled: { "1": "down", "2": "left" },
    });
    // An arrow that leads off the sheet is put as any other, and refused when it is done.
    const up = play(s, walked, fill(1, "up")) as State;
    expect(play(s, up, {})).toBe("off-sheet");
    expect(cells.moves(s, up)).toEqual([]);
  });

  test("refuses a fill of no arrow, of a given one and from outside the box", () => {
    const s = toFill(["down", null, { repeat: 2, arrows: ["left"] }], cupboard, ["left", "right"]);
    const state = cells.start(s);
    for (const at of [0, 4, 1.5, "2", null, undefined]) {
      expect(play(s, state, fill(at, "left")), String(at)).toBe("no-arrow");
    }
    expect(play(s, state, { fill: 2 })).toBe("no-arrow");
    expect(play(s, state, { fill: { at: 2, arrow: "left", again: true } })).toBe("no-arrow");
    expect(play(s, state, fill(1, "left"))).toBe("given");
    expect(play(s, state, fill(3, "left"))).toBe("given");
    for (const arrow of ["up", "north", 1, undefined]) {
      expect(play(s, state, fill(2, arrow)), String(arrow)).toBe("not-in-box");
    }
    expect(play(s, state, { fill: { at: 2, arrow: "left" }, arrow: 1 })).toBe("not-a-move");
    // A strip whose every arrow is given has none to fill.
    const given = read(scene({ from: "A1", arrows: ["down"] }, null));
    expect(play(given, cells.start(given), fill(1, "down"))).toBe("given");
    expect(play(given, cells.start(given), fill(2, "down"))).toBe("no-arrow");
  });

  test("walks a frame beside an empty arrow, each of its rounds a place", () => {
    const s = toFill([null, { repeat: 2, arrows: ["left"] }]);
    let state = play(s, cells.start(s), fill(1, "down")) as State;
    expect(stripWalk(s.sheet, optionsOf(s), state)?.way).toEqual([2, 6, 5, 4]);
    for (const place of [1, 2, 3]) {
      state = play(s, state, {}) as State;
      expect(state.strip_at).toBe(place);
    }
    expect(play(s, state, {})).toBe("done");
  });

  test("reads the arrows put in a state from outside, and writes such a state anew", () => {
    const s = toFill();
    const options = optionsOf(s);
    for (const filled of [null, 3, [], "down"]) {
      expect(stripFilled(options, { marks: {}, strip_filled: filled }).size).toBe(0);
    }
    expect(stripFilled(options, { marks: {} }).size).toBe(0);
    const outside = {
      marks: {},
      strip_at: 0,
      strip_filled: { "1": "down", "2": "north", "3": "up" },
    };
    expect([...stripFilled(options, outside)]).toEqual([[1, "down"]]);
    expect(play(s, outside, {})).toBe("empty");
    expect(play(s, outside, fill(1, "down"))).toEqual({
      marks: {},
      strip_at: 0,
      strip_filled: { "1": "down" },
    });
    // The arrow already there, with a member too many: written anew, and the figure stays.
    const walked = {
      marks: {},
      strip_at: 1,
      strip_filled: { "1": "down", "2": "left", "7": "up" },
    };
    expect(play(s, walked, fill(1, "down"))).toEqual({
      marks: {},
      strip_at: 1,
      strip_filled: { "1": "down", "2": "left" },
    });
    expect(play(s, walked, fill(1, "up"))).toEqual({
      marks: {},
      strip_at: 0,
      strip_filled: { "1": "up", "2": "left" },
    });
    // A place past the walk of the arrows put is one the rules never reach.
    const past = { marks: {}, strip_at: 3, strip_filled: { "1": "down", "2": "left" } };
    expect(play(s, past, {})).toBe("no-strip");
    expect(cells.moves(s, past)).toEqual([]);
  });

  test("has a graph of its start alone: the search tries no fill", () => {
    const graph = stateGraph(cells, scene({ from: "A3", arrows: [null, null], box }, null), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(1);
  });

  test("names what it cannot read", () => {
    const at = "/operations/strip";
    expect(errors(scene({ from: "A1", arrows: [null] }, null))).toEqual([
      { path: `${at}/arrows`, message: "an empty arrow, and no box to fill it from" },
    ]);
    expect(errors(scene({ from: "A1", arrows: ["down"], box: ["down"] }, null))).toEqual([
      { path: `${at}/box`, message: "a box beside a strip with no empty arrow to fill" },
    ]);
    expect(
      errors(scene({ from: "A1", arrows: [null], box: ["down", "down", "north"] }, null)),
    ).toEqual([
      { path: `${at}/box/1`, message: "an arrow twice in the box" },
      { path: `${at}/box/2`, message: "one of up, left, right, down" },
    ]);
    expect(errors(scene({ from: "A1", arrows: [null], box: [] }, null))).toEqual([
      { path: `${at}/box`, message: "an array of 1 to 4 items" },
    ]);
    expect(
      errors(scene({ from: "A1", arrows: [{ repeat: 2, arrows: [null] }], box: ["up"] }, null)),
    ).toEqual([
      { path: `${at}/arrows/0/arrows/0`, message: "one of up, left, right, down" },
      { path: `${at}/box`, message: "a box beside a strip with no empty arrow to fill" },
    ]);
    // Arrows that are no list of a strip's length have their own error alone.
    const long = [null, ...Array(maxItems).fill("right")];
    for (const arrows of [long, "right"]) {
      expect(errors(scene({ from: "A1", arrows, box: ["up"] }, null))).toEqual([
        { path: `${at}/arrows`, message: `an array of 1 to ${maxItems} items` },
      ]);
    }
    expect(errors(scene({ from: "A1", arrows: long }, null))).toEqual([
      { path: `${at}/arrows`, message: `an array of 1 to ${maxItems} items` },
    ]);
  });

  test("stands apart from fill, whose box lies where the strip does", () => {
    const sheet = { rows: 1, cols: 3, things: { cat: { picture: "cat" } }, holds: { A3: "cat" } };
    const both = {
      sheet,
      operations: { strip: { from: "A1", arrows: [null], box: ["right"] }, fill: { box: ["cat"] } },
    };
    expect(errors(both)).toEqual([
      {
        path: "/operations/strip",
        message:
          "the scene allows fill beside strip: the strip and the row of options of fill lie in one place under the sheet, and the strip's own box names its parts as fill's does",
      },
    ]);
    const schema = JSON.parse(
      readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"),
    );
    const valid = new Ajv2020({ strict: true, strictTypes: false }).compile(schema);
    expect(valid(both)).toBe(false);
    expect(valid({ ...both, operations: { strip: both.operations.strip } })).toBe(true);
  });

  test("is refused by a goal that asks where its figure lands", () => {
    const message =
      "the strip has empty arrows to fill, so the scene tells no cell its figure lands on";
    const options = { from: "A1", arrows: [null], box: ["right"] };
    expect(errors(scene(options))).toEqual([{ path: "/goal/strip_end", message }]);
    expect(errors(scene(options, { strip_to: { thing: "cat" } }))).toEqual([
      { path: "/goal/strip_to", message },
    ]);
  });
  test("lands where the arrows the goal asks written lead, met where they are put and walked", () => {
    const options = { from: "A1", arrows: [null], box: ["right", "down", "up"] };
    const written = scene(options, { strip_end: { written: ["right"] } });
    expect(proof(written)).toEqual({
      key: ["thing-owl"],
      asks: "parts",
      witness: { at: "A2", way: ["A1"] },
    });
    const s = read(written);
    const right = play(s, cells.start(s), { fill: { at: 1, arrow: "right" } }) as State;
    expect(cells.meets(s, right)).toBe(false);
    const walked = play(s, right, {}) as State;
    expect(cells.meets(s, walked)).toBe(true);
    // Another arrow walked meets nothing, wherever it lands.
    const down = play(s, cells.start(s), { fill: { at: 1, arrow: "down" } }) as State;
    expect(cells.meets(s, play(s, down, {}) as State)).toBe(false);
    const at = "/goal/strip_end";
    expect(errors(scene(options, { strip_end: { written: ["down"] } }))).toEqual([
      {
        path: at,
        message: "the figure lands on B1, which holds no thing, so the goal has no answer",
      },
    ]);
    expect(errors(scene(options, { strip_end: { written: ["up"] } }))).toEqual([
      { path: at, message: expect.stringMatching(/off the sheet from A1, so it never lands$/) },
    ]);
    expect(errors(scene(options, { strip_end: { written: ["left"] } }))).toEqual([
      { path: `${at}/written/0`, message: "an arrow among the options" },
    ]);
    expect(errors(scene(options, { strip_end: { written: ["right", "down"] } }))).toEqual([
      {
        path: `${at}/written`,
        message: "2 arrows written for the strip's 1 empty ones: one for each",
      },
    ]);
    expect(
      errors(scene({ from: "A1", arrows: ["right"] }, { strip_end: { written: ["right"] } })),
    ).toEqual([
      {
        path: `${at}/written`,
        message: "arrows written on a strip to fill, and the strip gives every arrow",
      },
    ]);
  });
});

describe("the goal of where the figure lands", () => {
  test("asks the thing on the cell after the last arrow, its witness the cells the figure leaves", () => {
    expect(proof(scene({ from: "A1", arrows: ["down", "down", "right", "right"] }))).toEqual({
      key: ["thing-cat"],
      asks: "parts",
      witness: { at: "C3", way: ["A1", "B1", "C1", "C2"] },
    });
  });

  test("may land on the thing it starts on, after a way back", () => {
    expect(proof(scene({ from: "A2", arrows: ["left", "right"] }))).toEqual({
      key: ["thing-owl"],
      asks: "parts",
      witness: { at: "A2", way: ["A2", "A1"] },
    });
  });

  test("refuses a strip the figure cannot do to its end, or one that lands on no thing", () => {
    const at = "/goal/strip_end";
    expect(errors(scene({ from: "C3", arrows: ["up", "up"] }))).toEqual([
      {
        path: at,
        message:
          "the arrow at item 2 of the strip leads the figure across a wall from B3, so it never lands",
      },
    ]);
    expect(errors(scene({ from: "A2", arrows: ["down"] }))).toEqual([
      {
        path: at,
        message:
          "the arrow at item 1 of the strip leads the figure onto a hole from A2, so it never lands",
      },
    ]);
    // Named as the author writes it: the frame's second arrow, done the third time round.
    const framed = { from: "C1", arrows: ["right", { repeat: 3, arrows: ["right", "up"] }] };
    expect(errors(scene(framed, { strip_end: {} }, { rows: 3, cols: 9 }))).toEqual([
      {
        path: at,
        message:
          "arrow 2 of the frame at item 2 of the strip, round 3, leads the figure off the sheet from A5, so it never lands",
      },
    ]);
    expect(errors(scene({ from: "A1", arrows: ["right", "right"] }))).toEqual([
      {
        path: at,
        message: "the figure lands on A3, which holds no thing, so the goal has no answer",
      },
    ]);
  });

  test("refuses a scene with no strip, a goal with a member, and adds nothing to a strip's errors", () => {
    expect(errors({ sheet: board, operations: {}, goal: { strip_end: {} } })).toEqual([
      {
        path: "/goal/strip_end",
        message: "the scene allows no operation strip, so no figure moves",
      },
    ]);
    expect(
      errors(
        scene(
          { from: "A1", arrows: ["down", "down", "right", "right"] },
          { strip_end: { to: "C3" } },
        ),
      ),
    ).toEqual([{ path: "/goal/strip_end/to", message: "no member of this name is allowed here" }]);
    expect(errors(scene({ from: "B2", arrows: ["up"] }))).toEqual([
      { path: "/operations/strip/from", message: "a cell that is not a hole" },
    ]);
  });

  test("is met nowhere but at the strip's end, with the tap or the paint beside it", () => {
    const s = read({
      sheet: board,
      operations: {
        paint: { color: "red" },
        choose: {},
        strip: { from: "A1", arrows: ["down", "down", "right", "right"] },
      },
      goal: { strip_end: {} },
    });
    expect(cells.meets(s, { marks: {}, chosen: "C3", strip_at: 3 })).toBe(false);
    expect(cells.meets(s, { marks: { A1: { color: "red" } }, chosen: null, strip_at: 4 })).toBe(
      true,
    );
  });
});

describe("a strip only shown", () => {
  const arrows = ["down", "down", "right", "right"];

  test("is read as the strip it is, with its walk, and done by no move", () => {
    const s = read(scene({ from: "A1", arrows, shown: true }));
    const options = optionsOf(s);
    expect(options.shown).toBe(true);
    expect(options.way).toEqual(optionsOf(read(scene({ from: "A1", arrows }))).way);
    const state = cells.start(s);
    expect(state).toEqual({ marks: {}, strip_at: 0 });
    expect(cells.moves(s, state)).toEqual([]);
    expect(play(s, state, {})).toBe("shown");
    expect(play(s, state, { fill: { at: 1, arrow: "up" } })).toBe("given");
    expect(optionsOf(read(scene({ from: "A1", arrows }))).shown).toBeUndefined();
  });

  test("keeps the key read off the scene, which no state of it meets", () => {
    expect(proof(scene({ from: "A1", arrows, shown: true }))).toEqual(
      proof(scene({ from: "A1", arrows })),
    );
    const s = read(scene({ from: "A1", arrows, shown: true }));
    expect(cells.meets(s, cells.start(s))).toBe(false);
    // A state from outside that names the strip's end is none of this scene's.
    expect(cells.meets(s, { marks: {}, strip_at: 4 })).toBe(false);
    expect(cells.meets(read(scene({ from: "A1", arrows })), { marks: {}, strip_at: 4 })).toBe(true);
    const to = { strip_to: { thing: "cat" } };
    expect(cells.meets(read(scene({ from: "A1", arrows }, to)), { marks: {}, strip_at: 4 })).toBe(
      true,
    );
    expect(
      cells.meets(read(scene({ from: "A1", arrows, shown: true }, to)), { marks: {}, strip_at: 4 }),
    ).toBe(false);
    const graph = stateGraph(cells, scene({ from: "A1", arrows, shown: true }), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(1);
  });

  test("is refused where shown is not true, and beside an empty arrow", () => {
    const at = "/operations/strip/shown";
    expect(errors(scene({ from: "A1", arrows, shown: false }))).toEqual([
      { path: at, message: "true, or left out" },
    ]);
    expect(
      errors(scene({ from: "A1", arrows: ["down", null], box: ["down"], shown: true }, null)),
    ).toEqual([
      {
        path: at,
        message: "a strip only shown beside an empty arrow, which no move could then try",
      },
    ]);
  });
});

describe("the schema of the kind", () => {
  const schema = JSON.parse(readFileSync(new URL("./cells.schema.json", import.meta.url), "utf8"));
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(schema);
  const sceneValid = ajv.compile({ $ref: schema.$id });
  const moveValid = ajv.compile({ $ref: `${schema.$id}#/$defs/move` });
  const stateValid = ajv.compile({ $ref: `${schema.$id}#/$defs/state` });

  test("takes a strip with frames and a figure, and refuses what the reading refuses by its form", () => {
    for (const options of [
      { from: "A1", arrows: ["down"] },
      {
        from: "A1",
        figure: { picture: "ladybird" },
        arrows: [{ repeat: 3, arrows: ["up", "right"] }, "right"],
      },
      { from: "A1", figure: { letter: "R" }, arrows: ["right"] },
      { from: "A1", arrows: ["down"], shown: true },
    ]) {
      expect(sceneValid(scene(options)), JSON.stringify(options)).toBe(true);
    }
    for (const options of [
      { arrows: ["down"] },
      { from: "A1" },
      { from: "A1", arrows: [] },
      { from: "A1", arrows: Array(maxItems + 1).fill("up") },
      { from: "A1", arrows: ["north"] },
      { from: "A1", arrows: [{ repeat: 1, arrows: ["up"] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: [] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: [{ repeat: 2, arrows: ["up"] }] }] },
      { from: "A1", arrows: [{ repeat: 2, arrows: ["up"], color: "red" }] },
      { from: "A1", figure: { picture: "bee", faces: "us" }, arrows: ["up"] },
      { from: "A1", arrows: ["up"], color: "red" },
      { from: "A1", arrows: ["up"], shown: false },
      { from: "A1", arrows: ["up", null], box: ["up"], shown: true },
    ]) {
      expect(sceneValid(scene(options)), JSON.stringify(options)).toBe(false);
    }
    expect(sceneValid(scene({ from: "A1", arrows: ["up"] }, { strip_end: { to: "A1" } }))).toBe(
      false,
    );
  });

  test("takes a strip to fill with its box, and neither an empty arrow nor a box alone", () => {
    for (const options of [
      { from: "A1", arrows: [null, null], box: ["up", "down", "left", "right"] },
      { from: "A1", arrows: ["down", null, { repeat: 2, arrows: ["left"] }], box: ["left"] },
    ]) {
      expect(sceneValid(scene(options, null)), JSON.stringify(options)).toBe(true);
    }
    for (const options of [
      { from: "A1", arrows: [null] },
      { from: "A1", arrows: ["down"], box: ["down"] },
      { from: "A1", arrows: [null], box: [] },
      { from: "A1", arrows: [null], box: ["down", "down"] },
      { from: "A1", arrows: [null], box: ["north"] },
      { from: "A1", arrows: [null], box: ["up", "down", "left", "right", "up"] },
      { from: "A1", arrows: [{ repeat: 2, arrows: [null] }], box: ["down"] },
    ]) {
      expect(sceneValid(scene(options, null)), JSON.stringify(options)).toBe(false);
    }
  });

  test("takes a fill and the arrows put", () => {
    expect(moveValid({ strip: { fill: { at: 1, arrow: "down" } } })).toBe(true);
    expect(moveValid({ strip: { fill: { at: maxItems, arrow: "up" } } })).toBe(true);
    for (const fill of [
      { at: 0, arrow: "down" },
      { at: maxItems + 1, arrow: "down" },
      { at: 1, arrow: "north" },
      { at: 1 },
      { arrow: "down" },
      { at: 1, arrow: "down", again: true },
      2,
    ]) {
      expect(moveValid({ strip: { fill } }), JSON.stringify(fill)).toBe(false);
    }
    expect(stateValid({ marks: {}, strip_at: 0, strip_filled: {} })).toBe(true);
    // Every place of the longest strip, and none past it.
    for (let place = 1; place <= maxItems; place++) {
      expect(stateValid({ marks: {}, strip_at: 2, strip_filled: { [place]: "left" } })).toBe(true);
    }
    for (const filled of [
      { "0": "down" },
      { [maxItems + 1]: "down" },
      { "01": "down" },
      { "1": "north" },
      [],
    ]) {
      expect(stateValid({ marks: {}, strip_at: 0, strip_filled: filled })).toBe(false);
    }
  });

  test("takes the move and the place on the strip", () => {
    expect(moveValid({ strip: {} })).toBe(true);
    expect(moveValid({ strip: { arrow: 1 } })).toBe(false);
    expect(stateValid({ marks: {}, strip_at: 0 })).toBe(true);
    expect(stateValid({ marks: {}, strip_at: maxArrows })).toBe(true);
    expect(stateValid({ marks: {}, strip_at: -1 })).toBe(false);
    expect(stateValid({ marks: {}, strip_at: maxArrows + 1 })).toBe(false);
  });

  test("has the schema's parts of the operation as the operation gives them", () => {
    expect(schema.$defs.operations.properties.strip).toEqual(strip.schema.options);
  });
});
