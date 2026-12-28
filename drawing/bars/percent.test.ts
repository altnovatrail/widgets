// The panel of percents of bars in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's, less those of a strip no move has laid;
// everything lies within the panel, to the scale of the numbers, and a move moves nothing that
// stood; every target is a finger's size and no two overlap; what a tap plays; what a step hides
// and the host's touches leave out; a number supposed and the answer; and the words in both
// languages, in which no number stands below zero.
import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/bars/parts.ts";
import type { PercentScene, PercentState } from "../../kinds/bars/percent.ts";
import { reckon } from "../cards/picture.ts";
import { type ModeShowing, modeAnswer } from "./modePanel.ts";
import {
  type LaidWhole,
  LEAST_FACE,
  lengthsOf,
  type PercentLayout,
  percentLayout,
} from "./percent.ts";
import { askedPart, percentPanel } from "./percentShown.ts";
import { LEAST } from "./strips.ts";
import { namedPercent, overlap, percentVectors, WIDTHS, within } from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;
const laid = (scene: PercentScene, state: PercentState, width: number, hidden: string[] = []) =>
  percentLayout(scene, state, width, { lang: "en", hidden });
const made = (...steps: [number, number][]): PercentState => ({
  steps: steps.map(([into, count]) => ({ into, parts: count })),
});
const every = percentVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);
const looks = (l: PercentLayout, scene: PercentScene, showing?: ModeShowing) =>
  new Map(
    percentPanel.reported(l, scene, showing, "en").map((p) => [p.id, `${p.label} | ${p.look}`]),
  );
const last = namedPercent("percents-5-key-last");
const part = namedPercent("percents-5-key-part");
const tenth = namedPercent("percents-5-key-tenth");
const fork = namedPercent("percents-5-fork");

describe("the panel of percents", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene);
      const always = order.filter(
        ({ of, id }) => !["strip", "piece"].includes(of) || id === "strip-1",
      );
      for (const state of states) {
        for (const lang of langs) {
          const l = percentLayout(scene, state, width, { lang });
          const reported = percentPanel.reported(l, scene, undefined, lang);
          const now = reported.map(({ id }) => id);
          expect(order.map(({ id }) => id).filter((id) => now.includes(id))).toEqual(now);
          expect(now).toEqual(expect.arrayContaining(always.map(({ id }) => id)));
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          for (const { id, box, label, look } of reported) {
            expect(within(box, panel), `${id} ${JSON.stringify(box)}`).toBe(true);
            expect(`${label} ${look}`, id).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
          }
          for (const { drawn, room } of percentPanel.figures(l, undefined)) {
            if (!("text" in drawn)) continue;
            expect(drawn.text).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
            if (room === undefined) continue;
            const end = drawn.look.includes("end") ? drawn.x - room : drawn.x + room;
            expect(end, drawn.text).toBeGreaterThanOrEqual(0);
            expect(end, drawn.text).toBeLessThanOrEqual(width);
            expect(reckon(drawn.text) * drawn.size * 0.85).toBeLessThanOrEqual(room + 1e-6);
          }
        }
      }
    },
  );

  test.each(every)(
    "moves nothing that stood as the learner plays %s at %i",
    (_f, width, scene, states) => {
      const fixed = (state: PercentState) => {
        const l = laid(scene, state, width);
        return {
          height: l.height,
          titles: l.slots.map(({ titleBox }) => titleBox),
          numbers: l.slots.map(({ number }) => number?.place.y),
          controls: [...l.cards, ...l.buttons, ...l.options].map(({ box }) => box),
        };
      };
      const [start] = states;
      for (const state of states) expect(fixed(state)).toEqual(fixed(start ?? {}));
    },
  );

  test.each(every)("gives every target a finger's size, apart, in %s at %i", (_f, width, scene) => {
    const targets = percentPanel.targets(laid(scene, {}, width));
    targets.forEach(({ id, box }, i) => {
      expect(box.width, id).toBeGreaterThanOrEqual(LEAST);
      expect(box.height, id).toBeGreaterThanOrEqual(LEAST);
      for (const other of targets.slice(i + 1)) {
        expect(overlap(box, other.box), `${id} ${other.id}`).toBe(false);
      }
    });
  });

  test("keeps the scenes of the lesson within what a phone and an iPad show under a statement", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of percentVectors) {
      expect(laid(scene, {}, 298).height, file).toBeLessThanOrEqual(400);
      expect(laid(scene, {}, 640).height, file).toBeLessThanOrEqual(510);
    }
  });
});

describe("the strips of percents", () => {
  const whole = (l: PercentLayout, at: number) => l.slots[at - 1]?.whole ?? null;

  test("stand to the scale of their numbers, each once a move lays it", () => {
    for (const width of WIDTHS) {
      const start = laid(last, {}, width);
      expect(start.slots.map((slot) => slot.whole !== null)).toEqual([true, false, false]);
      expect(whole(start, 1)?.all?.text).toBe("100 %");
      const l = laid(last, made([5, 1], [10, 1]), width);
      const room = whole(l, 2)?.box.width ?? 0;
      expect(room).toBeCloseTo(width - 2 * (l.slots[0]?.title.x ?? 0));
      expect(whole(l, 1)?.box.width).toBeCloseTo((room * 600) / 720);
      expect(whole(l, 3)?.box.width).toBeCloseTo((room * 648) / 720);
      expect(whole(l, 3)?.gone?.width).toBeCloseTo((room * 72) / 720);
      expect(whole(l, 2)?.came?.width).toBeCloseTo((room * 120) / 720);
      // The strip of now is uncut again, a new whole.
      expect(whole(l, 3)?.all?.text).toBe("100 %");
      expect(whole(l, 3)?.parts).toEqual([]);
    }
    expect(lengthsOf(last, made([5, 1], [10, 0]).steps ?? [])).toEqual([600, 720]);
    // More parts than the change has make the scale smaller.
    const over = laid(last, made([5, 5]), 298);
    expect(whole(over, 2)?.box.width).toBeCloseTo(288);
    expect(whole(over, 1)?.box.width).toBeCloseTo(144);
  });

  test("say 100 % of the whole in its middle, an arrow to each end, and not on what came", () => {
    for (const width of WIDTHS) {
      const l = laid(last, made([5, 1]), width);
      const { box, came, all } = whole(l, 2) as LaidWhole;
      expect(all?.x).toBeCloseTo(box.x + box.width / 2);
      const arrows = percentPanel
        .figures(l, undefined)
        .map(({ drawn }) => drawn)
        .filter(({ look }) => look === "strip-span");
      expect(arrows.length % 2).toBe(0);
      expect(arrows.length).toBeGreaterThan(0);
      // Its words are off the part the change put on, which is no 100 %.
      expect((all?.x ?? 0) + (all?.half ?? 0)).toBeLessThan(came?.x ?? 0);
    }
  });

  test("are cut into parts of so many percent, those moved from the end the change goes by", () => {
    const l = laid(last, made([5, 1], [10, 2]), 640);
    const up = whole(l, 1)?.parts ?? [];
    const down = whole(l, 2)?.parts ?? [];
    expect(up.map(({ text }) => text)).toEqual(Array(5).fill("20 %"));
    expect(up.map(({ moved }) => moved)).toEqual([true, false, false, false, false]);
    expect(down.map(({ moved }) => moved).lastIndexOf(false)).toBe(7);
    expect(whole(l, 1)?.all).toBeNull();
  });

  test("write the percent bare where its sign is too wide, and none where a figure is", {
    timeout: 60_000,
  }, () => {
    const doubled = namedPercent("percents-doubled");
    const text = (width: number, into: number, at: number) => {
      const l = laid(doubled, made([into, into], [into, 0]), width);
      return whole(l, at)?.parts[0]?.text;
    };
    expect(text(640, 5, 2)).toBe("20 %");
    expect(text(390, 10, 2)).toBe("10");
    expect(text(298, 10, 1)).toBeNull();
    for (const { scene, states } of percentVectors) {
      for (const state of states) {
        for (const { whole: strip } of laid(scene, state, 298).slots) {
          for (const { text: said, size } of strip?.parts ?? []) {
            expect(said === null || size >= LEAST_FACE).toBe(true);
          }
        }
      }
    }
  });

  test("are all laid from the start on a scene with no cut", () => {
    const told = { ...last, divides: false };
    const l = laid(told, {}, 298);
    expect(l.slots.map(({ whole: strip }) => strip?.parts.length)).toEqual([5, 10, 0]);
    expect([l.cards, l.buttons, l.cutWords]).toEqual([[], [], null]);
    expect(percentPanel.refusals(told, "en")).toEqual([]);
  });
});

describe("a number supposed on the panel of percents", () => {
  const rings = (l: PercentLayout) =>
    percentPanel
      .figures(l, undefined)
      .flatMap(({ drawn }) => (drawn.look === "strip-broken" && "y" in drawn ? [drawn.y] : []));

  test("draws its strip as long as it says, and rings the strip its percent was taken of", () => {
    const l = laid(last, { ...made([5, 1], [10, 0]), supposed: { asked: 660 } }, 298);
    const strip = l.slots[2]?.whole;
    expect(strip).toMatchObject({ trying: true, parts: [] });
    expect(strip?.box.width).toBeCloseTo((288 * 660) / 720);
    expect(strip?.gone?.width).toBeCloseTo((288 * 60) / 720);
    expect(l.slots[2]?.number).toMatchObject({ text: "660", is: "trying" });
    expect(l.tried).toEqual({ strip: 1, why: "other-whole" });
    expect(rings(l)).toEqual([(l.slots[0]?.whole?.box.y ?? 0) + 1]);
    expect(looks(l, last).get("strip-1")).toBe(
      "Strip 1: Price | 5 parts of 20 %, the percent is taken of this one",
    );
    expect(looks(l, last).get("number-3")).toBe("the number of strip 3 | 660, if so");
  });

  test("rings the number told that does not come out, and nothing where every number fits", () => {
    const l = laid(fork, { steps: [], supposed: { asked: 288 }, chosen: null }, 298);
    expect(rings(l)).toEqual([(l.slots[1]?.number?.box.y ?? 0) + 1]);
    expect(looks(l, fork).get("number-2")).toBe("the number of strip 2 | 240, does not fit");
    expect(rings(laid(fork, { steps: [], supposed: { asked: 300 }, chosen: null }, 298))).toEqual(
      [],
    );
    // Hidden, the number has no ring either.
    const bare = { steps: [], supposed: { asked: 288 }, chosen: null };
    expect(rings(laid(fork, bare, 298, ["number-2"]))).toEqual([]);
  });

  test("stands beside the strip before it by that one's number, or beside nothing", () => {
    const tried = { steps: [], supposed: { asked: 700 }, chosen: null };
    const strip = laid(last, tried, 298).slots[2]?.whole;
    expect([strip?.came, strip?.gone?.width]).toEqual([null, (288 * 20) / 720]);
    const alone = laid({ ...last, found: [] }, tried, 298).slots[2]?.whole;
    expect([alone?.came, alone?.gone]).toEqual([null, null]);
    // Past every strip, it is still as long as it says, up to twice the longest.
    const past = (asked: number) => {
      const { slots } = laid(last, { steps: [], supposed: { asked }, chosen: null }, 298);
      return [slots[0]?.whole?.box.width, slots[2]?.whole?.box.width];
    };
    expect(past(900)).toEqual([(288 * 600) / 900, 288]);
    expect(past(10_000)).toEqual([(288 * 600) / 1440, 288]);
    const worth = { ...tenth, suppose: true };
    const under = laid(worth, { steps: [], supposed: { asked: 60 }, chosen: null }, 298);
    expect(under.asked?.number).toMatchObject({ text: "60", is: "trying" });
    expect(looks(under, worth).get("asked")).toBe("10 % of it: | 60, if so");
  });
});

describe("a first number supposed", () => {
  test("is what the strip under it is made of, whose end shows what then went", () => {
    const state = { ...made([5, 1]), supposed: { asked: 288 }, chosen: null };
    const [first, second] = laid(fork, state, 298).slots;
    expect(first?.whole?.box.width).toBeCloseTo((288 * 288) / 300);
    expect(second?.whole?.box.width).toBeCloseTo((288 * 240) / 300);
    expect(second?.whole?.gone?.width).toBeCloseTo((288 * 48) / 300);
  });
});

describe("a strip too short for its percent", () => {
  test("writes none", () => {
    const scene = {
      ...last,
      numbers: [1000, 100, 10],
      changes: Array(2).fill({ up: false, percent: 90 }),
    };
    const { slots } = laid(scene, made([10, 9], [10, 9]), 298);
    expect(slots.map(({ whole }) => whole?.all)).toEqual([null, null, null]);
    expect(
      laid(last, { steps: [], supposed: { asked: 5 }, chosen: null }, 298).slots[2]?.whole?.all,
    ).toBeNull();
  });
});

describe("a tap on percents", () => {
  test("on a card cuts, on the button moves a part, on the arrow takes a move back", () => {
    const l = laid(tenth, made([5, 1], [10, 0]), 298);
    const targets = percentPanel.targets(l);
    expect(targets.map(({ id, move }) => [id, move])).toEqual([
      ["divide-2", { divide: 2 }],
      ["divide-4", { divide: 4 }],
      ["divide-5", { divide: 5 }],
      ["divide-10", { divide: 10 }],
      ["shift", { shift: 1 }],
      ["undo", null],
      ["option-60", { choose: "60" }],
      ["option-72", { choose: "72" }],
    ]);
    for (const { id, move } of targets) {
      if (move !== null) expect(percentPanel.tapped(move)).toEqual([id]);
    }
    expect(percentPanel.tapped({ suppose: { asked: 5 } })).toEqual([]);
    expect(percentPanel.buttons(tenth)).toHaveLength(6);
    const said = targets.map((target) => percentPanel.echoed(target, l));
    expect(said.slice(3, 5)).toEqual(["divide-10", "strip-2"]);
  });

  test("tells what the button moves now, faint where nothing is left", () => {
    const button = (state: PercentState) => {
      const { buttons, cards } = laid(last, state, 298);
      const [shift] = buttons;
      return [shift?.face, shift?.spent, cards.filter(({ on }) => on).map(({ n }) => n)];
    };
    expect(button({})).toEqual(["Put on a part", true, []]);
    expect(button(made([5, 0]))).toEqual(["Put on 20 %", false, [5]]);
    expect(button(made([5, 5]))).toEqual(["Put on 20 %", true, []]);
    expect(button(made([5, 1], [2, 0]))).toEqual(["Take off 50 %", false, [2]]);
    expect(button(made([5, 1], [2, 1]))).toEqual(["Take off 50 %", true, []]);
  });

  test("is refused in words, each kept room for", () => {
    for (const lang of langs) {
      const all = percentPanel.refusals(last, lang);
      expect(all).toHaveLength(4);
      for (const reason of ["not-cut", "none-left", "all-made", "no-undo"]) {
        expect(all).toContain(percentPanel.refusal(reason, lang));
      }
    }
    expect(percentPanel.refusal("no-option", "en")).toBe("That tap is not allowed.");
    expect(langs.map((lang) => percentPanel.said(lang).panel)).toEqual([
      "A number as a strip, and its changes by percents.",
      "Число полоской и его перемены в процентах.",
    ]);
  });
});

describe("what a step hides of percents", () => {
  test("is not laid and moves nothing shown", () => {
    const state = made([5, 1]);
    const boxes = new Map(
      percentPanel
        .reported(laid(tenth, state, 298), tenth, undefined, "en")
        .map((p) => [p.id, p.box]),
    );
    for (const hidden of [["asked"], ["number-2"], ["divide-2"], ["shift"], ["option-60"]]) {
      const shown = percentPanel.reported(laid(tenth, state, 298, hidden), tenth, undefined, "en");
      expect(shown.map(({ id }) => id)).toEqual(
        [...boxes.keys()].filter((id) => !hidden.includes(id)),
      );
      for (const { id, box } of shown) expect(box).toEqual(boxes.get(id));
    }
    const buttons = ["divide-2", "divide-4", "divide-5", "divide-10", "shift"];
    const bare = laid(part, {}, 298, buttons);
    expect([bare.cards, bare.buttons, bare.cutWords]).toEqual([[], [], null]);
    expect(bare.height).toBeLessThan(laid(part, {}, 298).height - 60);
    const hosted = percentLayout(tenth, {}, 298, { lang: "en", hosted: true });
    expect(percentPanel.targets(hosted).map(({ id }) => id)).toEqual(["option-60", "option-72"]);
  });
});

describe("what the panel of percents says", () => {
  test("is each strip, its parts, the changes, the numbers and what is asked", () => {
    const now = looks(laid(tenth, { ...made([5, 1], [10, 0]), chosen: "60" }, 298), tenth);
    expect(now.get("strip-1")).toBe("Strip 1: Price | 5 parts of 20 %");
    expect(now.get("strip-1-1")).toBe("strip 1, part 1 | moved");
    expect(now.get("strip-1-2")).toBe("strip 1, part 2 | ");
    expect(now.get("change-1")).toBe("change 1 | 20 % more");
    expect(now.get("change-2")).toBe("change 2 | 10 % less");
    expect(now.get("number-2")).toBe("the number of strip 2 | 720");
    expect(now.get("asked")).toBe("10 % of it: | asked");
    expect(now.get("divide-10")).toBe("cut the strip of now into 10 equal parts | stands now");
    expect(now.get("undo")).toBe("undo | ");
    expect(now.get("option-60")).toBe("60 | chosen");
    expect(looks(laid(part, {}, 298), part).get("asked")).toBe("one part: | asked");
    expect(looks(laid(namedPercent("percents-doubled"), {}, 298), last).get("strip-1")).toBe(
      "Strip 1: At first | whole, 100 %",
    );
    const titles = percentLayout(last, {}, 298, { lang: "ru" }).slots.map(
      ({ title }) => title.text,
    );
    expect(titles).toEqual(["Price", "на 20 % больше", "на 10 % меньше"]);
  });

  test("is the answer in the place of the one asked", () => {
    expect([last, tenth, part].map(askedPart)).toEqual(["number-3", "asked", "asked"]);
    for (const [scene, answer] of [
      [last, 648],
      [tenth, 72],
    ] as const) {
      const shown = modeAnswer(scene, askedPart(scene), []) as ModeShowing;
      expect(shown.number).toBe(answer);
      const l = laid(scene, {}, 298);
      const green = percentPanel
        .figures(l, shown)
        .flatMap(({ drawn }) =>
          "text" in drawn && drawn.look === "brace-number answer" ? [drawn.text] : [],
        );
      expect(green).toEqual([String(answer)]);
      expect(looks(l, scene, shown).get(askedPart(scene))).toMatch(
        new RegExp(`asked, the answer: ${answer}$`),
      );
    }
  });
});
