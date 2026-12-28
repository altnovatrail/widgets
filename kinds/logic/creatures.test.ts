import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { logic } from "./index.ts";
import type { Move, Scene, State } from "./kind.ts";
import { matchOf } from "./match.ts";
import { logicSchema, schemaId, version } from "./schema.ts";
import { supposition } from "./suppose.ts";

const read = (input: unknown): Scene => {
  const r = logic.read(input);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.scene;
};

const errorsOf = (input: unknown) => {
  const r = logic.read(input);
  return r.ok ? [] : r.errors;
};

const at = { version: 0, seed: "0" };

const play = (scene: Scene, state: State, ...moves: Move[]) =>
  moves.reduce((s, move) => {
    const played = logic.play(scene, s, move, at);
    if (!played.ok) throw new Error(played.reason);
    return played.state;
  }, state);

const yesNo = (id: string) => ({
  id,
  label: id,
  values: [
    { id: "no", label: `no ${id}` },
    { id: "yes", label: id },
  ],
});

// The task who-has-what-creature-sela: three purple creatures, Ugo's with stripes but no tail,
// Hoa's with one eye; which Sela drew, Mip.
const sela = {
  who: [
    { id: "sela", name: "Sela" },
    { id: "ugo", name: "Ugo" },
    { id: "hoa", name: "Hoa" },
  ],
  what: {
    signs: [
      {
        id: "pattern",
        label: "pattern",
        values: [
          { id: "stripes", label: "stripes" },
          { id: "spots", label: "spots" },
        ],
      },
      {
        id: "eyes",
        label: "eyes",
        values: [
          { id: "1", label: "one eye" },
          { id: "3", label: "three eyes" },
        ],
      },
      yesNo("tail"),
    ],
    cards: [
      { id: "mip", name: "Mip", signs: { pattern: "stripes", eyes: "3", tail: "yes" } },
      { id: "rok", name: "Rok", signs: { pattern: "stripes", eyes: "1", tail: "no" } },
      { id: "fen", name: "Fen", signs: { pattern: "spots", eyes: "1", tail: "yes" } },
    ],
  },
  clues: [
    {
      id: "ugo-stripes-no-tail",
      who: "ugo",
      signs: {
        all: [
          { sign: "pattern", is: "stripes" },
          { sign: "tail", is: "no" },
        ],
      },
    },
    { id: "hoa-one-eye", who: "hoa", signs: { sign: "eyes", is: "1" } },
  ],
  table: true,
  words: { untold: "It cannot be told", none: "None of them" },
  box: ["fen", "rok", "none", "mip", "untold"],
  operations: { fill: { into: "who" } },
  goal: { match: { what: "sela" } },
};

describe("cards of creatures", () => {
  test("are what, each its name and a value for every sign, read by the kind cards' code", () => {
    const scene = read(sela);
    expect(scene.row).toBeNull();
    expect(scene.signs?.map((s) => s.id)).toEqual(["pattern", "eyes", "tail"]);
    expect(scene.what.map((m) => m.id)).toEqual(["mip", "rok", "fen"]);
    expect(scene.what[1]).toEqual({
      id: "rok",
      name: "Rok",
      signs: new Map([
        ["pattern", "stripes"],
        ["eyes", "1"],
        ["tail", "no"],
      ]),
    });
    expect(scene.boxGroup).toBe("what");
    expect(scene.fill).toBe("who");
  });

  test("read a clue of signs as the name at one of the cards that meet its condition", () => {
    const scene = read(sela);
    expect(scene.clues).toEqual([
      { id: "ugo-stripes-no-tail", form: "at", name: "ugo", places: [1] },
      { id: "hoa-one-eye", form: "at", name: "hoa", places: [1, 2] },
    ]);
    const more = read({
      ...sela,
      clues: [
        { id: "sela-has-mip", who: "sela", has: "mip" },
        { id: "ugo-not-fen", who: "ugo", not: "fen" },
        { id: "hoa-tail", who: "hoa", signs: { any: [{ sign: "tail", not: "no" }] } },
      ],
    });
    expect(more.clues).toEqual([
      { id: "sela-has-mip", form: "at", name: "sela", places: [0] },
      { id: "ugo-not-fen", form: "not", name: "ugo", places: [2] },
      { id: "hoa-tail", form: "at", name: "hoa", places: [0, 2] },
    ]);
  });

  test("make the clue of signs the core's in over the cards that meet it", () => {
    const match = matchOf(read(sela));
    expect(match.clues.slice(0, 2)).toEqual(["ugo-stripes-no-tail", "hoa-one-eye"]);
    expect(match.problem.constraints.slice(0, 2)).toEqual([
      { kind: "in", variable: 1, values: [1] },
      { kind: "in", variable: 2, values: [1, 2] },
    ]);
  });

  test("answer by the core, one step for a clue of two signs, and meet by the pairs filled", () => {
    const scene = read(sela);
    expect(logic.asks?.(scene)).toMatchObject({
      key: "parts",
      parts: ["box-mip"],
      witness: {
        steps: [
          { name: "ugo", lost: ["mip", "fen"], left: ["rok"], by: ["ugo-stripes-no-tail"] },
          { name: "sela", lost: ["rok"], left: ["mip", "fen"], by: ["one-each"] },
          { name: "hoa", lost: ["mip", "rok"], left: ["fen"], by: ["hoa-one-eye", "one-each"] },
          { name: "sela", lost: ["fen"], left: ["mip"], by: ["one-each"] },
        ],
      },
    });
    const start = logic.start(scene);
    const wrong = play(
      scene,
      start,
      { fill: { at: "sela", thing: "mip" } },
      { fill: { at: "ugo", thing: "fen" } },
      { fill: { at: "hoa", thing: "rok" } },
    );
    expect(logic.meets(scene, wrong)).toBe(false);
    const right = play(
      scene,
      wrong,
      { fill: { at: "ugo", thing: "rok" } },
      { fill: { at: "hoa", thing: "fen" } },
    );
    expect(right).toEqual({
      pairs: { hoa: "fen", sela: "mip", ugo: "rok" },
      chosen: null,
    });
    expect(logic.meets(scene, right)).toBe(true);
  });

  test("give a fork's supposition its rings by the clue of signs it breaks", () => {
    const { goal: _, ...fork } = sela;
    const scene = read({ ...fork, operations: { suppose: {} } });
    // Mip has a tail: Ugo's cell under Mip is ringed.
    expect(supposition(scene, { ugo: "mip" }).breaks).toEqual({
      clue: "ugo-stripes-no-tail",
      rings: [["ugo", "mip"]],
      stranded: null,
    });
    // Rok for Hoa leaves Ugo no card: Rok, the one the clue of signs gives Ugo, is ringed.
    expect(supposition(scene, { hoa: "rok" }).breaks).toEqual({
      clue: "ugo-stripes-no-tail",
      rings: [["ugo", "rok"]],
      stranded: "ugo",
    });
  });

  test("refuse a card, a clue and a what they cannot read, each at its place", () => {
    const cards = sela.what.cards;
    expect(
      errorsOf({
        ...sela,
        what: {
          signs: sela.what.signs,
          cards: [
            { id: "Mip", name: " ", signs: { pattern: "stripes", eyes: "3", tail: "yes" } },
            { id: "rok", name: "Rok", signs: { pattern: "stripes", eyes: "2", tail: "no" } },
            { id: "fen", name: "Fen", signs: [] },
          ],
        },
      }).map((e) => e.path),
    ).toEqual([
      "/what/cards/0/id",
      "/what/cards/0/name",
      "/what/cards/1/signs/eyes",
      "/what/cards/2/signs",
    ]);
    expect(errorsOf({ ...sela, what: { cards, row: { picture: "house", count: 3 } } })).toEqual([
      { path: "/what", message: 'the member "signs" is missing' },
      { path: "/what/row", message: "no member of this name is allowed here" },
    ]);
    expect(errorsOf({ ...sela, what: { signs: sela.what.signs } })).toEqual([
      { path: "/what", message: 'the member "cards" is missing' },
    ]);
    // Mip left out, which the box still names.
    expect(errorsOf({ ...sela, what: { ...sela.what, cards: cards.slice(1) } })).toEqual([
      { path: "/what", message: "as many cards as names, 3" },
      {
        path: "/box/3",
        message: "the ID of a member of who or what, or of words the scene's words name",
      },
    ]);
    expect(errorsOf({ ...sela, clues: [{ id: "ugo-left", who: "ugo", at: ["1"] }] })).toEqual([
      {
        path: "/clues/0",
        message:
          'a clue of one form on cards: "has" or "not" a card, "one-of" several, "signs" a condition its card meets, or an "if" with its "then"',
      },
    ]);
    expect(
      errorsOf({
        ...sela,
        clues: [{ id: "ugo-hat", who: "ugo", signs: { sign: "hat", is: "yes" } }],
      }),
    ).toEqual([{ path: "/clues/0/signs/sign", message: "a sign of the scene" }]);
    expect(
      errorsOf({
        ...sela,
        clues: [{ id: "ugo-x", who: "zed", signs: { sign: "tail", is: "no" } }],
      }),
    ).toEqual([{ path: "/clues/0/who", message: "the ID of a name of who" }]);
  });

  test("refuse a clue of signs on a row", () => {
    expect(
      errorsOf({
        who: sela.who,
        what: { row: { picture: "house", count: 3 } },
        clues: [{ id: "ugo-hat", who: "ugo", signs: { sign: "hat", is: "yes" } }],
        box: ["sela", "ugo", "hoa"],
      }),
    ).toEqual([
      {
        path: "/clues/0",
        message:
          'a clue of one form on a row: "at" or "not-at" places, "next-to", "not-next-to", "right-after" or "after" a name, or an "if" with its "then"',
      },
    ]);
  });
});

describe("the schema of cards of creatures", () => {
  const ajv = new Ajv2020({ strict: true, strictTypes: false, allErrors: true });
  ajv.addSchema(logicSchema());
  const sceneValid = ajv.compile({ $ref: schemaId(version) });
  const { goal: _, ...noGoal } = sela;
  const first = sela.what.cards[0] as (typeof sela.what.cards)[number];
  const cards = (...more: unknown[]) => ({ ...sela, what: { ...sela.what, cards: more } });

  // A scene, whether the schema takes it, and whether the kind reads it.
  const samples: readonly (readonly [string, unknown, boolean, boolean])[] = [
    ["the task of Sela", sela, true, true],
    ["a fork on cards", { ...noGoal, operations: { suppose: {} } }, true, true],
    ["a clue has a card", { ...sela, clues: [{ id: "a", who: "sela", has: "mip" }] }, true, true],
    ["no signs", { ...sela, what: { cards: sela.what.cards } }, false, false],
    ["a card with no name", cards({ id: "mip", signs: first.signs }), false, false],
    ["a card's member more", cards({ ...first, picture: "drum" }), false, false],
    ["what's member more", { ...sela, what: { ...sela.what, more: 1 } }, false, false],
    [
      "cards and a row",
      { ...sela, what: { ...sela.what, row: { picture: "house", count: 3 } } },
      false,
      false,
    ],
    [
      "a clue of a row on cards",
      { ...sela, clues: [{ id: "a", who: "sela", "next-to": "ugo" }] },
      false,
      false,
    ],
    [
      "a clue of signs on things",
      {
        ...sela,
        what: [
          { id: "drum", picture: "drum" },
          { id: "kite", picture: "kite" },
          { id: "robot", picture: "robot" },
        ],
        box: ["sela", "ugo", "hoa"],
        operations: {},
        goal: { match: { what: "sela" } },
      },
      false,
      false,
    ],
    ["a goal of a row on cards", { ...sela, goal: { match: { at: "1" } } }, false, false],
    ["a card of a number in the box", { ...sela, box: ["mip", "1"] }, false, false],
    [
      "a condition nested five deep",
      {
        ...sela,
        clues: [
          {
            id: "a",
            who: "sela",
            signs: { all: [{ all: [{ all: [{ all: [{ sign: "tail", is: "no" }] }] }] }] },
          },
        ],
      },
      true,
      false,
    ],
    [
      "a card leaving a sign out",
      cards({ ...first, signs: { pattern: "stripes" } }, ...sela.what.cards.slice(1)),
      true,
      false,
    ],
    ["two cards of four names", cards(first, first), true, false],
    [
      "a condition no card meets",
      { ...sela, clues: [{ id: "a", who: "sela", signs: { sign: "eyes", is: "2" } }] },
      true,
      false,
    ],
  ];

  test.each(samples)("%s", (_, scene, schema, kind) => {
    expect(sceneValid(scene), JSON.stringify(sceneValid.errors)).toBe(schema);
    expect(logic.read(scene).ok).toBe(kind);
  });
});
