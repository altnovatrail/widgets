// The panel of two plans of bars in Node, at every state the scene vectors reach and at the widths a
// panel is tried at: the parts it reports are the kind's, less the groups no strip lays; everything
// lies within the panel, to one scale, and a move moves nothing that stood; every target is a
// finger's size and no two overlap; how the strips end, counted and not; a number supposed and the
// answer; what a tap plays; what a step hides and the host's touches leave out; and the words in
// both languages, in which no number stands below zero.
import { describe, expect, test } from "vitest";
import { parts } from "../../kinds/bars/parts.ts";
import type { PlansScene, PlansState } from "../../kinds/bars/plans.ts";
import { reckon } from "../cards/picture.ts";
import { type ModeShowing, modeAnswer } from "./modePanel.ts";
import { type LaidPlan, type PlansLayout, plansLayout } from "./plans.ts";
import { plansPanel } from "./plansShown.ts";
import { LEAST } from "./strips.ts";
import { namedPlans, overlap, plansVectors, WIDTHS, within } from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;
const laid = (scene: PlansScene, state: PlansState, width: number, hidden: string[] = []) =>
  plansLayout(scene, state, width, { lang: "en", hidden });
const every = plansVectors.flatMap(({ file, scene, states }) =>
  WIDTHS.map((width) => [file, width, scene, states] as const),
);
const looks = (l: PlansLayout, scene: PlansScene, showing?: ModeShowing) =>
  new Map(
    plansPanel.reported(l, scene, showing, "en").map((p) => [p.id, `${p.label} | ${p.look}`]),
  );
const figures = (l: PlansLayout, look: string, showing?: ModeShowing) =>
  plansPanel.figures(l, showing).filter(({ drawn }) => drawn.look === look);
const end = ({ there }: LaidPlan) => there.x + there.width;
const ends = (l: PlansLayout) => l.plans.map(end) as [number, number];
const children = namedPlans("excess-deficit-5-key-children");
const sweets = namedPlans("excess-deficit-5-key-sweets");
const riddle = namedPlans("excess-deficit-5-riddle");
const fork = namedPlans("excess-deficit-5-fork");
const rests = namedPlans("plans-two-rests");
const pears = namedPlans("plans-two-shortages");

describe("the panel of two plans", () => {
  test.each(every)(
    "reports the kind's parts, within itself, of %s at %i",
    (_f, width, scene, states) => {
      const order = parts(scene);
      const always = order.filter(({ of }) => of !== "share").map(({ id }) => id);
      for (const state of states) {
        for (const lang of langs) {
          const l = plansLayout(scene, state, width, { lang });
          const reported = plansPanel.reported(l, scene, undefined, lang);
          const now = reported.map(({ id }) => id);
          expect(order.map(({ id }) => id).filter((id) => now.includes(id))).toEqual(now);
          expect(now).toEqual(expect.arrayContaining(always));
          const panel = { x: 0, y: 0, width: l.width, height: l.height };
          for (const { id, box, label, look } of reported) {
            expect(within(box, panel), `${id} ${JSON.stringify(box)}`).toBe(true);
            expect(`${label} ${look}`, id).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
          }
          for (const { drawn, room } of plansPanel.figures(l, undefined)) {
            if (!("text" in drawn)) continue;
            expect(drawn.text).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
            if (room === undefined) continue;
            expect(drawn.x + room, drawn.text).toBeLessThanOrEqual(width);
            expect(reckon(drawn.text) * drawn.size * 0.85).toBeLessThanOrEqual(room + 1e-6);
          }
        }
      }
    },
  );

  test.each(every)(
    "moves nothing that stood as the learner plays %s at %i",
    (_f, width, scene, states) => {
      const fixed = (state: PlansState) => {
        const l = laid(scene, state, width);
        return {
          height: l.height,
          plans: l.plans.map(({ title, there }) => [title, there.y]),
          asked: l.asked?.words,
          controls: [...(l.counter?.steps ?? []), ...l.options].map(({ box }) => box),
        };
      };
      const [start] = states;
      for (const state of states) expect(fixed(state)).toEqual(fixed(start ?? {}));
    },
  );

  test.each(every)("gives every target a finger's size, apart, in %s at %i", (_f, width, scene) => {
    const targets = plansPanel.targets(laid(scene, {}, width));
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
    for (const { file, scene } of plansVectors) {
      expect(laid(scene, {}, 298).height, file).toBeLessThanOrEqual(340);
      expect(laid(scene, {}, 640).height, file).toBeLessThanOrEqual(470);
    }
  });
});

describe("the strips of two plans", () => {
  test("stand to one scale, that of the most who may get, whoever gets now", () => {
    for (const width of WIDTHS) {
      const room = width - 2 * (laid(children, {}, width).plans[0].there.x as number);
      // Six each for twelve is the longest: what is missing of it lies within.
      const unit = room / (6 * 12);
      for (let who = 1; who <= 12; who++) {
        const [first, second] = laid(children, { laid: who }, width).plans;
        expect(first.there.width).toBeCloseTo((4 * who + 11) * unit);
        expect(second.there.width).toBeCloseTo((6 * who - 3) * unit);
        expect(second.box.width).toBeCloseTo(6 * who * unit);
        expect(first.shares).toHaveLength(who);
        expect(first.over?.box.width).toBeCloseTo(11 * unit);
      }
    }
  });

  test("draw a group as far as there are things for it, the rest of it dashed", () => {
    const { shares, over } = laid(children, { laid: 7 }, 640).plans[1];
    const [sixth, last] = shares.slice(5);
    expect(sixth?.text).toBe("6");
    expect(last?.text).toBeNull();
    expect((last?.box.width ?? 0) * 2).toBeCloseTo(last?.whole.width ?? 0);
    expect(over?.box.x).toBeCloseTo((last?.box.x ?? 0) + (last?.box.width ?? 0));
    expect(figures(laid(children, { laid: 7 }, 640), "strip-missing")).toHaveLength(1);
    // Twenty missing at eight each is two groups with nothing in them and half a third.
    const bare = laid(pears, { laid: 8 }, 640).plans[1].shares;
    expect(bare.filter(({ box }) => box.width === 0)).toHaveLength(2);
    const reported = looks(laid(pears, { laid: 8 }, 640), pears);
    expect([reported.has("plan-2-6"), reported.has("plan-2-7")]).toEqual([true, false]);
  });

  test("have a piece of a few things reported a finger wide past the last group, a mark round it as drawn", () => {
    const pieces = [
      [children, { laid: 7 }, "short-2", 1],
      [fork, { supposed: { asked: 8 } }, "left-2", 1],
      [children, { laid: 7 }, "left-1", 0],
    ] as const;
    for (const [scene, state, id, at] of pieces) {
      const l = laid(scene, state, 298);
      const drawn = l.plans[at].over?.box;
      const box = plansPanel.reported(l, scene, undefined, "en").find((p) => p.id === id)?.box;
      if (drawn === undefined || box === undefined) throw new Error(id);
      expect(box.width, id).toBeCloseTo(Math.max(LEAST, drawn.width));
      expect(box.x, id).toBeCloseTo(drawn.x);
      expect(plansPanel.ringed?.(l).get(id), id).toEqual(drawn);
    }
    expect([...(plansPanel.ringed?.(laid(namedPlans("plans-fits"), {}, 298)) ?? [])]).toHaveLength(
      1,
    );
  });

  test("have a line through both ends where they end alike, and nowhere else", () => {
    for (let who = 1; who <= 12; who++) {
      const l = laid(children, { laid: who }, 298);
      const [a, b] = ends(l);
      expect(l.even !== null).toBe(who === 7);
      expect(l.apart).toBe(Math.abs(2 * who - 14));
      if (l.even !== null) expect([a, b]).toEqual([l.even.x, l.even.x]);
    }
  });

  test("have that line break off where the words of the second plan stand", () => {
    const runs = (width: number) => laid(pears, { laid: 8 }, width).even?.runs ?? [];
    const { titleBox } = laid(pears, { laid: 8 }, 298).plans[1];
    expect(runs(298)).toHaveLength(2);
    for (const [from, to] of runs(298)) {
      expect(to <= titleBox.y || from >= titleBox.y + titleBox.height - 2).toBe(true);
    }
    expect(runs(640)).toHaveLength(1);
  });

  test("lay their first groups and their last with no one counted, and end alike", {
    timeout: 60_000,
  }, () => {
    for (const { file, scene } of plansVectors.filter((v) => !v.scene.groups)) {
      for (const width of WIDTHS) {
        const l = laid(scene, {}, width);
        const [a, b] = ends(l);
        expect(a, file).toBeCloseTo(b);
        expect([l.laid, l.counter, l.apart]).toEqual([null, null, 0]);
        for (const { gap, box } of l.plans) {
          const [from, to] = gap as [number, number];
          expect(to - from, `${file} ${width}`).toBeGreaterThanOrEqual(18);
          expect(box.x + box.width).toBeLessThanOrEqual(width - 4);
        }
      }
    }
    const l = laid(riddle, {}, 298);
    expect(looks(l, riddle).get("plan-1")).toMatch(/\| no one is counted yet/);
    // Neither the look nor the picture tells how many get or how many things there are.
    const drawn = plansPanel
      .figures(l, undefined)
      .flatMap(({ drawn: one }) => ("text" in one ? [one.text] : []));
    expect(drawn.slice(0, -4)).not.toContain(String(riddle.count));
    expect(JSON.stringify([...looks(l, riddle)].slice(0, 8))).not.toMatch(
      new RegExp(`\\b${riddle.things}\\b`),
    );
  });
});

describe("a number supposed on two plans", () => {
  test("lays both strips for it and rings what lies between their ends", () => {
    const l = laid(fork, { supposed: { asked: 9 }, chosen: null }, 298);
    expect([l.laid, l.apart]).toEqual([9, 2]);
    const [a, b] = ends(l);
    expect(l.broken?.box).toMatchObject({ x: Math.min(a, b) });
    expect(l.broken?.box.width).toBeCloseTo(Math.abs(a - b));
    expect(figures(l, "strip-broken")).toHaveLength(1);
    expect(figures(l, "plan-apart")).toHaveLength(1);
    expect(looks(l, fork).get("asked")).toBe("Vases: | 9, if so");
    expect(looks(l, fork).get("plan-1")).toMatch(/shares: 9, the ends are apart by 2$/);
  });

  test("that fits rings nothing and draws the line through both ends", () => {
    const l = laid(fork, { supposed: { asked: 8 }, chosen: null }, 298);
    expect([l.broken, l.even === null]).toEqual([null, false]);
    expect(looks(l, fork).get("plan-1")).toMatch(/the strips end alike$/);
  });

  test("shows its number apart within the panel, whatever it is", () => {
    for (const width of WIDTHS) {
      for (let asked = 1; asked <= 12; asked++) {
        const { broken } = laid(fork, { supposed: { asked }, chosen: null }, width);
        if (broken === null) continue;
        expect(broken.x).toBeGreaterThan(0);
        expect(broken.x).toBeLessThan(width);
      }
    }
  });
});

describe("a tap on two plans", () => {
  test("goes on from the learner's own count while a number is supposed", () => {
    const spent = (laidNow: number, asked: number) =>
      laid(
        { ...children, suppose: true },
        { laid: laidNow, supposed: { asked } },
        298,
      ).counter?.steps.map((step) => step.spent);
    expect([spent(3, 12), spent(1, 5), spent(12, 5)]).toEqual([
      [false, false],
      [true, false],
      [false, true],
    ]);
  });

  test("lays one more or one fewer, faint where there is no going on", () => {
    const steps = (who: number) =>
      laid(children, { laid: who }, 298).counter?.steps.map(({ id, spent }) => [id, spent]);
    expect(steps(1)).toEqual([
      ["fewer", true],
      ["more", false],
    ]);
    expect(steps(12)).toEqual([
      ["fewer", false],
      ["more", true],
    ]);
    const targets = plansPanel.targets(laid(sweets, {}, 298));
    expect(targets.map(({ id, move }) => [id, move])).toEqual([
      ["fewer", { group: -1 }],
      ["more", { group: 1 }],
      ...(sweets.options ?? []).map(({ id }) => [`option-${id}`, { choose: id }]),
    ]);
    for (const { id, move } of targets) {
      if (move !== null) expect(plansPanel.tapped(move)).toEqual([id]);
    }
    expect(plansPanel.tapped({ suppose: { asked: 5 } })).toEqual([]);
    expect(plansPanel.buttons(sweets)).toEqual(["fewer", "more"]);
    const l = laid(sweets, {}, 298);
    expect(targets.slice(1, 3).map((target) => plansPanel.echoed(target, l))).toEqual([
      "plan-1",
      targets[2]?.id,
    ]);
  });

  test("is refused in words, each kept room for where the learner counts", () => {
    for (const lang of langs) {
      const all = plansPanel.refusals(children, lang);
      expect(all).toEqual([
        plansPanel.refusal("no-room", lang),
        plansPanel.refusal("too-few", lang),
      ]);
      expect(plansPanel.refusals(riddle, lang)).toEqual([]);
    }
    expect(plansPanel.refusal("no-option", "en")).toBe("That tap is not allowed.");
    expect(langs.map((lang) => plansPanel.said(lang).panel)).toEqual([
      "Two plans of sharing out the same things, one under the other.",
      "Два расклада одних и тех же вещей, один под другим.",
    ]);
  });
});

describe("what a step hides of two plans", () => {
  test("is not laid and moves nothing shown", () => {
    const boxes = new Map(
      plansPanel.reported(laid(sweets, {}, 298), sweets, undefined, "en").map((p) => [p.id, p.box]),
    );
    const option = `option-${sweets.options?.[0]?.id}`;
    for (const hidden of [["asked"], ["fewer"], ["count"], ["more"], [option]]) {
      const shown = plansPanel.reported(laid(sweets, {}, 298, hidden), sweets, undefined, "en");
      expect(shown.map(({ id }) => id)).toEqual(
        [...boxes.keys()].filter((id) => !hidden.includes(id)),
      );
      for (const { id, box } of shown) expect(box).toEqual(boxes.get(id));
    }
    // With the "?" gone from the line of the count, that line names what is counted itself.
    const bare = laid(children, {}, 298, ["asked"]);
    expect([bare.asked, bare.counter?.words?.text]).toEqual([null, "Children:"]);
    const none = laid(children, {}, 298, ["asked", "fewer", "count", "more"]);
    expect(none.height).toBeLessThan(laid(children, {}, 298).height - 30);
    const hosted = plansLayout(children, {}, 298, { lang: "en", hosted: true });
    expect(plansPanel.targets(hosted)).toEqual([]);
    expect(hosted.counter?.count?.n).toBe(1);
  });
});

describe("what the panel of two plans says", () => {
  test("is each plan, its groups, its end, the count and what is asked", () => {
    const now = looks(laid(children, { laid: 7 }, 298), children);
    expect(now.get("plan-1")).toBe(
      "plan 1: 4 each, left over: 11 | shares: 7, the strips end alike",
    );
    expect(now.get("plan-2-7")).toBe("plan 2, share 7 | ");
    expect(now.get("left-1")).toBe("plan 1, left over | 11");
    expect(now.get("short-2")).toBe("plan 2, not enough | 3");
    expect(now.get("asked")).toBe("Children: | asked");
    expect(now.get("count")).toBe("Children | 7");
    expect(now.get("more")).toMatch(/^one more/);
    const exact = laid(namedPlans("plans-fits"), {}, 298).plans[1];
    expect([exact.title.text, exact.over]).toEqual(["7 each", null]);
    const words = ["key-each", "key-gap", "key-sweets"].map((step) => {
      const { asked } = plansLayout(namedPlans(`excess-deficit-5-${step}`), {}, 640, {
        lang: "ru",
      });
      return asked?.words.text;
    });
    expect(words).toEqual(["Одной доле больше на:", "Всем долям больше на:", "Sweets:"]);
  });

  test("is the answer in the place of the one asked", () => {
    for (const scene of [children, sweets, riddle, fork, rests]) {
      const shown = modeAnswer(scene, "asked", []) as ModeShowing;
      const l = laid(scene, {}, 298);
      const green = figures(l, "brace-number answer", shown).map(({ drawn }) =>
        "text" in drawn ? drawn.text : "",
      );
      expect(green).toEqual([String(scene.answer)]);
      expect(looks(l, scene, shown).get("asked")).toMatch(
        new RegExp(`asked, the answer: ${scene.answer}$`),
      );
    }
  });
});
