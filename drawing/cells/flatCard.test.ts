// The card of the flat panel of cells: laid at the brief's sizes on a phone's panel and at the test
// host's width, its mirror along each edge and ⟳ beside it; its squares, dots and signs laid as the
// card lies, their parts following it; a tap on ⟳ and on the mirror; the key's fourth step played
// by taps to the brief's state; the turn and the mirror played as a motion; and the tasks the lesson
// gives for practice, seen flat with the mirror their statements place, laid within their panel.
import { describe, expect, test } from "vitest";
import { cells as kind } from "../../kinds/cells/index.ts";
import type { Move, Scene } from "../../kinds/cells/kind.ts";
import { MIRROR_PART, TURN_PART } from "../../kinds/cells/parts.ts";
import { PAGE_WIDTH, PHONE_WIDTH } from "../../template/host.ts";
import { flat, middle, named, PANEL, read, stateAfter, within, written } from "./flat.fixture.ts";
import { flatLayout, flatParts, flatShown } from "./flat.ts";
import { CARD_MS, CARD_SIZES, cardMotion, cardTransform, lieIn, MIRROR_REACH } from "./flatCard.ts";
import { tap, targets } from "./flatGesture.ts";
import { wordSaid } from "./flatPictures.ts";
import { SLIDE } from "./tablePieces.ts";

/** A card of the key's sheet with its mirror at an edge, seen flat. */
const mirrored = (edge: string): Scene =>
  read({ ...written("mirror-and-turn-key"), operations: { card: { mirror: edge } } });

/** The part of an ID among a state's parts. */
const partOf = (scene: Scene, moves: readonly Move[], id: string, width = PANEL) => {
  const l = flatLayout(scene, width);
  return flatParts(scene, stateAfter(scene, ...moves), l, "en").find((p) => p.id === id);
};

const turn: Move = { card: { turn: "clockwise" } };

describe("the card's layout", () => {
  test("is the brief's on a phone: squares of 56, the card 112 across, ⟳ 40 beside it", () => {
    const l = flatLayout(named("mirror-and-turn-key"), PANEL);
    expect(l.side).toBe(56);
    expect(l.sheet).toMatchObject({ width: 112, height: 112, x: 93 });
    expect(l.card?.turn).toEqual({
      x: 93 + 112 + CARD_SIZES.phone.gap,
      y: 58,
      width: 40,
      height: 40,
    });
    expect(l.card?.mirror).toBeNull();
    // The card lays none of its squares in the layout: the state lays them as the card lies.
    expect(l.ground).toBe(0);
    const onSheet = (f: { look: string; x?: number; y?: number }) =>
      f.look.startsWith("flat-cell") && (f.y ?? 0) < l.sheet.y + l.sheet.height;
    expect(l.figures.filter(onSheet)).toEqual([]);
  });

  test("is in squares of 96 at the test host's width", () => {
    const l = flatLayout(named("mirror-and-turn-key"), PAGE_WIDTH);
    expect(l.side).toBe(96);
    expect(l.card?.turn.width).toBe(48);
  });

  test("lays the mirror along its edge, off it, with a part 24 across, and ⟳ clear of it", () => {
    for (const edge of ["top", "right", "bottom", "left"]) {
      const l = flatLayout(mirrored(edge), PANEL);
      const { sheet } = l;
      const mirror = l.card?.mirror;
      expect(mirror?.edge).toBe(edge);
      const bar = mirror?.bar ?? { x: 0, y: 0, width: 0, height: 0 };
      const across = edge === "left" || edge === "right";
      expect(across ? bar.height : bar.width, edge).toBe(sheet.width);
      expect(across ? bar.width : bar.height, edge).toBe(CARD_SIZES.phone.bar);
      expect(Math.min(mirror?.box.width ?? 0, mirror?.box.height ?? 0), edge).toBe(MIRROR_REACH);
      const off = CARD_SIZES.phone.off;
      if (edge === "top") expect(bar.y + bar.height + off).toBe(sheet.y);
      if (edge === "bottom") expect(bar.y).toBe(sheet.y + sheet.height + off);
      if (edge === "left") expect(bar.x + bar.width + off).toBe(sheet.x);
      if (edge === "right") expect(bar.x).toBe(sheet.x + sheet.width + off);
      // ⟳ stands at the right, or at the left where the mirror is at the right.
      const t = l.card?.turn ?? { x: 0, y: 0, width: 0, height: 0 };
      expect(t.x > sheet.x, edge).toBe(edge !== "right");
      expect(t.x >= 0 && t.x + t.width <= PANEL, edge).toBe(true);
      expect(l.figures.some((f) => f.look === "flat-mirror")).toBe(true);
    }
  });

  test("keeps a card of 3 by 3 with its mirror at the right within a phone's panel", () => {
    const scene = read({
      sheet: { rows: 3, cols: 3, marks: { A1: { color: "blue" } } },
      view: "flat",
      operations: { card: { mirror: "right" } },
    });
    const l = flatLayout(scene, PANEL);
    expect(l.side).toBe(48);
    const panel = { x: 0, y: 0, width: PANEL, height: l.height };
    for (const part of flatParts(scene, kind.start(scene), l, "en")) {
      expect(within(part.box, panel), part.id).toBe(true);
    }
  });
});

describe("the card as it lies", () => {
  test("lays its squares, tiles and dot on the squares they lie on now", () => {
    const scene = named("mirror-and-turn-key");
    const l = flatLayout(scene, PANEL);
    const shown = flatShown(scene, stateAfter(scene, turn), l);
    const tiles = shown.card.figures.filter((f) => f.look.startsWith("flat-tile"));
    // Turned a quarter: yellow from the top left to the top right, blue from the bottom left to
    // the top left; the dot from the top right corner to the bottom right.
    expect(tiles).toEqual([
      expect.objectContaining({ look: "flat-tile yellow", x: 149, y: l.sheet.y }),
      expect.objectContaining({ look: "flat-tile blue", x: 93, y: l.sheet.y }),
    ]);
    expect(shown.card.figures.find((f) => f.look === "flat-dot red")).toMatchObject({
      cx: 205,
      cy: l.sheet.y + 112,
      r: 6,
    });
    expect(shown.card.figures.filter((f) => f.look === "flat-cell")).toHaveLength(4);
  });

  test("moves its squares' and its dot's parts with it, and says how it lies on ⟳", () => {
    const scene = named("mirror-and-turn-key");
    const before = partOf(scene, [], "A1");
    const after = partOf(scene, [turn], "A1");
    expect(before?.box.x).toBe(93);
    expect(after?.box.x).toBe(149);
    expect(after?.label).toBe("yellow square");
    expect(partOf(scene, [], "A2")?.label).toBe("empty");
    const dot = partOf(scene, [turn], "sign-1");
    expect(dot?.label).toBe("red dot");
    expect(middle(dot?.box ?? { x: 0, y: 0, width: 0, height: 0 })).toEqual({
      x: 205,
      y: (flatLayout(scene, PANEL).sheet.y ?? 0) + 112,
    });
    expect(Math.min(dot?.box.width ?? 0, dot?.box.height ?? 0)).toBeGreaterThanOrEqual(24);
    expect(partOf(scene, [], TURN_PART)?.look).toBe("");
    expect(partOf(scene, [turn], TURN_PART)?.look).toBe("the card turned a quarter");
    const fork = named("mirror-and-turn-fork");
    expect(
      partOf(
        fork,
        [{ card: { turn: "clockwise", quarters: 2 } }, { card: { mirror: "right" } }],
        TURN_PART,
      )?.look,
    ).toBe("the card mirrored, the card turned half round");
    expect(partOf(fork, [], MIRROR_PART)?.label).toBe("mirror at the right");
  });

  test("lays a sign turned with the card", () => {
    const scene = flat("mirror-and-turn-sun-card-quarter-turn");
    const l = flatLayout(scene, PANEL);
    const sun = (moves: readonly Move[]) =>
      flatShown(scene, stateAfter(scene, ...moves), l).card.stamps.find((s) =>
        s.look.includes("sun"),
      );
    expect(sun([])?.box).not.toEqual(sun([turn])?.box);
    expect(sun([])?.figures).not.toEqual(sun([turn])?.figures);
    expect(flatParts(scene, kind.start(scene), l, "en").find((p) => p.id === "sign-1")?.label).toBe(
      "sun",
    );
    expect(flatParts(scene, kind.start(scene), l, "ru").find((p) => p.id === "sign-2")?.label).toBe(
      "красная точка",
    );
  });

  test("lays a side's band along the side as the card lies, and takes no part for a number", () => {
    const scene = read({
      sheet: {
        rows: 2,
        cols: 2,
        side_marks: { "v1:A": { color: "green" } },
        node_marks: { "v1:h1": { number: 3 } },
      },
      view: "flat",
      operations: { card: {} },
    });
    const l = flatLayout(scene, PANEL);
    const band = (moves: readonly Move[]) =>
      flatShown(scene, stateAfter(scene, ...moves), l).card.figures.find((f) =>
        f.look.startsWith("flat-band"),
      );
    // Upright it runs down between A1 and A2; turned a quarter, across between A2 and B2.
    expect(band([])).toMatchObject({ height: 56 });
    expect(band([turn])).toMatchObject({ width: 56 });
    const parts = flatParts(scene, kind.start(scene), l, "en");
    // The node's number, first of the marks, is no dot and no sign: the band is the second.
    expect(parts.find((p) => p.id === "sign-1")).toBeUndefined();
    expect(parts.find((p) => p.id === "sign-2")?.label).toBe("green band");
  });
});

describe("a tap on the card", () => {
  test("on ⟳ turns the card a quarter, and on the mirror shows it as the mirror does", () => {
    const fork = named("mirror-and-turn-fork");
    const l = flatLayout(fork, PANEL);
    const at = (id: string) => targets(fork, l).find((t) => t.id === id)?.box;
    const turnBox = at(TURN_PART);
    const mirrorBox = at(MIRROR_PART);
    if (turnBox === undefined || mirrorBox === undefined) throw new Error("no target");
    expect(tap(fork, l, middle(turnBox), middle(turnBox), null)?.move).toEqual(turn);
    expect(tap(fork, l, middle(mirrorBox), middle(mirrorBox), null)?.move).toEqual({
      card: { mirror: "right" },
    });
    // The card's squares take no tap: they are the pen's to mark.
    expect(targets(fork, l).map((t) => t.id)).toEqual([
      MIRROR_PART,
      TURN_PART,
      "option-a",
      "option-b",
      "option-c",
    ]);
  });

  test("plays the key's fourth step to the state the brief compares", () => {
    const key = named("mirror-and-turn-key");
    for (const width of [PANEL, PAGE_WIDTH]) {
      const l = flatLayout(key, width);
      const box = targets(key, l).find((t) => t.id === TURN_PART)?.box;
      if (box === undefined) throw new Error("no ⟳");
      const move = tap(key, l, middle(box), middle(box), null)?.move as Move;
      const played = kind.play(key, kind.start(key), move, { version: 0, seed: "0" });
      expect(played.ok && played.state).toEqual({
        marks: { A1: { color: "yellow" }, B1: { color: "blue" } },
        card: { turn: 1, mirrored: false },
        option: null,
      });
    }
  });
});

describe("the card's motion", () => {
  test("turns by the quarters between two lies, or turns over about a line along the mirror", () => {
    expect(cardMotion({ turn: 0, mirrored: false }, { turn: 0, mirrored: false })).toBeUndefined();
    expect(cardMotion({ turn: 3, mirrored: false }, { turn: 1, mirrored: false })).toEqual({
      quarters: 2,
    });
    // A quarter back, as an undo takes it, turns back; two lies no one mirror joins jump at once.
    expect(cardMotion({ turn: 1, mirrored: false }, { turn: 0, mirrored: false })).toEqual({
      quarters: -1,
    });
    expect(cardMotion({ turn: 0, mirrored: false }, { turn: 1, mirrored: true })).toBeUndefined();
    expect(cardTransform({ quarters: -1 }, 0, [0, 0])).toBe("rotate(90 0 0)");
    expect(cardMotion({ turn: 0, mirrored: false }, { turn: 0, mirrored: true })).toEqual({
      across: true,
    });
    expect(cardMotion({ turn: 0, mirrored: false }, { turn: 2, mirrored: true })).toEqual({
      across: false,
    });
    expect(lieIn({ marks: {} })).toEqual({ turn: 0, mirrored: false });
    expect(CARD_MS).toBe(SLIDE);
  });

  test("lays the card turned back by the way still to go, edge on half way through a mirror", () => {
    const centre = [100, 50] as const;
    expect(cardTransform({ quarters: 1 }, 0, centre)).toBe("rotate(-90 100 50)");
    expect(cardTransform({ quarters: 2 }, 0.5, centre)).toBe("rotate(-90 100 50)");
    expect(cardTransform({ quarters: 1 }, 1, centre)).toBeUndefined();
    expect(cardTransform(undefined, 0, centre)).toBeUndefined();
    expect(cardTransform({ across: true }, 0, centre)).toBe(
      "translate(100 50) scale(-1 1) translate(-100 -50)",
    );
    expect(cardTransform({ across: false }, 0.5, centre)).toBe(
      "translate(100 50) scale(1 0) translate(-100 -50)",
    );
  });
});

/**
 * The tasks of cards the lesson gives for practice, as a module's scene lays each: seen flat, with
 * the mirror its statement places.
 */
const PRACTICE: readonly (readonly [string, string | undefined])[] = [
  ["mirror-and-turn-four-part-card-mirror", "right"],
  ["mirror-and-turn-green-corner-bottom-mirror", "bottom"],
  ["mirror-and-turn-quarter-turn-green-corner", undefined],
];

describe("the tasks the lesson gives for practice", () => {
  test("are laid within their panel, every target 24 by 24, every option tapped", () => {
    for (const [file, mirror] of PRACTICE) {
      const scene = read({
        ...written(file),
        view: "flat",
        operations: { card: mirror === undefined ? {} : { mirror } },
      });
      for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        const state = kind.start(scene);
        for (const part of flatParts(scene, state, l, "en")) {
          expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
        }
        for (const target of targets(scene, l, state)) {
          expect(Math.min(target.box.width, target.box.height), target.id).toBeGreaterThanOrEqual(
            24,
          );
        }
        const options = targets(scene, l, state).filter((t) => t.id.startsWith("option-"));
        expect(options).toHaveLength(5);
        const answer = options.find((t) => t.id === "option-c") ?? options[0];
        if (answer === undefined) throw new Error("no option");
        expect(tap(scene, l, middle(answer.box), middle(answer.box), null)?.move).toEqual({
          option: answer.id.slice("option-".length),
        });
      }
    }
  });
});

describe("letters on a card", () => {
  const key = named("mirror-and-turn-2-key");
  const letters = (scene: Scene, moves: readonly Move[], width = PANEL) =>
    flatShown(scene, stateAfter(scene, ...moves), flatLayout(scene, width)).card.stamps.filter(
      (s) => s.look === "flat-letter",
    );
  const text = (s: { figures: readonly { el: string; text?: string }[] }) =>
    s.figures.map((f) => (f.el === "text" ? f.text : "")).join("");

  test("lays the word along the middle line, each letter in from the card's edge", () => {
    const l = flatLayout(key, PANEL);
    const laid = letters(key, []);
    expect(laid.map(text)).toEqual(["T", "O", "Y"]);
    const side = l.side;
    const middles = laid.map((s) => [s.box.x + s.box.width / 2, s.box.y + s.box.height / 2]);
    const round = (v: number) => Math.round(v * 100) / 100;
    expect(middles.map(([x]) => round((x ?? 0) - l.sheet.x))).toEqual(
      [0.35 * side, side, 1.65 * side].map(round),
    );
    for (const [, y] of middles) expect(y).toBe(l.sheet.y + side);
    // Upright, a letter is written as it is.
    expect(laid.every((s) => s.within === undefined)).toBe(true);
  });

  test("goes across in the mirror, each letter mirrored, and stands on its side once turned", () => {
    const mirroredWord = letters(key, [{ card: { mirror: "right" } }]);
    const byX = [...mirroredWord].sort((a, b) => a.box.x - b.box.x);
    expect(byX.map(text)).toEqual(["Y", "O", "T"]);
    expect(byX.every((s) => s.within === "translate(100 0) scale(-1 1)")).toBe(true);
    const onSide = letters(key, [turn]);
    expect(new Set(onSide.map((s) => s.box.x)).size).toBe(1);
    expect(onSide.every((s) => s.within === "rotate(90 50 50)")).toBe(true);
    const below = letters(key, [
      { card: { turn: "clockwise", quarters: 2 } },
      { card: { mirror: "right" } },
    ]);
    expect(below.every((s) => s.within === "rotate(180 50 50) translate(100 0) scale(-1 1)")).toBe(
      true,
    );
  });

  test("numbers the letters after the dot, from the left, each labelled by its letter", () => {
    const l = flatLayout(key, PANEL);
    const parts = flatParts(key, kind.start(key), l, "en");
    const signs = parts.filter((p) => p.id.startsWith("sign-"));
    expect(signs.map((p) => [p.id, p.label])).toEqual([
      ["sign-1", "red dot"],
      ["sign-2", "letter T"],
      ["sign-3", "letter O"],
      ["sign-4", "letter Y"],
    ]);
    const ru = named("mirror-and-turn-2-key-ru");
    expect(
      flatParts(ru, kind.start(ru), flatLayout(ru, PANEL), "ru")
        .filter((p) => p.id.startsWith("sign-"))
        .map((p) => p.label),
    ).toEqual(["красная точка", "буква М", "буква О", "буква Х"]);
    // Each letter's part follows it as the card lies.
    const after = flatParts(key, stateAfter(key, { card: { mirror: "right" } }), l, "en");
    expect(after.find((p) => p.id === "sign-2")?.box.x).toBeGreaterThan(
      after.find((p) => p.id === "sign-4")?.box.x ?? 0,
    );
  });

  test("says each picture's word as it reads, and how it stands", () => {
    const l = flatLayout(key, PANEL);
    const labels = flatParts(key, kind.start(key), l, "en")
      .filter((p) => p.id.startsWith("option-"))
      .map((p) => p.label);
    expect(labels[2]).toContain("the word Y O T");
    expect(labels[3]).toContain("the word T O Y");
    const solo = named("mirror-and-turn-cells-word-in-mirror");
    const ru = flatParts(solo, kind.start(solo), flatLayout(solo, PANEL), "ru")
      .filter((p) => p.id.startsWith("option-"))
      .map((p) => p.label);
    expect(ru[0]).toContain("слово T U H, вверх ногами");
    expect(ru[3]).toContain("слово H U T, повёрнуто на четверть");
    expect(ru[4]).toContain("слово T U H");
  });

  test("says a word turned three quarters apart from one turned a quarter, and each letter where they differ", () => {
    const said = (marks: Record<string, unknown>, lang: "en" | "ru" = "en") =>
      wordSaid(
        read({
          sheet: { rows: 2, cols: 2, node_marks: marks },
          view: "flat",
          operations: { card: {} },
        }).sheet,
        lang,
      );
    const word = (turned: number) => ({
      "v1:h0": { letter: "H", turned },
      "v1:h1": { letter: "U", turned },
      "v1:h2": { letter: "T", turned },
    });
    expect(said(word(1))).toEqual(["the word H U T, turned a quarter"]);
    expect(said(word(3))).toEqual(["the word H U T, turned three quarters"]);
    expect(said({ "v0:h1": { letter: "T" }, "v1:h1": { letter: "O", turned: 2 } })).toEqual([
      "the word T, O upside down",
    ]);
    expect(said({ "v0:h1": { letter: "Т" }, "v1:h1": { letter: "О", turned: 1 } }, "ru")).toEqual([
      "слово Т, О повёрнута на четверть",
    ]);
    expect(said({ "v1:h1": { color: "red" } })).toEqual([]);
  });

  test("keeps a dot on its node where a letter beside it stands in from the edge", () => {
    const scene = read({
      sheet: { rows: 2, cols: 2, node_marks: { "v0:h1": { color: "red", letter: "T" } } },
      view: "flat",
      operations: { card: {} },
    });
    const l = flatLayout(scene, PANEL);
    const shown = flatShown(scene, kind.start(scene), l).card;
    const dot = shown.figures.find((f) => f.el === "circle");
    const letter = shown.stamps.find((s) => s.look === "flat-letter");
    if (dot?.el !== "circle" || letter === undefined) throw new Error("a dot and a letter");
    expect(dot.cx).toBe(l.sheet.x);
    expect(letter.box.x + letter.box.width / 2).toBeCloseTo(l.sheet.x + 0.35 * l.side, 5);
  });

  test("lays the key, the riddle and the word in the mirror within their panel, targets 24 by 24", () => {
    for (const file of [
      "mirror-and-turn-2-key",
      "mirror-and-turn-2-key-ru",
      "mirror-and-turn-2-riddle",
      "mirror-and-turn-cells-word-in-mirror",
    ]) {
      const scene = named(file);
      for (const width of [PANEL, PHONE_WIDTH, PAGE_WIDTH]) {
        const l = flatLayout(scene, width);
        const panel = { x: 0, y: 0, width, height: l.height };
        for (const moves of [[], [turn]]) {
          const state = stateAfter(scene, ...moves);
          for (const part of flatParts(scene, state, l, "en")) {
            expect(within(part.box, panel), `${file} ${part.id} at ${width}`).toBe(true);
          }
        }
        for (const target of targets(scene, l, kind.start(scene))) {
          expect(Math.min(target.box.width, target.box.height), target.id).toBeGreaterThanOrEqual(
            24,
          );
        }
      }
    }
  });
});
