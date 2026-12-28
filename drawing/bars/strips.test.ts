// The panel of bars over strips in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's, less those no cut shows yet; everything
// lies within the panel, the strips to one scale with equal units as wide; a cut, a part taken and a
// number move nothing; every target is a finger's size and no two overlap; what a tap plays and
// what the keys come back to; what a step hides and the host's touches leave out; the braces, with a
// number supposed and the answer; and the words in both languages.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import { bars } from "../../kinds/bars/index.ts";
import type { AnyMove } from "../../kinds/bars/modes.ts";
import { parts } from "../../kinds/bars/parts.ts";
import type { StripsMove, StripsScene, StripsState } from "../../kinds/bars/stripsKind.ts";
import { tapIn } from "../panel.ts";
import { LEAST, type StripsLayout, scaleOf, stripsLayout } from "./strips.ts";
import {
  mayRefuse,
  movedParts,
  refusals,
  refusedSaid,
  type StripsTarget,
  stripsTargets,
} from "./stripsGesture.ts";
import { stripsAnswer, stripsFigures, stripsMarks, stripsReported } from "./stripsShown.ts";
import { braceLabel, stripsRefusal, stripsSaid } from "./stripsText.ts";
import { namedStrips, overlap, stripsVectors, WIDTHS, within } from "./vectors.fixture.ts";

const en = { lang: "en" } as const;
const laid = (scene: StripsScene, state: StripsState, width: number, hidden: string[] = []) =>
  stripsLayout(scene, state, width, { ...en, hidden });
const shown = (l: StripsLayout, scene: StripsScene, state: StripsState) =>
  stripsReported(l, scene, state, undefined, "en");
/** A scene of strips written here, which the kind takes. */
const sceneOf = (strips: Json, operations?: Json): StripsScene => {
  const read = bars.read({ strips, ...(operations === undefined ? {} : { operations }) });
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene as StripsScene;
};
const start = (scene: StripsScene) => bars.start(scene) as StripsState;
const played = (scene: StripsScene, state: StripsState, move: StripsMove): StripsState => {
  const done = bars.play(scene, state, move as AnyMove, { version: 0, seed: "0" });
  if (!done.ok) throw new Error(done.reason);
  return done.state as StripsState;
};
const reached = (scene: StripsScene, ...moves: StripsMove[]) =>
  moves.reduce((state, move) => played(scene, state, move), start(scene));

const every = stripsVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);

describe("the panel of strips", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene).map((part) => part.id);
      for (const state of states) {
        const l = laid(scene, state, width);
        const reported = shown(l, scene, state);
        const ids = reported.map((part) => part.id);
        expect(order.filter((id) => ids.includes(id))).toEqual(ids);
        const always = parts(scene).filter((part) => part.of !== "piece" && part.of !== "brace");
        expect(ids).toEqual(expect.arrayContaining(always.map((part) => part.id)));
        const panel = { x: 0, y: 0, width: l.width, height: l.height };
        for (const { id, box, label } of reported) {
          expect(within(box, panel), `${id} ${JSON.stringify(box)}`).toBe(true);
          expect(label, id).not.toMatch(/[{}]|undefined/);
        }
      }
    },
  );

  test.each(every)("moves nothing as the learner plays %s at %i", (_f, width, scene, states) => {
    const fixed = (state: StripsState) => {
      const l = laid(scene, state, width);
      return {
        height: l.height,
        strips: l.strips.map(({ box }) => box),
        buttons: l.buttons.map(({ box }) => box),
        pills: [...l.numbers, ...l.options].map(({ box }) => box),
      };
    };
    for (const state of states) expect(fixed(state)).toEqual(fixed(start(scene)));
  });

  test.each(every)(
    "gives every target a finger's size, apart, in %s at %i",
    (_f, width, scene, states) => {
      for (const state of states) {
        const targets = stripsTargets(laid(scene, state, width));
        targets.forEach(({ id, box }, i) => {
          expect(box.width, id).toBeGreaterThanOrEqual(LEAST);
          expect(box.height, id).toBeGreaterThanOrEqual(LEAST);
          for (const other of targets.slice(i + 1)) {
            expect(overlap(box, other.box), `${id} ${other.id}`).toBe(false);
          }
        });
        expect(new Set(targets.map((target) => target.id)).size).toBe(targets.length);
      }
    },
  );

  test("lays the strips to one scale, equal units as wide in every strip", () => {
    for (const width of WIDTHS) {
      const scene = namedStrips("compare-groups-3-fork");
      const [ben, mia] = laid(scene, {}, width).strips;
      expect(mia?.box.width).toBeCloseTo(4 * (ben?.box.width ?? 0));
      // What is left over is drawn a finger wide at least, the pieces beside it equal.
      const bags = laid(namedStrips("equal-groups-3-bags"), { cuts: { buns: 7 } }, width).strips[0];
      const [first, rest] = [bags?.pieces[0], bags?.pieces.at(-1)];
      expect(rest?.id).toBe("buns-rest");
      expect(rest?.box.width).toBeGreaterThan(LEAST - 0.001);
      expect(first?.box.width).toBeGreaterThan(rest?.box.width ?? 0);
      expect((rest?.box.x ?? 0) + (rest?.box.width ?? 0)).toBeCloseTo(
        (bags?.box.x ?? 0) + (bags?.box.width ?? 0),
      );
    }
    // Beside thin pieces, many or on a short strip, it is half of one, so that they keep their number.
    for (const [id, by, number, longest] of [
      ["nuts", 4, 45, 45],
      ["figs", 100, 101, 1000],
    ] as const) {
      const scene = sceneOf({
        bars: [
          { id, by },
          { id: "long", more: longest },
        ],
        braces: [{ over: id, number }],
      });
      const pieces = laid(scene, {}, 298).strips[0]?.pieces;
      expect(pieces?.at(-1)?.id).toBe(`${id}-rest`);
      expect(pieces?.at(-1)?.box.width).toBeCloseTo((pieces?.[0]?.box.width ?? 0) / 2);
    }
    // Twelve parts in less than twelve fingers share the room.
    expect(scaleOf(namedStrips("strips-most"), 240)(80)).toBeCloseTo(20);
  });

  test("leaves a name clear of a ring round a part of its strip, past a brace or right under it", () => {
    for (const width of WIDTHS) {
      const { strips, braces } = laid(namedStrips("compare-groups-3-key"), {}, width);
      const [ben, mia] = strips;
      const foot = (one: typeof ben) => (one?.name?.y ?? 0) + (one?.name?.size ?? 0) / 2;
      // The ring round a wrong part, the widest, runs a little over 6 past the part's box.
      expect((ben?.box.y ?? 0) - foot(ben)).toBeGreaterThanOrEqual(6.5);
      expect(foot(mia)).toBeLessThanOrEqual(braces[0]?.box.y ?? 0);
    }
  });

  test("draws the units of a strip in the colour its things are named by", () => {
    const looks = (scene: StripsScene) =>
      stripsFigures(laid(scene, {}, 298), scene, undefined)
        .map((one) => one.look)
        .filter((look) => look.startsWith("strip-unit") || look === "strip-more");
    const boats = namedStrips("fractions-boats-more-blue");
    expect(looks(boats)).toEqual(["strip-unit red", ...Array(3).fill("strip-unit blue")]);
    const more = sceneOf({ bars: [{ id: "a", units: 1, more: 5, color: "green" }], unit: 9 });
    expect(looks(more)).toEqual(["strip-unit green", "strip-more"]);
    expect(looks(namedStrips("fractions-3-whole"))).toEqual(Array(4).fill("strip-unit"));
  });

  test("draws the greater amount longer, however little is left over of the other", () => {
    const scene = sceneOf({
      bars: [
        { id: "a", more: 32 },
        { id: "b", by: 10 },
      ],
      braces: [
        { over: "b", number: 31 },
        { more: "a", than: "b", number: "?" },
      ],
    });
    for (const width of WIDTHS) {
      const l = laid(scene, {}, width);
      const [a, b] = l.strips;
      expect(a?.box.width).toBeGreaterThan(b?.box.width ?? 0);
      const brace = l.braces.find((one) => one.brace.over.of === "difference");
      expect(brace?.curve.width).toBeGreaterThan(0);
    }
  });
});

describe("a tap on strips", () => {
  const beads = namedStrips("fractions-3-beads");
  const target = (scene: StripsScene, state: StripsState, role: string) =>
    stripsTargets(laid(scene, state, 298)).find((one) => one.role === role) as StripsTarget;

  test("finds a button's face drawn, faint once every cut is made", () => {
    const bags = namedStrips("equal-groups-3-bags");
    const faces = (state: StripsState) =>
      stripsFigures(laid(bags, state, 298), bags, undefined)
        .filter((one) => one.look.startsWith("button-face"))
        .map((one) => [one.look, "text" in one ? one.text : ""]);
    expect(faces({})).toEqual([["button-face", "by 5"]]);
    expect(faces({ cuts: { buns: 7 } })).toEqual([["button-face spent", "by 5"]]);
  });

  test("on any part left crosses out the next, on any crossed out gives the last back", () => {
    const cut = reached(beads, { cut: { bar: "beads", count: 1 } });
    expect(target(beads, cut, "take beads -1")).toBeUndefined();
    const half = target(beads, cut, "take beads 1");
    expect(half).toMatchObject({ id: "beads-1-1", move: { take: { bar: "beads", count: 1 } } });
    const right = { x: half.box.x + half.box.width - 2, y: half.box.y + 5 };
    expect(tapIn(stripsTargets(laid(beads, cut, 298)), right, right)?.id).toBe("beads-1-1");
    const one = played(beads, cut, half.move as StripsMove);
    expect(target(beads, one, "take beads 1").id).toBe("beads-1-2");
    expect(target(beads, one, "take beads -1").id).toBe("beads-1-1");
    const two = played(beads, one, { take: { bar: "beads", count: 1 } });
    expect(target(beads, two, "take beads 1")).toBeUndefined();
  });

  test("on a short whole lies on the panel, a finger wide for each of its two targets", () => {
    const scene = sceneOf(
      {
        bars: [
          { id: "w", into: [{ parts: 4 }] },
          { id: "long", more: 240 },
        ],
        braces: [{ over: "w", number: 40 }],
      },
      { take: {} },
    );
    for (const taken of [0, 1, 2, 3, 4]) {
      const targets = stripsTargets(laid(scene, { cuts: { w: [taken] } }, 298));
      expect(targets).toHaveLength(taken === 0 || taken === 4 ? 1 : 2);
      for (const { box } of targets) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.width).toBeGreaterThanOrEqual(LEAST);
      }
      const [back, next] = targets;
      if (back && next) expect(overlap(back.box, next.box)).toBe(false);
    }
  });

  test("plays every button, number and option, and a mark points at the part a move takes", () => {
    const scene = namedStrips("compare-groups-3-more");
    expect(stripsTargets(laid(scene, {}, 298)).map((one) => one.move)).toEqual([
      ...[3, 9, 27].map((n) => ({ write: n })),
      ...["36", "31", "27"].map((id) => ({ choose: id })),
    ]);
    const bags = namedStrips("equal-groups-3-bags");
    expect(target(bags, {}, "cut-buns").move).toEqual({ cut: { bar: "buns", count: 1 } });
    expect(target(bags, {}, "undo").move).toBeNull();
    const moved = (move: StripsMove, state: StripsState = {}) => movedParts({ move, state });
    expect(moved({ cut: { bar: "buns", count: 1 } })).toEqual(["cut-buns"]);
    expect(moved({ write: 9 })).toEqual(["number-9"]);
    expect(moved({ choose: "36" })).toEqual(["option-36"]);
    expect(moved({ suppose: { unit: 9 } })).toEqual([]);
    const take = (count: number) => ({ take: { bar: "beads", count } });
    expect(moved(take(1), { cuts: { beads: [1, 1] } })).toEqual(["beads-2-1"]);
    expect(moved(take(-1), { cuts: { beads: [1, 0] } })).toEqual(["beads-2-1"]);
    expect(moved(take(1))).toEqual(["beads"]);
  });

  test("refused says why, a size what is left over by its number", () => {
    const bags = namedStrips("equal-groups-3-bags");
    const cut = target(bags, {}, "cut-buns");
    expect(refusedSaid(bags, cut, "short", "en")).toBe("Only 1 is left: a piece holds 5.");
    expect(refusedSaid(bags, cut, "short", "ru")).toBe("Остался 1, а в куске — 5.");
    expect(refusedSaid(bags, target(bags, {}, "undo"), "no-undo", "en")).toMatch(/nothing to undo/);
    const beadsCut = target(beads, {}, "cut-beads");
    expect(refusedSaid(beads, beadsCut, "take-first", "en")).toMatch(/First cross out/);
    expect(refusedSaid(beads, beadsCut, "short", "en")).toBe(stripsRefusal("short", "en"));
    expect(refusals(bags, "en")).toContain("Only 1 is left: a piece holds 5.");
    expect(refusals(beads, "ru")).toContain(stripsRefusal("all-cut", "ru"));
    expect([bags, beads, namedStrips("strips-told")].map(mayRefuse)).toEqual([true, true, false]);
  });
});

describe("what a step hides of strips", () => {
  const scene = namedStrips("compare-groups-3-more");
  const bags = namedStrips("equal-groups-3-bags");
  const ids = (l: StripsLayout, of: StripsScene) => shown(l, of, {}).map((part) => part.id);

  test("is not laid, takes no tap and moves no part shown", () => {
    for (const width of WIDTHS) {
      for (const hidden of [["number-9"], ["option-31"], ["number-3", "number-9", "number-27"]]) {
        const [all, l] = [laid(scene, {}, width), laid(scene, {}, width, hidden)];
        expect(ids(l, scene)).toEqual(ids(all, scene).filter((id) => !hidden.includes(id)));
        const boxes = new Map(shown(all, scene, {}).map((part) => [part.id, part.box]));
        for (const part of shown(l, scene, {})) expect(part.box).toEqual(boxes.get(part.id));
        expect(l.height).toBe(all.height);
        for (const { id } of stripsTargets(l)) expect(hidden).not.toContain(id);
      }
    }
  });

  test("at the panel's foot gives its room back", () => {
    const options = ["option-7", "option-8", "option-9", "option-35"];
    const all = laid(bags, {}, 298);
    const none = laid(bags, {}, 298, options);
    const bare = laid(bags, {}, 298, [...options, "cut-buns"]);
    expect(none.height).toBeLessThan(all.height);
    expect(bare.height).toBeLessThan(none.height);
    expect(bare.buttons).toEqual([]);
  });

  test("is a brace too, over a strip, under one or by all of them, its room kept among parts shown", () => {
    const key = namedStrips("compare-groups-3-key");
    const box = namedStrips("compare-groups-3-box");
    for (const width of WIDTHS) {
      for (const [scene, hidden] of [
        [key, "brace-1"],
        [key, "brace-2"],
        [box, "brace-1"],
      ] as const) {
        const [all, l] = [laid(scene, {}, width), laid(scene, {}, width, [hidden])];
        expect(ids(l, scene)).toEqual(ids(all, scene).filter((id) => id !== hidden));
        const boxes = new Map(shown(all, scene, {}).map((part) => [part.id, part.box]));
        for (const part of shown(l, scene, {})) expect(part.box).toEqual(boxes.get(part.id));
        expect(l.height).toBe(all.height);
        const drawn = (at: StripsLayout) => stripsFigures(at, scene, undefined).length;
        expect(drawn(l)).toBe(drawn(all) - 2);
      }
    }
  });

  test("ends the panel above a brace hidden under its last strip, with nothing shown below", () => {
    const key = namedStrips("compare-groups-3-key");
    const numbers = [8, 11, 29, 33].map((n) => `number-${n}`);
    const [asked, none] = [
      laid(key, {}, 298, numbers),
      laid(key, {}, 298, [...numbers, "brace-2"]),
    ];
    const foot = (l: StripsLayout) =>
      Math.max(...shown(l, key, {}).map(({ box }) => box.y + box.height));
    expect(none.height).toBeLessThan(asked.height);
    for (const l of [asked, none]) {
      expect(l.height).toBeGreaterThan(foot(l));
      expect(l.height).toBeLessThan(foot(l) + 14);
    }
  });

  test("is every button and number where the host takes every touch, with their room", () => {
    const hosted = stripsLayout(scene, {}, 298, { ...en, hosted: true });
    expect(hosted.numbers).toEqual([]);
    expect(hosted.height).toBeLessThan(laid(scene, {}, 298).height);
    expect(stripsLayout(bags, {}, 298, { ...en, hosted: true }).buttons).toEqual([]);
  });
});

describe("the braces and the answer", () => {
  const looks = (scene: StripsScene, state: StripsState, lang: "en" | "ru" = "en") =>
    Object.fromEntries(
      stripsReported(stripsLayout(scene, state, 298, { lang }), scene, state, undefined, lang).map(
        (part) => [part.id, part.look],
      ),
    );

  test('show the answer on what a step lays of it alone, and at a "?" that the answer brings', () => {
    const answer = (name: string, hidden: string[]) => {
      const scene = namedStrips(name);
      const ids = shown(laid(scene, {}, 298, hidden), scene, {}).map((part) => part.id);
      return stripsAnswer(scene, {}, ids);
    };
    const [more, framed] = ["compare-groups-3-more", ["option-36"]];
    expect(answer(more, [])).toEqual({ number: 36, framed });
    expect(answer(more, ["brace-2"])).toEqual({ number: null, framed });
    expect(answer(more, ["option-36"])).toEqual({ number: 36, framed: [] });
    expect(answer("compare-groups-3-key", ["brace-1"])).toEqual({ number: 44, framed: [] });
    expect(answer("compare-groups-3-key", ["brace-2"])).toBe("no-answer");
    expect(answer("fractions-3-beads", [])).toMatchObject({ number: 14 });
  });

  test("ring a brace the step shows, where a number supposed breaks one it hides too", () => {
    const scene = sceneOf(
      {
        bars: [
          { id: "a", units: 1 },
          { id: "b", units: 3 },
        ],
        braces: [
          { all: true, number: 40 },
          { over: "b", number: 30 },
        ],
      },
      { suppose: {} },
    );
    const state = reached(scene, { suppose: { unit: 9 } });
    const broken = (hidden: string[]) =>
      laid(scene, state, 298, hidden).braces.flatMap((b) => (b.broken ? [b.at] : []));
    expect([broken([]), broken(["brace-1"]), broken(["brace-2"])]).toEqual([[0], [1], [0]]);
    expect(broken(["brace-1", "brace-2"])).toEqual([]);
  });

  test("write a brace's number of four figures whole, and the greatest supposed in the same room", () => {
    const scene = namedStrips("strips-thousands-more");
    const at = (state: StripsState) =>
      laid(scene, state, 298).braces.map((b) => ({ text: b.text, size: b.number.size }));
    const [before, after] = [at(start(scene)), at(reached(scene, { suppose: { asked: 10_000 } }))];
    expect(before.map((b) => b.text)).toEqual(["2250", "3750", "?"]);
    expect(after.at(-1)?.text).toBe("10000");
    expect(after.at(-1)?.size).toBeCloseTo(((before.at(-1)?.size as number) * 4) / 5, 9);
    expect(after.slice(0, 2)).toEqual(before.slice(0, 2));
    const four = at(reached(scene, { suppose: { asked: 5000 } })).at(-1);
    expect(four).toEqual({ text: "5000", size: before.at(-1)?.size });
    // No strip moves for it.
    const bars = (state: StripsState) => laid(scene, state, 298).strips.map((s) => s.box);
    expect(bars(reached(scene, { suppose: { asked: 10_000 } }))).toEqual(bars(start(scene)));
  });

  test("say a number supposed, what it makes and the one it breaks", () => {
    const scene = namedStrips("equal-groups-3-fork");
    expect(looks(scene, {})).toMatchObject({ "three-1": "", "brace-1": "60", "brace-2": "asked" });
    const right = reached(scene, { suppose: { unit: 20 } });
    expect(looks(scene, right)).toMatchObject({
      "three-1": "20, if so",
      "seven-7": "20, if so",
      "brace-1": "60",
      "brace-2": "asked",
    });
    // Of the "?" it says the unit it makes, where that is a whole number.
    expect(looks(scene, reached(scene, { suppose: { asked: 140 } }))).toMatchObject({
      "seven-1": "20, if so",
      "brace-2": "140, if so",
    });
    const wrong = reached(scene, { suppose: { asked: 64 } });
    expect(looks(scene, wrong)).toMatchObject({
      "three-1": "",
      "brace-1": "60, does not fit",
      "brace-2": "64, if so",
    });
    expect(looks(scene, wrong, "ru")["brace-1"]).toBe("60, не сходится");
    const drawn = (state: StripsState) =>
      stripsFigures(laid(scene, state, 298), scene, undefined).filter(
        (one) => one.look === "strip-broken",
      );
    expect([drawn({}), drawn(right), drawn(wrong)].map((one) => one.length)).toEqual([0, 0, 1]);
  });

  test('write no number under 1 that a supposition gives, and ring the "?" instead', () => {
    const suppose = { suppose: {} };
    const sum = sceneOf(
      {
        bars: [
          { id: "a", units: 1 },
          { id: "b", units: 3, more: 7 },
        ],
        unit: 9,
        braces: [{ all: true, number: "?" }],
      },
      suppose,
    );
    const open = sceneOf(
      {
        bars: [
          { id: "a", units: 1, more: 10 },
          { id: "b", units: 3 },
        ],
        braces: [
          { over: "b", number: 60 },
          { more: "b", than: "a", number: "?" },
        ],
      },
      suppose,
    );
    // The unit is told, so 13 for the sum is what does not fit.
    expect(looks(sum, reached(sum, { suppose: { asked: 13 } }))).toMatchObject({
      "a-1": "9",
      "brace-1": "13, if so, does not fit",
    });
    expect(looks(open, reached(open, { suppose: { unit: 4 } }))).toMatchObject({
      "a-1": "4, if so",
      "brace-1": "60, does not fit",
      "brace-2": "asked",
    });
  });

  test("lay the answer whole on the panel, by all the strips and before a whole is cut", () => {
    const all = sceneOf({
      bars: [
        { id: "a", units: 2 },
        { id: "b", units: 3 },
      ],
      unit: 200,
      braces: [{ all: true, number: "?" }],
    });
    const l = laid(all, {}, 298);
    const drawn = stripsFigures(l, all, { number: 1000, framed: [] });
    const said = drawn.find((one) => one.look === "brace-number answer") as { x: number };
    const half = (4 * 0.66 * 16) / 2;
    expect(said.x + half).toBeLessThanOrEqual(298);
    expect(said.x - half).toBeGreaterThan(
      (l.braces[0]?.curve.x ?? 0) + (l.braces[0]?.curve.width ?? 0),
    );
    const beads = namedStrips("fractions-3-beads");
    const ids = (showing?: { number: number; framed: string[] }) =>
      stripsReported(laid(beads, {}, 298), beads, {}, showing, "en").map((part) => part.id);
    expect(ids()).not.toContain("brace-2");
    expect(ids({ number: 14, framed: [] })).toContain("brace-2");
  });

  test('leave the "?" asked where a supposition gives it no whole number', () => {
    const scene = namedStrips("fractions-3-three-cuts");
    const state = reached(
      scene,
      { cut: { bar: "stickers", count: 1 } },
      { take: { bar: "stickers", count: 1 } },
      { suppose: { asked: 10 } },
    );
    expect(looks(scene, state)["brace-2"]).toBe("10, if so");
    const read = bars.read({
      strips: {
        bars: [{ id: "a", into: [{ parts: 4 }] }],
        braces: [
          { over: "a", number: 48 },
          { taken: "a", number: "?" },
        ],
      },
      operations: { suppose: {} },
    });
    expect(read.ok).toBe(true);
  });

  test("over a whole's parts stand once its cut is made and its parts are taken", () => {
    const scene = namedStrips("fractions-3-beads");
    const cut = { cut: { bar: "beads", count: 1 } };
    const take = { take: { bar: "beads", count: 1 } };
    const braces = (...moves: StripsMove[]) =>
      laid(scene, reached(scene, ...moves), 298).braces.flatMap((b) => (b.stands ? [b.at] : []));
    expect(braces()).toEqual([0]);
    expect(braces(cut, take, cut)).toEqual([0]);
    expect(braces(cut, take, cut, take)).toEqual([0, 1]);
    expect(braces(cut, take, cut, take, take)).toEqual([0]);
  });

  test('show the answer at the "?" and ring its option, or say why not', () => {
    const scene = namedStrips("compare-groups-3-more");
    const showing = stripsAnswer(scene, {}, []);
    if (typeof showing === "string") throw new Error(showing);
    expect(showing).toEqual({ number: 36, framed: ["option-36"] });
    const l = laid(scene, {}, 298);
    const drawn = stripsFigures(l, scene, showing).find(
      (one) => one.look === "brace-number answer",
    );
    expect(drawn).toMatchObject({ text: "36" });
    const said = stripsReported(l, scene, {}, showing, "en");
    expect(said.find((part) => part.id === "brace-2")?.look).toBe("asked, the answer: 36");
    expect(said.find((part) => part.id === "option-36")?.look).toBe("the answer");
    expect(stripsMarks(showing, undefined, ["mia"], "option-31").map((mark) => mark.kind)).toEqual([
      "answer",
      "highlight",
      "cursor",
    ]);
    expect(stripsAnswer(namedStrips("strips-told"), {}, [])).toBe("no-goal");
    expect(stripsAnswer(namedStrips("strips-pieces-even"), {}, [])).toBe("no-answer");
    expect(stripsAnswer(namedStrips("equal-groups-3-bags"), {}, [])).toEqual({
      number: null,
      framed: ["option-8"],
    });
  });
});

describe("the words of strips", () => {
  test("name every part in Russian and in English, a strip with no name by its place", {
    timeout: 60_000,
  }, () => {
    for (const lang of ["en", "ru"] as const) {
      for (const { file, scene, states } of stripsVectors) {
        for (const state of states) {
          const l = stripsLayout(scene, state, 298, { lang });
          for (const part of stripsReported(l, scene, state, undefined, lang)) {
            expect(`${part.label} ${part.look}`, `${file} ${part.id}`).not.toMatch(
              /[{}]|undefined/,
            );
          }
        }
      }
      expect(stripsSaid(lang).panel).not.toBe("");
    }
    const ribbon = namedStrips("strips-pieces-even");
    const label = (state: StripsState, id: string) =>
      shown(laid(ribbon, state, 298), ribbon, state).find((part) => part.id === id)?.label;
    expect(label({}, "ribbon")).toBe("Strip 1");
    expect(label({}, "cut-ribbon")).toBe("cut 9 off Strip 1");
    expect(label({ cuts: { ribbon: 4 } }, "cut-ribbon")).toBe("Strip 1 is cut");
    expect(stripsRefusal("not-a-move", "en")).toBe("That tap is not allowed.");
  });

  test("name a brace by what it stands over and a part by its cut", () => {
    const told = namedStrips("strips-told");
    const labels = shown(laid(told, {}, 298), told, {}).map((part) => part.label);
    expect(labels).toEqual(
      expect.arrayContaining([
        "Ann, part 1",
        "Ann, the part more",
        "Cy, cut 1, part 1",
        "Dee, piece 1",
        "Dee, what is left over",
        "brace: how many more Ann has than Bo",
        "brace: what is left of Cy",
        "brace: Ann, parts 1 to 2",
      ]),
    );
    const cuts = namedStrips("fractions-3-three-cuts");
    const state = reached(
      cuts,
      { cut: { bar: "stickers", count: 1 } },
      { take: { bar: "stickers", count: 1 } },
    );
    const said = shown(laid(cuts, state, 298), cuts, state);
    expect(said.map((part) => part.label)).toEqual(
      expect.arrayContaining([
        "brace: what is left of Stickers after cut 1",
        "brace: what cut 1 takes of Stickers",
        "cut Stickers into 3 equal parts",
      ]),
    );
    expect(said.find((part) => part.id === "stickers-1-1")?.look).toBe("crossed out");
  });
});

describe("a brace a number breaks", () => {
  test("is ringed clear of the strip's name over it", () => {
    const scene = namedStrips("fractions-4-fork");
    for (const width of WIDTHS) {
      const l = laid(scene, reached(scene, { suppose: { unit: 120 } }), width);
      const ring = stripsFigures(l, scene, undefined).find((one) => one.look === "strip-broken");
      const { y, size } = l.strips[0]?.name ?? { y: 0, size: 0 };
      // Half the ring's stroke runs past its box.
      const top = (ring !== undefined && "y" in ring ? Number(ring.y) : 0) - 1.25;
      expect(top - (y + size / 2), String(width)).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("a share on a brace", () => {
  test("is one number over the other, its lane taller, the strips under it no wider for it", () => {
    const scene = namedStrips("fractions-5-key-whole");
    const cut = { cut: { bar: "flour", count: 1 } };
    const state = reached(scene, cut, { take: { bar: "flour", count: 3 } }, cut, {
      take: { bar: "flour", count: 1 },
    });
    for (const width of WIDTHS) {
      const l = laid(scene, state, width);
      const [first, second] = l.braces;
      expect([first?.text, first?.share]).toEqual(["3/8", { num: 3, den: 8 }]);
      expect([second?.text, second?.stands]).toEqual(["1/3", true]);
      const drawn = stripsFigures(l, scene, undefined);
      const faces = drawn.flatMap((one) => ("text" in one ? [one] : []));
      const [over, under] = ["3", "8"].map((text) => faces.find((one) => one.text === text));
      const line = drawn.find((one) => one.look === "share-line");
      if (!over || !under || !line || !("d" in line)) throw new Error("no share");
      const middle = Number(line.d.split(" ")[1]);
      expect(over.y).toBeLessThan(middle);
      expect(under.y).toBeGreaterThan(middle);
      // Both clear of the strip and of the strip's name.
      expect(over.y - over.size / 2).toBeGreaterThan(l.strips[0]?.name?.y ?? 0);
      expect(under.y + under.size / 2).toBeLessThan(first?.curve.y ?? 0);
      const labels = shown(l, scene, state).map((part) => `${part.label} | ${part.look}`);
      expect(labels).toContain("brace: what cut 1 takes of Flour | 3/8");
    }
  });
});

describe("one part of a cut", () => {
  test("has a brace as wide as it, once its cut is made, however many are taken", () => {
    const scene = namedStrips("fractions-5-key-eighth");
    const one = (...moves: StripsMove[]) => {
      const l = laid(scene, reached(scene, ...moves), 298);
      const brace = l.braces.find(({ brace: { over } }) => over.of === "one");
      return { brace, piece: l.strips[0]?.pieces.find((part) => part.id === "flour-1-1") };
    };
    const cut = { cut: { bar: "flour", count: 1 } };
    const take = (count: number) => ({ take: { bar: "flour", count } });
    expect(one().brace?.stands).toBe(false);
    for (const moves of [[cut], [cut, take(1)], [cut, take(3)], [cut, take(3), cut]]) {
      const { brace, piece } = one(...moves);
      expect(brace?.stands).toBe(true);
      expect(brace?.curve.width).toBeCloseTo(piece?.box.width ?? 0);
      expect(brace?.curve.x).toBeCloseTo(piece?.box.x ?? 0);
    }
    expect(braceLabel(scene, { of: "one", strip: "flour", cut: 1 }, "en")).toBe(
      "brace: one part of cut 1 of Flour",
    );
  });
});

describe("the part that is the same", () => {
  test("is as wide in every strip and of no number, a brace over it as wide", () => {
    const scene = namedStrips("strips-same-part");
    for (const width of WIDTHS) {
      const l = laid(scene, {}, width);
      const same = l.strips.map(({ pieces }) => pieces.find(({ is }) => is === "same"));
      expect(same.map((piece) => piece?.number)).toEqual([null, null]);
      expect(same[0]?.box.width).toBeCloseTo(same[1]?.box.width ?? 0);
      const brace = l.braces.find(({ brace: { over } }) => over.of === "same");
      expect(brace?.curve.x).toBeCloseTo(same[0]?.box.x ?? 0);
      expect(brace?.curve.width).toBeCloseTo(same[0]?.box.width ?? 0);
      const said = new Map(shown(l, scene, {}).map((part) => [part.id, part]));
      expect(said.get("mia-more")?.label).toBe("Mia, the part that is the same");
      expect(said.get("mia")?.look).toBe("3 equal parts, the part that is the same");
      expect(said.get("brace-3")?.label).toBe("brace: the part that is the same, Mia");
    }
    const drawn = stripsFigures(laid(scene, {}, 298), scene, undefined);
    expect(drawn.filter(({ look }) => look.split(" ").includes("strip-same"))).toHaveLength(2);
  });
});
