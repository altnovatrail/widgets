// The panels of bars for the lessons of grade 6 in Node — pieces that double, a point moved, the least
// there can be, a store that is refilled —, at every state the scene vectors reach and at the widths a
// panel is tried at, by what the four keep alike: the parts each reports are the kind's, in its order
// and within the panel; no number stands below zero or runs past its room; a move moves no target and
// no line of the number asked; every target is a finger's size and no two overlap; a tap on a target
// is told by the part it lands on; and a step hides what it names and moves nothing it shows.
import { describe, expect, test } from "vitest";
import { type Part, parts } from "../../kinds/bars/parts.ts";
import { reckon } from "../cards/picture.ts";
import type { Size } from "../frame.ts";
import { doublingPanel } from "./doublingShown.ts";
import { leastPanel } from "./leastShown.ts";
import { type ModePanel, type ModeShowing, modeAnswer } from "./modePanel.ts";
import { storePanel } from "./storeShown.ts";
import { LEAST } from "./strips.ts";
import { tenfoldPanel } from "./tenfoldShown.ts";
import {
  doublingVectors,
  leastVectors,
  overlap,
  storeVectors,
  tenfoldVectors,
  WIDTHS,
  within,
} from "./vectors.fixture.ts";

const langs = ["en", "ru"] as const;

interface Asked {
  readonly goal: unknown;
  readonly answer: number | null;
  readonly answering: string | null;
}

interface Played<Scene, State> {
  readonly file: string;
  readonly scene: Scene;
  readonly states: readonly State[];
}

/** What every one of the four panels keeps, by its vectors. */
function keeps<Scene extends Asked & Parameters<typeof parts>[0], State, Move, L extends Size>(
  name: string,
  panel: ModePanel<Scene, State, Move, L>,
  vectors: readonly Played<Scene, State>[],
  highest: { readonly phone: number; readonly ipad: number },
): void {
  const every = vectors.flatMap(({ file, scene, states }) =>
    WIDTHS.map((width) => [file, width, scene, states] as const),
  );
  const start = {} as State;
  const order = (scene: Scene, hidden: readonly string[] = []) =>
    (parts(scene, hidden) as readonly Part[]).map(({ id }) => id);

  describe(name, () => {
    test.each(every)(
      "reports the kind's parts within the panel, its numbers in their rooms, of %s at %i",
      (_f, width, scene, states) => {
        const ids = order(scene);
        for (const state of states) {
          for (const lang of langs) {
            const l = panel.layout(scene, state, width, { lang });
            const reported = panel.reported(l, scene, undefined, lang);
            const now = reported.map(({ id }) => id);
            expect(ids.filter((id) => now.includes(id)).sort()).toEqual([...now].sort());
            const whole = { x: 0, y: 0, width: l.width, height: l.height };
            for (const { id, box, label, look } of reported) {
              expect(within(box, whole), `${id} ${JSON.stringify(box)}`).toBe(true);
              expect(`${label} ${look}`, id).not.toMatch(/[{}]|undefined|NaN|[-−–]\s*\d/);
              expect(label.trim(), id).not.toBe("");
            }
            for (const { drawn, room } of panel.figures(l, undefined)) {
              expect(JSON.stringify(drawn)).not.toMatch(/null|NaN/);
              if (drawn.el === "rect") {
                expect(drawn.x, drawn.look).toBeGreaterThanOrEqual(0);
                expect(drawn.x + drawn.width, drawn.look).toBeLessThanOrEqual(width);
              }
              if (!("text" in drawn)) continue;
              expect(drawn.text).not.toMatch(/[{}]|undefined|[-−–]\s*\d/);
              if (room === undefined) continue;
              expect(reckon(drawn.text) * drawn.size * 0.85).toBeLessThanOrEqual(room + 1e-6);
              expect(drawn.size, drawn.text).toBeGreaterThanOrEqual(8.9);
            }
          }
        }
      },
    );

    test.each(every)(
      "moves no target and no line as the learner plays %s at %i",
      (_f, width, scene, states) => {
        const laid = (state: State) => {
          const l = panel.layout(scene, state, width, { lang: "ru" });
          const asked = panel
            .reported(l, scene, undefined, "ru")
            .find(({ id }) => id === "asked")?.box;
          const targets = new Map(panel.targets(l).map(({ id, box }) => [id, box]));
          return { height: l.height, asked, targets };
        };
        const first = laid(start);
        for (const state of states) {
          const { height, asked, targets } = laid(state);
          expect([height, asked]).toEqual([first.height, first.asked]);
          for (const [id, box] of targets) expect(box, id).toEqual(first.targets.get(id));
        }
      },
    );

    test.each(every)(
      "gives every target a finger's size, apart, in %s at %i",
      (_f, width, scene) => {
        const l = panel.layout(scene, start, width, { lang: "ru" });
        const targets = panel.targets(l);
        const reported = new Set(panel.reported(l, scene, undefined, "ru").map(({ id }) => id));
        targets.forEach(({ id, box }, i) => {
          expect([reported.has(id), box.width >= LEAST, box.height >= LEAST], id).toEqual([
            ...[true, true, true],
          ]);
          for (const other of targets.slice(i + 1)) {
            expect(overlap(box, other.box), `${id} ${other.id}`).toBe(false);
          }
        });
      },
    );

    test("keeps within what a phone and an iPad show under a statement", () => {
      for (const { file, scene } of vectors) {
        for (const lang of langs) {
          const height = (width: number) => panel.layout(scene, start, width, { lang }).height;
          expect(height(288), file).toBeLessThanOrEqual(highest.phone);
          expect(height(640), file).toBeLessThanOrEqual(highest.ipad);
        }
      }
    });

    test("names for every tap the part it lands on and one it is told by", () => {
      for (const { file, scene, states } of vectors) {
        for (const state of states) {
          const l = panel.layout(scene, state, 288, { lang: "en" });
          const ids = new Set(order(scene));
          for (const target of panel.targets(l)) {
            if (target.move === null) continue;
            expect(panel.tapped(target.move, l), file).toEqual([target.id]);
            expect(ids.has(panel.echoed(target, l)), `${file} ${target.id}`).toBe(true);
          }
        }
      }
    });

    test("hides what a step names and moves nothing it shows", () => {
      for (const { file, scene } of vectors) {
        const all = panel.layout(scene, start, 288, { lang: "en" });
        const boxes = new Map(
          panel.reported(all, scene, undefined, "en").map(({ id, box }) => [id, box]),
        );
        for (const { id, of } of parts(scene) as readonly Part[]) {
          const l = panel.layout(scene, start, 288, { lang: "en", hidden: [id] });
          const shown = panel.reported(l, scene, undefined, "en");
          const kept = order(scene, [id]).includes(id);
          if (!kept)
            expect(
              shown.map((p) => p.id),
              `${file} ${of}`,
            ).not.toContain(id);
          const stays = [...boxes.keys()].filter((other) => kept || other !== id);
          expect(
            shown.map((p) => p.id),
            `${file} ${id}`,
          ).toEqual(stays);
          for (const part of shown) expect(part.box, part.id).toEqual(boxes.get(part.id));
        }
      }
    });

    test("leaves the host its touches: no button that makes a move, only the options", () => {
      for (const { file, scene } of vectors) {
        const buttons = new Set(panel.buttons(scene));
        const l = panel.layout(scene, start, 288, { lang: "en", hosted: true });
        for (const { id } of panel.targets(l)) expect(buttons.has(id), `${file} ${id}`).toBe(false);
      }
    });

    test("puts the answer in the place of the one asked, in green", () => {
      for (const { file, scene } of vectors) {
        if (scene.goal === null) continue;
        const shown = modeAnswer(scene, "asked", []) as ModeShowing;
        const l = panel.layout(scene, start, 288, { lang: "ru" });
        const green = panel
          .figures(l, shown)
          .filter(({ drawn }) => drawn.look === "brace-number answer");
        expect(green, file).toHaveLength(shown.number === null ? 0 : 1);
        const asked = panel.reported(l, scene, shown, "ru").find(({ id }) => id === "asked");
        expect(asked?.look, file).toMatch(/ответ: \d+([,/]\d+)?$/);
      }
    });

    test("keeps room for every refusal, in both languages, and says one of none", () => {
      for (const lang of langs) {
        expect(panel.said(lang).panel).not.toBe("");
        for (const { scene } of vectors) {
          for (const said of panel.refusals(scene, lang)) expect(said).toMatch(/\.$/);
        }
        const { scene } = vectors[0] as Played<Scene, State>;
        expect(panel.refusal("no-option", lang, scene)).toBe(
          lang === "en" ? "That tap is not allowed." : "Так нажать нельзя.",
        );
      }
    });
  });
}

keeps("pieces that double", doublingPanel, doublingVectors, { phone: 350, ipad: 510 });
keeps("a point moved", tenfoldPanel, tenfoldVectors, { phone: 350, ipad: 510 });
keeps("the least there can be", leastPanel, leastVectors, { phone: 350, ipad: 510 });
keeps("a store that is refilled", storePanel, storeVectors, { phone: 350, ipad: 510 });
