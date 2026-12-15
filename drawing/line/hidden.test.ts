// The parts the stage of line lays against the kind's, which modules' gate reads, on every scene
// vector, and a lesson's step that hides the end of a row and its letters: every part shown stays
// where it lies with nothing hidden, and the stage keeps its size.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import { gapId, parts } from "../../kinds/line/parts.ts";
import { PAGE_WIDTH } from "../../template/host.ts";
import { beside, firstPlaces, LABEL, layout } from "./layout.ts";
import { lettersBox, picture, raised, stageParts } from "./picture.ts";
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
    return read.ok ? [[name, read.scene] as const] : [];
  });
const named = (name: string): Scene => scenes.find(([n]) => n === `${name}.json`)?.[1] as Scene;

/** The parts the stage lays for a step that hides some, at a width, at the scene's start. */
function laid(scene: Scene, width: number, hidden: readonly string[] = []) {
  const shown = picture(scene, line.start(scene), hidden);
  const l = firstPlaces(layout(scene.line, width, raised(shown)), shown.line.places);
  return { l, parts: stageParts(shown, l, "en"), lettersHidden: shown.lettersHidden };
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
