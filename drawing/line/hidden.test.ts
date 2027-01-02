// The parts the stage of line lays against the kind's, which modules' gate reads, on every scene
// vector, and a lesson's step that hides the end of a row and its letters, or things of the row of options
// or ways of the panel under gears: every part shown stays where it lies with nothing hidden; the
// stage keeps its size, but where the box or the panel, or the box's last line, goes whole; and
// what is hidden takes no tap and no stop of the keys.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { aloneOf } from "../../kinds/line/aloneParts.ts";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { gapId, parts } from "../../kinds/line/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { release } from "./gesture.ts";
import { adjoining, beside, firstPlaces, LABEL, layout } from "./layout.ts";
import {
  itemId,
  lettersBox,
  pastPlaces,
  picture,
  raised,
  stageParts,
  stillPosts,
} from "./picture.ts";
import { stageMarks } from "./showing.ts";
import { text } from "./text.ts";

const PHONE_SHEET = 298;
const folder = new URL("../../kinds/line/vectors/", import.meta.url);
const scenes = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .flatMap((name) => {
    const read = line.read(
      (JSON.parse(readFileSync(new URL(name, folder), "utf8")) as { scene: unknown }).scene,
    );
    // A picture that takes the whole panel lays its own parts, alone.test.ts.
    return read.ok && aloneOf(read.scene) === undefined ? [[name, read.scene] as const] : [];
  });
const named = (name: string): Scene => scenes.find(([n]) => n === `${name}.json`)?.[1] as Scene;

/** The parts the stage lays for a step that hides some, at a width, at the scene's start. */
function laid(scene: Scene, width: number, hidden: readonly string[] = []) {
  const shown = picture(scene, line.start(scene), hidden);
  const l = firstPlaces(
    layout(scene.line, width, raised(shown), shown.posted, stillPosts(shown), hidden),
    shown.line.places,
  );
  return { shown, l, parts: stageParts(shown, l, "en"), lettersHidden: shown.lettersHidden };
}

describe("the parts the stage lays", () => {
  test("are the kind's on every scene vector, but the gaps between posts, which come with the state", {
    timeout: 60_000,
  }, () => {
    expect(scenes.length).toBeGreaterThan(100);
    for (const [name, scene] of scenes) {
      const shown = picture(scene, line.start(scene));
      const posts = new Set(shown.gaps.map(gapId));
      const own = new Set(parts(scene).map((part) => part.id));
      const drawn = stageParts(shown, layout(scene.line, PAGE_WIDTH, raised(shown)), "en")
        .map((part) => part.id)
        .filter((id) => own.has(id) || !posts.has(id));
      expect(drawn, name).toEqual([...own]);
    }
  });

  test("hug a row's things, a ring round one clear of the number under it", {
    timeout: 60_000,
  }, () => {
    let rows = 0;
    for (const [name, scene] of scenes) {
      const { l, parts: all } = laid(scene, PAGE_WIDTH);
      if (l.shape !== "row" || l.under <= 0 || l.thing <= 0) continue;
      rows += 1;
      l.spots.forEach((spot, i) => {
        if (!l.labelled[i]) return;
        const box = all.find((part) => part.id === String(spot.number))?.box;
        const number = beside(spot, -l.numberOff).y - LABEL / 2;
        // A ring lies 2 out of the part it rings.
        expect((box?.y ?? 0) + (box?.height ?? 0) + 2, `${name} ${spot.number}`).toBeLessThan(
          number,
        );
        expect(box?.width).toBeCloseTo(l.thing);
      });
    }
    expect(rows).toBeGreaterThan(5);
  });

  test("name the row of a notebook's letters in both languages, a box under the places shown", () => {
    const { l, parts: all } = laid(named("patterns-key-notebook"), PHONE_SHEET);
    const letters = all.find((part) => part.id === "letters");
    expect(letters?.label).toBe("The notebook's letters");
    expect(text("ru").letters).toBe("Буквы тетради");
    const first = l.spots[0]?.at.x ?? 0;
    const last = l.spots.at(-1)?.at.x ?? 0;
    expect(letters?.box.x).toBeCloseTo(first - l.pitch / 2);
    expect(letters?.box.width).toBeCloseTo(last - first + l.pitch);
    expect(letters?.box.height).toBe((l.letters?.size ?? 0) + 4);
  });
});

describe("a step that hides the end of a row and its letters", () => {
  const key = named("patterns-key-notebook");
  const hidden = ["10", "11", "12", "letters"];

  test.each([PHONE_SHEET, PAGE_WIDTH])(
    "lays every part it shows where it lies with nothing hidden, on a stage of %i",
    (width) => {
      const whole = laid(key, width);
      const step = laid(key, width, hidden);
      const kept = new Set(parts(key, hidden).map((part) => part.id));
      expect(step.parts.map((part) => part.id)).toEqual([...kept]);
      expect(step.parts).toEqual(whole.parts.filter((part) => kept.has(part.id)));
      expect(step.l.spots).toEqual(whole.l.spots.slice(0, 9));
      expect(step.l.labelled).toEqual(whole.l.labelled.slice(0, 9));
      expect([step.l.width, step.l.height]).toEqual([whole.l.width, whole.l.height]);
      expect(step.l.box).toEqual(whole.l.box);
      expect(step.lettersHidden).toBe(true);
      expect(whole.lettersHidden).toBe(false);
    },
  );

  test("outlines the row of letters a highlight names, and lays nothing on it while it is hidden", () => {
    const shown = picture(key, line.start(key));
    const l = layout(key.line, PHONE_SHEET);
    const marks = stageMarks(shown, l, [{ id: "letters", kind: "highlight" }]);
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject({ kind: "highlight", outline: expect.stringMatching(/^M /) });
    expect(lettersBox(shown, l)).toBeDefined();
    const hiding = picture(key, line.start(key), hidden);
    const short = firstPlaces(l, hiding.line.places);
    expect(lettersBox(hiding, short)).toBeUndefined();
    expect(stageMarks(hiding, short, [{ id: "letters", kind: "highlight" }])).toEqual([]);
  });

  test("shows the row up to its first place hidden, the state's fills past it left out", () => {
    const shown = picture(key, { posts: [], filled: { "9": "blue", "11": "red" } }, hidden);
    expect(shown.held).toEqual(["red", "red", "blue", "red", "red", "blue", "red", "red", "blue"]);
    expect(picture(key, line.start(key), hidden).held?.at(-1)).toBe("?");
  });

  test("keeps the whole layout where it hides nothing", () => {
    const l = layout(key.line, PHONE_SHEET);
    expect(firstPlaces(l, 12)).toBe(l);
    expect(firstPlaces(l, 13)).toBe(l);
  });
});

describe("a step that hides things of the row of options or ways of the panel", () => {
  const middle = (b: { x: number; y: number; width: number; height: number }) => ({
    x: b.x + b.width / 2,
    y: b.y + b.height / 2,
  });

  /** The step's parts, each where the whole stage lays it, and its own stage. */
  function step(scene: Scene, width: number, hidden: readonly string[]) {
    const whole = laid(scene, width);
    const now = laid(scene, width, hidden);
    const kept = new Set(parts(scene, hidden).map((part) => part.id));
    expect(now.parts.map((part) => part.id)).toEqual([...kept]);
    // Every part shown where it lies with nothing hidden, but the box cut to its lines shown.
    for (const part of now.parts.filter((p) => p.id !== "box")) {
      expect(part, part.id).toEqual(whole.parts.find((p) => p.id === part.id));
    }
    return { whole, now };
  }

  test.each([PHONE_SHEET, PAGE_WIDTH])(
    "leave a thing's cell empty and take no room for the box hidden whole, on a stage of %i",
    (width) => {
      for (const name of [
        "patterns-key-notebook",
        "ordering-ship-queue-undecided",
        "line-lesson-posts-key",
      ]) {
        const scene = named(name);
        const first = `box-${scene.line.box[0]}`;
        const one = step(scene, width, [first]);
        expect(one.now.l.height, name).toBe(one.whole.l.height);
        expect(one.now.l.box?.box, name).toEqual(one.whole.l.box?.box);
        expect(one.now.l.box?.cells).toEqual(one.whole.l.box?.cells.slice(1));
        for (const hidden of [["box"], scene.line.box.map((thing) => `box-${thing}`)]) {
          const none = step(scene, width, hidden);
          expect(none.now.l.box, name).toBeUndefined();
          expect(none.now.l.height, name).toBeLessThanOrEqual(none.whole.l.box?.rule.y ?? 0);
          expect(none.now.shown.box).toEqual([]);
        }
      }
    },
  );

  test("take no room for the box's last line hidden whole, and keep it for its first", () => {
    const garland = named("patterns-party-garland");
    const whole = laid(garland, 150);
    const lines = new Set(whole.l.box?.cells.map((cell) => cell.y));
    expect(lines.size).toBe(2);
    const last = step(garland, 150, ["box-gift", "box-kite"]).now.l;
    expect(last.height).toBeLessThan(whole.l.height);
    expect(last.box?.box.y).toBe(whole.l.box?.box.y);
    expect(last.box?.cells).toHaveLength(3);
    const top = step(garland, 150, ["box-balloon", "box-bell", "box-drum"]).now.l;
    expect(top.height).toBe(whole.l.height);
    expect(top.box?.cells).toEqual(whole.l.box?.cells.slice(3));
  });

  test("part no cell shown from a cell hidden beside it by a hairline", () => {
    const key = named("patterns-key-notebook");
    const whole = laid(key, PHONE_SHEET).l.box?.cells ?? [];
    expect(adjoining(whole[0], whole[1] as (typeof whole)[number])).toBe(true);
    const cells = laid(key, PHONE_SHEET, ["box-blue"]).l.box?.cells ?? [];
    expect(cells).toHaveLength(2);
    expect(adjoining(cells[0], cells[1] as (typeof cells)[number])).toBe(false);
    expect(adjoining(undefined, cells[0] as (typeof cells)[number])).toBe(false);
  });

  test("give a thing hidden no tap and no stop of the keys", () => {
    const garland = named("patterns-party-garland");
    const whole = laid(garland, PHONE_SHEET);
    const { shown, l } = laid(garland, PHONE_SHEET, ["box-bell"]);
    const bell = whole.parts.find((p) => p.id === "box-bell")?.box;
    if (bell === undefined) throw new Error("no bell");
    expect(release(shown, l, middle(bell), middle(bell), 1)).toEqual({});
    const drum = whole.parts.find((p) => p.id === "box-drum")?.box;
    if (drum === undefined) throw new Error("no drum");
    expect(release(shown, l, middle(drum), middle(drum), 1)).toMatchObject({
      move: { choose: "drum" },
    });
    expect(pastPlaces(shown)).toBe(4);
    const places = shown.line.places;
    const stops = Array.from({ length: pastPlaces(shown) }, (_, i) => itemId(shown, places + i));
    expect(stops).toEqual(["box-balloon", "box-drum", "box-gift", "box-kite"]);
    const none = laid(garland, PHONE_SHEET, ["box"]);
    expect(release(none.shown, none.l, middle(bell), middle(bell), 1)).toEqual({});
    expect(pastPlaces(none.shown)).toBe(0);
  });

  test.each([PHONE_SHEET, PAGE_WIDTH])(
    "leave a way's cell empty under gears, and take no room for the panel hidden, on a stage of %i",
    (width) => {
      const gears = named("alternation-six-gears-row");
      const one = step(gears, width, ["way-anticlockwise"]);
      expect(one.now.l.height).toBe(one.whole.l.height);
      expect(one.now.l.ways?.ways).toEqual(["clockwise", "still"]);
      expect(one.now.l.ways?.box).toEqual(one.whole.l.ways?.box);
      const cells = one.now.l.ways?.cells ?? [];
      expect(adjoining(cells[0], cells[1] as (typeof cells)[number])).toBe(false);
      for (const hidden of [["ways"], ["way-clockwise", "way-anticlockwise", "way-still"]]) {
        const none = step(gears, width, hidden);
        expect(none.now.l.ways).toBeUndefined();
        expect(none.now.l.height).toBeLessThanOrEqual(none.whole.l.ways?.rule.y ?? 0);
        expect(none.now.shown.panel).toEqual([]);
      }
    },
  );

  test("give a way hidden no tap and no stop of the keys", () => {
    const gears = named("alternation-six-gears-row");
    const whole = laid(gears, PHONE_SHEET);
    const { shown, l } = laid(gears, PHONE_SHEET, ["way-anticlockwise"]);
    const anti = whole.parts.find((p) => p.id === "way-anticlockwise")?.box;
    const still = whole.parts.find((p) => p.id === "way-still")?.box;
    if (anti === undefined || still === undefined) throw new Error("no way");
    expect(release(shown, l, middle(anti), middle(anti), 1, 2)).toEqual({});
    expect(release(shown, l, middle(still), middle(still), 1, 2)).toMatchObject({
      move: { turn: { at: 2, way: "still" } },
    });
    const places = shown.line.places;
    expect(Array.from({ length: pastPlaces(shown) }, (_, i) => itemId(shown, places + i))).toEqual([
      "way-clockwise",
      "way-still",
    ]);
  });
});
