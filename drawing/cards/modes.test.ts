// The panels of the modes of cards with a root member of their own, in Node, at every state their
// vectors reach, at the widths a panel is tried at and in both languages: the parts are the kind's
// and lie within the panel; nothing moves as the learner plays; every target is a finger's size and
// no two overlap, but a card on the heap it lies in; what a tap plays, tells or takes up; the
// answer; what a step hides and the host's touches leave out; and the words.
import { describe, expect, test } from "vitest";
import type { Json } from "../../cores/kind.ts";
import type { HeapsScene } from "../../kinds/cards/heaps.ts";
import { cards } from "../../kinds/cards/index.ts";
import {
  type AnyMove,
  type AnyScene,
  type AnyState,
  type ModeName,
  type ModeScene,
  modeOf,
} from "../../kinds/cards/modes.ts";
import { parts as kindParts } from "../../kinds/cards/parts.ts";
import type { PlacesScene, PlacesState } from "../../kinds/cards/places.ts";
import type { SetScene } from "../../kinds/cards/set.ts";
import type { Box } from "../frame.ts";
import { tapIn } from "../panel.ts";
import { PANEL, readBy, vectorsOf } from "../vectors.fixture.ts";
import { heapsPanel } from "./heaps.ts";
import type { ModeLaid, ModeLook, ModeNow, ModePanel, ModeTarget } from "./modePanel.ts";
import { modeText, whyRefused } from "./modeText.ts";
import { placesPanel } from "./places.ts";
import { setPanel } from "./set.ts";

/** The lesson's panel on a phone, a brief's, a phone's whole width, the test host's and an iPad's. */
const WIDTHS = [288, PANEL, 390, 640, 760] as const;
/** The tallest panel a phone leaves room for over a riddle's options, and an iPad. */
const TALLEST = { phone: 370, ipad: 512 } as const;
/** The least side of a target. */
const LEAST = 24;

const panels = { heaps: heapsPanel, set: setPanel, places: placesPanel } as unknown as Record<
  ModeName,
  ModePanel<AnyScene, AnyState>
>;

const vectors = vectorsOf(new URL("../../kinds/cards/vectors/", import.meta.url), cards).flatMap(
  ({ file, scene, states }) =>
    modeOf(scene) === null ? [] : [{ file, scene: scene as ModeScene, states }],
);

const look = (lang: "en" | "ru" = "en", hidden: string[] = [], hosted = false): ModeLook => ({
  says: modeText(lang),
  hidden,
  hosted,
});
const still: ModeNow = { taken: null, answered: false };
const laid = (
  scene: ModeScene,
  state: AnyState,
  width: number,
  by = look(),
  now = still,
): ModeLaid => panels[scene.mode].laid(scene, state, width, by, now);
const sizeOf = (scene: ModeScene, width: number, by = look()) =>
  panels[scene.mode].size(scene, width, by);

const sceneOf = (input: Json) => readBy(cards, input) as ModeScene;
const start = (scene: ModeScene): AnyState => cards.start(scene);
const reached = (scene: ModeScene, ...moves: unknown[]): AnyState =>
  moves.reduce<AnyState>((state, move) => {
    const done = cards.play(scene, state, move as AnyMove, { version: 0, seed: "0" });
    if (!done.ok) throw new Error(done.reason);
    return done.state;
  }, start(scene));

const part = (l: ModeLaid, id: string) => l.parts.find((one) => one.id === id);
const target = (l: ModeLaid, id: string) => l.targets.find((one) => one.id === id)?.tap;
const drawn = (l: ModeLaid, name: string) =>
  l.figures.filter(({ look }) => look.split(" ").includes(name)).length;
/** The words the figures write. */
const written = (l: ModeLaid) => l.figures.flatMap((one) => (one.el === "text" ? [one.text] : []));

const near = (box: Box, room: Box, slack = 0.001) =>
  box.x >= room.x - slack &&
  box.y >= room.y - slack &&
  box.x + box.width <= room.x + room.width + slack &&
  box.y + box.height <= room.y + room.height + slack;
const over = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.001 &&
  b.x < a.x + a.width - 0.001 &&
  a.y < b.y + b.height - 0.001 &&
  b.y < a.y + a.height - 0.001;

const every = vectors.flatMap(({ file, scene, states }) =>
  WIDTHS.flatMap((width) =>
    (["en", "ru"] as const).map((lang) => [file, width, lang, scene, states] as const),
  ),
);

/** What a state alone lays: a card in a heap, and what a fork's supposition leaves over. */
const PASSING = /^(laid|lone|total)/;
/** A prime stands under a card once it is shown. */
const SHOWN = /^prime-/;

describe("the panels of the modes of cards", () => {
  test.each(every)(
    "report the kind's parts, within, of %s at %i in %s",
    (_f, width, lang, scene, states) => {
      const ids = kindParts(scene).map(({ id }) => id);
      const size = sizeOf(scene, width, look(lang));
      expect(size.height).toBeLessThanOrEqual(width < 600 ? TALLEST.phone : TALLEST.ipad);
      for (const state of states) {
        const { parts, figures } = laid(scene, state, width, look(lang));
        const reported = parts.map(({ id }) => id);
        expect(new Set(reported).size).toBe(reported.length);
        const own = reported.filter((id) => !PASSING.test(id));
        expect(ids.filter((id) => own.includes(id))).toEqual(own);
        expect(ids.filter((id) => !own.includes(id) && !SHOWN.test(id))).toEqual([]);
        const room = { x: 0, y: 0, ...size };
        for (const { id, box, label, look: how } of parts) {
          expect(near(box, room), `${id} ${JSON.stringify(box)}`).toBe(true);
          expect(`${label} ${how}`, id).not.toMatch(/[{}]|undefined|null|NaN/);
        }
        for (const figure of figures) {
          expect(JSON.stringify(figure)).not.toMatch(/NaN|undefined|null/);
        }
      }
    },
  );

  test.each(every)(
    "move nothing as the learner plays %s at %i in %s",
    (_f, width, lang, scene, states) => {
      const fixed = (state: AnyState) =>
        laid(scene, state, width, look(lang))
          .parts.filter(({ id }) => !PASSING.test(id) && !SHOWN.test(id))
          .map(({ id, box }) => ({ id, box }));
      for (const state of states) expect(fixed(state)).toEqual(fixed(start(scene)));
    },
  );

  test.each(every)(
    "give a finger every target, apart, of %s at %i in %s",
    (_f, width, lang, scene, states) => {
      const inHeap = (a: ModeTarget, b: ModeTarget) =>
        a.id.startsWith("laid-") && b.id.startsWith("heap-") && near(a.box, b.box);
      for (const state of states) {
        const { targets } = laid(scene, state, width, look(lang));
        expect(new Set(targets.map(({ id }) => id)).size).toBe(targets.length);
        targets.forEach((one, i) => {
          expect(one.box.width, one.id).toBeGreaterThanOrEqual(LEAST);
          expect(one.box.height, one.id).toBeGreaterThanOrEqual(LEAST);
          // The first on top takes a tap in its middle.
          const middle = {
            x: one.box.x + one.box.width / 2,
            y: one.box.y + one.box.height / 2,
          };
          if (!one.id.startsWith("heap-")) expect(tapIn(targets, middle, middle)?.id).toBe(one.id);
          for (const other of targets.slice(i + 1)) {
            if (inHeap(one, other)) continue;
            expect(over(one.box, other.box), `${one.id} ${other.id}`).toBe(false);
          }
        });
      }
    },
  );

  test.each(vectors.map(({ file, scene, states }) => [file, scene, states] as const))(
    "plays by a tap a move of the rules' own, and by the move the tap, in %s",
    (_f, scene, states) => {
      for (const state of states) {
        const { targets, parts } = laid(scene, state, 288);
        for (const { id, tap } of targets) {
          expect(parts.some((one) => one.id === id)).toBe(true);
          if (!("play" in tap)) continue;
          const done = cards.play(scene, state, tap.play, { version: 0, seed: "0" });
          if (!done.ok) {
            expect(panels[scene.mode].refuses(scene), done.reason).toBe(true);
            for (const lang of ["en", "ru"] as const) {
              const says = modeText(lang);
              expect(whyRefused(says, done.reason), done.reason).not.toBe(says.refused);
            }
          }
          const landed = panels[scene.mode].tapped(scene, tap.play, state);
          // A card written under is marked by the place under it, which a tap lands on too.
          expect(landed).toContain("write" in tap.play ? id.replace("card-", "under-") : id);
        }
      }
    },
  );

  test.each(vectors.map(({ file, scene, states }) => [file, scene, states] as const))(
    "shows the answer in the part it names, in %s",
    (_f, scene, states) => {
      if (scene.goal === null) return;
      const id = panels[scene.mode].answered(scene);
      for (const width of [288, 640]) {
        const shown = laid(scene, states.at(-1) as AnyState, width, look(), {
          taken: null,
          answered: true,
        });
        if (id === null) continue;
        expect(part(shown, id)).toBeDefined();
        expect(drawn(shown, "right"), `${width}`).toBeGreaterThan(0);
      }
    },
  );
});

describe("the panel of heaps", () => {
  const given = { cards: [2, 5, 8, 9, 10, 18, 22], by: "product" };
  const puts = sceneOf({ heaps: { ...given, written: true }, operations: { put: {} } });

  test("takes up a card, lays it in a heap, and takes it back by a tap on it", () => {
    const now = (taken: string | null, state = start(puts)) =>
      laid(puts, state, 288, look(), { taken, answered: false });
    expect(target(now(null), "card-18")).toEqual({ take: "card-18" });
    expect(target(now(null), "heap-1")).toEqual({ tell: "First tap a card, then a heap." });
    expect(target(now("card-18"), "heap-2")).toEqual({ play: { put: { card: 18, to: 2 } } });
    expect(drawn(now("card-18"), "taken")).toBeGreaterThan(0);
    const in2 = reached(puts, { put: { card: 18, to: 2 } });
    expect(target(now(null, in2), "laid-18")).toEqual({ play: { put: { card: 18, to: 0 } } });
    // With another card taken up, a tap on a laid one lays beside it.
    expect(target(now("card-5", in2), "laid-18")).toBeUndefined();
    expect(part(now(null, in2), "made-2")?.look).toBe("18");
    expect(part(now(null, in2), "card-18")?.look).toBe("in Heap 2");
    expect(
      heapsPanel.tapped(puts as HeapsScene, { put: { card: 18, to: 0 } }, { chosen: [] }),
    ).toEqual(["laid-18"]);
    expect(heapsPanel.tapped(puts as HeapsScene, { aside: 18 }, { chosen: [] })).toEqual([]);
  });

  test("supposes each card that goes: the heaps it leaves, or what has no partner", () => {
    const scene = sceneOf({ heaps: { ...given, written: true }, operations: { aside: {} } });
    const right = laid(scene, reached(scene, { aside: 22 }), 288);
    expect([part(right, "made-1")?.look, part(right, "made-2")?.look]).toEqual(["360", "360"]);
    expect(written(right)).toContain("They fall into the heaps");
    const wrong = laid(scene, reached(scene, { aside: 18 }), 288);
    expect(wrong.parts.filter(({ id }) => id.startsWith("lone-")).map(({ id }) => id)).toEqual([
      "lone-11",
    ]);
    expect(drawn(wrong, "play-strike")).toBe(1);
    expect(drawn(laid(scene, reached(scene, { aside: 0 }), 288), "play-strike")).toBe(0);
  });

  test("shows the answer with no supposition, and takes no card the learner has not laid", () => {
    const fork = sceneOf({
      heaps: given,
      operations: { aside: {}, put: {} },
      goal: { heaps_value: { of: "left" } },
    });
    const state = reached(fork, { put: { card: 18, to: 2 } }, { aside: 22 });
    const supposed = laid(fork, state, 288);
    expect(part(supposed, "laid-5")).toBeDefined();
    expect(supposed.targets.some(({ id }) => id.startsWith("laid-"))).toBe(false);
    for (const scene of [
      fork,
      sceneOf({ heaps: given, operations: { aside: {} }, goal: { heaps_value: { of: "left" } } }),
    ]) {
      const wrong = reached(scene, { aside: 8 });
      const answer = laid(scene, wrong, 288, look(), { taken: null, answered: true });
      expect([drawn(answer, "play-strike"), drawn(answer, "lone")]).toEqual([0, 0]);
      expect(part(answer, "laid-5")).toBeDefined();
      expect(answer.targets.some(({ id }) => id.startsWith("laid-"))).toBe(false);
    }
  });

  test("says of a sum what is left of it, and where the rule forbids nothing that no heaps come", () => {
    const scene = sceneOf({
      heaps: { cards: [9, 14, 16, 20, 21, 26], by: "sum", shares: [1, 2] },
      operations: { aside: {} },
    });
    const wrong = laid(scene, reached(scene, { aside: 14 }), 288);
    expect(part(wrong, "total")?.label).toBe("92 = 3 × 30 + 2");
    const none = sceneOf({
      heaps: { cards: [1, 2, 3, 20], by: "sum" },
      operations: { aside: {} },
    });
    const no = laid(none, reached(none, { aside: 2 }), 288);
    expect(written(no)).toContain("These cards make no such heaps");
    const product = sceneOf({
      heaps: { cards: [2, 3, 4, 9, 36], by: "product", leave: 1 },
      operations: { aside: {} },
    });
    for (const aside of [2, 3, 4, 9, 36]) {
      expect(laid(product, reached(product, { aside }), 288).figures.length).toBeGreaterThan(0);
    }
  });

  test("writes a heap's product too large to write in words", () => {
    const scene = sceneOf({
      heaps: { cards: [99, 98, 97, 96], by: "product" },
      operations: { put: {} },
    });
    const all = [99, 98, 97, 96].map((card) => ({ put: { card, to: 1 } }));
    expect(part(laid(scene, reached(scene, ...all), 288), "made-1")?.look).toBe("too large");
  });

  test("hides the heaps, and the tray then only tells its cards", () => {
    const hidden = look("en", ["heap-1", "heap-2"]);
    const l = laid(puts, start(puts), 288, hidden);
    expect(l.parts.filter(({ id }) => /^(heap|made)/.test(id))).toEqual([]);
    expect(l.targets).toEqual([]);
    expect(sizeOf(puts, 288, hidden).height).toBeLessThan(sizeOf(puts, 288).height);
  });
});

describe("the panel of digits picked", () => {
  const scene = sceneOf({
    set: { digits: [1, 2, 3, 5, 7], pick: 3, order: "rising" },
    operations: { pick: {}, keep: {}, orders: {}, without: {} },
    goal: { set_value: { of: "count" } },
  });

  test("fills the number as digits are picked, whatever the order of the taps", () => {
    const l = laid(scene, reached(scene, { pick: 7 }, { pick: 2 }), 288);
    expect([1, 2, 3].map((n) => part(l, `slot-${n}`)?.look)).toEqual(["2", "7", "empty"]);
    expect(part(l, "digit-7")?.look).toBe("picked");
    expect(setPanel.tapped(scene as SetScene, { keep: "all" }, { kept: [] })).toEqual([]);
  });

  test("shows a picking in all its orders, and the list with a digit forgotten", () => {
    const orders = laid(scene, reached(scene, { orders: [1, 3, 5] }), 288);
    expect([1, 2, 6].map((n) => part(orders, `order-${n}`)?.label)).toEqual(["135", "153", "531"]);
    expect(part(orders, "order-1")?.look).toBe("stands as the rule says");
    const without = laid(scene, reached(scene, { without: 7 }), 288);
    expect(part(without, "list")?.label).toBe("Without 7: 4. With 7: 6 more");
    expect(drawn(without, "play-missed")).toBe(6);
    expect(part(without, "kept-137")?.look).toBe("forgotten");
  });

  test("leaves out the list with its button, and the button alone where the host taps", () => {
    const ids = (by: ModeLook) => laid(scene, start(scene), 288, by).parts.map(({ id }) => id);
    expect(ids(look("en", ["list"])).filter((id) => /^(keep|list|first|kept)/.test(id))).toEqual(
      [],
    );
    const hosted = ids(look("en", [], true));
    expect(hosted).toContain("list");
    expect(hosted).not.toContain("keep");
    expect(sizeOf(scene, 288, look("en", [], true))).toEqual(sizeOf(scene, 288));
  });
});

describe("the panel of places", () => {
  const scene = sceneOf({
    places: { digits: [0, 1, 1, 3], of: "date" },
    operations: { lay: {}, keep: {}, guess: {} },
    goal: { places_value: { of: "count" } },
  });
  const now = (taken: string | null, state = start(scene), lang: "en" | "ru" = "en") =>
    laid(scene, state, 288, look(lang), { taken, answered: false });

  test("takes up either card of a digit, lays it, and takes it back from its place", () => {
    expect(target(now(null), "digit-1-2")).toEqual({ take: "digit-1-2" });
    expect(target(now("digit-1-2"), "day-1")).toEqual({
      play: { lay: { digit: 1, at: "day-1" } },
    });
    expect(target(now(null), "day-1")).toEqual({ tell: "First tap a card, then a place." });
    const one = reached(scene, { lay: { digit: 1, at: "day-1" } });
    expect(target(now(null, one), "day-1")).toEqual({ play: { back: "day-1" } });
    // The first card of the digit lies pale, and the second is the one left.
    expect(target(now(null, one), "digit-1")).toBeUndefined();
    expect(target(now(null, one), "digit-1-2")).toEqual({ take: "digit-1-2" });
    const next = { lay: { digit: 1, at: "day-2" } } as const;
    expect(placesPanel.tapped(scene as PlacesScene, next, one as PlacesState)).toEqual([
      "digit-1-2",
      "day-2",
    ]);
    expect(part(now(null, one), "pair-day")?.look).toBe("1 _");
    expect(placesPanel.tapped(scene as PlacesScene, { guess: [0, 1, 1, 3] }, { kept: [] })).toEqual(
      [],
    );
  });

  test("rings what is wrong with an order guessed, and says it", () => {
    const wrong = now(null, reached(scene, { guess: [3, 1, 1, 0] }));
    expect(drawn(wrong, "play-wrong")).toBe(0);
    const month = now(null, reached(scene, { guess: [1, 0, 3, 1] }));
    expect(drawn(month, "play-wrong")).toBe(1);
    expect(written(month)).toContain("31 is no month");
    const past = now(null, reached(scene, { guess: [3, 1, 1, 0] }), "ru");
    expect(written(past).join()).not.toMatch(/undefined/);
    // The cards lie pale, and a tap still takes one up: the learner's next move lets the guess go.
    const guessed = now(null, reached(scene, { guess: [1, 0, 3, 1] }));
    expect(target(guessed, "digit-0")).toEqual({ take: "digit-0" });
    expect(drawn(guessed, "away")).toBe(8);
  });
});

describe("the words of the modes", () => {
  test("say as much in both languages, a reason of every refusal in the child's words", () => {
    const [en, ru] = [modeText("en"), modeText("ru")];
    expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
    expect(Object.keys(ru.reasons).sort()).toEqual(Object.keys(en.reasons).sort());
    expect(Object.keys(ru.wrong).sort()).toEqual(Object.keys(en.wrong).sort());
    for (const says of [en, ru]) {
      // The line under a phone's panel holds one line of words, and cuts what is longer.
      const line = [...Object.values(says.reasons), says.heapFirst, says.slotFirst, says.refused];
      for (const words of line) expect(words.length, words).toBeLessThanOrEqual(36);
      for (const word of Object.values(says.wrong)) expect(word("31")).toContain("31");
    }
    expect([1, 3, 5].map(ru.shares)).toEqual(["1 доля", "3 доли", "5 долей"]);
    expect([1, 3].map(en.shares)).toEqual(["1 share", "3 shares"]);
    expect([2, 6].map(ru.orders)).toEqual([
      "2 порядка — один и тот же набор",
      "6 порядков — один и тот же набор",
    ]);
    expect(whyRefused(en, "no-such-reason")).toBe(en.refused);
  });
});
