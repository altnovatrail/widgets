import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { limit, tree, workLimit } from "./index.ts";
import { chosenOf, grownOf, type Move, type Scene, type State } from "./kind.ts";
import { leaves, maxLeaves, maxThings, nodeId, optionPart, ROOT, treeOf } from "./scene.ts";
import { schemaId, treeSchema, version } from "./schema.ts";
import handles from "./tree.handles.json" with { type: "json" };

const read = (input: unknown): Scene => {
  const r = tree.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = tree.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = tree.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const refusal = (scene: Scene, state: State, move: unknown) => {
  const played = tree.play(scene, state, move as Move, at);
  return played.ok ? null : played.reason;
};

const pics = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { picture: id }]));
const beads = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { bead: "red" }]));
const opts = (...ids: number[]) => ids.map((id) => ({ id: String(id), label: String(id) }));

// The lesson's key: a ride of three with a toy of two, the root grown, a tap growing a ride and
// choosing a number.
const trip = {
  things: pics("bus", "ship", "car", "kite", "drum"),
  levels: [
    { label: "Go by", things: ["bus", "ship", "car"] },
    { label: "Take", things: ["kite", "drum"] },
  ],
  options: opts(3, 5, 6, 12),
  moves: ["grow", "choose"],
  goal: { ways: { ask: "count" } },
};

const without = (o: object, ...names: string[]) =>
  Object.fromEntries(Object.entries(o).filter(([name]) => !names.includes(name)));

describe("the tree", () => {
  test("lays every node top to bottom, each before its children, a node named by its branch", () => {
    const scene = read(trip);
    expect([...scene.nodes.keys()]).toEqual([
      ...[ROOT, "bus", "bus.kite", "bus.drum", "ship", "ship.kite", "ship.drum"],
      ...["car", "car.kite", "car.drum"],
    ]);
    expect(scene.nodes.get("ship.drum")).toEqual({
      id: "ship.drum",
      branch: ["ship", "drum"],
      depth: 2,
      parent: "ship",
      children: [],
    });
    expect(leaves(scene).map((leaf) => leaf.id)).toEqual([
      ...["bus.kite", "bus.drum", "ship.kite", "ship.drum", "car.kite", "car.drum"],
    ]);
    expect(nodeId([])).toBe(ROOT);
    expect(optionPart("6")).toBe("option-6");
  });

  test("of one level has the root and its leaves", () => {
    const nodes = treeOf([{ label: null, things: ["a", "b"] }]);
    expect([...nodes.keys()]).toEqual([ROOT, "a", "b"]);
  });
});

describe("the moves", () => {
  test("grow lays a node's children, in a state sorted by UTF-16 code units", () => {
    const scene = read(trip);
    const start = tree.start(scene);
    expect(start).toEqual({ grown: [ROOT], chosen: null });
    const state = play(scene, start, { grow: "ship" }, { grow: "bus" });
    expect(state).toEqual({ grown: ["bus", ROOT, "ship"], chosen: null });
    expect(play(scene, start, { grow: "bus" }, { grow: "ship" })).toEqual(state);
  });

  test("choose chooses an option, moves the choice and lets the one chosen go", () => {
    const scene = read(trip);
    const start = tree.start(scene);
    const five = play(scene, start, { choose: "5" });
    expect(five.chosen).toBe("5");
    expect(tree.meets(scene, five)).toBe(false);
    const six = play(scene, five, { choose: "6" });
    expect(tree.meets(scene, six)).toBe(true);
    expect(play(scene, six, { choose: "6" }).chosen).toBeNull();
  });

  test("are refused where the scene does not play them, or as no node, a grown node or a leaf", () => {
    const scene = read(trip);
    const start = tree.start(scene);
    expect(refusal(scene, start, { grow: "bus.kite" })).toBe("no-node");
    expect(refusal(scene, start, { grow: "boat" })).toBe("no-node");
    expect(refusal(scene, start, { grow: ROOT })).toBe("grown");
    const bus = play(scene, start, { grow: "bus" });
    expect(refusal(scene, bus, { grow: "bus.kite" })).toBe("leaf");
    expect(refusal(scene, start, { grow: 1 })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: "7" })).toBe("no-option");
    expect(refusal(scene, start, { choose: null })).toBe("not-a-move");
    expect(refusal(scene, start, { choose: "6", grow: "bus" })).toBe("not-a-move");
    expect(refusal(scene, start, { fly: "bus" })).toBe("not-a-move");
    expect(refusal(scene, start, null)).toBe("not-a-move");
    const look = read(without(trip, "moves"));
    expect(tree.start(look)).toEqual({});
    expect(refusal(look, {}, { grow: "bus" })).toBe("op-not-in-scene");
    expect(refusal(look, {}, { choose: "6" })).toBe("op-not-in-scene");
  });

  test("are listed as each node laid and not grown with children, top to bottom, then each option", () => {
    const scene = read(trip);
    const state = play(scene, tree.start(scene), { grow: "ship" });
    expect(tree.moves(scene, state)).toEqual([
      { grow: "bus" },
      { grow: "car" },
      ...["3", "5", "6", "12"].map((id) => ({ choose: id })),
    ]);
    const riddle = read({ ...trip, grown: [], moves: ["choose"] });
    expect(tree.moves(riddle, tree.start(riddle))).toEqual(
      ["3", "5", "6", "12"].map((id) => ({ choose: id })),
    );
  });

  test("read a state from outside as the scene's where it holds no list of text, and no option it lacks", () => {
    const scene = read(trip);
    expect([...grownOf(scene, { grown: [1] as unknown as string[] })]).toEqual([ROOT]);
    expect([...grownOf(scene, null as unknown as State)]).toEqual([ROOT]);
    expect([...grownOf(scene, { grown: ["bus"] })]).toEqual([ROOT]);
    expect([...grownOf(scene, { grown: [ROOT, "bus.kite"] })]).toEqual([ROOT]);
    expect([...grownOf(scene, { grown: ["boat"] })]).toEqual([ROOT]);
    expect([...grownOf(scene, { grown: ["bus", ROOT] })]).toEqual(["bus", ROOT]);
    expect(chosenOf(scene, { chosen: "7" })).toBeNull();
    expect(chosenOf(scene, { chosen: "6" })).toBe("6");
  });
});

describe("the goals", () => {
  test("count reads the ways off the scene, the leaves in order, met by the option of the count", () => {
    const scene = read(trip);
    expect(scene.count).toBe(6);
    expect(scene.answering).toBe("6");
    expect(proofJson(prove(tree, trip, "0"))).toEqual({
      key: 6,
      asks: "value",
      witness: {
        ways: ["bus.kite", "bus.drum", "ship.kite", "ship.drum", "car.kite", "car.drum"],
      },
    });
  });

  test("count stands with no options, and no state meets it", () => {
    const scene = read(without(trip, "options", "moves"));
    expect(scene.count).toBe(6);
    expect(scene.answering).toBeNull();
    expect(tree.meets(scene, tree.start(scene))).toBe(false);
  });

  test("grown is the fewest taps that grow every node with children", () => {
    const grown = { ...trip, goal: { ways: { ask: "grown" } } };
    const scene = read(grown);
    expect(scene.count).toBeNull();
    expect(tree.meets(scene, tree.start(scene))).toBe(false);
    const whole = play(
      scene,
      tree.start(scene),
      { grow: "bus" },
      { grow: "ship" },
      { grow: "car" },
    );
    expect(tree.meets(scene, whole)).toBe(true);
    expect(proofJson(prove(tree, grown, "0"))).toMatchObject({ key: 3 });
    const from = { ...grown, grown: [] };
    expect(proofJson(prove(tree, from, "0"))).toMatchObject({ key: 4 });
  });

  test("none proves nothing", () => {
    const scene = read(without(trip, "goal"));
    expect(tree.hasGoal(scene)).toBe(false);
    expect(proofJson(prove(tree, without(trip, "goal"), "0"))).toEqual({ undecided: "no-goal" });
  });
});

describe("the reading", () => {
  test("refuses a thing no level lays, once the levels read", () => {
    expect(errorsOf({ ...trip, things: { ...trip.things, ...pics("bell") } })).toEqual([
      { path: "/things/bell", message: "a thing a level lays" },
    ]);
  });

  test("refuses more things than a scene names, and none", () => {
    const many = Array.from({ length: maxThings + 1 }, (_, i) => `t${i}`);
    expect(errorsOf({ things: {}, levels: [{ things: ["a"] }] })).toContainEqual({
      path: "/things",
      message: `1 to ${maxThings} things`,
    });
    const things = Object.fromEntries(many.map((id) => [id, { bead: "red" }]));
    expect(errorsOf({ things, levels: [{ things: many.slice(0, 4) }] })).toContainEqual({
      path: "/things",
      message: `1 to ${maxThings} things`,
    });
  });

  test("refuses an ID that another part is or begins with", () => {
    for (const id of ["root", "group", "level-1", "option-6"]) {
      expect(errorsOf({ things: pics(id), levels: [{ things: [id] }] })).toContainEqual({
        path: `/things/${id}`,
        message: "an ID in kebab-case of 1 to 12 characters, no word of another part",
      });
    }
  });

  test("reads a name tag, a picture with a name, a shape and a bead, and refuses a card", () => {
    const looks = {
      ada: { picture: "girl", name: "Ada" },
      bo: { name: "Bo" },
      star: { shape: "star", color: "yellow" },
      red: { bead: "red" },
    };
    const scene = read({ things: looks, levels: [{ things: Object.keys(looks) }] });
    expect(Object.fromEntries(scene.things)).toEqual(looks);
    expect(
      errorsOf({ things: { bo: { name: "Bo", age: 6 } }, levels: [{ things: ["bo"] }] }),
    ).toEqual([{ path: "/things/bo/age", message: "no member of this name is allowed here" }]);
    expect(errorsOf({ things: { c: { card: 3 } }, levels: [{ things: ["c"] }] })).toEqual([
      { path: "/things/c", message: "a thing: a picture, a name tag, a shape or a bead" },
    ]);
    expect(errorsOf({ things: { c: { shape: "star" } }, levels: [{ things: ["c"] }] })).toEqual([
      { path: "/things/c", message: 'the member "color" is missing' },
    ]);
  });

  test("refuses levels and their members of no form", () => {
    expect(errorsOf({ things: beads("a"), levels: [] })).toEqual([
      { path: "/levels", message: "an array of 1 to 3 items" },
    ]);
    expect(errorsOf({ things: beads("a"), levels: ["a"] })).toEqual([
      { path: "/levels/0", message: "an object" },
    ]);
    expect(errorsOf({ things: beads("a"), levels: [{ things: ["a"], label: "" }] })).toEqual([
      { path: "/levels/0/label", message: "a text of 1 to 24 characters" },
    ]);
    expect(errorsOf({ things: beads("a"), levels: [{ things: [1] }] })).toEqual([
      { path: "/levels/0/things/0", message: "a thing of the scene" },
    ]);
  });

  test(`refuses a tree of more than ${maxLeaves} leaves grown whole, and takes one of ${maxLeaves}`, () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
    const levels = [
      { things: ids.slice(0, 4) },
      { things: ids.slice(4, 7) },
      { things: ids.slice(7) },
    ];
    expect(leaves(read({ things: beads(...ids), levels })).length).toBe(maxLeaves);
    const more = [...ids, "j"];
    expect(
      errorsOf({
        things: beads(...more),
        levels: [...levels.slice(0, 2), { things: ["h", "i", "j"] }],
      }),
    ).toEqual([{ path: "/levels", message: `a tree of at most ${maxLeaves} leaves grown whole` }]);
  });

  test("reads the nodes grown at the start in any order, sorted", () => {
    const scene = read({ ...trip, grown: ["ship", "root", "bus"] });
    expect(scene.grown).toEqual(["bus", ROOT, "ship"]);
    expect(errorsOf({ ...trip, grown: "root" })).toEqual([
      { path: "/grown", message: "an array of at least 0 items" },
    ]);
  });

  test("refuses options, moves, ticks and a goal of no form", () => {
    expect(errorsOf({ ...trip, options: [1, ...opts(6)] })).toEqual([
      { path: "/options/0", message: "an object" },
    ]);
    expect(errorsOf({ ...trip, options: [{ id: "Six", label: "6" }, ...opts(6)] })).toEqual([
      { path: "/options/0/id", message: "an option's ID in kebab-case of 1 to 12 characters" },
    ]);
    expect(errorsOf({ ...trip, moves: ["grow", "grow"] })).toEqual([
      { path: "/moves/1", message: "a move named once" },
    ]);
    expect(errorsOf({ ...trip, moves: [] })).toEqual([
      { path: "/moves", message: "an array of 1 to 2 items" },
    ]);
    expect(errorsOf({ ...trip, ticks: 1 })).toEqual([{ path: "/ticks", message: "true or false" }]);
    expect(read({ ...trip, ticks: true }).ticks).toBe(true);
    expect(errorsOf({ ...trip, goal: {} })).toEqual([
      { path: "/goal", message: "one goal, of ways" },
    ]);
    expect(errorsOf({ ...trip, goal: { ways: {} } })).toEqual([
      { path: "/goal/ways", message: 'the member "ask" is missing' },
    ]);
    expect(errorsOf([])).toEqual([{ path: "", message: "an object" }]);
  });
});

describe("the limits", () => {
  test("hold the topic's widest tree with its options, in a small part of the work", () => {
    const photos = {
      things: pics("cat", "dog", "rabbit", "mouse", "hat", "cap", "glasses"),
      levels: [
        { things: ["cat", "dog", "rabbit", "mouse"] },
        { things: ["hat", "cap", "glasses"] },
      ],
      options: opts(3, 4, 7, 8, 12),
      moves: ["grow", "choose"],
      goal: { ways: { ask: "count" } },
    };
    const graph = stateGraph(tree, photos, "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(16 * 6);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 100);
  });

  test("leave a tree of three levels grown from its root undecided", () => {
    const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
    const scene = {
      things: beads(...ids),
      levels: [{ things: ids.slice(0, 4) }, { things: ids.slice(4, 7) }, { things: ids.slice(7) }],
      moves: ["grow"],
      goal: { ways: { ask: "grown" } },
    };
    expect(9 ** 4).toBeGreaterThan(limit);
    expect(proofJson(prove(tree, scene, "0"))).toEqual({ undecided: "limit" });
  });
});

describe("the schema", () => {
  test("is the file kinds/tree/tree.schema.json", async () => {
    const text = `${JSON.stringify(treeSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./tree.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(treeSchema().$id).toBe(schemaId(version));
    expect(conventions(treeSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(treeSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const thing = (look: object) => ({ ...trip, things: { ...trip.things, bus: look } });

  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — a thing no level lays, a count none of whose options is —, never the
  // reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the trip", trip, true, true],
    ["no options, no moves", without(trip, "options", "moves"), true, true],
    ["no goal", without(trip, "goal"), true, true],
    ["the root alone", { ...trip, grown: [] }, true, true],
    ["ticks", { ...trip, ticks: true }, true, true],
    ["grown", { ...trip, goal: { ways: { ask: "grown" } } }, true, true],
    ["a name tag", thing({ name: "Bus" }), true, true],
    ["a picture with a name", thing({ picture: "bus", name: "Bus" }), true, true],
    ["a bead", thing({ bead: "red" }), true, true],
    ["a shape", thing({ shape: "star", color: "red" }), true, true],
    ["a name tag with a colour", thing({ name: "Bus", color: "red" }), false, false],
    ["a bead with a name", thing({ bead: "red", name: "Bus" }), false, false],
    ["a card", thing({ card: 3 }), false, false],
    ["a picture of no set", thing({ picture: "spider" }), false, false],
    ["no levels", without(trip, "levels"), false, false],
    ["no things", without(trip, "things"), false, false],
    ["four levels", { ...trip, levels: [...trip.levels, ...trip.levels] }, false, false],
    [
      "a level of five",
      { ...trip, levels: [{ things: ["bus", "ship", "car", "kite", "drum"] }] },
      false,
      false,
    ],
    ["a level twice its thing", { ...trip, levels: [{ things: ["bus", "bus"] }] }, false, false],
    ["the ID root", { ...trip, things: { ...trip.things, root: { bead: "red" } } }, false, false],
    [
      "the ID level-1",
      { ...trip, things: { ...trip.things, "level-1": { bead: "red" } } },
      false,
      false,
    ],
    ["choose with no options", without(trip, "options"), false, false],
    [
      "grown with no grow",
      { ...trip, moves: ["choose"], goal: { ways: { ask: "grown" } } },
      false,
      false,
    ],
    ["a goal of no ask", { ...trip, goal: { ways: { ask: "missing" } } }, false, false],
    ["a move of no kind", { ...trip, moves: ["fly"] }, false, false],
    ["a move twice", { ...trip, moves: ["grow", "grow"] }, false, false],
    ["a node of no form grown", { ...trip, grown: ["Bus"] }, false, false],
    ["a member no scene has", { ...trip, shown: [] }, false, false],
    [
      "a thing no level lays",
      { ...trip, things: { ...trip.things, ...pics("bell") } },
      true,
      false,
    ],
    ["a count no option is", { ...trip, options: opts(3, 5) }, true, false],
    ["a leaf grown", { ...trip, grown: ["root", "bus", "bus.kite"] }, true, false],
    [
      "too many leaves",
      {
        things: beads("a", "b", "c", "d", "e", "f", "g", "h", "i", "j"),
        levels: [
          { things: ["a", "b", "c", "d"] },
          { things: ["e", "f", "g"] },
          { things: ["h", "i", "j"] },
        ],
      },
      true,
      false,
    ],
  ];

  test.each(samples)("%s: the schema %s, the kind %s", (_, scene, schema, kind) => {
    expect(sceneValid(scene)).toBe(schema);
    expect(tree.read(scene).ok).toBe(kind);
  });

  test("takes the kind's moves, states and keys, and refuses others", () => {
    const scene = read(trip);
    const state = play(scene, tree.start(scene), { grow: "car" }, { choose: "6" });
    expect(stateValid(state)).toBe(true);
    expect(stateValid(tree.start(read(without(trip, "moves"))))).toBe(true);
    expect(stateValid({ grown: ["Bus"] })).toBe(false);
    expect(stateValid({ grown: ["a.b.c.d"] })).toBe(false);
    expect(stateValid({ grown: ["a.b.c"], chosen: null })).toBe(true);
    for (const move of tree.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ grow: "bus.kite" })).toBe(true);
    expect(moveValid({ grow: "bus", choose: "6" })).toBe(false);
    expect(moveValid({ fly: "bus" })).toBe(false);
    expect(keyValid(6)).toBe(true);
    expect(keyValid("unreachable")).toBe(true);
    expect(keyValid(-1)).toBe(false);
  });
});

test("the handles file is the shell's handles, as they are, until the kind's drawing adds its own", () => {
  expect(handles).toEqual(shell);
});
