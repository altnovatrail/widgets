// A river and a row of things turned over on the panel, with no DOM: the one tapped is the one who
// goes, though a state counts those alike; what a tap chooses and what it says; the lines of the
// logs, those told and the answer's among them; what lies where, still and on the way; and what each
// part says.
import { describe, expect, test } from "vitest";
import { moves } from "../../kinds/moves/index.ts";
import type { Move } from "../../kinds/moves/kind.ts";
import type { Box } from "../frame.ts";
import { barWords, movedParts, movedSaid, refused } from "./gesture.ts";
import type { Item, Over } from "./items.ts";
import { layout } from "./layout.ts";
import { CROSS_MS, type Motion, momentAt, motion, TURN_MS } from "./motion.ts";
import type { Seen } from "./rows.ts";
import {
  type Answer,
  answerShown,
  NOTHING,
  nextShown,
  type Showing,
  toldLesson,
} from "./showings.ts";
import { answered, partsOf, showingMarks, shownItems, targetsOf } from "./shown.ts";
import { madeStages, type SidesScene, sidesAt, takenBy, walk } from "./sides.ts";
import { type SidesAct, sidesAct } from "./sidesGesture.ts";
import { sideRows, stoodBefore } from "./sidesRows.ts";
import { sidesMoved } from "./sidesShown.ts";
import { riderNames, sidesRefusal } from "./sidesText.ts";
import {
  noSolver,
  PLAIN,
  river,
  row,
  sceneOf,
  seenOf,
  textsOf,
  within,
} from "./vectors.fixture.ts";

const cross = (aboard: Record<string, number>): Move => ({ cross: aboard });
const turn = (up: number, down: number): Move => ({ turn: { up, down } });
const key = river("moves-boat-key");
const fork = river("moves-boat-fork");
const loads = river("moves-boat-loads");
const rower = river("moves-boat-rower");
const breaks = river("moves-boat-breaks");
const farm = river("moves-apart-key");
const apart = river("moves-apart-raft");
const AT_FIRST = { far: [0, 0, 0, 0], boat: "near" } as const;
const cups = row("moves-turned-key");
const cupFork = row("moves-turned-fork");
const comes = row("moves-turned-comes");

const PHONE = 298;
const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const part = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over }).find((p) => p.id === id);
const count = (all: readonly Item[], look: string): number =>
  all.filter((item) => "look" in item && item.look === look).length;
/** The boxes of the pictures that stand in the river's picture, over the log. */
const pictures = (seen: Seen, over: Partial<Over> = {}): Box[] => {
  const top = layout(seen.scene, PHONE).logs[0]?.box.y ?? 0;
  return items(seen, over).flatMap((item) =>
    "figures" in item && item.box.y < top ? [item.box] : [],
  );
};

describe("who goes", () => {
  test("is the one tapped, and the first of those alike where nobody was", () => {
    const seen = seenOf(key, [cross({ rabbit: 1 }), cross({ rabbit: 1 })]);
    const sides = (picks: (number[] | undefined)[]) =>
      madeStages(key, seen, picks).map((stage) => stage.sides);
    expect(sides([[2], [2]])).toEqual([
      [false, false, false],
      [false, false, true],
      [false, false, false],
    ]);
    expect(sides([])[1]).toEqual([false, true, false]);
    // Whom a move cannot have taken, by their sort, their bank or their count, are not asked.
    expect(sides([[0]])[1]).toEqual([false, true, false]);
    expect(sides([[2], [1]])[2]).toEqual([false, false, false]);
    expect(sides([[1, 2]])[1]).toEqual([false, true, false]);
  });

  test("starts from the things that stood up at first, and from the first where the count is another", () => {
    const some = row("moves-turned-some-up");
    const up = (n: number) =>
      sidesAt(some, { up: n }).sides.flatMap((side, i) => (side ? [i + 1] : []));
    expect(up(3)).toEqual([1, 4, 9]);
    expect(up(2)).toEqual([1, 2]);
    const over = sidesAt(key, { far: { bear: 0, rabbit: 1 }, boat: "far" });
    expect(over).toEqual({ sides: [false, true, false], boat: "far", took: [] });
  });

  test("takes those chosen already before any other, and none for a move of another scene", () => {
    const stage = sidesAt(cups, {});
    expect(takenBy(cups, stage, turn(0, 2), undefined, [4])).toEqual([0, 4]);
    expect(takenBy(cups, stage, { fill: "a" })).toEqual([]);
    expect(takenBy(key, sidesAt(key, {}), { fill: "a" })).toEqual([]);
    expect(walk(cups, stage, [turn(0, 2)], [[1, 3]])[1]?.sides).toEqual([
      ...[false, true, false, true, false],
    ]);
  });
});

describe("a tap", () => {
  const tapped = (seen: Seen & { scene: SidesScene }, ...ids: string[]) => {
    let chosen: readonly string[] = [];
    let does: SidesAct = { choose: [], says: "" };
    for (const id of ids) {
      does = sidesAct(seen.scene, seen, id, { chosen }, "en");
      if ("choose" in does) chosen = does.choose;
    }
    return does;
  };

  test("seats riders, lets one out again, and the button takes them over", () => {
    const seen = seenOf(key);
    expect(tapped(seen, "rider-rabbit-2")).toEqual({
      choose: ["rider-rabbit-2"],
      says: "When all are in, tap “Cross”.",
    });
    expect(tapped(seen, "rider-rabbit-2", "rider-rabbit-2")).toEqual({ choose: [], says: "" });
    expect(tapped(seen, "rider-rabbit-2", "rider-rabbit-1", "cross")).toEqual({
      move: cross({ rabbit: 2 }),
      took: [1, 2],
    });
    expect(tapped(seen, "cross")).toEqual({ move: cross({}), took: [] });
  });

  test("seats nobody past the seats or from the other bank, and says so", () => {
    expect(tapped(seenOf(key), "rider-rabbit-1", "rider-bear-1")).toEqual({
      choose: ["rider-rabbit-1"],
      says: "There is no more room in the boat.",
    });
    expect(tapped(seenOf(key, [cross({ rabbit: 1 })]), "rider-bear-1")).toEqual({
      choose: [],
      says: "The boat is at the other bank.",
    });
    const three = seenOf(river("moves-boat-six"));
    const says = tapped(three, "rider-friend-1", "rider-friend-2");
    expect(says).toMatchObject({ says: "" });
  });

  test("chooses things, no more than a move turns, and the button turns them", () => {
    const seen = seenOf(cups, [turn(0, 2)]);
    expect(tapped(seen, "thing-1")).toEqual({ choose: ["thing-1"], says: "Choose 1 more." });
    expect(tapped(seen, "thing-1", "thing-5")).toMatchObject({ says: "Now tap “Turn over”." });
    expect(tapped(seen, "thing-1", "thing-5", "thing-2")).toEqual({
      choose: ["thing-1", "thing-5"],
      says: "Turn over exactly 2 at a move.",
    });
    expect(tapped(seen, "thing-1", "thing-5", "thing-1")).toMatchObject({ says: "Choose 1 more." });
    expect(tapped(seen, "thing-5", "thing-5")).toEqual({ choose: [], says: "" });
    expect(tapped(seen, "thing-5", "thing-1", "turn")).toEqual({ move: turn(1, 1), took: [0, 4] });
  });

  test("on a way lays it", () => {
    expect(tapped(seenOf(fork), "way-alone")).toEqual({ move: { lay: "alone" }, took: [] });
    const ids = targetsOf(seenOf(fork, [{ lay: "alone" }]), layout(fork, PHONE));
    expect(ids.map(({ id }) => id)).toEqual(["way-back"]);
  });

  test("lands on the riders and the button, the rider aboard where it sits", () => {
    const l = layout(key, PHONE);
    const at = (chosen: string[]) =>
      new Map(targetsOf(seenOf(key), l, { chosen }).map(({ id, box }) => [id, box]));
    const ids = ["rider-bear-1", "rider-rabbit-1", "rider-rabbit-2", "cross"];
    expect([...at([]).keys()]).toEqual(ids);
    const [bank, aboard] = [at([]), at(["rider-bear-1"])];
    expect(aboard.get("rider-bear-1")?.x).toBeGreaterThan(bank.get("rider-bear-1")?.x as number);
    expect(aboard.get("rider-rabbit-1")).toEqual(bank.get("rider-rabbit-1"));
    expect(targetsOf(seenOf(river("moves-boat-look")), l)).toEqual([]);
    expect(movedParts({ move: cross({ bear: 1 }) })).toEqual(["cross"]);
    expect(movedParts({ move: turn(0, 2) })).toEqual(["turn"]);
  });
});

describe("what the panel says", () => {
  test("of a refusal is why, in both languages, each a room of the line under the panel", () => {
    for (const lang of ["en", "ru"] as const) {
      const words = [
        ...["nobody", "too-many"].map((r) => refused(key, r, lang)),
        refused(rower, "no-rower", lang, cross({ cat: 1 })),
        refused(cups, "not-so-many", lang),
      ];
      expect(new Set(words).size).toBe(4);
      expect(barWords(rower, lang)).toContain(words[2]);
      expect(barWords(cups, lang)).toContain(words[3]);
    }
    const heavy = cross({ bear: 1, sheep: 1 });
    expect(refused(loads, "too-heavy", "en", heavy)).toBe(
      "That is 90 kg, and the boat carries up to 60 kg.",
    );
    expect(refused(loads, "too-heavy", "ru", heavy)).toBe("Это 90 кг, а лодка держит до 60 кг.");
    expect(refused(loads, "no-rider", "ru")).toBe("");
    expect(sidesRefusal(cups, "not-there", {}, "en")).toBe("");
    expect([barWords(fork, "en"), barWords(cupFork, "ru")]).toEqual([[], []]);
  });

  test("of two not to be left together is their names, in a line under the panel too", () => {
    const taken = cross({ girl: 1, corn: 1 });
    expect(refused(farm, "left-together", "en", taken)).toBe(
      "Not to be left alone together: fox and hen.",
    );
    expect(refused(farm, "left-together", "ru", taken)).toBe(
      "Нельзя оставлять вдвоём: лиса и курица.",
    );
    expect(barWords(farm, "en")).toContain("Not to be left alone together: fox and hen.");
    // Nobody is left together by a crossing the rules take.
    expect(sidesRefusal(farm, "left-together", { girl: 1, hen: 1 }, "en", AT_FIRST)).toBe("");
    expect(sidesRefusal(farm, "left-together", { girl: 1 }, "en")).toBe("");
  });

  test("of a raft is a raft, in both languages, and never a boat", () => {
    for (const lang of ["en", "ru"] as const) {
      const all = [
        ...barWords(apart, lang),
        part(seenOf(apart), "boat", { lang })?.label ?? "",
        part(seenOf(apart), "rider-cat-1", { lang, chosen: ["rider-cat-1"] })?.look ?? "",
      ].join(" ");
      expect(all).toMatch(lang === "ru" ? /плот/i : /raft/);
      expect(all).not.toMatch(lang === "ru" ? /лодк/i : /boat/);
    }
  });

  test("of lamps is that they are switched, in both languages, and of other things turned over", () => {
    const lamps = row("moves-turned-after");
    const button = (scene: typeof cups, lang: "en" | "ru") =>
      part(seenOf(scene), "turn", { lang })?.label;
    expect([button(lamps, "en"), button(lamps, "ru")]).toEqual(["Switch", "Переключить"]);
    expect([button(cups, "en"), button(cups, "ru")]).toEqual(["Turn over", "Перевернуть"]);
    expect(barWords(lamps, "en")).toEqual([
      ...["Now tap “Switch”.", "Switch exactly 3 at a move.", "Choose 3 more."],
    ]);
    expect(barWords(lamps, "ru")).toEqual([
      ...["Теперь нажми «Переключить».", "За ход переключают ровно 3.", "Выбери ещё 3."],
    ]);
    expect(refused(lamps, "not-so-many", "ru")).toBe("За ход переключают ровно 3.");
    const played = seenOf(lamps, [turn(0, 3)]);
    expect(part(played, "log.1")?.look).toMatch(/^switched 1, 2, 3/);
    expect(part(played, "log.1", { lang: "ru" })?.look).toMatch(/^переключили 1, 2, 3/);
  });

  test("of a crossing is who went, or that all stood so before; of things that is no news", () => {
    const saidAfter = (scene: SidesScene, ...played: Move[]) => {
      const seen = seenOf(scene, played);
      const l = layout(scene, PHONE);
      return movedSaid(seen, l.logs.at(-1) as never, partsOf(seen, l, PLAIN), "en");
    };
    expect(saidAfter(key, cross({ rabbit: 2 }))).toEqual({
      words: "line 1, rabbit 1, rabbit 2 → far bank",
      seen: false,
    });
    expect(saidAfter(key, cross({ bear: 1 }), cross({ bear: 1 }))).toEqual({
      words: "The log has this line already: #0.",
      seen: true,
    });
    expect(saidAfter(cups, turn(0, 2), turn(2, 0))).toEqual({
      words: "line 2, turned over 1, 2: 0",
      seen: false,
    });
    expect(saidAfter(cupFork, { lay: "four" }).words).toBe("To the end, 4");
  });

  test("of the riders is a number where some look alike, and what tells them apart", () => {
    expect(riderNames(key, "ru")).toEqual(["медведь", "кролик 1", "кролик 2"]);
    expect(riderNames(river("moves-boat-riddle"), "en")).toEqual(["girl 1", "boy", "girl 2"]);
    expect(part(seenOf(key), "rider-bear-1")?.label).toBe("bear, 2 seats");
    expect(part(seenOf(key), "rider-bear-1", { lang: "ru" })?.label).toBe("медведь, 2 места");
    expect(part(seenOf(rower), "rider-girl-1")?.label).toBe("girl, rows");
    expect(part(seenOf(rower), "rider-cat-1")?.label).toBe("cat");
    expect(part(seenOf(loads), "rider-sheep-2", { lang: "ru" })?.label).toBe("овца 2, 30 кг");
  });
});

describe("the river", () => {
  test("says who stands on each bank, who is aboard and what the boat carries", () => {
    const seen = seenOf(key, [cross({ rabbit: 2 }), cross({ rabbit: 1 })]);
    expect(part(seen, "near")?.look).toBe("bear, rabbit 1");
    expect(part(seen, "far")?.look).toBe("rabbit 2");
    const chosen = ["rider-rabbit-1"];
    expect(part(seen, "near", { chosen })?.look).toBe("bear");
    expect(part(seen, "boat", { chosen })?.look).toBe("near bank, rabbit 1");
    expect(part(seen, "rider-rabbit-1", { chosen })?.look).toBe("in the boat, chosen");
    expect(part(seenOf(loads), "boat")?.label).toBe("boat, up to 60 kg");
    expect(textsOf(items(seenOf(loads), { lang: "ru" }), "load")).toEqual(["до 60 кг"]);
    expect(textsOf(items(seenOf(loads)), "tag")).toEqual(["60 kg", "60 kg", "30 kg", "30 kg"]);
  });

  test("marks those who row only where some do not, and the place one aboard left", () => {
    expect(count(items(seenOf(rower)), "oar")).toBe(1);
    expect(count(items(seenOf(key)), "oar")).toBe(0);
    expect(count(items(seenOf(key), { chosen: ["rider-bear-1"] }), "left")).toBe(1);
  });

  test("shows each two kept apart under the banks, and a raft in place of the hull", () => {
    const signs = (seen: Seen) => count(items(seen), "apart");
    expect([signs(seenOf(farm)), signs(seenOf(apart)), signs(seenOf(key))]).toEqual([2, 3, 0]);
    expect(part(seenOf(farm), "apart-2")?.label).toBe(
      "Not to be left alone together: hen and corn.",
    );
    expect(count(items(seenOf(apart)), "log-end")).toBeGreaterThan(1);
    expect(count(items(seenOf(farm)), "log-end")).toBe(0);
    for (const width of [228, 268, 298, 390, 640]) {
      const l = layout(apart, width);
      const boxes = partsOf(seenOf(apart), l, PLAIN).flatMap(({ id, box }) =>
        id.startsWith("apart-") ? [box] : [],
      );
      expect(boxes).toHaveLength(3);
      const [log] = l.logs;
      for (const box of boxes) {
        expect(within(box, { x: 0, y: 0, width, height: log?.box.y ?? 0 })).toBe(true);
      }
    }
  });

  test("goes from bank to bank in a motion, with those aboard and no other", () => {
    const seen = seenOf(key, [cross({ rabbit: 1 })]);
    const picks = [[2]];
    const at = (n: number, own = true) => {
      const moment = { at: [n], way: null, back: 0 };
      return pictures(seen, { moment, ...(own ? { picks } : {}) });
    };
    const [bear, stays, goes] = at(0.5) as [Box, Box, Box];
    const still = pictures(seen, { picks }) as [Box, Box, Box];
    expect([bear, stays]).toEqual([still[0], still[1]]);
    expect(goes.x).toBeLessThan(still[2].x);
    expect(goes.x).toBeGreaterThan(at(0.1)[2]?.x as number);
    expect(at(1)[2]).toEqual(still[2]);
    // One the learner did not choose goes aboard first: the first of the two.
    const [, first] = at(0.1, false) as [Box, Box];
    expect(first.x).toBeGreaterThan(pictures(seenOf(key))[1]?.x as number);
    expect(first.x).toBeLessThan(at(0.2, false)[1]?.x as number);
    // The lines under the riders wait for them to stand still.
    const weighed = seenOf(loads, [cross({ sheep: 2 })]);
    const moment = { at: [0.5], way: null, back: 0 };
    expect(textsOf(items(weighed, { moment }), "tag")).toEqual([]);
  });

  test("keeps every seat of a full boat within the hull's length", () => {
    const six = river("moves-boat-six");
    const chosen = [1, 2, 3].map((n) => `rider-friend-${n}`);
    for (const width of [298, 390, 640]) {
      const l = layout(six, width);
      const boxes = targetsOf(seenOf(six), l, { chosen }).slice(0, 3);
      const banks = l.sides?.mode === "boat" ? l.sides.river : undefined;
      for (const { box } of boxes) expect(within(box, banks as Box)).toBe(true);
    }
  });
});

describe("the lesson of crossings", () => {
  const raft = river("pouring-4-penguin-raft");

  test("stands seven riders on a bank and in a line of the log, none on another, none under 13 px", () => {
    const across = [3, 1, 3, 1, 3].map((penguin) => cross({ penguin }));
    for (const width of [298, 390, 640]) {
      const l = layout(raft, width);
      const banks = l.sides?.mode === "boat" ? l.sides.places : undefined;
      for (const place of banks?.near ?? []) expect(place.height).toBeGreaterThan(40);
      const [log] = l.logs;
      const last = shownItems(seenOf(raft, across), l, PLAIN).flatMap((item) =>
        "figures" in item && item.box.y > (log?.rows.at(-1)?.y ?? 0) ? [item.box] : [],
      );
      // All seven over there, after the three of the last crossing.
      expect(last).toHaveLength(10);
      const far = last.slice(-7).sort((a, b) => a.x - b.x);
      const column = log?.columns.at(-1) ?? { x: 0, width: 0 };
      expect(far[0]?.x).toBeGreaterThanOrEqual(column.x - column.width / 2);
      for (const [i, box] of far.entries()) {
        expect(box.width).toBeGreaterThan(13);
        expect(box.x + box.width).toBeLessThanOrEqual((far[i + 1]?.x ?? width) + 0.01);
      }
    }
  });

  test("lays its panels within the room a phone and an iPad have for them", () => {
    const tall = (name: string, width: number) => layout(river(name), width).height;
    // A step tapped, the fork and the box's last question, on a phone and on an iPad.
    expect(tall("pouring-4-key", 298)).toBeLessThanOrEqual(400);
    expect(tall("moves-boat-fork", 298)).toBeLessThanOrEqual(340);
    expect(tall("moves-boat-riddle", 298)).toBeLessThanOrEqual(341);
    expect(tall("pouring-4-key", 640)).toBeLessThanOrEqual(510);
    expect(tall("moves-boat-fork", 640)).toBeLessThanOrEqual(470);
    expect(tall("moves-boat-riddle", 640)).toBeLessThanOrEqual(430);
    for (const task of ["penguin-raft", "camel-sheep", "cows-pigs", "panda-monkey"]) {
      expect(tall(`pouring-4-${task}`, 298), task).toBeLessThanOrEqual(470);
      expect(tall(`pouring-4-${task}`, 640), task).toBeLessThanOrEqual(610);
    }
    // The raft takes the room of the boat to a pixel, and the pairs a line of it.
    expect(tall("moves-raft-penguins", 298)).toBe(tall("pouring-4-penguin-raft", 298));
    expect(tall("moves-raft-cows-pigs", 640)).toBe(tall("pouring-4-cows-pigs", 640));
    expect(tall("moves-apart-key", 298)).toBeLessThanOrEqual(435);
    expect(tall("moves-apart-raft", 298)).toBeLessThanOrEqual(350);
    expect(tall("moves-apart-key", 640)).toBeLessThanOrEqual(575);
  });
});

describe("the things", () => {
  test("say which way each lies, and turn over by their edge in a motion", () => {
    const seen = seenOf(cups, [turn(0, 2)]);
    expect(part(seen, "thing-1")).toMatchObject({ label: "cup 1", look: "standing" });
    expect(part(seen, "thing-1", { lang: "ru" })?.look).toBe("дном вниз");
    expect(part(seen, "thing-3", { lang: "ru" })?.look).toBe("дном вверх");
    const within = (at: number) =>
      items(seen, { moment: { at: [at], way: null, back: 0 } })
        .slice(0, 5)
        .map((item) => ("figures" in item ? item.within : ""));
    expect(within(0.25)).toEqual([
      ...["matrix(1 0 0 0.5 0 25)", "matrix(1 0 0 0.5 0 25)"],
      ...[undefined, undefined, undefined],
    ]);
    expect(within(0.5)[0]).toBe("matrix(1 0 0 0.04 0 48)");
    // A lamp lights half way, and never narrows.
    const lamps = row("moves-turned-after");
    const lit = seenOf(lamps, [turn(0, 3)]);
    const lamp = (at: number) => items(lit, { moment: { at: [at], way: null, back: 0 } })[0];
    expect(lamp(0.4)).toEqual(items(seenOf(lamps))[0]);
    expect(lamp(0.6)).toEqual(items(lit)[0]);
  });
});

describe("the logs", () => {
  const numbers = (seen: Seen & { scene: SidesScene }, over: Partial<Over> = {}) =>
    layout(seen.scene, PHONE).logs.map((log) =>
      sideRows(seen.scene, seen, log, over).map(({ n }) => n),
    );

  test("count no crossing where the boat comes back by itself", () => {
    const seen = seenOf(fork, [{ lay: "alone" }]);
    expect(numbers(seen)).toEqual([[0, 1, null, 2], [0]]);
    expect(numbers(seen, { moment: { at: [1], way: "alone", back: 2 } })).toEqual([[0, 1], [0]]);
    expect(textsOf(items(seen), "alone")).toEqual(["nobody"]);
    expect(part(seen, "way-alone")).toMatchObject({ label: "Three go, then two", look: "2" });
    expect(part(seen, "way-alone.2")?.look).toBe("nobody → near bank");
    expect(part(seen, "way-back.1")?.look).toBe("");
  });

  test("say who stood where, or how many stand up, a number hidden asked", () => {
    const seen = seenOf(key, [cross({ rabbit: 2 })]);
    expect(part(seen, "log.1.near")).toMatchObject({ label: "line 1, near bank", look: "bear" });
    expect(part(seen, "log.1.far")?.look).toBe("rabbit 1, rabbit 2");
    expect(part(seen, "log.0.boat")?.look).toBe("");
    const hidden = new Set(["log.1.up"]);
    const two = seenOf(cups, [turn(0, 2)]);
    expect(part(two, "log.1.up")).toMatchObject({ label: "line 1, standing, #", look: "2" });
    expect(part(two, "log.1.row")?.look).toBe("1, 2");
    expect(part(two, "log.1", { hidden })?.look).toBe("turned over 1, 2: ?");
    expect(part(two, "log.1.up", { hidden })).toBeUndefined();
    expect(textsOf(items(two, { hidden }), "asked")).toEqual(["?"]);
    expect(count(items(two), "turned")).toBe(2);
    expect(part(two, "log")?.look).toBe("1");
  });

  test("tint the line all stood so at before, on a river alone", () => {
    const back = seenOf(key, [cross({ bear: 1 }), cross({ bear: 1 })]);
    expect(stoodBefore(key, back)).toBe(0);
    expect(count(items(back), "row-same")).toBe(2);
    // The same riders with the boat at the other bank stand otherwise.
    expect(stoodBefore(key, seenOf(key, [cross({ rabbit: 2 })]))).toBeUndefined();
    expect(stoodBefore(cups, seenOf(cups, [turn(0, 2), turn(2, 0)]))).toBeUndefined();
  });

  test("say of a line pushed out of sight that it was there, of one in sight that it is", () => {
    const long = river("pouring-4-key");
    const [bear, one, two] = [cross({ bear: 1 }), cross({ rabbit: 1 }), cross({ rabbit: 2 })];
    const said = (scene: SidesScene, lang: "en" | "ru", ...played: Move[]) => {
      const seen = seenOf(scene, played);
      const l = layout(scene, PHONE);
      return movedSaid(seen, l.logs[0] as never, partsOf(seen, l, PLAIN), lang).words;
    };
    // The bear's way and back: four lines beside line 0, then the fifth pushes line 0 out.
    const back = [two, one, bear, bear, one, one];
    expect(said(long, "en", ...back.slice(0, 4))).toBe("The log has this line already: #2.");
    // Line 2 came back as line 4, which is in sight still, so that is the one named and tinted.
    expect(numbers(seenOf(long, back))).toEqual([[2, 3, 4, 5, 6]]);
    expect(said(long, "en", ...back)).toBe("The log has this line already: #4.");
    expect(count(items(seenOf(long, back)), "row-same")).toBe(2);
    // The boat goes round by five other lines, so that the start is out of sight as it comes back.
    const round = [two, one, bear, bear, one, two];
    expect(said(long, "en", ...round)).toBe("The log had this line before: #0.");
    expect(said(long, "ru", ...round)).toBe("Такая строка уже была: № 0.");
  });

  test("list the crossings told, the first that breaks a rule ringed as the answer", () => {
    const seen = seenOf(breaks);
    expect(numbers(seen)).toEqual([[0, 1, 2, 3, 4]]);
    const showing = answerShown(seen, noSolver) as Showing;
    expect(answered(seen, layout(breaks, PHONE), showing)).toEqual(["log.3"]);
    expect(nextShown(seen, noSolver)).toBe("no-answer");
  });
});

describe("the showings", () => {
  const best = (scene: SidesScene, ...played: Move[]) =>
    (() => ({
      ok: true,
      answers: { distance: played.length, best: seenOf(scene, played).trail?.moves ?? [] },
    })) as never;

  test("ring the next move's riders, those chosen first, and its button", () => {
    const seen = seenOf(key);
    const showing = nextShown(seen, best(key, cross({ rabbit: 2 }))) as Showing;
    const marks = (scene: Seen, over: Partial<Over>) =>
      showingMarks(scene, layout(scene.scene, PHONE), { ...PLAIN, ...over }).map(({ id }) => id);
    expect(marks(seen, { showing })).toEqual(["rider-rabbit-1", "rider-rabbit-2", "cross"]);
    expect(part(seen, "rider-rabbit-1", { showing })?.look).toBe("near bank, next");
    const one = { ...NOTHING, next: cross({ rabbit: 1 }) };
    const chosen = ["rider-rabbit-2"];
    expect(marks(seen, { showing: one, chosen })).toEqual(["rider-rabbit-2", "cross"]);
    // Where the learner's own went over, the one who is there is ringed.
    const over = { picks: [[2]], showing: one };
    expect(marks(seenOf(key, [cross({ rabbit: 1 })]), over)).toEqual(["rider-rabbit-2", "cross"]);
    expect(sidesMoved(cups, seenOf(cups), turn(0, 2), {})).toEqual(["thing-1", "thing-2", "turn"]);
  });

  test("lay the crossings still to make under those made", () => {
    const seen = seenOf(key, [cross({ rabbit: 2 })]);
    const path = [cross({ rabbit: 1 }), cross({ bear: 1 }), cross({ rabbit: 1 })];
    const all = seenOf(key, [cross({ rabbit: 2 }), ...path]);
    const answer: Answer = { path: all.trail?.moves.slice(1) ?? [] };
    const showing = { ...NOTHING, answer };
    const l = layout(key, PHONE);
    const rows = sideRows(key, seen, l.logs[0] as never, { showing });
    expect(rows.map(({ n, answer: laid }) => [n, laid])).toEqual([
      ...[
        [0, false],
        [1, false],
        [2, true],
        [3, true],
        [4, true],
      ],
    ]);
    expect(answered(seen, l, showing)).toEqual(["log.4"]);
    expect(count(items(seen, { showing }), "row-answer")).toBe(3);
  });

  test("bring the number that can come from where the things stood at first alone", () => {
    const showing = answerShown(seenOf(comes), noSolver) as Showing;
    expect(showing.answer?.path.map(({ state }) => state)).toEqual([
      { up: 2 },
      { up: 4 },
      { up: 6 },
    ]);
    expect(answered(seenOf(comes), layout(comes, PHONE), showing)).toEqual(["log.3.up"]);
    expect(textsOf(items(seenOf(comes), { showing }), "answer")).toEqual(["2", "4", "6"]);
    expect(answerShown(seenOf(comes, [turn(0, 2)]), noSolver)).toBe("other-way");
    expect(answerShown(seenOf(comes, [], { up: 2 }), noSolver)).toBe("other-way");
    expect(answerShown(seenOf(row("moves-turned-never")), noSolver)).toBe("no-answer");
  });

  test("lead a lesson's next move by as many moves as the goal counts", () => {
    const after = row("moves-turned-after");
    const solver = { shows: ["best_path"], best: [{ move: turn(0, 3), state: { up: 3 } }] };
    const led = (scene: SidesScene) =>
      toldLesson({ ...seenOf(scene), lesson: { solver } as never })?.solver?.best.length;
    expect([led(after), led(comes), led(cups)]).toEqual([3, 1, 1]);
    const left = { ...seenOf(after, [turn(0, 3)]), lesson: { solver } as never };
    expect(toldLesson(left)?.solver?.best).toEqual([]);
  });
});

describe("a motion", () => {
  test("of a move takes its own time, and one that takes it back none", () => {
    const [none, one] = [seenOf(key), seenOf(key, [cross({ bear: 1 })])];
    expect(motion(key, none, one)).toEqual({ path: [[0], [1]], way: null, ms: CROSS_MS });
    expect(motion(key, one, none)).toBeUndefined();
    const two = [turn(0, 2), turn(0, 2)];
    const turns = motion(cups, seenOf(cups, two.slice(1)), seenOf(cups, two)) as Motion;
    expect(turns).toEqual({ path: [[1], [2]], way: null, ms: TURN_MS });
    expect(momentAt(turns, 0.5, false)).toEqual({ at: [1.5], way: null, back: 0 });
  });

  test("of a way goes through every crossing of it", () => {
    const plays = motion(fork, seenOf(fork), seenOf(fork, [{ lay: "back" }]));
    expect(plays).toEqual({ path: [[0], [1], [2], [3]], way: "back", ms: 3 * CROSS_MS });
    expect(motion(fork, seenOf(fork, [{ lay: "back" }]), seenOf(fork))).toBeUndefined();
  });
});

test("an ID that names a member of every object is a sort like any other", () => {
  const scene = sceneOf({
    boat: {
      seats: 2,
      carries: 60,
      riders: [
        { id: "constructor", picture: "bear", weighs: 60 },
        { id: "goat", picture: "goat", weighs: 30 },
      ],
    },
    moves: ["cross"],
    goal: { stands: { far: { goat: 1 }, boat: "far" } },
  }) as typeof key;
  const seen = seenOf(scene);
  const does = sidesAct(scene, seen, "cross", { chosen: ["rider-goat-1"] }, "en");
  expect(does).toEqual({ move: cross({ goat: 1 }), took: [1] });
  expect(moves.meets(scene, seenOf(scene, [cross({ goat: 1 })]).state)).toBe(true);
  expect(sidesRefusal(scene, "too-heavy", { goat: 1 }, "en")).toMatch(/^That is 30 kg/);
});
