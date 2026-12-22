import { readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import type { Json } from "../../cores/kind.ts";
import { proofJson, prove, stateGraph } from "../../cores/search.ts";
import { conventions } from "../../scripts/schema-conventions.ts";
import shell from "../../shell/handles.json" with { type: "json" };
import handles from "./cards.handles.json" with { type: "json" };
import { cards, limit } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { cellId, columnId, hiddenOptions, laidOptions, parts, rowId } from "./parts.ts";
import { cardsSchema, schemaId, version } from "./schema.ts";

const yesNo = [
  { id: "no", label: "no" },
  { id: "yes", label: "yes" },
];
const signs = [
  {
    id: "colour",
    label: "colour",
    values: ["blue", "pink"].map((id) => ({ id, label: id })),
  },
  { id: "horns", label: "horns", values: yesNo },
  { id: "hat", label: "hat", values: yesNo },
];
const card = (id: string, colour: string, horns: string, hat: string) => ({
  id,
  signs: { colour, horns, hat },
});
const five = {
  id: "cards",
  cards: [
    card("A", "blue", "yes", "yes"),
    card("B", "blue", "yes", "no"),
    card("C", "pink", "no", "yes"),
    card("D", "pink", "no", "no"),
    card("E", "blue", "yes", "yes"),
  ],
};
const table = {
  columns: [
    { id: "horns", label: "horns", sign: "horns", is: "yes" },
    { id: "no-hat", label: "no hat", sign: "hat", not: "yes" },
  ],
};
const hornsNoHat = {
  all: [
    { sign: "horns", is: "yes" },
    { sign: "hat", not: "yes" },
  ],
};

function read(input: unknown): Scene {
  const r = cards.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
}

function play(scene: Scene, moves: readonly Json[]): State {
  let state = cards.start(scene);
  moves.forEach((move, version) => {
    const played = cards.play(scene, state, move as Move, { version, seed: "0" });
    if (!played.ok) throw new Error(played.reason);
    state = played.state;
  });
  return state;
}

const errorsOf = (input: unknown) => {
  const r = cards.read(input);
  return r.ok ? [] : r.errors;
};

describe("the scene", () => {
  test("is read with its defaults: no options, no taps, no table and no goal", () => {
    const scene = read({ signs, groups: [five] });
    expect(scene.options).toEqual([]);
    expect(scene.choose).toBeNull();
    expect(scene.table).toBeNull();
    expect(scene.goal).toBeNull();
    expect(scene.choosable).toEqual([]);
    expect(scene.answer).toBeNull();
    expect(scene.groups[0]?.label).toBeNull();
    expect(scene.groups[0]?.cards[0]?.text).toBeNull();
  });

  test("lets a tap choose every group's cards, then the options, where it names no group", () => {
    const scene = read({
      signs,
      groups: [five, { id: "more", cards: [card("F", "blue", "no", "no")] }],
      options: [{ id: "unsure", label: "Not sure yet" }],
      choose: {},
      table: { rows: ["more"], columns: table.columns },
    });
    expect(scene.choosable).toEqual(["A", "B", "C", "D", "E", "F", "unsure"]);
    expect(scene.choose).toEqual({
      many: false,
      from: ["cards", "more"],
      number: false,
      options: true,
      regions: false,
    });
    expect(scene.table?.rows).toEqual(["more"]);
  });

  test("names an ID twice, a sign or value the scene lacks and a card that leaves a sign out", () => {
    expect(
      errorsOf({
        signs: [signs[0], { ...signs[1], values: [yesNo[0], yesNo[0]] }, signs[0]],
        groups: [
          { id: "g", cards: [card("g", "blue", "no", "no")] },
          { id: "h", label: "", cards: [{ id: "A", text: "", signs: { colour: "red" } }] },
        ],
        options: [{ id: "A", label: "x" }],
      }),
    ).toEqual([
      { path: "/signs/1/values/1/id", message: "this ID is given twice" },
      { path: "/signs/2/id", message: "this ID is given twice" },
      { path: "/groups/0/cards/0/id", message: "this ID is given twice" },
      { path: "/groups/0/cards/0/signs/hat", message: "no sign of the scene has this ID" },
      { path: "/groups/1/label", message: "a text of 1 to 80 characters" },
      { path: "/groups/1/cards/0/text", message: "a text of 1 to 300 characters" },
      { path: "/groups/1/cards/0/signs/colour", message: 'a value of the sign "colour"' },
      { path: "/groups/1/cards/0/signs", message: 'the sign "horns" is missing' },
      { path: "/options/0/id", message: "this ID is given twice" },
    ]);
  });

  test("names what is wrong with the taps, the table and the goal", () => {
    expect(
      errorsOf({
        signs,
        groups: [five],
        choose: { many: 1, from: ["cards", "cards"] },
        table: {
          rows: ["none"],
          columns: [
            { id: "x", label: "x", sign: "wings", is: "yes" },
            { id: "x", label: "x", sign: "hat", is: "maybe" },
          ],
        },
        goal: { differs: ["horns", "wings"], among: ["cards", "none"] },
      }),
    ).toEqual([
      { path: "/choose/many", message: "true or false" },
      { path: "/choose/from/1", message: "this ID is given twice" },
      { path: "/table/rows/0", message: "a group of the scene" },
      { path: "/table/columns/0/sign", message: "a sign of the scene" },
      { path: "/table/columns/1/id", message: "this ID is given twice" },
      { path: "/table/columns/1/is", message: 'a value of the sign "hat"' },
      { path: "/goal/differs/1", message: "a sign of the scene" },
      { path: "/goal/among/1", message: "a group of the scene" },
    ]);
  });

  test("names conditions nested too deep, a literal of both or neither member and a group unknown", () => {
    const deep = { all: [{ any: [{ all: [{ any: [{ sign: "hat", is: "no" }] }] }] }] };
    expect(errorsOf({ signs, groups: [five], goal: { signs: deep } })).toEqual([
      { path: "/goal/signs/all/0/any/0/all/0", message: "conditions nested at most 4 deep" },
    ]);
    expect(
      errorsOf({
        signs,
        groups: [five],
        goal: { signs: { any: [{ sign: "hat" }, { sign: "hat", is: "no", not: "yes" }, 3] } },
      }),
    ).toEqual([
      { path: "/goal/signs/any/0", message: 'one of the members "is" and "not"' },
      { path: "/goal/signs/any/1", message: 'one of the members "is" and "not"' },
      { path: "/goal/signs/any/2", message: "an object" },
    ]);
    expect(errorsOf({ signs, groups: [five], goal: { like: "bips" } })).toEqual([
      { path: "/goal/like", message: "a group of the scene" },
    ]);
    expect(errorsOf({ signs, groups: [five], goal: 1 })).toEqual([
      { path: "/goal", message: "an object" },
    ]);
    expect(
      errorsOf({
        signs,
        groups: [{ id: "g", cards: [card("A", "blue", "no", "no")] }],
        goal: { like: "g" },
      }),
    ).toEqual([{ path: "/goal", message: "another group for the goal to range over" }]);
  });

  test("names a goal of taps that no taps meet: none, two for one choice, or a card no tap chooses", () => {
    const horns = { signs: { sign: "horns", is: "yes" } };
    const wings = {
      signs: {
        all: [
          { sign: "horns", is: "yes" },
          { sign: "horns", is: "no" },
        ],
      },
    };
    const many = "a goal whose answer is cards a tap chooses, at least one";
    const one = "a goal whose answer is one card a tap chooses";
    const more = { id: "more", cards: [card("F", "pink", "no", "no")] };
    expect(errorsOf({ signs, groups: [five], choose: {}, goal: horns })).toEqual([
      { path: "/goal", message: one },
    ]);
    expect(errorsOf({ signs, groups: [five], choose: { many: true }, goal: wings })).toEqual([
      { path: "/goal", message: many },
    ]);
    expect(
      errorsOf({
        signs,
        groups: [five, more],
        choose: { many: true, from: ["more"] },
        goal: { signs: { sign: "colour", is: "pink" } },
      }),
    ).toEqual([{ path: "/goal", message: many }]);
    expect(errorsOf({ signs, groups: [five], choose: { many: true }, goal: horns })).toEqual([]);
    expect(errorsOf({ signs, groups: [five], goal: wings })).toEqual([]);
  });
});

describe("the rules", () => {
  const one = read({ signs, groups: [five], options: [{ id: "unsure", label: "?" }], choose: {} });
  const many = read({ signs, groups: [five], choose: { many: true } });

  test("start with nothing chosen and list a tap on each card and option", () => {
    expect(cards.start(one)).toEqual({ chosen: [] });
    expect(cards.moves(one, cards.start(one)).map((m) => ("choose" in m ? m.choose : m))).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "unsure",
    ]);
  });

  test("move one choice on, or let it go at a second tap", () => {
    expect(play(one, [{ choose: "A" }, { choose: "unsure" }])).toEqual({ chosen: ["unsure"] });
    expect(play(one, [{ choose: "A" }, { choose: "A" }])).toEqual({ chosen: [] });
    const at = { version: 0, seed: "0" };
    const held = { chosen: ["A", "B"] };
    expect(cards.play(one, held, { choose: "A" }, at)).toEqual({ ok: true, state: { chosen: [] } });
    expect(cards.play(one, held, { choose: "C" }, at)).toEqual({
      ok: true,
      state: { chosen: ["C"] },
    });
  });

  test("add to many choices, kept sorted, and take one away at a second tap", () => {
    expect(play(many, [{ choose: "E" }, { choose: "B" }, { choose: "D" }])).toEqual({
      chosen: ["B", "D", "E"],
    });
    expect(play(many, [{ choose: "E" }, { choose: "B" }, { choose: "E" }])).toEqual({
      chosen: ["B"],
    });
  });

  test("count no ID of a state from outside that no tap chooses, nor one given twice", () => {
    const odd = { chosen: ["E", "Z", "B", "B"] } as State;
    expect(cards.play(many, odd, { choose: "A" }, { version: 0, seed: "0" })).toEqual({
      ok: true,
      state: { chosen: ["A", "B", "E"] },
    });
    expect(
      cards.play(
        many,
        { chosen: 3 } as unknown as State,
        { choose: "A" },
        { version: 0, seed: "0" },
      ),
    ).toEqual({
      ok: true,
      state: { chosen: ["A"] },
    });
  });

  test("refuse what is no tap, an ID of no part and a part no tap chooses", () => {
    const pen = read({ signs, groups: [five] });
    const at = { version: 0, seed: "0" };
    const start = cards.start(one);
    for (const move of [null, "A", { choose: 1 }, { choose: "A", many: true }, {}]) {
      expect(cards.play(one, start, move as unknown as Move, at)).toEqual({
        ok: false,
        reason: "not-a-move",
      });
    }
    expect(cards.play(one, start, { choose: "Z" }, at)).toEqual({ ok: false, reason: "no-part" });
    expect(cards.play(pen, start, { choose: "A" }, at)).toEqual({
      ok: false,
      reason: "not-choosable",
    });
    expect(cards.moves(pen, start)).toEqual([]);
  });
});

describe("the goal", () => {
  const answer = (goal: unknown, groups: unknown[] = [five]) =>
    read({ signs, groups, goal }).answer;

  test("is met by the cards of a condition, all of its literals or any", () => {
    expect(answer({ signs: hornsNoHat })?.parts).toEqual(["B"]);
    expect(
      answer({
        signs: {
          any: [
            { sign: "colour", is: "pink" },
            { sign: "hat", not: "yes" },
          ],
        },
      })?.parts,
    ).toEqual(["B", "C", "D"]);
  });

  test("learns a group's shared values and ranges over every other group", () => {
    const bips = {
      id: "bips",
      cards: [card("b1", "blue", "yes", "no"), card("b2", "pink", "yes", "no")],
    };
    const got = answer({ like: "bips" }, [bips, five]);
    expect(got?.parts).toEqual(["B"]);
    expect(got?.witness).toEqual({
      rule: {
        all: [
          { sign: "horns", is: "yes" },
          { sign: "hat", is: "no" },
        ],
      },
      rows: [
        { card: "A", fits: [true, false] },
        { card: "B", fits: [true, true] },
        { card: "C", fits: [false, false] },
        { card: "D", fits: [false, true] },
        { card: "E", fits: [true, false] },
      ],
    });
    expect(answer({ like: "bips", among: ["bips", "cards"] }, [bips, five])?.parts).toEqual([
      "B",
      "b1",
      "b2",
    ]);
  });

  test("finds the cards that differ from every other by the signs named alone", () => {
    expect(answer({ differs: ["horns", "hat"] })?.parts).toEqual(["B", "C", "D"]);
    const got = answer({ differs: ["horns"] });
    expect(got?.parts).toEqual([]);
    expect(got?.witness).toEqual({
      rule: { differs: ["horns"] },
      rows: [
        { card: "A", same: "B" },
        { card: "B", same: "A" },
        { card: "C", same: "D" },
        { card: "D", same: "C" },
        { card: "E", same: "A" },
      ],
    });
  });

  test("sorts the parts by UTF-16 code units, whatever the scene's order", () => {
    const mixed = {
      id: "cards",
      cards: ["b", "a", "B", "Z_", "1"].map((id) => card(id, "blue", "no", "no")),
    };
    expect(answer({ signs: { sign: "hat", is: "no" } }, [mixed])?.parts).toEqual([
      "1",
      "B",
      "Z_",
      "a",
      "b",
    ]);
  });

  test("is met by a state that holds its cards chosen and nothing more", () => {
    const scene = read({
      signs,
      groups: [five],
      choose: { many: true },
      goal: { signs: hornsNoHat },
    });
    expect(cards.meets(scene, { chosen: ["B"] })).toBe(true);
    expect(cards.meets(scene, { chosen: ["B", "Z"] })).toBe(true);
    expect(cards.meets(scene, { chosen: ["A", "B"] })).toBe(false);
    expect(cards.meets(scene, { chosen: [] })).toBe(false);
    const none = read({ signs, groups: [five] });
    expect(cards.hasGoal(none)).toBe(false);
    expect(cards.meets(none, { chosen: [] })).toBe(false);
    expect(cards.asks?.(none)).toEqual({ key: "fewest" });
  });

  test("is proved by its parts on a scene a tap cannot meet it in, and its graph leads to them by taps", () => {
    const pen = { signs, groups: [five], goal: { signs: { sign: "horns", is: "yes" } } };
    expect(proofJson(prove(cards, pen, "0"))).toMatchObject({
      key: ["A", "B", "E"],
      asks: "parts",
    });
    const taps = { ...pen, choose: { many: true } };
    const graph = stateGraph(cards, taps, "0");
    if (!graph.ok) throw new Error("undecided");
    expect(graph.graph.asks).toBe("parts");
    expect(graph.graph.nodes[0]?.distance).toBe(3);
  });
});

describe("the parts", () => {
  test("are each group and its cards, the options, and the table's rows, columns and cells", () => {
    const scene = read({
      signs,
      groups: [
        { id: "g", cards: [card("A", "blue", "no", "no")] },
        { id: "h", cards: [card("B", "blue", "no", "no")] },
      ],
      options: [{ id: "unsure", label: "?" }],
      table: { rows: ["h"], columns: table.columns },
    });
    expect(parts(scene).map((part) => `${part.of} ${part.id}`)).toEqual([
      "group g",
      "card A",
      "group h",
      "card B",
      "option unsure",
      "row row:B",
      "column col:horns",
      "column col:no-hat",
      "cell cell:B:horns",
      "cell cell:B:no-hat",
    ]);
    expect([rowId("A"), columnId("x"), cellId("A", "x")]).toEqual(["row:A", "col:x", "cell:A:x"]);
  });

  test("leave out a column a step hides with its cells, and the whole table once all are", () => {
    const scene = read({
      signs,
      groups: [{ id: "g", cards: [card("A", "blue", "no", "no")] }],
      options: [{ id: "unsure", label: "?" }],
      table: { columns: table.columns },
    });
    const ids = (hidden: readonly string[]) => parts(scene, hidden).map((part) => part.id);
    expect(ids([])).toEqual(parts(scene).map((part) => part.id));
    expect(ids(["col:horns"])).toEqual([
      "g",
      "A",
      "unsure",
      "row:A",
      "col:no-hat",
      "cell:A:no-hat",
    ]);
    expect(ids(["col:horns", "col:no-hat"])).toEqual(["g", "A", "unsure"]);
    // A part the kind cannot hide stays, as does one of no such ID.
    const kept = ["g", "A", "row:A", "cell:A:horns", "col:none"];
    expect(ids(kept)).toEqual(ids([]));
    expect(ids([...kept, "col:no-hat"])).toEqual([
      "g",
      "A",
      "unsure",
      "row:A",
      "col:horns",
      "cell:A:horns",
    ]);
  });

  test("lay the options that lay a count after the others, and leave out an option a step hides", () => {
    // The fork of the lesson on counting: three counts, then the numbers to choose.
    const fork = JSON.parse(
      readFileSync(new URL("vectors/lesson-count-fork.json", import.meta.url), "utf8"),
    ).scene;
    const scene = read(fork);
    const counts = ["every", "strawberries", "kinds"];
    const numbers = ["n2", "n3", "n4", "n7"];
    expect(fork.options.map((o: { id: string }) => o.id)).toEqual([...counts, ...numbers]);
    const ids = (hidden: readonly string[]) =>
      parts(scene, hidden)
        .filter((part) => part.of === "option")
        .map((part) => part.id);
    expect(laidOptions(scene).map((o) => o.id)).toEqual([...numbers, ...counts]);
    expect(ids([])).toEqual([...numbers, ...counts]);
    expect(ids(counts)).toEqual(numbers);
    expect(ids(["n3"])).toEqual(["n2", "n4", "n7", ...counts]);
    expect(parts(scene, counts).filter((p) => p.of !== "option")).toEqual(
      parts(scene).filter((p) => p.of !== "option"),
    );
    expect([...hiddenOptions(scene, ["kinds", "g", "g-pear-1", "col:x", "none"])]).toEqual([
      "kinds",
    ]);
  });

  test("lay the table's rows in the order its rows name their groups", () => {
    const scene = read({
      signs,
      groups: [
        { id: "g", cards: [card("A", "blue", "no", "no")] },
        { id: "h", cards: [card("B", "blue", "no", "no")] },
      ],
      table: { rows: ["h", "g"], columns: table.columns },
    });
    expect(
      parts(scene)
        .filter((part) => part.of === "row")
        .map((part) => part.id),
    ).toEqual(["row:B", "row:A"]);
  });

  test("have IDs the protocol takes for a part's, the longest too", () => {
    const longest = cellId("A".repeat(24), "a".repeat(24));
    expect(longest).toMatch(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/);
  });
});

describe("the schema", () => {
  test("is the file kinds/cards/cards.schema.json", async () => {
    const text = `${JSON.stringify(cardsSchema(), null, 2)}\n`;
    await expect(text).toMatchFileSnapshot("./cards.schema.json");
  });

  test("names its version in its $id and keeps the conventions of the format's schemas", () => {
    expect(cardsSchema().$id).toBe(schemaId(version));
    expect(conventions(cardsSchema())).toEqual([]);
  });

  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(cardsSchema());
  const id = schemaId(version);
  const sceneValid = ajv.compile({ $ref: id });
  const moveValid = ajv.compile({ $ref: `${id}#/$defs/move`, unevaluatedProperties: false });
  const stateValid = ajv.compile({ $ref: `${id}#/$defs/state`, unevaluatedProperties: false });
  const keyValid = ajv.compile({ $ref: `${id}#/$defs/key` });

  const base = { signs, groups: [five] };
  // A scene, whether the schema takes it, and whether the kind reads it. The kind refuses some
  // that the schema takes — an ID twice, a sign the scene lacks —, never the reverse.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["cards only to look at", base, true, true],
    [
      "every part",
      {
        ...base,
        options: [{ id: "unsure", label: "Not sure yet" }],
        choose: { many: true, from: ["cards"] },
        table,
        goal: { signs: { any: [hornsNoHat, { sign: "colour", is: "pink" }] }, among: ["cards"] },
      },
      true,
      true,
    ],
    [
      "a group's rule",
      {
        signs,
        groups: [five, { id: "bips", cards: [card("b1", "blue", "no", "no")] }],
        goal: { like: "bips" },
      },
      true,
      true,
    ],
    ["the odd one out", { ...base, goal: { differs: ["hat"] } }, true, true],
    [
      "a card of a task",
      {
        signs,
        groups: [{ id: "t", cards: [{ ...card("t1", "blue", "no", "no"), text: "Which?" }] }],
      },
      true,
      true,
    ],
    ["no groups", { signs }, false, false],
    ["a member more", { ...base, title: "x" }, false, false],
    ["no sign", { signs: [], groups: [five] }, false, false],
    [
      "a card's ID with a colon",
      { signs, groups: [{ id: "g", cards: [card("a:b", "blue", "no", "no")] }] },
      false,
      false,
    ],
    [
      "a sign's ID in capitals",
      { signs: [{ ...signs[0], id: "Colour" }], groups: [five] },
      false,
      false,
    ],
    [
      "a card with a member more",
      { signs, groups: [{ id: "g", cards: [{ ...card("A", "blue", "no", "no"), picture: 1 }] }] },
      false,
      false,
    ],
    ["a goal of two forms", { ...base, goal: { like: "cards", differs: ["hat"] } }, false, false],
    ["a goal of no form", { ...base, goal: { among: ["cards"] } }, false, false],
    [
      "a literal of both members",
      { ...base, goal: { signs: { sign: "hat", is: "no", not: "yes" } } },
      false,
      false,
    ],
    [
      "a literal beside a join",
      { ...base, goal: { signs: { sign: "hat", is: "no", all: [] } } },
      false,
      false,
    ],
    ["an empty join", { ...base, goal: { signs: { all: [] } } }, false, false],
    [
      "a column of no value",
      { ...base, table: { columns: [{ id: "x", label: "x", sign: "hat" }] } },
      false,
      false,
    ],
    ["taps of many as a word", { ...base, choose: { many: "yes" } }, false, false],
    // A label's length counts characters, as the schema's does, not the halves of one past the
    // basic plane.
    [
      "a label of 80 characters past the basic plane",
      { ...base, options: [{ id: "u", label: "\u{1F600}".repeat(80) }] },
      true,
      true,
    ],
    [
      "a label of 81 characters past the basic plane",
      { ...base, options: [{ id: "u", label: "\u{1F600}".repeat(81) }] },
      false,
      false,
    ],
    ["an ID twice", { signs, groups: [five, five] }, true, false],
    [
      "a sign the scene lacks",
      { ...base, goal: { signs: { sign: "wings", is: "yes" } } },
      true,
      false,
    ],
    [
      "a group sharing no value",
      {
        signs: [signs[0]],
        groups: [
          {
            id: "g",
            cards: [
              { id: "A", signs: { colour: "blue" } },
              { id: "B", signs: { colour: "pink" } },
            ],
          },
        ],
        goal: { like: "g" },
      },
      true,
      false,
    ],
  ];

  test.each(samples)("takes %s as the kind reads it", (_name, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(cards.read(scene).ok).toBe(kind);
  });

  test("takes the moves, states and keys the kind makes, and no other", () => {
    const scene = read({ ...base, choose: { many: true }, goal: { signs: hornsNoHat } });
    const state = play(scene, [{ choose: "E" }, { choose: "A" }]);
    expect(stateValid(state)).toBe(true);
    for (const move of cards.moves(scene, state)) expect(moveValid(move)).toBe(true);
    expect(keyValid(scene.answer?.parts)).toBe(true);
    expect(keyValid([])).toBe(true);
    expect(moveValid({ choose: "A", many: true })).toBe(false);
    expect(stateValid({ chosen: ["A", "A"] })).toBe(false);
    expect(keyValid(["A", "A"])).toBe(false);
    expect(keyValid(3)).toBe(true);
    expect(keyValid(-1)).toBe(false);
  });
});

describe("within the limits", () => {
  const many = (n: number) => ({
    signs,
    groups: [
      { id: "g", cards: Array.from({ length: n }, (_, i) => card(`c${i}`, "blue", "no", "no")) },
    ],
    options: [{ id: "unsure", label: "?" }],
    choose: { many: true },
    goal: { signs: { sign: "hat", is: "no" } },
  });

  test("proves eleven cards and options to choose many of, and not twelve", () => {
    expect(proofJson(prove(cards, many(10), "0"))).toMatchObject({ asks: "parts" });
    const graph = stateGraph(cards, many(10), "0");
    expect(graph.ok && graph.graph.nodes.length).toBe(2 ** 11);
    expect(2 ** 11).toBeLessThanOrEqual(limit);
    expect(proofJson(prove(cards, many(11), "0"))).toEqual({ undecided: "limit" });
  });
});

test("the handles file opens with the shell's handles, as they are", () => {
  expect(handles.handles.slice(0, shell.handles.length)).toEqual(shell.handles);
});

// spec's example of a handles file is the one of cards, which the copy of the protocol carries,
// so a change of either the kind's handles or spec's example fails here until both agree. The
// handles named here are those the example has yet to take, each with the words the example has of
// it now, none for a new handle it lacks; a row «В реестр spec» asks spec for each. Any change of
// the example's text of one fails here, until it leaves this list, so the two never drift apart
// unseen.
const ahead: Readonly<Record<string, string | undefined>> = {
  choose:
    "Choose a card or an option by its ID, as the learner would by a tap: where a tap chooses one, the choice moves to it; where taps choose many, it is added to them; one chosen already is let go. Refused where the scene has no such card or option, or where no tap of the scene chooses it. The learner can undo it.",
  fill: undefined,
  suppose: undefined,
  show_answer:
    "Show the answer the solver reads off the scene: ring the cards that meet the goal; on a goal of counts, write in green on each card it counts its number, in order, afresh in each group or kind the goal compares, and ring the option that names the answer in place of the cards; on a goal of tiles, lay in green the tile that fills the gap the right way round, or write in green the dots of a hidden half or under each cloud, and ring the answer's tiles or the option of its number; and put a tick in each cell of the table of signs whose card meets its column's condition and a cross in the others. It chooses and lays nothing, and stays until clear or your next reply. Refused where the scene has no goal.",
};

test("the handles file is spec's example of the handles of cards, name for name and word for word, but for those the example has yet to take", () => {
  const example = new URL(
    "../../widget-protocol/examples/handles/valid/cards.yaml",
    import.meta.url,
  );
  type Spec = { readonly name: string; readonly description: string };
  type File = { readonly handles: readonly Spec[] };
  const theirs = parse(readFileSync(example, "utf8")) as File;
  const ours = handles as File;
  const outside = (file: File) => ({
    ...file,
    handles: file.handles.filter((h) => !Object.hasOwn(ahead, h.name)),
  });
  expect(outside(ours)).toEqual(outside(theirs));
  for (const [name, words] of Object.entries(ahead)) {
    const own = ours.handles.find((h) => h.name === name);
    const their = theirs.handles.find((h) => h.name === name);
    expect(own, name).toBeDefined();
    expect(their?.description, name).toBe(words);
    expect(own?.description, name).not.toBe(words);
    // Beside the words, the example's handle is the kind's: its name, class and schema.
    if (their !== undefined)
      expect({ ...their, description: "" }, name).toEqual({ ...own, description: "" });
  }
});
