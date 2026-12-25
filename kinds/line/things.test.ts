import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { chosenOf, filledOf, givenAt, thingAt, toFill } from "./box.ts";
import { line } from "./index.ts";
import type { Move, Scene } from "./kind.ts";
import type { State } from "./line.ts";
import { registry } from "./registry.ts";
import { lineSchema, schemaId } from "./schema.ts";
import { ASKED, maxIdLength, maxWords, pictures } from "./things.ts";

const at = { version: 0, seed: "0" };
const beads = { red: { bead: "red" }, blue: { bead: "blue" }, yellow: { bead: "yellow" } };
const untold = { words: "It cannot be told" };

const read = (input: unknown): Scene => {
  const r = line.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const play = (scene: Scene, moves: readonly Move[], from = line.start(scene)): State => {
  let state = from;
  for (const move of moves) {
    const played = line.play(scene, state, move, at);
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  }
  return state;
};

const refusal = (scene: Scene, move: Json, state = line.start(scene)) => {
  const played = line.play(scene, state, move as Move, at);
  return played.ok ? "taken" : played.reason;
};

// The fourth step of the key of the lesson of patterns: places 9 to 12 empty, filled from the box.
const notebook = read({
  line: {
    places: 12,
    first: 1,
    room: 12,
    things: beads,
    holds: ["red", "red", "blue", "red", "red", "blue", "red", "red", null, null, null, ASKED],
    box: ["red", "blue", "yellow"],
  },
  operations: { fill: {}, choose: {} },
});
const fill = (place: number, thing: string): Move => ({ fill: { at: place, thing } });

describe("the things of a line", () => {
  test("are read with the row, the box and the room", () => {
    const l = notebook.line;
    expect([...l.things.keys()]).toEqual(["red", "blue", "yellow"]);
    expect(l.things.get("red")).toEqual({ bead: "red" });
    expect(l.holds?.slice(7)).toEqual(["red", null, null, null, ASKED]);
    expect(l.box).toEqual(["red", "blue", "yellow"]);
    expect(l.room).toBe(12);
  });

  test("read every look, a card in figures or in dots", () => {
    const l = read({
      line: {
        places: 4,
        things: {
          star: { shape: "star", color: "yellow" },
          seven: { card: 7 },
          five: { card: 5, dots: true },
          bear: { picture: "teddy-bear" },
          red: { bead: "red", letter: "К" },
        },
      },
      operations: {},
    }).line;
    expect([...l.things.values()]).toEqual([
      { shape: "star", color: "yellow" },
      { card: 7, dots: false },
      { card: 5, dots: true },
      { picture: "teddy-bear" },
      { bead: "red", letter: "К" },
    ]);
    expect(l.holds).toBeNull();
    expect(l.room).toBe(4);
  });

  test("leave a place of a line that names nothing it holds empty, so a fill may take it", () => {
    const scene = read({
      line: { places: 3, things: beads, box: ["red"] },
      operations: { fill: {} },
    });
    expect(givenAt(scene.line, 1)).toBeNull();
    expect(toFill(scene.line, 2)).toBe(true);
    expect(play(scene, [fill(0, "red")])).toEqual({ posts: [], filled: { "0": "red" } });
  });

  test("name what is wrong with them", () => {
    const errors = (lineOf: unknown, operations: unknown = {}) => {
      const r = line.read({ line: lineOf, operations });
      return r.ok ? [] : r.errors;
    };
    expect(errors({ places: 2, things: {} })).toEqual([
      { path: "/line/things", message: "1 to 24 things" },
    ]);
    expect(errors({ places: 2, things: [] })).toEqual([
      { path: "/line/things", message: "an object" },
    ]);
    expect(
      errors({ places: 2, things: { [`a${"b".repeat(maxIdLength)}`]: { bead: "red" } } }),
    ).toEqual([
      {
        path: `/line/things/a${"b".repeat(maxIdLength)}`,
        message: "an ID in kebab-case, at most 12 characters",
      },
    ]);
    expect(errors({ places: 2, things: { a: "red", b: { bead: "red", shape: "star" } } })).toEqual([
      {
        path: "/line/things/a",
        message: "a thing: a bead, a shape, a card, a picture or a figure",
      },
      { path: "/line/things/b/shape", message: "no member of this name is allowed here" },
    ]);
    expect(
      errors({ places: 2, things: { a: { card: 1, dots: "yes" }, b: { card: 10001 } } }),
    ).toEqual([
      { path: "/line/things/a/dots", message: "true or false" },
      { path: "/line/things/b/card", message: "a whole number from 0 to 10000" },
    ]);
    expect(errors({ places: 2, things: beads, holds: "red", box: "red" })).toEqual([
      { path: "/line/holds", message: "an array of at least 0 items" },
      { path: "/line/box", message: "an array of 1 to 10 items" },
    ]);
    expect(errors({ places: 2, holds: [null, "?"], room: 1 })).toEqual([
      { path: "/line/room", message: "a whole number from 2 to 101" },
    ]);
    expect(errors({ places: 2, notebook: 1 })).toEqual([
      { path: "/line/notebook", message: "true or false" },
    ]);
    expect(errors({ places: 2, closed: true, notebook: true })).toEqual([
      {
        path: "/line/notebook",
        message: "a notebook's letters only under an open row, never a ring",
      },
    ]);
    expect(errors({ places: 2, holds: ["red", null] })).toEqual([
      { path: "/line/holds/0", message: "the ID of a thing of the line's things" },
    ]);
    // A letter's errors stand beside its look's.
    const letter = "a letter of 1 to 2 characters, not only spaces";
    expect(
      errors({
        places: 2,
        things: {
          a: { bead: "red", letter: "Red" },
          b: { bead: "blue", letter: " " },
          c: { card: 3, letter: 3 },
          d: { bead: "pink", letter: "P", dots: true },
          e: { letter: "E" },
        },
      }),
    ).toEqual([
      { path: "/line/things/a/letter", message: letter },
      { path: "/line/things/b/letter", message: letter },
      { path: "/line/things/c/letter", message: letter },
      { path: "/line/things/d/dots", message: "no member of this name is allowed here" },
      {
        path: "/line/things/e",
        message: "a thing: a bead, a shape, a card, a picture or a figure",
      },
    ]);
  });

  test('keep the ID untold for the option "It cannot be told", a thing of the box alone', () => {
    const l = read({
      line: { places: 2, things: { ...beads, untold }, box: ["red", "untold"] },
      operations: {},
    }).line;
    expect(l.untold).toBe("It cannot be told");
    expect(l.box).toEqual(["red", "untold"]);
    expect(l.things.has("untold")).toBe(false);
    expect(notebook.line.untold).toBeNull();
    const errors = (lineOf: unknown) => {
      const r = line.read({ line: lineOf, operations: {} });
      return r.ok ? [] : r.errors;
    };
    const words = `words of 1 to ${maxWords} characters, not only spaces`;
    expect(
      errors({
        places: 2,
        things: { untold: { words: " " }, red: { words: "Red" } },
        box: ["untold"],
      }),
    ).toEqual([
      { path: "/line/things/untold/words", message: words },
      { path: "/line/things/red", message: 'words only of the thing "untold"' },
    ]);
    expect(errors({ places: 2, things: { untold: { bead: "red" } }, box: ["untold"] })).toEqual([
      { path: "/line/things/untold", message: 'the member "words" is missing' },
      { path: "/line/things/untold/bead", message: "no member of this name is allowed here" },
    ]);
    expect(errors({ places: 2, things: { ...beads, untold }, holds: ["untold", null] })).toEqual([
      {
        path: "/line/holds/0",
        message: 'a thing a place holds, never "untold", which stands in the row of options alone',
      },
      {
        path: "/line/box",
        message: 'the row of options, holding the thing "untold" the line\'s things name',
      },
    ]);
    expect(errors({ places: 2, things: beads, box: ["untold"] })).toEqual([
      { path: "/line/box/0", message: "the ID of a thing of the line's things" },
    ]);
    const alone = { line: { places: 2, things: { untold }, box: ["untold"] } };
    expect(line.read({ ...alone, operations: { choose: {} } }).ok).toBe(true);
    const r = line.read({ ...alone, operations: { fill: {} } });
    expect(r.ok ? [] : r.errors).toEqual([
      {
        path: "/operations/fill",
        message: 'the line\'s box, with a thing a place takes beside "It cannot be told"',
      },
    ]);
  });

  test("name every picture by a kebab-case ID of its own", () => {
    expect(new Set(pictures).size).toBe(pictures.length);
    for (const picture of pictures) expect(picture).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
  });
});

describe("a fill", () => {
  test('puts a thing of the box on an empty place or the "?", and replaces the one there', () => {
    const state = play(notebook, [fill(12, "blue"), fill(9, "red"), fill(9, "blue")]);
    expect(state.filled).toEqual({ "9": "blue", "12": "blue" });
    expect(thingAt(notebook.line, state, 9)).toBe("blue");
    expect(thingAt(notebook.line, state, 3)).toBe("blue");
    expect(thingAt(notebook.line, state, 10)).toBeNull();
    expect(thingAt(notebook.line, line.start(notebook), 12)).toBe(ASKED);
  });

  test("moves a name from the place it was put on, and lays a bead on as many as wanted", () => {
    const queue = read({
      line: {
        places: 4,
        first: 1,
        things: {
          leo: { picture: "boy", name: "Leo" },
          sam: { picture: "boy", name: "Sam" },
          eva: { picture: "girl", name: "Eva" },
          nia: { picture: "girl", name: "Nia" },
        },
        holds: ["?", "?", "?", "?"],
        box: ["leo", "sam", "eva", "nia"],
      },
      operations: { fill: {} },
    });
    const chain = play(queue, [fill(1, "leo"), fill(2, "sam"), fill(3, "eva")]);
    const one = line.play(queue, chain, fill(2, "leo"), at);
    expect(one).toEqual({ ok: true, state: { posts: [], filled: { "2": "leo", "3": "eva" } } });
    expect(play(queue, [fill(2, "leo"), fill(3, "sam"), fill(4, "eva")], chain).filled).toEqual({
      "2": "leo",
      "3": "sam",
      "4": "eva",
    });
    expect(play(notebook, [fill(9, "red"), fill(10, "red")]).filled).toEqual({
      "9": "red",
      "10": "red",
    });
  });

  test("leaves the state as it is where the thing is there already", () => {
    const state = play(notebook, [fill(9, "blue")]);
    const again = line.play(notebook, state, fill(9, "blue"), at);
    expect(again).toEqual({ ok: true, state });
    expect(again.ok && again.state).toBe(state);
  });

  test("gives one JSON for one position, whatever the order of its moves", () => {
    const one = play(notebook, [
      fill(9, "blue"),
      fill(10, "red"),
      fill(11, "red"),
      fill(12, "blue"),
    ]);
    const other = play(notebook, [
      fill(12, "yellow"),
      fill(11, "red"),
      fill(12, "blue"),
      fill(10, "red"),
      fill(9, "blue"),
    ]);
    expect(JSON.stringify(other)).toBe(JSON.stringify(one));
    expect(JSON.stringify(one)).toBe(
      '{"posts":[],"filled":{"9":"blue","10":"red","11":"red","12":"blue"},"chosen":null}',
    );
  });

  test("refuses a place the scene gives a thing, a thing not in the box, and no place", () => {
    expect(refusal(notebook, fill(1, "red"))).toBe("given");
    expect(refusal(notebook, fill(9, "green"))).toBe("not-in-box");
    expect(refusal(notebook, { fill: { at: 9 } })).toBe("not-in-box");
    expect(refusal(notebook, fill(13, "red"))).toBe("no-place");
    expect(refusal(notebook, fill(0, "red"))).toBe("no-place");
    expect(refusal(notebook, { fill: { at: 9, thing: "red", too: 1 } })).toBe("no-place");
    expect(refusal(notebook, { fill: [9, "red"] })).toBe("no-place");
  });

  test("tries each thing of the box on each place to fill, but the one there", () => {
    const state = play(notebook, [fill(9, "blue")]);
    const fills = line.moves(notebook, state).filter((move) => "fill" in move);
    expect(fills).toEqual([
      fill(9, "red"),
      fill(9, "yellow"),
      ...[10, 11, 12].flatMap((place) => ["red", "blue", "yellow"].map((t) => fill(place, t))),
    ]);
  });

  test("reads a state from outside the kind, counting none of what it cannot be", () => {
    const state = {
      posts: [],
      filled: {
        "1": "blue",
        "09": "blue",
        "10": "green",
        "11": 3,
        "12": "yellow",
        x: "red",
        "9": "red",
      },
    };
    expect([...filledOf(notebook.line, state)]).toEqual([
      [9, "red"],
      [12, "yellow"],
    ]);
    expect(filledOf(notebook.line, { posts: [], filled: ["red"] }).size).toBe(0);
    expect(filledOf(notebook.line, { posts: [] }).size).toBe(0);
  });

  test("on a ring, as on the open line", () => {
    const ring = read({
      line: {
        places: 4,
        closed: true,
        things: beads,
        holds: ["red", "?", "red", null],
        box: ["blue"],
      },
      operations: { fill: {} },
    });
    expect(play(ring, [fill(3, "blue"), fill(1, "blue")]).filled).toEqual({
      "1": "blue",
      "3": "blue",
    });
    expect(refusal(ring, fill(0, "blue"))).toBe("given");
  });

  // The whole graph of a row of twelve: half a second alone, but past five on a loaded host.
  test("has a graph of every way to fill the places, each empty or one of the box", {
    timeout: 30_000,
  }, () => {
    const scene = {
      line: {
        places: 12,
        first: 1,
        things: beads,
        holds: ["red", "red", "blue", "red", "red", "blue", null, null, null, null, null, null],
        box: ["red", "blue", "yellow"],
      },
      operations: { fill: {} },
    };
    const whole = stateGraph(line, scene, "0");
    expect(whole.ok && whole.graph.nodes.length).toBe(4 ** 6);
    expect(proofJson(prove(line, scene, "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("a choice", () => {
  const riddle = read({
    line: {
      places: 8,
      first: 1,
      things: beads,
      holds: ["blue", "yellow", "yellow", "blue", "yellow", "yellow", "blue", "?"],
      box: ["blue", "yellow", "red"],
    },
    operations: { choose: {} },
  });

  test("chooses a thing of the box, another in its place, and lets the same one go", () => {
    expect(line.start(riddle)).toEqual({ posts: [], chosen: null });
    const state = play(riddle, [{ choose: "yellow" }, { choose: "red" }]);
    expect(chosenOf(riddle.line, state)).toBe("red");
    expect(play(riddle, [{ choose: "red" }], state).chosen).toBeNull();
    expect(chosenOf(riddle.line, { posts: [], chosen: "green" })).toBeNull();
  });

  test("refuses a thing not in the box", () => {
    expect(refusal(riddle, { choose: "green" })).toBe("not-in-box");
    expect(refusal(riddle, { choose: { thing: "red" } })).toBe("not-in-box");
  });

  test("tries every thing of the box, in its order", () => {
    expect(line.moves(riddle, line.start(riddle))).toEqual([
      { choose: "blue" },
      { choose: "yellow" },
      { choose: "red" },
    ]);
  });
});

describe("the schema of things", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(lineSchema(registry));
  const id = schemaId(registry.version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const row = (more: object) => ({ line: { places: 3, things: beads, ...more }, operations: {} });

  // A scene, whether the schema takes it, and whether the kind reads it: the kind refuses some the
  // schema takes — holds not as many as the places, an ID the things lack —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["a row of things", row({ holds: ["red", "?", null], box: ["blue"], room: 5 }), true, true],
    ["holds of another length", row({ holds: ["red", null] }), true, false],
    ["an ID the things lack", row({ holds: ["red", "green", null] }), true, false],
    ["a box naming a thing twice", row({ box: ["red", "red"] }), false, false],
    ["an empty box", row({ box: [] }), false, false],
    ["room fewer than the places", row({ room: 2 }), true, false],
    ["room on a ring", row({ closed: true, room: 4 }), false, false],
    ["room for a notebook's letters", row({ notebook: true }), true, true],
    ["a notebook's letters round a ring", row({ closed: true, notebook: true }), false, false],
    ["a notebook of a word", row({ notebook: "yes" }), false, false],
    ["no things", { line: { places: 3, things: {} }, operations: {} }, false, false],
    [
      "an ID in capitals",
      { line: { places: 3, things: { Red: { bead: "red" } } }, operations: {} },
      false,
      false,
    ],
    ["a thing of two looks", row({ things: { a: { bead: "red", card: 1 } } }), false, false],
    [
      "a bead with a member more",
      row({ things: { a: { bead: "red", color: "red" } } }),
      false,
      false,
    ],
    ["a card in dots past twelve", row({ things: { a: { card: 13, dots: true } } }), false, false],
    ["a card in figures of 13", row({ things: { a: { card: 13 } } }), true, true],
    ["a picture of the set", row({ things: { a: { picture: "kangaroo" } } }), true, true],
    ["a picture of none", row({ things: { a: { picture: "unicorn" } } }), false, false],
    ["a bead with its letter", row({ things: { a: { bead: "red", letter: "R" } } }), true, true],
    [
      "a picture with a name and a letter of two",
      row({ things: { a: { picture: "girl", name: "Eva", letter: "Ev" } } }),
      true,
      true,
    ],
    ["a letter of three", row({ things: { a: { bead: "red", letter: "Red" } } }), false, false],
    ["a letter of a space", row({ things: { a: { bead: "red", letter: " " } } }), false, false],
    ["a letter alone", row({ things: { a: { letter: "R" } } }), false, false],
    [
      "a fill with a box",
      { line: { places: 3, things: beads, box: ["red"] }, operations: { fill: {}, choose: {} } },
      true,
      true,
    ],
    ["a fill with no box", { line: { places: 3 }, operations: { fill: {} } }, true, false],
    [
      'the option "It cannot be told" in the box',
      row({ things: { ...beads, untold }, box: ["red", "untold"] }),
      true,
      true,
    ],
    [
      "the option alone",
      row({ things: { untold }, box: ["untold"], holds: ["?", null, null] }),
      true,
      true,
    ],
    [
      "the option out of the box",
      row({ things: { ...beads, untold }, box: ["red"] }),
      false,
      false,
    ],
    ["the option with no box", row({ things: { ...beads, untold } }), false, false],
    [
      "the option on a place",
      row({ things: { ...beads, untold }, box: ["untold"], holds: ["untold", null, null] }),
      false,
      false,
    ],
    [
      "the option of a look",
      row({ things: { untold: { bead: "red" } }, box: ["untold"] }),
      false,
      false,
    ],
    [
      "words of another thing",
      row({ things: { red: { words: "Red" } }, box: ["red"] }),
      false,
      false,
    ],
    [
      "the option's words of spaces",
      row({ things: { untold: { words: "  " } }, box: ["untold"] }),
      false,
      false,
    ],
    [
      "the option's words past two lines",
      row({ things: { untold: { words: "x".repeat(maxWords + 1) } }, box: ["untold"] }),
      false,
      false,
    ],
    [
      "the option with a letter",
      row({ things: { untold: { words: "No", letter: "N" } }, box: ["untold"] }),
      false,
      false,
    ],
    ["the option in a box of no things", row({ box: ["untold"] }), false, false],
    [
      "a fill with the option alone in the box",
      { line: { places: 3, things: { untold }, box: ["untold"] }, operations: { fill: {} } },
      true,
      false,
    ],
    ["a parameter of fill", { line: { places: 3 }, operations: { fill: { at: 1 } } }, false, false],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(line.read(scene).ok).toBe(kind);
  });

  test("takes the moves and states the rules make, and no other", () => {
    const state = play(notebook, [fill(9, "blue"), fill(12, "red"), { choose: "yellow" }]);
    expect(stateValid(state)).toBe(true);
    for (const move of line.moves(notebook, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ fill: { at: 9 } })).toBe(false);
    expect(moveValid({ choose: "Red" })).toBe(false);
    expect(stateValid({ posts: [], filled: { "09": "red" } })).toBe(false);
    expect(stateValid({ posts: [], filled: [] })).toBe(false);
    expect(stateValid({ posts: [], chosen: 1 })).toBe(false);
  });
});
