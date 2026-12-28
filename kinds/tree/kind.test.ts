import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import { limit, tree, workLimit } from "./index.ts";
import { chosenOf, grownOf, type Move, orderOf, type Scene, type State } from "./kind.ts";
import { maxRoute } from "./roads.ts";
import {
  drawable,
  groupTreeOf,
  leaves,
  maxLeaves,
  maxThings,
  nodeId,
  optionPart,
  ROOT,
  treeOf,
  waysOf,
} from "./scene.ts";
import { schemaId, treeSchema, version } from "./schema.ts";
import handles from "./tree.handles.json" with { type: "json" };
import stopAtTree from "./vectors/enumeration-stop-at-tree-low-road.json" with { type: "json" };
import digitCards from "./vectors/tree-digit-cards.json" with { type: "json" };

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

// The lesson's fork: four friends, each two shake hands once, a handshake two of them whatever the
// order; the root grown, a fork's option growing the tree whole in an order.
const friends = ["ada", "bo", "cy", "di"];
const handshakes = {
  things: Object.fromEntries(
    friends.map((id) => [id, { name: id[0]?.toUpperCase() + id.slice(1) }]),
  ),
  from: friends,
  pick: 2,
  ways: "sets",
  options: opts(3, 4, 6, 12),
  moves: ["grow", "grow-all", "choose"],
  goal: { ways: { ask: "count" } },
};
const after = ["ada.bo", "ada.cy", "ada.di", "bo.cy", "bo.di", "cy.di"];

// An order of three under a rule: a rose, a tulip and a daisy in a row, the rose left of the daisy.
const rose = { who: "rose", is: "left-of", of: "daisy" };
const middle = { who: "tulip", is: "at", place: 2 };
const shelf = {
  things: { ...pics("rose", "tulip"), daisy: { bead: "yellow" } },
  from: ["rose", "tulip", "daisy"],
  pick: 3,
  ways: "lists",
  rules: [rose],
  options: opts(1, 2, 3, 4, 6),
  moves: ["grow", "choose"],
  goal: { ways: { ask: "count" } },
};

// The way a picture misses: a cat or a dog in a car, a bus or a tractor, five rides shown; the
// options letters, each with the things its picture shows, the dog in the bus E.
const letters = [
  ["cat", "bus"],
  ["cat", "dog"],
  ["bus", "tractor"],
  ["dog", "car"],
  ["bus", "dog"],
].map((things, i) => ({ id: "abcde"[i] as string, label: "ABCDE"[i] as string, things }));
const rides = {
  things: pics("cat", "dog", "car", "bus", "tractor"),
  levels: [{ things: ["cat", "dog"] }, { things: ["car", "bus", "tractor"] }],
  options: letters,
  moves: ["grow", "choose"],
  goal: {
    ways: {
      ask: "missing",
      shown: ["cat.car", "cat.bus", "dog.car", "cat.tractor", "dog.tractor"],
    },
  },
};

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

  test("reads a name tag, a picture with a name, a shape, a bead and a card", () => {
    const looks = {
      ada: { picture: "girl", name: "Ada" },
      bo: { name: "Bo" },
      star: { shape: "star", color: "yellow" },
      red: { bead: "red" },
      four: { card: 4, dots: false },
    };
    const scene = read({
      things: looks,
      levels: [{ things: ["ada", "bo"] }, { things: ["star", "red", "four"] }],
    });
    expect(Object.fromEntries(scene.things)).toEqual(looks);
    expect(
      errorsOf({ things: { bo: { name: "Bo", age: 6 } }, levels: [{ things: ["bo"] }] }),
    ).toEqual([{ path: "/things/bo/age", message: "no member of this name is allowed here" }]);
    expect(errorsOf({ things: { c: { card: 101 } }, levels: [{ things: ["c"] }] })).toEqual([
      { path: "/things/c/card", message: "a whole number from 0 to 100" },
    ]);
    expect(errorsOf({ things: { c: { size: 3 } }, levels: [{ things: ["c"] }] })).toContainEqual({
      path: "/things/c",
      message: "a thing: a picture, a name tag, a shape, a bead or a card",
    });
    expect(errorsOf({ things: { c: {} }, levels: [{ things: ["c"] }] })).toEqual([
      { path: "/things/c", message: "a thing: a picture, a name tag, a shape, a bead or a card" },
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
      { things: ids.slice(0, 3) },
      { things: ids.slice(3, 6) },
      { things: ids.slice(6) },
    ];
    expect(leaves(read({ things: beads(...ids), levels })).length).toBe(maxLeaves);
    const more = [...ids, "j"];
    expect(
      errorsOf({
        things: beads(...more),
        levels: [...levels.slice(0, 2), { things: ["g", "h", "i", "j"] }],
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
      {
        path: "/options/0/id",
        message: "an option's ID: a capital letter, or kebab-case of 1 to 12 characters",
      },
    ]);
    expect(errorsOf({ ...trip, moves: ["grow", "grow"] })).toEqual([
      { path: "/moves/1", message: "a move named once" },
    ]);
    expect(errorsOf({ ...trip, moves: [] })).toEqual([
      { path: "/moves", message: "an array of 1 to 11 items" },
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

describe("the nodes alone that grow", () => {
  const ship = { ...trip, grows: ["ship"] };

  test("grow by a tap, any other node laid closed, and are the grows the moves list", () => {
    const scene = read(ship);
    const start = tree.start(scene);
    expect(tree.moves(scene, start).filter((move) => "grow" in move)).toEqual([{ grow: "ship" }]);
    expect(refusal(scene, start, { grow: "bus" })).toBe("closed");
    expect(refusal(scene, start, { grow: "bus.kite" })).toBe("no-node");
    expect(play(scene, start, { grow: "ship" })).toEqual({ grown: [ROOT, "ship"], chosen: null });
    expect(scene.count).toBe(6);
  });

  test("bound what a state from outside holds grown, as the start's do where no tap grows", () => {
    const scene = read(ship);
    expect([...grownOf(scene, { grown: [ROOT, "bus"] })]).toEqual([ROOT]);
    expect([...grownOf(scene, { grown: [ROOT, "ship"] })]).toEqual([ROOT, "ship"]);
    const riddle = read({ ...trip, moves: ["choose"] });
    expect([...grownOf(riddle, { grown: [ROOT, "bus"] })]).toEqual([ROOT]);
  });

  test("with those grown at the start are what may be drawn; the whole tree where the moves or the pen may", () => {
    const may = (scene: unknown) => {
      const nodes = drawable(read(scene));
      return nodes === null ? null : [...nodes].sort();
    };
    expect(may(ship)).toEqual([ROOT, "ship"]);
    expect(may({ ...trip, moves: ["choose"], grown: [] })).toEqual([]);
    expect(may({ ...trip, moves: ["choose"], grown: [ROOT, "bus", "car", "ship"] })).toBeNull();
    expect(may({ ...trip, grows: ["bus", "car", "ship"] })).toBeNull();
    expect(may(trip)).toBeNull();
    expect(may(handshakes)).toBeNull();
    // A scene that plays nothing is the pen's to draw on, whole or, where it names them, those alone.
    expect(may(without(trip, "moves"))).toBeNull();
    expect(may(without(ship, "moves"))).toEqual([ROOT, "ship"]);
  });

  test("are the goal of the tree grown, met once every one is, in the fewest taps", () => {
    const both = { ...trip, grows: ["ship", "car"], goal: { ways: { ask: "grown" } } };
    const scene = read(both);
    const one = play(scene, tree.start(scene), { grow: "car" });
    expect(tree.meets(scene, one)).toBe(false);
    expect(tree.meets(scene, play(scene, one, { grow: "ship" }))).toBe(true);
    expect(proofJson(prove(tree, both, "0"))).toMatchObject({ key: 2 });
  });

  test("are refused off the tree, grown at the start or beside moves that grow none or all", () => {
    const node = (message: string) => [{ path: "/grows/0", message }];
    expect(errorsOf({ ...trip, grows: ["boat"] })).toEqual(node("a node of the tree"));
    expect(errorsOf({ ...trip, grows: [ROOT] })).toEqual(node("a node not grown at the start"));
    expect(errorsOf({ ...trip, grown: [], grows: ["bus"] })).toEqual(
      node("a node whose parent is grown"),
    );
    expect(errorsOf({ ...trip, grows: [] })).toEqual([
      { path: "/grows", message: "an array of at least 1 items" },
    ]);
    // The start's nodes unread, no parent is told missing.
    expect(errorsOf({ ...trip, grown: "root", grows: ["bus"] })).toEqual([
      { path: "/grown", message: "an array of at least 0 items" },
    ]);
    const alone = [
      {
        path: "/grows",
        message: "grows only where the scene plays grow and no grow-all, or nothing",
      },
    ];
    expect(errorsOf({ ...ship, moves: ["choose"] })).toEqual(alone);
    expect(errorsOf({ ...handshakes, grows: ["ada"] })).toEqual(alone);
  });
});

describe("one group", () => {
  test("lays in the order any every thing a branch lacks, the sets joined to the leaf above", () => {
    const scene = read(handshakes);
    expect(scene.depth).toBe(2);
    expect(scene.levels).toEqual([]);
    expect(scene.nodes.get("bo")?.children).toEqual(["bo.ada", "bo.cy", "bo.di"]);
    expect(leaves(scene)).toHaveLength(12);
    const { ways, joined } = waysOf(scene);
    expect(ways).toEqual(after);
    expect(Object.fromEntries(joined)).toEqual({
      "bo.ada": "ada.bo",
      "cy.ada": "ada.cy",
      "cy.bo": "bo.cy",
      "di.ada": "ada.di",
      "di.bo": "bo.di",
      "di.cy": "cy.di",
    });
    expect(scene.count).toBe(6);
    expect(proofJson(prove(tree, handshakes, "0"))).toEqual({
      key: 6,
      asks: "value",
      witness: { ways: after, joined: Object.fromEntries(joined) },
    });
  });

  test("lays in the order after only the things after a node's own, the last a leaf short of a way", () => {
    const scene = read({ ...handshakes, order: "after" });
    expect(scene.order).toBe("after");
    expect(leaves(scene).map((leaf) => leaf.id)).toEqual([...after, "di"]);
    expect(scene.count).toBe(6);
    expect(tree.start(scene)).toEqual({ grown: [ROOT], order: "after", chosen: null });
  });

  test("counts lists in their order, none joined, and three of a group", () => {
    const gifts = { ...handshakes, things: beads("ada", "bo", "cy"), from: ["ada", "bo", "cy"] };
    const lists = read({ ...gifts, ways: "lists" });
    expect(lists.count).toBe(6);
    expect(lists.witness).toEqual({
      ways: ["ada.bo", "ada.cy", "bo.ada", "bo.cy", "cy.ada", "cy.bo"],
    });
    const three = read({ ...gifts, pick: 3, ways: "sets", options: opts(1, 3, 6) });
    expect(three.count).toBe(1);
    expect(waysOf(three).joined.size).toBe(5);
    const shelf = { ...gifts, pick: 3, ways: "lists", options: opts(1, 3, 6) };
    expect(read(shelf).count).toBe(6);
    expect([
      ...groupTreeOf(
        { things: ["a", "b", "c"], pick: 3, repeat: false, ways: "lists" },
        "after",
      ).keys(),
    ]).toEqual([ROOT, "a", "a.b", "a.b.c", "a.c", "b", "b.c", "c"]);
  });

  test("grow-all lays the tree anew in the order named, whatever was grown, the scene's where none", () => {
    const scene = read(handshakes);
    const start = tree.start(scene);
    expect(start).toEqual({ grown: [ROOT], order: "any", chosen: null });
    const ada = play(scene, start, { grow: "ada" }, { choose: "6" });
    const laid = play(scene, ada, { "grow-all": { order: "after" } });
    expect(laid).toEqual({ grown: ["ada", "bo", "cy", ROOT], order: "after", chosen: "6" });
    expect(play(scene, start, { "grow-all": { order: "after" } })).toEqual({
      ...laid,
      chosen: null,
    });
    const whole = play(scene, laid, { "grow-all": {} });
    expect(whole).toEqual({ grown: ["ada", "bo", "cy", "di", ROOT], order: "any", chosen: "6" });
    expect(refusal(scene, whole, { "grow-all": { order: "any" } })).toBe("grown");
    expect(refusal(scene, laid, { "grow-all": { order: "after" } })).toBe("grown");
    expect(refusal(scene, start, { "grow-all": { order: "sideways" } })).toBe("no-order");
    expect(refusal(scene, start, { "grow-all": { order: 1 } })).toBe("not-a-move");
    expect(refusal(scene, start, { "grow-all": { by: "after" } })).toBe("not-a-move");
    expect(refusal(scene, start, { "grow-all": "after" })).toBe("not-a-move");
    expect(refusal(read(trip), tree.start(read(trip)), { "grow-all": {} })).toBe("op-not-in-scene");
  });

  test("grow lays a node of the tree in the state's order, and the moves list each order that changes it", () => {
    const scene = read(handshakes);
    const laid = play(scene, tree.start(scene), { grow: "di" });
    expect(laid.grown).toEqual(["di", ROOT]);
    const ordered = read({ ...handshakes, order: "after" });
    const start = tree.start(ordered);
    expect(refusal(ordered, start, { grow: "bo.ada" })).toBe("no-node");
    expect(refusal(ordered, start, { grow: "di" })).toBe("leaf");
    expect(tree.moves(ordered, start)).toEqual([
      ...["ada", "bo", "cy"].map((id) => ({ grow: id })),
      { "grow-all": { order: "any" } },
      { "grow-all": { order: "after" } },
      ...["3", "4", "6", "12"].map((id) => ({ choose: id })),
    ]);
    const whole = play(ordered, start, { "grow-all": {} });
    expect(tree.moves(ordered, whole).slice(0, 1)).toEqual([{ "grow-all": { order: "any" } }]);
  });

  test("reads a state from outside: an order of no name as the scene's, a list no taps reach as its start", () => {
    const scene = read(handshakes);
    expect(orderOf(scene, { grown: [ROOT], order: "sideways" as "any" })).toBe("any");
    expect(orderOf(scene, { grown: ["ada", ROOT], order: "after" })).toBe("after");
    expect([...grownOf(scene, { grown: ["di", ROOT], order: "after" })]).toEqual([ROOT]);
    expect(orderOf(scene, { grown: ["di", ROOT], order: "after" })).toBe("any");
    const fixed = read(without(handshakes, "moves"));
    expect(orderOf(fixed, { grown: [ROOT], order: "after" })).toBe("any");
    expect(tree.start(fixed)).toEqual({});
  });

  test("grown is the fewest moves, one where grow-all plays, by the state's order", () => {
    const grown = { ...handshakes, goal: { ways: { ask: "grown" } } };
    expect(proofJson(prove(tree, grown, "0"))).toMatchObject({ key: 1 });
    expect(proofJson(prove(tree, { ...grown, moves: ["grow"] }, "0"))).toMatchObject({ key: 4 });
    const scene = read(grown);
    const laid = play(scene, tree.start(scene), { "grow-all": { order: "after" } });
    expect(tree.meets(scene, laid)).toBe(true);
  });

  test("refuses what the group and its members do not allow", () => {
    expect(errorsOf({ ...handshakes, levels: [{ things: friends }] })).toEqual([
      { path: "", message: "the levels, one group from or the roads, one of them" },
    ]);
    expect(errorsOf(without(handshakes, "from", "moves"))).toEqual([
      { path: "", message: "the levels, one group from or the roads, one of them" },
    ]);
    expect(errorsOf({ ...trip, pick: 2, order: "after" })).toEqual([
      { path: "/pick", message: "only beside one group from" },
      { path: "/order", message: "only beside one group from" },
    ]);
    expect(errorsOf({ ...handshakes, from: ["ada", "bo", "cy", "ed", "ada"] })).toEqual([
      { path: "/from/3", message: "a thing of the scene" },
      { path: "/from/4", message: "a thing named once" },
    ]);
    expect(errorsOf({ ...handshakes, from: ["ada", "bo", "cy"] })).toEqual([
      { path: "/things/di", message: "a thing the group holds" },
    ]);
    expect(errorsOf({ ...handshakes, from: ["ada"] })).toEqual([
      { path: "/from", message: "an array of 2 to 5 items" },
    ]);
    const two = { ...handshakes, things: beads("ada", "bo"), from: ["ada", "bo"] };
    expect(errorsOf({ ...two, pick: 3 })).toEqual([
      { path: "/pick", message: "at most as many as the group holds" },
    ]);
    expect(errorsOf({ ...handshakes, pick: 5, ways: "bags", order: "before" })).toEqual([
      { path: "/pick", message: "a whole number from 2 to 4" },
      { path: "/ways", message: "one of sets, lists" },
      { path: "/order", message: "one of any, after" },
    ]);
    const five = ["a", "b", "c", "d", "e"];
    expect(errorsOf({ things: beads(...five), from: five, pick: 3, ways: "sets" })).toEqual([
      { path: "/from", message: `a tree of at most ${maxLeaves} leaves grown whole` },
    ]);
    expect(errorsOf({ ...trip, moves: ["grow-all"] })).toEqual([
      { path: "/moves", message: "grow-all only where the scene has one group" },
    ]);
    expect(errorsOf({ ...handshakes, grown: [ROOT, "di"], order: "after" })).toEqual([
      { path: "/grown/1", message: "a node with children to grow, no leaf" },
    ]);
  });
});

describe("the rules", () => {
  const order = (rules: object[]) => {
    const scene = read({ ...shelf, rules, options: opts(0, 1, 2, 3, 4, 6) });
    return { count: scene.count, taken: waysOf(scene).taken };
  };

  test("take away each order that breaks one, by the first it breaks, and count the rest", () => {
    const scene = read(shelf);
    expect(scene.rules).toEqual([rose]);
    expect(scene.count).toBe(3);
    expect(scene.witness).toEqual({
      ways: ["rose.tulip.daisy", "rose.daisy.tulip", "tulip.rose.daisy"],
      taken: { "tulip.daisy.rose": 0, "daisy.rose.tulip": 0, "daisy.tulip.rose": 0 },
    });
    expect(tree.start(scene)).toEqual({ grown: [ROOT], chosen: null });
    expect(tree.moves(scene, tree.start(scene))).toHaveLength(3 + 5);
  });

  test("read every place and every side of an order", () => {
    const of = (is: string, who = "rose", other = "daisy") => ({ who, is, of: other });
    expect(order([middle]).count).toBe(2);
    expect(order([{ ...middle, is: "not-at" }]).count).toBe(4);
    expect(order([{ ...middle, place: "left-end" }]).count).toBe(2);
    expect(order([{ ...middle, is: "not-at", place: "right-end" }]).count).toBe(4);
    expect(order([of("next-to")]).count).toBe(4);
    expect(order([of("not-next-to")]).count).toBe(2);
    expect(order([of("left-of")]).count).toBe(3);
    expect(order([of("right-of")]).count).toBe(3);
    expect(order([of("right-of"), of("left-of")]).count).toBe(0);
    expect(Object.fromEntries(order([middle, of("next-to", "tulip", "rose")]).taken)).toEqual({
      "rose.daisy.tulip": 0,
      "tulip.rose.daisy": 0,
      "tulip.daisy.rose": 0,
      "daisy.rose.tulip": 0,
    });
  });

  test("keep two things apart on levels and in one group, a joined leaf joined whatever they take", () => {
    expect(read({ ...trip, rules: [{ apart: ["car", "drum"] }], options: opts(5, 6) }).count).toBe(
      5,
    );
    const apart = read({ ...handshakes, rules: [{ apart: ["bo", "ada"] }], options: opts(5, 6) });
    expect(apart.count).toBe(5);
    expect(apart.witness).toMatchObject({ taken: { "ada.bo": 0 } });
    expect(apart.witness).toMatchObject({ joined: { "bo.ada": "ada.bo" } });
    expect(read(handshakes).rules).toEqual([]);
  });

  test("are refused where no rule of their form stands", () => {
    expect(errorsOf({ ...trip, rules: [{ apart: ["bus", "car"] }] })).toEqual([
      { path: "/rules/0/apart", message: "two things a branch may hold together" },
    ]);
    expect(errorsOf({ ...trip, rules: [{ apart: ["bus", "bell"] }, { apart: ["bus"] }] })).toEqual([
      { path: "/rules/0/apart/1", message: "a thing of the scene" },
      { path: "/rules/1/apart", message: "an array of exactly 2 items" },
    ]);
    expect(errorsOf({ ...trip, rules: [] })).toEqual([
      { path: "/rules", message: "an array of 1 to 6 items" },
    ]);
    expect(errorsOf({ ...shelf, rules: [{ ...rose, is: "under" }] })).toEqual([
      {
        path: "/rules/0/is",
        message: "one of at, not-at, next-to, not-next-to, left-of, right-of",
      },
    ]);
    expect(errorsOf({ ...shelf, rules: [{ who: "rose", is: "at" }] })).toEqual([
      { path: "/rules/0", message: 'the member "place" is missing' },
    ]);
    expect(errorsOf({ ...shelf, rules: [{ ...middle, of: "rose" }] })).toEqual([
      { path: "/rules/0/of", message: "no of beside at" },
    ]);
    expect(errorsOf({ ...shelf, rules: [{ ...middle, place: "middle" }] })).toEqual([
      { path: "/rules/0/place", message: "left-end or right-end, or a whole number from 1 to 3" },
    ]);
    expect(errorsOf({ ...shelf, pick: 2, rules: [{ ...middle, place: 3 }] })).toEqual([
      { path: "/rules/0/place", message: "left-end or right-end, or a whole number from 1 to 2" },
    ]);
    expect(errorsOf({ ...shelf, ways: "sets", rules: [middle] })).toEqual([
      { path: "/rules/0", message: "a rule of a place only where a way is a list" },
    ]);
    const once = "a rule of two things of an order only where a way orders every thing once";
    expect(errorsOf({ ...shelf, pick: 2 })).toEqual([{ path: "/rules/0", message: once }]);
    expect(errorsOf({ ...shelf, repeat: true })).toEqual([{ path: "/rules/0", message: once }]);
    expect(errorsOf({ ...shelf, rules: [{ ...rose, who: "bell" }, { is: "at" }] })).toEqual([
      { path: "/rules/0/who", message: "a thing of the scene" },
      { path: "/rules/1", message: 'the member "who" is missing' },
    ]);
    expect(errorsOf({ ...trip, rules: [rose] })).toContainEqual({
      path: "/rules/0",
      message: once,
    });
  });
});

describe("lists shorter than the group, and things that may stand twice", () => {
  test("take a rule of a place, a list without its thing kept by not-at and taken by at", () => {
    const two = { ...shelf, pick: 2, options: opts(2, 3, 4) };
    const of = (rule: object) => {
      const scene = read({ ...two, rules: [rule] });
      return waysOf(scene).ways;
    };
    const tulip = { who: "tulip", place: "left-end" };
    expect(of({ ...tulip, is: "not-at" })).toEqual([
      "rose.tulip",
      "rose.daisy",
      "daisy.rose",
      "daisy.tulip",
    ]);
    expect(of({ ...tulip, is: "at" })).toEqual(["tulip.rose", "tulip.daisy"]);
    expect(of({ ...tulip, is: "at", place: "right-end" })).toEqual(["rose.tulip", "daisy.tulip"]);
    expect(of({ ...tulip, is: "not-at", place: 2 })).toHaveLength(4);
  });

  test("grow every thing again under a node, or from its own on in the order after", () => {
    const scoops = { ...handshakes, repeat: true, options: opts(4, 10, 16) };
    const scene = read(scoops);
    expect(scene.count).toBe(10);
    expect(scene.nodes.get("cy")?.children).toEqual(["cy.ada", "cy.bo", "cy.cy", "cy.di"]);
    expect(scene.trees.after.get("cy")?.children).toEqual(["cy.cy", "cy.di"]);
    expect(waysOf(scene).joined.get("cy.ada")).toBe("ada.cy");
    expect(waysOf(scene).ways).toContain("cy.cy");
    expect(read({ ...scoops, ways: "lists" }).count).toBe(16);
  });

  test("take a way of more places than the group has things, of repeats alone", () => {
    const flips = {
      things: beads("a", "b"),
      from: ["a", "b"],
      pick: 4,
      repeat: true,
      ways: "lists",
    };
    expect(waysOf(read(flips)).ways).toHaveLength(16);
    const { repeat: _, ...once } = flips;
    expect(errorsOf(once)).toEqual([
      { path: "/pick", message: "at most as many as the group holds" },
    ]);
  });

  test("let an option's picture show a thing twice, where the way missing holds it so", () => {
    const flips = {
      things: beads("a", "b"),
      from: ["a", "b"],
      pick: 2,
      repeat: true,
      ways: "lists",
      options: [
        { id: "x", label: "X", things: ["a", "a"] },
        { id: "y", label: "Y", things: ["a", "b"] },
      ],
      moves: ["choose"],
      goal: { ways: { ask: "missing", shown: ["a.b", "b.a", "b.b"] } },
    };
    expect(read(flips).answering).toBe("x");
    const once = { ...flips, repeat: false, goal: { ways: { ask: "missing", shown: ["a.b"] } } };
    expect(errorsOf(once)).toEqual([
      { path: "/options/0/things/1", message: "a thing named once" },
    ]);
  });

  test("are read off a rule of a place at each place a thing repeated stands", () => {
    const codes = { ...shelf, repeat: true, options: opts(9, 18, 27) };
    expect(read({ ...codes, rules: [middle] }).count).toBe(9);
    expect(read({ ...codes, rules: [{ ...middle, is: "not-at" }] }).count).toBe(18);
  });
});

describe("the way missing", () => {
  test("is the one way the ways shown lack, by its leaf, met by the option whose picture shows it", () => {
    const scene = read(rides);
    expect(scene.missing).toBe("dog.bus");
    expect(scene.answering).toBe("e");
    expect(scene.count).toBeNull();
    expect(scene.options?.[4]).toEqual({ id: "e", label: "E", things: ["bus", "dog"] });
    expect(tree.meets(scene, play(scene, tree.start(scene), { choose: "e" }))).toBe(true);
    expect(tree.meets(scene, play(scene, tree.start(scene), { choose: "a" }))).toBe(false);
    expect(proofJson(prove(tree, rides, "0"))).toEqual({
      key: ["dog.bus"],
      asks: "parts",
      witness: {
        ways: ["cat.car", "cat.bus", "cat.tractor", "dog.car", "dog.bus", "dog.tractor"],
      },
    });
  });

  test("stands with no options, and no state meets it", () => {
    const scene = read(without(rides, "options", "moves"));
    expect(scene.missing).toBe("dog.bus");
    expect(scene.answering).toBeNull();
    expect(tree.meets(scene, tree.start(scene))).toBe(false);
  });

  test("reads a list in its order and leaves out the ways a rule takes", () => {
    const gifts = {
      ...handshakes,
      things: beads("ada", "bo", "cy"),
      from: ["ada", "bo", "cy"],
      ways: "lists",
      rules: [{ apart: ["ada", "cy"] }],
      options: [
        { id: "a", label: "A", things: ["bo", "ada"] },
        { id: "b", label: "B", things: ["cy", "bo"] },
      ],
      goal: { ways: { ask: "missing", shown: ["ada.bo", "bo.ada", "bo.cy"] } },
    };
    const scene = read(gifts);
    expect(scene.missing).toBe("cy.bo");
    expect(scene.answering).toBe("b");
    expect(scene.witness).toEqual({
      ways: ["ada.bo", "bo.ada", "bo.cy", "cy.bo"],
      taken: { "ada.cy": 0, "cy.ada": 0 },
    });
    const turned = {
      ...gifts,
      options: [{ id: "b", label: "B", things: ["bo", "cy"] }, opts(1, 2)[0]],
    };
    expect(errorsOf(turned)).toEqual([
      { path: "/options", message: "one option alone whose picture shows the way missing" },
    ]);
  });

  test("is refused where the ways shown are not every way but one, or no option alone shows it", () => {
    const shown = (ids: unknown[]) => ({
      ...rides,
      goal: { ways: { ask: "missing", shown: ids } },
    });
    const every = "every way the tree counts but one";
    expect(errorsOf(shown(["cat.car"]))).toEqual([{ path: "/goal/ways/shown", message: every }]);
    const all = ["cat.car", "cat.bus", "cat.tractor", "dog.car", "dog.bus", "dog.tractor"];
    expect(errorsOf(shown(all))).toEqual([{ path: "/goal/ways/shown", message: every }]);
    expect(errorsOf(shown(["cat", "cat.car", 3, "cat.car"]))).toEqual([
      { path: "/goal/ways/shown/2", message: "a leaf of the tree" },
      { path: "/goal/ways/shown/3", message: "a way named once" },
    ]);
    expect(errorsOf(shown([]))).toEqual([
      { path: "/goal/ways/shown", message: "an array of 1 to 26 items" },
    ]);
    const alone = "one option alone whose picture shows the way missing";
    const twice = [...letters, { id: "f", label: "F", things: ["dog", "bus"] }];
    expect(errorsOf({ ...rides, options: twice })).toEqual([{ path: "/options", message: alone }]);
    expect(errorsOf({ ...rides, options: opts(1, 2) })).toEqual([
      { path: "/options", message: alone },
    ]);
    const pairs = {
      ...without(handshakes, "options", "moves"),
      things: beads("ada", "bo", "cy"),
      from: ["ada", "bo", "cy"],
      goal: { ways: { ask: "missing", shown: ["bo.ada", "ada.cy"] } },
    };
    expect(errorsOf(pairs)).toEqual([
      { path: "/goal/ways/shown/0", message: "a way the tree counts, by its leaf ada.bo" },
    ]);
    expect(errorsOf({ ...rides, goal: { ways: { ask: "missing", shown: 3 } } })).toEqual([
      { path: "/goal/ways/shown", message: "an array of 1 to 26 items" },
    ]);
    expect(errorsOf({ ...trip, goal: { ways: { ask: "count", shown: [] } } })).toEqual([
      { path: "/goal/ways/shown", message: "the ways shown only where missing asks" },
    ]);
    expect(errorsOf({ ...trip, goal: { ways: { ask: "missing" } } })).toEqual([
      { path: "/goal/ways", message: 'the member "shown" is missing' },
    ]);
  });

  test("refuses an option's thing the scene lacks or names twice, and too many", () => {
    const option = (things: unknown) => ({
      ...trip,
      options: [{ id: "6", label: "6", things }, ...opts(3)],
    });
    expect(errorsOf(option(["bus", "bell", "bus"]))).toEqual([
      { path: "/options/0/things/1", message: "a thing of the scene" },
      { path: "/options/0/things/2", message: "a thing named once" },
    ]);
    expect(errorsOf(option(["bus", "kite", "ship", "car", "drum"]))).toEqual([
      { path: "/options/0/things", message: "an array of 1 to 4 items" },
    ]);
    expect(read(option(["bus", "kite"])).options?.[0]?.things).toEqual(["bus", "kite"]);
  });
});

// Routes on a map: from the tent to the house, stopping at the tree, passing no place twice; the
// dots name tags of their letters.
const road = (a: string, b: string) => ({ between: [a, b] });
const walk = {
  things: {
    s: { picture: "tent" },
    a: { name: "a" },
    m: { picture: "tree" },
    e: { picture: "house" },
  },
  roads: [road("s", "m"), road("s", "a"), road("a", "m"), road("m", "e")],
  start: "s",
  end: "e",
  via: "m",
  options: opts(1, 2, 3),
  moves: ["grow", "choose"],
  goal: { ways: { ask: "count" } },
};

describe("the roads", () => {
  test("lay the start as the root's one child, each node the places its roads lead on to, unpassed", () => {
    const scene = read(walk);
    expect([...scene.nodes.values()].map((node) => [node.id, node.children])).toEqual([
      [ROOT, ["s"]],
      ["s", ["s.m", "s.a"]],
      ["s.m", ["s.m.a", "s.m.e"]],
      ["s.m.a", []],
      ["s.m.e", []],
      ["s.a", ["s.a.m"]],
      ["s.a.m", ["s.a.m.e"]],
      ["s.a.m.e", []],
    ]);
    expect(scene.depth).toBe(4);
    expect(scene.trees.after).toBe(scene.nodes);
  });

  test("count the leaves at the end past the place to pass, the others missed with what they miss", () => {
    const scene = read({ ...walk, roads: [...walk.roads, road("s", "e")] });
    expect(scene.count).toBe(2);
    expect(scene.witness).toEqual({
      ways: ["s.m.e", "s.a.m.e"],
      missed: { "s.m.a": "end", "s.e": "via" },
    });
    expect(read(without(walk, "via")).witness).toEqual({
      ways: ["s.m.e", "s.a.m.e"],
      missed: { "s.m.a": "end" },
    });
  });

  test("go one way along an arrow alone", () => {
    const oneWay = {
      ...walk,
      roads: [{ from: "s", to: "a" }, { from: "m", to: "a" }, road("s", "m"), road("m", "e")],
    };
    const scene = read({ ...oneWay, options: opts(1, 2) });
    expect(leaves(scene).map((node) => node.id)).toEqual(["s.a", "s.m.a", "s.m.e"]);
    expect(scene.count).toBe(1);
  });

  test("grow a node the tree laid, and refuse one not laid, grown or at the end", () => {
    const scene = read(walk);
    const start = tree.start(scene);
    expect(refusal(scene, start, { grow: "s.m" })).toBe("no-node");
    const grown = play(scene, start, { grow: "s" }, { grow: "s.m" });
    expect(grown).toEqual({ grown: ["root", "s", "s.m"], chosen: null });
    expect(refusal(scene, grown, { grow: "s.m.e" })).toBe("leaf");
    expect(refusal(scene, grown, { grow: "s" })).toBe("grown");
    expect(tree.moves(scene, grown)).toEqual([
      { grow: "s.a" },
      ...opts(1, 2, 3).map((option) => ({ choose: option.id })),
    ]);
    expect(
      proofJson(prove(tree, { ...walk, goal: { ways: { ask: "grown" } } }, "0")),
    ).toMatchObject({
      key: 4,
    });
  });

  test("refuse what a map and its members do not allow", () => {
    expect(errorsOf({ ...walk, levels: trip.levels })).toEqual([
      { path: "", message: "the levels, one group from or the roads, one of them" },
    ]);
    expect(errorsOf({ ...walk, pick: 2 })).toEqual([
      { path: "/pick", message: "only beside one group from" },
    ]);
    expect(errorsOf({ ...trip, start: "bus", via: "car" })).toEqual([
      { path: "/start", message: "only beside the roads" },
      { path: "/via", message: "only beside the roads" },
    ]);
    expect(errorsOf({ ...walk, things: { ...walk.things, house: { picture: "house" } } })).toEqual([
      { path: "/things/house", message: "a place's ID of at most 4 characters" },
    ]);
    expect(errorsOf({ ...walk, things: { ...walk.things, z: { name: "z" } } })).toEqual([
      { path: "/things/z", message: "a place a road reaches" },
    ]);
    expect(
      errorsOf({ ...walk, roads: [road("s", "s"), { from: "w", to: 1 }, { to: "s" }] }),
    ).toEqual([
      { path: "/roads/0", message: "a road between two places" },
      { path: "/roads/1/from", message: "a place, a thing of the scene" },
      { path: "/roads/1/to", message: "a place, a thing of the scene" },
      { path: "/roads/2", message: 'the member "from" is missing' },
    ]);
    expect(errorsOf({ ...walk, roads: [road("s", "s")], start: "w", end: "w" })).toContainEqual({
      path: "/end",
      message: "a place, a thing of the scene",
    });
    expect(errorsOf({ ...walk, roads: [...walk.roads, { from: "e", to: "m" }] })).toEqual([
      { path: "/roads/4", message: "a road no other gives between the same two places" },
    ]);
    expect(errorsOf({ ...walk, end: "s", via: "s" })).toEqual([
      { path: "/end", message: "a place other than the start" },
      { path: "/via", message: "a place other than the start and the end" },
    ]);
    expect(errorsOf({ ...walk, rules: [{ apart: ["a", "m"] }] })).toEqual([
      { path: "/rules", message: "rules only beside the levels or one group" },
    ]);
    const shown = { ways: { ask: "missing", shown: ["s.m.e"] } };
    expect(errorsOf({ ...without(walk, "options"), moves: ["grow"], goal: shown })).toEqual([
      { path: "/goal/ways/ask", message: "missing only beside the levels or one group" },
    ]);
    expect(errorsOf({ ...walk, roads: [] })).toEqual([
      { path: "/roads", message: "an array of 1 to 16 items" },
    ]);
  });

  test(`refuse a tree of more than ${maxLeaves} leaves grown whole, or a walk of more than ${maxRoute} places`, () => {
    // Every two of six places joined: the walks from one to another pass the leaves.
    const six = ["a", "b", "c", "d", "e", "f"];
    const all = six.flatMap((a, i) => six.slice(i + 1).map((b) => road(a, b)));
    expect(errorsOf({ things: beads(...six), roads: all, start: "a", end: "f" })).toEqual([
      { path: "/roads", message: `a tree of at most ${maxLeaves} leaves grown whole` },
    ]);
    // Nine places in a row: one walk of nine.
    const nine = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
    const row = nine.slice(1).map((b, i) => road(nine[i] as string, b));
    const line = { things: beads(...nine), roads: row, start: "a", end: "i" };
    expect(errorsOf(line)).toEqual([
      { path: "/roads", message: `a walk of at most ${maxRoute} places` },
    ]);
    expect(
      read({ ...line, things: beads(...nine.slice(0, 8)), roads: row.slice(0, 7), end: "h" }).depth,
    ).toBe(maxRoute);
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

  test("hold the topic's widest map with its options, in a small part of the work", () => {
    const graph = stateGraph(tree, stopAtTree.scene, "0");
    expect(leaves(read(stopAtTree.scene))).toHaveLength(11);
    expect(graph.ok && graph.graph.nodes.length).toBe(726);
    expect(graph.ok && graph.graph.work).toBeLessThan(workLimit / 10);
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

  test("hold the stickers' tree, five of one group, with grow-all and options; leave three of four in lists undecided", () => {
    const stickers = ["star", "heart", "moon", "sun", "cloud"];
    const cards = {
      things: beads(...stickers),
      from: stickers,
      pick: 2,
      ways: "sets",
      options: opts(4, 5, 9, 10, 20),
      moves: ["grow", "grow-all", "choose"],
      goal: { ways: { ask: "count" } },
    };
    const graph = stateGraph(tree, cards, "0");
    if (!graph.ok) throw new Error(JSON.stringify(graph));
    expect(graph.graph.nodes.length).toBeLessThan(limit / 10);
    const shelf = {
      things: beads(...friends),
      from: friends,
      pick: 3,
      ways: "lists",
      moves: ["grow"],
      goal: { ways: { ask: "grown" } },
    };
    expect(leaves(read(shelf))).toHaveLength(24);
    expect(proofJson(prove(tree, shelf, "0"))).toEqual({ undecided: "limit" });
  });

  test("hold three of four in lists where the scene names the nodes that grow", () => {
    const numbers = stateGraph(tree, digitCards.scene, "0");
    // The 0 with or without the 2 after it, or neither, the 9 or not, and an option of four or none.
    expect(numbers.ok && numbers.graph.nodes.length).toBe(3 * 2 * 5);
    expect(proofJson(prove(tree, without(digitCards.scene, "grows"), "0"))).toEqual({
      undecided: "limit",
    });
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
    ["the roads", walk, true, true],
    [
      "the roads one way",
      { ...walk, roads: [{ from: "s", to: "m" }, road("m", "e"), road("s", "a")] },
      true,
      true,
    ],
    ["the roads with no via", without(walk, "via"), true, true],
    ["the roads with no start", without(walk, "start"), false, false],
    ["the roads and levels", { ...walk, levels: trip.levels }, false, false],
    ["the roads and one group", { ...walk, from: ["s", "a"] }, false, false],
    ["a start beside levels", { ...trip, start: "bus" }, false, false],
    ["a pick beside the roads", { ...walk, pick: 2 }, false, false],
    [
      "a place's ID of five",
      { ...walk, things: { ...walk.things, tents: { picture: "tent" } } },
      false,
      false,
    ],
    ["rules beside the roads", { ...walk, rules: [{ apart: ["a", "m"] }] }, false, false],
    [
      "the way missing beside the roads",
      {
        ...without(walk, "options"),
        moves: ["grow"],
        goal: { ways: { ask: "missing", shown: ["s.m.e"] } },
      },
      false,
      false,
    ],
    ["a road of one place", { ...walk, roads: [road("s", "s")] }, false, false],
    [
      "a road both ways and one way",
      { ...walk, roads: [{ between: ["s", "a"], to: "m" }] },
      false,
      false,
    ],
    ["a place no road reaches", { ...walk, roads: walk.roads.slice(0, 2) }, true, false],
    ["the place to pass at the end", { ...walk, via: "e" }, true, false],
    ["no options, no moves", without(trip, "options", "moves"), true, true],
    ["no goal", without(trip, "goal"), true, true],
    ["the root alone", { ...trip, grown: [] }, true, true],
    ["a node alone that grows", { ...trip, grows: ["bus"] }, true, true],
    ["no node that grows", { ...trip, grows: [] }, false, false],
    ["a leaf that grows", { ...trip, grows: ["bus.kite"] }, true, false],
    ["grows with no grow", { ...trip, grows: ["bus"], moves: ["choose"] }, false, false],
    ["grows beside grow-all", { ...handshakes, grows: ["ada"] }, false, false],
    ["grows with nothing played", { ...without(trip, "moves"), grows: ["bus"] }, true, true],
    [
      "grows beside the tree grown",
      { ...trip, grows: ["bus"], goal: { ways: { ask: "grown" } } },
      true,
      true,
    ],
    ["ticks", { ...trip, ticks: true }, true, true],
    ["grown", { ...trip, goal: { ways: { ask: "grown" } } }, true, true],
    ["a name tag", thing({ name: "Bus" }), true, true],
    ["a picture with a name", thing({ picture: "bus", name: "Bus" }), true, true],
    ["a bead", thing({ bead: "red" }), true, true],
    ["a shape", thing({ shape: "star", color: "red" }), true, true],
    ["a name tag with a colour", thing({ name: "Bus", color: "red" }), false, false],
    ["a bead with a name", thing({ bead: "red", name: "Bus" }), false, false],
    ["a card", thing({ card: 0 }), true, true],
    ["a card of dots", thing({ card: 3, dots: true }), true, true],
    ["a card past 100", thing({ card: 101 }), false, false],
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
    ["a goal of no ask", { ...trip, goal: { ways: { ask: "guess" } } }, false, false],
    ["missing with no ways shown", { ...trip, goal: { ways: { ask: "missing" } } }, false, false],
    [
      "ways shown beside count",
      { ...trip, goal: { ways: { ask: "count", shown: ["bus.kite"] } } },
      false,
      false,
    ],
    ["missing", rides, true, true],
    [
      "an option of no thing",
      { ...rides, options: [{ id: "a", label: "A", things: [] }, ...letters] },
      false,
      false,
    ],
    ["two things apart", { ...trip, rules: [{ apart: ["car", "drum"] }] }, true, true],
    ["apart of one level", { ...trip, rules: [{ apart: ["bus", "car"] }] }, true, false],
    [
      "apart and who in one rule",
      { ...trip, rules: [{ apart: ["car", "drum"], who: "car" }] },
      false,
      false,
    ],
    ["a rule of an order beside levels", { ...trip, rules: [rose] }, false, false],
    [
      "a rule of an order beside sets",
      { ...shelf, ways: "sets", options: opts(1, 6) },
      false,
      false,
    ],
    ["a rule of an order on three in lists", shelf, true, true],
    ["a rule of two things on two of three", { ...shelf, pick: 2 }, true, false],
    [
      "a rule of a place on two of three",
      { ...shelf, pick: 2, rules: [middle], options: opts(2, 3, 4) },
      true,
      true,
    ],
    ["a place past the pick", { ...shelf, rules: [{ ...middle, place: 4 }] }, true, false],
    ["a place past every pick", { ...shelf, rules: [{ ...middle, place: 5 }] }, false, false],
    ["a place beside of", { ...shelf, rules: [{ ...rose, place: 2 }] }, false, false],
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
    ["one group", handshakes, true, true],
    ["one group after", { ...handshakes, order: "after" }, true, true],
    ["one group in lists", { ...handshakes, ways: "lists", options: opts(6, 12) }, true, true],
    [
      "grown by grow-all alone",
      { ...handshakes, moves: ["grow-all"], goal: { ways: { ask: "grown" } } },
      true,
      true,
    ],
    ["levels and one group", { ...handshakes, levels: trip.levels }, false, false],
    ["levels and a group alone", { ...trip, from: ["bus", "car"] }, false, false],
    ["one group with no pick", without(handshakes, "pick"), false, false],
    ["one group with no ways", without(handshakes, "ways"), false, false],
    ["a pick beside levels", { ...trip, pick: 2 }, false, false],
    ["an order beside levels", { ...trip, order: "any" }, false, false],
    ["grow-all beside levels", { ...trip, moves: ["grow-all"] }, false, false],
    ["a pick of four", { ...handshakes, pick: 4, options: opts(1, 4) }, true, true],
    ["a pick of five", { ...handshakes, pick: 5 }, false, false],
    ["a repeat", { ...shelf, rules: [middle], repeat: true, options: opts(9, 27) }, true, true],
    [
      "an option's thing twice with no repeat",
      { ...rides, options: [{ id: "f", label: "F", things: ["cat", "cat"] }, ...letters] },
      true,
      false,
    ],
    ["a repeat of no truth", { ...handshakes, repeat: "yes" }, false, false],
    ["a repeat beside levels", { ...trip, repeat: true }, false, false],
    ["an order of no name", { ...handshakes, order: "before" }, false, false],
    ["one thing in the group", { ...handshakes, from: ["ada"] }, false, false],
    [
      "a pick past the group",
      { ...handshakes, things: beads("ada", "bo"), from: ["ada", "bo"], pick: 3 },
      true,
      false,
    ],
    ["a thing the group lacks", { ...handshakes, from: ["ada", "bo", "cy"] }, true, false],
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
    [
      "too many leaves of repeats",
      { ...without(handshakes, "options", "moves"), pick: 3, repeat: true },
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
    expect(stateValid({ grown: ["a.b.c.d.e.f.g.h.i"] })).toBe(false);
    expect(stateValid({ grown: ["s.a.m.c.e"], chosen: "8" })).toBe(true);
    expect(stateValid({ grown: ["a.b.c"], chosen: null })).toBe(true);
    for (const move of tree.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(moveValid({ grow: "bus.kite" })).toBe(true);
    const group = read(handshakes);
    const laid = play(group, tree.start(group), { "grow-all": { order: "after" } });
    expect(stateValid(laid)).toBe(true);
    expect(stateValid({ ...laid, order: "before" })).toBe(false);
    for (const move of tree.moves(group, tree.start(group))) expect(moveValid(move)).toBe(true);
    expect(moveValid({ "grow-all": {} })).toBe(true);
    expect(moveValid({ "grow-all": { order: "before" } })).toBe(false);
    expect(moveValid({ "grow-all": { by: "after" } })).toBe(false);
    expect(moveValid({ grow: "bus", choose: "6" })).toBe(false);
    expect(moveValid({ fly: "bus" })).toBe(false);
    expect(keyValid(6)).toBe(true);
    expect(keyValid("unreachable")).toBe(true);
    expect(keyValid(-1)).toBe(false);
    expect(keyValid(["dog.bus"])).toBe(true);
    expect(keyValid(["dog.bus", "cat.car"])).toBe(false);
    expect(keyValid([])).toBe(false);
    expect(keyValid(["dog-.bus"])).toBe(false);
    expect(keyValid(["teddy-bear.drum.kite"])).toBe(true);
    expect(keyValid([`${"a".repeat(13)}.bus`])).toBe(false);
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(Object.keys(handles)).toEqual(Object.keys(shell));
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});
