// A train on the panel, with no DOM: where its seconds bring it on the one scale of the way, the
// lengths on their arrows and those asked, the log of the front's metres and of what is not off yet,
// the places a step may hide, the tutor's words on the whole way and the answer; and what the button
// means and says.
import { describe, expect, test } from "vitest";
import type { Move } from "../../kinds/moves/kind.ts";
import type { TrainScene } from "../../kinds/moves/trainScene.ts";
import type { Box } from "../frame.ts";
import { act, barWords, movedParts, refused, states, undoes } from "./gesture.ts";
import type { Item, Over } from "./items.ts";
import { layout } from "./layout.ts";
import { MINUTE_MS, MOST_MS, type Motion, momentAt, motion } from "./motion.ts";
import type { Seen } from "./rows.ts";
import { answerShown, joined, NOTHING, nextShown, type Showing, wayShown } from "./showings.ts";
import { answered, partsOf, showingMarks, shownItems, targetsOf } from "./shown.ts";
import type { LaidTrain } from "./trainLayout.ts";
import { alongAt, trainBox } from "./trainLayout.ts";
import { bridgeFigures, carriages, trainFigures } from "./trainPictures.ts";
import {
  named,
  noSolver,
  PLAIN,
  rail,
  sceneOf,
  seenOf,
  textsOf,
  vectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const second = (n: number): Move => ({ second: n });
const key = rail("moves-train-key");
const riddle = rail("moves-train-riddle");
const places = rail("moves-train-places");
const bridgeAsked = rail("moves-train-bridge-asked");
const lengthAsked = rail("moves-train-length-asked");
const trains = vectors.filter(({ scene }) => scene.mode === "train");

const PHONE = 298;
const items = (seen: Seen, over: Partial<Over> = {}): Item[] =>
  shownItems(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over });
const part = (seen: Seen, id: string, over: Partial<Over> = {}) =>
  partsOf(seen, layout(seen.scene, PHONE), { ...PLAIN, ...over }).find((p) => p.id === id);
const count = (all: readonly Item[], look: string): number =>
  all.filter((item) => "look" in item && item.look === look).length;
const laid = (scene: TrainScene, width: number = PHONE): LaidTrain =>
  layout(scene, width).train as LaidTrain;
const gone = (scene: TrainScene, seconds: number) =>
  seenOf(scene, seconds === 0 ? [] : [second(seconds)]);
const showing = (over: Partial<Showing>): Showing => ({ ...NOTHING, ...over });

describe("a train on its way", () => {
  test("is as long as its scale gives, and off with its last carriage where the bridge ends", () => {
    const l = laid(key);
    const box = (n: number) => part(gone(key, n), "train")?.box as Box;
    expect(box(0).x + box(0).width).toBeCloseTo(alongAt(l, 0));
    expect(box(6).x + box(6).width).toBeCloseTo(alongAt(l, 180));
    expect(box(9).x).toBeCloseTo(alongAt(l, 180));
    const bridge = part(seenOf(key), "bridge")?.box as Box;
    expect(bridge.width).toBeCloseTo(2 * box(0).width);
    expect(bridge.x).toBeCloseTo(alongAt(l, 0));
  });

  test.each(WIDTHS)("keeps every part of every train within a panel %s wide", (width) => {
    for (const { file, scene, states: reached } of trains) {
      const l = layout(scene, width);
      for (const state of reached) {
        for (const { id, box } of partsOf({ scene, state }, l, PLAIN)) {
          expect(within(box, { x: 0, y: 0, width, height: l.height }), `${file}: ${id}`).toBe(true);
        }
      }
    }
  });

  test("leaves a dot where its front stood at every second", () => {
    expect(count(items(seenOf(key)), "step")).toBe(1);
    expect(count(items(gone(key, 9)), "step")).toBe(10);
  });

  test("is drawn with its last carriage apart from the others, on two at the least", () => {
    const row = laid(key).train;
    const long = trainFigures(trainBox(laid(riddle), riddle.train, 0));
    expect(long.filter(({ look }) => look === "train-last")).toHaveLength(1);
    expect(long.filter(({ look }) => look === "train-engine")).toHaveLength(1);
    expect(carriages({ ...row, width: 10 })).toBe(2);
    expect(carriages({ ...row, width: 1000 })).toBeGreaterThan(10);
  });

  test("has a bridge of one arch at the least, or a post", () => {
    const arches = (width: number) => {
      const [bridge] = bridgeFigures({ x: 0, y: 0, width, height: 26 });
      return bridge?.el === "path" ? bridge.d.split("Z").length - 2 : 0;
    };
    expect(arches(10)).toBe(1);
    expect(arches(200)).toBeGreaterThan(2);
    expect(count(items(seenOf(key)), "bridge")).toBe(1);
    expect(count(items(seenOf(key)), "post")).toBe(0);
    expect(count(items(seenOf(riddle)), "bridge")).toBe(0);
    expect(count(items(seenOf(riddle)), "post")).toBe(1);
    expect(part(seenOf(riddle), "post", { lang: "ru" })).toMatchObject({ label: "столб" });
    expect(part(seenOf(riddle), "bridge")).toBeUndefined();
  });

  test("goes between two seconds at one pace, never longer than the most", () => {
    const plays = motion(key, gone(key, 1), gone(key, 3)) as Motion;
    expect(plays.ms).toBe(2 * MINUTE_MS);
    expect(momentAt(plays, 0.5, true)).toEqual({ at: [2], way: null, back: 0 });
    expect((motion(key, seenOf(key), gone(key, 9)) as Motion).ms).toBe(MOST_MS);
    expect(motion(key, gone(key, 3), gone(key, 1))).toBeUndefined();
    const moment = { at: [1.5], way: null, back: 1 };
    const all = items(gone(key, 2), { moment });
    expect(count(all, "step")).toBe(2);
    expect(textsOf(all, "num")).toEqual(["0", "90", "30", "90"]);
  });
});

describe("what a train is told in", () => {
  test("is its pace, its length and the bridge's, in both languages", () => {
    expect(textsOf(items(seenOf(key)), "pace")).toEqual(["Train: 30 m each second →"]);
    expect(textsOf(items(seenOf(key), { lang: "ru" }), "pace")).toEqual([
      "Поезд: 30 м в секунду →",
    ]);
    expect(textsOf(items(seenOf(key)), "gap")).toEqual(["90 m", "180 m"]);
    expect(textsOf(items(seenOf(riddle), { lang: "ru" }), "gap")).toEqual(["80 м"]);
  });

  test("and a log of how far its front has gone and how much is not off yet", () => {
    const at = gone(key, 7);
    const all = items(at);
    expect(textsOf(all, "log-head")).toEqual(["s", "train went", "not off yet"]);
    expect(textsOf(all, "log-n").at(-1)).toBe("7");
    // Six lines are in sight, the seventh second on the last of them; all of the train is still to
    // get off while its front is on the bridge, the sixth second among them.
    expect(textsOf(all, "num").slice(-6)).toEqual(["150", "90", "180", "90", "210", "60"]);
    expect(textsOf(items(gone(riddle, 1), { lang: "ru" }), "log-head")).toEqual([
      ...["с", "поезд прошёл", "ещё не прошло"],
    ]);
    expect(part(at, "log.5")?.look).toBe("210 m, 60 m");
    expect(part(at, "train")?.look).toBe("train went 210 m");
    expect(part(gone(key, 9), "train", { lang: "ru" })?.look).toBe("Весь поезд уже сошёл с моста.");
  });

  test("a length a step hides is asked, and what would tell it in the log", () => {
    const hidden = new Set(["train-length", "log.1.front"]);
    const seen = gone(key, 9);
    const all = items(seen, { hidden });
    expect(textsOf(all, "asked")).toContain("? m");
    expect(textsOf(all, "gap")).toEqual(["? m", "180 m"]);
    expect(textsOf(all, "num").slice(-2)).toEqual(["270", "0"]);
    expect(textsOf(all, "num").slice(-4, -2)).toEqual(["240", "?"]);
    expect(part(seen, "train-length", { hidden })).toBeUndefined();
    expect(part(seen, "log.1", { hidden })?.look).toBe("?, ?");
  });

  test("the places on its way, one tapped by the platform, gone where a step hides them", () => {
    const l = laid(places);
    const seen = seenOf(places);
    const middle = (id: string) => {
      const box = part(seen, id)?.box as Box;
      return box.x + box.width / 2;
    };
    [180, 225, 270].forEach((metres, i) => {
      expect(middle(`place-${i + 1}`)).toBeCloseTo(alongAt(l, metres));
    });
    expect(part(seen, "place-2", { lang: "ru" })?.label).toBe("место 2");
    expect(count(items(seen), "flag")).toBe(3);
    const hidden = new Set(["place-3"]);
    expect(count(items(seen, { hidden }), "flag")).toBe(2);
    expect(part(seen, "place-3", { hidden })).toBeUndefined();
  });
});

describe("the button of a second", () => {
  test("runs one, and is what a train plays by", () => {
    expect(targetsOf(seenOf(key), layout(key, PHONE)).map(({ id }) => id)).toEqual(["second"]);
    expect(targetsOf(seenOf(places), layout(places, PHONE))).toEqual([]);
    // Under a host's bar the panel has no button of its own.
    expect(targetsOf(seenOf(key), layout(key, PHONE, true))).toEqual([]);
    expect(act(key, "second", undefined, "en")).toEqual({ move: { second: 1 } });
    expect(movedParts({ move: second(3) })).toEqual(["second"]);
    expect(states(second(3))).toBe(3);
    expect(undoes(key)).toBe(true);
    expect(undoes(places)).toBe(false);
  });

  test("says that the whole train is off, and nothing else", () => {
    expect(refused(key, "off", "en")).toBe("The whole train is off the bridge.");
    expect(refused(riddle, "off", "ru")).toBe("Весь поезд уже прошёл мимо столба.");
    expect(refused(key, "malformed", "en")).toBe("");
    expect(barWords(key, "en")).toEqual(["The whole train is off the bridge."]);
    expect(barWords(places, "en")).toEqual([]);
  });
});

describe("the tutor's showings of a train", () => {
  test("lay the whole way, the bridge and then the train, where it is just off", () => {
    const over = { showing: showing({ way: true }) };
    const all = items(seenOf(key), over);
    expect(textsOf(all, "minute-said")).toEqual(["180 + 90 = 270 m"]);
    expect(count(all, "gap-line way-line")).toBe(1);
    const ghost = all.find((item) => "look" in item && item.look === "way-end") as unknown as Box;
    expect(ghost.x).toBeCloseTo(alongAt(laid(key), 180));
    expect(count(items(seenOf(key)), "way-end")).toBe(0);
    expect(textsOf(items(seenOf(riddle), { ...over, lang: "ru" }), "minute-said")).toEqual([
      "80 м",
    ]);
  });

  test("keep a length asked a question mark in the way", () => {
    const said = (scene: TrainScene) =>
      textsOf(items(seenOf(scene), { showing: showing({ way: true }) }), "minute-said");
    expect(said(bridgeAsked)).toEqual(["? + 120 = 500 m"]);
    expect(said(lengthAsked)).toEqual(["? m"]);
    const hidden = new Set(["train-length", "bridge-length"]);
    const none = items(seenOf(key), { hidden, showing: showing({ way: true }) });
    expect(textsOf(none, "minute-said")).toEqual(["? + ? = 270 m"]);
    const both = sceneOf({
      train: { length: 90, speed: 30, bridge: 180 },
      goal: { length: "train" },
      moves: ["second"],
    });
    expect(said(both as TrainScene)).toEqual(["180 + ? = 270 m"]);
  });

  test("have the way on a train alone, and go together at one version", () => {
    expect(wayShown(key)).toEqual(showing({ way: true }));
    expect(wayShown(named("moves-motion-key"))).toBe("no-train");
    const both = joined(showing({ way: true }), showing({ next: second(1) }));
    expect(both).toEqual(showing({ way: true, next: second(1) }));
  });

  test("ring the button as the next move", () => {
    const seen = seenOf(key);
    const solver = () =>
      ({
        ok: true,
        answers: { distance: 1, best: seenOf(key, [second(1)]).trail?.moves },
      }) as never;
    const next = nextShown(seen, solver) as Showing;
    expect(next.next).toEqual(second(1));
    const l = layout(key, PHONE);
    expect(showingMarks(seen, l, { ...PLAIN, showing: next })).toEqual([
      { id: "second", kind: "answer" },
    ]);
  });

  test("write the seconds left, and ring the one it is off at", () => {
    const seen = gone(key, 7);
    const from = seenOf(key, [second(1), second(1)], seen.state);
    const solver = () =>
      ({ ok: true, answers: { distance: 2, best: from.trail?.moves ?? [] } }) as never;
    const shown = answerShown(seen, solver) as Showing;
    expect(textsOf(items(seen, { showing: shown }), "answer").slice(-4)).toEqual([
      ...["240", "30", "270", "0"],
    ]);
    expect(answered(seen, layout(key, PHONE), shown)).toEqual(["log.5"]);
  });

  test("write a length asked with no solver, from the seconds left", () => {
    const seen = gone(lengthAsked, 4);
    const asked = items(seen);
    expect(textsOf(asked, "gap")).toEqual(["? m"]);
    expect(textsOf(asked, "num").filter((text) => text === "?")).toHaveLength(5);
    expect(part(seen, "train-length")?.look).toBe("");
    const shown = answerShown(seen, noSolver) as Showing;
    expect(shown.answer?.path.map(({ state }) => state)).toEqual([{ second: 5 }, { second: 6 }]);
    const all = items(seen, { showing: shown });
    expect(textsOf(all, "gap")).toEqual(["150 m"]);
    expect(textsOf(all, "num")).not.toContain("?");
    expect(answered(seen, layout(lengthAsked, PHONE), shown)).toEqual(["train-length"]);
    expect(part(seen, "train-length", { showing: shown })?.look).toBe("150 m, answer");
    const bridge = answerShown(seenOf(bridgeAsked), noSolver) as Showing;
    expect(answered(seenOf(bridgeAsked), layout(bridgeAsked, PHONE), bridge)).toEqual([
      "bridge-length",
    ]);
  });
});
